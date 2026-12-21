import { ArrowRightIcon, Badge, ButtonLink, Card, CheckIcon, ClockIcon, InfoIcon, Alert } from '@/components/ui';
import { SiteFooter, SiteHeader } from '@/components/layout/SiteHeader';
import { PageLoading } from '@/lib/auth';
import { countWord, joinWithDan, questionRanges, scoringGroups, scoringSentence } from '@/lib/skd';
import { useSkdRules } from '@/lib/useSkdRules';
import type { SkdRules } from '@/types/api';

/** Layar Landing (artboard "Landing · Desktop 1440" dan "Landing · Mobile 390"). */
export function LandingPage() {
    const { rules, error } = useSkdRules();

    return (
        <div className="flex min-h-screen flex-col">
            <SiteHeader withSections />

            <div role="note" className="border-b border-line bg-surface">
                <div className="mx-auto flex max-w-[1440px] gap-2.5 px-4 py-2.5 text-[13px] leading-normal text-ink-2 md:px-8 lg:items-center lg:px-20 lg:text-sm">
                    <InfoIcon className="mt-px flex-none text-primary lg:mt-0" />
                    <span>
                        <strong className="font-semibold text-ink">Simulasi, tidak berafiliasi dengan instansi pemerintah.</strong>{' '}
                        <span className="lg:hidden">Soal dan nilai hanya untuk latihan.</span>
                        <span className="hidden lg:inline">Soal, nilai, dan ambang batas di platform ini hanya untuk latihan.</span>
                    </span>
                </div>
            </div>

            <main className="mx-auto w-full max-w-[1440px]">
                {error && (
                    <Alert tone="danger" className="mx-4 my-8 md:mx-8 lg:mx-20">
                        {error}
                    </Alert>
                )}
                {!rules && !error && <PageLoading />}
                {rules && <LandingContent rules={rules} />}
            </main>

            <SiteFooter />
        </div>
    );
}

