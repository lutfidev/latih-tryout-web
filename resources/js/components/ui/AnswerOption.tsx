import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface AnswerOptionProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
    label: string;
    selected: boolean;
    children: ReactNode;
}

/**
 * Pilihan jawaban: min 52px, lingkaran huruf 30px. Terpilih = latar `selected`,
 * border 2px `primary`, lingkaran terisi. Dipakai di dalam role="radiogroup".
 */
export function AnswerOption({ label, selected, className, children, ...props }: AnswerOptionProps) {
    return (
        <button
            type="button"
            role="radio"
            aria-checked={selected}
            className={cn(
                'group flex min-h-[52px] w-full items-center gap-4 rounded-lg text-left text-option transition-colors',
                selected
                    ? 'border-2 border-primary bg-selected px-[15px] py-[9px] font-medium text-selected-ink'
                    : 'border border-line bg-surface px-4 py-2.5 text-ink hover:border-focus-ring hover:bg-hover-surface focus-visible:border-focus-ring focus-visible:bg-hover-surface',
                className,
            )}
            {...props}
        >
            <span
                aria-hidden="true"
                className={cn(
                    'flex size-[30px] flex-none items-center justify-center rounded-full text-sm font-semibold',
                    selected
                        ? 'bg-primary text-white'
                        : 'border-[1.5px] border-option-ring text-q-empty-ink group-hover:border-primary group-hover:text-primary group-focus-visible:border-primary group-focus-visible:text-primary',
                )}
            >
                {label}
            </span>
            <span>{children}</span>
        </button>
    );
}
