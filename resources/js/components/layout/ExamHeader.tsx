import { Link, NavLink } from 'react-router';
import { SimulationTag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { initials } from '@/lib/format';
import type { User } from '@/types/api';

/** Header biru tua untuk Persiapan dan layar ujian. */
/** `withHistory` menampilkan tautan Riwayat (Persiapan, Hasil, Riwayat; tidak saat ujian). */
export function ExamHeader({ user, withHistory = false }: { user: User; withHistory?: boolean }) {
    return (
        <header className="bg-header text-white">
            <div className="flex h-14 items-center justify-between px-4 md:px-8 lg:h-16">
                <div className="flex items-center gap-2 lg:gap-3">
                    <Link to="/" className="text-[15px] font-bold tracking-[0.3px] text-white no-underline lg:text-base">
                        SIMULASI CAT SKD
                    </Link>
                    <SimulationTag dark />
                </div>
                <div className="flex items-center gap-3 text-sm">
                    {withHistory && (
                        <NavLink
                            to="/riwayat"
                            className={({ isActive }) =>
                                cn('mr-1 flex min-h-11 items-center no-underline hover:text-white md:mr-3', isActive ? 'font-semibold text-white' : 'text-header-ink-2')
                            }
                        >
                            Riwayat
                        </NavLink>
                    )}
                    <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold lg:text-[13px]">
                        {initials(user.name)}
                    </span>
                    <span className="hidden md:inline">{user.name}</span>
                    <span className="sr-only md:hidden">{user.name}</span>
                </div>
            </div>
        </header>
    );
}

export function ExamFooter({ note }: { note?: string }) {
    return (
        <footer className="mt-auto border-t border-line bg-surface px-4 py-4 text-center text-[13px] leading-normal text-ink-2 md:px-8">
            Simulasi, tidak berafiliasi dengan instansi pemerintah.{note && ` ${note}`}
        </footer>
    );
}