function LandingContent({ rules }: { rules: SkdRules }) {
    const codes = joinWithDan(rules.subtests.map((s) => s.code));
    const ranges = questionRanges(rules);
    const groups = scoringGroups(rules);
    const checks = ['Gratis, cukup daftar dengan email', 'Nilai keluar setelah selesai', 'Pembahasan tiap soal'];

    return (
        <>
            {/* Hero + ringkasan */}
            <section className="grid gap-8 px-4 pt-8 pb-7 md:px-8 md:pt-12 lg:grid-cols-2 lg:items-start lg:gap-16 lg:px-20 lg:pt-[72px] lg:pb-16">
                <div className="flex flex-col gap-[18px] lg:gap-6 lg:pt-2">
                    <span className="text-xs font-semibold tracking-[0.4px] text-primary uppercase lg:text-sm">Seleksi Kompetensi Dasar · CPNS</span>
                    <h1 className="text-[28px] leading-[1.25] font-bold tracking-[-0.3px] lg:text-[44px] lg:leading-[1.2] lg:tracking-[-0.5px]">
                        Latihan SKD dengan alur dan tampilan ujian berbasis komputer
                    </h1>
                    <p className="max-w-[560px] text-base leading-[1.6] text-ink-2 lg:text-lg">
                        Kerjakan {rules.total_questions} soal {codes} dalam {rules.duration_minutes} menit
                        <span className="lg:hidden">, lalu lihat nilai per subtes dan pembahasan setiap soal.</span>
                        <span className="hidden lg:inline">
                            {' '}
                            dengan panel nomor soal, penanda ragu-ragu, dan hitung mundur seperti saat ujian. Setelah selesai, lihat nilai per subtes dan pembahasan setiap soal.
                        </span>
                    </p>
                    <div className="flex flex-col gap-[18px] sm:flex-row sm:items-center sm:gap-3">
                        <ButtonLink to="/persiapan" size="lg" className="lg:h-[47px]">
                            Mulai Simulasi
                            <ArrowRightIcon />
                        </ButtonLink>
                        <a href="#penilaian" className="inline-flex h-[50px] lg:h-[47px] items-center justify-center rounded-md border border-line bg-surface px-6 text-base font-semibold text-primary no-underline hover:bg-hover-surface">
                            Ketentuan Penilaian
                        </a>
                    </div>
                    <ul className="flex flex-col gap-2 text-sm text-ink-2 sm:flex-row sm:gap-7 lg:pt-2">
                        {checks.map((c) => (
                            <li key={c} className="flex items-center gap-2">
                                <CheckIcon size={16} className="text-q-answered" />
                                {c}
                            </li>
                        ))}
                    </ul>
                </div>

                <SummaryTable rules={rules} />
            </section>

            {/* Struktur SKD */}
            <section id="struktur" className="flex flex-col gap-4 border-y border-line bg-surface px-4 py-8 md:px-8 lg:gap-8 lg:px-20 lg:py-14">
                <div className="flex flex-col gap-4 lg:gap-2">
                    <h2 className="text-[22px] font-bold lg:text-[28px]">Struktur SKD</h2>
                    <p className="text-[15px] leading-[1.6] text-ink-2 lg:text-base">
                        <span className="lg:hidden">{countWord(rules.subtests.length)} subtes dalam satu sesi. Anda boleh berpindah nomor soal kapan saja.</span>
                        <span className="hidden lg:inline">
                            {countWord(rules.subtests.length)} subtes dikerjakan dalam satu sesi. Anda boleh berpindah nomor soal kapan saja selama waktu masih berjalan.
                        </span>
                    </p>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 lg:gap-6">
                    {rules.subtests.map((s) => (
                        <div key={s.key} className="flex flex-col gap-2 rounded-lg border border-line p-4 lg:gap-3 lg:p-6">
                            <div className="flex items-center justify-between gap-2">
                                <Badge className="text-xs lg:text-[13px]">
                                    {s.code}
                                    <span className="lg:hidden">&nbsp;· {s.question_count} soal</span>
                                </Badge>
                                <span className="text-[13px] text-ink-2 lg:text-sm">
                                    Soal {ranges[s.key].from}–{ranges[s.key].to}
                                </span>
                            </div>
                            <div className="hidden text-[32px] font-bold tabular-nums lg:block">
                                {s.question_count} <span className="text-base font-medium text-ink-2">soal</span>
                            </div>
                            {s.description && <p className="text-sm leading-[1.6] text-ink-2 lg:text-[15px]">{s.description}</p>}
                        </div>
                    ))}
                    <div className="flex flex-col gap-2 rounded-lg border border-line bg-canvas p-4 lg:gap-3 lg:p-6">
                        <div className="hidden items-center justify-between lg:flex">
                            <Badge tone="outline">WAKTU</Badge>
                            <span className="text-sm text-ink-2">Satu sesi</span>
                        </div>
                        <span className="text-[15px] font-semibold lg:hidden">{rules.duration_minutes} menit, satu sesi</span>
                        <div className="hidden text-[32px] font-bold tabular-nums lg:block">
                            {rules.duration_minutes} <span className="text-base font-medium text-ink-2">menit</span>
                        </div>
                        <p className="text-sm leading-[1.6] text-ink-2 lg:text-[15px]">Waktu dihitung mundur sejak ujian dimulai. Saat waktu habis, jawaban dikirim otomatis.</p>
                    </div>
                </div>
            </section>

            {/* Alur */}
            <section id="alur" className="flex flex-col gap-4 px-4 py-8 md:px-8 lg:gap-8 lg:px-20 lg:py-14">
                <h2 className="text-[22px] font-bold lg:text-[28px]">Alur simulasi</h2>
                <ol className="grid gap-3 md:grid-cols-2 lg:grid-cols-4 lg:gap-6">
                    {[
                        ['Konfirmasi data', 'Periksa data peserta, baca tata tertib, dan pelajari arti warna nomor soal.'],
                        [`Kerjakan ${rules.total_questions} soal`, 'Pilih satu jawaban per soal. Tandai “Ragu-ragu” untuk soal yang ingin Anda periksa lagi.'],
                        ['Selesai ujian', 'Tekan “Selesai Ujian” atau tunggu waktu habis. Jawaban tidak dapat diubah setelah dikirim.'],
                        ['Lihat hasil', 'Nilai total dan per subtes dibandingkan dengan ambang batas, lengkap dengan pembahasan.', 'Nilai per subtes dibandingkan dengan ambang batas, lengkap dengan pembahasan.'],
                    ].map(([title, body, bodyShort], i) => (
                        <li key={title} className="flex gap-3.5 rounded-lg border border-line bg-surface p-4 lg:flex-col lg:gap-2.5 lg:p-6">
                            <span aria-hidden="true" className="flex size-8 flex-none items-center justify-center rounded-md bg-primary font-bold text-white">
                                {i + 1}
                            </span>
                            <div className="flex flex-col gap-1 lg:gap-2.5">
                                <strong className="text-[15px] font-semibold lg:text-base">{title}</strong>
                                <span className="text-sm leading-[1.55] text-ink-2 lg:text-[15px] lg:leading-[1.6]">
                                    {bodyShort ? (
                                        <>
                                            <span className="lg:hidden">{bodyShort}</span>
                                            <span className="hidden lg:inline">{body}</span>
                                        </>
                                    ) : (
                                        body
                                    )}
                                </span>
                            </div>
                        </li>
                    ))}
                </ol>
            </section>

            {/* Penilaian */}
            <section id="penilaian" className="flex flex-col gap-3 px-4 pb-8 md:px-8 lg:gap-6 lg:px-20 lg:pb-14">
                <h2 className="text-[22px] font-bold lg:text-[28px]">Ketentuan penilaian</h2>
                <div className="grid gap-3 md:grid-cols-2 lg:gap-6">
                    {groups.map((g) => (
                        <Card as="div" key={g.title} className="flex flex-col gap-1.5 p-4 lg:gap-3 lg:p-6">
                            <strong className="text-[15px] font-semibold lg:text-[17px]">{g.title}</strong>
                            <p className="text-sm leading-[1.6] text-ink-2 lg:text-[15px]">
                                <span className="lg:hidden">{scoringSentence(g, true)}</span>
                                <span className="hidden lg:inline">{scoringSentence(g)}</span>
                            </p>
                        </Card>
                    ))}
                </div>
                <p className="text-sm leading-[1.6] text-ink-2 lg:text-[15px]">
                    <span className="lg:hidden">Memenuhi ambang batas bila nilai </span>
                    <span className="hidden lg:inline">Peserta dinyatakan memenuhi ambang batas bila nilai </span>
                    <strong className="font-semibold text-ink">setiap</strong> subtes mencapai ambang batasnya.{' '}
                    <span className="lg:hidden">Total maksimal {rules.total_max_score}.</span>
                    <span className="hidden lg:inline">Nilai total maksimal {rules.total_max_score}.</span>
                </p>
            </section>

            {/* CTA */}
            <section className="mx-4 mb-8 flex flex-col gap-4 rounded-lg bg-header px-5 py-6 md:mx-8 lg:mx-20 md:flex-row md:items-center md:justify-between md:gap-8 lg:mb-16 lg:px-12 lg:py-10">
                <div className="flex flex-col gap-4 lg:gap-2">
                    <h2 className="text-xl font-bold text-white lg:text-2xl">Siap mencoba satu sesi penuh?</h2>
                    <p className="text-[15px] leading-[1.55] text-header-ink-2 lg:text-base">
                        Siapkan waktu {rules.duration_minutes} menit tanpa gangguan dan koneksi internet yang stabil.
                    </p>
                </div>
                <ButtonLink to="/persiapan" variant="inverse" size="lg" className="h-[50px] lg:h-[52px]">
                    Mulai Simulasi
                </ButtonLink>
            </section>
        </>
    );
}

