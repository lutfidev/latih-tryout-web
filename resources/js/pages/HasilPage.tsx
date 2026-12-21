import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router';
import { ExamFooter, ExamHeader } from '@/components/layout/ExamHeader';
import { ReviewCard } from '@/components/result/ReviewCard';
import { FilterChip, ReviewNav } from '@/components/result/ReviewNav';
import { SubtestScoreCard } from '@/components/result/SubtestScoreCard';
import { Alert, Button, ButtonLink, CheckIcon, ChevronLeftIcon, CloseIcon } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { PageLoading, useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { formatDateShortWib, formatDateWib, formatDuration, formatTimeWib } from '@/lib/format';
import { matchesStatus, parseStatusParam, statusFilterLabel, statusFilters, statusParam, type ReviewStatusFilter } from '@/lib/review';
import { joinWithDan, scoringGroups, type ScoringGroup } from '@/lib/skd';
import type { Data, ExamResult, ExamSession, Paginated, ReviewItem, SkdRules } from '@/types/api';

interface ResultResponse {
    session: ExamSession;
    result: ExamResult;
}

/** Jumlah kartu pembahasan yang ditambahkan setiap "Tampilkan ... berikutnya". */
const PAGE = 10;

const FOOTER_NOTE = 'Nilai bukan hasil seleksi resmi.';

/**
 * Layar Hasil & Pembahasan (artboard HasilDesktop 1440 dan HasilMobile 390).
 * Semua angka dan status kelulusan dari server, dinilai dengan aturan yang
 * tersimpan di sesi (session.rules), bukan config saat ini.
 */
export function HasilPage() {
    const { id = '' } = useParams();
    const { user } = useAuth();
    const [data, setData] = useState<ResultResponse | null>(null);
    const [review, setReview] = useState<ReviewItem[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [reviewError, setReviewError] = useState(false);
    const [inProgress, setInProgress] = useState(false);

    useEffect(() => {
        let alive = true;
        api.get<Data<ResultResponse>>(`/exam-sessions/${id}/result`)
            .then((res) => {
                if (!alive) return;
                setData(res.data);
                // Semua soal sekaligus: filter dan navigasi nomor bekerja di klien tanpa request tambahan.
                return api.get<Paginated<ReviewItem>>(`/exam-sessions/${id}/review?per_page=${res.data.session.rules.total_questions}`).then(
                    (r) => alive && setReview(r.data),
                    () => alive && setReviewError(true),
                );
            })
            .catch((e: unknown) => {
                if (!alive) return;
                if (e instanceof ApiError && e.code === 'session_in_progress') {
                    setInProgress(true);
                    return;
                }
                setError(e instanceof ApiError && e.status === 404 ? 'Sesi tidak ditemukan.' : 'Gagal memuat hasil. Coba muat ulang halaman.');
            });
        return () => {
            alive = false;
        };
    }, [id]);

    useEffect(() => {
        if (data) document.title = `Hasil Sesi ${data.session.sequence} · Simulasi CAT SKD`;
    }, [data]);

    if (!user) return null;
    if (inProgress) return <Navigate to={`/ujian/${id}`} replace />;

    return (
        <div className="flex min-h-screen flex-col">
            <ExamHeader user={user} withHistory />
            <main className="mx-auto flex w-full max-w-[1184px] flex-col gap-4 px-4 pt-6 pb-8 md:gap-6 md:px-8 md:pt-9 md:pb-14">
                {error && (
                    <div className="flex flex-col items-start gap-4">
                        <Alert tone="danger" className="w-full">
                            {error}
                        </Alert>
                        <ButtonLink to="/riwayat" variant="secondary">
                            Ke Riwayat Tryout
                        </ButtonLink>
                    </div>
                )}
                {!data && !error && <PageLoading label="Memuat hasil…" />}
                {data && <ResultView data={data} participantNumber={user.participant_number} review={review} reviewError={reviewError} />}
            </main>
            <ExamFooter note={FOOTER_NOTE} />
        </div>
    );
}

function ResultView({
    data,
    participantNumber,
    review,
    reviewError,
}: {
    data: ResultResponse;
    participantNumber: string;
    review: ReviewItem[] | null;
    reviewError: boolean;
}) {
    const { session, result } = data;
    const rules = session.rules;
    const finishedAt = session.finished_at;
    const duration = session.duration_seconds_used !== null ? formatDuration(session.duration_seconds_used) : null;
    const timeout = session.finish_reason === 'timeout';

    // Sesuai artboard: nomor peserta di depan; mobile tanpa nomor sesi.
    const desktopMeta = [
        participantNumber,
        `Sesi ${session.sequence}`,
        finishedAt && `${timeout ? 'Waktu habis' : 'Selesai'} ${formatDateWib(finishedAt)}, ${formatTimeWib(finishedAt)}`,
        duration && `Waktu pengerjaan ${duration}`,
    ].filter(Boolean);
    const mobileMeta = [participantNumber, finishedAt && `${formatDateShortWib(finishedAt)}, ${formatTimeWib(finishedAt)}`, duration].filter(Boolean);

    return (
        <>
            <div className="flex flex-col gap-1 md:gap-3">
                <Link to="/riwayat" className="hidden w-fit items-center gap-1 text-sm text-ink-2 no-underline hover:text-primary md:flex">
                    <ChevronLeftIcon size={16} />
                    Riwayat Tryout
                </Link>
                <div className="flex flex-col gap-1 md:gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
                    <div className="flex flex-col gap-1 md:gap-1.5">
                        <h1 className="text-2xl font-bold md:text-title">Hasil Simulasi SKD</h1>
                        <p className="text-[13px] leading-normal text-ink-2 tabular-nums md:hidden">{mobileMeta.join(' · ')}</p>
                        <p className="hidden text-[15px] text-ink-2 tabular-nums md:block">{desktopMeta.join(' · ')}</p>
                        {timeout && <p className="text-[13px] text-ink-2 md:text-sm">Jawaban dikirim otomatis saat waktu habis.</p>}
                    </div>
                    <div className="hidden flex-none gap-3 md:flex">
                        <a href="#pembahasan" className="inline-flex h-11 items-center rounded-md border border-line bg-surface px-5 text-[15px] font-semibold text-primary no-underline hover:bg-hover-surface">
                            Lihat Pembahasan
                        </a>
                        <ButtonLink to="/persiapan">Ulangi Simulasi</ButtonLink>
                    </div>
                </div>
            </div>

            <StatusSection session={session} result={result} />

            <section aria-label="Nilai per subtes" className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4 lg:gap-6">
                {result.subtests.map((s) => (
                    <SubtestScoreCard key={s.key} subtest={s} />
                ))}
            </section>

            <RulesSection rules={rules} />

            <div className="flex flex-col gap-2.5 md:hidden">
                <a href="#pembahasan" className="inline-flex h-[50px] items-center justify-center rounded-md bg-primary text-base font-semibold text-white no-underline hover:bg-primary-hover">
                    Lihat Pembahasan
                </a>
                <ButtonLink to="/persiapan" variant="secondary" className="h-[50px] text-base">
                    Ulangi Simulasi
                </ButtonLink>
            </div>

            <ReviewSection rules={rules} items={review} failed={reviewError} />
        </>
    );
}

function StatusSection({ session, result }: { session: ExamSession; result: ExamResult }) {
    const passed = result.passed;
    const codes = result.subtests.map((s) => s.code);
    const failed = result.subtests.filter((s) => !s.passed).map((s) => s.code);
    const title = passed ? 'Memenuhi Nilai Ambang Batas' : 'Tidak Memenuhi Nilai Ambang Batas';
    const detail = passed
        ? `Nilai ${joinWithDan(codes)} masing-masing mencapai ambang batas simulasi.`
        : `Nilai ${joinWithDan(failed)} belum mencapai ambang batas simulasi.`;
    const counts = session.counts;
    const correct = result.subtests.reduce((n, s) => n + (s.correct ?? 0), 0);
    const wrong = result.subtests.reduce((n, s) => n + (s.wrong ?? 0), 0);
    const empty = result.total_questions - result.answered;
    const keyedCodes = joinWithDan(result.subtests.filter((s) => s.scoring !== 'weighted').map((s) => s.code));

    const Icon = passed ? CheckIcon : CloseIcon;
    const accent = passed ? 'border-t-q-answered' : 'border-t-danger';

    const summary = [
        { label: 'Benar', value: correct, hint: keyedCodes },
        { label: 'Salah', value: wrong, hint: keyedCodes },
        { label: 'Kosong', value: empty },
        ...(counts ? [{ label: 'Ragu-ragu', value: counts.doubtful }] : []),
    ];

    return (
        <section aria-label="Status kelulusan" className="flex flex-col overflow-hidden rounded-lg border border-line bg-surface">
            <div className="flex flex-col md:flex-row">
                <div className={cn('flex flex-1 flex-col gap-4 border-t-4 px-4 pt-5 pb-4 md:flex-row md:items-center md:gap-5 md:px-8 md:py-7', accent)}>
                    <div className="flex items-center gap-3 md:contents">
                        <span className={cn('flex size-11 flex-none items-center justify-center rounded-full md:size-14', passed ? 'bg-q-answered' : 'bg-danger')}>
                            <Icon size={22} strokeWidth={3} className="text-white md:size-7" />
                        </span>
                        <div className="flex flex-col gap-1">
                            <span className="hidden text-[13px] font-semibold tracking-[0.4px] text-ink-2 uppercase md:block">Status</span>
                            <strong className={cn('text-[19px] leading-[1.3] font-bold md:text-[22px] md:leading-[1.3] lg:text-[26px] lg:leading-normal', passed ? 'text-success-ink' : 'text-danger-ink')}>{title}</strong>
                            <span className="hidden text-[15px] text-ink-2 md:block">{detail}</span>
                        </div>
                    </div>
                    <p className="text-sm leading-normal text-ink-2 md:hidden">{detail}</p>
                </div>
                <div className={cn('flex flex-none items-end justify-between gap-1 border-line px-4 pb-4 md:w-[232px] md:flex-col lg:w-[280px] md:items-start md:justify-center md:border-t-4 md:border-l md:bg-canvas md:px-6 md:py-7 lg:px-8', accent)}>
                    <div className="flex w-full items-end justify-between border-t border-line pt-3.5 md:flex-col md:items-start md:gap-1 md:border-0 md:pt-0">
                        <div className="flex flex-col gap-0.5 md:gap-1">
                            <span className="text-xs font-semibold tracking-[0.4px] text-ink-2 uppercase md:text-[13px]">Nilai total</span>
                            <span className="text-4xl leading-[1.1] font-bold tabular-nums md:text-[40px] lg:text-[44px]">
                                {result.total_score} <span className="text-[17px] font-medium text-ink-2 md:text-xl">/ {result.total_max_score}</span>
                            </span>
                        </div>
                        <span className="text-[13px] text-ink-2 tabular-nums md:text-sm">
                            <span className="md:hidden">
                                {result.answered}/{result.total_questions} dijawab
                            </span>
                            <span className="hidden md:inline">
                                {result.answered} dari {result.total_questions} soal dijawab
                            </span>
                        </span>
                    </div>
                </div>
            </div>
            <dl aria-label="Ringkasan jawaban" className="flex flex-wrap gap-x-5 gap-y-2 border-t border-line px-4 py-3 text-[13px] text-ink-2 md:gap-x-10 md:px-8 md:py-4">
                {summary.map((s) => (
                    <div key={s.label} className="flex items-baseline gap-1.5 md:gap-2">
                        <dt>
                            {s.label}
                            {s.hint && <span className="sr-only"> ({s.hint})</span>}
                        </dt>
                        <dd className="text-[15px] font-bold text-ink tabular-nums md:text-[17px]">{s.value}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

/** Aturan penilaian dari salinan aturan di sesi. */
function groupRule(group: ScoringGroup): string {
    const s = group.sample;
    const max =
        group.subtests.length === 1 ? `Maksimal ${s.max_score}.` : `Maksimal ${group.subtests.map((x) => `${x.code} ${x.max_score}`).join(', ')}.`;
    return group.scoring === 'weighted'
        ? `tidak ada jawaban salah; tiap pilihan bernilai ${s.min_points}–${s.max_points}. ${max}`
        : `benar ${s.correct_points && s.correct_points > 0 ? '+' : ''}${s.correct_points}, salah atau kosong ${s.wrong_points}. ${max}`;
}

function RulesSection({ rules }: { rules: SkdRules }) {
    const groups = scoringGroups(rules);
    const grades = rules.subtests.map((s) => `${s.code} ${s.passing_grade}`).join(', ');
    const all = rules.subtests.length === 3 ? 'Ketiganya' : rules.subtests.length === 2 ? 'Keduanya' : 'Semuanya';
    const title = (g: ScoringGroup) => g.subtests.map((s) => s.code).join(' & ');

    return (
        <>
            <section aria-labelledby="aturan" className="hidden gap-6 rounded-lg border border-line bg-surface px-6 py-5 text-sm leading-[1.55] text-ink-2 md:grid md:grid-cols-2 lg:grid-cols-[200px_repeat(3,minmax(0,1fr))]">
                <h2 id="aturan" className="text-base font-semibold text-ink md:col-span-2 lg:col-span-1">
                    Aturan penilaian
                </h2>
                {groups.map((g) => (
                    <p key={title(g)}>
                        <strong className="font-semibold text-ink">{title(g)}:</strong> {groupRule(g)}
                    </p>
                ))}
                <p>
                    <strong className="font-semibold text-ink">Ambang batas simulasi:</strong> {grades}. {all} harus terpenuhi.
                </p>
            </section>
            <details open className="rounded-lg border border-line bg-surface md:hidden">
                <summary className="flex min-h-12 cursor-pointer items-center px-4 text-[15px] font-semibold">Aturan penilaian</summary>
                <ul className="flex list-disc flex-col gap-1.5 pr-4 pb-4 pl-[34px] text-sm leading-[1.55] text-ink-2">
                    {groups.map((g) => (
                        <li key={title(g)}>
                            {title(g)}: {groupRule(g).replace(/ Maksimal [^]*$/, '')}
                        </li>
                    ))}
                    <li>Ambang batas simulasi: {grades}.</li>
                </ul>
            </details>
        </>
    );
}

function ReviewSection({ rules, items, failed }: { rules: SkdRules; items: ReviewItem[] | null; failed: boolean }) {
    const [params, setParams] = useSearchParams();
    const subtestParam = params.get('subtes');
    const subtest = rules.subtests.some((s) => s.key === subtestParam) ? subtestParam : null;
    const available = statusFilters(rules, subtest);
    const parsed = parseStatusParam(params.get('status'));
    const status: ReviewStatusFilter = available.includes(parsed) ? parsed : 'all';
    const [visible, setVisible] = useState(PAGE);
    const [navOpen, setNavOpen] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches);
    const [pendingJump, setPendingJump] = useState<number | null>(null);

    const subtestByKey = useMemo(() => new Map(rules.subtests.map((s) => [s.key, s])), [rules]);
    const keyedCodes = joinWithDan(rules.subtests.filter((s) => s.scoring !== 'weighted').map((s) => s.code));
    const weightedCodes = rules.subtests.filter((s) => s.scoring === 'weighted').map((s) => s.code).join(', ');

    const inSubtest = useMemo(() => (items ?? []).filter((i) => !subtest || i.subtest === subtest), [items, subtest]);
    const filtered = useMemo(() => inSubtest.filter((i) => matchesStatus(i, status)), [inSubtest, status]);
    const shown = filtered.slice(0, visible);

    const setFilter = (next: { subtes?: string | null; status?: ReviewStatusFilter }) => {
        const p = new URLSearchParams(params);
        if (next.subtes !== undefined) {
            if (next.subtes) p.set('subtes', next.subtes);
            else p.delete('subtes');
        }
        const st = next.status ?? status;
        const nextAvailable = statusFilters(rules, next.subtes !== undefined ? next.subtes : subtest);
        if (st !== 'all' && nextAvailable.includes(st)) p.set('status', statusParam[st]);
        else p.delete('status');
        setParams(p, { replace: true, preventScrollReset: true });
        setVisible(PAGE);
    };

    const jump = useCallback(
        (number: number) => {
            const index = filtered.findIndex((i) => i.number === number);
            if (index >= visible) setVisible(Math.ceil((index + 1) / PAGE) * PAGE);
            setPendingJump(number);
        },
        [filtered, visible],
    );

    useEffect(() => {
        if (pendingJump === null) return;
        const el = document.getElementById(`soal-${pendingJump}`);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            el.focus({ preventScroll: true });
        }
        setPendingJump(null);
    }, [pendingJump, visible]);

    const subtestLabel = subtest ? subtestByKey.get(subtest)?.code : 'Semua subtes';
    const statusLabel = status === 'all' ? 'Semua status' : statusFilterLabel[status];
    const count = (f: ReviewStatusFilter) => inSubtest.filter((i) => matchesStatus(i, f)).length;
    const remaining = filtered.length - shown.length;

    return (
        <section id="pembahasan" aria-labelledby="pembahasan-judul" className="flex scroll-mt-4 flex-col gap-3 pt-3 md:gap-4 md:pt-2">
            <div className="flex flex-col gap-1">
                <h2 id="pembahasan-judul" className="text-xl font-bold md:text-[22px]">
                    Pembahasan Soal
                </h2>
                {items && (
                    <span className="hidden text-sm text-ink-2 md:block">
                        Menampilkan {shown.length} dari {filtered.length} soal · Filter: {subtestLabel}, {statusLabel}
                    </span>
                )}
            </div>

            {failed && <Alert tone="danger">Gagal memuat pembahasan. Coba muat ulang halaman.</Alert>}
            {!items && !failed && <PageLoading label="Memuat pembahasan…" />}

            {items && (
                <>
                    <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:gap-x-6 md:gap-y-3 md:rounded-lg md:border md:border-line md:bg-surface md:px-4 md:py-3">
                        <div role="group" aria-label="Filter subtes" className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 md:mx-0 md:overflow-visible md:px-0">
                            <span className="mr-1 hidden text-[13px] font-semibold text-ink-2 md:inline">Subtes</span>
                            <FilterChip pressed={!subtest} onClick={() => setFilter({ subtes: null })}>
                                Semua
                            </FilterChip>
                            {rules.subtests.map((s) => (
                                <FilterChip key={s.key} pressed={subtest === s.key} onClick={() => setFilter({ subtes: s.key })}>
                                    {s.code}
                                </FilterChip>
                            ))}
                        </div>
                        <span aria-hidden="true" className="hidden h-7 w-px bg-line lg:block" />
                        <div role="group" aria-label="Filter status jawaban" className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
                            <span className="mr-1 hidden text-[13px] font-semibold text-ink-2 md:inline">Status</span>
                            {available.map((f) => (
                                <FilterChip key={f} soft pressed={status === f} onClick={() => setFilter({ status: f })}>
                                    {f === 'all' ? (
                                        <>
                                            <span className="md:hidden">Semua status</span>
                                            <span className="hidden md:inline">Semua</span>
                                        </>
                                    ) : (
                                        <>
                                            {statusFilterLabel[f]} <span className={cn(status === f ? 'md:text-white' : 'text-ink-2')}>{count(f)}</span>
                                        </>
                                    )}
                                </FilterChip>
                            ))}
                        </div>
                        {keyedCodes && subtestByKey.get(subtest ?? '')?.scoring !== 'weighted' && <span className="hidden text-[13px] text-ink-2 md:ml-auto md:inline">Status benar/salah berlaku untuk {keyedCodes}</span>}
                    </div>

                    <span className="text-[13px] text-ink-2 md:hidden">
                        Menampilkan {shown.length} dari {filtered.length} soal{weightedCodes && ` · ${weightedCodes} ditampilkan dengan poin`}
                    </span>

                    {filtered.length > 0 && (
                        <details open={navOpen} onToggle={(e) => setNavOpen(e.currentTarget.open)} className="rounded-lg border border-line bg-surface">
                            <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 px-4 text-[15px] font-semibold md:px-6">
                                Navigasi nomor soal
                                <span className="text-[13px] font-normal text-ink-2 tabular-nums">{filtered.length} soal</span>
                            </summary>
                            <div className="border-t border-line px-4 py-4 md:px-6">
                                <ReviewNav items={filtered} weightedCodes={weightedCodes} onJump={jump} />
                            </div>
                        </details>
                    )}

                    {filtered.length === 0 && (
                        <div className="rounded-lg border border-line bg-surface px-4 py-8 text-center text-[15px] text-ink-2">Tidak ada soal dengan filter ini.</div>
                    )}

                    {shown.map((item) => (
                        <ReviewCard key={item.number} item={item} subtest={subtestByKey.get(item.subtest)} />
                    ))}

                    {remaining > 0 && (
                        <div className="flex justify-center md:pt-2">
                            <Button variant="secondary" onClick={() => setVisible((v) => v + PAGE)} className="h-12 w-full text-[15px] md:h-11 md:w-auto md:px-6">
                                Tampilkan {Math.min(PAGE, remaining)} soal berikutnya
                            </Button>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}
