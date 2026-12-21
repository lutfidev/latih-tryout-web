import { ApiError, ensureCsrfCookie } from '@/lib/api';
import type { ExamQuestion } from '@/types/api';

/** Perubahan yang belum dikonfirmasi server untuk satu nomor soal. */
export interface AnswerPatch {
    /** Label pilihan, null = kosongkan. Tidak ada = jawaban tidak diubah. */
    answer?: string | null;
    doubtful?: boolean;
}

/**
 * saved: semua jawaban sudah diterima server.
 * saving: ada jawaban yang sedang/akan dikirim.
 * offline: pengiriman gagal karena jaringan; dicoba lagi otomatis.
 */
export type SaveStatus = 'saved' | 'saving' | 'offline';

interface Entry extends AnswerPatch {
    rev: number;
}

interface Handlers {
    send: (number: number, patch: AnswerPatch) => Promise<ExamQuestion>;
    /** Server menerima perubahan. */
    onSaved: (question: ExamQuestion) => void;
    /** Server menolak karena sesi sudah selesai (waktu habis atau dikirim di tab lain). */
    onSessionFinished: () => void;
    /** Server menolak perubahan ini secara permanen (contoh: pilihan tidak dikenal). */
    onRejected?: (number: number, error: ApiError) => void;
}

const RETRY_MS = [1_000, 2_000, 4_000, 8_000, 15_000];

function storageKey(sessionId: string) {
    return `latih-tryout:antrean-jawaban:${sessionId}`;
}

/**
 * Antrean jawaban: setiap pilihan langsung dikirim ke server. Bila gagal
 * (jaringan putus, server sibuk), perubahan disimpan di localStorage dan
 * dicoba lagi dengan jeda bertahap, juga saat browser kembali online.
 * Perubahan berturut-turut pada nomor yang sama digabung, jadi yang terkirim
 * selalu pilihan terakhir peserta.
 */
export class AnswerQueue {
    private pending = new Map<number, Entry>();
    private rev = 0;
    private running = false;
    private stopped = false;
    private networkDown = false;
    private attempt = 0;
    private retryTimer: number | undefined;
    private listeners = new Set<() => void>();
    private idleWaiters: Array<() => void> = [];
    private revision = 0;

    constructor(
        private readonly sessionId: string,
        private readonly handlers: Handlers,
    ) {
        this.restore();
    }

    // ------------------------------------------------------------ status

