'use client';

import type { Locale } from '@safarnama/shared-types';
import { Moon, Pause, Play, Sparkles, Sun, Zap } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type SkyMode = 'day' | 'dusk' | 'night';
type PaceMode = 'cruise' | 'fast' | 'paused';

interface TravellerJourneyStripProps {
  locale: Locale;
}

const STOPS = [
  {
    id: 'himalaya',
    labelEn: 'Himalayas',
    labelHi: 'हिमालय',
    tipEn: 'Pack layers — high passes stay crisp even under bright midday sun.',
    tipHi: 'परतों में कपड़े रखें — तेज़ धूप में भी दर्रों पर ठंड रहती है।',
    href: 'destinations?region=north',
  },
  {
    id: 'heritage',
    labelEn: 'Heritage',
    labelHi: 'धरोहर',
    tipEn: 'Arrive at forts & marble monuments at sunrise for soft golden light.',
    tipHi: 'सूर्योदय पर किलों और स्मारकों में जाएँ — शांत वातावरण और सुंदर रोशनी।',
    href: 'destinations?category=heritage',
  },
  {
    id: 'coast',
    labelEn: 'Coasts',
    labelHi: 'समुद्र तट',
    tipEn: 'Savour regional coastal thalis & slow houseboat evenings down south.',
    tipHi: 'तटीय यात्रा में स्थानीय पारिवारिक रसोई की थाली ज़रूर आज़माएँ।',
    href: 'food',
  },
] as const;

