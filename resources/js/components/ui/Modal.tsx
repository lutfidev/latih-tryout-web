import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Dialog } from './Dialog';

interface ModalProps {
    open: boolean;
    onClose: () => void;
    title: ReactNode;
    children?: ReactNode;
    /** Tombol aksi; ditaruh di kaki modal berlatar canvas, rata kanan. */
    footer?: ReactNode;
    /** false untuk modal yang tidak boleh ditutup dengan Esc (contoh Waktu Habis). */
    dismissible?: boolean;
    className?: string;
}

/**
 * Modal sederhana (artboard Komponen): judul, teks, dan kaki berisi tombol.
 * Satu-satunya komponen yang memakai bayangan (`shadow-modal`).
 */
export function Modal({ open, onClose, title, children, footer, dismissible = true, className }: ModalProps) {
    const titleId = useId();

    return (
        <Dialog open={open} onClose={onClose} labelledBy={titleId} dismissible={dismissible} className={cn('max-w-[480px] border border-line', className)}>
            <div className="flex flex-col gap-1.5 px-5 py-4">
                <h2 id={titleId} className="text-base font-bold">
                    {title}
                </h2>
                {children && <div className="text-sm text-ink-2">{children}</div>}
            </div>
            {footer && <div className="flex flex-wrap justify-end gap-2.5 border-t border-line bg-canvas px-5 py-3">{footer}</div>}
        </Dialog>
    );
}
