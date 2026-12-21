import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { api, ApiError } from '@/lib/api';
import type { Data, ExamQuestion, ExamSession } from '@/types/api';
import { AnswerQueue, type AnswerPatch, type SaveStatus } from './answerQueue';
import type { QuestionState } from './counts';
import { ServerClock } from './serverClock';

/**
 * active: ujian berjalan.
 * timeup: waktu habis; jawaban dikunci, menunggu konfirmasi server.
 * submitting: peserta menekan "Ya, Selesai".
 * submitted: sesi sudah selesai (dikirim di sini atau di tab lain).
 */
export type ExamPhase = 'active' | 'timeup' | 'submitting' | 'submitted';

/** Sinkronisasi ulang jam dan status sesi secara berkala. */
const RESYNC_MS = 60_000;
/** Batas tunggu antrean jawaban sebelum mengirim "Selesai". */
const FINISH_FLUSH_MS = 10_000;

type QuestionDetail = ExamQuestion;

export interface ExamSessionState {
    loading: boolean;
    loadError: string | null;
    session: ExamSession | null;
    phase: ExamPhase;
    /** Sesi dari server setelah ditutup (untuk modal Waktu Habis). */
    closedSession: ExamSession | null;
    items: QuestionState[];
    remainingSeconds: number;
    saveStatus: SaveStatus;
    unsentCount: number;
    getQuestion: (number: number) => { question: QuestionDetail | null; error: string | null };
    loadQuestion: (number: number) => void;
    choose: (number: number, label: string) => void;
    toggleDoubtful: (number: number) => void;
    retrySave: () => void;
    finish: () => Promise<void>;
    finishError: string | null;
}

async function timed<T extends { data: ExamSession }>(clock: ServerClock, request: () => Promise<T>): Promise<T> {
    const sentAt = performance.now();
    const res = await request();
    clock.sample(res.data.server_time, sentAt, performance.now());
    return res;
}

function networkMessage(e: unknown, fallback: string): string {
    if (e instanceof ApiError) return e.message;
    return navigator.onLine ? fallback : 'Tidak ada koneksi internet.';
}

/**
 * Semua state layar Ujian. Server adalah sumber kebenaran: klien hanya
 * menampilkan sesi, menghitung mundur ke deadline_at memakai jam server,
 * dan mengirim jawaban lewat antrean.
 */