function SummaryTable({ rules }: { rules: SkdRules }) {
    return (
        <Card as="section" className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line p-4 lg:px-6 lg:py-5">
                <h2 className="text-base font-semibold lg:text-lg">Ringkasan Simulasi SKD</h2>
                <span className="flex items-center gap-1.5 text-[13px] text-ink-2">
                    <ClockIcon size={16} className="hidden lg:block" />
                    {rules.duration_minutes} menit
                </span>
            </div>
            <table className="w-full border-collapse text-sm tabular-nums lg:text-[15px]">
                <thead>
                    <tr className="bg-canvas text-left text-xs text-ink-2 lg:text-[13px]">
                        <th scope="col" className="px-4 py-2.5 font-semibold lg:px-6 lg:py-3">Subtes</th>
                        <th scope="col" className="px-2 py-2.5 text-right font-semibold lg:px-4 lg:py-3">
                            <span className="lg:hidden">Soal</span>
                            <span className="hidden lg:inline">Jumlah soal</span>
                        </th>
                        <th scope="col" className="px-2 py-2.5 text-right font-semibold lg:px-4 lg:py-3">
                            <span className="lg:hidden">Maks.</span>
                            <span className="hidden lg:inline">Nilai maks.</span>
                        </th>
                        <th scope="col" className="px-4 py-2.5 text-right font-semibold lg:px-6 lg:py-3">
                            <span className="lg:hidden">Ambang*</span>
                            <span className="hidden lg:inline">Ambang batas*</span>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {rules.subtests.map((s) => (
                        <tr key={s.key} className="border-t border-line">
                            <th scope="row" className="px-4 py-3 text-left font-semibold lg:px-6 lg:py-3.5">
                                {s.code}
                                <div className="mt-0.5 hidden text-[13px] font-normal text-ink-2 lg:block">{s.name}</div>
                            </th>
                            <td className="px-2 py-3 text-right lg:px-4 lg:py-3.5">{s.question_count}</td>
                            <td className="px-2 py-3 text-right lg:px-4 lg:py-3.5">{s.max_score}</td>
                            <td className="px-4 py-3 text-right lg:px-6 lg:py-3.5">{s.passing_grade}</td>
                        </tr>
                    ))}
                    <tr className="border-t border-line bg-canvas font-semibold">
                        <th scope="row" className="px-4 py-3 text-left font-semibold lg:px-6 lg:py-3.5">Total</th>
                        <td className="px-2 py-3 text-right lg:px-4 lg:py-3.5">{rules.total_questions}</td>
                        <td className="px-2 py-3 text-right lg:px-4 lg:py-3.5">{rules.total_max_score}</td>
                        <td className="px-4 py-3 text-right font-normal text-ink-2 lg:px-6 lg:py-3.5">
                            <span className="lg:hidden">—</span>
                            <span className="hidden lg:inline">per subtes</span>
                        </td>
                    </tr>
                </tbody>
            </table>
            <p className="border-t border-line px-4 py-3 text-xs leading-normal text-ink-2 lg:px-6 lg:py-3.5 lg:text-[13px]">
                *Contoh ambang batas untuk simulasi. <span className="hidden lg:inline">Nilai ambang</span>
                <span className="lg:hidden">Ambang</span> batas resmi ditetapkan pada setiap periode seleksi.
            </p>
        </Card>
    );
}
