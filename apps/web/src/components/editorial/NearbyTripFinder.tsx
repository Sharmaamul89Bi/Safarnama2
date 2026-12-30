'use client';

import { haversineKm, type DestinationSummaryDto, type GeoPoint, type Locale } from '@safarnama/shared-types';
import { ArrowUpRight, Bookmark, Calendar, Check, MapPin, Navigation, Route } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { SafeEditorialImage } from './SafeEditorialImage';
import { useTravelTracker } from '@/lib/useTravelTracker';

export const INDIA_MAJOR_HUBS: Array<{
  id: string;
  labelEn: string;
  labelHi: string;
  coordinates: GeoPoint;
}> = [
  { id: 'indore', labelEn: 'Indore', labelHi: 'इंदौर', coordinates: { lat: 22.7196, lng: 75.8577 } },
  { id: 'delhi', labelEn: 'New Delhi', labelHi: 'नई दिल्ली', coordinates: { lat: 28.6139, lng: 77.209 } },
  { id: 'mumbai', labelEn: 'Mumbai', labelHi: 'मुंबई', coordinates: { lat: 19.076, lng: 72.8777 } },
  { id: 'bengaluru', labelEn: 'Bengaluru', labelHi: 'बेंगलुरु', coordinates: { lat: 12.9716, lng: 77.5946 } },
  { id: 'bhopal', labelEn: 'Bhopal', labelHi: 'भोपाल', coordinates: { lat: 23.2599, lng: 77.4126 } },
  { id: 'pune', labelEn: 'Pune', labelHi: 'पुणे', coordinates: { lat: 18.5204, lng: 73.8567 } },
  { id: 'jaipur', labelEn: 'Jaipur', labelHi: 'जयपुर', coordinates: { lat: 26.9124, lng: 75.7873 } },
  { id: 'hyderabad', labelEn: 'Hyderabad', labelHi: 'हैदराबाद', coordinates: { lat: 17.385, lng: 78.4867 } },
  { id: 'chennai', labelEn: 'Chennai', labelHi: 'चेन्नई', coordinates: { lat: 13.0827, lng: 80.2707 } },
  { id: 'kolkata', labelEn: 'Kolkata', labelHi: 'कोलकाता', coordinates: { lat: 22.5726, lng: 88.3639 } },
  { id: 'ahmedabad', labelEn: 'Ahmedabad', labelHi: 'अहमदाबाद', coordinates: { lat: 23.0225, lng: 72.5714 } },
  { id: 'kochi', labelEn: 'Kochi', labelHi: 'कोच्चि', coordinates: { lat: 9.9312, lng: 76.2673 } },
  { id: 'nagpur', labelEn: 'Nagpur', labelHi: 'नागपुर', coordinates: { lat: 21.1458, lng: 79.0882 } },
  { id: 'lucknow', labelEn: 'Lucknow', labelHi: 'लखनऊ', coordinates: { lat: 26.8467, lng: 80.9462 } },
  { id: 'chandigarh', labelEn: 'Chandigarh', labelHi: 'चंडीगढ़', coordinates: { lat: 30.7333, lng: 76.7794 } },
  { id: 'guwahati', labelEn: 'Guwahati', labelHi: 'गुवाहाटी', coordinates: { lat: 26.1445, lng: 91.7362 } },
];

interface NearbyTripFinderProps {
  locale: Locale;
  destinations: DestinationSummaryDto[];
}

