import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { ReviewItem } from '@/types/api';

type Tone = 'correct' | 'wrong' | 'answered' | 'empty';

const tone = (item: ReviewItem): Tone => (item.status === 'answered' ? 'answered' : item.status);

const toneClasses: Record<Tone, string> = {
    correct: 'bg-q-answered text-white',
    // Salah: garis bahaya + garis miring, supaya tidak hanya dibedakan lewat warna.
    wrong: 'border-2 border-danger bg-danger-bg text-danger-ink',
    answered: 'border-2 border-primary bg-selected text-selected-ink',
    empty: 'bg-q-empty text-q-empty-ink',
};

const toneLabel: Record<Tone, string> = {
    correct: 'benar',
    wrong: 'salah',
    answered: 'dijawab',
    empty: 'tidak dijawab',
};

function Marks({ item }: { item: ReviewItem }) {
    return (
        <>
            {item.doubtful && (
                <span aria-hidden="true" className="absolute top-0 left-0 size-0 border-t-[10px] border-r-[10px] border-t-q-doubtful-ink border-r-transparent" />
            )}
            {item.status === 'wrong' && (
                <span aria-hidden="true" className="absolute right-0.5 bottom-0.5 size-2 rounded-full bg-danger" />
            )}
        </>
    );
}

function Swatch({ className, children }: { className: string; children?: ReactNode }) {
    return (
        <span aria-hidden="true" className={cn('relative inline-block size-4 flex-none overflow-hidden rounded-sm', className)}>
            {children}
        </span>
    );
}

interface ReviewNavProps {
    items: ReviewItem[];
    /** Kode subtes berbobot, contoh "TKP"; kosong bila tidak ada. */
    weightedCodes: string;
    onJump: (number: number) => void;
}

/** Navigasi nomor soal di Pembahasan: status tiap soal, klik untuk melompat ke kartunya. */
export function ReviewNav({ items, weightedCodes, onJump }: ReviewNavProps) {
    // Legenda hanya untuk status yang ada di daftar (misalnya tanpa Benar/Salah saat filter TKP).
    const keyed = items.some((i) => i.status === 'correct' || i.status === 'wrong');
    const weighted = weightedCodes !== '' && items.some((i) => i.status === 'answered');

    return (
        <div className="flex flex-col gap-3">
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-2 md:grid-cols-[repeat(auto-fill,38px)]">
                {items.map((item) => (
                    <li key={item.number}>
                        <button
                            type="button"
                            onClick={() => onJump(item.number)}
                            aria-label={`Soal ${item.number}, ${toneLabel[tone(item)]}${item.doubtful ? ', ragu-ragu' : ''}`}
                            className={cn(
                                'relative inline-flex h-11 w-full items-center justify-center overflow-hidden rounded-md text-number font-semibold tabular-nums md:h-[38px] md:w-[38px]',
                                toneClasses[tone(item)],
                            )}
                        >
                            {item.number}
                            <Marks item={item} />
                        </button>
                    </li>
                ))}
            </ul>
            <ul aria-label="Keterangan warna" className="flex flex-wrap gap-x-4 gap-y-2 text-[13px] text-ink-2">
                {keyed && (
                    <li className="flex items-center gap-1.5">
                        <Swatch className="bg-q-answered" /> Benar
                    </li>
                )}
                {keyed && (
                    <li className="flex items-center gap-1.5">
                        <Swatch className="border-2 border-danger bg-danger-bg">
                            <span className="absolute right-px bottom-px size-1.5 rounded-full bg-danger" />
                        </Swatch>{' '}
                        Salah
                    </li>
                )}
                {weighted && (
                    <li className="flex items-center gap-1.5">
                        <Swatch className="border-2 border-primary bg-selected" /> Dijawab ({weightedCodes})
                    </li>
                )}
                <li className="flex items-center gap-1.5">
                    <Swatch className="bg-q-empty" /> Kosong
                </li>
                <li className="flex items-center gap-1.5">
                    <Swatch className="bg-q-empty">
                        <span className="absolute top-0 left-0 size-0 border-t-[6px] border-r-[6px] border-t-q-doubtful-ink border-r-transparent" />
                    </Swatch>{' '}
                    Ragu-ragu
                </li>
            </ul>
        </div>
    );
}

interface FilterChipProps {
    pressed: boolean;
    onClick: () => void;
    children: ReactNode;
    /** Gaya terpilih kedua (latar `selected`) untuk baris status di mobile. */
    soft?: boolean;
}

/** Chip filter Pembahasan: 36px desktop, 44px mobile (target sentuh). */
export function FilterChip({ pressed, onClick, children, soft }: FilterChipProps) {
    return (
        <button
            type="button"
            aria-pressed={pressed}
            onClick={onClick}
            className={cn(
                'inline-flex h-11 flex-none items-center gap-1 rounded-full border px-4 text-sm whitespace-nowrap transition-colors md:h-9 md:px-3.5',
                pressed
                    ? soft
                        ? 'border-primary bg-selected font-semibold text-selected-ink md:bg-primary md:text-white'
                        : 'border-primary bg-primary font-semibold text-white'
                    : 'border-line bg-surface text-ink hover:bg-hover-surface',
            )}
        >
            {children}
        </button>
    );
}
