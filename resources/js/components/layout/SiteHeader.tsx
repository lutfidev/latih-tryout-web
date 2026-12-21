import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ButtonLink, MenuIcon, CloseIcon, SimulationTag } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';

const sections = [
    { href: '#struktur', label: 'Struktur SKD' },
    { href: '#alur', label: 'Alur Simulasi' },
    { href: '#penilaian', label: 'Penilaian' },
];

export function Logo({ compact }: { compact?: boolean }) {
    return (
        <Link to="/" className="flex items-center gap-2.5 text-ink no-underline lg:gap-3">
            <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-md bg-primary text-[13px] font-bold tracking-[0.5px] text-white lg:size-9 lg:text-[15px]">
                SK
            </span>
            <span className="flex flex-col gap-0.5">
                <span className="text-[15px] font-bold lg:text-base">Simulasi CAT SKD</span>
                {!compact && <span className="hidden text-xs text-ink-2 lg:block">Latihan mandiri SKD CPNS</span>}
            </span>
        </Link>
    );
}

/** Header putih Landing (dan halaman Masuk/Daftar). `withSections` menampilkan tautan ke section Landing. */
export function SiteHeader({ withSections = false }: { withSections?: boolean }) {
    const { user, logout } = useAuth();
    const [menuOpen, setMenuOpen] = useState(false);
    const location = useLocation();

    useEffect(() => setMenuOpen(false), [location]);

    const sectionLinks = withSections ? sections : [];
    const authLink =
        user === undefined ? null : user ? (
            <button type="button" onClick={() => logout()} className="text-[15px] text-ink hover:text-primary">
                Keluar
            </button>
        ) : (
            <Link to="/masuk" className="text-[15px] text-ink no-underline hover:text-primary">
                Masuk
            </Link>
        );

    return (
        <header className="sticky top-0 z-20 border-b border-line bg-surface">
            <div className="mx-auto flex h-[60px] max-w-[1440px] items-center justify-between px-4 md:px-8 lg:h-[72px] lg:px-20">
                <div className="flex items-center gap-2.5 lg:gap-3">
                    <Logo />
                    <SimulationTag className="lg:ml-2" />
                </div>

                <nav aria-label="Navigasi utama" className="hidden items-center gap-8 text-[15px] lg:flex">
                    {sectionLinks.map((s) => (
                        <a key={s.href} href={s.href} className="text-ink no-underline hover:text-primary">
                            {s.label}
                        </a>
                    ))}
                    {user && (
                        <Link to="/riwayat" className="text-ink no-underline hover:text-primary">
                            Riwayat
                        </Link>
                    )}
                    {authLink}
                    <ButtonLink to="/persiapan">Mulai Simulasi</ButtonLink>
                </nav>

                <button
                    type="button"
                    aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
                    aria-expanded={menuOpen}
                    aria-controls="menu-mobile"
                    onClick={() => setMenuOpen((v) => !v)}
                    className="flex size-11 items-center justify-center rounded-md border border-line bg-surface text-ink lg:hidden"
                >
                    {menuOpen ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
                </button>
            </div>

            <nav
                id="menu-mobile"
                aria-label="Navigasi utama"
                className={cn('flex-col gap-1 border-t border-line px-4 pt-2 pb-4 md:px-8 lg:hidden', menuOpen ? 'flex' : 'hidden')}
            >
                {sectionLinks.map((s) => (
                    <a key={s.href} href={s.href} onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center text-base text-ink no-underline">
                        {s.label}
                    </a>
                ))}
                {user && (
                    <Link to="/riwayat" className="flex min-h-11 items-center text-base text-ink no-underline">
                        Riwayat
                    </Link>
                )}
                {authLink && <div className="flex min-h-11 items-center text-base">{authLink}</div>}
                <ButtonLink to="/persiapan" fullWidth className="mt-2">
                    Mulai Simulasi
                </ButtonLink>
            </nav>
        </header>
    );
}

export function SiteFooter() {
    return (
        <footer className="mt-auto border-t border-line bg-surface">
            <div className="mx-auto flex max-w-[1440px] flex-col-reverse gap-1.5 px-4 py-6 text-[13px] leading-normal text-ink-2 md:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-20 lg:py-7 lg:text-sm">
                <span>© {new Date().getFullYear()} Simulasi CAT SKD · Platform latihan independen</span>
                <span>Simulasi, tidak berafiliasi dengan instansi pemerintah.</span>
            </div>
        </footer>
    );
}
