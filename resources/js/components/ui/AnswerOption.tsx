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
                // Lingkaran rata atas supaya pilihan panjang (TKP) tetap rapi; satu baris tetap sejajar tengah.
                'group flex min-h-14 w-full items-start gap-3 rounded-lg border p-3 text-left text-option leading-[1.5] transition-colors md:gap-3.5 md:px-3.5 lg:min-h-[52px] lg:gap-4 lg:px-4 lg:py-2.5',
                selected
                    ? // Border 2px = border 1px + ring dalam 1px, jadi isi tidak bergeser saat dipilih.
                      'border-primary bg-selected font-medium text-selected-ink ring-1 ring-primary ring-inset'
                    : 'border-line bg-surface text-ink enabled:hover:border-focus-ring enabled:hover:bg-hover-surface focus-visible:border-focus-ring focus-visible:bg-hover-surface',
                'disabled:cursor-not-allowed',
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
                        : 'border-[1.5px] border-option-ring text-q-empty-ink group-enabled:group-hover:border-primary group-enabled:group-hover:text-primary group-focus-visible:border-primary group-focus-visible:text-primary',
                )}
            >
                {label}
            </span>
            <span className="pt-[3px]">{children}</span>
        </button>
    );
}
