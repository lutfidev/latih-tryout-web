# Latih Tryout Web

Simulasi CAT SKD CPNS untuk latihan: Laravel REST API (`/api/v1`) + React SPA.
Aplikasi Flutter ada di repo `latih-tryout` dan memakai API yang sama.

> Simulasi, tidak berafiliasi dengan instansi pemerintah. Soal dibuat sendiri.

## Menjalankan lokal

Butuh PHP 8.3+, Composer, Node 22+.

```sh
composer setup
php artisan migrate:fresh --seed
composer dev
```

Buka http://localhost:8000. Akun contoh: `peserta@example.test` / `password`.

## Dokumentasi

- Panduan pengembangan, design tokens, dan konvensi: [CLAUDE.md](CLAUDE.md)
- Spesifikasi API: [docs/openapi.yaml](docs/openapi.yaml), juga di `GET /api/v1/openapi.yaml`
- Aturan SKD: [config/skd.php](config/skd.php)
