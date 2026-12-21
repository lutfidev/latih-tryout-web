import { cn } from '@/lib/cn';
import { StopwatchIcon } from './icons';

/** 3725 -> "1:02:05", 2832 -> "47:12". */
export function formatDuration(totalSeconds: number): string {
    const s = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(s / 3600);
    const minutes = Math.floor((s % 3600) / 60);
    const seconds = s % 60;
    const mm = String(minutes).padStart(2, '0');
    const ss = String(seconds).padStart(2, '0');

    return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

interface TimerPillProps {
    remainingSeconds: number;
    /** Dari rules.warning_seconds; di bawah nilai ini timer berwarna `danger`. */
    warningSeconds: number;
    /** Tampilkan label "Sisa waktu" di atas angka mulai `lg` (header ujian desktop). */
    labeled?: boolean;
    className?: string;
}

/** Kapsul timer di header ujian. Angka dari server, klien hanya menampilkan. */
export function TimerPill({ remainingSeconds, warningSeconds, labeled, className }: TimerPillProps) {
    const warning = remainingSeconds < warningSeconds;
    const text = formatDuration(remainingSeconds);

    return (
        <div
            role="timer"
            aria-label={`Sisa waktu ${text}`}
            className={cn(
                'inline-flex items-center gap-2 rounded-md px-3 py-1',
                warning ? 'bg-danger text-white' : 'bg-surface text-selected-ink',
                labeled && 'lg:gap-3 lg:px-4 lg:py-1.5',
                className,
            )}
        >
            <StopwatchIcon className={cn(labeled && 'lg:size-5')} />
            <span className={cn('flex flex-col', labeled ? 'leading-[1.2] lg:leading-[1.1]' : 'leading-[1.2]')}>
                {labeled && <span className={cn('hidden text-[11px] font-medium lg:block', warning ? 'text-danger-tint' : 'text-ink-2')}>Sisa waktu</span>}
                <span aria-hidden="true" className="text-timer font-bold tabular-nums">
                    {text}
                </span>
            </span>
        </div>
    );
}
