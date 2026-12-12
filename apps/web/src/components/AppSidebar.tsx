'use client';

import React from 'react';
import { Archive, ClipboardCheck, GitBranch } from 'lucide-react';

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
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'audit',
      label: 'Audit Dana',
      icon: <ClipboardCheck className="h-4 w-4" strokeWidth={1.5} />,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    {
      id: 'history',
      label: 'Riwayat & PDF',
      icon: <Archive className="h-4 w-4" strokeWidth={1.5} />,
      badge: historyCount > 0 ? historyCount : undefined,
    },
    {
      id: 'trace',
      label: 'Jejak Agen AI',
      icon: <GitBranch className="h-4 w-4" strokeWidth={1.5} />,
    },
  ];

  return (
    <>
      {/* Mobile Top Bar */}
      <header className="flex items-center justify-between border-b border-[#E4DFD5] bg-[#F4F1EA] px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#1F1A17] font-mono text-xs font-semibold text-white">
            RG
          </span>
          <span className="text-sm font-semibold tracking-tight text-[#1F1A17]">RekonGuard</span>
        </div>

        <nav aria-label="Navigasi utama" className="flex items-center gap-1">
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-[#1F1A17] text-white'
                    : 'text-[#635B54] hover:bg-[#ECE7DD] hover:text-[#1F1A17]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="rounded-full bg-[#C2410C] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Desktop Left Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-[#E4DFD5] bg-[#F4F1EA] px-4 py-6 lg:flex">
        <div>
          <div className="flex items-center gap-2.5 px-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#1F1A17] font-mono text-xs font-semibold text-white">
              RG
            </span>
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
                      ? 'bg-[#FFFFFF] text-[#1F1A17] border border-[#E4DFD5]'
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

        <div className="border-t border-[#E4DFD5] pt-4 px-2">
          <div className="text-xs font-semibold text-[#1F1A17] truncate">{storeName}</div>
          <div className="mt-0.5 text-[11px] text-[#635B54] truncate">Pemeriksa: {actorName}</div>
          <div className="mt-2 font-mono text-[10px] text-[#635B54]">Tim prikitiw • IPB 2026</div>
        </div>
      </aside>
    </>
  );
}
