'use client';

import {
  haversineKm,
  type AttractionSummaryDto,
  type DestinationSummaryDto,
  type GeoPoint,
  type Locale,
  type MapClientConfigDto,
  type StateSummaryDto,
  type TourismCategoryDto,
} from '@safarnama/shared-types';
import {
  ArrowUpRight,
  Bookmark,
  Calendar,
  Check,
  Compass,
  List,
  LocateFixed,
  Map as MapIcon,
  Route,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { INDIA_MAJOR_HUBS } from '@/components/editorial/NearbyTripFinder';
import { SafeEditorialImage } from '@/components/editorial/SafeEditorialImage';
import { Button } from '@/components/ui/Button';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { EmptyState } from '@/components/ui/StateFeedback';
import { WEB_COPY } from '@/lib/i18n';
import { useTravelTracker } from '@/lib/useTravelTracker';
import { getPlaceWikipediaUrl } from '@/lib/wikipedia';
import { SafarnamaMapCanvas } from './SafarnamaMapCanvas';

interface MapDiscoveryWorkspaceProps {
  locale: Locale;
  mapConfig: MapClientConfigDto;
  initialDestinations: DestinationSummaryDto[];
  initialAttractions: AttractionSummaryDto[];
  states: StateSummaryDto[];
  categories: TourismCategoryDto[];
  initialStateCode?: string;
  initialDestSlug?: string;
  initialHubId?: string;
  initialRadiusKm?: number;
}

type TrackerFilter = 'all' | 'visited' | 'wishlist' | 'unvisited';

export function MapDiscoveryWorkspace({
  locale,
  mapConfig,
  initialDestinations,
  initialAttractions,
  states,
  categories,
  initialStateCode = '',
  initialDestSlug = '',
  initialHubId = '',
  initialRadiusKm = 250,
}: MapDiscoveryWorkspaceProps) {
  const isHi = locale === 'hi';
  const copy = WEB_COPY[locale].mapPage;
  const feedback = WEB_COPY[locale].states;
  const tracker = useTravelTracker();

  const [mobileView, setMobileView] = useState<'map' | 'list'>('map');
  const [stateCode, setStateCode] = useState(initialStateCode);
  const [category, setCategory] = useState('');
  const [trackerFilter, setTrackerFilter] = useState<TrackerFilter>('all');
  const [selectedHubId, setSelectedHubId] = useState(initialHubId);
  const [radiusKm, setRadiusKm] = useState(initialRadiusKm);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    initialDestSlug || initialDestinations[0]?.slug || null,
  );
  const [focusCenter, setFocusCenter] = useState<GeoPoint | null>(null);
  const [focusZoom, setFocusZoom] = useState<number>(mapConfig.defaultZoom);
  const [customAnchor, setCustomAnchor] = useState<{ label: string; coordinates: GeoPoint } | null>(
    null,
  );
  const [geoNotice, setGeoNotice] = useState<string | null>(null);

  const activeAnchor = useMemo(() => {
    if (customAnchor) return customAnchor;
    if (selectedHubId) {
      const h = INDIA_MAJOR_HUBS.find((item) => item.id === selectedHubId);
      if (h) return { label: isHi ? h.labelHi : h.labelEn, coordinates: h.coordinates };
    }
    return null;
  }, [customAnchor, selectedHubId, isHi]);

  // Apply initial URL deep-link focus (?hub=indore&radius=250 or ?stateCode=MP)
  useEffect(() => {
    if (initialHubId) {
      const h = INDIA_MAJOR_HUBS.find((item) => item.id === initialHubId);
      if (h) {
        setFocusCenter(h.coordinates);
        setFocusZoom(5.9);
        return;
      }
    }
    if (initialStateCode) {
      const st = states.find((s) => s.code === initialStateCode);
      if (st) {
        setFocusCenter(st.centroid);
        setFocusZoom(5.8);
      }
    }
  }, [initialHubId, initialStateCode, states]);

  const handleSelectDestination = useCallback((slug: string) => {
    setSelectedSlug(slug);
  }, []);

  const hubOptions = useMemo(
    () => [
      { value: '', label: isHi ? 'संपूर्ण भारत' : 'All of India' },
      ...INDIA_MAJOR_HUBS.map((h) => ({
        value: h.id,
        label: isHi ? h.labelHi : h.labelEn,
      })),
    ],
    [isHi],
  );

  const stateOptions = useMemo(
    () => [
      { value: '', label: WEB_COPY[locale].statesPage.allTypes },
      ...states.map((st) => ({
        value: st.code,
        label: isHi ? st.nameHi : st.nameEn,
      })),
    ],
    [isHi, locale, states],
  );

  const categoryOptions = useMemo(
    () => [
      { value: '', label: WEB_COPY[locale].homeSections.allCategories },
      ...categories.map((cat) => ({
        value: cat.slug,
        label: isHi ? cat.labelHi : cat.labelEn,
      })),
    ],
    [categories, isHi, locale],
  );

  // Compute progress metrics across ALL 102 destinations & 36 states
  const stats = useMemo(() => {
    const visitedDests = initialDestinations.filter((d) => tracker.visitedSet.has(d.slug));
    const visitedStates = new Set(visitedDests.map((d) => d.stateCode));
    const wishCount = initialDestinations.filter((d) => tracker.wishlistSet.has(d.slug)).length;
    const pct =
      initialDestinations.length > 0
        ? Math.round((visitedDests.length / initialDestinations.length) * 100)
        : 0;
    return {
      visitedCount: visitedDests.length,
      totalCount: initialDestinations.length,
      statesVisited: visitedStates.size,
      wishCount,
      pct,
    };
  }, [initialDestinations, tracker.visitedSet, tracker.wishlistSet]);

  // Instant client-side filtering — zero network lag!
  const filteredDestinations = useMemo(() => {
    return initialDestinations
      .map((d) => {
        const km = activeAnchor
          ? Math.round(haversineKm(activeAnchor.coordinates, d.coordinates) * 1.18)
          : undefined;
        return { ...d, distanceKm: km };
      })
      .filter((d) => {
        if (stateCode && d.stateCode !== stateCode) return false;
        if (category && d.primaryCategorySlug !== category && !d.categorySlugs?.includes(category)) {
          return false;
        }
        if (activeAnchor && d.distanceKm !== undefined && d.distanceKm > radiusKm) return false;
        if (trackerFilter === 'visited' && !tracker.visitedSet.has(d.slug)) return false;
        if (trackerFilter === 'wishlist' && !tracker.wishlistSet.has(d.slug)) return false;
        if (
          trackerFilter === 'unvisited' &&
          (tracker.visitedSet.has(d.slug) || tracker.wishlistSet.has(d.slug))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.distanceKm !== undefined && b.distanceKm !== undefined) {
          return a.distanceKm - b.distanceKm;
        }
        return a.name.localeCompare(b.name);
      });
  }, [
    initialDestinations,
    stateCode,
    category,
    activeAnchor,
    radiusKm,
    trackerFilter,
    tracker.visitedSet,
    tracker.wishlistSet,
  ]);

  const selectedDestination =
    filteredDestinations.find((d) => d.slug === selectedSlug) ??
    filteredDestinations[0] ??
    null;

  function handleRequestLocation() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoNotice(copy.locateDenied);
      return;
    }
    setGeoNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setSelectedHubId('');
        setCustomAnchor({ label: isHi ? 'आपका स्थान' : 'My Location', coordinates: coords });
        setFocusCenter(coords);
        setFocusZoom(5.9);
      },
      () => {
        setGeoNotice(copy.locateDenied);
      },
      { enableHighAccuracy: false, timeout: 7000 },
    );
  }

  const nearbySelectedAttractions = useMemo(() => {
    if (!selectedDestination) return [];
    return initialAttractions
      .filter((a) => a.destinationSlug === selectedDestination.slug)
      .slice(0, 4);
  }, [initialAttractions, selectedDestination]);

  function clearFilters() {
    setStateCode('');
    setCategory('');
    setTrackerFilter('all');
    setSelectedHubId('');
    setCustomAnchor(null);
    setFocusCenter(mapConfig.defaultCenter);
    setFocusZoom(mapConfig.defaultZoom);
  }

  const hasFilters = Boolean(stateCode || category || trackerFilter !== 'all' || activeAnchor);

  return (
    <div className="space-y-6">
      {/* Personal India Travel Progress Dashboard */}
      <div className="rounded-3xl bg-[#111110] p-5 sm:p-6 text-white">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-6 sm:gap-10">
            <div>
              <p className="text-[11px] font-medium text-white/55">
                {isHi ? 'देखे गए स्थान' : 'Places Visited'}
              </p>
              <p className="mt-0.5 text-2xl font-bold tabular-nums">
                {stats.visitedCount}{' '}
                <span className="text-sm font-medium text-white/45">/ {stats.totalCount}</span>
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-white/55">
                {isHi ? 'राज्य / UT घूमे' : 'States Explored'}
              </p>
              <p className="mt-0.5 text-2xl font-bold tabular-nums text-[#4ADE80]">
                {stats.statesVisited}{' '}
                <span className="text-sm font-medium text-white/45">/ 36</span>
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-white/55">
                {isHi ? 'आगामी सूची' : 'Want to Visit'}
              </p>
              <p className="mt-0.5 text-2xl font-bold tabular-nums text-[#FB923C]">
                {stats.wishCount}
              </p>
            </div>
          </div>

          {/* Progress Bar + Tracker Pills */}
          <div className="flex flex-col gap-3 lg:items-end">
            <div className="flex items-center gap-3 w-full lg:w-64">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#4ADE80] transition-all duration-300"
                  style={{ width: `${stats.pct}%` }}
                />
              </div>
              <span className="font-mono text-xs font-bold tabular-nums text-white/85">
                {stats.pct}%
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: isHi ? 'सभी' : 'All' },
                  { id: 'visited', label: isHi ? 'देखे गए' : 'Visited' },
                  { id: 'wishlist', label: isHi ? 'जाना है' : 'Want to Visit' },
                  { id: 'unvisited', label: isHi ? 'बाकी' : 'Unvisited' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTrackerFilter(tab.id)}
                  className={`h-8 rounded-full px-3.5 text-xs font-semibold transition-all cursor-pointer ${
                    trackerFilter === tab.id
                      ? 'bg-white text-[#111110]'
                      : 'bg-white/10 text-white/80 hover:bg-white/20'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Nearby City & Filters Bar */}
      <div className="rounded-3xl bg-[#F5F5F3] p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
          {/* City Hub Picker */}
          <div className="lg:col-span-3">
            <label
              htmlFor="map-hub-filter"
              className="block text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8A8984]"
            >
              {isHi ? 'इस शहर के आसपास खोजें' : 'Near a City'}
            </label>
            <div className="mt-1">
              <CustomSelect
                id="map-hub-filter"
                variant="compact"
                searchable
                searchPlaceholder={isHi ? 'शहर खोजें…' : 'Search city…'}
                ariaLabel={isHi ? 'इस शहर के आसपास खोजें' : 'Near a City'}
                value={selectedHubId}
                onChange={(val) => {
                  setCustomAnchor(null);
                  setSelectedHubId(val);
                  if (val) {
                    const found = INDIA_MAJOR_HUBS.find((h) => h.id === val);
                    if (found) {
                      setFocusCenter(found.coordinates);
                      setFocusZoom(5.9);
                    }
                  } else {
                    setFocusCenter(mapConfig.defaultCenter);
                    setFocusZoom(mapConfig.defaultZoom);
                  }
                }}
                options={hubOptions}
              />
            </div>
          </div>

          {/* Radius Slider + Manual Input (up to 4000 km) */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between gap-1">
              <label
                htmlFor="map-radius-input"
                className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8A8984]"
              >
                {isHi ? 'दूरी' : 'Radius'}
              </label>
              <div className="flex items-center gap-0.5">
                <input
                  id="map-radius-input"
                  type="number"
                  min={10}
                  max={4000}
                  step={50}
                  value={radiusKm}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (Number.isFinite(n) && n >= 10) {
                      setRadiusKm(Math.min(4000, Math.round(n)));
                    }
                  }}
                  aria-label="Radius in km"
                  className="h-5 w-14 rounded bg-white px-1 text-right font-mono text-[11px] font-bold tabular-nums text-[#111110] ring-1 ring-black/[0.08] focus:outline-none focus:ring-[#C2410C]"
                />
                <span className="text-[10px] font-semibold text-[#8A8984]">km</span>
              </div>
            </div>
            <input
              id="map-radius-slider"
              type="range"
              min={50}
              max={2000}
              step={50}
              value={Math.min(2000, radiusKm)}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="mt-2.5 w-full accent-[#C2410C] cursor-pointer"
            />
          </div>

          {/* State Filter */}
          <div className="lg:col-span-3">
            <label
              htmlFor="map-state-filter"
              className="block text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8A8984]"
            >
              {copy.stateFilter}
            </label>
            <div className="mt-1">
              <CustomSelect
                id="map-state-filter"
                variant="compact"
                searchable
                searchPlaceholder={isHi ? 'राज्य खोजें…' : 'Search state…'}
                ariaLabel={copy.stateFilter}
                value={stateCode}
                onChange={(val) => {
                  setStateCode(val);
                  if (val) {
                    const st = states.find((s) => s.code === val);
                    if (st) {
                      setFocusCenter(st.centroid);
                      setFocusZoom(5.9);
                    }
                  } else {
                    setFocusCenter(mapConfig.defaultCenter);
                    setFocusZoom(mapConfig.defaultZoom);
                  }
                }}
                options={stateOptions}
              />
            </div>
          </div>

          {/* Category Filter */}
          <div className="lg:col-span-2">
            <label
              htmlFor="map-cat-filter"
              className="block text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8A8984]"
            >
              {copy.categoryFilter}
            </label>
            <div className="mt-1">
              <CustomSelect
                id="map-cat-filter"
                variant="compact"
                align="right"
                ariaLabel={copy.categoryFilter}
                value={category}
                onChange={(val) => setCategory(val)}
                options={categoryOptions}
              />
            </div>
          </div>

          {/* GPS Locate + Clear */}
          <div className="lg:col-span-2 flex items-center justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={handleRequestLocation} className="bg-white hover:bg-[#EAEAE6]">
              <LocateFixed className="h-3.5 w-3.5 text-[#1D4ED8]" />
              {isHi ? 'मेरा स्थान' : 'Near Me'}
            </Button>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                aria-label="Reset map filters"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#5E5D58] hover:text-[#111110] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5E5D58]">
          <span>
            {filteredDestinations.length} {isHi ? 'स्थान प्रदर्शित' : 'places shown'}
            {activeAnchor
              ? isHi
                ? ` · ${activeAnchor.label} से ${radiusKm} किमी के भीतर`
                : ` · within ${radiusKm} km of ${activeAnchor.label}`
              : ''}
          </span>
          <span className="text-[#8A8984]">
            {isHi
              ? 'आपका ट्रैक डेटा केवल आपके ब्राउज़र में सुरक्षित रहता है।'
              : 'Saved privately in your browser — no account needed.'}
          </span>
        </div>

        {geoNotice ? <p className="text-xs font-medium text-[#C2410C]">{geoNotice}</p> : null}
      </div>

      {/* Mobile List / Map Toggle */}
      <div className="flex lg:hidden gap-2">
        <Button
          type="button"
          size="sm"
          variant={mobileView === 'map' ? 'primary' : 'secondary'}
          onClick={() => setMobileView('map')}
        >
          <MapIcon className="h-3.5 w-3.5" />
          {copy.mapToggle}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mobileView === 'list' ? 'primary' : 'secondary'}
          onClick={() => setMobileView('list')}
        >
          <List className="h-3.5 w-3.5" />
          {copy.listToggle} ({filteredDestinations.length})
        </Button>
      </div>

      {/* Synchronized Split Map + Detail Panel (equal heights on desktop) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch lg:h-[740px]">
        <div
          className={`lg:col-span-7 lg:flex lg:flex-col lg:min-h-0 ${
            mobileView === 'map' ? 'block' : 'hidden lg:flex'
          }`}
        >
          <SafarnamaMapCanvas
            config={mapConfig}
            destinations={filteredDestinations}
            attractions={initialAttractions}
            selectedDestinationSlug={selectedDestination?.slug ?? null}
            visitedSlugs={tracker.visitedSet}
            wishlistSlugs={tracker.wishlistSet}
            radiusCircleKm={activeAnchor ? radiusKm : null}
            focusCenter={focusCenter}
            focusZoom={focusZoom}
            anchorPoint={activeAnchor}
            onSelectDestination={handleSelectDestination}
            heightClassName="h-[540px]"
            fillHeight
          />
        </div>

        <div
          className={`lg:col-span-5 flex flex-col gap-4 lg:min-h-0 ${
            mobileView === 'list' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Selected Destination Preview Card */}
          {selectedDestination ? (
            <article className="shrink-0 overflow-hidden rounded-3xl bg-white ring-1 ring-black/[0.06] shadow-[0_8px_30px_rgba(17,17,16,0.04)]">
              <div className="relative aspect-[16/9] overflow-hidden bg-[#F5F5F3]">
                <SafeEditorialImage
                  src={selectedDestination.heroImageUrl}
                  alt={selectedDestination.heroAltText || selectedDestination.name}
                />
                {selectedDestination.distanceKm !== undefined ? (
                  <span className="absolute left-3 top-3 rounded-full bg-[#111110]/80 px-3 py-1 font-mono text-[11px] font-semibold text-white backdrop-blur-md">
                    ~{selectedDestination.distanceKm} km
                  </span>
                ) : null}
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#C2410C]">
                    {isHi ? selectedDestination.stateNameHi : selectedDestination.stateNameEn} ·{' '}
                    {selectedDestination.primaryCategorySlug}
                  </p>
                  <h2 className="mt-1 text-2xl font-bold tracking-[-0.025em] text-[#111110]">
                    {selectedDestination.name}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#5E5D58]">
                    {selectedDestination.tagline}
                  </p>
                  {selectedDestination.bestSeasonLabel ? (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#111110]">
                      <Calendar className="h-3 w-3 text-[#C2410C]" />
                      {isHi ? 'सर्वोत्तम समय:' : 'Best time:'}{' '}
                      {selectedDestination.bestSeasonLabel}
                    </p>
                  ) : null}
                </div>

                {/* One-click Visited / Want to Visit Tracker Buttons */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => tracker.toggleVisited(selectedDestination.slug)}
                    className={`flex h-10 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      tracker.isVisited(selectedDestination.slug)
                        ? 'bg-[#15803D] text-white'
                        : 'bg-[#F5F5F3] text-[#111110] hover:bg-[#EAEAE6]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {tracker.isVisited(selectedDestination.slug)
                      ? isHi
                        ? 'देखा गया'
                        : 'Visited'
                      : isHi
                        ? 'देखा है'
                        : 'Mark Visited'}
                  </button>

                  <button
                    type="button"
                    onClick={() => tracker.toggleWishlist(selectedDestination.slug)}
                    className={`flex h-10 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      tracker.isWishlisted(selectedDestination.slug)
                        ? 'bg-[#C2410C] text-white'
                        : 'bg-[#F5F5F3] text-[#111110] hover:bg-[#EAEAE6]'
                    }`}
                  >
                    <Bookmark
                      className="h-3.5 w-3.5"
                      fill={tracker.isWishlisted(selectedDestination.slug) ? 'currentColor' : 'none'}
                    />
                    {tracker.isWishlisted(selectedDestination.slug)
                      ? isHi
                        ? 'सूची में सहेजा'
                        : 'Saved'
                      : isHi
                        ? 'जाना है'
                        : 'Want to Visit'}
                  </button>
                </div>

                {nearbySelectedAttractions.length > 0 ? (
                  <div className="border-t border-[#EAEAE6] pt-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8A8984]">
                      {copy.nearbyAttractions}
                    </p>
                    <ul className="mt-1.5 space-y-1 text-xs text-[#111110]">
                      {nearbySelectedAttractions.map((attr) => (
                        <li key={attr.slug} className="flex items-center gap-1.5">
                          <Compass className="h-3 w-3 shrink-0 text-[#1D4ED8]" />
                          <span>{attr.name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href={`/${locale}/articles/${selectedDestination.slug}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#111110] px-4 text-xs font-semibold text-white hover:bg-[#2a2a28]"
                  >
                    {isHi ? 'लेख पढ़ें' : 'Read Article'}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href={`/${locale}/planner?dest=${selectedDestination.slug}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F5F5F3] px-4 text-xs font-semibold text-[#111110] hover:bg-[#EAEAE6]"
                  >
                    <Route className="h-3.5 w-3.5" />
                    {copy.planHere}
                  </Link>
                  {(() => {
                    const wikiUrl = getPlaceWikipediaUrl(selectedDestination.slug);
                    return wikiUrl ? (
                      <a
                        href={wikiUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1 rounded-full bg-[#F5F5F3] px-4 text-xs font-semibold text-[#111110] hover:bg-[#EAEAE6]"
                      >
                        Wikipedia
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    ) : null;
                  })()}
                </div>
              </div>
            </article>
          ) : (
            <EmptyState title={feedback.emptyTitle} body={feedback.emptyBody} />
          )}

          {/* Synchronized Scrollable Place List (fills remaining column height) */}
          {filteredDestinations.length > 0 ? (
            <div className="min-h-[180px] max-h-[300px] lg:max-h-none lg:flex-1 space-y-1.5 overflow-y-auto rounded-3xl bg-[#F5F5F3] p-3">
              {filteredDestinations.map((dest) => {
                const isSelected = dest.slug === selectedDestination?.slug;
                const isVisited = tracker.isVisited(dest.slug);
                const isSaved = tracker.isWishlisted(dest.slug);

                return (
                  <button
                    key={dest.slug}
                    type="button"
                    onClick={() => setSelectedSlug(dest.slug)}
                    className={`flex w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left text-xs transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#111110] text-white'
                        : 'bg-white text-[#111110] hover:bg-[#EAEAE6]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          isVisited
                            ? 'bg-[#22C55E]'
                            : isSaved
                              ? 'bg-[#FB923C]'
                              : isSelected
                                ? 'bg-white/60'
                                : 'bg-[#111110]/30'
                        }`}
                      />
                      <span className="font-semibold truncate">{dest.name}</span>
                    </div>
                    <span
                      className={`font-mono text-[10px] shrink-0 ${
                        isSelected ? 'text-white/70' : 'text-[#8A8984]'
                      }`}
                    >
                      {dest.distanceKm !== undefined ? `~${dest.distanceKm} km` : dest.stateCode}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
