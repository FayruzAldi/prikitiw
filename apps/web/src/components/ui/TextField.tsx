'use client';

import React from 'react';

export default function TextField({
    id,
    label,
    value,
    onChange,
    placeholder,
    type = 'text',
    disabled = false,
}: {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    type?: string;
    disabled?: boolean;
}) {
    return (
        <div className="flex w-full flex-col gap-1.5">
            <label
                htmlFor={id}
                className="text-xs font-medium text-secondary-400"
            >
                {label}
            </label>
            <input
                id={id}
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                disabled={disabled}
className="h-[38px] w-full rounded-lg border border-neutral-300 bg-white px-4 py-3 text-sm leading-5 text-ink-primary outline-none transition-colors placeholder:text-neutral-400 hover:border-ink-primary focus:border-ink-primary focus:outline-none disabled:cursor-not-allowed disabled:bg-neutral-100"               />
        </div>
    );
}