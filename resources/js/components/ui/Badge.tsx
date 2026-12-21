import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type BadgeTone = 'subtest' | 'success' | 'danger' | 'neutral' | 'info' | 'outline';

const tones: Record<BadgeTone, string> = {
    // Badge subtes (TWK/TIU/TKP): tanpa border.
    subtest: 'bg-selected px-2.5 py-1 text-primary',
    success: 'border border-success-line bg-success-bg px-2.5 py-[3px] text-success-ink',
    danger: 'border border-danger-line bg-danger-bg px-2.5 py-[3px] text-danger-ink',
    neutral: 'border border-line bg-canvas px-2.5 py-[3px] text-q-empty-ink',
    info: 'border border-info-line bg-selected px-2.5 py-[3px] text-selected-ink',
    outline: 'border border-line bg-surface px-2.5 py-[3px] text-ink',
};

type BadgeProps = HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone };

/** Badge radius 4px, 13/600. */
export function Badge({ tone = 'subtest', className, ...props }: BadgeProps) {
    return <span className={cn('inline-flex items-center rounded-sm text-[13px] font-semibold', tones[tone], className)} {...props} />;
}

/** Penanda "SIMULASI" di header. `dark` untuk header biru tua. */
export function SimulationTag({ dark, className }: { dark?: boolean; className?: string }) {
    return (
        <span
            className={cn(
                'rounded-sm border font-semibold',
                dark
                    ? 'border-header-line px-[5px] py-0.5 text-[10px] text-header-ink-2 sm:px-1.5 sm:text-[11px]'
                    : 'border-info-line bg-selected px-1.5 py-0.5 text-[11px] text-selected-ink sm:px-2 sm:py-[3px] sm:text-xs',
                className,
            )}
        >
            SIMULASI
        </span>
    );
}
