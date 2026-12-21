import { useEffect, useId, useRef, useState } from 'react';
import { Button, CloseIcon, Dialog, LogOutIcon, QuestionNumberButton, questionStatus } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { ExamCounts, QuestionState } from '@/lib/exam/counts';
import { questionRanges } from '@/lib/skd';
import type { SkdRules } from '@/types/api';
import { StatusSwatch } from './StatusSwatch';

interface Section {
    key: string;
    code: string;
    from: number;
    to: number;
    items: QuestionState[];
}

export function sectionsOf(rules: SkdRules, items: QuestionState[]): Section[] {
    const ranges = questionRanges(rules);
    return rules.subtests.map((s) => ({
        key: s.key,
        code: s.code,
        from: ranges[s.key].from,
        to: ranges[s.key].to,
        items: items.filter((q) => q.subtest === s.key),
    }));
}

/** Kotak ringkasan Dijawab / Ragu-ragu / Belum dijawab (desktop dan lembar mobile). */
export function CountBoxes({ counts, className, large }: { counts: ExamCounts; className?: string; large?: boolean }) {
    const boxes = [
        { value: counts.answered, label: 'Dijawab', color: 'text-q-answered' },
        { value: counts.doubtful, label: 'Ragu-ragu', color: 'text-q-doubtful-icon' },
        { value: counts.empty, label: 'Belum dijawab', color: 'text-q-empty-ink' },
    ];

    return (
        <dl className={cn('grid grid-cols-3 gap-2', className)}>
            {boxes.map((b) => (
                <div key={b.label} className={cn('flex flex-col gap-0.5 rounded-md border border-line', large ? 'p-2.5' : 'px-2.5 py-2')}>
                    <dt className="order-2 text-xs text-ink-2">{b.label}</dt>
                    <dd className={cn('font-bold tabular-nums', large ? 'text-[22px]' : 'text-xl', b.color)}>{b.value}</dd>
                </div>
            ))}
        </dl>
    );
}

/** Legenda lengkap lima status (desktop dan lembar mobile). */
export function NavLegend({ className }: { className?: string }) {
    return (
        <ul className={cn('grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-q-empty-ink', className)}>
            <li className="flex items-center gap-2">
                <StatusSwatch status="empty" />
                Belum dijawab
            </li>
            <li className="flex items-center gap-2">
                <StatusSwatch status="answered" />
                Sudah dijawab
            </li>
            <li className="flex items-center gap-2">
                <StatusSwatch status="doubtful" />
                Ragu-ragu
            </li>
            <li className="flex items-center gap-2">
                <StatusSwatch status="answered-doubtful" />
                Dijawab + ragu
            </li>
            <li className="flex items-center gap-2">
                <StatusSwatch status="active" />
                Soal aktif
            </li>
        </ul>
    );
}

function NumberGrid({ items, current, onSelect, size, className }: { items: QuestionState[]; current: number; onSelect: (n: number) => void; size: 'md' | 'lg'; className?: string }) {
    return (
        <div className={cn('grid grid-cols-5', className)}>
            {items.map((q) => (
                <QuestionNumberButton
                    key={q.number}
                    number={q.number}
                    status={questionStatus(q.answered, q.doubtful)}
                    active={q.number === current}
                    size={size}
                    className="w-full"
                    onClick={() => onSelect(q.number)}
                />
            ))}
        </div>
    );
}

/** Gulir nomor aktif ke area terlihat saat soal berpindah. */
function useScrollActiveIntoView(current: number) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        ref.current?.querySelector('[aria-current="step"]')?.scrollIntoView({ block: 'nearest' });
    }, [current]);
    return ref;
}

interface PanelProps {
    rules: SkdRules;
    items: QuestionState[];
    counts: ExamCounts;
    current: number;
    onSelect: (n: number) => void;
    className?: string;
}

/**
 * Panel nomor soal di samping (tablet 232px, desktop 300px), artboard
 * UjianTablet dan UjianDesktop. Atur `display` (flex/hidden) lewat className.
 */
