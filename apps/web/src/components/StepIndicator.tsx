'use client';

import React from 'react';
import { Check } from 'lucide-react';

export type AuditStepNumber = 1 | 2 | 3;

interface StepIndicatorProps {
  currentStep: AuditStepNumber;
  canVisitStep2: boolean;
  canVisitStep3: boolean;
  onSelectStep: (step: AuditStepNumber) => void;
}

const STEPS: Array<{ num: AuditStepNumber; title: string; desc: string }> = [
  { num: 1, title: 'Masukkan Laporan', desc: '2 CSV Seller Center' },
  { num: 2, title: 'Periksa & Konfirmasi', desc: 'Cek fisik retur & nominal' },
  { num: 3, title: 'Unduh Surat Banding', desc: 'PDF siap unggah & jurnal' },
];

export default function StepIndicator({
  currentStep,
  canVisitStep2,
  canVisitStep3,
  onSelectStep,
}: StepIndicatorProps) {
  const activeStep = STEPS.find((s) => s.num === currentStep) ?? STEPS[0];

  return (
    <div className="border-b border-[#E4DFD5] pb-4 sm:pb-5">
      {/* Compact Mobile Progress Strip */}
      <div className="sm:hidden">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#1F1A17]">
            Langkah {activeStep.num} dari 3: {activeStep.title}
          </span>
          <span className="text-[#635B54]">{activeStep.desc}</span>
        </div>
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className={`h-1.5 rounded-full transition ${
                currentStep > step.num
                  ? 'bg-[#1E6B45]'
                  : currentStep === step.num
                    ? 'bg-[#C2410C]'
                    : 'bg-[#ECE7DD]'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Desktop 3-Column Stepper */}
      <ol aria-label="Tahapan audit dana" className="hidden gap-3 sm:grid sm:grid-cols-3">
        {STEPS.map((step) => {
          const isCurrent = currentStep === step.num;
          const isCompleted = currentStep > step.num;
          const clickable =
            step.num === 1 ||
            (step.num === 2 && canVisitStep2) ||
            (step.num === 3 && canVisitStep3);

          return (
            <li key={step.num}>
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onSelectStep(step.num)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
                  clickable ? 'cursor-pointer hover:bg-[#F4F1EA]' : 'cursor-default opacity-60'
                } ${isCurrent ? 'bg-[#F4F1EA]' : ''}`}
              >
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                    isCompleted
                      ? 'bg-[#1E6B45] text-white'
                      : isCurrent
                        ? 'bg-[#C2410C] text-white'
                        : 'border border-[#E4DFD5] bg-white text-[#635B54]'
                  }`}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : step.num}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-[#1F1A17]">{step.title}</span>
                  <span className="block truncate text-xs text-[#635B54]">{step.desc}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
