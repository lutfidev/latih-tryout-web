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
    className?: string;
}

/** Kapsul timer di header ujian. Angka dari server, klien hanya menampilkan. */
export function TimerPill({ remainingSeconds, warningSeconds, className }: TimerPillProps) {
    const warning = remainingSeconds < warningSeconds;

    return (
        <div
            role="timer"
            aria-label={`Sisa waktu ${formatDuration(remainingSeconds)}`}
            className={cn(
                'inline-flex items-center gap-2 rounded-md px-3 py-1',
                warning ? 'bg-danger text-white' : 'bg-surface text-selected-ink',
                className,
            )}
        >
            <StopwatchIcon />
            <span className="text-timer font-bold tabular-nums">{formatDuration(remainingSeconds)}</span>
        </div>
    );
}
