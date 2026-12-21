import type { ReviewItem, SkdRules } from '@/types/api';

/** Filter status di Pembahasan. `answered` hanya dipakai untuk subtes berbobot (TKP). */
export type ReviewStatusFilter = 'all' | 'correct' | 'wrong' | 'answered' | 'doubtful' | 'empty';

export const statusFilterLabel: Record<ReviewStatusFilter, string> = {
    all: 'Semua',
    correct: 'Benar',
    wrong: 'Salah',
    answered: 'Dijawab',
    doubtful: 'Ragu-ragu',
    empty: 'Kosong',
};

/** Nilai `?status=` di URL (bahasa Indonesia) <-> filter. */
export const statusParam: Record<ReviewStatusFilter, string> = {
    all: '',
    correct: 'benar',
    wrong: 'salah',
    answered: 'dijawab',
    doubtful: 'ragu',
    empty: 'kosong',
};

export function parseStatusParam(value: string | null): ReviewStatusFilter {
    const found = (Object.keys(statusParam) as ReviewStatusFilter[]).find((k) => statusParam[k] === value);
    return found ?? 'all';
}

export function matchesStatus(item: ReviewItem, filter: ReviewStatusFilter): boolean {
    switch (filter) {
        case 'all':
            return true;
        case 'doubtful':
            return item.doubtful;
        case 'answered':
            return item.answer !== null;
        default:
            return item.status === filter;
    }
}

/** Pilihan filter status yang relevan untuk subtes terpilih (null = semua subtes). */
export function statusFilters(rules: SkdRules, subtest: string | null): ReviewStatusFilter[] {
    const selected = rules.subtests.find((s) => s.key === subtest);
    if (selected?.scoring === 'weighted') return ['all', 'answered', 'doubtful', 'empty'];
    return ['all', 'correct', 'wrong', 'doubtful', 'empty'];
}

/** Skor dengan tanda: 5 -> "+5", 0 -> "0". */
export function signedScore(score: number): string {
    return score > 0 ? `+${score}` : String(score);
}
