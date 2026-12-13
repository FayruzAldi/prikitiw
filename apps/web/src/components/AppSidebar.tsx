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
      icon: <ClipboardCheck className="h-4 w-4" strokeWidth={1.75} />,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    {
      id: 'history',
      label: 'Riwayat & PDF',
      mobileLabel: 'Riwayat',
      icon: <Archive className="h-4 w-4" strokeWidth={1.75} />,
      badge: historyCount > 0 ? historyCount : undefined,
    },
    {
      id: 'trace',
      label: 'Jejak Agen AI',
      mobileLabel: 'Jejak Agen',
      icon: <GitBranch className="h-4 w-4" strokeWidth={1.75} />,
    },
  ];

  return (
    <>
      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#DDD5C7] bg-[#EDE7DC]/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <RekonLogo className="h-9 w-9 shrink-0 shadow-xs" />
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
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-[#DDD5C7] bg-[#FAF7F1]/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_18px_-8px_rgba(31,26,23,0.12)] backdrop-blur-md lg:hidden"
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
              {active && (
                <span className="absolute top-0 h-0.5 w-10 rounded-full bg-[#C2410C]" />
              )}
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
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#DDD5C7] bg-[#EDE7DC] px-4 py-6 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:overflow-y-auto">
        <div>
          <div className="flex items-center gap-3 px-2">
            <RekonLogo className="h-9 w-9 shrink-0 shadow-xs" />
            <div>
              <div className="text-base font-semibold tracking-tight text-[#1F1A17]">
                RekonGuard
              </div>
              <div className="text-[11px] text-[#635B54]">Audit Dana Marketplace</div>
            </div>
          </div>

          <div className="mt-7 px-2 text-[10px] font-semibold tracking-wider text-[#635B54] uppercase">
            Menu Utama
          </div>
          <nav aria-label="Menu utama" className="mt-2 space-y-1.5">
            {navItems.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition duration-150 ${
                    active
                      ? 'border border-[#DDD5C7] bg-white text-[#1F1A17] shadow-xs'
                      : 'text-[#635B54] hover:bg-[#E4DDD0] hover:text-[#1F1A17]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={active ? 'text-[#C2410C]' : 'text-[#635B54]'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${
                        item.id === 'audit'
                          ? 'bg-[#C2410C] text-white'
                          : 'bg-[#EDE7DC] text-[#1F1A17]'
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

        <div className="space-y-3">
          <PwaInstallButton />
          <div className="rounded-xl border border-[#DDD5C7] bg-white/80 p-3.5">
            <div className="text-[10px] font-semibold tracking-wider text-[#635B54] uppercase">
              Profil Toko Aktif
            </div>
            <div className="mt-1 truncate text-xs font-semibold text-[#1F1A17]">{storeName}</div>
            <div className="mt-0.5 truncate text-[11px] text-[#635B54]">
              Pemeriksa: {actorName}
            </div>
            <div className="mt-2 border-t border-[#E6DFD3] pt-2 font-mono text-[10px] text-[#635B54]">
              Tim prikitiw • IPB 2026
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
