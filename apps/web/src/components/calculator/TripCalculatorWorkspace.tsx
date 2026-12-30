'use client';

import {
  formatInr,
  haversineKm,
  type BudgetTier,
  type GeoPoint,
  type Locale,
} from '@safarnama/shared-types';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  Copy,
  Minus,
  Plus,
  Printer,
  RefreshCw,
  Route,
  Sparkles,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';

export interface CalculatorDestination {
  slug: string;
  name: string;
  stateName: string;
  category: string;
  coordinates: GeoPoint;
  suggestedDaysMin: number;
  suggestedDaysMax: number;
  dailyBenchmarksInr: {
    budget: number;
    midrange: number;
    comfort: number;
    note?: string;
  };
}

interface TripCalculatorWorkspaceProps {
  locale: Locale;
  destinations: CalculatorDestination[];
}

type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'JPY' | 'SGD' | 'AUD' | 'CAD';
type TransitMode = 'train' | 'road' | 'flight';

const CURRENCY_META: Record<CurrencyCode, { symbol: string; name: string; flag: string }> = {
  INR: { symbol: '₹', name: 'Indian Rupee', flag: 'INR' },
  USD: { symbol: '$', name: 'US Dollar', flag: 'USD' },
  EUR: { symbol: '€', name: 'Euro', flag: 'EUR' },
  GBP: { symbol: '£', name: 'British Pound', flag: 'GBP' },
  JPY: { symbol: '¥', name: 'Japanese Yen', flag: 'JPY' },
  SGD: { symbol: 'S$', name: 'Singapore Dollar', flag: 'SGD' },
  AUD: { symbol: 'A$', name: 'Australian Dollar', flag: 'AUD' },
  CAD: { symbol: 'C$', name: 'Canadian Dollar', flag: 'CAD' },
};

// Offline fallback rates (1 INR → target currency) used only if Frankfurter API is unreachable
const FALLBACK_RATES_FROM_INR: Record<CurrencyCode, number> = {
  INR: 1,
  USD: 0.0117,
  EUR: 0.0108,
  GBP: 0.0092,
  JPY: 1.82,
  SGD: 0.0157,
  AUD: 0.0182,
  CAD: 0.0165,
};

const ORIGIN_HUBS: Array<{ labelEn: string; labelHi: string; coordinates: GeoPoint }> = [
  { labelEn: 'New Delhi', labelHi: 'नई दिल्ली', coordinates: { lat: 28.6139, lng: 77.209 } },
  { labelEn: 'Mumbai', labelHi: 'मुंबई', coordinates: { lat: 19.076, lng: 72.8777 } },
  { labelEn: 'Bengaluru', labelHi: 'बेंगलुरु', coordinates: { lat: 12.9716, lng: 77.5946 } },
  { labelEn: 'Kolkata', labelHi: 'कोलकाता', coordinates: { lat: 22.5726, lng: 88.3639 } },
  { labelEn: 'Chennai', labelHi: 'चेन्नई', coordinates: { lat: 13.0827, lng: 80.2707 } },
  { labelEn: 'Hyderabad', labelHi: 'हैदराबाद', coordinates: { lat: 17.385, lng: 78.4867 } },
  { labelEn: 'Jaipur', labelHi: 'जयपुर', coordinates: { lat: 26.9124, lng: 75.7873 } },
  { labelEn: 'Kochi', labelHi: 'कोच्चि', coordinates: { lat: 9.9312, lng: 76.2673 } },
];

// Realistic India cost shares when decomposing each destination's daily per-person benchmark
const TIER_SPLIT: Record<BudgetTier, { stay: number; food: number; local: number; activity: number }> = {
  budget: { stay: 0.44, food: 0.3, local: 0.16, activity: 0.1 },
  midrange: { stay: 0.52, food: 0.24, local: 0.14, activity: 0.1 },
  comfort: { stay: 0.58, food: 0.2, local: 0.12, activity: 0.1 },
};

