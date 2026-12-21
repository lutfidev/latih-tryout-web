import { cn } from '@/lib/cn';

interface ScoreBarProps {
    label: string;
    score: number;
    maxScore: number;
    passingGrade: number;
    className?: string;
}

/** Bar nilai: `primary` bila memenuhi, `danger` bila di bawah ambang, garis gelap = ambang. */
export function ScoreBar({ label, score, maxScore, passingGrade, className }: ScoreBarProps) {
    const passed = score >= passingGrade;
    const pct = (value: number) => `${Math.min(100, Math.max(0, (value / maxScore) * 100))}%`;

    return (
        <div className={cn('flex flex-col gap-2', className)}>
            <div className="flex justify-between gap-4 text-sm">
                <strong className="font-semibold">{label}</strong>
                <span className="tabular-nums">
                    <strong>{score}</strong> / {maxScore} ·{' '}
                    <span className={cn('font-semibold', passed ? 'text-primary' : 'text-danger')}>{passed ? 'Memenuhi' : 'Belum memenuhi'}</span>
                </span>
            </div>
            <div role="img" aria-label={`Nilai ${score} dari ${maxScore}, ambang batas ${passingGrade}`} className="relative h-2.5 rounded-full bg-q-empty">
                <div className={cn('h-2.5 rounded-full', passed ? 'bg-primary' : 'bg-danger')} style={{ width: pct(score) }} />
                <div className="absolute -top-[5px] h-5 w-0.5 bg-ink" style={{ left: pct(passingGrade) }} />
            </div>
            <div className="relative h-4 text-xs text-ink-2" aria-hidden="true">
                <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: pct(passingGrade) }}>
                    Ambang {passingGrade}
                </span>
            </div>
        </div>
    );
}
