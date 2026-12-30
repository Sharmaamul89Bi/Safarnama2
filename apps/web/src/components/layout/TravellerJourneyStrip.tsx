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
    image: '/images/dest_ladakh_monastery_1798546109294.jpg',
    altEn: 'Himalayan monastery mountains in Ladakh',
    tipEn: 'Pack layers — high passes stay crisp even under bright midday sun.',
    tipHi: 'परतों में कपड़े रखें — तेज़ धूप में भी दर्रों पर ठंड रहती है।',
    href: 'destinations?region=north',
  },
  {
    id: 'heritage',
    labelEn: 'Heritage',
    labelHi: 'धरोहर',
    image: '/images/hero_hampi_heritage_1798546108101.jpg',
    altEn: 'Golden sunrise over Hampi stone ruins',
    tipEn: 'Arrive at forts & temples near sunrise for calm light and quiet stone.',
    tipHi: 'सूर्योदय पर किलों और मंदिरों में जाएँ — शांत वातावरण और सुंदर रोशनी।',
    href: 'destinations?category=heritage',
  },
  {
    id: 'coast',
    labelEn: 'Coasts',
    labelHi: 'समुद्र तट',
    image: '/images/dest_kerala_backwaters_1798546107708.jpg',
    altEn: 'Palm-lined Kerala backwaters',
    tipEn: 'Savour regional coastal thalis & houseboat sunsets along southern shores.',
    tipHi: 'तटीय यात्रा में स्थानीय पारिवारिक रसोई की थाली ज़रूर आज़माएँ।',
    href: 'food',
  },
] as const;

