import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type QuestionStatus = 'empty' | 'answered' | 'doubtful' | 'answered-doubtful';

export function questionStatus(answered: boolean, doubtful: boolean): QuestionStatus {
    if (doubtful) {
        return answered ? 'answered-doubtful' : 'doubtful';
    }

    return answered ? 'answered' : 'empty';
}

export const questionStatusLabel: Record<QuestionStatus, string> = {
    empty: 'Belum dijawab',
    answered: 'Sudah dijawab',
    doubtful: 'Ragu-ragu',
    'answered-doubtful': 'Dijawab + ragu-ragu',
};

const tileColors: Record<QuestionStatus, string> = {
    empty: 'bg-q-empty text-q-empty-ink',
    answered: 'bg-q-answered text-white',
    doubtful: 'bg-q-doubtful text-q-doubtful-ink',
    'answered-doubtful': 'bg-q-doubtful text-q-doubtful-ink',
};

interface TileOptions {
    status: QuestionStatus;
    active?: boolean;
    /** md = 38px (desktop), lg = 44px (mobile/target sentuh). */
    size?: 'md' | 'lg';
    className?: string;
}

function tileClasses({ status, active, size = 'md', className }: TileOptions) {
    return cn(
        'relative inline-flex flex-none items-center justify-center overflow-hidden rounded-md text-number font-semibold tabular-nums',
        size === 'md' ? 'h-[38px] min-w-[38px] px-1' : 'size-11',
        active ? 'bg-primary text-white ring-2 ring-focus-ring ring-offset-2 ring-offset-surface' : tileColors[status],
        className,
    );
}

/**
 * Penanda status yang tidak bergantung pada warna: ragu-ragu = segitiga gelap
 * kiri atas, dijawab + ragu = tambah titik hijau kanan atas.
 */
function Marks({ status }: { status: QuestionStatus }) {
    const doubtful = status === 'doubtful' || status === 'answered-doubtful';

    return (
        <>
            {doubtful && (
                <span aria-hidden="true" className="absolute top-0 left-0 size-0 border-t-[10px] border-r-[10px] border-t-q-doubtful-ink border-r-transparent" />
            )}
            {status === 'answered-doubtful' && (
                <span aria-hidden="true" className="absolute top-1 right-1 size-2 rounded-full bg-q-answered shadow-[0_0_0_1.5px_white]" />
            )}
        </>
    );
}

/** Kotak nomor soal statis (legenda). */
export function QuestionNumberTile({ number, ...options }: TileOptions & { number: number }) {
    return (
        <span aria-hidden="true" className={tileClasses(options)}>
            {number}
            <Marks status={options.status} />
        </span>
    );
}

type QuestionNumberButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & TileOptions & { number: number };

/** Tombol nomor soal di panel navigasi ujian. */
export function QuestionNumberButton({ number, status, active, size, className, ...props }: QuestionNumberButtonProps) {
    return (
        <button
            type="button"
            aria-current={active ? 'step' : undefined}
            aria-label={`Soal ${number}, ${questionStatusLabel[status].toLowerCase()}`}
            className={tileClasses({ status, active, size, className })}
            {...props}
        >
            {number}
            <Marks status={status} />
        </button>
    );
}
