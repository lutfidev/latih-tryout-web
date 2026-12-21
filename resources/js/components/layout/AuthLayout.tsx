import type { ReactNode } from 'react';
import { Card } from '@/components/ui';
import { SiteFooter, SiteHeader } from './SiteHeader';

/** Kerangka halaman Masuk/Daftar (tidak ada di design; memakai header Landing dan kartu standar). */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
    return (
        <div className="flex min-h-screen flex-col">
            <SiteHeader />
            <main className="flex flex-1 justify-center px-4 py-8 md:py-16">
                <Card className="h-fit w-full max-w-[440px] p-6 md:p-8">
                    <div className="mb-6 flex flex-col gap-1.5">
                        <h1 className="text-2xl font-bold md:text-title">{title}</h1>
                        <p className="text-[15px] leading-[1.55] text-ink-2">{subtitle}</p>
                    </div>
                    {children}
                </Card>
            </main>
            <SiteFooter />
        </div>
    );
}
