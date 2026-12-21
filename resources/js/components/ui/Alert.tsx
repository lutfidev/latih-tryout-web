import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { CheckIcon, CloseIcon, InfoIcon } from './icons';

interface AlertProps {
    tone?: 'info' | 'danger';
    children: ReactNode;
    className?: string;
}

/**
 * Kotak keterangan. `info`: latar canvas + ikon info (catatan penilaian).
 * `danger`: pesan error (role="alert").
 */
export function Alert({ tone = 'info', children, className }: AlertProps) {
    const danger = tone === 'danger';

    return (
        <div
            role={danger ? 'alert' : 'note'}
            className={cn(
                'flex gap-3 rounded-md border px-[18px] py-4 text-sm leading-[1.55]',
                danger ? 'border-danger-line bg-danger-bg text-danger-ink' : 'border-line bg-canvas text-ink-2',
                className,
            )}
        >
            <InfoIcon className={cn('mt-px flex-none', danger ? 'text-danger' : 'text-primary')} />
            <div>{children}</div>
        </div>
    );
}

interface StatusBannerProps {
    passed: boolean;
    title: ReactNode;
    detail?: ReactNode;
    className?: string;
}

/** Status Memenuhi / Tidak Memenuhi Nilai Ambang Batas. Ikon + teks, tidak hanya warna. */
export function StatusBanner({ passed, title, detail, className }: StatusBannerProps) {
    return (
        <div
            className={cn(
                'flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-l-4 px-3.5 py-3',
                passed ? 'border-success-line border-l-q-answered bg-success-bg' : 'border-danger-line border-l-danger bg-danger-bg',
                className,
            )}
        >
            {passed ? <CheckIcon strokeWidth={3} className="text-q-answered" /> : <CloseIcon strokeWidth={3} className="text-danger" />}
            <strong className={cn('text-[15px] font-bold', passed ? 'text-success-ink' : 'text-danger-ink')}>{title}</strong>
            {detail && <span className={cn('text-[13px]', passed ? 'text-success-ink' : 'text-danger-ink')}>{detail}</span>}
        </div>
    );
}
