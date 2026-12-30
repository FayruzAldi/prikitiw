import React from 'react';

type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';
type ButtonVariant = 'primary' | 'secondary' | 'outline';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const baseStyles =
    'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg font-semibold transition disabled:cursor-not-allowed';

  const sizes: Record<ButtonSize, string> = {
    xs: 'px-3 py-1.5 text-xs',     // 12px horizontal, 6px vertical
    sm: 'px-4 py-2 text-sm',       // 16px horizontal, 8px vertical
    md: 'px-6 py-3 text-sm',       // 24px horizontal, 12px vertical
    lg: 'px-8 py-4 text-base',     // 32px horizontal, 16px vertical
  };

  const variants: Record<ButtonVariant, string> = {
    primary:
      'bg-accent-primary text-ink-primary hover:bg-ink-primary hover:text-accent-primary active:bg-ink-primary active:text-accent-primary disabled:bg-neutral-300 disabled:text-white disabled:hover:bg-neutral-300 disabled:hover:text-white',
    secondary:
      'bg-ink-primary text-accent-primary hover:opacity-90 disabled:bg-neutral-300 disabled:text-white',
    outline:
      'border border-border-hairline bg-surface text-ink-primary hover:bg-shell disabled:bg-neutral-100 disabled:text-neutral-400',
  };

  return (
    <button
      className={`${baseStyles} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}