import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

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
 * Modal berbasis <dialog> native: fokus terkunci di dalam, Esc menutup.
 * Satu-satunya komponen yang memakai bayangan (`shadow-modal`).
 */
export function Modal({ open, onClose, title, children, footer, dismissible = true, className }: ModalProps) {
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;

        if (open && !dialog.open) {
            dialog.showModal();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    return (
        <dialog
            ref={ref}
            aria-labelledby={titleId}
            onCancel={(e) => {
                e.preventDefault();
                if (dismissible) onClose();
            }}
            className={cn(
                'm-auto w-[calc(100%-32px)] max-w-[480px] overflow-hidden rounded-lg border border-line bg-surface p-0 text-ink shadow-modal',
                className,
            )}
        >
            <div className="flex flex-col gap-1.5 px-5 py-4">
                <h2 id={titleId} className="text-base font-bold">
                    {title}
                </h2>
                {children && <div className="text-sm text-ink-2">{children}</div>}
            </div>
            {footer && <div className="flex flex-wrap justify-end gap-2.5 border-t border-line bg-canvas px-5 py-3">{footer}</div>}
        </dialog>
    );
}