export function useExamSession(sessionId: string): ExamSessionState {
    const clock = useMemo(() => new ServerClock(), []);
    const [session, setSession] = useState<ExamSession | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [phase, setPhase] = useState<ExamPhase>('active');
    const [closedSession, setClosedSession] = useState<ExamSession | null>(null);
    const [finishError, setFinishError] = useState<string | null>(null);
    const [serverItems, setServerItems] = useState<Map<number, QuestionState>>(new Map());
    const [details, setDetails] = useState<Map<number, QuestionDetail>>(new Map());
    const [detailErrors, setDetailErrors] = useState<Map<number, string>>(new Map());
    const [remainingSeconds, setRemainingSeconds] = useState(0);
    const loadingDetails = useRef(new Set<number>());
    const phaseRef = useRef(phase);
    phaseRef.current = phase;

    // ------------------------------------------------------------ server state

    const applySession = useCallback((s: ExamSession) => {
        setSession(s);
        if (s.questions) {
            setServerItems(new Map(s.questions.map((q) => [q.number, { ...q }])));
        }
    }, []);

    const applySavedQuestion = useCallback((q: ExamQuestion) => {
        setServerItems((prev) => {
            const next = new Map(prev);
            const item = next.get(q.number);
            if (item) next.set(q.number, { ...item, answered: q.answer !== null, doubtful: q.doubtful });
            return next;
        });
        setDetails((prev) => new Map(prev).set(q.number, q));
    }, []);

    const fetchSession = useCallback(() => timed(clock, () => api.get<Data<ExamSession>>(`/exam-sessions/${sessionId}`)), [clock, sessionId]);

    /** Server melaporkan sesi sudah ditutup: tentukan modal atau halaman berikutnya. */
    const handleClosed = useCallback(
        (s: ExamSession) => {
            applySession(s);
            if (s.finish_reason === 'timeout') {
                setClosedSession(s);
                setPhase('timeup');
            } else {
                setPhase('submitted');
            }
        },
        [applySession],
    );

    // ------------------------------------------------------------ antrean jawaban

    const [queue, setQueue] = useState<AnswerQueue | null>(null);

    useEffect(() => {
        const q = new AnswerQueue(sessionId, {
            send: (number, patch) =>
                api.put<Data<ExamQuestion>>(`/exam-sessions/${sessionId}/questions/${number}/answer`, patch).then((res) => res.data),
            onSaved: applySavedQuestion,
            onSessionFinished: () => {
                // Waktu habis menurut server atau sesi selesai di tab lain.
                fetchSession()
                    .then((res) => handleClosed(res.data))
                    .catch(() => setPhase((p) => (p === 'active' ? 'timeup' : p)));
            },
        });
        setQueue(q);
        q.start();
        return () => q.dispose();
    }, [sessionId, applySavedQuestion, fetchSession, handleClosed]);

    const subscribe = useCallback((cb: () => void) => (queue ? queue.subscribe(cb) : () => undefined), [queue]);
    const queueVersion = useSyncExternalStore(subscribe, () => queue?.version ?? -1);
    const pending = useMemo(() => queue?.snapshot() ?? new Map<number, AnswerPatch>(), [queue, queueVersion]);

    // ------------------------------------------------------------ muat sesi

    useEffect(() => {
        let alive = true;
        fetchSession()
            .then((res) => {
                if (!alive) return;
                if (res.data.status === 'finished') {
                    handleClosed(res.data);
                    // Dibuka lagi setelah selesai: langsung ke Hasil, tanpa modal.
                    setPhase('submitted');
                } else {
                    applySession(res.data);
                }
            })
            .catch((e: unknown) => {
                if (!alive) return;
                setLoadError(e instanceof ApiError && e.status === 404 ? 'Sesi ujian tidak ditemukan.' : networkMessage(e, 'Gagal memuat sesi ujian.'));
            });
        return () => {
            alive = false;
        };
    }, [fetchSession, applySession, handleClosed]);

    // Selaraskan ulang jam & status: berkala, saat tab aktif lagi, dan saat online lagi.
    useEffect(() => {
        if (!session || session.status !== 'in_progress') return;

        const resync = () => {
            if (phaseRef.current !== 'active') return;
            fetchSession()
                .then((res) => (res.data.status === 'finished' ? handleClosed(res.data) : applySessionClockOnly(res.data)))
                .catch(() => undefined);
        };
        // Hanya data waktu yang diperbarui; status jawaban lokal (antrean) tidak ditimpa.
        const applySessionClockOnly = (s: ExamSession) => setSession((prev) => (prev ? { ...prev, server_time: s.server_time, deadline_at: s.deadline_at } : s));

        const onVisible = () => {
            if (document.visibilityState === 'visible') {
                clock.invalidate();
                resync();
            }
        };
        const onOnline = () => {
            queue?.retryNow();
            resync();
        };

        const interval = window.setInterval(resync, RESYNC_MS);
        document.addEventListener('visibilitychange', onVisible);
        window.addEventListener('online', onOnline);
        return () => {
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisible);
            window.removeEventListener('online', onOnline);
        };
    }, [session?.id, session?.status, clock, fetchSession, handleClosed, queue]);

    // ------------------------------------------------------------ timer

    const deadline = session?.deadline_at;
    useEffect(() => {
        if (!deadline) return;
        const tick = () => setRemainingSeconds(clock.secondsUntil(deadline));
        tick();
        const id = window.setInterval(tick, 250);
        return () => window.clearInterval(id);
    }, [deadline, clock, session?.server_time]);

    // Waktu habis menurut jam server: kunci jawaban, kirim sisa antrean dalam
    // masa toleransi, lalu minta server menutup sesi.
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);

    const closeOnTimeout = useCallback(
        async (graceSeconds: number) => {
            if (queue && queue.size > 0 && graceSeconds > 0) {
                // Sisakan sedikit ruang supaya antrean tiba sebelum toleransi habis.
                await queue.waitUntilIdle(Math.max(0, graceSeconds * 1000 - 1000));
            }
            for (let attempt = 0; mounted.current; attempt++) {
                try {
                    const res = await fetchSession();
                    if (!mounted.current) return;
                    if (res.data.status === 'finished') {
                        queue?.stop();
                        handleClosed(res.data);
                        return;
                    }
                    // Jam server belum lewat batas (koreksi jam): lanjutkan ujian.
                    if (clock.secondsUntil(res.data.deadline_at) > 0) {
                        setSession((prev) => (prev ? { ...prev, server_time: res.data.server_time } : prev));
                        setPhase('active');
                        return;
                    }
                } catch {
                    // Offline: coba lagi; modal tetap tampil dengan status menunggu.
                }
                await new Promise((r) => window.setTimeout(r, Math.min(1000 * 2 ** attempt, 10_000)));
            }
        },
        [queue, clock, fetchSession, handleClosed],
    );

    useEffect(() => {
        // Dihitung langsung dari jam server, bukan dari state timer yang bisa tertinggal satu render.
        if (!session || session.status !== 'in_progress' || phase !== 'active' || !clock.synced || clock.secondsUntil(session.deadline_at) > 0) return;
        setPhase('timeup');
        void closeOnTimeout(session.rules.answer_grace_seconds);
    }, [remainingSeconds, phase, session, clock, closeOnTimeout]);

    // Peringatan sebelum tab ditutup bila masih ada jawaban yang belum terkirim.
    useEffect(() => {
        const onBeforeUnload = (e: BeforeUnloadEvent) => {
            if (queue && queue.size > 0) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', onBeforeUnload);
        return () => window.removeEventListener('beforeunload', onBeforeUnload);
    }, [queue]);

    // ------------------------------------------------------------ soal

    const loadQuestion = useCallback(
        (number: number) => {
            if (details.has(number) || loadingDetails.current.has(number)) return;
            loadingDetails.current.add(number);
            setDetailErrors((prev) => {
                if (!prev.has(number)) return prev;
                const next = new Map(prev);
                next.delete(number);
                return next;
            });

            api.get<Data<ExamQuestion>>(`/exam-sessions/${sessionId}/questions/${number}`)
                .then((res) => setDetails((prev) => new Map(prev).set(number, res.data)))
                .catch((e: unknown) => {
                    if (e instanceof ApiError && e.code === 'session_finished') {
                        fetchSession().then((res) => handleClosed(res.data)).catch(() => undefined);
                        return;
                    }
                    setDetailErrors((prev) => new Map(prev).set(number, networkMessage(e, 'Gagal memuat soal.')));
                })
                .finally(() => loadingDetails.current.delete(number));
        },
        [details, sessionId, fetchSession, handleClosed],
    );

    const getQuestion = useCallback(
        (number: number) => {
            const base = details.get(number) ?? null;
            const patch = pending.get(number);
            const question = base && patch ? { ...base, ...('answer' in patch ? { answer: patch.answer ?? null } : {}), ...(patch.doubtful !== undefined ? { doubtful: patch.doubtful } : {}) } : base;
            return { question, error: detailErrors.get(number) ?? null };
        },
        [details, pending, detailErrors],
    );

    // Status nomor soal = status server + perubahan yang belum terkirim.
    const items = useMemo(() => {
        const list: QuestionState[] = [];
        for (const item of serverItems.values()) {
            const patch = pending.get(item.number);
            list.push(
                patch
                    ? {
                          ...item,
                          answered: 'answer' in patch ? patch.answer !== null : item.answered,
                          doubtful: patch.doubtful ?? item.doubtful,
                      }
                    : item,
            );
        }
        return list.sort((a, b) => a.number - b.number);
    }, [serverItems, pending]);

    const canEdit = phase === 'active' && session?.status === 'in_progress';

    const choose = useCallback(
        (number: number, label: string) => {
            if (!canEdit || !queue) return;
            queue.enqueue(number, { answer: label });
        },
        [canEdit, queue],
    );

    const toggleDoubtful = useCallback(
        (number: number) => {
            if (!canEdit || !queue) return;
            const current = items.find((i) => i.number === number);
            if (current) queue.enqueue(number, { doubtful: !current.doubtful });
        },
        [canEdit, queue, items],
    );

    // ------------------------------------------------------------ selesai

    const finish = useCallback(async () => {
        if (!queue || phaseRef.current !== 'active') return;
        setFinishError(null);
        setPhase('submitting');

        const flushed = await queue.waitUntilIdle(FINISH_FLUSH_MS);
        if (!flushed) {
            setPhase('active');
            setFinishError(`Masih ada ${queue.size} jawaban yang belum terkirim. Periksa koneksi Anda, lalu coba lagi.`);
            return;
        }

        try {
            const res = await timed(clock, () => api.post<Data<ExamSession>>(`/exam-sessions/${sessionId}/finish`));
            queue.stop();
            handleClosed(res.data);
            // Sesi yang ditutup server karena waktu habis menampilkan modal Waktu Habis.
            if (res.data.finish_reason !== 'timeout') setPhase('submitted');
        } catch (e) {
            setPhase('active');
            setFinishError(networkMessage(e, 'Gagal mengirim jawaban. Coba lagi.'));
        }
    }, [queue, clock, sessionId, handleClosed]);

    const retrySave = useCallback(() => queue?.retryNow(), [queue]);

    return {
        loading: !session && !loadError,
        loadError,
        session,
        phase,
        closedSession,
        items,
        remainingSeconds,
        saveStatus: queue?.status ?? 'saved',
        unsentCount: queue?.size ?? 0,
        getQuestion,
        loadQuestion,
        choose,
        toggleDoubtful,
        retrySave,
        finish,
        finishError,
    };
}
