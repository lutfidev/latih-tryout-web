import { useRef, type KeyboardEvent } from 'react';
import { AnswerOption, Badge, Button, CheckIcon, CloudOffIcon, RichText, SyncIcon } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { SaveStatus } from '@/lib/exam/answerQueue';
import type { ExamQuestion, SkdSubtestRules } from '@/types/api';

/** Status penyimpanan jawaban: tersimpan / menyimpan / offline. Ikon + teks, tidak hanya warna. */
export function SaveStatusIndicator({
    status,
    unsent,
    onRetry,
    compact,
    className,
}: {
    status: SaveStatus;
    unsent: number;
    onRetry?: () => void;
    /** Teks pendek untuk baris sempit di mobile. */
    compact?: boolean;
    className?: string;
}) {
    return (
        <span role="status" className={cn('flex items-center gap-1.5 text-[13px] whitespace-nowrap text-ink-2', className)}>
            {status === 'saved' && (
                <>
                    <CheckIcon size={14} className="text-q-answered" />
                    Jawaban tersimpan
                </>
            )}
            {status === 'saving' && (
                <>
                    <SyncIcon size={14} className="animate-spin text-primary [animation-duration:1.5s] motion-reduce:animate-none" />
                    Menyimpan…
                </>
            )}
            {status === 'offline' && (
                <>
                    <CloudOffIcon size={14} className="text-danger" />
                    <span className="text-danger-ink">
                        Offline · {unsent} {compact ? 'tertunda' : 'belum terkirim'}
                        {onRetry && !compact && (
                            <>
                                {' · '}
                                <button type="button" onClick={onRetry} className="font-semibold text-primary underline underline-offset-2">
                                    Coba lagi
                                </button>
                            </>
                        )}
                    </span>
                </>
            )}
        </span>
    );
}

interface QuestionViewProps {
    number: number;
    total: number;
    subtest: SkdSubtestRules | undefined;
    question: ExamQuestion | null;
    error: string | null;
    onRetryLoad: () => void;
    disabled: boolean;
    onChoose: (label: string) => void;
    saveStatus: SaveStatus;
    unsent: number;
    onRetrySave: () => void;
}

/** Kartu soal: kepala (subtes, nomor, status simpan), isi soal, dan pilihan jawaban. */
export function QuestionView({ number, total, subtest, question, error, onRetryLoad, disabled, onChoose, saveStatus, unsent, onRetrySave }: QuestionViewProps) {
    const groupRef = useRef<HTMLDivElement>(null);

    // Pola radio group: panah atas/bawah memilih pilihan sebelumnya/berikutnya.
    function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
        if (!question || disabled) return;
        const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'];
        if (!keys.includes(e.key)) return;
        e.preventDefault();
        const labels = question.options.map((o) => o.label);
        const index = question.answer ? labels.indexOf(question.answer) : -1;
        const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
        const next = labels[(index + step + labels.length) % labels.length];
        onChoose(next);
        groupRef.current?.querySelector<HTMLButtonElement>(`[data-label="${next}"]`)?.focus();
    }

    return (
        <article className="flex flex-col gap-[18px] md:rounded-lg md:border md:border-line md:bg-surface md:px-6 md:pt-5 md:pb-6 lg:gap-5 lg:px-8 lg:pt-6 lg:pb-7">
            <div className="hidden items-center justify-between gap-3 border-b border-line pb-3.5 md:flex lg:pb-4">
                <div className="flex items-center gap-3">
                    {subtest && (
                        <Badge>
                            {subtest.code}
                            <span className="hidden lg:inline">&nbsp;·&nbsp;{subtest.name}</span>
                        </Badge>
                    )}
                    <h1 className="text-[15px] font-semibold lg:text-base">
                        Soal nomor {number} <span className="font-normal text-ink-2">dari {total}</span>
                    </h1>
                </div>
                <SaveStatusIndicator status={saveStatus} unsent={unsent} onRetry={onRetrySave} />
            </div>

            {error ? (
                <div role="alert" className="flex flex-col items-start gap-3 text-[15px] text-danger-ink">
                    {error}
                    <Button variant="secondary" onClick={onRetryLoad}>
                        Muat ulang soal
                    </Button>
                </div>
            ) : !question ? (
                <div role="status" className="flex min-h-48 items-center justify-center text-ink-2">
                    Memuat soal…
                </div>
            ) : (
                <>
                    <RichText source={question.body} />
                    <div ref={groupRef} role="radiogroup" aria-label={`Pilihan jawaban soal ${number}`} onKeyDown={onKeyDown} className="flex flex-col gap-2.5">
                        {question.options.map((option, i) => {
                            const selected = question.answer === option.label;
                            const focusable = selected || (!question.answer && i === 0);
                            return (
                                <AnswerOption
                                    key={option.label}
                                    data-label={option.label}
                                    label={option.label}
                                    selected={selected}
                                    disabled={disabled}
                                    tabIndex={focusable ? 0 : -1}
                                    onClick={() => onChoose(option.label)}
                                >
                                    {option.body}
                                </AnswerOption>
                            );
                        })}
                    </div>
                </>
            )}
        </article>
    );
}
