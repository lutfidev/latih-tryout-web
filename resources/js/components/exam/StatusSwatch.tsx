import type { QuestionStatus } from '@/components/ui';
import { cn } from '@/lib/cn';

const colors: Record<QuestionStatus | 'active', string> = {
    empty: 'bg-q-empty',
    answered: 'bg-q-answered',
    doubtful: 'bg-q-doubtful',
    'answered-doubtful': 'bg-q-doubtful',
    active: 'bg-primary ring-[1.5px] ring-focus-ring ring-offset-1 ring-offset-surface',
};

/**
 * Kotak kecil untuk legenda dan ringkasan (10, 14, atau 16px). Ragu-ragu tetap
 * punya segitiga gelap dan titik hijau, sama seperti nomor soal.
 */
export function StatusSwatch({ status, size = 16, outlined, className }: { status: QuestionStatus | 'active'; size?: 10 | 14 | 16; outlined?: boolean; className?: string }) {
    const doubtful = status === 'doubtful' || status === 'answered-doubtful';
    const triangle = size === 16 ? 'border-t-[6px] border-r-[6px]' : 'border-t-[5px] border-r-[5px]';

    return (
        <span
            aria-hidden="true"
            className={cn(
                'relative inline-block flex-none overflow-hidden',
                size === 16 && 'size-4 rounded-sm',
                size === 14 && 'size-3.5 rounded-[3px]',
                size === 10 && 'size-2.5 rounded-[3px]',
                colors[status],
                outlined && 'shadow-[inset_0_0_0_1px_var(--color-line-strong)]',
                className,
            )}
        >
            {doubtful && size > 10 && <span className={cn('absolute top-0 left-0 size-0 border-t-q-doubtful-ink border-r-transparent', triangle)} />}
            {status === 'answered-doubtful' && size > 10 && (
                <span className="absolute top-0.5 right-0.5 size-[5px] rounded-full bg-q-answered shadow-[0_0_0_1px_white]" />
            )}
        </span>
    );
}
