import React from 'react';

export interface RekonIconProps {
  className?: string;
}

export function ReturnBoxCheckIcon({ className = 'h-4 w-4' }: RekonIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3 L4 7 V16 L12 20 L13 19.5" />
      <path d="M4 7 L12 11 L20 7" />
      <path d="M12 3 L20 7 V12" />
      <path d="M12 11 V20" />
      <path d="M15 17.5 L17 19.5 L21 15" />
    </svg>
  );
}

export function ShippingScaleIcon({ className = 'h-4 w-4' }: RekonIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M7 20 H17" />
      <path d="M12 8 V20" />
      <path d="M4 10 L20 6" />
      <rect x="3" y="13" width="5" height="4" rx="1" />
      <rect x="16" y="9" width="5" height="4" rx="1" />
    </svg>
  );
}

export function PendingPayoutIcon({ className = 'h-4 w-4' }: RekonIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M10 19 H5 A2 2 0 0 1 3 17 V7 A2 2 0 0 1 5 5 H17 A2 2 0 0 1 19 7 V9" />
      <path d="M3 9 H19" />
      <path d="M6 13 H10" />
      <circle cx="17" cy="16" r="4.5" />
      <path d="M17 14 V16 L18.5 17" />
    </svg>
  );
}

export function FeeCutIcon({ className = 'h-4 w-4' }: RekonIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 3 H19 V21 L16 19 L13.5 21 L10.5 19 L8 21 L5 19 Z" />
      <path d="M9 15 L15 9" />
      <circle cx="9.5" cy="9.5" r="1" />
      <circle cx="14.5" cy="14.5" r="1" />
    </svg>
  );
}

export function DisputePdfIcon({ className = 'h-4 w-4' }: RekonIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M6 3 H14 L18 7 V21 H6 Z" />
      <path d="M14 3 V7 H18" />
      <path d="M9 11 H15" />
      <path d="M9 14.5 H12" />
      <path d="M10 18 L11.5 19.5 L15 16" />
    </svg>
  );
}

export function LedgerAuditIcon({ className = 'h-4 w-4' }: RekonIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M12 4 V20" />
      <path d="M6 9 H9" />
      <path d="M6 13 H9" />
      <path d="M15 9 H18" />
      <path d="M14.5 14.5 L16 16 L19 12.5" />
    </svg>
  );
}
