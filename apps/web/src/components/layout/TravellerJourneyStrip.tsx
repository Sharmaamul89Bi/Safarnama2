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
    tipEn: 'Pack layers — mountain passes drop below 5°C even in bright sun.',
    tipHi: 'परतों में कपड़े रखें — तेज़ धूप में भी दर्रों पर ठंड रहती है।',
    href: 'destinations?region=north',
  },
  {
    id: 'heritage',
    labelEn: 'Heritage',
    labelHi: 'धरोहर',
    tipEn: 'Arrive at forts & temples at sunrise for soft light and quiet stone.',
    tipHi: 'सूर्योदय पर किलों और मंदिरों में जाएँ — शांत वातावरण और सुंदर रोशनी।',
    href: 'destinations?category=heritage',
  },
  {
    id: 'coast',
    labelEn: 'Coasts',
    labelHi: 'समुद्र तट',
    tipEn: 'Try local fish curry or coastal thalis at family-run beach shacks.',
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

  const skyClasses =
    sky === 'night'
      ? 'bg-gradient-to-b from-[#17171B] via-[#22222B] to-[#2C2826] text-white'
      : sky === 'dusk'
        ? 'bg-gradient-to-b from-[#FDE6D2] via-[#F7C9A6] to-[#F3E7DD] text-[#111110]'
        : 'bg-gradient-to-b from-[#F4F5F2] via-[#F8F8F6] to-[#ECECE7] text-[#111110]';

  const hillBack = sky === 'night' ? '#2A2A35' : sky === 'dusk' ? '#E4B395' : '#DFE3DF';
  const hillFront = sky === 'night' ? '#1F2026' : sky === 'dusk' ? '#D69E7F' : '#CDD4CD';
  const roadColor = sky === 'night' ? '#121214' : '#262624';
  const monumentFill = sky === 'night' ? '#3B3B48' : sky === 'dusk' ? '#C48A6A' : '#BFC6BF';

  const vehicleClass =
    pace === 'fast'
      ? 'safarnama-road-vehicle-fast'
      : pace === 'paused'
        ? 'safarnama-road-vehicle safarnama-road-vehicle-paused'
        : 'safarnama-road-vehicle';

  return (
    <div className={`relative overflow-hidden border-t border-black/[0.06] transition-colors duration-500 ${skyClasses}`}>
      {/* Subtle interactive header controls */}
      <div className="relative z-20 mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-6 pt-5 sm:px-10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-65">
            {isHi ? 'सफ़रनामा रोड ट्रिप' : 'On the Road Across India'}
          </span>
          <div className="flex items-center gap-1.5">
            {STOPS.map((stop) => {
              const isSelected = activeStopId === stop.id;
              return (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => setActiveStopId((cur) => (cur === stop.id ? null : stop.id))}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#C2410C] text-white'
                      : sky === 'night'
                        ? 'bg-white/10 text-white/80 hover:bg-white/20'
                        : 'bg-black/[0.06] text-[#111110]/80 hover:bg-black/[0.12]'
                  }`}
                >
                  {isHi ? stop.labelHi : stop.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={cyclePace}
            aria-label="Toggle camper speed"
            title={pace === 'cruise' ? 'Speed up' : pace === 'fast' ? 'Pause' : 'Resume'}
            className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[10px] font-semibold transition-colors cursor-pointer ${
              sky === 'night'
                ? 'bg-white/10 text-white hover:bg-white/20'
                : 'bg-white/80 text-[#111110] ring-1 ring-black/[0.06] hover:bg-white'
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
            aria-label="Switch sky mood"
            title={isHi ? 'आकाश बदलें' : 'Switch time of day'}
            className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[10px] font-semibold transition-colors cursor-pointer ${
              sky === 'night'
                ? 'bg-white/10 text-white hover:bg-white/20'
                : 'bg-white/80 text-[#111110] ring-1 ring-black/[0.06] hover:bg-white'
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

      {/* Playful micro-note popup when clicking a milestone pill */}
      {activeStop ? (
        <div className="relative z-20 mx-auto mt-2 max-w-[1440px] px-6 sm:px-10">
          <div
            className={`inline-flex flex-wrap items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-medium shadow-sm ${
              sky === 'night'
                ? 'bg-white/12 text-white backdrop-blur-md'
                : 'bg-white/95 text-[#111110] ring-1 ring-black/[0.06]'
            }`}
          >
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

      {/* Scenic horizon SVG */}
      <div className="relative mt-2 h-[112px] w-full overflow-hidden">
        {/* Sun / Moon orb */}
        <button
          type="button"
          onClick={cycleSky}
          aria-label="Toggle sun or moon"
          className="absolute right-[12%] top-2 z-10 cursor-pointer transition-transform hover:scale-110"
        >
          <span
            className={`block h-9 w-9 rounded-full transition-all duration-500 ${
              sky === 'night'
                ? 'bg-[#FEF3C7] shadow-[0_0_24px_rgba(254,243,199,0.55)]'
                : sky === 'dusk'
                  ? 'bg-[#EA580C] shadow-[0_0_30px_rgba(234,88,12,0.45)]'
                  : 'bg-[#F59E0B]/85 shadow-[0_0_26px_rgba(245,158,11,0.3)]'
            }`}
          />
        </button>

        {/* Stars at night */}
        {sky === 'night' ? (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <span className="absolute left-[14%] top-4 h-1 w-1 rounded-full bg-white/80" />
            <span className="absolute left-[28%] top-8 h-0.5 w-0.5 rounded-full bg-white/60" />
            <span className="absolute left-[46%] top-3 h-1 w-1 rounded-full bg-white/75" />
            <span className="absolute left-[63%] top-7 h-0.5 w-0.5 rounded-full bg-white/65" />
            <span className="absolute left-[76%] top-4 h-1 w-1 rounded-full bg-white/85" />
          </div>
        ) : (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <svg className="safarnama-cloud-slow absolute top-3 h-6 w-20 opacity-70" viewBox="0 0 80 24">
              <path
                d="M14 20h52a10 10 0 0 0 0-20 12 12 0 0 0-22-4A10 10 0 0 0 14 20Z"
                fill={sky === 'dusk' ? '#FFF1E6' : '#FFFFFF'}
              />
            </svg>
            <svg className="safarnama-cloud-mid absolute top-6 h-5 w-16 opacity-60" viewBox="0 0 80 24">
              <path
                d="M14 20h52a10 10 0 0 0 0-20 12 12 0 0 0-22-4A10 10 0 0 0 14 20Z"
                fill={sky === 'dusk' ? '#FFE8D6' : '#FFFFFF'}
              />
            </svg>
          </div>
        )}

        {/* Distant hills & India heritage silhouette */}
        <svg
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-x-0 bottom-[14px] h-[88px] w-full"
        >
          {/* Mountain peaks */}
          <path
            d="M0 95 L130 34 L240 88 L360 40 L480 95 L1440 95 L1440 120 L0 120 Z"
            fill={hillBack}
          />
          {/* Minimal dome & minarets silhouette */}
          <g fill={monumentFill}>
            <rect x="655" y="70" width="90" height="32" rx="2" />
            <path d="M675 70 C675 40 725 40 725 70 Z" />
            <rect x="698" y="34" width="4" height="12" rx="2" />
            <rect x="640" y="54" width="6" height="48" rx="1" />
            <rect x="754" y="54" width="6" height="48" rx="1" />
            <circle cx="643" cy="52" r="4" />
            <circle cx="757" cy="52" r="4" />
          </g>
          {/* Rolling foreground hills */}
          <path
            d="M0 92 Q260 66 520 90 T1040 84 T1440 90 L1440 120 L0 120 Z"
            fill={hillFront}
          />
          {/* Tiny coastal palms */}
          <g stroke={monumentFill} strokeWidth="2.5" strokeLinecap="round" fill="none">
            <path d="M1110 92 Q1114 70 1122 60" />
            <path d="M1122 60 Q1110 56 1104 63" />
            <path d="M1122 60 Q1134 56 1138 64" />
            <path d="M1155 92 Q1150 74 1144 66" />
            <path d="M1144 66 Q1134 64 1130 70" />
            <path d="M1144 66 Q1154 62 1158 70" />
          </g>
        </svg>

        {/* Road strip */}
        <div
          className="absolute inset-x-0 bottom-0 h-[14px]"
          style={{ backgroundColor: roadColor }}
        >
          <div className="mx-auto mt-[6px] h-[2px] w-full border-t-2 border-dashed border-white/35" />
        </div>

        {/* Playful gliding camper van (click to honk + hop!) */}
        <button
          type="button"
          onClick={() => setHonkCount((c) => c + 1)}
          aria-label="Honk traveller camper van"
          title={isHi ? 'क्लिक करें!' : 'Click to beep!'}
          className={`absolute bottom-[8px] left-0 z-10 cursor-pointer focus:outline-none ${vehicleClass}`}
        >
          <div className={pace === 'paused' ? '' : 'safarnama-bob'}>
            {honkCount > 0 ? (
              <span
                key={honkCount}
                className="pointer-events-none absolute -top-5 left-9 whitespace-nowrap rounded-full bg-[#111110] px-2 py-0.5 text-[9px] font-bold text-white"
              >
                {honkCount % 2 === 0 ? 'Chalo! ✨' : 'Beep!'}
              </span>
            ) : null}
            <svg width="78" height="38" viewBox="0 0 78 38" aria-hidden="true">
              {/* Roof luggage rack */}
              <rect x="18" y="6" width="24" height="4" rx="1.5" fill="#111110" />
              <rect x="20" y="2" width="12" height="5" rx="1.5" fill="#D97706" />
              <rect x="33" y="3" width="8" height="4" rx="1" fill="#15803D" />
              {/* Camper body */}
              <path
                d="M10 27 L10 15 Q10 10 16 10 L51 10 Q56 10 59 15 L64 20 Q68 21 68 25 L68 27 Z"
                fill="#FFFFFF"
                stroke="#111110"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Saffron stripe */}
              <path d="M10 21 L67 21 L67 26 L10 26 Z" fill="#C2410C" />
              {/* Windows */}
              <rect x="16" y="13" width="13" height="6" rx="1.5" fill="#DBEAFE" stroke="#111110" strokeWidth="1.2" />
              <rect x="32" y="13" width="11" height="6" rx="1.5" fill="#DBEAFE" stroke="#111110" strokeWidth="1.2" />
              <path d="M46 13 L53 13 L57 19 L46 19 Z" fill="#DBEAFE" stroke="#111110" strokeWidth="1.2" strokeLinejoin="round" />
              {/* Headlight glow at night */}
              {sky === 'night' ? (
                <path d="M68 22 L106 16 L106 31 L68 26 Z" fill="rgba(254,243,199,0.28)" />
              ) : null}
              <circle cx="67" cy="23.5" r="2" fill="#FEF08A" />
              {/* Wheels */}
              <circle cx="23" cy="29" r="5.5" fill="#111110" />
              <circle cx="23" cy="29" r="2.2" fill="#F5F5F3" />
              <circle cx="56" cy="29" r="5.5" fill="#111110" />
              <circle cx="56" cy="29" r="2.2" fill="#F5F5F3" />
            </svg>
          </div>
        </button>
      </div>
    </div>
  );
}
