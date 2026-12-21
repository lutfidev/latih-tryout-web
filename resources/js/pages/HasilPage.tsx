import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router';
import { ExamFooter, ExamHeader } from '@/components/layout/ExamHeader';
import { Alert, ButtonLink, Card, StatusBanner } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { PageLoading, useAuth } from '@/lib/auth';
import { formatDateLongWib, formatTimeWib } from '@/lib/format';
import type { Data, ExamResult, ExamSession } from '@/types/api';

interface ResultResponse {
    session: ExamSession;
    result: ExamResult;
}

/**
 * Sementara: ringkasan nilai sesi yang sudah selesai. Layar Hasil & Pembahasan
 * sesuai design dikerjakan di Fase 4.
 */
export function HasilPage() {
    const { id = '' } = useParams();
    const { user } = useAuth();
    const [data, setData] = useState<ResultResponse | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [inProgress, setInProgress] = useState(false);

    useEffect(() => {
        api.get<Data<ResultResponse>>(`/exam-sessions/${id}/result`)
            .then((res) => setData(res.data))
            .catch((e: unknown) => {
                if (e instanceof ApiError && e.code === 'session_in_progress') {
                    setInProgress(true);
                    return;
                }
                setError(e instanceof ApiError && e.status === 404 ? 'Sesi tidak ditemukan.' : 'Gagal memuat hasil.');
            });
    }, [id]);

    if (!user) return null;
    if (inProgress) return <Navigate to={`/ujian/${id}`} replace />;

    return (
        <div className="flex min-h-screen flex-col">
            <ExamHeader user={user} />
            <main className="mx-auto flex w-full max-w-[640px] flex-col gap-4 px-4 py-10">
                {error && <Alert tone="danger">{error}</Alert>}
                {!data && !error && <PageLoading label="Memuat hasil…" />}
                {data && (
                    <Card className="flex flex-col gap-4 p-6">
                        <div className="flex flex-col gap-1">
                            <h1 className="text-2xl font-bold">Sesi {data.session.sequence} selesai</h1>
                            {data.session.finished_at && (
                                <p className="text-[15px] text-ink-2">
                                    {data.session.finish_reason === 'timeout' ? 'Dikirim otomatis saat waktu habis' : 'Dikirim'} ·{' '}
                                    {formatDateLongWib(data.session.finished_at)} · {formatTimeWib(data.session.finished_at)}
                                </p>
                            )}
                        </div>
                        <p className="text-[15px]">
                            Nilai total{' '}
                            <strong className="text-xl font-bold tabular-nums">
                                {data.result.total_score}
                            </strong>{' '}
                            <span className="text-ink-2">dari {data.result.total_max_score}</span>
                        </p>
                        <StatusBanner
                            passed={data.result.passed}
                            title={data.result.passed ? 'Memenuhi Nilai Ambang Batas' : 'Tidak Memenuhi Nilai Ambang Batas'}
                        />
                        <ul className="flex flex-col divide-y divide-line-soft text-[15px]">
                            {data.result.subtests.map((s) => (
                                <li key={s.key} className="flex justify-between py-2">
                                    <span>
                                        {s.code} <span className="text-ink-2">(ambang {s.passing_grade})</span>
                                    </span>
                                    <strong className="font-semibold tabular-nums">
                                        {s.score} / {s.max_score}
                                    </strong>
                                </li>
                            ))}
                        </ul>
                        <p className="text-[15px] leading-[1.6] text-ink-2">Rincian nilai dan pembahasan soal akan tersedia di pembaruan berikutnya.</p>
                        <ButtonLink to="/persiapan" variant="secondary" className="w-fit">
                            Kembali ke Persiapan
                        </ButtonLink>
                    </Card>
                )}
            </main>
            <ExamFooter />
        </div>
    );
}
