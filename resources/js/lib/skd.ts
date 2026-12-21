import type { SkdRules, SkdSubtestRules } from '@/types/api';

/** Rentang nomor soal tiap subtes, mengikuti urutan subtes di aturan. */
export function questionRanges(rules: SkdRules): Record<string, { from: number; to: number }> {
    const ranges: Record<string, { from: number; to: number }> = {};
    let next = 1;
    for (const s of rules.subtests) {
        ranges[s.key] = { from: next, to: next + s.question_count - 1 };
        next += s.question_count;
    }
    return ranges;
}

/** ["TWK", "TIU", "TKP"] -> "TWK, TIU, dan TKP". */
export function joinWithDan(items: string[]): string {
    if (items.length <= 1) return items.join('');
    if (items.length === 2) return `${items[0]} dan ${items[1]}`;
    return `${items.slice(0, -1).join(', ')}, dan ${items[items.length - 1]}`;
}

export interface ScoringGroup {
    scoring: SkdSubtestRules['scoring'];
    subtests: SkdSubtestRules[];
    /** Contoh "TWK dan TIU". */
    title: string;
    sample: SkdSubtestRules;
}

/**
 * Kelompokkan subtes yang aturan poinnya sama (contoh TWK dan TIU), supaya
 * teks penilaian di UI disusun dari aturan, bukan ditulis tetap.
 */
export function scoringGroups(rules: SkdRules): ScoringGroup[] {
    const groups = new Map<string, SkdSubtestRules[]>();
    for (const s of rules.subtests) {
        const key = [s.scoring, s.correct_points, s.wrong_points, s.min_points, s.max_points].join('|');
        groups.set(key, [...(groups.get(key) ?? []), s]);
    }
    return [...groups.values()].map((subtests) => ({
        scoring: subtests[0].scoring,
        subtests,
        title: joinWithDan(subtests.map((s) => s.code)),
        sample: subtests[0],
    }));
}

/** "Nilai maksimal TWK 150 dan TIU 175" / "Nilai maksimal 225". */
export function maxScoreText(group: ScoringGroup, short = false): string {
    if (group.subtests.length === 1) {
        return `${short ? 'Maksimal' : 'Nilai maksimal'} ${group.sample.max_score}`;
    }
    const parts = group.subtests.map((s) => `${s.code} ${s.max_score}`);
    return `${short ? 'Maksimal' : 'Nilai maksimal'} ${short ? parts.join(', ') : joinWithDan(parts)}`;
}

/** Kalimat penilaian lengkap untuk satu kelompok (Landing desktop). */
export function scoringSentence(group: ScoringGroup, short = false): string {
    const s = group.sample;
    if (group.scoring === 'weighted') {
        return short
            ? `Tidak ada jawaban salah. Setiap pilihan bernilai ${s.min_points}–${s.max_points}; kosong bernilai 0. ${maxScoreText(group, true)}.`
            : `Tidak ada jawaban salah. Setiap pilihan bernilai ${s.min_points} sampai ${s.max_points} sesuai tingkat kesesuaiannya. ${maxScoreText(group)}; soal yang tidak dijawab bernilai 0.`;
    }
    return short
        ? `Benar bernilai ${s.correct_points}; salah atau kosong bernilai ${s.wrong_points}. ${maxScoreText(group, true)}.`
        : `Jawaban benar bernilai ${s.correct_points}. Jawaban salah atau tidak dijawab bernilai ${s.wrong_points}. ${maxScoreText(group)}.`;
}

/** Ringkasan penilaian satu paragraf (kotak info di Persiapan). */
export function scoringSummary(rules: SkdRules): string {
    const parts = scoringGroups(rules).map((g) => {
        const s = g.sample;
        return g.scoring === 'weighted'
            ? `Setiap pilihan ${g.title} bernilai ${s.min_points}–${s.max_points}.`
            : `${g.title} bernilai ${s.correct_points} untuk jawaban benar dan ${s.wrong_points} untuk salah atau kosong.`;
    });
    const grades = rules.subtests.map((s) => `${s.code} ${s.passing_grade}`).join(', ');
    return `Penilaian: ${parts.join(' ')} Contoh ambang batas: ${grades}.`;
}

const words = ['Nol', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh'];

/** 3 -> "Tiga"; di atas sepuluh tetap angka. */
export function countWord(n: number): string {
    return words[n] ?? String(n);
}
