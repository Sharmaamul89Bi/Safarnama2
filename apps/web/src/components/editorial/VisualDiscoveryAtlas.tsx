'use client';

import type {
  DestinationSummaryDto,
  Locale,
  TourismCategoryDto,
} from '@safarnama/shared-types';
import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { createBrowserApiClient } from '@/lib/api';
import { WEB_COPY } from '@/lib/i18n';
import { DestinationCard } from './DestinationCard';

interface RegionOption {
  slug: string;
  nameEn: string;
  nameHi: string;
}

interface VisualDiscoveryAtlasProps {
  locale: Locale;
  initialDestinations: DestinationSummaryDto[];
  categories: TourismCategoryDto[];
  regions: RegionOption[];
}

export function VisualDiscoveryAtlas({
  locale,
  initialDestinations,
  categories,
  regions,
}: VisualDiscoveryAtlasProps) {
  const copy = WEB_COPY[locale].homeSections;
  const feedback = WEB_COPY[locale].states;

  const [selectedRegion, setSelectedRegion] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedSeason, setSelectedSeason] = useState<'winter' | 'summer' | 'monsoon' | ''>('');
  const [items, setItems] = useState<DestinationSummaryDto[]>(initialDestinations);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const didMount = useRef(false);

  async function loadFiltered(
    region: string,
    category: string,
    season: 'winter' | 'summer' | 'monsoon' | '',
  ) {
    setLoading(true);
    setErrorMsg(null);
    try {
      const api = createBrowserApiClient();
      const res = await api.getDestinations({
        locale,
        ...(region ? { region } : {}),
        ...(category ? { category } : {}),
        ...(season ? { season } : {}),
        limit: 12,
      });
      if (res.success) {
        setItems(res.data.items);
      } else {
        setErrorMsg(res.error.message);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : feedback.errorTitle);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    void loadFiltered(selectedRegion, selectedCategory, selectedSeason);
  }, [selectedRegion, selectedCategory, selectedSeason, locale]);

  const highlightedCategories = categories.filter((c) =>
    ['heritage', 'spiritual', 'eco', 'mountain', 'cultural', 'culinary', 'craft', 'adventure'].includes(
      c.slug,
    ),
  );

  return (
    <section aria-labelledby="visual-atlas-heading" className="py-16 lg:py-20">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <h2
            id="visual-atlas-heading"
            className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111110]"
          >
            {copy.atlasTitle}
          </h2>
          <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[#5E5D58]">
            {copy.atlasSubtitle}
          </p>
        </div>

        {/* Sleek single-line pill controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              aria-label={locale === 'hi' ? 'भौगोलिक क्षेत्र' : 'Geographical Region'}
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="h-9 appearance-none rounded-full bg-[#F5F5F3] pl-4 pr-9 text-xs font-medium text-[#111110] transition-colors hover:bg-[#EAEAE6] focus:outline-none focus:ring-2 focus:ring-[#111110]/15 cursor-pointer"
            >
              <option value="">{copy.allRegions}</option>
              {regions.map((r) => (
                <option key={r.slug} value={r.slug}>
                  {locale === 'hi' ? r.nameHi : r.nameEn}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5E5D58]" />
          </div>

          <div className="relative">
            <select
              aria-label={locale === 'hi' ? 'पर्यटन विषय' : 'Tourism Theme'}
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-9 appearance-none rounded-full bg-[#F5F5F3] pl-4 pr-9 text-xs font-medium text-[#111110] transition-colors hover:bg-[#EAEAE6] focus:outline-none focus:ring-2 focus:ring-[#111110]/15 cursor-pointer"
            >
              <option value="">{copy.allCategories}</option>
              {highlightedCategories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {locale === 'hi' ? c.labelHi : c.labelEn}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5E5D58]" />
          </div>
        </div>
      </div>

      {/* Season toggle pills */}
      <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-[#EAEAE6] pb-6">
        {(
          [
            { id: '', label: copy.seasonAll },
            { id: 'winter', label: copy.seasonWinter },
            { id: 'summer', label: copy.seasonSummer },
            { id: 'monsoon', label: copy.seasonMonsoon },
          ] as const
        ).map((s) => (
          <button
            key={s.id || 'all-season'}
            type="button"
            onClick={() => setSelectedSeason(s.id)}
            className={`h-9 rounded-full px-4 text-xs font-medium transition-all duration-150 cursor-pointer ${
              selectedSeason === s.id
                ? 'bg-[#111110] text-white'
                : 'bg-[#F5F5F3] text-[#5E5D58] hover:bg-[#EAEAE6] hover:text-[#111110]'
            }`}
          >
            {s.label}
          </button>
        ))}

        {/* Quick theme chips */}
        {highlightedCategories.slice(0, 4).map((cat) => (
          <button
            key={cat.slug}
            type="button"
            onClick={() =>
              setSelectedCategory((prev) => (prev === cat.slug ? '' : cat.slug))
            }
            className={`hidden sm:inline-flex h-9 items-center rounded-full px-4 text-xs font-medium transition-all duration-150 cursor-pointer ${
              selectedCategory === cat.slug
                ? 'bg-[#C2410C] text-white'
                : 'border border-[#EAEAE6] bg-white text-[#5E5D58] hover:border-[#111110]/20 hover:text-[#111110]'
            }`}
          >
            {locale === 'hi' ? cat.labelHi : cat.labelEn}
          </button>
        ))}
      </div>

      {loading ? (
        <div
          className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
        >
          {[1, 2, 3].map((n) => (
            <div key={n} className="space-y-3">
              <div className="aspect-[4/3] animate-pulse rounded-2xl bg-[#F5F5F3]" />
              <div className="h-5 w-2/3 animate-pulse rounded-full bg-[#F5F5F3]" />
              <div className="h-4 w-full animate-pulse rounded-full bg-[#F5F5F3]" />
            </div>
          ))}
        </div>
      ) : errorMsg ? (
        <div className="mt-8">
          <ErrorState
            title={feedback.errorTitle}
            body={errorMsg}
            retryLabel={feedback.errorRetry}
            onRetry={() => void loadFiltered(selectedRegion, selectedCategory, selectedSeason)}
          />
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8">
          <EmptyState title={feedback.emptyTitle} body={feedback.emptyBody} />
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
          {items.map((dest) => (
            <DestinationCard key={dest.slug} destination={dest} locale={locale} />
          ))}
        </div>
      )}
    </section>
  );
}
