/**
 * Jam server di klien.
 *
 * Timer ujian tidak boleh hanya percaya jam perangkat: jam bisa salah, diubah
 * peserta, atau melompat. Jadi klien menyimpan selisih antara jam server
 * (`server_time` di setiap respons sesi) dan jam monoton `performance.now()`,
 * lalu menghitung mundur ke `deadline_at` dari server. Selisih diperbarui
 * setiap kali sesi dimuat ulang dari server.
 */
export class ServerClock {
    /** serverMs - performance.now() */
    private offset: number | null = null;
    private sampleRtt = Infinity;
    private sampledAt = 0;

    /**
     * @param serverTime `server_time` dari respons.
     * @param sentAt performance.now() saat request dikirim.
     * @param receivedAt performance.now() saat respons diterima.
     */
    sample(serverTime: string, sentAt: number, receivedAt: number): void {
        const server = Date.parse(serverTime);
        if (Number.isNaN(server)) return;

        const rtt = Math.max(0, receivedAt - sentAt);
        // Server menulis server_time kira-kira di tengah perjalanan request.
        const offset = server - (sentAt + rtt / 2);

        // Sampel dengan perjalanan singkat lebih akurat. Sampel lambat tetap
        // dipakai bila sampel lama sudah usang (contoh: perangkat sempat tidur).
        const stale = receivedAt - this.sampledAt > 60_000;
        if (this.offset === null || rtt <= this.sampleRtt * 1.5 + 100 || stale) {
            this.offset = offset;
            this.sampleRtt = rtt;
            this.sampledAt = receivedAt;
        }
    }

    /** Lupakan sampel lama (dipanggil saat tab kembali aktif). */
    invalidate(): void {
        this.sampleRtt = Infinity;
        this.sampledAt = 0;
    }

    get synced(): boolean {
        return this.offset !== null;
    }

    /** Perkiraan waktu server sekarang, dalam milidetik epoch. */
    now(): number {
        return performance.now() + (this.offset ?? Date.now() - performance.now());
    }

    /** Sisa detik menuju `deadline` menurut jam server, dibulatkan ke atas. */
    secondsUntil(deadline: string): number {
        return Math.max(0, Math.ceil((Date.parse(deadline) - this.now()) / 1000));
    }
}
