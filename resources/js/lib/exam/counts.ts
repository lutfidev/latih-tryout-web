import type { ExamSessionQuestionSummary } from '@/types/api';

export interface QuestionState {
    number: number;
    subtest: string;
    answered: boolean;
    doubtful: boolean;
}

/**
 * Ringkasan seperti di design: "Dijawab" tidak termasuk yang ragu-ragu,
 * "Ragu-ragu" mencakup yang sudah dijawab, jadi ketiganya berjumlah total soal.
 */
export interface ExamCounts {
    total: number;
    answered: number;
    doubtful: number;
    doubtfulAnswered: number;
    empty: number;
}

export function examCounts(items: Array<Pick<ExamSessionQuestionSummary, 'answered' | 'doubtful'>>): ExamCounts {
    const counts: ExamCounts = { total: items.length, answered: 0, doubtful: 0, doubtfulAnswered: 0, empty: 0 };
    for (const q of items) {
        if (q.doubtful) {
            counts.doubtful++;
            if (q.answered) counts.doubtfulAnswered++;
        } else if (q.answered) {
            counts.answered++;
        } else {
            counts.empty++;
        }
    }
    return counts;
}
