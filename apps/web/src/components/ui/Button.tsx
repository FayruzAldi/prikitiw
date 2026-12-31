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
      'bg-primary-500 text-secondary-400 hover:bg-secondary-400 hover:text-primary-500 active:bg-secondary-400 active:text-primary-500 disabled:bg-neutral-300 disabled:text-neutral-50 disabled:hover:bg-neutral-300 disabled:hover:text-neutral-50',
    secondary:
      'bg-secondary-400 text-primary-500 hover:opacity-90 disabled:bg-neutral-300 disabled:text-neutral-50',
    outline:
      'border border-neutral-300 bg-neutral-50 text-secondary-400 hover:border-secondary-400 hover:bg-secondary-400 hover:text-primary-500 active:border-secondary-400 active:bg-secondary-400 active:text-primary-500 disabled:bg-neutral-100 disabled:text-neutral-400',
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