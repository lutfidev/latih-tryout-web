import type { SVGProps } from 'react';

/** Ikon garis dari design (stroke 2, 24×24). Selalu dekoratif kecuali diberi aria-label. */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 18, children, ...props }: IconProps) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
            {...props}
        >
            {children}
        </svg>
    );
}

export const ArrowRightIcon = (p: IconProps) => (
    <Icon {...p}>
        <line x1="5" y1="12" x2="19" y2="12" />
        <polyline points="12 5 19 12 12 19" />
    </Icon>
);

export const InfoIcon = (p: IconProps) => (
    <Icon {...p}>
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="11" x2="12" y2="16" />
        <line x1="12" y1="8" x2="12.01" y2="8" />
    </Icon>
);

export const CheckIcon = (p: IconProps) => (
    <Icon strokeWidth={2.5} {...p}>
        <polyline points="20 6 9 17 4 12" />
    </Icon>
);

export const CloseIcon = (p: IconProps) => (
    <Icon {...p}>
        <line x1="6" y1="6" x2="18" y2="18" />
        <line x1="18" y1="6" x2="6" y2="18" />
    </Icon>
);

export const ClockIcon = (p: IconProps) => (
    <Icon {...p}>
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
    </Icon>
);

export const StopwatchIcon = (p: IconProps) => (
    <Icon {...p}>
        <circle cx="12" cy="13" r="8" />
        <polyline points="12 9 12 13 14.5 15" />
        <line x1="9" y1="2" x2="15" y2="2" />
    </Icon>
);

export const FlagIcon = ({ filled, ...p }: IconProps & { filled?: boolean }) => (
    <Icon strokeWidth={filled ? 2 : 2.2} {...p}>
        <path d="M5 21V4" />
        <path d="M5 4h11l-2 4 2 4H5" fill={filled ? 'currentColor' : 'none'} />
    </Icon>
);

export const MenuIcon = (p: IconProps) => (
    <Icon {...p}>
        <line x1="4" y1="7" x2="20" y2="7" />
        <line x1="4" y1="12" x2="20" y2="12" />
        <line x1="4" y1="17" x2="20" y2="17" />
    </Icon>
);

export const ChevronLeftIcon = (p: IconProps) => (
    <Icon strokeWidth={2.2} {...p}>
        <polyline points="15 18 9 12 15 6" />
    </Icon>
);

export const ChevronRightIcon = (p: IconProps) => (
    <Icon strokeWidth={2.2} {...p}>
        <polyline points="9 18 15 12 9 6" />
    </Icon>
);

/** Keluar (tombol Selesai Ujian). */
export const LogOutIcon = (p: IconProps) => (
    <Icon strokeWidth={2.2} {...p}>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <polyline points="16 17 21 12 16 7" />
        <line x1="21" y1="12" x2="9" y2="12" />
    </Icon>
);

export const AlertTriangleIcon = (p: IconProps) => (
    <Icon {...p}>
        <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
    </Icon>
);

export const LockIcon = (p: IconProps) => (
    <Icon {...p}>
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </Icon>
);

/** Kisi 2×2 (tombol Daftar Soal di mobile). */
export const GridIcon = (p: IconProps) => (
    <Icon {...p}>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
    </Icon>
);

/** Panel samping (tombol tampil/sembunyikan daftar soal di tablet). */
export const SidebarIcon = (p: IconProps) => (
    <Icon {...p}>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <line x1="9" y1="4" x2="9" y2="20" />
    </Icon>
);

/** Awan dicoret (offline). */
export const CloudOffIcon = (p: IconProps) => (
    <Icon {...p}>
        <path d="M22.6 17.5A5 5 0 0 0 18 10h-1.3A8 8 0 0 0 5.3 6.3" />
        <path d="M5 8a7 7 0 0 0 2 13h11a5 5 0 0 0 1.5-.2" />
        <line x1="1" y1="1" x2="23" y2="23" />
    </Icon>
);

/** Panah berputar (sedang menyimpan). */
export const SyncIcon = (p: IconProps) => (
    <Icon {...p}>
        <path d="M21 12a9 9 0 0 1-15.4 6.4L3 16" />
        <path d="M3 12a9 9 0 0 1 15.4-6.4L21 8" />
        <polyline points="21 3 21 8 16 8" />
        <polyline points="3 21 3 16 8 16" />
    </Icon>
);