    subscribe(listener: () => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    /** Bertambah setiap isi atau status antrean berubah. */
    get version(): number {
        return this.revision;
    }

    get size(): number {
        return this.pending.size;
    }

    get status(): SaveStatus {
        if (this.pending.size === 0) return 'saved';
        return this.networkDown ? 'offline' : 'saving';
    }

    /** Salinan perubahan yang belum terkirim, per nomor soal. */
    snapshot(): Map<number, AnswerPatch> {
        const copy = new Map<number, AnswerPatch>();
        for (const [number, { rev: _rev, ...patch }] of this.pending) copy.set(number, patch);
        return copy;
    }

    // ------------------------------------------------------------ aksi

    enqueue(number: number, patch: AnswerPatch): void {
        if (this.stopped) return;
        const previous = this.pending.get(number);
        // Hapus lalu set ulang supaya urutan kirim mengikuti perubahan terakhir.
        this.pending.delete(number);
        this.pending.set(number, { ...previous, ...patch, rev: ++this.rev });
        this.persist();
        this.changed();
        void this.run();
    }

    /** Coba kirim sekarang (contoh: tombol "Coba lagi" atau event online). */
    retryNow(): void {
        window.clearTimeout(this.retryTimer);
        this.retryTimer = undefined;
        this.attempt = 0;
        void this.run();
    }

    /** Selesai bila antrean kosong, atau setelah `timeoutMs`. true = antrean kosong. */
    waitUntilIdle(timeoutMs: number): Promise<boolean> {
        if (this.pending.size === 0) return Promise.resolve(true);
        this.retryNow();
        return new Promise((resolve) => {
            const timer = window.setTimeout(() => {
                this.idleWaiters = this.idleWaiters.filter((w) => w !== done);
                resolve(this.pending.size === 0);
            }, timeoutMs);
            const done = () => {
                window.clearTimeout(timer);
                resolve(true);
            };
            this.idleWaiters.push(done);
        });
    }

    /** Hentikan antrean (sesi selesai). Perubahan yang tersisa dibuang. */
    stop(): void {
        this.stopped = true;
        window.clearTimeout(this.retryTimer);
        this.pending.clear();
        this.persist();
        this.changed();
    }

    /** Lepas antrean saat komponen dilepas. Isi antrean tetap di localStorage. */
    dispose(): void {
        this.stopped = true;
        window.clearTimeout(this.retryTimer);
        this.listeners.clear();
    }

    // ------------------------------------------------------------ internal

    private async run(): Promise<void> {
        if (this.running || this.stopped || this.retryTimer !== undefined) return;
        this.running = true;

        while (this.pending.size > 0 && !this.stopped) {
            const [number, entry] = this.pending.entries().next().value as [number, Entry];
            const { rev, ...patch } = entry;

            try {
                const saved = await this.handlers.send(number, patch);
                // Bila peserta mengubah lagi selama request berjalan, entri baru tetap di antrean.
                if (this.pending.get(number)?.rev === rev) this.pending.delete(number);
                this.networkDown = false;
                this.attempt = 0;
                this.persist();
                this.handlers.onSaved(saved);
                this.changed();
            } catch (error) {
                if (error instanceof ApiError && error.code === 'session_finished') {
                    this.running = false;
                    this.stop();
                    this.handlers.onSessionFinished();
                    return;
                }

                if (error instanceof ApiError && (error.status === 404 || error.status === 422)) {
                    // Tidak akan berhasil walau dicoba ulang.
                    if (this.pending.get(number)?.rev === rev) this.pending.delete(number);
                    this.persist();
                    this.handlers.onRejected?.(number, error);
                    this.changed();
                    continue;
                }

                if (error instanceof ApiError && error.status === 419) {
                    // Token CSRF kedaluwarsa: ambil cookie baru lalu coba lagi.
                    await ensureCsrfCookie().catch(() => undefined);
                }

                // Error jaringan (fetch gagal) atau server bermasalah: coba lagi nanti.
                this.networkDown = !(error instanceof ApiError) || !navigator.onLine;
                this.scheduleRetry();
                break;
            }
        }

        this.running = false;
        if (this.pending.size === 0) this.flushIdleWaiters();
        this.changed();
    }

    private scheduleRetry(): void {
        const delay = RETRY_MS[Math.min(this.attempt, RETRY_MS.length - 1)];
        this.attempt++;
        this.retryTimer = window.setTimeout(() => {
            this.retryTimer = undefined;
            void this.run();
        }, delay);
    }

    private flushIdleWaiters(): void {
        const waiters = this.idleWaiters;
        this.idleWaiters = [];
        waiters.forEach((w) => w());
    }

    private changed(): void {
        this.revision++;
        this.listeners.forEach((l) => l());
    }

    private persist(): void {
        try {
            if (this.pending.size === 0) {
                localStorage.removeItem(storageKey(this.sessionId));
            } else {
                localStorage.setItem(storageKey(this.sessionId), JSON.stringify([...this.pending]));
            }
        } catch {
            // Penyimpanan penuh atau diblokir: antrean tetap jalan di memori.
        }
    }

    private restore(): void {
        try {
            const raw = localStorage.getItem(storageKey(this.sessionId));
            if (!raw) return;
            const entries = JSON.parse(raw) as Array<[number, Entry]>;
            for (const [number, entry] of entries) {
                this.pending.set(number, { ...entry, rev: ++this.rev });
            }
        } catch {
            localStorage.removeItem(storageKey(this.sessionId));
        }
    }

    /** Dipanggil setelah konstruksi dan setiap enqueue: simpan perubahan. */
    start(): void {
        this.persist();
        void this.run();
    }
}
