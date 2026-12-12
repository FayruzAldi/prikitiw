import React from 'react';

interface RekonLogoProps {
  className?: string;
}

export default function RekonLogo({ className = 'h-8 w-8' }: RekonLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="512" height="512" rx="112" fill="#1F1A17" />
      <path
        d="M132 138C132 120.327 146.327 106 164 106H348C365.673 106 380 120.327 380 138V270C380 344.2 323.5 397.8 256 420C188.5 397.8 132 344.2 132 270V138Z"
        fill="#F4F1EA"
      />
      <rect x="184" y="168" width="144" height="26" rx="13" fill="#1F1A17" />
      <rect x="184" y="216" width="96" height="26" rx="13" fill="#635B54" />
      <circle cx="328" cy="310" r="68" fill="#C2410C" />
      <path
        d="M298 310L319 331L360 290"
        stroke="#FFFFFF"
        strokeWidth="22"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
