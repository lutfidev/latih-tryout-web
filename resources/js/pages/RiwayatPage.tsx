import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ExamFooter, ExamHeader } from '@/components/layout/ExamHeader';
import { PassBadge } from '@/components/result/SubtestScoreCard';
import { Alert, Button, ButtonLink, Card, ChevronRightIcon } from '@/components/ui';
import { api } from '@/lib/api';
import { PageLoading, useAuth } from '@/lib/auth';
import { formatDateShortWib, formatDateWib, formatDuration, formatTimeWib } from '@/lib/format';
import type { ExamSession, Paginated } from '@/types/api';

/**
 * Riwayat tryout: sesi yang sudah selesai, terbaru dulu. Tidak ada artboard
 * khusus; disusun dari komponen dan token yang sama dengan layar Hasil.
 */
export function RiwayatPage() {
    const { user } = useAuth();
    const [sessions, setSessions] = useState<ExamSession[] | null>(null);
    const [page, setPage] = useState<Paginated<ExamSession>['meta'] | null>(null);
    const [running, setRunning] = useState<ExamSession | null>(null);
    const [error, setError] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);

    const load = useCallback((pageNumber: number) => {
        return api.get<Paginated<ExamSession>>(`/exam-sessions?status=finished&page=${pageNumber}`).then((res) => {
            setSessions((prev) => (pageNumber === 1 ? res.data : [...(prev ?? []), ...res.data]));
            setPage(res.meta);
        });
    }, []);

    useEffect(() => {
        document.title = 'Riwayat Tryout · Simulasi CAT SKD';
        load(1).catch(() => setError(true));
        api.get<Paginated<ExamSession>>('/exam-sessions?status=in_progress')
            .then((res) => setRunning(res.data[0] ?? null))
            .catch(() => undefined);
    }, [load]);

    const more = () => {
        if (!page) return;
        setLoadingMore(true);
        load(page.current_page + 1)
            .catch(() => setError(true))
            .finally(() => setLoadingMore(false));
    };

    if (!user) return null;

    return (
        <div className="flex min-h-screen flex-col">
            <ExamHeader user={user} withHistory />
            <main className="mx-auto flex w-full max-w-[1184px] flex-col gap-4 px-4 pt-6 pb-8 md:gap-6 md:px-8 md:pt-9 md:pb-14">
                <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                    <div className="flex flex-col gap-1 md:gap-1.5">
                        <h1 className="text-2xl font-bold md:text-title">Riwayat Tryout</h1>
                        <p className="text-[13px] leading-normal text-ink-2 md:text-[15px]">
                            {page && page.total > 0 ? `${page.total} sesi selesai · ` : ''}Waktu ditampilkan dalam WIB.
                        </p>
                    </div>
                    <ButtonLink to={running ? `/ujian/${running.id}` : '/persiapan'} className="h-[50px] text-base md:h-11 md:text-[15px]">
                        {running ? `Lanjutkan Sesi ${running.sequence}` : 'Mulai Tryout Baru'}
                    </ButtonLink>
                </div>

                {running && (
                    <Alert>
                        Sesi {running.sequence} masih berjalan sejak {formatTimeWib(running.started_at)}. Selesaikan sesi itu sebelum memulai tryout baru.
                    </Alert>
                )}

                {error && <Alert tone="danger">Gagal memuat riwayat. Coba muat ulang halaman.</Alert>}
                {!sessions && !error && <PageLoading label="Memuat riwayat…" />}

                {sessions && sessions.length === 0 && (
                    <Card className="flex flex-col items-center gap-3 px-6 py-12 text-center">
                        <h2 className="text-lg font-bold">Belum ada tryout yang selesai</h2>
                        <p className="max-w-[420px] text-[15px] leading-[1.6] text-ink-2">Hasil setiap simulasi yang sudah selesai akan muncul di sini, lengkap dengan nilai dan pembahasannya.</p>
                    </Card>
                )}

                {sessions && sessions.length > 0 && (
                    <>
                        <Card className="hidden overflow-hidden md:block">
                            <table className="w-full border-collapse text-left text-[15px]">
                                <thead className="bg-canvas text-[13px] font-semibold tracking-[0.4px] text-ink-2 uppercase">
                                    <tr>
                                        <th scope="col" className="px-6 py-3 font-semibold">Sesi</th>
                                        <th scope="col" className="px-4 py-3 font-semibold">Selesai</th>
                                        <th scope="col" className="px-4 py-3 font-semibold">Waktu pengerjaan</th>
                                        <th scope="col" className="px-4 py-3 text-right font-semibold">Nilai total</th>
                                        <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                                        <th scope="col" className="px-6 py-3"><span className="sr-only">Aksi</span></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sessions.map((s) => (
                                        <tr key={s.id} className="border-t border-line">
                                            <th scope="row" className="px-6 py-4 font-semibold">Sesi {s.sequence}</th>
                                            <td className="px-4 py-4 tabular-nums">
                                                {s.finished_at && (
                                                    <>
                                                        {formatDateWib(s.finished_at)}
                                                        <span className="block text-[13px] text-ink-2">
                                                            {formatTimeWib(s.finished_at)}
                                                            {s.finish_reason === 'timeout' && ' · waktu habis'}
                                                        </span>
                                                    </>
                                                )}
                                            </td>
                                            <td className="px-4 py-4 text-ink-2 tabular-nums">{s.duration_seconds_used !== null ? formatDuration(s.duration_seconds_used) : '–'}</td>
                                            <td className="px-4 py-4 text-right tabular-nums">
                                                <strong className="text-lg font-bold">{s.total_score ?? '–'}</strong> <span className="text-ink-2">/ {s.rules.total_max_score}</span>
                                            </td>
                                            <td className="px-4 py-4">{s.passed !== null && <PassBadge passed={s.passed} />}</td>
                                            <td className="px-6 py-4 text-right">
                                                <ButtonLink to={`/hasil/${s.id}`} variant="secondary" className="h-10 px-4 text-sm" aria-label={`Lihat hasil sesi ${s.sequence}`}>
                                                    Lihat Hasil
                                                </ButtonLink>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </Card>

                        <ul className="flex flex-col gap-3 md:hidden">
                            {sessions.map((s) => (
                                <li key={s.id}>
                                    <Link
                                        to={`/hasil/${s.id}`}
                                        aria-label={`Sesi ${s.sequence}, nilai ${s.total_score ?? '-'} dari ${s.rules.total_max_score}, ${s.passed ? 'memenuhi' : 'tidak memenuhi'} ambang batas. Lihat hasil.`}
                                        className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4 text-ink no-underline hover:bg-hover-surface"
                                    >
                                        <div className="flex min-w-0 flex-1 flex-col gap-2">
                                            <div className="flex items-center justify-between gap-2">
                                                <strong className="text-base font-bold">Sesi {s.sequence}</strong>
                                                {s.passed !== null && <PassBadge passed={s.passed} />}
                                            </div>
                                            <div className="flex items-end justify-between gap-2">
                                                <span className="text-[28px] leading-none font-bold tabular-nums">
                                                    {s.total_score ?? '–'} <span className="text-[15px] font-medium text-ink-2">/ {s.rules.total_max_score}</span>
                                                </span>
                                                <span className="text-right text-[13px] leading-normal text-ink-2 tabular-nums">
                                                    {s.finished_at && `${formatDateShortWib(s.finished_at)}, ${formatTimeWib(s.finished_at)}`}
                                                    {s.duration_seconds_used !== null && (
                                                        <>
                                                            <br />
                                                            {formatDuration(s.duration_seconds_used)}
                                                        </>
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                        <ChevronRightIcon className="flex-none text-ink-2" />
                                    </Link>
                                </li>
                            ))}
                        </ul>

                        {page && page.current_page < page.last_page && (
                            <div className="flex justify-center">
                                <Button variant="secondary" onClick={more} loading={loadingMore} className="h-12 w-full md:h-11 md:w-auto md:px-6">
                                    {loadingMore ? 'Memuat…' : 'Tampilkan sesi sebelumnya'}
                                </Button>
                            </div>
                        )}
                    </>
                )}
            </main>
            <ExamFooter note="Nilai bukan hasil seleksi resmi." />
        </div>
    );
}
