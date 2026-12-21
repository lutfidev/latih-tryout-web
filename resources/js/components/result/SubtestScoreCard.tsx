import { Badge, CheckIcon, CloseIcon } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDecimal } from '@/lib/format';
import type { SubtestResult } from '@/types/api';

const pct = (value: number, max: number) => `${Math.min(100, Math.max(0, max > 0 ? (value / max) * 100 : 0))}%`;

/** Badge Memenuhi / Tidak memenuhi: ikon + teks, tidak hanya warna. */
export function PassBadge({ passed, className }: { passed: boolean; className?: string }) {
    return (
        <Badge tone={passed ? 'success' : 'danger'} className={cn('flex-none gap-1.5 text-xs whitespace-nowrap md:text-[13px]', className)}>
            {passed ? <CheckIcon size={12} strokeWidth={3} /> : <CloseIcon size={12} strokeWidth={3} />}
            {passed ? 'Memenuhi' : 'Tidak memenuhi'}
        </Badge>
    );
}

/** Bar nilai subtes: `primary` bila memenuhi, `danger` bila di bawah ambang, garis gelap = ambang. */
function SubtestBar({ subtest }: { subtest: SubtestResult }) {
    const { score, max_score: max, passing_grade: grade, passed } = subtest;
    const gap = max > 0 ? (max - grade) / max : 0;
    const maxLabel = gap > 0.35 ? 'md:inline' : gap > 0.2 ? 'lg:inline' : null;

    return (
        <div className="flex flex-col gap-1.5">
            <div role="img" aria-label={`Nilai ${score} dari ${max}, ambang batas ${grade}`} className="relative mt-1 h-2.5 rounded-full bg-q-empty md:mt-0">
                <div className={cn('h-2.5 rounded-full', passed ? 'bg-primary' : 'bg-danger')} style={{ width: pct(score, max) }} />
                <div className="absolute -top-[5px] h-5 w-0.5 bg-ink" style={{ left: pct(grade, max) }} />
            </div>
            <div aria-hidden="true" className="relative h-4 text-xs text-ink-2 tabular-nums md:h-[18px]">
                <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: pct(grade, max) }}>
                    Ambang {grade}
                </span>
                {/* Label maksimal disembunyikan bila terlalu dekat dengan label ambang; kartu di tablet lebih sempit. */}
                {maxLabel && <span className={cn('absolute right-0 hidden', maxLabel)}>{max}</span>}
            </div>
        </div>
    );
}

function Stat({ label, value, suffix }: { label: string; value: string | number; suffix?: string }) {
    return (
        <span>
            {label}
            <br />
            <strong className="text-[17px] font-bold text-ink tabular-nums">{value}</strong>
            {suffix && ` ${suffix}`}
        </span>
    );
}

/** Kartu nilai satu subtes (TWK/TIU/TKP) di layar Hasil. */
export function SubtestScoreCard({ subtest }: { subtest: SubtestResult }) {
    const weighted = subtest.scoring === 'weighted';
    const average = subtest.average_points !== null ? formatDecimal(subtest.average_points) : '–';
    const shortName = subtest.name.replace(/^Tes\s+/, '');
    const mobileStats = weighted
        ? `Dijawab ${subtest.answered} · Rata-rata ${average} poin`
        : `Benar ${subtest.correct ?? 0} · Salah ${subtest.wrong ?? 0} · Kosong ${subtest.empty}`;

    return (
        <article className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4 md:gap-4 md:p-5 lg:gap-[18px] lg:p-6">
            <div className="flex items-center justify-between gap-3 md:flex-col md:items-start md:gap-2 lg:flex-row lg:items-center lg:gap-3">
                <div className="flex flex-col gap-0.5">
                    <h2 className="text-base font-bold md:text-lg">
                        {subtest.code} <span className="text-[13px] font-normal text-ink-2 md:hidden">{shortName}</span>
                    </h2>
                    <span className="hidden text-[13px] text-ink-2 md:block">{subtest.name}</span>
                </div>
                <PassBadge passed={subtest.passed} />
            </div>
            <div className="text-[28px] leading-none font-bold tabular-nums md:text-[32px] lg:text-4xl">
                {subtest.score} <span className="text-[15px] font-medium text-ink-2 md:text-[17px]">/ {subtest.max_score}</span>
            </div>
            <SubtestBar subtest={subtest} />
            <span className="text-[13px] text-ink-2 tabular-nums md:hidden">{mobileStats}</span>
            <div className="hidden grid-cols-3 border-t border-line pt-3.5 text-[13px] text-ink-2 md:grid">
                {weighted ? (
                    <>
                        <Stat label="Dijawab" value={subtest.answered} />
                        <Stat label="Kosong" value={subtest.empty} />
                        <Stat label="Rata-rata" value={average} suffix="poin" />
                    </>
                ) : (
                    <>
                        <Stat label="Benar" value={subtest.correct ?? 0} />
                        <Stat label="Salah" value={subtest.wrong ?? 0} />
                        <Stat label="Kosong" value={subtest.empty} />
                    </>
                )}
            </div>
        </article>
    );
}
