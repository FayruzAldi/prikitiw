'use client';

import React from 'react';
import { CheckCircle2, Clock, ShieldAlert, XCircle } from 'lucide-react';
import type { AgentRun } from '@prikitiw/agent-core';

interface AgentTraceViewProps {
  run: AgentRun | null;
}

export default function AgentTraceView({ run }: AgentTraceViewProps) {
  if (!run) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1F1A17]">Jejak Agen AI</h1>
        <div className="rounded-xl border border-dashed border-[#E4DFD5] bg-[#F4F1EA]/50 p-8 text-center">
          <p className="text-sm font-medium text-[#1F1A17]">Belum ada eksekusi agen yang berjalan.</p>
          <p className="mt-1 text-xs text-[#635B54]">
            Jalankan audit pada menu <strong>Audit Dana</strong> untuk melihat proses <em>Task Decomposition</em>, <em>Tool Calling</em>, <em>Approval Gate</em>, dan <em>Immutable Audit Log</em>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1F1A17]">
          Transparansi Kerja Agen AI (4 Pilar)
        </h1>
        <p className="mt-1 text-sm text-[#635B54]">
          Run ID: <span className="font-mono text-[#1F1A17]">{run.runId}</span> • Mode Planner:{' '}
          <span className="font-mono text-[#1F1A17]">{run.plannerMode ?? 'primary'}</span> • Status:{' '}
          <span className="font-mono font-semibold text-[#1F1A17]">{run.status}</span>
        </p>
      </div>

      {/* 5 Sub-Tasks */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-[#1F1A17]">
          1. Task Decomposition &amp; Tool Execution ({run.steps.length} Langkah)
        </h2>
        <div className="divide-y divide-[#E4DFD5] rounded-xl border border-[#E4DFD5] bg-white">
          {run.steps.map((step, idx) => (
            <div
              key={step.id}
              className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                {step.status === 'COMPLETED' && (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1E6B45]" strokeWidth={1.5} />
                )}
                {step.status === 'AWAITING_APPROVAL' && (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6310]" strokeWidth={1.5} />
                )}
                {step.status === 'REJECTED' && (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C2410C]" strokeWidth={1.5} />
                )}
                {(step.status === 'PENDING' || step.status === 'RUNNING') && (
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#635B54]" strokeWidth={1.5} />
                )}
                <div>
                  <div className="text-sm font-medium text-[#1F1A17]">
                    {idx + 1}. {step.title}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-[#635B54]">
                    tool: {step.toolName}
                  </div>
                  {step.rationale && (
                    <p className="mt-1 text-xs text-[#635B54]">{step.rationale}</p>
                  )}
                </div>
              </div>
              <span className="shrink-0 self-start rounded bg-[#F4F1EA] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#1F1A17]">
                {step.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Immutable Audit Log */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-[#1F1A17]">
          2. Immutable Audit Log ({run.auditLog.length} Event)
        </h2>
        <div className="overflow-x-auto rounded-xl border border-[#E4DFD5]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E4DFD5] bg-[#F4F1EA] text-[11px] font-semibold text-[#635B54]">
                <th className="px-4 py-2.5">#</th>
                <th className="px-4 py-2.5">Waktu</th>
                <th className="px-4 py-2.5">Event</th>
                <th className="px-4 py-2.5">Rincian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DFD5] bg-white font-mono text-[11px]">
              {run.auditLog.map((entry) => (
                <tr key={entry.seq}>
                  <td className="px-4 py-2.5 text-[#635B54]">{entry.seq}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap text-[#635B54]">
                    {entry.timestamp.slice(11, 19)}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-[#1F1A17]">{entry.eventType}</td>
                  <td className="px-4 py-2.5 text-[#635B54]">{JSON.stringify(entry.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
