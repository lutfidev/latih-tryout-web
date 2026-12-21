/**
 * Tipe respons API v1. Sumber kebenaran: docs/openapi.yaml.
 * Ubah keduanya bersamaan.
 */

export type SubtestKey = string;

export interface SkdSubtestRules {
    key: SubtestKey;
    code: string;
    name: string;
    description: string | null;
    question_count: number;
    scoring: 'correct_answer' | 'weighted';
    correct_points: number | null;
    wrong_points: number | null;
    min_points: number | null;
    max_points: number | null;
    max_score: number;
    passing_grade: number;
}

export interface SkdRules {
    duration_minutes: number;
    warning_seconds: number;
    /** Jawaban yang tiba sekian detik setelah deadline_at masih diterima. */
    answer_grace_seconds: number;
    option_labels: string[];
    total_questions: number;
    total_max_score: number;
    subtests: SkdSubtestRules[];
}

export interface User {
    id: number;
    name: string;
    email: string;
    participant_number: string;
    birth_date: string | null;
}

export interface ExamSessionQuestionSummary {
    number: number;
    subtest: SubtestKey;
    answered: boolean;
    doubtful: boolean;
}

export interface ExamSession {
    id: string;
    sequence: number;
    status: 'in_progress' | 'finished';
    finish_reason: 'submitted' | 'timeout' | null;
    started_at: string;
    deadline_at: string;
    finished_at: string | null;
    /** Jam server (ISO 8601 dengan milidetik), untuk mengoreksi jam perangkat. */
    server_time: string;
    remaining_seconds: number;
    duration_seconds_used: number | null;
    total_score: number | null;
    passed: boolean | null;
    rules: SkdRules;
    counts?: { total: number; answered: number; doubtful: number; empty: number };
    questions?: ExamSessionQuestionSummary[];
}

export interface ExamQuestion {
    number: number;
    subtest: SubtestKey;
    topic: string | null;
    body: string;
    options: { label: string; body: string }[];
    answer: string | null;
    doubtful: boolean;
    answered_at: string | null;
}

export interface SubtestResult {
    key: SubtestKey;
    code: string;
    name: string;
    scoring: 'correct_answer' | 'weighted';
    score: number;
    max_score: number;
    passing_grade: number;
    passed: boolean;
    question_count: number;
    answered: number;
    empty: number;
    correct: number | null;
    wrong: number | null;
    average_points: number | null;
}

export interface ExamResult {
    total_score: number;
    total_max_score: number;
    passed: boolean;
    answered: number;
    total_questions: number;
    subtests: SubtestResult[];
}

export interface ReviewItem {
    number: number;
    subtest: SubtestKey;
    topic: string | null;
    body: string;
    explanation: string | null;
    answer: string | null;
    doubtful: boolean;
    status: 'correct' | 'wrong' | 'empty' | 'answered';
    score: number;
    max_points: number;
    options: { label: string; body: string; is_correct: boolean | null; weight: number | null }[];
}

/** Nilai `status` pada GET /exam-sessions/{id}/review. */
export type ReviewStatusQuery = 'correct' | 'wrong' | 'empty' | 'answered' | 'doubtful';

/** Nilai `status` pada GET /exam-sessions (riwayat). */
export type ExamSessionStatusQuery = ExamSession['status'];

export interface Data<T> {
    data: T;
}

export interface Paginated<T> {
    data: T[];
    links: { first: string | null; last: string | null; prev: string | null; next: string | null };
    meta: {
        current_page: number;
        from: number | null;
        last_page: number;
        per_page: number;
        to: number | null;
        total: number;
    };
}

/** Respons POST /auth/login dan /auth/register (SPA). */
export interface AuthResponse {
    user: User;
    token?: string;
}
