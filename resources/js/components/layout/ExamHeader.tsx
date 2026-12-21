import { Link } from 'react-router';
import { SimulationTag } from '@/components/ui';
import { initials } from '@/lib/format';
import type { User } from '@/types/api';

/** Header biru tua untuk Persiapan dan layar ujian. */
export function ExamHeader({ user }: { user: User }) {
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

export function ExamFooter() {
    return (
        <footer className="mt-auto border-t border-line bg-surface px-4 py-4 text-center text-[13px] text-ink-2 md:px-8">
            Simulasi, tidak berafiliasi dengan instansi pemerintah.
        </footer>
    );
}
