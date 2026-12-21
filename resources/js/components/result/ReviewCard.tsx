import { Badge, FlagIcon, RichText } from '@/components/ui';
import { cn } from '@/lib/cn';
import { signedScore } from '@/lib/review';
import type { ReviewItem, SkdSubtestRules } from '@/types/api';

type Option = ReviewItem['options'][number];

/** Badge status di kanan atas kartu: Benar · +5, Salah · 0, Tidak dijawab · 0, Nilai Anda · 4 dari 5 poin. */
function StatusBadge({ item, weighted }: { item: ReviewItem; weighted: boolean }) {
    const cls = 'ml-auto px-2 py-0.5 text-xs md:px-2.5 md:py-[3px] md:text-[13px]';

    if (item.status === 'empty') {
        return (
            <Badge tone="neutral" className={cls}>
                <span className="md:hidden">Kosong</span>
                <span className="hidden md:inline">Tidak dijawab</span>&nbsp;· {item.score}
            </Badge>
        );
    }
    if (weighted) {
        return (
            <Badge tone="info" className={cls}>
                <span className="hidden md:inline">Nilai Anda ·&nbsp;</span>
                {item.score} dari {item.max_points} poin
            </Badge>
        );
    }
    return (
        <Badge tone={item.status === 'correct' ? 'success' : 'danger'} className={cls}>
            {item.status === 'correct' ? 'Benar' : 'Salah'} · {signedScore(item.score)}
        </Badge>
    );
}

/** Opsi pendek (deret angka, analogi satu kata) ditampilkan 5 kolom seperti design. Di mobile hanya opsi sangat pendek (angka). */
const isShort = (options: Option[], max: number) => options.every((o) => o.body.length <= max);

function KeyedOptions({ item }: { item: ReviewItem }) {
    const short = isShort(item.options, 6);
    const shortDesktop = isShort(item.options, 14);
    const chosen = item.options.find((o) => o.label === item.answer);
    const key = item.options.find((o) => o.is_correct);

    return (
        <>
            <ul
                className={cn(
                    'grid gap-1.5 text-sm leading-[1.45] md:gap-2 md:text-[15px] md:leading-normal',
                    short ? 'grid-cols-5' : 'grid-cols-1',
                    shortDesktop ? 'tabular-nums md:grid-cols-5' : 'md:grid-cols-2',
                )}
            >
                {item.options.map((o) => {
                    const mine = o.label === item.answer;
                    const tags = [mine && 'Jawaban Anda', o.is_correct && 'Kunci'].filter(Boolean).join(' · ');
                    const tone = o.is_correct ? 'success' : mine ? 'danger' : null;

                    return (
                        <li
                            key={o.label}
                            aria-label={tags ? `${o.label}. ${o.body}, ${tags.toLowerCase()}` : undefined}
                            className={cn(
                                'flex rounded-md border px-3 py-2.5 md:px-3.5',
                                tone === 'success' && 'border-success-line bg-success-bg',
                                tone === 'danger' && 'border-danger-line bg-danger-bg',
                                !tone && 'border-line',
                                'flex-col gap-0.5',
                                short && cn('max-md:items-center max-md:px-1 max-md:text-center', tone && 'max-md:border-2', tone === 'success' && 'max-md:border-q-answered', tone === 'danger' && 'max-md:border-danger'),
                                !shortDesktop && 'md:flex-row md:items-baseline md:justify-between md:gap-3',
                            )}
                        >
                            <span>
                                {o.label}. {o.body}
                            </span>
                            {tags && (
                                <span
                                    aria-hidden="true"
                                    className={cn('text-xs font-semibold whitespace-nowrap', tone === 'success' ? 'text-success-ink' : 'text-danger-ink', short && 'max-md:hidden')}
                                >
                                    {tags}
                                </span>
                            )}
                        </li>
                    );
                })}
            </ul>
            {short && (
                <div aria-hidden="true" className="flex gap-4 text-xs font-semibold md:hidden">
                    {chosen && !chosen.is_correct && <span className="text-danger-ink">{chosen.label} = Jawaban Anda</span>}
                    {key && <span className="text-success-ink">{key.label} = {chosen?.is_correct ? 'Jawaban Anda · Kunci' : 'Kunci'}</span>}
                </div>
            )}
        </>
    );
}

