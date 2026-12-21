import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ExamFooter, ExamHeader } from '@/components/layout/ExamHeader';
import {
    Alert,
    ArrowRightIcon,
    Button,
    ButtonLink,
    Card,
    CardHeader,
    Checkbox,
    QuestionNumberTile,
    questionStatusLabel,
    type QuestionStatus,
} from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { PageLoading, useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { formatCalendarDate, formatDateLongWib, formatTimeWib } from '@/lib/format';
import { scoringSummary } from '@/lib/skd';
import { useSkdRules } from '@/lib/useSkdRules';
import type { Data, ExamSession, Paginated, SkdRules, User } from '@/types/api';

/** Layar Persiapan Ujian (artboard "Persiapan · Desktop 1440" dan "Persiapan · Mobile 390"). */
export function PersiapanPage() {
    const { user } = useAuth();
    const { rules, error: rulesError } = useSkdRules();
    const [sessions, setSessions] = useState<Paginated<ExamSession> | null>(null);
    const [sessionsError, setSessionsError] = useState<string | null>(null);

    useEffect(() => {
        api.get<Paginated<ExamSession>>('/exam-sessions')
            .then(setSessions)
            .catch((e: unknown) => setSessionsError(e instanceof ApiError ? e.message : 'Gagal memuat riwayat sesi.'));
    }, []);

    if (!user) return null; // Dijaga <RequireAuth>.

    const error = rulesError ?? sessionsError;

    return (
        <div className="flex min-h-screen flex-col">
            <ExamHeader user={user} withHistory />
            {error ? (
                <main className="mx-auto w-full max-w-[1120px] px-4 py-10">
                    <Alert tone="danger">{error}</Alert>
                </main>
            ) : rules && sessions ? (
                <PersiapanContent user={user} rules={rules} sessions={sessions} />
            ) : (
                <PageLoading />
            )}
            <ExamFooter />
        </div>
    );
}

function PersiapanContent({ user, rules, sessions }: { user: User; rules: SkdRules; sessions: Paginated<ExamSession> }) {
    const navigate = useNavigate();
    const latest = sessions.data[0];
    const running = latest?.status === 'in_progress' ? latest : null;
    const sequence = running ? running.sequence : (latest?.sequence ?? 0) + 1;
    // Sesi berjalan: waktu mulainya. Sesi baru: waktu sekarang (dimulai saat tombol ditekan).
    const [sessionTime] = useState(() => running?.started_at ?? new Date().toISOString());

    const [agreed, setAgreed] = useState(Boolean(running));
    const [starting, setStarting] = useState(false);
    const [startError, setStartError] = useState<string | null>(null);

    async function start() {
        setStarting(true);
        setStartError(null);
        try {
            const res = await api.post<Data<ExamSession>>('/exam-sessions');
            navigate(`/ujian/${res.data.id}`);
        } catch (e) {
            setStarting(false);
            if (e instanceof ApiError && e.code === 'not_enough_questions') {
                setStartError('Bank soal belum cukup untuk satu sesi simulasi. Coba lagi nanti.');
            } else {
                setStartError(e instanceof ApiError ? e.message : 'Gagal memulai ujian. Periksa koneksi Anda.');
            }
        }
    }

    const durationText = `${rules.duration_minutes} menit · ${rules.total_questions} soal`;
    const sessionText = `Sesi ${sequence} · ${formatDateLongWib(sessionTime)} · ${formatTimeWib(sessionTime)}`;

    const dataRows: Array<{ label: string; value: string; strong?: boolean; tabular?: boolean; desktopOnly?: boolean }> = [
        { label: 'Nama', value: user.name, strong: true },
        { label: 'No. peserta', value: user.participant_number, strong: true, tabular: true },
        { label: 'Tanggal lahir', value: user.birth_date ? formatCalendarDate(user.birth_date) : '—' },
        { label: 'Jenis tes', value: 'Simulasi SKD CPNS', desktopOnly: true },
        { label: 'Sesi', value: sessionText },
        { label: 'Durasi', value: durationText },
    ];

    const legend: Array<{ status: QuestionStatus; active?: boolean; title: string; desc: string; descShort?: string }> = [
        { status: 'empty', title: questionStatusLabel.empty, desc: 'Belum ada pilihan jawaban.' },
        { status: 'answered', title: questionStatusLabel.answered, desc: 'Jawaban tersimpan.' },
        { status: 'doubtful', title: questionStatusLabel.doubtful, desc: 'Ditandai untuk diperiksa lagi, belum dijawab.', descShort: 'Ditandai, belum dijawab.' },
        { status: 'answered-doubtful', title: questionStatusLabel['answered-doubtful'], desc: 'Sudah dijawab dan tetap dinilai.', descShort: 'Sudah dijawab, tetap dinilai.' },
        { status: 'empty', active: true, title: 'Soal aktif', desc: 'Soal yang sedang ditampilkan.' },
    ];

    return (
        <main className="mx-auto flex w-full max-w-[1184px] flex-col gap-5 px-4 pt-6 pb-8 md:px-8 lg:gap-7 lg:pt-10 lg:pb-14">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-medium text-ink-2 lg:hidden">Tahap 1 dari 3 · Persiapan</span>
                    <h1 className="text-2xl font-bold lg:text-title">Persiapan Ujian</h1>
                    <p className="text-[15px] leading-[1.55] text-ink-2 lg:text-base">Periksa data Anda, baca tata tertib, lalu mulai ujian.</p>
                </div>
                <Stepper />
            </div>

            {running && (
                <Alert>
                    Anda masih punya <strong className="font-semibold text-ink">Sesi {running.sequence}</strong> yang sedang berjalan. Waktunya tetap berjalan; lanjutkan untuk menyelesaikannya.
                </Alert>
            )}

            {/* Mobile: satu kolom (data, tata tertib, legenda, persetujuan). Desktop: dua kolom seperti artboard. */}
            <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[440px_minmax(0,1fr)] lg:items-start lg:gap-6">
                <div className="contents lg:flex lg:flex-col lg:gap-6">
                    <Card className="order-1">
                        <CardHeader title="Data Peserta" />
                        <dl className="flex flex-col px-4 pt-1 pb-3 text-[15px] md:grid md:grid-cols-[136px_minmax(0,1fr)] lg:px-6 lg:pt-2 lg:pb-4">
                            {dataRows.map((row, i) => {
                                const last = i === dataRows.length - 1;
                                return (
                                    <div key={row.label} className={cn('py-2.5 md:contents', !last && 'border-b border-line-soft', row.desktopOnly && 'hidden md:contents')}>
                                        <dt className={cn('text-[13px] text-ink-2 md:py-2.5 md:text-[15px]', !last && 'md:border-b md:border-line-soft')}>{row.label}</dt>
                                        <dd className={cn('mt-0.5 md:mt-0 md:py-2.5', row.strong && 'font-semibold', row.tabular && 'tabular-nums', !last && 'md:border-b md:border-line-soft')}>
                                            {row.value}
                                        </dd>
                                    </div>
                                );
                            })}
                        </dl>
                    </Card>

                    <Card className="order-3">
                        <CardHeader title="Arti warna nomor soal" />
                        <ul className="flex flex-col gap-3 px-4 pt-3.5 pb-4 text-[15px] lg:gap-3.5 lg:px-6 lg:pt-4 lg:pb-5">
                            {legend.map((item) => (
                                <li key={item.title} className="flex items-center gap-3.5 lg:gap-4">
                                    <QuestionNumberTile number={12} status={item.status} active={item.active} size="lg" className="lg:h-[38px] lg:w-11" />
                                    <span>
                                        <strong className="block font-semibold">{item.title}</strong>
                                        <span className="text-sm text-ink-2">
                                            {item.descShort ? (
                                                <>
                                                    <span className="lg:hidden">{item.descShort}</span>
                                                    <span className="hidden lg:inline">{item.desc}</span>
                                                </>
                                            ) : (
                                                item.desc
                                            )}
                                        </span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </Card>
                </div>

                <div className="contents lg:flex lg:flex-col">
                    <Card className="order-2 lg:rounded-b-none lg:border-b-0 lg:pb-6">
                        <CardHeader title="Tata Tertib Simulasi" className="lg:px-7" />
                        <ol className="flex list-decimal flex-col gap-3 py-3.5 pr-4 pl-9 text-[15px] leading-[1.6] lg:gap-3.5 lg:pt-5 lg:pr-7 lg:pb-2 lg:pl-[52px] lg:text-base">
                            <li>
                                Waktu pengerjaan <strong className="font-semibold">{rules.duration_minutes} menit</strong> untuk {rules.total_questions} soal, dihitung mundur sejak
                                <span className="hidden lg:inline"> tombol</span> “Mulai Ujian” ditekan.
                            </li>
                            <li>
                                Pilih satu jawaban untuk setiap soal. Jawaban tersimpan otomatis<span className="hidden lg:inline"> setiap kali Anda memilih</span>.
                            </li>
                            <li>
                                <span className="lg:hidden">Buka “Daftar Soal” untuk melompat ke nomor tertentu, atau gunakan “Sebelumnya” dan “Selanjutnya”.</span>
                                <span className="hidden lg:inline">Berpindah soal melalui panel nomor soal di sebelah kiri atau tombol “Sebelumnya” dan “Selanjutnya”.</span>
                            </li>
                            <li>
                                Tekan “Ragu-ragu” untuk menandai soal yang ingin diperiksa <span className="lg:hidden">lagi</span>
                                <span className="hidden lg:inline">kembali</span>. Soal ragu-ragu yang sudah dijawab tetap dinilai.
                            </li>
                            <li>
                                Jangan memuat ulang atau menutup halaman<span className="hidden lg:inline"> selama ujian</span>. Waktu tetap berjalan.
                            </li>
                            <li>
                                <span className="hidden lg:inline">Tombol </span>“Selesai Ujian” mengakhiri sesi. <strong className="font-semibold">Jawaban tidak dapat diubah setelah dikirim.</strong>
                            </li>
                            <li>
                                Jika waktu habis, <span className="hidden lg:inline">seluruh </span>jawaban dikirim<span className="hidden lg:inline"> secara</span> otomatis.
                            </li>
                            <li>
                                Kerjakan secara mandiri tanpa bantuan orang lain atau bahan referensi
                                <span className="hidden lg:inline"> agar hasil latihan mencerminkan kemampuan Anda</span>.
                            </li>
                        </ol>
                        <Alert className="mx-7 mt-5 hidden lg:flex">{scoringSummary(rules)}</Alert>
                    </Card>

                    <Card className="order-4 flex flex-col gap-4 p-4 lg:gap-5 lg:rounded-t-none lg:px-7 lg:py-5">
                        {!running && (
                            <Checkbox
                                checked={agreed}
                                onChange={(e) => setAgreed(e.target.checked)}
                                className="text-[15px] lg:text-base"
                                label={
                                    <>
                                        Saya telah membaca dan menyetujui tata tertib simulasi, dan data peserta<span className="hidden lg:inline"> di samping</span> sudah benar.
                                    </>
                                }
                            />
                        )}
                        {startError && <Alert tone="danger">{startError}</Alert>}
                        <div className="flex flex-col gap-4 lg:flex-row-reverse lg:items-center lg:justify-between">
                            {running ? (
                                <ButtonLink to={`/ujian/${running.id}`} size="lg" className="lg:h-[46px] lg:px-8">
                                    Lanjutkan Ujian
                                    <ArrowRightIcon className="hidden lg:block" />
                                </ButtonLink>
                            ) : (
                                <Button size="lg" onClick={start} disabled={!agreed} loading={starting} className="lg:h-[46px] lg:px-8">
                                    {starting ? 'Memulai…' : 'Mulai Ujian'}
                                    <ArrowRightIcon className="hidden lg:block" />
                                </Button>
                            )}
                            {!running && !agreed && <span className="text-center text-[13px] text-ink-2 lg:hidden">Centang persetujuan untuk mengaktifkan tombol.</span>}
                            <ButtonLink to="/" variant="secondary" className="h-12 text-base lg:h-11 lg:px-[22px]">
                                Kembali
                            </ButtonLink>
                        </div>
                        {!running && !agreed && <span className="hidden text-right text-[13px] text-ink-2 lg:block">Centang persetujuan untuk mengaktifkan tombol.</span>}
                    </Card>
                </div>
            </div>
        </main>
    );
}

function Stepper() {
    const steps = ['Persiapan', 'Ujian', 'Hasil'];

    return (
        <ol aria-label="Tahapan" className="hidden items-center gap-3 text-sm lg:flex">
            {steps.map((label, i) => (
                <li key={label} className="flex items-center gap-3">
                    {i > 0 && <span aria-hidden="true" className="h-px w-8 bg-line" />}
                    <span className={cn('flex items-center gap-2', i === 0 ? 'font-semibold text-primary' : 'text-ink-2')} aria-current={i === 0 ? 'step' : undefined}>
                        <span
                            className={cn(
                                'flex size-6 items-center justify-center rounded-full text-xs',
                                i === 0 ? 'bg-primary text-white' : 'border border-line bg-surface',
                            )}
                        >
                            {i + 1}
                        </span>
                        {label}
                    </span>
                </li>
            ))}
        </ol>
    );
}
