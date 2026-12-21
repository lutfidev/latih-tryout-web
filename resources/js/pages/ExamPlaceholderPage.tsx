import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { ExamFooter, ExamHeader } from '@/components/layout/ExamHeader';
import { Alert, ButtonLink, Card, TimerPill } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { PageLoading, useAuth } from '@/lib/auth';
import type { Data, ExamSession } from '@/types/api';

/**
 * Sementara: memastikan sesi sudah dimulai di server. Layar Ujian sesuai design
 * menggantikan halaman ini di fase berikutnya.
 */
export function ExamPlaceholderPage() {
    const { id } = useParams();
    const { user } = useAuth();
    const [session, setSession] = useState<ExamSession | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        api.get<Data<ExamSession>>(`/exam-sessions/${id}`)
            .then((res) => setSession(res.data))
            .catch((e: unknown) => setError(e instanceof ApiError && e.status === 404 ? 'Sesi tidak ditemukan.' : 'Gagal memuat sesi.'));
    }, [id]);

    if (!user) return null;

    return (
        <div className="flex min-h-screen flex-col">
            <ExamHeader user={user} />
            <main className="mx-auto flex w-full max-w-[640px] flex-col gap-4 px-4 py-10">
                {error && <Alert tone="danger">{error}</Alert>}
                {!session && !error && <PageLoading />}
                {session && (
                    <Card className="flex flex-col gap-4 p-6">
                        <h1 className="text-2xl font-bold">Sesi {session.sequence} sudah dimulai</h1>
                        <div className="w-fit rounded-md bg-header px-3.5 py-2.5">
                            <TimerPill remainingSeconds={session.remaining_seconds} warningSeconds={session.rules.warning_seconds} />
                        </div>
                        <p className="text-[15px] leading-[1.6] text-ink-2">
                            Waktu dihitung di server. Layar pengerjaan soal sedang disiapkan dan akan tersedia di pembaruan berikutnya.
                        </p>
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
