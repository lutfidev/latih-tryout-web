# Latih Tryout Web

Simulasi CAT SKD CPNS untuk latihan. Awalnya untuk pemakaian pribadi, nanti dibuka untuk umum.
Bahasa produk dan komunikasi dengan pemilik repo: **bahasa Indonesia**.

## Stack

| Bagian | Teknologi |
|---|---|
| Backend | Laravel 13 (PHP 8.3+), REST API di `/api/v1` |
| Auth | Laravel Sanctum: cookie sesi untuk SPA, token Bearer untuk Flutter |
| Web | React 19 SPA + TypeScript + Vite 8 + Tailwind CSS 4, di `resources/js` |
| Mobile | Flutter, repo terpisah `latih-tryout`, memakai `/api/v1` yang sama |
| DB | SQLite untuk lokal dan test; skema portabel ke MySQL/PostgreSQL |

Aturan arsitektur:

- **Laravel adalah satu-satunya sumber data**: bank soal, sesi ujian, timer, dan penilaian.
  Klien (React, Flutter) tidak pernah menghitung nilai atau menentukan waktu habis.
- **Web tidak memakai Inertia, Livewire, atau Blade per halaman.** `routes/web.php` hanya
  me-render `resources/views/app.blade.php`, dan semua data diambil lewat REST API yang
  sama dengan Flutter.
- **Angka aturan SKD hanya di `config/skd.php`** (jumlah soal, durasi, poin, ambang batas).
  Di PHP baca lewat `App\Support\SkdRules`; di klien baca dari `GET /api/v1/skd/rules` atau
  `rules` di objek sesi. Jangan menulis 110, 100 menit, 65/80/166, dsb. di kode, test, atau UI.
- Setiap sesi menyimpan salinan aturan (`exam_sessions.rules`) saat dimulai, jadi perubahan
  config tidak mengubah sesi lama.
- **Soal dibuat sendiri**, tidak disalin dari sumber berbayar.

## Perintah

```sh
composer setup                 # install, .env, key, migrate, npm install, build
php artisan migrate:fresh --seed   # soal contoh (+ soal dummy & akun contoh di APP_ENV=local)
composer dev                   # server + queue + vite
php artisan test               # semua test PHP
vendor/bin/pint                # format PHP
npm run typecheck              # tsc
npm run build                  # build SPA
```

Akun contoh lokal: `peserta@example.test` / `password`.

## Struktur penting

```
config/skd.php                          aturan SKD
app/Support/SkdRules.php                pembungkus aturan (dari config atau salinan sesi)
app/Services/ScoringService.php         penilaian per soal dan per sesi
app/Services/ExamSessionService.php     mulai, jawab, selesai, tutup otomatis saat waktu habis
app/Http/Controllers/Api/V1/            controller REST API
app/Http/Resources/                     bentuk JSON respons
app/Exceptions/ExamSessionException.php error alur ujian dengan "code" stabil
database/seeders/data/soal-contoh.php   soal contoh buatan sendiri
docs/openapi.yaml                       spesifikasi API (sumber untuk Flutter)
resources/js/                           React SPA
resources/js/lib/api.ts                 klien API (cookie + XSRF)
resources/js/types/api.ts               tipe respons, cermin dari openapi.yaml
resources/js/components/ui/             komponen dasar dari artboard Komponen (Button, Card, Badge,
                                        Modal, TextField, QuestionNumber, AnswerOption, TimerPill, ...)
resources/js/components/layout/         header/footer Landing dan header ujian
resources/js/lib/auth.tsx               AuthProvider, RequireAuth (sesi cookie Sanctum)
resources/js/lib/skd.ts                 teks penilaian & rentang nomor soal disusun dari rules
resources/js/lib/exam/                  layar Ujian: ServerClock (timer dari jam server), AnswerQueue
                                        (simpan otomatis + antrean offline di localStorage),
                                        useExamSession (state sesi, waktu habis, selesai)
resources/js/components/result/         kartu nilai subtes, kartu & navigasi Pembahasan, chip filter
resources/js/lib/review.ts              filter status Pembahasan
resources/js/components/exam/           panel nomor soal, lembar Daftar Soal, kartu soal, modal Selesai
                                        & Waktu Habis
resources/js/pages/                     satu file per layar
lang/id/validation.php                  pesan validasi bahasa Indonesia (locale default `id`)
```

