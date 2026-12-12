'use client';

import React from 'react';
import { Archive, ClipboardCheck, GitBranch } from 'lucide-react';
import PwaInstallButton from './PwaInstallButton';
import RekonLogo from './RekonLogo';

export type WorkspaceSection = 'audit' | 'history' | 'trace';

interface AppSidebarProps {
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  pendingCount: number;
  historyCount: number;
  storeName: string;
  actorName: string;
}

export default function AppSidebar({
  activeSection,
  onSelectSection,
  pendingCount,
  historyCount,
  storeName,
  actorName,
}: AppSidebarProps) {
  const navItems: Array<{
    id: WorkspaceSection;
    label: string;
    mobileLabel: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'audit',
      label: 'Audit Dana',
      mobileLabel: 'Audit Dana',
      icon: <ClipboardCheck className="h-4 w-4" strokeWidth={1.5} />,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    {
      id: 'history',
      label: 'Riwayat & PDF',
      mobileLabel: 'Riwayat',
      icon: <Archive className="h-4 w-4" strokeWidth={1.5} />,
      badge: historyCount > 0 ? historyCount : undefined,
    },
    {
      id: 'trace',
      label: 'Jejak Agen AI',
      mobileLabel: 'Jejak Agen',
      icon: <GitBranch className="h-4 w-4" strokeWidth={1.5} />,
    },
  ];

  return (
    <>
      {/* Mobile Top Header (Clean: Logo + Brand + PWA Install) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E4DFD5] bg-[#F4F1EA]/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <RekonLogo className="h-8 w-8 shrink-0" />
          <div className="min-w-0">
            <div className="text-sm font-semibold tracking-tight text-[#1F1A17]">RekonGuard</div>
            <div className="truncate text-[11px] text-[#635B54]">{storeName}</div>
          </div>
        </div>

        <PwaInstallButton compact />
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi utama mobile"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-[#E4DFD5] bg-[#F4F1EA]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        {navItems.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[60px] cursor-pointer flex-col items-center justify-center gap-1 px-2 py-2 text-[11px] font-medium transition ${
                active ? 'text-[#C2410C]' : 'text-[#635B54] hover:text-[#1F1A17]'
              }`}
            >
              <span className="relative">
                {item.icon}
                {item.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C2410C] px-1 font-mono text-[9px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </span>
              <span className={active ? 'font-semibold' : ''}>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Desktop Left Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-[#E4DFD5] bg-[#F4F1EA] px-4 py-6 lg:flex">
        <div>
          <div className="flex items-center gap-2.5 px-2">
            <RekonLogo className="h-8 w-8 shrink-0" />
            <div>
              <div className="text-sm font-semibold tracking-tight text-[#1F1A17]">RekonGuard</div>
              <div className="text-[11px] text-[#635B54]">Audit Seller Marketplace</div>
            </div>
          </div>

          <nav aria-label="Menu utama" className="mt-8 space-y-1">
            {navItems.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[42px] w-full cursor-pointer items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition duration-150 ${
                    active
                      ? 'border border-[#E4DFD5] bg-[#FFFFFF] text-[#1F1A17]'
                      : 'text-[#635B54] hover:bg-[#ECE7DD] hover:text-[#1F1A17]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${
                        item.id === 'audit'
                          ? 'bg-[#C2410C] text-white'
                          : 'bg-[#ECE7DD] text-[#1F1A17]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-[#E4DFD5] px-2 pt-4">
          <PwaInstallButton />
          <div>
            <div className="truncate text-xs font-semibold text-[#1F1A17]">{storeName}</div>
            <div className="mt-0.5 truncate text-[11px] text-[#635B54]">
              Pemeriksa: {actorName}
            </div>
            <div className="mt-1.5 font-mono text-[10px] text-[#635B54]">
              Tim prikitiw • IPB 2026
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