function computeTierTotal(params: {
  tier: BudgetTier;
  selectedDests: CalculatorDestination[];
  days: number;
  travellers: number;
  rooms: number;
  roundTripKm: number;
  transit: TransitMode;
  includeActivities: boolean;
  bufferPct: number;
}) {
  const { tier, selectedDests, days, travellers, rooms, roundTripKm, transit, includeActivities, bufferPct } =
    params;

  // Average daily benchmark across selected destinations
  const avgDailyPerPerson =
    selectedDests.length > 0
      ? selectedDests.reduce((acc, d) => acc + d.dailyBenchmarksInr[tier], 0) / selectedDests.length
      : tier === 'budget'
        ? 1800
        : tier === 'midrange'
          ? 4200
          : 9500;

  const split = TIER_SPLIT[tier];
  const nights = Math.max(0, days - 1);

  // Stay scales by rooms (assuming base benchmark reflects twin-sharing ~2 guests/room)
  const roomFactor = Math.max(1, rooms);
  const perRoomPerNight = avgDailyPerPerson * split.stay * 1.65;
  const stay = Math.round(perRoomPerNight * nights * roomFactor);

  // Food & local transit scale per traveller per day
  const food = Math.round(avgDailyPerPerson * split.food * travellers * days);
  const local = Math.round(avgDailyPerPerson * split.local * travellers * days);
  const activities = includeActivities
    ? Math.round(avgDailyPerPerson * split.activity * travellers * days)
    : 0;

  // Intercity transit estimate based on real Haversine round-trip distance
  let intercity = 0;
  if (roundTripKm > 0) {
    if (transit === 'train') {
      const ratePerKm = tier === 'budget' ? 0.9 : tier === 'midrange' ? 2.1 : 3.5;
      intercity = Math.round(Math.max(400, roundTripKm * ratePerKm) * travellers);
    } else if (transit === 'road') {
      // Cab/fuel scales roughly per vehicle (up to 4 guests per car)
      const vehicles = Math.max(1, Math.ceil(travellers / 4));
      const ratePerKm = tier === 'budget' ? 10 : tier === 'midrange' ? 14 : 20;
      intercity = Math.round(roundTripKm * ratePerKm * vehicles);
    } else {
      // Flight: base airport fare + distance component per traveller
      const legs = Math.max(2, selectedDests.length + 1);
      const flightPerLeg =
        tier === 'budget'
          ? 2800 + roundTripKm * 1.6 / legs
          : tier === 'midrange'
            ? 4200 + roundTripKm * 2.1 / legs
            : 7500 + roundTripKm * 3.0 / legs;
      intercity = Math.round(flightPerLeg * legs * travellers);
    }
  }

  const subtotal = stay + food + local + activities + intercity;
  const buffer = Math.round((subtotal * bufferPct) / 100);
  const total = subtotal + buffer;
  const perPerson = Math.round(total / Math.max(1, travellers));
  const perDay = Math.round(total / Math.max(1, days));

  return { stay, food, local, activities, intercity, subtotal, buffer, total, perPerson, perDay };
}

