import React from 'react';

export type BadgeVariant = 'primary' | 'danger' | 'success' | 'warning' | 'neutral';

interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}

export default function Badge({
  variant = 'neutral',
  className = '',
  children,
}: BadgeProps) {
  const baseStyles =
    'inline-flex items-center justify-center rounded-lg px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap';

  const variants: Record<BadgeVariant, string> = {
    primary: 'border border-primary-300 bg-primary-100 text-secondary-400',
    danger: 'border border-semantic-danger bg-semantic-danger-50 text-semantic-danger',
    success: 'border border-semantic-success bg-semantic-success-50 text-semantic-success',
    warning: 'border border-primary-400 bg-primary-100 text-secondary-400',
    neutral: 'border border-neutral-400 bg-neutral-100 text-neutral-400',
  };

  return (
    <span className={`${baseStyles} ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
}