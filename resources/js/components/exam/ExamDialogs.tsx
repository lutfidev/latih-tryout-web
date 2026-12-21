import { useEffect, useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { Alert, AlertTriangleIcon, Button, ButtonLink, CheckIcon, Dialog, LockIcon, StopwatchIcon, formatDuration } from '@/components/ui';
import { cn } from '@/lib/cn';
import { examCounts, type ExamCounts } from '@/lib/exam/counts';
import { formatTimeWib } from '@/lib/format';
import type { ExamSession } from '@/types/api';
import { StatusSwatch } from './StatusSwatch';

interface FinishDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    counts: ExamCounts;
    remainingSeconds: number;
    submitting: boolean;
    unsent: number;
    error: string | null;
}

/** Modal "Selesai ujian sekarang?" (artboard SelesaiDesktop dan SelesaiMobile). */
export function FinishDialog({ open, onClose, onConfirm, counts, remainingSeconds, submitting, unsent, error }: FinishDialogProps) {
    const titleId = useId();
    const descId = useId();

    const rows = [
        { label: 'Sudah dijawab', value: counts.answered, swatch: <StatusSwatch status="answered" size={14} /> },
        {
            label: 'Ragu-ragu',
            note: counts.doubtfulAnswered > 0 ? `(${counts.doubtfulAnswered} sudah dijawab)` : undefined,
            value: counts.doubtful,
            swatch: <StatusSwatch status="doubtful" size={14} />,
        },
        { label: 'Belum dijawab', value: counts.empty, swatch: <StatusSwatch status="empty" size={14} outlined />, danger: counts.empty > 0 },
    ];

    return (
        <Dialog
            open={open}
            onClose={() => !submitting && onClose()}
            dismissible={!submitting}
            role="alertdialog"
            labelledBy={titleId}
            describedBy={descId}
            placement="sheet"
            className="md:max-w-[520px]"
        >
            <div className="flex flex-col gap-3.5 px-4 pt-6 md:gap-4 md:px-7 md:pt-7">
                <div className="flex items-center gap-3 md:gap-3.5">
                    <span className="flex size-10 flex-none items-center justify-center rounded-full bg-danger-bg md:size-11">
                        <AlertTriangleIcon size={20} className="text-danger md:size-[22px]" />
                    </span>
                    <h2 id={titleId} className="text-[19px] font-bold md:text-xl">
                        Selesai ujian sekarang?
                    </h2>
                </div>
                <p id={descId} className="text-[15px] leading-[1.55] text-ink-2 md:text-base md:leading-[1.6]">
                    Masih tersisa waktu <strong className="font-semibold text-ink tabular-nums">{formatDuration(remainingSeconds)}</strong>. Periksa ringkasan jawaban Anda
                    <span className="hidden md:inline"> sebelum mengakhiri ujian</span>.
                </p>

                {/* Mobile: tiga kotak. Desktop: daftar baris. */}
                <dl className="grid grid-cols-3 gap-2 md:hidden">
                    {[
                        { label: 'Dijawab', value: counts.answered, color: 'text-q-answered' },
                        { label: 'Ragu-ragu', value: counts.doubtful, color: 'text-q-doubtful-icon' },
                        { label: 'Belum dijawab', value: counts.empty, color: 'text-danger' },
                    ].map((b) => (
                        <div key={b.label} className="flex flex-col gap-0.5 rounded-md border border-line p-2.5">
                            <dt className="order-2 text-xs text-ink-2">{b.label}</dt>
                            <dd className={cn('text-[22px] font-bold tabular-nums', b.color)}>{b.value}</dd>
                        </div>
                    ))}
                </dl>
                <dl className="hidden rounded-md border border-line text-[15px] md:block">
                    {rows.map((row, i) => (
                        <div key={row.label} className={cn('flex items-center justify-between px-4 py-3', i < rows.length - 1 && 'border-b border-line')}>
                            <dt className="flex items-center gap-2.5">
                                {row.swatch}
                                {row.label}
                                {row.note && <span className="text-sm text-ink-2">{row.note}</span>}
                            </dt>
                            <dd className={cn('font-bold tabular-nums', row.danger && 'text-danger')}>{row.value} soal</dd>
                        </div>
                    ))}
                </dl>

                <div role="note" className="flex gap-2.5 rounded-md border border-danger-line bg-danger-bg p-3 text-sm leading-[1.5] text-danger-ink md:px-3.5 md:leading-[1.55]">
                    <LockIcon className="mt-px flex-none text-danger" />
                    <span>
                        <strong className="font-semibold">Jawaban tidak dapat diubah setelah dikirim.</strong> Soal yang belum dijawab bernilai 0.
                        <span className="hidden md:inline"> Soal ragu-ragu yang sudah dijawab tetap dinilai.</span>
                    </span>
                </div>

                {submitting && unsent > 0 && (
                    <p role="status" className="text-sm text-ink-2">
                        Mengirim {unsent} jawaban terakhir…
                    </p>
                )}
                {error && <Alert tone="danger">{error}</Alert>}
            </div>

            <div className="flex flex-col gap-2.5 px-4 py-5 md:mt-6 md:flex-row-reverse md:justify-start md:gap-3 md:border-t md:border-line md:bg-canvas md:px-7 md:py-4">
                <Button variant="danger" onClick={onConfirm} loading={submitting} className="max-md:h-[50px] max-md:text-base md:px-[22px]">
                    {submitting ? 'Mengirim…' : 'Ya, Selesai'}
                </Button>
                {/* Fokus awal di "Kembali" supaya Enter tidak langsung mengakhiri ujian. */}
                <Button variant="secondary" onClick={onClose} disabled={submitting} autoFocus className="max-md:h-[50px] max-md:text-base md:px-[22px]">
                    Kembali
                </Button>
            </div>
        </Dialog>
    );
}

