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