export function TripCalculatorWorkspace({
  locale,
  destinations,
}: TripCalculatorWorkspaceProps) {
  const isHi = locale === 'hi';

  // Live currency state (Frankfurter ECB API)
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [rates, setRates] = useState<Record<CurrencyCode, number>>(FALLBACK_RATES_FROM_INR);
  const [rateSource, setRateSource] = useState<'loading' | 'live' | 'fallback'>('loading');
  const [rateDate, setRateDate] = useState<string | null>(null);

  // Quick FX converter
  const [fxAmount, setFxAmount] = useState<string>('10000');
  const [fxTarget, setFxTarget] = useState<CurrencyCode>('USD');
  const [fxReversed, setFxReversed] = useState(false);

  // Trip inputs
  const [originLabel, setOriginLabel] = useState<string>('New Delhi');
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    destinations.slice(0, 2).map((d) => d.slug),
  );
  const [days, setDays] = useState<number>(5);
  const [travellers, setTravellers] = useState<number>(2);
  const [rooms, setRooms] = useState<number>(1);
  const [autoRooms, setAutoRooms] = useState<boolean>(true);
  const [tier, setTier] = useState<BudgetTier>('midrange');
  const [transit, setTransit] = useState<TransitMode>('train');
  const [includeActivities, setIncludeActivities] = useState<boolean>(true);
  const [bufferPct, setBufferPct] = useState<number>(10);
  const [copied, setCopied] = useState(false);

  const fetchRates = useCallback(async () => {
    setRateSource('loading');
    try {
      const res = await fetch(
        'https://api.frankfurter.app/latest?from=INR&to=USD,EUR,GBP,JPY,SGD,AUD,CAD',
        { cache: 'no-store' },
      );
      if (!res.ok) throw new Error('FX unavailable');
      const data = (await res.json()) as { date?: string; rates?: Record<string, number> };
      if (!data.rates) throw new Error('Invalid FX payload');
      setRates({
        INR: 1,
        USD: data.rates.USD ?? FALLBACK_RATES_FROM_INR.USD,
        EUR: data.rates.EUR ?? FALLBACK_RATES_FROM_INR.EUR,
        GBP: data.rates.GBP ?? FALLBACK_RATES_FROM_INR.GBP,
        JPY: data.rates.JPY ?? FALLBACK_RATES_FROM_INR.JPY,
        SGD: data.rates.SGD ?? FALLBACK_RATES_FROM_INR.SGD,
        AUD: data.rates.AUD ?? FALLBACK_RATES_FROM_INR.AUD,
        CAD: data.rates.CAD ?? FALLBACK_RATES_FROM_INR.CAD,
      });
      setRateDate(data.date ?? null);
      setRateSource('live');
    } catch {
      setRateSource('fallback');
    }
  }, []);

  useEffect(() => {
    void fetchRates();
  }, [fetchRates]);

  useEffect(() => {
    if (autoRooms) {
      setRooms(Math.max(1, Math.ceil(travellers / 2)));
    }
  }, [travellers, autoRooms]);

  const selectedDests = useMemo(
    () =>
      selectedSlugs
        .map((slug) => destinations.find((d) => d.slug === slug))
        .filter((d): d is CalculatorDestination => Boolean(d)),
    [selectedSlugs, destinations],
  );

  // Compute round-trip great-circle corridor distance * 1.22 road/rail factor
  const roundTripKm = useMemo(() => {
    const origin = ORIGIN_HUBS.find((h) => h.labelEn === originLabel) ?? ORIGIN_HUBS[0]!;
    if (selectedDests.length === 0) return 0;
    let total = 0;
    let prev = origin.coordinates;
    for (const d of selectedDests) {
      total += haversineKm(prev, d.coordinates);
      prev = d.coordinates;
    }
    total += haversineKm(prev, origin.coordinates);
    return Math.round(total * 1.22);
  }, [originLabel, selectedDests]);

  const breakdown = useMemo(
    () =>
      computeTierTotal({
        tier,
        selectedDests,
        days,
        travellers,
        rooms,
        roundTripKm,
        transit,
        includeActivities,
        bufferPct,
      }),
    [tier, selectedDests, days, travellers, rooms, roundTripKm, transit, includeActivities, bufferPct],
  );

  const tierComparison = useMemo(
    () =>
      (['budget', 'midrange', 'comfort'] as const).map((t) => ({
        tier: t,
        result: computeTierTotal({
          tier: t,
          selectedDests,
          days,
          travellers,
          rooms,
          roundTripKm,
          transit,
          includeActivities,
          bufferPct,
        }),
      })),
    [selectedDests, days, travellers, rooms, roundTripKm, transit, includeActivities, bufferPct],
  );

  function formatMoney(amountInr: number, code: CurrencyCode = currency): string {
    if (code === 'INR') return formatInr(Math.round(amountInr), locale);
    const converted = amountInr * (rates[code] ?? 1);
    return new Intl.NumberFormat(locale === 'hi' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: code === 'JPY' ? 0 : 0,
    }).format(converted);
  }

  function toggleDestination(slug: string) {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  }

  async function handleCopySummary() {
    const destNames = selectedDests.map((d) => d.name).join(' → ') || 'India';
    const lines = [
      `Safarnama Trip Cost Estimate`,
      `Route: ${originLabel} → ${destNames} → ${originLabel} (~${roundTripKm.toLocaleString('en-IN')} km)`,
      `Plan: ${days} days · ${travellers} travellers · ${rooms} room(s) · ${tier.toUpperCase()} · ${transit.toUpperCase()}`,
      `---`,
      `Accommodation: ${formatMoney(breakdown.stay)}`,
      `Food & Dining: ${formatMoney(breakdown.food)}`,
      `Local Transit: ${formatMoney(breakdown.local)}`,
      `Intercity Travel: ${formatMoney(breakdown.intercity)}`,
      ...(includeActivities ? [`Activities & Entry: ${formatMoney(breakdown.activities)}`] : []),
      `Buffer (${bufferPct}%): ${formatMoney(breakdown.buffer)}`,
      `---`,
      `TOTAL: ${formatMoney(breakdown.total)}${currency !== 'INR' ? ` (${formatInr(breakdown.total, 'en')})` : ''}`,
      `Per Person: ${formatMoney(breakdown.perPerson)} · Per Day: ${formatMoney(breakdown.perDay)}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  // Standalone converter value
  const parsedFx = Math.max(0, Number(fxAmount) || 0);
  const fxResult = fxReversed
    ? parsedFx / (rates[fxTarget] || 1)
    : parsedFx * (rates[fxTarget] || 1);

  const ledgerItems = [
    {
      label: isHi ? 'आवास (कमरे)' : 'Accommodation',
      sub: isHi ? `${Math.max(0, days - 1)} रात · ${rooms} कमरे` : `${Math.max(0, days - 1)} nights · ${rooms} room(s)`,
      amount: breakdown.stay,
      color: 'bg-[#111110]',
    },
    {
      label: isHi ? 'भोजन एवं पेय' : 'Food & Dining',
      sub: isHi ? `${travellers} यात्री · ${days} दिन` : `${travellers} guests · ${days} days`,
      amount: breakdown.food,
      color: 'bg-[#C2410C]',
    },
    {
      label: isHi ? 'अंतर-शहर यात्रा' : 'Intercity Travel',
      sub: isHi ? `${transit} · ~${roundTripKm.toLocaleString('en-IN')} km` : `${transit} · ~${roundTripKm.toLocaleString('en-IN')} km`,
      amount: breakdown.intercity,
      color: 'bg-[#1D4ED8]',
    },
    {
      label: isHi ? 'स्थानीय परिवहन' : 'Local Transit',
      sub: isHi ? 'ऑटो, कैब एवं मेट्रो' : 'Autos, metro & local cabs',
      amount: breakdown.local,
      color: 'bg-[#0F766E]',
    },
    ...(includeActivities
      ? [
          {
            label: isHi ? 'प्रवेश शुल्क एवं गतिविधियाँ' : 'Activities & Entry',
            sub: isHi ? 'स्मारक एवं गाइड अनुमान' : 'Monument tickets & guides',
            amount: breakdown.activities,
            color: 'bg-[#A16207]',
          },
        ]
      : []),
    {
      label: isHi ? `आकस्मिक बफ़र (${bufferPct}%)` : `Contingency Buffer (${bufferPct}%)`,
      sub: isHi ? 'अप्रत्याशित खर्च हेतु' : 'Safety margin',
      amount: breakdown.buffer,
      color: 'bg-[#9CA3AF]',
    },
  ];

  const plannerHref =
    selectedSlugs.length > 0
      ? `/${locale}/planner?dest=${encodeURIComponent(selectedSlugs[0]!)}`
      : `/${locale}/planner`;

  return (
    <div className="space-y-8">
      {/* Live Currency Converter Bar (Frankfurter ECB API) */}
      <section className="rounded-3xl bg-[#F5F5F3] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
                rateSource === 'live'
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : 'bg-white text-[#5E5D58]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  rateSource === 'live' ? 'bg-[#15803D]' : 'bg-[#9CA3AF]'
                }`}
              />
              {rateSource === 'live'
                ? `${isHi ? 'लाइव दर' : 'Live ECB Rate'}${rateDate ? ` · ${rateDate}` : ''}`
                : rateSource === 'loading'
                  ? isHi
                    ? 'दर लोड हो रही है…'
                    : 'Fetching live FX…'
                  : isHi
                    ? 'संदर्भ दर (ऑफ़लाइन)'
                    : 'Reference Rate (Offline)'}
            </span>

            <button
              type="button"
              onClick={() => void fetchRates()}
              aria-label="Refresh exchange rates"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#5E5D58] transition-colors hover:text-[#111110] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${rateSource === 'loading' ? 'animate-spin' : ''}`} />
            </button>

            <span className="text-xs text-[#5E5D58] font-mono tabular-nums">
              1 USD ≈ {formatInr(Math.round(1 / (rates.USD || FALLBACK_RATES_FROM_INR.USD)), 'en')}
            </span>
          </div>

          {/* Quick standalone converter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 ring-1 ring-black/[0.06]">
              <span className="text-xs font-semibold text-[#8A8984]">
                {fxReversed ? fxTarget : 'INR'}
              </span>
              <input
                type="number"
                min="0"
                value={fxAmount}
                onChange={(e) => setFxAmount(e.target.value)}
                aria-label="Amount to convert"
                className="w-24 bg-transparent text-right font-mono text-xs font-semibold text-[#111110] focus:outline-none tabular-nums"
              />
            </div>

            <button
              type="button"
              onClick={() => setFxReversed((r) => !r)}
              aria-label="Swap currencies"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#111110] ring-1 ring-black/[0.06] transition-colors hover:bg-[#EAEAE6] cursor-pointer"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
            </button>

            <div className="flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 ring-1 ring-black/[0.06]">
              <span className="font-mono text-xs font-bold text-[#111110] tabular-nums">
                {fxReversed
                  ? formatInr(Math.round(fxResult), 'en')
                  : new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency: fxTarget,
                      maximumFractionDigits: fxTarget === 'JPY' ? 0 : 2,
                    }).format(fxResult)}
              </span>
              <select
                value={fxTarget}
                onChange={(e) => setFxTarget(e.target.value as CurrencyCode)}
                aria-label="Target currency"
                className="bg-transparent text-xs font-semibold text-[#5E5D58] focus:outline-none cursor-pointer"
              >
                {(['USD', 'EUR', 'GBP', 'JPY', 'SGD', 'AUD', 'CAD'] as const).map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-column Calculator Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Interactive Controls */}
        <div className="lg:col-span-7 space-y-8">
          {/* Step 1: Display Currency & Origin */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="calc-origin"
                className="text-xs font-semibold uppercase tracking-[0.06em] text-[#8A8984]"
              >
                {isHi ? 'प्रस्थान नगर' : 'Starting City'}
              </label>
              <select
                id="calc-origin"
                value={originLabel}
                onChange={(e) => setOriginLabel(e.target.value)}
                className="h-11 w-full rounded-2xl bg-[#F5F5F3] px-4 text-sm font-medium text-[#111110] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/15 cursor-pointer"
              >
                {ORIGIN_HUBS.map((h) => (
                  <option key={h.labelEn} value={h.labelEn}>
                    {isHi ? h.labelHi : h.labelEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="calc-currency"
                className="text-xs font-semibold uppercase tracking-[0.06em] text-[#8A8984]"
              >
                {isHi ? 'प्रदर्शन मुद्रा' : 'Display Currency'}
              </label>
              <select
                id="calc-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="h-11 w-full rounded-2xl bg-[#F5F5F3] px-4 text-sm font-medium text-[#111110] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/15 cursor-pointer"
              >
                {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((code) => (
                  <option key={code} value={code}>
                    {code} ({CURRENCY_META[code].symbol}) — {CURRENCY_META[code].name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Step 2: Destinations Picker */}
          <div className="space-y-3 border-t border-[#EAEAE6] pt-7">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#8A8984]">
                {isHi ? 'गंतव्य चुनें' : 'Select Destinations'} ({selectedSlugs.length})
              </p>
              <span className="font-mono text-xs text-[#5E5D58] tabular-nums">
                ~{roundTripKm.toLocaleString('en-IN')} km {isHi ? 'राउंड-ट्रिप' : 'round-trip'}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {destinations.map((dest) => {
                const active = selectedSlugs.includes(dest.slug);
                return (
                  <button
                    key={dest.slug}
                    type="button"
                    onClick={() => toggleDestination(dest.slug)}
                    className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#111110] text-white'
                        : 'bg-[#F5F5F3] text-[#111110] hover:bg-[#EAEAE6]'
                    }`}
                  >
                    <span>{dest.name}</span>
                    <span className={`text-[10px] ${active ? 'text-white/65' : 'text-[#8A8984]'}`}>
                      {formatMoney(dest.dailyBenchmarksInr[tier])}/d
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Duration, Travellers, Rooms */}
          <div className="grid grid-cols-1 gap-4 border-t border-[#EAEAE6] pt-7 sm:grid-cols-3">
            {/* Days */}
            <div className="rounded-2xl bg-[#F5F5F3] p-4 space-y-3">
              <p className="text-xs font-semibold text-[#5E5D58]">
                {isHi ? 'कुल दिन' : 'Trip Days'}
              </p>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setDays((d) => Math.max(1, d - 1))}
                  aria-label="Decrease days"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#111110] hover:bg-[#EAEAE6] cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="text-2xl font-bold tabular-nums text-[#111110]">{days}</span>
                <button
                  type="button"
                  onClick={() => setDays((d) => Math.min(21, d + 1))}
                  aria-label="Increase days"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#111110] hover:bg-[#EAEAE6] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Travellers */}
            <div className="rounded-2xl bg-[#F5F5F3] p-4 space-y-3">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E5D58]">
                <Users className="h-3.5 w-3.5" />
                {isHi ? 'यात्री' : 'Travellers'}
              </p>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setTravellers((t) => Math.max(1, t - 1))}
                  aria-label="Decrease travellers"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#111110] hover:bg-[#EAEAE6] cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="text-2xl font-bold tabular-nums text-[#111110]">{travellers}</span>
                <button
                  type="button"
                  onClick={() => setTravellers((t) => Math.min(12, t + 1))}
                  aria-label="Increase travellers"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#111110] hover:bg-[#EAEAE6] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Rooms */}
            <div className="rounded-2xl bg-[#F5F5F3] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#5E5D58]">
                  {isHi ? 'कमरे' : 'Rooms'}
                </p>
                {!autoRooms ? (
                  <button
                    type="button"
                    onClick={() => setAutoRooms(true)}
                    className="text-[10px] font-semibold text-[#C2410C] cursor-pointer"
                  >
                    Auto
                  </button>
                ) : null}
              </div>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setAutoRooms(false);
                    setRooms((r) => Math.max(1, r - 1));
                  }}
                  aria-label="Decrease rooms"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#111110] hover:bg-[#EAEAE6] cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="text-2xl font-bold tabular-nums text-[#111110]">{rooms}</span>
                <button
                  type="button"
                  onClick={() => {
                    setAutoRooms(false);
                    setRooms((r) => Math.min(8, r + 1));
                  }}
                  aria-label="Increase rooms"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#111110] hover:bg-[#EAEAE6] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Step 4: Style Tier & Intercity Transit */}
          <div className="grid grid-cols-1 gap-6 border-t border-[#EAEAE6] pt-7 sm:grid-cols-2">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#8A8984]">
                {isHi ? 'यात्रा शैली' : 'Travel Style'}
              </p>
              <div className="grid grid-cols-3 gap-1 rounded-full bg-[#F5F5F3] p-1">
                {(
                  [
                    { id: 'budget', label: isHi ? 'बजट' : 'Budget' },
                    { id: 'midrange', label: isHi ? 'मध्यम' : 'Mid-range' },
                    { id: 'comfort', label: isHi ? 'आराम' : 'Comfort' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTier(t.id)}
                    className={`h-9 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      tier === t.id
                        ? 'bg-white text-[#111110] shadow-sm'
                        : 'text-[#5E5D58] hover:text-[#111110]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#8A8984]">
                {isHi ? 'अंतर-शहर परिवहन' : 'Intercity Mode'}
              </p>
              <div className="grid grid-cols-3 gap-1 rounded-full bg-[#F5F5F3] p-1">
                {(
                  [
                    { id: 'train', label: isHi ? 'ट्रेन/बस' : 'Train / Bus' },
                    { id: 'road', label: isHi ? 'कैब/रोड' : 'Road / Cab' },
                    { id: 'flight', label: isHi ? 'उड़ान' : 'Flight' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTransit(m.id)}
                    className={`h-9 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      transit === m.id
                        ? 'bg-white text-[#111110] shadow-sm'
                        : 'text-[#5E5D58] hover:text-[#111110]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Step 5: Activities & Buffer Slider */}
          <div className="grid grid-cols-1 gap-6 border-t border-[#EAEAE6] pt-7 sm:grid-cols-2 sm:items-center">
            <label className="flex items-center justify-between gap-3 rounded-2xl bg-[#F5F5F3] px-4 py-3.5 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-[#111110]">
                  {isHi ? 'गतिविधियाँ एवं प्रवेश शुल्क' : 'Include Activities & Entry'}
                </p>
                <p className="text-[11px] text-[#8A8984]">
                  {isHi ? 'स्मारक टिकट व स्थानीय गाइड' : 'Monument tickets & guides'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={includeActivities}
                onChange={(e) => setIncludeActivities(e.target.checked)}
                className="h-4 w-4 accent-[#111110] cursor-pointer"
              />
            </label>

            <div className="space-y-2 rounded-2xl bg-[#F5F5F3] px-4 py-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111110]">
                  {isHi ? 'आकस्मिक बफ़र' : 'Contingency Buffer'}
                </span>
                <span className="font-mono font-bold text-[#C2410C] tabular-nums">
                  {bufferPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={25}
                step={5}
                value={bufferPct}
                onChange={(e) => setBufferPct(Number(e.target.value))}
                aria-label="Contingency buffer percentage"
                className="w-full accent-[#111110] cursor-pointer"
              />
            </div>
          </div>

          {/* 3-Tier Side-by-Side Comparison */}
          <div className="border-t border-[#EAEAE6] pt-7 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#8A8984]">
              {isHi ? 'तीनों स्तरों की तुलना' : 'Compare All Tiers (Same Route & Group)'}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {tierComparison.map(({ tier: t, result }) => {
                const active = t === tier;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTier(t)}
                    className={`rounded-2xl p-4 text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[#111110] text-white shadow-md'
                        : 'bg-[#F5F5F3] text-[#111110] hover:bg-[#EAEAE6]'
                    }`}
                  >
                    <p
                      className={`text-[10px] font-semibold uppercase tracking-wider ${
                        active ? 'text-[#FB923C]' : 'text-[#8A8984]'
                      }`}
                    >
                      {t === 'budget'
                        ? isHi
                          ? 'बजट'
                          : 'Budget'
                        : t === 'midrange'
                          ? isHi
                            ? 'मध्यम'
                            : 'Mid-range'
                          : isHi
                            ? 'आरामदायक'
                            : 'Comfort'}
                    </p>
                    <p className="mt-2 text-xl font-bold tabular-nums">
                      {formatMoney(result.total)}
                    </p>
                    <p className={`mt-0.5 text-[11px] tabular-nums ${active ? 'text-white/65' : 'text-[#5E5D58]'}`}>
                      {formatMoney(result.perPerson)} / {isHi ? 'व्यक्ति' : 'person'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Sticky Summary Card */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
          <div className="rounded-3xl bg-[#111110] p-6 sm:p-8 text-white space-y-6">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/60">
                <Sparkles className="h-3.5 w-3.5 text-[#FB923C]" />
                {isHi ? 'अनुमानित कुल यात्रा खर्च' : 'Estimated Trip Total'}
              </p>
              <p className="mt-2 text-4xl sm:text-5xl font-bold tracking-[-0.03em] tabular-nums">
                {formatMoney(breakdown.total)}
              </p>
              {currency !== 'INR' ? (
                <p className="mt-1 font-mono text-xs text-white/60 tabular-nums">
                  ≈ {formatInr(breakdown.total, locale)}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-4 border-y border-white/10 py-4">
              <div>
                <p className="text-[11px] text-white/55">
                  {isHi ? 'प्रति व्यक्ति' : 'Per Person'}
                </p>
                <p className="mt-0.5 text-xl font-bold tabular-nums">
                  {formatMoney(breakdown.perPerson)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-white/55">{isHi ? 'प्रति दिन' : 'Per Day'}</p>
                <p className="mt-0.5 text-xl font-bold tabular-nums">
                  {formatMoney(breakdown.perDay)}
                </p>
              </div>
            </div>

            {/* Action Pills */}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void handleCopySummary()}
                className="bg-white text-[#111110] hover:bg-white/90"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? (isHi ? 'कॉपी हो गया' : 'Copied') : isHi ? 'सारांश कॉपी' : 'Copy Summary'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => window.print()}
                className="bg-white/10 text-white hover:bg-white/20"
              >
                <Printer className="h-3.5 w-3.5" />
                {isHi ? 'प्रिंट / PDF' : 'Print / PDF'}
              </Button>
              <Link
                href={plannerHref}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#C2410C] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#9A3412]"
              >
                <Route className="h-3.5 w-3.5" />
                {isHi ? 'योजनाकार में खोलें' : 'Plan Route'}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Itemized Breakdown + Visual Share Bar */}
          <div className="rounded-3xl bg-[#F5F5F3] p-6 space-y-5">
            <h2 className="text-base font-bold tracking-[-0.02em] text-[#111110]">
              {isHi ? 'मदवार खर्च विभाजन' : 'Cost Breakdown'}
            </h2>

            {/* Stacked proportion bar */}
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white">
              {ledgerItems.map((item) => {
                const pct =
                  breakdown.total > 0 ? (item.amount / breakdown.total) * 100 : 0;
                if (pct <= 0) return null;
                return (
                  <div
                    key={item.label}
                    style={{ width: `${pct}%` }}
                    className={`${item.color} h-full transition-all duration-300`}
                    title={`${item.label}: ${Math.round(pct)}%`}
                  />
                );
              })}
            </div>

            <div className="divide-y divide-black/[0.06]">
              {ledgerItems.map((item) => {
                const pct =
                  breakdown.total > 0 ? Math.round((item.amount / breakdown.total) * 100) : 0;
                return (
                  <div key={item.label} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${item.color}`} />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#111110]">{item.label}</p>
                        <p className="text-[11px] text-[#8A8984]">{item.sub}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-xs font-bold tabular-nums text-[#111110]">
                        {formatMoney(item.amount)}
                      </p>
                      <p className="font-mono text-[10px] text-[#8A8984] tabular-nums">{pct}%</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="border-t border-black/[0.06] pt-3 text-[11px] leading-relaxed text-[#8A8984]">
              {isHi
                ? 'अनुमान सफ़रनामा के सत्यापित दैनिक मानकों और वास्तविक शहर दूरी पर आधारित हैं। कोई बुकिंग शुल्क नहीं।'
                : 'Estimates use Safarnama destination daily benchmarks and great-circle corridor distances. Planning only — no live fares or bookings.'}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
