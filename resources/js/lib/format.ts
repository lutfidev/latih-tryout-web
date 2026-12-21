/** Format tanggal/waktu untuk UI. Server mengirim UTC; UI menampilkan WIB. */

const WIB = 'Asia/Jakarta';

/** "Selasa, 1 Desember 2026" (WIB). */
export function formatDateLongWib(date: Date | string): string {
    return new Intl.DateTimeFormat('id-ID', { timeZone: WIB, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(date));
}

/** "09.30 WIB". */
export function formatTimeWib(date: Date | string): string {
    const time = new Intl.DateTimeFormat('id-ID', { timeZone: WIB, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(date));
    return `${time.replace(':', '.')} WIB`;
}

/** Tanggal kalender tanpa zona ("2001-03-14") -> "14 Maret 2001". */
export function formatCalendarDate(isoDate: string): string {
    const [y, m, d] = isoDate.split('-').map(Number);
    return new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** "Rizky Pratama Nugroho" -> "RP". */
export function initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[1][0] : '')).toUpperCase() || '?';
}

/** "1 Des 2026" (WIB). */
export function formatDateShortWib(date: Date | string): string {
    return new Intl.DateTimeFormat('id-ID', { timeZone: WIB, day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(date)).replace('.', '');
}

/** "1 Desember 2026" (WIB). */
export function formatDateWib(date: Date | string): string {
    return new Intl.DateTimeFormat('id-ID', { timeZone: WIB, day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(date));
}

/** 5294 -> "88 menit 14 detik"; 3600 -> "60 menit". */
export function formatDuration(totalSeconds: number): string {
    const s = Math.max(0, Math.round(totalSeconds));
    const minutes = Math.floor(s / 60);
    const seconds = s % 60;
    if (minutes === 0) return `${seconds} detik`;
    return seconds === 0 ? `${minutes} menit` : `${minutes} menit ${seconds} detik`;
}

/** 3.96 -> "3,96". */
export function formatDecimal(value: number, digits = 2): string {
    return new Intl.NumberFormat('id-ID', { maximumFractionDigits: digits }).format(value);
}