Route SPA: `/` Landing, `/masuk`, `/daftar`, `/persiapan`, `/ujian/:id?soal=n`, `/hasil/:id?subtes=&status=` (Hasil & Pembahasan),
`/riwayat` (sesi selesai),
`/komponen` (katalog komponen, hanya mode dev).

## Domain

- **Subtes**: kunci dari `config('skd.subtests')` (`twk`, `tiu`, `tkp`), urutan di config = urutan soal.
  - `scoring: correct_answer` (TWK, TIU): satu pilihan `is_correct`, benar = `correct_points`,
    salah/kosong = `wrong_points`.
  - `scoring: weighted` (TKP): setiap pilihan punya `weight` (`min_points`..`max_points`), kosong = 0.
- **Lulus** bila setiap subtes mencapai `passing_grade`-nya.
- **Tabel**: `questions` → `question_options`; `exam_sessions` (ULID) → `exam_session_questions`
  (nomor soal, pilihan terpilih, ragu-ragu, poin).
- **Timer server-side**: `deadline_at` ditetapkan saat mulai. Setiap request ke sesi menutup sesi
  yang lewat batas (`finish_reason = timeout`), dengan toleransi `answer_grace_seconds` untuk jawaban.
  Command `skd:close-expired-sessions` dijadwalkan tiap menit untuk sesi yang ditinggal.
  Klien menghitung mundur ke `deadline_at` memakai selisih dengan `server_time` (milidetik) dan
  `performance.now()`, bukan jam perangkat saja. `POST /exam-sessions` tidak pernah membuat sesi
  ganda (baris peserta dikunci; sesi berjalan dilanjutkan).
- Selama ujian, soal **tidak pernah** mengirim kunci, bobot, atau pembahasan. Itu hanya ada di
  endpoint `review` setelah sesi selesai.

## REST API `/api/v1`

| Method | Path | Keterangan |
|---|---|---|
| GET | `/skd/rules` | aturan SKD (publik) |
| GET | `/openapi.yaml` | spesifikasi OpenAPI |
| POST | `/auth/register` | daftar; `device_name` → token |
| POST | `/auth/login` | login cookie (SPA, domain stateful) |
| POST | `/auth/token` | token Bearer (Flutter) |
| GET | `/auth/me` | peserta saat ini |
| POST | `/auth/logout` | keluar |
| GET | `/exam-sessions` | riwayat sesi, filter `status` (`finished`, `in_progress`) |
| POST | `/exam-sessions` | mulai (201) atau lanjutkan sesi berjalan (200) |
| GET | `/exam-sessions/{id}` | status, sisa waktu, panel nomor soal |
| GET | `/exam-sessions/{id}/questions/{n}` | satu soal tanpa kunci |
| PUT | `/exam-sessions/{id}/questions/{n}/answer` | `{answer?: "A"\|null, doubtful?: bool}` |
| POST | `/exam-sessions/{id}/finish` | selesai & nilai |
| GET | `/exam-sessions/{id}/result` | hasil per subtes (aturan dari salinan di sesi) + `counts` |
| GET | `/exam-sessions/{id}/review` | pembahasan, filter `subtest`, `status` (`correct`, `wrong`, `answered`, `empty`, `doubtful`) |

Konvensi API:

- Respons objek dibungkus `{"data": ...}`; daftar berhalaman memakai `data`, `links`, `meta`.
- Error alur ujian: `{"message", "code", "details?"}` dengan `code` stabil
  (`not_enough_questions`, `session_finished`, `session_in_progress`, `question_not_found`, ...).
  Klien bercabang berdasarkan `code`, bukan teks `message`.
- Sesi milik peserta lain dijawab 404, bukan 403.
- Waktu dikirim ISO 8601 (UTC di server). UI menampilkan dalam WIB.
- **Setiap perubahan route wajib mengubah `docs/openapi.yaml` dan `resources/js/types/api.ts`.**
  `tests/Feature/Api/OpenApiSpecTest.php` gagal bila route dan spec tidak sinkron.