export function QuestionNavPanel({ rules, items, counts, current, onSelect, className }: PanelProps) {
    const sections = sectionsOf(rules, items);
    const scrollRef = useScrollActiveIntoView(current);

    return (
        <aside aria-label="Navigasi nomor soal" className={cn('w-[232px] flex-none flex-col border-r border-line bg-surface lg:w-[300px]', className)}>
            {/* Desktop: judul + kotak ringkasan. Tablet: daftar ringkas. */}
            <div className="hidden flex-none flex-col gap-3 border-b border-line px-4 pt-4 pb-3 lg:flex">
                <div className="flex items-baseline justify-between">
                    <h2 className="text-[15px] font-semibold">Nomor Soal</h2>
                    <span className="text-[13px] text-ink-2">{rules.total_questions} soal</span>
                </div>
                <CountBoxes counts={counts} />
            </div>
            <dl className="flex flex-none flex-col gap-1.5 border-b border-line p-3 text-[13px] lg:hidden">
                {[
                    { label: 'Dijawab', value: counts.answered, swatch: <StatusSwatch status="answered" size={10} /> },
                    { label: 'Ragu-ragu', value: counts.doubtful, swatch: <StatusSwatch status="doubtful" size={10} /> },
                    { label: 'Belum dijawab', value: counts.empty, swatch: <StatusSwatch status="empty" size={10} outlined /> },
                ].map((row) => (
                    <div key={row.label} className="flex justify-between">
                        <dt className="flex items-center gap-1.5">
                            {row.swatch}
                            {row.label}
                        </dt>
                        <dd className="font-bold tabular-nums">{row.value}</dd>
                    </div>
                ))}
            </dl>

            <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-3 lg:gap-4 lg:px-4 lg:py-3.5">
                {sections.map((s) => (
                    <section key={s.key} aria-label={`${s.code}, soal ${s.from} sampai ${s.to}`} className="flex flex-col gap-1.5 lg:gap-2">
                        <div className="flex justify-between text-xs font-semibold tracking-[0.3px] text-ink-2">
                            <span>{s.code}</span>
                            <span className="font-medium">
                                <span className="hidden lg:inline">Soal </span>
                                {s.from}–{s.to}
                            </span>
                        </div>
                        <NumberGrid items={s.items} current={current} onSelect={onSelect} size="md" className="gap-[5px] lg:gap-1.5" />
                    </section>
                ))}
            </div>

            <div className="flex-none border-t border-line">
                <NavLegend className="hidden px-4 pt-3 pb-3.5 lg:grid" />
                <ul className="flex flex-col gap-1.5 px-3 pt-2.5 pb-3 text-xs text-q-empty-ink lg:hidden">
                    <li className="flex items-center gap-2">
                        <StatusSwatch status="doubtful" size={14} />
                        Sudut gelap: ditandai ragu-ragu
                    </li>
                    <li className="flex items-center gap-2">
                        <StatusSwatch status="answered-doubtful" size={14} />
                        Titik hijau: ragu, sudah dijawab
                    </li>
                    <li className="flex items-center gap-2">
                        <StatusSwatch status="active" size={14} />
                        Soal aktif
                    </li>
                </ul>
            </div>
        </aside>
    );
}

interface SheetProps extends PanelProps {
    open: boolean;
    onClose: () => void;
    onFinish: () => void;
}

/** Lembar "Daftar Soal" di mobile (artboard UjianMobileDaftarSoal): satu subtes per tab. */
export function QuestionListSheet({ open, onClose, onFinish, rules, items, counts, current, onSelect }: SheetProps) {
    const titleId = useId();
    const sections = sectionsOf(rules, items);
    const currentKey = items.find((q) => q.number === current)?.subtest ?? sections[0]?.key;
    const [tab, setTab] = useState(currentKey);
    const scrollRef = useScrollActiveIntoView(current);

    // Saat dibuka, tampilkan subtes dari soal yang sedang aktif.
    useEffect(() => {
        if (open) setTab(currentKey);
    }, [open, currentKey]);

    const section = sections.find((s) => s.key === tab) ?? sections[0];

    return (
        <Dialog open={open} onClose={onClose} labelledBy={titleId} placement="sheet-only" className="h-[min(700px,calc(100dvh-48px))] max-h-none">
            <div className="flex h-full flex-col">
                <div aria-hidden="true" className="flex flex-none justify-center pt-2 pb-1">
                    <span className="h-1 w-10 rounded-xs bg-line-strong" />
                </div>
                <div className="flex flex-none items-center justify-between pr-2 pl-4">
                    <h2 id={titleId} className="text-lg font-bold">
                        Daftar Soal
                    </h2>
                    <button type="button" aria-label="Tutup daftar soal" onClick={onClose} className="flex size-11 items-center justify-center rounded-md text-ink">
                        <CloseIcon size={22} />
                    </button>
                </div>

                <CountBoxes counts={counts} className="flex-none px-4 pt-2 pb-3" />

                <div role="tablist" aria-label="Subtes" className="mx-4 grid flex-none grid-cols-3 gap-1 rounded-lg bg-canvas p-1">
                    {sections.map((s) => {
                        const selected = s.key === section?.key;
                        return (
                            <button
                                key={s.key}
                                type="button"
                                role="tab"
                                id={`${titleId}-tab-${s.key}`}
                                aria-selected={selected}
                                aria-controls={`${titleId}-panel`}
                                onClick={() => setTab(s.key)}
                                className={cn('h-11 rounded-md text-sm', selected ? 'border border-line bg-surface font-semibold text-selected-ink' : 'font-medium text-ink-2')}
                            >
                                {s.code}{' '}
                                <span className={cn(selected && 'font-normal text-ink-2')}>
                                    {s.from}–{s.to}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div ref={scrollRef} id={`${titleId}-panel`} role="tabpanel" aria-labelledby={`${titleId}-tab-${section?.key}`} className="min-h-0 flex-1 overflow-y-auto px-4 py-3.5">
                    {section && (
                        <NumberGrid
                            items={section.items}
                            current={current}
                            onSelect={(n) => {
                                onSelect(n);
                                onClose();
                            }}
                            size="lg"
                            className="gap-2"
                        />
                    )}
                    <NavLegend className="mt-[18px] border-t border-line pt-3.5" />
                </div>

                <div className="flex-none border-t border-line px-4 pt-3 pb-4">
                    <Button variant="danger" fullWidth onClick={onFinish} className="max-md:h-12 max-md:text-base">
                        <LogOutIcon />
                        Selesai Ujian
                    </Button>
                </div>
            </div>
        </Dialog>
    );
}
