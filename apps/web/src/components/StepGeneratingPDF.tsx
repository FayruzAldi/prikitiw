"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";

interface StepGeneratingPdfProps {
    isAlmostDone?: boolean;
    progress?: number;
}

export function StepGeneratingPdf({
    isAlmostDone = false,
    progress,
}: StepGeneratingPdfProps) {
    const [isBlinking, setIsBlinking] = useState(false);
    const [dotCount, setDotCount] = useState(1);

    const showThumbsUp = isAlmostDone || (typeof progress === "number" && progress >= 85);

    useEffect(() => {
        const dotTimer = setInterval(() => {
            setDotCount((prev) => (prev >= 3 ? 1 : prev + 1));
        }, 450);

        return () => clearInterval(dotTimer);
    }, []);

    useEffect(() => {
        if (showThumbsUp) {
            setIsBlinking(false);
            return;
        }

        let blinkTimeout: NodeJS.Timeout;

        const blinkInterval = setInterval(() => {
            setIsBlinking(true);
            blinkTimeout = setTimeout(() => {
                setIsBlinking(false);
            }, 180); // Durasi kedip singkat & natural
        }, 2800); // Jeda antar kedipan

        return () => {
            clearInterval(blinkInterval);
            clearTimeout(blinkTimeout);
        };
    }, [showThumbsUp]);

    const activeFrame = showThumbsUp ? 2 : isBlinking ? 1 : 0;

    return (
        <div className="flex min-h-[420px] w-full flex-col items-center justify-center rounded-lg px-6 py-12 text-center">
            <div className="relative mb-6 flex h-56 w-56 items-center justify-center">
                <div
                    aria-hidden="true"
                    className="absolute inset-4 animate-pulse rounded-full bg-primary-400/40 blur-3xl"
                />

                <Image
                    src="/images/mascot-pdf-normal.png"
                    alt="Maskot sedang menyusun Surat Banding PDF"
                    fill
                    priority
                    className={`object-contain transition-opacity duration-100 ${activeFrame === 0 ? "opacity-100" : "opacity-0"
                        }`}
                />
                <Image
                    src="/images/mascot-pdf-blink.png"
                    alt="Maskot berkedip"
                    fill
                    priority
                    className={`object-contain transition-opacity duration-100 ${activeFrame === 1 ? "opacity-100" : "opacity-0"
                        }`}
                />
                <Image
                    src="/images/mascot-pdf-thumbsup.png"
                    alt="Maskot mengacungkan jempol"
                    fill
                    priority
                    className={`object-contain transition-opacity duration-200 ${activeFrame === 2 ? "opacity-100" : "opacity-0"
                        }`}
                />
            </div>

            <h2 className="font-sans text-xl font-bold tracking-tight text-secondary-400 sm:text-2xl">
                {showThumbsUp
                    ? "Sedikit lagi selesai"
                    : "Sedang menyusun Surat Banding PDF"}
                <span className="inline-block w-6 text-left tabular-nums">
                    {".".repeat(dotCount)}
                </span>
            </h2>

            <p className="mt-2 max-w-md font-sans text-sm leading-relaxed text-neutral-400">
                {showThumbsUp
                    ? "Dokumen Anda sudah rapi dan sedang difinalisasi untuk diunduh."
                    : "Mohon tunggu sebentar, sistem sedang merapikan seluruh data dan bukti klaim Anda ke dalam satu dokumen."}
            </p>
        </div>
    );
}