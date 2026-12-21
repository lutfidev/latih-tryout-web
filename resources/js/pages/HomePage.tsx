import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import type { Data, SkdRules } from '@/types/api';

/**
 * Halaman sementara: memastikan SPA tersambung ke API dan menampilkan aturan
 * SKD dari server. Diganti layar Landing sesuai design di fase berikutnya.
 */
export function HomePage() {
    const [rules, setRules] = useState<SkdRules | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        api.get<Data<SkdRules>>('/skd/rules')
            .then((res) => setRules(res.data))
            .catch((e: unknown) => setError(e instanceof ApiError ? e.message : 'Gagal memuat aturan SKD.'));
    }, []);

    return (
        <div className="min-h-screen">
            <header className="bg-header px-6 py-4 text-white">
                <p className="text-sm font-semibold tracking-wide">SIMULASI CAT SKD</p>
            </header>

            <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-12">
                <h1 className="text-title font-bold">Simulasi SKD CPNS</h1>

                {error && (
                    <p role="alert" className="rounded-md border border-danger-line bg-danger-bg px-4 py-3 text-danger-ink">
                        {error}
                    </p>
                )}

                {rules && (
                    <section className="rounded-lg border border-line bg-surface p-6">
                        <p className="text-ink-2">
                            {rules.duration_minutes} menit · {rules.total_questions} soal
                        </p>
                        <ul className="mt-4 flex flex-col gap-2">
                            {rules.subtests.map((s) => (
                                <li key={s.key} className="flex items-center gap-3">
                                    <span className="rounded-sm bg-selected px-2.5 py-1 text-[13px] font-semibold text-primary">
                                        {s.code}
                                    </span>
                                    <span>{s.name}</span>
                                    <span className="ml-auto text-ink-2 tabular-nums">
                                        {s.question_count} soal · ambang {s.passing_grade}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </main>
        </div>
    );
}