## Design tokens (artboard "Komponen")

Sumber: Claude Design https://claude.ai/code/artifact/c0c1ed3d-31ae-47a4-98c9-c417814dc588
(Landing, Persiapan, Ujian desktop/tablet/mobile + daftar soal, modal Selesai & Waktu Habis,
Hasil & Pembahasan, Komponen). UI web dan Flutter mengikuti design ini.

Token didefinisikan di `resources/css/app.css` (`@theme`). Pakai nama token di Tailwind
(`bg-primary`, `text-ink-2`, `border-line`), bukan hex langsung. Flutter memakai nilai yang sama.

| Token | Hex | Pemakaian |
|---|---|---|
| `primary` | `#1E4E9C` | tombol utama, soal aktif, bar nilai lulus |
| `primary-hover` | `#173E7D` | hover |
| `primary-pressed` / `selected-ink` | `#12336A` | pressed, teks pilihan terpilih |
| `header` | `#12366E` | header ujian |
| `header-line` / `header-ink-2` | `#7F9CCB` / `#D5E0F2` | border badge SIMULASI & teks sekunder di atas `header` |
| `header-ink-3` / `header-divider` / `header-control` | `#AFC3E3` / `#2F548F` / `#4F72AD` | label data peserta, pemisah, dan border tombol Daftar Soal di header ujian |
| `danger` | `#C62828` | Selesai Ujian, timer < `warning_seconds`, bar di bawah ambang |
| `selected` | `#EAF1FB` | latar pilihan terpilih, badge subtes |
| `hover-surface` | `#F7F9FC` | latar pilihan saat hover/fokus |
| `focus-ring` | `#93B4E8` | ring fokus, ring soal aktif |
| `canvas` | `#F3F5F8` | latar halaman |
| `surface` | `#FFFFFF` | kartu |
| `line` | `#D8DEE8` | garis/border |
| `line-soft` | `#EEF1F5` | pemisah baris tipis (daftar data peserta) |
| `line-strong` | `#C9CED6` | garis kotak "belum dijawab" di ringkasan, pegangan lembar mobile |
| `ink` / `ink-2` | `#1F2937` / `#5B6577` | teks utama / sekunder |
| `option-ring` | `#8C96A8` | lingkaran huruf pilihan default |
| `q-empty` / `q-empty-ink` | `#E5E7EB` / `#374151` | nomor belum dijawab |
| `q-answered` | `#15803D` | nomor sudah dijawab (teks putih) |
| `q-doubtful` / `q-doubtful-ink` | `#F5B800` / `#3A2A00` | ragu-ragu |
| `success-bg/line/ink` | `#EAF6EE` / `#B9DFC6` / `#14532D` | badge Benar, status Memenuhi |
| `danger-bg/line/ink` | `#FDECEC` / `#F3C1C1` / `#7F1D1D` | badge Salah, status Tidak Memenuhi |
| `danger-tint` | `#FFE3E3` | label "Sisa waktu" di timer merah |

Aturan visual:

- Font **Inter** (di-bundle via `@fontsource-variable/inter`), grid 8px. Line-height bawaan
  `normal` seperti design; paragraf memakai `leading-[1.6]` eksplisit.
- Radius 6px (tombol, nomor soal), 8px (kartu, pilihan jawaban), 4px (badge).
- Bayangan hanya pada modal: `shadow-modal`.
- Tombol tinggi 44px, padding horizontal 20px, 15px/600. Varian: primer, sekunder (putih, border
  `line`, teks `primary`), nonaktif (`line` + `ink-2`), bahaya (`danger`), Ragu-ragu (border/latar
  `q-doubtful`, ikon bendera).
- Nomor soal: 38px desktop, 44px mobile. Ragu-ragu selalu punya **segitiga gelap di sudut kiri
  atas**; "dijawab + ragu" menambah titik hijau di kanan atas. Soal aktif: `primary` + ring
  `focus-ring`. Status tidak boleh hanya dibedakan lewat warna.
- Pilihan jawaban: tinggi min 52px, lingkaran huruf 30px; terpilih = latar `selected`, border 2px
  `primary`, lingkaran terisi `primary`. Pakai `role="radio"` + `aria-checked`.
