import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router';
import { ExamActionBar, ExamTopBar, MobileQuestionBar } from '@/components/exam/ExamChrome';
import { FinishDialog, TimeUpDialog } from '@/components/exam/ExamDialogs';
import { QuestionListSheet, QuestionNavPanel } from '@/components/exam/QuestionNav';
import { QuestionView } from '@/components/exam/QuestionView';
import { Alert, ButtonLink } from '@/components/ui';
import { PageLoading, useAuth } from '@/lib/auth';
import { examCounts } from '@/lib/exam/counts';
import { useExamSession } from '@/lib/exam/useExamSession';

/**
 * Layar Ujian (artboard UjianDesktop 1440, UjianTablet 834, UjianMobile 390,
 * UjianMobileDaftarSoal) dengan modal Selesai dan Waktu Habis.
 * Nomor soal aktif disimpan di ?soal= supaya muat ulang tetap di soal yang sama.
 */
export function UjianPage() {
    const { id = '' } = useParams();
    const { user } = useAuth();
    const exam = useExamSession(id);
    const [params, setParams] = useSearchParams();
    const [panelOpen, setPanelOpen] = useState(true);
    const [listOpen, setListOpen] = useState(false);
    const [finishOpen, setFinishOpen] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    const { session, items, loadQuestion } = exam;
    const total = items.length;
    // Tanpa ?soal= (contoh: dari tombol "Lanjutkan Ujian"), kembali ke soal terakhir yang dibuka.
    const requested = Number.parseInt(params.get('soal') ?? readLastNumber(id) ?? '1', 10);
    const number = total > 0 ? Math.min(Math.max(Number.isFinite(requested) ? requested : 1, 1), total) : 1;
    const current = items.find((q) => q.number === number);
    const subtest = session?.rules.subtests.find((s) => s.key === current?.subtest);
    const counts = useMemo(() => examCounts(items), [items]);
    const { question, error: questionError } = exam.getQuestion(number);

    const goTo = useCallback(
        (n: number) => {
            setParams((prev) => {
                const next = new URLSearchParams(prev);
                next.set('soal', String(n));
                return next;
            }, { replace: true });
        },
        [setParams],
    );

    // Muat soal aktif dan soal berikutnya lebih dulu, supaya pindah soal terasa instan.
    useEffect(() => {
        if (!session || session.status !== 'in_progress' || total === 0) return;
        loadQuestion(number);
        if (number < total) loadQuestion(number + 1);
    }, [session, number, total, loadQuestion]);

    useEffect(() => {
        scrollRef.current?.scrollTo({ top: 0 });
        if (total > 0) writeLastNumber(id, number);
    }, [id, number, total]);

    // Modal Selesai ditutup bila waktu habis saat masih terbuka.
    useEffect(() => {
        if (exam.phase === 'timeup') {
            setFinishOpen(false);
            setListOpen(false);
        }
    }, [exam.phase]);

    if (!user) return null; // Dijaga <RequireAuth>.

    if (exam.phase === 'submitted') {
        return <Navigate to={`/hasil/${id}`} replace />;
    }

    if (exam.loadError) {
        return (
            <main className="mx-auto flex min-h-dvh w-full max-w-[640px] flex-col justify-center gap-4 px-4 py-10">
                <Alert tone="danger">{exam.loadError}</Alert>
                <ButtonLink to="/persiapan" variant="secondary" className="w-fit">
                    Kembali ke Persiapan
                </ButtonLink>
            </main>
        );
    }

    if (!session) {
        return <PageLoading label="Memuat ujian…" />;
    }

    const editable = exam.phase === 'active';
    // Tablet: panel bisa disembunyikan lewat tombol di header. Desktop: selalu tampil. Mobile: lembar Daftar Soal.
    const panelClass = panelOpen ? 'hidden md:flex' : 'hidden lg:flex';
    const openFinish = () => {
        setListOpen(false);
        setFinishOpen(true);
    };

    return (
        <div className="flex h-dvh flex-col overflow-hidden bg-canvas">
            <ExamTopBar
                user={user}
                session={session}
                remainingSeconds={exam.remainingSeconds}
                panelOpen={panelOpen}
                onTogglePanel={() => setPanelOpen((v) => !v)}
                onOpenList={() => setListOpen(true)}
            />
            <MobileQuestionBar
                number={number}
                total={total}
                subtest={subtest}
                counts={counts}
                saveStatus={exam.saveStatus}
                unsent={exam.unsentCount}
                onRetrySave={exam.retrySave}
            />

            <div className="flex min-h-0 flex-1">
                <QuestionNavPanel
                    rules={session.rules}
                    items={items}
                    counts={counts}
                    current={number}
                    onSelect={goTo}
                    className={panelClass}
                />

                <main className="flex min-w-0 flex-1 flex-col">
                    <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto p-4 md:px-6 md:py-5 lg:px-8 lg:pt-6 lg:pb-4">
                        <QuestionView
                            number={number}
                            total={total}
                            subtest={subtest}
                            question={question}
                            error={questionError}
                            onRetryLoad={() => loadQuestion(number)}
                            disabled={!editable}
                            onChoose={(label) => exam.choose(number, label)}
                            saveStatus={exam.saveStatus}
                            unsent={exam.unsentCount}
                            onRetrySave={exam.retrySave}
                        />
                    </div>
                    <ExamActionBar
                        number={number}
                        total={total}
                        doubtful={current?.doubtful ?? false}
                        disabled={!editable}
                        onPrev={() => goTo(number - 1)}
                        onNext={() => goTo(number + 1)}
                        onToggleDoubtful={() => exam.toggleDoubtful(number)}
                        onFinish={openFinish}
                    />
                </main>
            </div>

            <QuestionListSheet
                open={listOpen}
                onClose={() => setListOpen(false)}
                onFinish={openFinish}
                rules={session.rules}
                items={items}
                counts={counts}
                current={number}
                onSelect={goTo}
            />
            <FinishDialog
                open={finishOpen && (exam.phase === 'active' || exam.phase === 'submitting')}
                onClose={() => setFinishOpen(false)}
                onConfirm={() => void exam.finish()}
                counts={counts}
                remainingSeconds={exam.remainingSeconds}
                submitting={exam.phase === 'submitting'}
                unsent={exam.unsentCount}
                error={exam.finishError}
            />
            <TimeUpDialog open={exam.phase === 'timeup'} durationMinutes={session.rules.duration_minutes} closedSession={exam.closedSession} offline={exam.saveStatus === 'offline'} />
        </div>
    );
}

const lastNumberKey = (id: string) => `latih-tryout:soal-terakhir:${id}`;

function readLastNumber(id: string): string | null {
    try {
        return localStorage.getItem(lastNumberKey(id));
    } catch {
        return null;
    }
}

function writeLastNumber(id: string, number: number) {
    try {
        localStorage.setItem(lastNumberKey(id), String(number));
    } catch {
        // Penyimpanan diblokir: cukup mulai dari soal 1.
    }
}
