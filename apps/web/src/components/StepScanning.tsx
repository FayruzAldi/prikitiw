'use client';

import React, { useEffect, useState } from 'react';

interface StepScanningProps {
  label?: string;
}

export default function StepScanning({ label }: StepScanningProps) {
  const [isAltFrame, setIsAltFrame] = useState(false);
  const [dotCount, setDotCount] = useState(1);

  useEffect(() => {
    const frameTimer = setInterval(() => {
      setIsAltFrame((prev) => !prev);
    }, 1000);

    const dotTimer = setInterval(() => {
      setDotCount((prev) => (prev % 3) + 1);
    }, 450);

    return () => {
      clearInterval(frameTimer);
      clearInterval(dotTimer);
    };
  }, []);

  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg bg-neutral-50 px-4 py-12 text-center">
      <div className="relative h-56 w-56 shrink-0">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 -left-16 z-0 h-64 w-64 rounded-full bg-radial from-primary-400/70 via-primary-300/35 to-transparent blur-2xl"
        />
        <img
          src="/images/mascotScanningUp.png"
          alt="Sedang memeriksa laporan"
          className={`pointer-events-none relative z-10 h-full w-full object-contain ${
            isAltFrame ? 'opacity-0' : 'opacity-100'
          }`}
        />
        <img
          src="/images/mascotScanningDown.png"
          alt=""
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-10 h-full w-full object-contain ${
            isAltFrame ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      <h2 className="mt-4 text-xl font-bold text-secondary-400">
        Sedang memeriksa laporan Anda
        <span className="inline-block w-5 text-left">{'.'.repeat(dotCount)}</span>
      </h2>
      <p className="mt-1.5 max-w-md text-sm text-secondary-400/80">
        Mohon tunggu sebentar, sistem sedang memeriksa data pesanan dan pencairan Anda.
      </p>
    </div>
  );
}