import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface DialogProps {
    open: boolean;
    onClose: () => void;
    /** id judul di dalam children (aria-labelledby). */
    labelledBy: string;
    describedBy?: string;
    /** alertdialog untuk konfirmasi dan pemberitahuan penting. */
    role?: 'dialog' | 'alertdialog';
    /** false: Esc tidak menutup (contoh Waktu Habis). */
    dismissible?: boolean;
    /**
     * center: kotak di tengah layar.
     * sheet: lembar dari bawah di mobile, kotak di tengah mulai `md`.
     * sheet-only: lembar dari bawah di semua ukuran (Daftar Soal mobile).
     */
    placement?: 'center' | 'sheet' | 'sheet-only';
    className?: string;
    children: ReactNode;
}

const placements = {
    center: 'm-auto w-[calc(100%-32px)] rounded-lg',
    sheet: 'mx-0 mt-auto mb-0 w-full max-w-none rounded-t-xl rounded-b-none md:m-auto md:w-[calc(100%-32px)] md:rounded-lg',
    'sheet-only': 'mx-0 mt-auto mb-0 w-full max-w-none rounded-t-xl rounded-b-none',
};

/**
 * Dasar semua modal: <dialog> native (fokus terkunci di dalam, latar gelap
 * lewat ::backdrop). Isi dan tata letak sepenuhnya dari children.
 */
export function Dialog({ open, onClose, labelledBy, describedBy, role = 'dialog', dismissible = true, placement = 'center', className, children }: DialogProps) {
    const ref = useRef<HTMLDialogElement>(null);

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
            role={role === 'alertdialog' ? 'alertdialog' : undefined}
            aria-labelledby={labelledBy}
            aria-describedby={describedBy}
            onCancel={(e) => {
                e.preventDefault();
                if (dismissible) onClose();
            }}
            onClick={(e) => {
                // Klik di luar kotak (di backdrop) menutup modal yang boleh ditutup.
                if (dismissible && e.target === e.currentTarget) onClose();
            }}
            className={cn('max-h-[calc(100dvh-32px)] overflow-hidden outline-none border-0 bg-surface p-0 text-ink shadow-modal', placements[placement], className)}
        >
            {children}
        </dialog>
    );
}
