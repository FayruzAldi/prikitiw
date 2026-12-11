'use client';

import React from 'react';
import { FileCheck2, Home, ShieldAlert, UploadCloud } from 'lucide-react';

export type NavTab = 'overview' | 'audit' | 'approval' | 'ledger';

interface FloatingEspressoNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  pendingApprovalCount: number;
  committedCount: number;
}

export default function FloatingEspressoNav({
  activeTab,
  onSelectTab,
  pendingApprovalCount,
  committedCount,
}: FloatingEspressoNavProps) {
  const items: Array<{
    id: NavTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Beranda', icon: <Home className="h-4 w-4" /> },
    { id: 'audit', label: 'Audit CSV', icon: <UploadCloud className="h-4 w-4" /> },
    {
      id: 'approval',
      label: 'Approval',
      icon: <ShieldAlert className="h-4 w-4" />,
      badge: pendingApprovalCount > 0 ? pendingApprovalCount : undefined,
    },
    {
      id: 'ledger',
      label: 'Ledger & PDF',
      icon: <FileCheck2 className="h-4 w-4" />,
      badge: committedCount > 0 ? committedCount : undefined,
    },
  ];

  return (
    <nav
      aria-label="Navigasi utama RekonGuard"
      className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 px-3"
    >
      <div className="espresso-dock flex items-center gap-1.5 p-1.5">
        {items.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition duration-150 ${
                active
                  ? 'bg-[#C4421A] text-white shadow-sm'
                  : 'text-[#E6DFD3] hover:bg-white/10 hover:text-white'
              }`}
            >
              {item.icon}
              <span className="hidden sm:inline">{item.label}</span>
              {item.badge !== undefined && (
                <span
                  className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-bold ${
                    active ? 'bg-[#2A201A] text-white' : 'bg-[#D4A548] text-[#221A15]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
