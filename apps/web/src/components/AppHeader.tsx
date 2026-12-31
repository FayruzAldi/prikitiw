'use client';

import React from 'react';
import Button from './ui/Button';
import RekonLogo from './RekonLogo';
import type { WorkspaceSection } from './AppSidebar';

interface AppHeaderProps {
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  historyCount?: number;
}

export default function AppHeader({
  activeSection,
  onSelectSection,
  historyCount = 0,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-neutral-300 bg-neutral-50">
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-8 lg:px-16 lg:py-4">
        <button
          type="button"
          onClick={() => onSelectSection('audit')}
          className="inline-flex cursor-pointer items-center gap-3 border-0 text-left outline-none transition hover:opacity-85 focus:outline-none focus-visible:outline-none"
        >
          <RekonLogo variant="app-icon" className="h-9 w-9 shrink-0" />
          <span className="text-base font-bold tracking-tight text-secondary-400 sm:text-lg">
            RekonGuard
          </span>
        </button>
        <nav aria-label="Menu utama" className="flex items-center gap-2 sm:gap-3">
          <Button
            type="button"
            variant={activeSection === 'trace' ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => onSelectSection('trace')}
          >
            Jejak Agen AI
          </Button>
          <Button
            type="button"
            variant={activeSection === 'history' ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => onSelectSection('history')}
          >
            <span>Riwayat</span>
            {historyCount > 0 && (
              <span className="font-sans text-xs font-semibold tabular-nums">
                {historyCount}
              </span>
            )}
          </Button>
        </nav>
      </div>
    </header>
  );
}