/** Detik sebelum diarahkan otomatis ke halaman Hasil. */
const REDIRECT_SECONDS = 5;

interface TimeUpDialogProps {
    open: boolean;
    durationMinutes: number;
    /** Sesi dari server setelah ditutup; null selama menunggu konfirmasi. */
    closedSession: ExamSession | null;
    offline: boolean;
}

/** Modal "Waktu ujian telah habis" (artboard WaktuHabisDesktop dan WaktuHabisMobile). Tidak bisa ditutup. */
export function TimeUpDialog({ open, durationMinutes, closedSession, offline }: TimeUpDialogProps) {
    const titleId = useId();
    const navigate = useNavigate();
    const [countdown, setCountdown] = useState(REDIRECT_SECONDS);
    const resultUrl = closedSession ? `/hasil/${closedSession.id}` : null;

    useEffect(() => {
        if (!open || !resultUrl) return;
        setCountdown(REDIRECT_SECONDS);
        const id = window.setInterval(() => setCountdown((c) => c - 1), 1000);
        return () => window.clearInterval(id);
    }, [open, resultUrl]);

    useEffect(() => {
        if (resultUrl && countdown <= 0) navigate(resultUrl, { replace: true });
    }, [countdown, resultUrl, navigate]);

    const counts = closedSession?.questions ? examCounts(closedSession.questions) : null;
    const sentAt = closedSession?.finished_at ?? closedSession?.deadline_at;

    return (
        <Dialog open={open} onClose={() => undefined} dismissible={false} role="alertdialog" labelledBy={titleId} className="max-w-[480px]">
            <div className="flex flex-col items-center gap-3 px-5 pt-7 text-center md:gap-3.5 md:px-8 md:pt-8">
                <span className="flex size-[52px] items-center justify-center rounded-full bg-danger-bg md:size-14">
                    <StopwatchIcon size={26} className="text-danger md:size-7" />
                </span>
                <h2 id={titleId} className="text-xl font-bold md:text-[22px]">
                    Waktu ujian telah habis
                </h2>
                <p className="text-[15px] leading-[1.55] text-ink-2 md:text-base md:leading-[1.6]">
                    <span className="hidden md:inline">Batas waktu {durationMinutes} menit sudah tercapai. </span>
                    Seluruh jawaban Anda dikirim secara otomatis dan tidak dapat diubah lagi.
                </p>

                {closedSession && sentAt ? (
                    <div role="status" className="flex w-full items-center gap-2.5 rounded-md border border-success-line bg-success-bg p-3 text-left text-sm text-success-ink md:mt-1 md:px-3.5">
                        <CheckIcon className="flex-none text-q-answered" />
                        <span>
                            <strong className="font-semibold">Jawaban terkirim</strong> pukul {formatTimeWib(sentAt)}
                            {counts && (
                                <span className="hidden md:inline">
                                    {' '}
                                    · {counts.answered} dijawab, {counts.doubtful} ragu-ragu, {counts.empty} kosong
                                </span>
                            )}
                        </span>
                    </div>
                ) : (
                    <div role="status" className="flex w-full items-center gap-2.5 rounded-md border border-line bg-canvas p-3 text-left text-sm text-ink-2 md:mt-1 md:px-3.5">
                        <span aria-hidden="true" className="size-4 flex-none animate-spin rounded-full border-2 border-line border-t-primary motion-reduce:animate-none" />
                        {offline ? 'Menunggu koneksi internet untuk mengirim jawaban…' : 'Mengirim jawaban ke server…'}
                    </div>
                )}
            </div>

            <div className="flex flex-col items-center gap-3 px-5 pt-[18px] pb-5 md:px-8 md:pt-6 md:pb-7">
                {resultUrl ? (
                    <ButtonLink to={resultUrl} replace fullWidth size="lg" className="max-md:h-[50px] md:h-12">
                        Lihat Hasil
                    </ButtonLink>
                ) : (
                    <Button fullWidth size="lg" disabled className="max-md:h-[50px] md:h-12">
                        Lihat Hasil
                    </Button>
                )}
                {resultUrl && (
                    <span className="text-[13px] text-ink-2">
                        <span className="md:hidden">Diarahkan otomatis dalam</span>
                        <span className="hidden md:inline">Anda akan diarahkan ke halaman hasil dalam</span>{' '}
                        <span className="font-semibold text-ink tabular-nums">{Math.max(0, countdown)}</span> detik.
                    </span>
                )}
            </div>
        </Dialog>
    );
}