- Tipografi: soal 18/1.6, pilihan 16, nomor 14/600 tabular, timer 24/700 tabular, judul 28/700,
  label section 13/600 uppercase `ink-2`.
- Timer: kapsul putih di header `header`; berubah `danger` saat sisa < `warning_seconds`.
- Bar nilai: `primary` bila memenuhi, `danger` bila di bawah ambang, garis gelap menandai ambang.
- Footer: "Simulasi, tidak berafiliasi dengan instansi pemerintah."

## Konvensi kode

- PHP: ikuti Pint (`vendor/bin/pint`). Atribut model Laravel 13 (`#[Fillable]`, `#[Hidden]`).
- Logika bisnis di `app/Services`, bukan di controller. Controller tipis + Resource untuk JSON.
- Setiap fitur API punya feature test di `tests/Feature/Api`. Test membaca angka dari config
  (`SkdRules`), dan memakai `BuildsQuestionBank::useSmallExam()` agar cepat.
- TypeScript strict. Import dengan alias `@/` (= `resources/js`). Panggil API hanya lewat
  `@/lib/api`.
- Teks UI dalam bahasa Indonesia, sesuai copy di design.

## Alur kerja proyek

Kerjakan per fase, berurutan, satu PR per fase, jangan paralel kecuali diminta:

1. Fondasi + API + test + OpenAPI.
2. React per layar sesuai design.
3. Flutter (repo `latih-tryout`), mengikuti `docs/openapi.yaml`.

## Status

Per 21 Desember 2026. Perbarui bagian ini di akhir setiap fase.

### Sudah jadi

| Fase | PR | Isi |
|---|---|---|
| 0+1 | #1 | Laravel 13 + Sanctum, API `/api/v1`, `config/skd.php` + `SkdRules`, penilaian, timer server-side, OpenAPI + test sinkron, 30 soal contoh (10 per subtes) |
| 2 | #2 | Komponen UI (`/komponen`), Landing, Masuk/Daftar, Persiapan |
| 3 | #3 | Layar Ujian desktop/tablet/mobile, lembar Daftar Soal, modal Selesai & Waktu Habis, simpan otomatis + antrean offline, timer dari jam server |
| 4 | #4 | Hasil & Pembahasan (filter subtes/status di URL, navigasi nomor), Riwayat (`/riwayat`), `GET /exam-sessions?status=`, review `status=doubtful`, `counts` di hasil |
| 4 (rapi) | — | Baris meta Hasil memakai nomor peserta seperti artboard; tata letak Hasil di 834 (kartu subtes 3 kolom, header dan aturan penilaian tidak bertumpuk) |

Berikutnya: Fase Flutter (repo `latih-tryout`), menunggu aba-aba pemilik repo.

### Keputusan penting

- Kode "SIM-26-…" di artboard adalah **nomor peserta** (`users.participant_number`, sama dengan
  "No. peserta" di Persiapan), bukan kode sesi. Sesi tetap diberi nomor urut per peserta
  (`exam_sessions.sequence`, tampil "Sesi N"); ID sesi di URL/API adalah ULID.
- Hasil dinilai dengan salinan aturan di sesi (`exam_sessions.rules`), bukan config saat ini.
- Pembahasan memuat semua soal sesi dalam satu request (`per_page` = jumlah soal); filter dan
  navigasi nomor bekerja di klien.
- Antrean jawaban offline disimpan di `localStorage` per sesi dan dikirim ulang saat online.
- Soal dummy (topik "Dummy") hanya di-seed saat `APP_ENV=local`; bank soal asli baru 30 soal.

### Perbedaan dengan design yang tersisa

- Tidak ada artboard tablet untuk Hasil & Pembahasan; tata letak 834 disusun sendiri (kartu subtes
  3 kolom, header Hasil dua baris, aturan penilaian 2 kolom).
- Tambahan di luar design: tautan "Riwayat Tryout", strip ringkasan benar/salah/kosong/ragu-ragu,
  chip Ragu-ragu, panel navigasi nomor soal di Pembahasan, dan halaman Riwayat (tanpa artboard).
- Bank soal belum mencapai jumlah soal SKD penuh; sesi penuh di lokal memakai soal dummy.
