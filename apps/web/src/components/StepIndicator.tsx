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
    <div className="overflow-hidden rounded-lg border border-primary-500 bg-primary-500">
      {/* Compact Mobile Progress Strip */}
      <div className="p-3 sm:hidden">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-secondary-400">
            Langkah {activeStep.num}/3: {activeStep.title}
          </span>
          <span className="text-secondary-400/70">{activeStep.desc}</span>
        </div>
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className={`h-1.5 rounded-full transition ${currentStep > step.num
                ? 'bg-semantic-success'
                : currentStep === step.num
                  ? 'bg-secondary-400'
                  : 'bg-primary-500/40'
                }`}
            />
          ))}
        </div>
      </div>

      {/* Desktop 3-Column Chevron Stepper */}
      <ol aria-label="Tahapan audit dana" className="hidden sm:grid sm:grid-cols-3">
        {STEPS.map((step, index) => {
          const isCurrent = currentStep === step.num;
          const isCompleted = currentStep > step.num;
          const isFirst = index === 0;
          const isLast = index === STEPS.length - 1;
          const clickable =
            step.num === 1 ||
            (step.num === 2 && canVisitStep2) ||
            (step.num === 3 && canVisitStep3);

          const chevronClip = isFirst
            ? 'polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%)'
            : isLast
              ? 'polygon(0 0, 100% 0, 100% 100%, 0 100%, 14px 50%)'
              : 'polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%, 14px 50%)';

          return (
            <li
              key={step.num}
              className={`relative ${isFirst ? 'z-30' : isLast ? 'z-10' : 'z-20'} ${!isFirst ? '-ml-3' : ''
                }`}
            >
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onSelectStep(step.num)}
                style={{ clipPath: chevronClip }}
                className={`flex w-full items-center gap-3 py-3.5 text-left transition ${isFirst ? 'pl-8 pr-6' : 'pl-9 pr-8'
                  } ${clickable ? 'cursor-pointer hover:brightness-95' : 'cursor-default'
                  } ${isCurrent ? 'bg-primary-100' : 'bg-primary-400'
                  }`}
              >
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary-400 font-mono text-xs font-semibold text-neutral-50">
                  {isCompleted ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : step.num}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-secondary-400">
                    {step.title}
                  </span>
                  <span className="block truncate text-xs text-secondary-400/70">
                    {step.desc}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}