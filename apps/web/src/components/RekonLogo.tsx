import React from 'react';

interface RekonLogoProps {
  className?: string;
  variant?: 'app-icon' | 'symbol';
}

export default function RekonLogo({
  className = 'h-8 w-8',
  variant = 'app-icon',
}: RekonLogoProps) {
  if (variant === 'symbol') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 256 256"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          className="fill-secondary-400"
          fillRule="evenodd"
          d="M44 32 H140 A60 60 0 0 1 140 152 H84 V224 H44 Z M84 72 H140 A20 20 0 0 1 140 112 H84 Z"
        />
        <path className="fill-primary-500" d="M108 160 H148 L212 224 H172 Z" />
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="0" y="0" width="256" height="256" rx="56" className="fill-secondary-400" />
      <path
        className="fill-neutral-50"
        fillRule="evenodd"
        d="M65 56 H137 A45 45 0 0 1 137 146 H95 V200 H65 Z M95 86 H137 A15 15 0 0 1 137 116 H95 Z"
      />
      <path className="fill-primary-500" d="M113 152 H143 L191 200 H161 Z" />
    </svg>
  );
}