import { Link } from 'react-router';

export function NotFoundPage() {
    return (
        <main className="mx-auto flex max-w-xl flex-col gap-4 px-6 py-24 text-center">
            <h1 className="text-title font-bold">Halaman tidak ditemukan</h1>
            <Link to="/" className="font-semibold text-primary hover:text-primary-hover">
                Kembali ke beranda
            </Link>
        </main>
    );
}