function WeightedOptions({ item }: { item: ReviewItem }) {
    const top = Math.max(...item.options.map((o) => o.weight ?? 0));

    return (
        <>
            <ul className="flex flex-col gap-1.5 text-sm leading-[1.45] md:gap-2 md:text-[15px] md:leading-normal">
                {item.options.map((o) => {
                    const mine = o.label === item.answer;
                    const best = o.weight === top;
                    const detail = [mine && 'Jawaban Anda', `${o.weight ?? 0} poin`, best && 'tertinggi'].filter(Boolean).join(' · ');

                    return (
                        <li
                            key={o.label}
                            aria-label={`${o.label}. ${o.body}, ${detail.toLowerCase()}`}
                            className={cn(
                                'flex flex-col gap-1 rounded-md md:flex-row md:justify-between md:gap-4',
                                mine ? 'border-2 border-primary bg-selected px-[11px] py-[9px] md:px-[13px]' : 'border px-3 py-2.5 md:px-3.5',
                                !mine && (best ? 'border-success-line bg-success-bg' : 'border-line'),
                            )}
                        >
                            <span className="flex justify-between gap-3 md:contents">
                                <span>
                                    {o.label}. {o.body}
                                </span>
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        'flex-none tabular-nums md:hidden',
                                        mine ? 'font-bold text-selected-ink' : best ? 'font-bold text-success-ink' : 'font-semibold text-ink-2',
                                    )}
                                >
                                    {o.weight}
                                </span>
                            </span>
                            {mine && (
                                <span aria-hidden="true" className="text-xs font-semibold text-selected-ink md:hidden">
                                    Jawaban Anda
                                </span>
                            )}
                            <span
                                aria-hidden="true"
                                className={cn(
                                    'hidden flex-none tabular-nums md:inline',
                                    mine ? 'font-bold text-selected-ink' : best ? 'font-bold text-success-ink' : 'font-semibold text-ink-2',
                                )}
                            >
                                {detail}
                            </span>
                        </li>
                    );
                })}
            </ul>
            <span className="text-xs text-ink-2 md:hidden">Angka di kanan = poin setiap pilihan</span>
        </>
    );
}

/** Satu soal di Pembahasan: jawaban peserta vs kunci (atau bobot TKP) dan penjelasan. */
export function ReviewCard({ item, subtest }: { item: ReviewItem; subtest: SkdSubtestRules | undefined }) {
    const weighted = subtest?.scoring === 'weighted';

    return (
        <article id={`soal-${item.number}`} tabIndex={-1} aria-labelledby={`soal-${item.number}-judul`} className="flex scroll-mt-4 flex-col gap-3 rounded-lg border border-line bg-surface p-4 md:gap-3.5 md:px-7 md:py-[22px]">
            <div className="flex flex-wrap items-center gap-2 md:gap-2.5">
                <h3 id={`soal-${item.number}-judul`} className="text-sm font-bold md:text-[15px]">
                    No. {item.number}
                </h3>
                <Badge className="px-2 py-0.5 text-xs md:py-[3px]">
                    {subtest?.code ?? item.subtest.toUpperCase()}
                    {item.topic && <span className="hidden md:inline">&nbsp;· {item.topic}</span>}
                </Badge>
                {item.doubtful && (
                    <Badge tone="outline" className="gap-1 border-q-doubtful px-2 py-0.5 text-xs text-q-doubtful-ink md:py-[3px]">
                        <FlagIcon size={12} filled className="text-q-doubtful-icon" />
                        Ragu-ragu
                    </Badge>
                )}
                <StatusBadge item={item} weighted={weighted} />
            </div>
            <RichText source={item.body} sizeClassName="text-base leading-[1.6] md:text-[17px]" className="gap-3! md:gap-4!" />
            {weighted ? <WeightedOptions item={item} /> : <KeyedOptions item={item} />}
            {item.explanation && (
                <div className="rounded-md bg-canvas p-3 text-sm leading-[1.6] md:px-4 md:py-3.5 md:text-[15px]">
                    <strong className="font-semibold">Pembahasan.</strong>{' '}
                    <span className="text-q-empty-ink">{item.explanation}</span>
                </div>
            )}
        </article>
    );
}
