import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type CardProps = HTMLAttributes<HTMLElement> & { as?: 'section' | 'div' | 'article' };

/** Kartu putih: border `line`, radius 8px, tanpa bayangan. */
export function Card({ as: Tag = 'section', className, ...props }: CardProps) {
    return <Tag className={cn('rounded-lg border border-line bg-surface', className)} {...props} />;
}

interface CardHeaderProps {
    title: ReactNode;
    action?: ReactNode;
    className?: string;
    /** Tingkat judul; default h2. */
    level?: 2 | 3;
}

/** Kepala kartu: judul 17/600 dengan garis bawah. */
export function CardHeader({ title, action, className, level = 2 }: CardHeaderProps) {
    const Heading = level === 2 ? 'h2' : 'h3';

    return (
        <div className={cn('flex min-h-[52px] items-center justify-between gap-4 border-b border-line px-4 py-3.5 lg:px-6 lg:py-[18px]', className)}>
            <Heading className="text-base font-semibold lg:text-[17px]">{title}</Heading>
            {action}
        </div>
    );
}

/** Label section: 13/600 uppercase `ink-2`. */
export function SectionLabel({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
    return <h2 className={cn('text-[13px] font-semibold uppercase tracking-[0.5px] text-ink-2', className)} {...props} />;
}