export function TravellerJourneyStrip({ locale }: TravellerJourneyStripProps) {
  const isHi = locale === 'hi';
  const [sky, setSky] = useState<SkyMode>('dusk');
  const [pace, setPace] = useState<PaceMode>('cruise');
  const [activeStopId, setActiveStopId] = useState<string>('heritage');
  const [honkCount, setHonkCount] = useState(0);

  const activeStop = useMemo(
    () => STOPS.find((s) => s.id === activeStopId) ?? STOPS[1],
    [activeStopId],
  );

  function cycleSky() {
    setSky((prev) => (prev === 'day' ? 'dusk' : prev === 'dusk' ? 'night' : 'day'));
  }

  function cyclePace() {
    setPace((prev) => (prev === 'cruise' ? 'fast' : prev === 'fast' ? 'paused' : 'cruise'));
  }

  const gradeOverlay =
    sky === 'night'
      ? 'bg-gradient-to-t from-[#0B0C10]/95 via-[#131726]/72 to-[#0C1020]/78'
      : sky === 'dusk'
        ? 'bg-gradient-to-t from-[#1E1410]/88 via-[#7C3A1E]/42 to-[#1D1A22]/55'
        : 'bg-gradient-to-t from-[#1C201C]/78 via-[#262B24]/25 to-[#1C201C]/42';

  const vehicleClass =
    pace === 'fast'
      ? 'safarnama-road-vehicle-fast'
      : pace === 'paused'
        ? 'safarnama-road-vehicle safarnama-road-vehicle-paused'
        : 'safarnama-road-vehicle';

  const wheelSpinClass =
    pace === 'fast'
      ? 'safarnama-wheel-spin-fast'
      : pace === 'paused'
        ? ''
        : 'safarnama-wheel-spin';

  return (
    <div className="relative overflow-hidden border-t border-black/[0.08] bg-[#141413] text-white">
      {/* Real India photographic panorama backdrop (cross-fades on stop click) */}
      <div className="relative h-[184px] sm:h-[196px] w-full overflow-hidden">
        {STOPS.map((stop) => (
          <img
            key={stop.id}
            src={stop.image}
            alt={stop.altEn}
            loading="lazy"
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
              stop.id === activeStop.id ? 'opacity-100 scale-[1.01]' : 'opacity-0'
            }`}
          />
        ))}

        {/* Cinematic time-of-day color grade */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-all duration-700 ${gradeOverlay}`}
        />

        {/* Delicate stars in night mode */}
        {sky === 'night' ? (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <span className="absolute left-[14%] top-6 h-1 w-1 rounded-full bg-white/80" />
            <span className="absolute left-[29%] top-11 h-0.5 w-0.5 rounded-full bg-white/60" />
            <span className="absolute left-[47%] top-5 h-1 w-1 rounded-full bg-white/75" />
            <span className="absolute left-[63%] top-10 h-0.5 w-0.5 rounded-full bg-white/70" />
            <span className="absolute left-[79%] top-6 h-1 w-1 rounded-full bg-white/85" />
          </div>
        ) : null}

        {/* Minimal controls overlay */}
        <div className="relative z-20 mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-6 pt-5 sm:px-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/75">
              {isHi ? 'सफ़रनामा रोड ट्रिप' : 'On the Road Across India'}
            </span>
            <div className="flex items-center gap-1.5">
              {STOPS.map((stop) => {
                const isSelected = activeStop.id === stop.id;
                return (
                  <button
                    key={stop.id}
                    type="button"
                    onClick={() => setActiveStopId(stop.id)}
                    className={`rounded-full px-3 py-1 text-[10px] font-semibold backdrop-blur-md transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white text-[#111110] shadow-sm'
                        : 'bg-white/15 text-white/90 ring-1 ring-white/20 hover:bg-white/25'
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
              aria-label="Toggle vehicle speed"
              className="inline-flex h-7 items-center gap-1 rounded-full bg-black/35 px-3 text-[10px] font-semibold text-white backdrop-blur-md ring-1 ring-white/20 transition-colors hover:bg-black/50 cursor-pointer"
            >
              {pace === 'cruise' ? (
                <Play className="h-2.5 w-2.5" />
              ) : pace === 'fast' ? (
                <Zap className="h-2.5 w-2.5 text-[#FB923C]" />
              ) : (
                <Pause className="h-2.5 w-2.5" />
              )}
              <span className="capitalize">{pace}</span>
            </button>

            <button
              type="button"
              onClick={cycleSky}
              aria-label="Switch lighting mood"
              className="inline-flex h-7 items-center gap-1 rounded-full bg-black/35 px-3 text-[10px] font-semibold text-white backdrop-blur-md ring-1 ring-white/20 transition-colors hover:bg-black/50 cursor-pointer"
            >
              {sky === 'night' ? (
                <Moon className="h-2.5 w-2.5 text-[#FDE68A]" />
              ) : sky === 'dusk' ? (
                <Sparkles className="h-2.5 w-2.5 text-[#FB923C]" />
              ) : (
                <Sun className="h-2.5 w-2.5 text-[#FBBF24]" />
              )}
              <span className="capitalize">{sky}</span>
            </button>
          </div>
        </div>

        {/* Active editorial travel caption */}
        <div className="relative z-20 mx-auto mt-3 max-w-[1440px] px-6 sm:px-10">
          <div className="inline-flex flex-wrap items-center gap-2 rounded-full bg-black/38 px-3.5 py-1.5 text-[11px] font-medium text-white/95 backdrop-blur-md ring-1 ring-white/15">
            <span>{isHi ? activeStop.tipHi : activeStop.tipEn}</span>
            <Link
              href={`/${locale}/${activeStop.href}`}
              className="font-semibold text-[#FDBA74] hover:text-white whitespace-nowrap"
            >
              {isHi ? 'देखें →' : 'Explore →'}
            </Link>
          </div>
        </div>

        {/* Realistic highway surface */}
        <div className="absolute inset-x-0 bottom-0 h-[18px] bg-gradient-to-b from-[#232322] to-[#141413] border-t border-white/15">
          <div className="mt-[8px] h-[1px] w-full border-t border-dashed border-white/30" />
        </div>

        {/* Detailed touring SUV silhouette with rotating alloy wheels & minimal suspension glide */}
        <button
          type="button"
          onClick={() => setHonkCount((c) => c + 1)}
          aria-label="Honk touring car"
          title={isHi ? 'क्लिक करें!' : 'Click to beep'}
          className={`absolute bottom-[7px] left-0 z-20 cursor-pointer focus:outline-none ${vehicleClass}`}
        >
          <div className={pace === 'paused' ? '' : 'safarnama-bob'}>
            {honkCount > 0 ? (
              <span
                key={honkCount}
                className="pointer-events-none absolute -top-5 left-11 whitespace-nowrap rounded-full bg-white/95 px-2.5 py-0.5 text-[9px] font-bold text-[#111110] shadow-md"
              >
                {honkCount % 2 === 0 ? 'Chalo! →' : 'Beep beep!'}
              </span>
            ) : null}

            <svg width="118" height="44" viewBox="0 0 118 44" aria-hidden="true">
              <defs>
                <linearGradient id="carBody" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F4F4F1" />
                  <stop offset="55%" stopColor="#DCDCD6" />
                  <stop offset="100%" stopColor="#A9A9A3" />
                </linearGradient>
                <linearGradient id="carGlass" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#2A3242" />
                  <stop offset="100%" stopColor="#12161E" />
                </linearGradient>
                <linearGradient id="beamGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop
                    offset="0%"
                    stopColor={sky === 'night' ? '#FEF3C7' : '#FDE68A'}
                    stopOpacity={sky === 'night' ? '0.45' : '0.24'}
                  />
                  <stop offset="100%" stopColor="#FEF3C7" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Subtle ground shadow */}
              <ellipse cx="56" cy="37" rx="44" ry="3.2" fill="rgba(0,0,0,0.45)" />

              {/* Headlight volumetric beam (subtle by day, bright at dusk/night) */}
              {sky !== 'day' ? (
                <path d="M100 23 L118 16 L118 36 L100 28 Z" fill="url(#beamGrad)" />
              ) : null}

              {/* Roof expedition rack & subtle cargo case */}
              <rect x="24" y="10" width="38" height="2" rx="1" fill="#1E1E1D" />
              <rect x="28" y="6" width="18" height="4" rx="1.2" fill="#2F302D" />
              <rect x="49" y="7" width="9" height="3" rx="1" fill="#8A3B12" />

              {/* Lower touring SUV body */}
              <path
                d="M12 31 L11 24 Q11 20 15 19 L21 18 L27 12 Q30 9.5 34 9.5 L63 9.5 Q67 9.5 72 13 L80 18.5 L94 20 Q99 20.5 100 24.5 L100 30 Q100 32 97 32 L15 32 Q12 32 12 31 Z"
                fill="url(#carBody)"
                stroke="#181816"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />

              {/* Subtle side body crease & saffron accent pinstripe */}
              <path d="M13 26.5 L98 26.5" stroke="#C2410C" strokeWidth="1.3" opacity="0.9" />
              <path d="M14 28.5 L96 28.5" stroke="#52524E" strokeWidth="0.6" opacity="0.55" />

              {/* Tinted panoramic cabin glazing */}
              <path
                d="M24 18 L29 13 Q31 11.5 34 11.5 L48 11.5 L48 18 Z"
                fill="url(#carGlass)"
              />
              <path d="M50 11.5 L62 11.5 Q65 11.5 68 13.5 L74.5 18 L50 18 Z" fill="url(#carGlass)" />
              {/* Crisp glass reflection highlight */}
              <path d="M31 12.5 L44 12.5 L42 14 L29 14 Z" fill="rgba(255,255,255,0.22)" />
              <path d="M52 12.5 L63 12.5 L67 14.5 L52 14.5 Z" fill="rgba(255,255,255,0.2)" />

              {/* Door seams */}
              <line x1="49" y1="18" x2="49" y2="30" stroke="#181816" strokeWidth="0.7" opacity="0.5" />
              <line x1="74" y1="18" x2="74" y2="30" stroke="#181816" strokeWidth="0.7" opacity="0.5" />

              {/* Tail light & LED headlight */}
              <rect x="11" y="21.5" width="3.2" height="3" rx="0.8" fill="#DC2626" />
              <rect x="97.2" y="22.5" width="3.2" height="2.4" rx="0.8" fill="#FEF9C3" />

              {/* Wheel arches */}
              <path d="M19 32 A9 9 0 0 1 37 32 Z" fill="#141413" />
              <path d="M72 32 A9 9 0 0 1 90 32 Z" fill="#141413" />

              {/* Rear alloy wheel */}
              <g className={wheelSpinClass}>
                <circle cx="28" cy="32" r="7.2" fill="#171716" />
                <circle cx="28" cy="32" r="4.4" fill="#B6B6B0" />
                <circle cx="28" cy="32" r="2.6" fill="#2A2A28" />
                <line x1="28" y1="27.8" x2="28" y2="36.2" stroke="#E5E5DF" strokeWidth="0.9" />
                <line x1="23.8" y1="32" x2="32.2" y2="32" stroke="#E5E5DF" strokeWidth="0.9" />
                <line x1="25" y1="29" x2="31" y2="35" stroke="#E5E5DF" strokeWidth="0.8" />
                <line x1="31" y1="29" x2="25" y2="35" stroke="#E5E5DF" strokeWidth="0.8" />
              </g>

              {/* Front alloy wheel */}
              <g className={wheelSpinClass}>
                <circle cx="81" cy="32" r="7.2" fill="#171716" />
                <circle cx="81" cy="32" r="4.4" fill="#B6B6B0" />
                <circle cx="81" cy="32" r="2.6" fill="#2A2A28" />
                <line x1="81" y1="27.8" x2="81" y2="36.2" stroke="#E5E5DF" strokeWidth="0.9" />
                <line x1="76.8" y1="32" x2="85.2" y2="32" stroke="#E5E5DF" strokeWidth="0.9" />
                <line x1="78" y1="29" x2="84" y2="35" stroke="#E5E5DF" strokeWidth="0.8" />
                <line x1="84" y1="29" x2="78" y2="35" stroke="#E5E5DF" strokeWidth="0.8" />
              </g>
            </svg>
          </div>
        </button>
      </div>
    </div>
  );
}
