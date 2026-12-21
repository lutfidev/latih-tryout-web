import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    error?: string;
    hint?: ReactNode;
}

/** Input teks berlabel. Tinggi 44px, radius 6px, ring fokus `focus-ring`. */
export function TextField({ label, error, hint, className, id, ...props }: TextFieldProps) {
    const autoId = useId();
    const inputId = id ?? autoId;
    const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

    return (
        <div className={cn('flex flex-col gap-1.5', className)}>
            <label htmlFor={inputId} className="text-sm font-semibold">
                {label}
            </label>
            <input
                id={inputId}
                aria-invalid={error ? true : undefined}
                aria-describedby={describedBy}
                className={cn(
                    'h-11 rounded-md border bg-surface px-3.5 text-base text-ink placeholder:text-ink-2/70',
                    'focus:border-primary focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus-ring',
                    error ? 'border-danger' : 'border-line',
                )}
                {...props}
            />
            {error ? (
                <p id={`${inputId}-error`} className="text-[13px] text-danger-ink">
                    {error}
                </p>
            ) : (
                hint && (
                    <p id={`${inputId}-hint`} className="text-[13px] text-ink-2">
                        {hint}
                    </p>
                )
            )}
        </div>
    );
}

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
    label: ReactNode;
}

/** Checkbox berlabel; seluruh label bisa diklik (target ≥ 44px). */
export function Checkbox({ label, className, id, ...props }: CheckboxProps) {
    const autoId = useId();
    const inputId = id ?? autoId;

    return (
        <label htmlFor={inputId} className={cn('flex min-h-11 cursor-pointer items-start gap-3 leading-normal', className)}>
            <input id={inputId} type="checkbox" className="mt-0.5 size-[22px] flex-none accent-primary lg:size-5" {...props} />
            <span>{label}</span>
        </label>
    );
}