export function NearbyTripFinder({ locale, destinations }: NearbyTripFinderProps) {
  const isHi = locale === 'hi';
  const tracker = useTravelTracker();

  const [hubId, setHubId] = useState<string>('indore');
  const [radiusKm, setRadiusKm] = useState<number>(250);
  const [customRadiusInput, setCustomRadiusInput] = useState<string>('250');
  const [days, setDays] = useState<number>(6);

  const PRESET_RADII = [150, 200, 250, 350, 500, 750, 1000, 1500, 2000];

  const applyRadius = useCallback((raw: number) => {
    const clamped = Math.max(10, Math.min(4000, Math.round(raw)));
    setRadiusKm(clamped);
    setCustomRadiusInput(String(clamped));
  }, []);

  const hubOptions = useMemo(
    () =>
      INDIA_MAJOR_HUBS.map((h) => ({
        value: h.id,
        label: isHi ? h.labelHi : h.labelEn,
      })),
    [isHi],
  );

  const radiusOptions = useMemo(
    () => PRESET_RADII.map((r) => ({ value: r, label: `${r} km` })),
    [],
  );

  const dayOptions = useMemo(
    () =>
      [2, 3, 4, 5, 6, 7, 10, 14].map((d) => ({
        value: d,
        label: `${d} ${isHi ? 'दिन' : 'days'}`,
      })),
    [isHi],
  );

  const hub = useMemo(
    () => INDIA_MAJOR_HUBS.find((h) => h.id === hubId) ?? INDIA_MAJOR_HUBS[0]!,
    [hubId],
  );

  const matches = useMemo(() => {
    return destinations
      .map((d) => ({
        dest: d,
        km: Math.round(haversineKm(hub.coordinates, d.coordinates) * 1.18), // realistic road factor
      }))
      .filter((x) => x.km <= radiusKm)
      .sort((a, b) => a.km - b.km);
  }, [destinations, hub, radiusKm]);

  const mapHref = `/${locale}/map?hub=${hub.id}&radius=${radiusKm}`;
  const plannerHref =
    matches.length > 0
      ? `/${locale}/planner?dest=${encodeURIComponent(matches[0]!.dest.slug)}`
      : `/${locale}/planner`;

  return (
    <section
      aria-labelledby="nearby-trip-heading"
      className="rounded-[28px] bg-[#F5F5F3] p-6 sm:p-10 lg:p-12"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#C2410C]">
            <Navigation className="h-3.5 w-3.5" />
            {isHi ? 'नज़दीकी यात्रा खोजक' : 'Smart Trip Finder'}
          </p>
          <h2
            id="nearby-trip-heading"
            className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111110]"
          >
            {isHi
              ? 'अपने शहर के आसपास अगली यात्रा खोजें'
              : 'Where can you go from your city?'}
          </h2>
          <p className="mt-2 text-sm text-[#5E5D58]">
            {isHi
              ? 'शहर, दूरी (किमी) और दिन चुनें — तुरंत देखें कौन से स्थान पहुँच में हैं।'
              : 'Pick a starting city, distance radius, and trip length to instantly see every reachable destination with drive distance and best season.'}
          </p>
        </div>

        {/* Clean single-row sentence builder controls with custom dropdowns + manual distance */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-2 shadow-[0_2px_12px_rgba(17,17,16,0.05)] ring-1 ring-black/[0.04]">
          <CustomSelect
            variant="inline"
            searchable
            searchPlaceholder={isHi ? 'शहर खोजें…' : 'Search city…'}
            ariaLabel="Starting city"
            prefix={isHi ? 'से' : 'Near'}
            icon={<MapPin className="h-3.5 w-3.5 text-[#C2410C]" />}
            value={hubId}
            onChange={(val) => setHubId(val)}
            options={hubOptions}
            menuClassName="min-w-[210px]"
          />

          <CustomSelect
            variant="inline"
            ariaLabel="Distance radius"
            prefix={isHi ? 'दूरी' : 'Within'}
            value={radiusKm}
            displayLabel={`${radiusKm} km`}
            onChange={(val) => applyRadius(val)}
            options={radiusOptions}
            menuClassName="min-w-[220px]"
            menuFooter={(close) => (
              <div className="space-y-1.5">
                <label className="block text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8A8984]">
                  {isHi ? 'कस्टम दूरी (किमी)' : 'Custom Distance (km)'}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={10}
                    max={4000}
                    step={50}
                    value={customRadiusInput}
                    onChange={(e) => setCustomRadiusInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const parsed = Number(customRadiusInput);
                        if (Number.isFinite(parsed) && parsed >= 10) {
                          applyRadius(parsed);
                          close();
                        }
                      }
                    }}
                    placeholder="e.g. 1200"
                    className="h-8 w-full rounded-lg bg-[#F5F5F3] px-2.5 font-mono text-xs font-semibold text-[#111110] placeholder:text-[#8A8984] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/15"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const parsed = Number(customRadiusInput);
                      if (Number.isFinite(parsed) && parsed >= 10) {
                        applyRadius(parsed);
                        close();
                      }
                    }}
                    className="h-8 shrink-0 rounded-lg bg-[#111110] px-2.5 text-[11px] font-semibold text-white hover:bg-[#2a2a28] cursor-pointer"
                  >
                    {isHi ? 'सेट' : 'Apply'}
                  </button>
                </div>
              </div>
            )}
          />

          <CustomSelect
            variant="inline"
            align="right"
            ariaLabel="Trip days"
            prefix={isHi ? 'अवधि' : 'For'}
            value={days}
            onChange={(val) => setDays(val)}
            options={dayOptions}
            menuClassName="min-w-[140px]"
          />
        </div>
      </div>

      {/* Results Header */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-4">
        <p className="text-xs font-semibold text-[#111110]">
          {matches.length > 0
            ? isHi
              ? `${hub.labelHi} से ${radiusKm} किमी के भीतर ${matches.length} स्थान (${days} दिन की यात्रा हेतु उपयुक्त)`
              : `${matches.length} destinations within ${radiusKm} km of ${hub.labelEn} · Fits a ${days}-day trip`
            : isHi
              ? 'इस दूरी में कोई स्थान नहीं मिला — कृपया दूरी बढ़ाएँ।'
              : 'No matches within this radius — try widening the distance above.'}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={mapHref}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#111110] transition-colors hover:bg-[#EAEAE6]"
          >
            <MapPin className="h-3.5 w-3.5 text-[#1D4ED8]" />
            {isHi ? 'मानचित्र पर देखें' : 'Show on Map'}
          </Link>
          <Link
            href={plannerHref}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#111110] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#2a2a28]"
          >
            <Route className="h-3.5 w-3.5" />
            {isHi ? `${days}-दिवसीय योजना बनाएं` : `Plan ${days}-Day Trip`}
          </Link>
        </div>
      </div>

      {/* Compact Reachable Place Cards */}
      {matches.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {matches.slice(0, 8).map(({ dest, km }) => {
            const visited = tracker.isVisited(dest.slug);
            const saved = tracker.isWishlisted(dest.slug);

            return (
              <article
                key={dest.slug}
                className="group flex flex-col overflow-hidden rounded-2xl bg-white transition-shadow hover:shadow-[0_10px_28px_rgba(17,17,16,0.06)]"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#EAEAE6]">
                  <Link href={`/${locale}/articles/${dest.slug}`} className="block h-full w-full">
                    <SafeEditorialImage
                      src={dest.heroImageUrl}
                      alt={dest.name}
                      className="motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.04]"
                    />
                  </Link>
                  <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full bg-[#111110]/80 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-md">
                    ~{km} km
                  </span>

                  {/* One-click quick mark buttons */}
                  <div className="absolute right-2.5 top-2.5 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => tracker.toggleVisited(dest.slug)}
                      title={visited ? 'Visited' : 'Mark Visited'}
                      aria-label={`Mark ${dest.name} visited`}
                      className={`flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md transition-colors cursor-pointer ${
                        visited
                          ? 'bg-[#15803D] text-white'
                          : 'bg-white/90 text-[#111110] hover:bg-white'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => tracker.toggleWishlist(dest.slug)}
                      title={saved ? 'Saved to Wishlist' : 'Want to Visit'}
                      aria-label={`Save ${dest.name} to wishlist`}
                      className={`flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md transition-colors cursor-pointer ${
                        saved
                          ? 'bg-[#C2410C] text-white'
                          : 'bg-white/90 text-[#111110] hover:bg-white'
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" fill={saved ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-3.5">
                  <Link
                    href={`/${locale}/articles/${dest.slug}`}
                    className="flex items-start justify-between gap-2 text-sm font-bold text-[#111110] group-hover:text-[#C2410C]"
                  >
                    <span className="truncate">{dest.name}</span>
                    <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  </Link>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-[#5E5D58]">
                    <Calendar className="h-3 w-3 text-[#C2410C] shrink-0" />
                    <span className="truncate">
                      {dest.bestSeasonLabel || `${dest.suggestedDaysMin}–${dest.suggestedDaysMax}d`}
                    </span>
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
