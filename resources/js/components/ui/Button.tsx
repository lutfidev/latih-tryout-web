import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { cn } from '@/lib/cn';
import { FlagIcon } from './icons';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'inverse';
export type ButtonSize = 'md' | 'lg';

interface StyleOptions {
    variant?: ButtonVariant;
    size?: ButtonSize;
    fullWidth?: boolean;
}

const base =
    'inline-flex select-none items-center justify-center gap-2.5 whitespace-nowrap rounded-md font-semibold no-underline ' +
    'transition-colors disabled:cursor-not-allowed disabled:border-transparent disabled:bg-line disabled:text-ink-2';

const variants: Record<ButtonVariant, string> = {
    primary: 'bg-primary text-white hover:bg-primary-hover active:bg-primary-pressed',
    secondary: 'border border-line bg-surface text-primary hover:bg-hover-surface active:bg-selected',
    danger: 'bg-danger text-white hover:bg-danger-ink active:bg-danger-ink',
    // Tombol putih di atas latar header (CTA Landing).
    inverse: 'bg-surface text-selected-ink hover:bg-selected active:bg-selected',
};

// md: tombol standar design (44px, padding 20px, 15/600). lg: tombol CTA (52px, 16/600).
const sizes: Record<ButtonSize, string> = {
    md: 'h-11 px-5 text-[15px]',
    lg: 'h-[52px] px-7 text-base',
};

export function buttonClasses({ variant = 'primary', size = 'md', fullWidth }: StyleOptions = {}): string {
    return cn(base, variants[variant], sizes[size], fullWidth && 'w-full');
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & StyleOptions & { loading?: boolean };

export function Button({ variant, size, fullWidth, loading, className, children, disabled, type = 'button', ...props }: ButtonProps) {
    return (
        <button
            type={type}
            className={cn(buttonClasses({ variant, size, fullWidth }), className)}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            {...props}
        >
            {children}
        </button>
    );
}

type ButtonLinkProps = LinkProps & StyleOptions;

/** Tautan bergaya tombol, untuk navigasi (Mulai Simulasi, Kembali). */
export function ButtonLink({ variant, size, fullWidth, className, ...props }: ButtonLinkProps) {
    return <Link className={cn(buttonClasses({ variant, size, fullWidth }), className)} {...props} />;
}

interface DoubtfulButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
    pressed: boolean;
    children?: ReactNode;
}

/** Tombol "Ragu-ragu": toggle dengan ikon bendera, aria-pressed. */
export function DoubtfulButton({ pressed, className, children = 'Ragu-ragu', ...props }: DoubtfulButtonProps) {
    return (
        <button
            type="button"
            aria-pressed={pressed}
            className={cn(
                'inline-flex h-11 items-center justify-center gap-2 rounded-md border border-q-doubtful px-[18px] text-[15px] text-q-doubtful-ink transition-colors',
                pressed ? 'bg-q-doubtful font-bold' : 'bg-surface font-semibold hover:bg-q-doubtful/15',
                className,
            )}
            {...props}
        >
            <FlagIcon size={16} filled={pressed} className={pressed ? 'text-q-doubtful-ink' : 'text-q-doubtful-icon'} />
            {children}
        </button>
    );
}
