'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import Button from './ui/Button';

interface HeroBannerProps {
    onStartClick?: () => void;
}

export default function HeroBanner({ onStartClick }: HeroBannerProps) {
    const [isBlinking, setIsBlinking] = useState(false);

    useEffect(() => {
        const blinkInterval = setInterval(() => {
            setIsBlinking(true);
            setTimeout(() => setIsBlinking(false), 180);
        }, 3500);

        return () => clearInterval(blinkInterval);
    }, []);

    return (
        <section className="flex flex-col-reverse items-center justify-between gap-10 py-6 lg:flex-row lg:gap-12">
            <div className="max-w-xl flex-1 space-y-5">
                <h1 className="text-3xl font-bold tracking-tight text-secondary-400 sm:text-4xl">
                    Periksa Selisih Dana Toko Anda
                </h1>

                <p className="text-base leading-relaxed text-secondary-400/80">
                    Unggah 2 file CSV dari Seller Center Shopee atau TikTok Shop. Sistem
                    mencocokkan ongkir, potongan biaya, pencairan tertahan, dan retur
                    sebelum batas klaim 7–14 hari habis.
                </p>

                <div>
                    <Button type="button" size="md" onClick={onStartClick}>
                        <span>Coba Sekarang</span>
                        <ArrowRight className="h-4 w-4" strokeWidth={2} />
                    </Button>
                </div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-2 text-xs font-medium text-secondary-400">
                    <div className="flex items-center gap-1.5">
                        <Check className="h-4 w-4 shrink-0 text-semantic-success" strokeWidth={2.5} />
                        <span>Deteksi Retur Hilang</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <Check className="h-4 w-4 shrink-0 text-semantic-success" strokeWidth={2.5} />
                        <span>Cek Selisih Ongkir</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <Check className="h-4 w-4 shrink-0 text-semantic-success" strokeWidth={2.5} />
                        <span>Pantau Dana Belum Cair</span>
                    </div>
                </div>
            </div>

            <div className="relative aspect-[919/730] w-[320px] shrink-0 sm:w-[400px]">
                <img
                    src="/images/ornamen.png"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-0 h-full w-full -translate-x-4 scale-120 object-contain"
                />
                <img
                    src="/images/mascotWelcomeOpen.png"
                    alt="Mascot Pak Tuntas"
                    className={`pointer-events-none relative z-10 h-full w-full object-contain ${isBlinking ? 'opacity-0' : 'opacity-100'
                        }`}
                />
                <img
                    src="/images/mascotWelcomeBlink.png"
                    alt=""
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 z-10 h-full w-full object-contain ${isBlinking ? 'opacity-100' : 'opacity-0'
                        }`}
                />
            </div>
        </section>
    );
}