export function TravellerJourneyStrip({ locale }: TravellerJourneyStripProps) {
  const isHi = locale === 'hi';
  const [sky, setSky] = useState<SkyMode>('day');
  const [pace, setPace] = useState<PaceMode>('cruise');
  const [activeStopId, setActiveStopId] = useState<string | null>(null);
  const [honkCount, setHonkCount] = useState(0);

  const activeStop = useMemo(
    () => STOPS.find((s) => s.id === activeStopId) ?? null,
    [activeStopId],
  );

  function cycleSky() {
    setSky((prev) => (prev === 'day' ? 'dusk' : prev === 'dusk' ? 'night' : 'day'));
  }

  function cyclePace() {
    setPace((prev) => (prev === 'cruise' ? 'fast' : prev === 'fast' ? 'paused' : 'cruise'));
  }

  const moodFilter =
    sky === 'night'
      ? 'brightness-[0.42] saturate-[0.72] hue-rotate-[-12deg]'
      : sky === 'dusk'
        ? 'brightness-[0.86] saturate-[1.18] sepia-[0.22]'
        : 'brightness-100';

  const moodOverlay =
    sky === 'night'
      ? 'bg-gradient-to-b from-[#0F172A]/62 via-[#1E293B]/35 to-[#0B0F19]/45'
      : sky === 'dusk'
        ? 'bg-gradient-to-b from-[#9A3412]/20 via-[#EA580C]/14 to-transparent'
        : 'bg-gradient-to-b from-[#111110]/10 via-transparent to-transparent';

  const vehicleClass =
    pace === 'fast'
      ? 'safarnama-road-vehicle-fast'
      : pace === 'paused'
        ? 'safarnama-road-vehicle safarnama-road-vehicle-paused'
        : 'safarnama-road-vehicle';

  return (
    <div className="relative overflow-hidden border-t border-[#EAEAE6] bg-[#EAE6DC]">
      <div className="relative h-[220px] sm:h-[268px] lg:h-[300px] w-full overflow-hidden">
        {/* Seamless AI editorial gouache India panorama (Himalayas -> Taj & Fort -> Western Ghats & Palms -> Highway) */}
        <img
          src="/images/footer/india-panorama.jpg"
          alt={
            isHi
              ? 'हिमालय से ताजमहल और पश्चिमी घाट तक भारत का यात्रा चित्रण'
              : 'Editorial gouache illustration of India from the Himalayas through the Taj Mahal to the Western Ghats'
          }
          loading="lazy"
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom transition-all duration-700 ${moodFilter}`}
        />

        {/* Atmospheric sky grading */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-all duration-700 ${moodOverlay}`}
        />

        {/* Subtle stars in night mode */}
        {sky === 'night' ? (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <span className="absolute left-[11%] top-12 h-1 w-1 rounded-full bg-white/85" />
            <span className="absolute left-[26%] top-7 h-0.5 w-0.5 rounded-full bg-white/70" />
            <span className="absolute left-[43%] top-10 h-1 w-1 rounded-full bg-white/80" />
            <span className="absolute left-[61%] top-6 h-0.5 w-0.5 rounded-full bg-white/75" />
            <span className="absolute left-[76%] top-11 h-1 w-1 rounded-full bg-white/85" />
            <span className="absolute left-[88%] top-8 h-0.5 w-0.5 rounded-full bg-white/70" />
          </div>
        ) : null}

        {/* Minimal floating control bar in upper sky */}
        <div className="relative z-20 mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5 px-5 pt-4 sm:px-10 sm:pt-5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`mr-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
                sky === 'night' ? 'text-white/85' : 'text-[#2B2926]/80'
              }`}
            >
              {isHi ? 'सफ़रनामा रोड ट्रिप' : 'Across India'}
            </span>
            {STOPS.map((stop) => {
              const isSelected = activeStopId === stop.id;
              return (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => setActiveStopId((cur) => (cur === stop.id ? null : stop.id))}
                  className={`rounded-full px-3 py-1 text-[10px] font-semibold backdrop-blur-md transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#C2410C] text-white shadow-sm'
                      : sky === 'night'
                        ? 'bg-white/15 text-white ring-1 ring-white/20 hover:bg-white/25'
                        : 'bg-white/75 text-[#111110] ring-1 ring-black/[0.08] hover:bg-white'
                  }`}
                >
                  {isHi ? stop.labelHi : stop.labelEn}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={cyclePace}
              aria-label="Toggle touring car speed"
              className={`inline-flex h-7 items-center gap-1 rounded-full px-3 text-[10px] font-semibold backdrop-blur-md transition-colors cursor-pointer ${
                sky === 'night'
                  ? 'bg-white/15 text-white ring-1 ring-white/20 hover:bg-white/25'
                  : 'bg-white/75 text-[#111110] ring-1 ring-black/[0.08] hover:bg-white'
              }`}
            >
              {pace === 'cruise' ? (
                <Play className="h-2.5 w-2.5" />
              ) : pace === 'fast' ? (
                <Zap className="h-2.5 w-2.5 text-[#C2410C]" />
              ) : (
                <Pause className="h-2.5 w-2.5" />
              )}
              <span className="capitalize">{pace}</span>
            </button>

            <button
              type="button"
              onClick={cycleSky}
              aria-label="Switch lighting mood"
              className={`inline-flex h-7 items-center gap-1 rounded-full px-3 text-[10px] font-semibold backdrop-blur-md transition-colors cursor-pointer ${
                sky === 'night'
                  ? 'bg-white/15 text-white ring-1 ring-white/20 hover:bg-white/25'
                  : 'bg-white/75 text-[#111110] ring-1 ring-black/[0.08] hover:bg-white'
              }`}
            >
              {sky === 'night' ? (
                <Moon className="h-2.5 w-2.5 text-[#FDE68A]" />
              ) : sky === 'dusk' ? (
                <Sparkles className="h-2.5 w-2.5 text-[#C2410C]" />
              ) : (
                <Sun className="h-2.5 w-2.5 text-[#D97706]" />
              )}
              <span className="capitalize">{sky}</span>
            </button>
          </div>
        </div>

        {/* Optional playful milestone tip */}
        {activeStop ? (
          <div className="relative z-20 mx-auto mt-2.5 max-w-[1440px] px-5 sm:px-10">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full bg-white/92 px-3.5 py-1.5 text-[11px] font-medium text-[#111110] shadow-sm backdrop-blur-md ring-1 ring-black/[0.06]">
              <span>{isHi ? activeStop.tipHi : activeStop.tipEn}</span>
              <Link
                href={`/${locale}/${activeStop.href}`}
                className="font-semibold text-[#C2410C] hover:underline whitespace-nowrap"
              >
                {isHi ? 'देखें →' : 'Explore →'}
              </Link>
            </div>
          </div>
        ) : null}

        {/* Matching AI-illustrated vintage Hindustan Ambassador PNG gliding smoothly along the painted road */}
        <button
          type="button"
          onClick={() => setHonkCount((c) => c + 1)}
          aria-label="Honk vintage touring car"
          title={isHi ? 'क्लिक करें!' : 'Click to beep'}
          className={`absolute bottom-[10px] sm:bottom-[14px] lg:bottom-[16px] left-0 z-20 cursor-pointer focus:outline-none ${vehicleClass}`}
        >
          <div className={`relative ${pace === 'paused' ? '' : 'safarnama-bob'}`}>
            {honkCount > 0 ? (
              <span
                key={honkCount}
                className="pointer-events-none absolute -top-5 left-12 whitespace-nowrap rounded-full bg-[#111110] px-2.5 py-0.5 text-[9px] font-bold text-white shadow-md"
              >
                {honkCount % 2 === 0 ? 'Chalo! →' : 'Beep beep!'}
              </span>
            ) : null}

            {/* Soft headlight beam cone on dusk / night */}
            {sky !== 'day' ? (
              <span
                aria-hidden="true"
                style={{
                  clipPath: 'polygon(0% 35%, 100% 0%, 100% 100%, 0% 65%)',
                }}
                className={`pointer-events-none absolute -right-[70px] bottom-[10px] sm:bottom-[12px] h-[34px] w-[76px] bg-gradient-to-r ${
                  sky === 'night'
                    ? 'from-[#FEF3C7]/60 to-transparent'
                    : 'from-[#FDE68A]/35 to-transparent'
                }`}
              />
            ) : null}

            {/* Ground contact shadow anchored under both tires */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-2 -bottom-[1px] h-[6px] rounded-full bg-black/40 blur-[3px]"
            />

            <img
              src="/images/footer/touring-car.png"
              alt="Vintage cream and terracotta Indian touring car"
              draggable={false}
              className={`relative block w-[112px] sm:w-[138px] lg:w-[152px] select-none transition-all duration-700 ${
                sky === 'night' ? 'brightness-[0.78] contrast-[1.06]' : sky === 'dusk' ? 'brightness-[0.94] sepia-[0.14]' : ''
              }`}
            />
          </div>
        </button>
      </div>
    </div>
  );
}
