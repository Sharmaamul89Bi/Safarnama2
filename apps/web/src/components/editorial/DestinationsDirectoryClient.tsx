'use client';

import type {
  DestinationSummaryDto,
  Locale,
  PaginationMeta,
  StateSummaryDto,
  TourismCategoryDto,
} from '@safarnama/shared-types';
import { ChevronLeft, ChevronRight, RotateCcw, Search, X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { createBrowserApiClient } from '@/lib/api';
import { WEB_COPY } from '@/lib/i18n';
import { DestinationCard } from './DestinationCard';

interface RegionOption {
  slug: string;
  nameEn: string;
  nameHi: string;
}

interface DestinationsDirectoryClientProps {
  locale: Locale;
  initialItems: DestinationSummaryDto[];
  initialPagination: PaginationMeta;
  states: StateSummaryDto[];
  categories: TourismCategoryDto[];
  regions: RegionOption[];
  initialFilters: {
    q: string;
    stateCode: string;
    category: string;
    region: string;
    season: '' | 'winter' | 'summer' | 'monsoon';
    page: number;
  };
}

export function DestinationsDirectoryClient({
  locale,
  initialItems,
  initialPagination,
  states,
  categories,
  regions,
  initialFilters,
}: DestinationsDirectoryClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const copy = WEB_COPY[locale].destinationsPage;
  const homeCopy = WEB_COPY[locale].homeSections;
  const feedback = WEB_COPY[locale].states;

  const [q, setQ] = useState(initialFilters.q);
  const [stateCode, setStateCode] = useState(initialFilters.stateCode);
  const [category, setCategory] = useState(initialFilters.category);
  const [region, setRegion] = useState(initialFilters.region);
  const [season, setSeason] = useState<'' | 'winter' | 'summer' | 'monsoon'>(initialFilters.season);
  const [page, setPage] = useState(initialFilters.page);

  const [items, setItems] = useState<DestinationSummaryDto[]>(initialItems);
  const [pagination, setPagination] = useState<PaginationMeta>(initialPagination);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const spQ = searchParams?.get('q') ?? '';
    const spState = searchParams?.get('stateCode') ?? '';
    const spCat = searchParams?.get('category') ?? '';
    const spReg = searchParams?.get('region') ?? '';
    const spSeasonRaw = searchParams?.get('season') ?? '';
    const spSeason =
      spSeasonRaw === 'winter' || spSeasonRaw === 'summer' || spSeasonRaw === 'monsoon'
        ? spSeasonRaw
        : '';
    const spPage = Math.max(1, Number(searchParams?.get('page') ?? '1') || 1);

    setQ(spQ);
    setStateCode(spState);
    setCategory(spCat);
    setRegion(spReg);
    setSeason(spSeason);
    setPage(spPage);
  }, [searchParams]);

  async function fetchDirectory(next: {
    q: string;
    stateCode: string;
    category: string;
    region: string;
    season: '' | 'winter' | 'summer' | 'monsoon';
    page: number;
  }) {
    setLoading(true);
    setErrorMsg(null);

    const sp = new URLSearchParams();
    if (next.q.trim()) sp.set('q', next.q.trim());
    if (next.stateCode) sp.set('stateCode', next.stateCode);
    if (next.category) sp.set('category', next.category);
    if (next.region) sp.set('region', next.region);
    if (next.season) sp.set('season', next.season);
    if (next.page > 1) sp.set('page', String(next.page));
    const qs = sp.toString();
    router.replace(`/${locale}/destinations${qs ? `?${qs}` : ''}`, { scroll: false });

    try {
      const api = createBrowserApiClient();
      const res = await api.getDestinations({
        locale,
        ...(next.q.trim() ? { q: next.q.trim() } : {}),
        ...(next.stateCode ? { stateCode: next.stateCode } : {}),
        ...(next.category ? { category: next.category } : {}),
        ...(next.region ? { region: next.region } : {}),
        ...(next.season ? { season: next.season } : {}),
        page: next.page,
        limit: 9,
      });

      if (res.success) {
        setItems(res.data.items);
        setPagination(res.data.pagination);
      } else {
        setErrorMsg(res.error.message);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : feedback.errorTitle);
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    const clean = { q: '', stateCode: '', category: '', region: '', season: '' as const, page: 1 };
    setQ('');
    setStateCode('');
    setCategory('');
    setRegion('');
    setSeason('');
    setPage(1);
    void fetchDirectory(clean);
  }

  const hasActiveFilters = Boolean(q.trim() || stateCode || category || region || season);

  return (
    <div className="space-y-10">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void fetchDirectory({ q, stateCode, category, region, season, page: 1 });
        }}
        className="space-y-4 border-b border-[#EAEAE6] pb-6"
      >
        {/* Minimal pill search bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8984]"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={WEB_COPY[locale].hero.searchPlaceholder}
              aria-label={WEB_COPY[locale].hero.searchPlaceholder}
              className="h-11 w-full rounded-full bg-[#F5F5F3] pl-11 pr-10 text-sm text-[#111110] placeholder:text-[#8A8984] transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/15"
            />
            {q ? (
              <button
                type="button"
                onClick={() => {
                  setQ('');
                  void fetchDirectory({ q: '', stateCode, category, region, season, page: 1 });
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#8A8984] hover:bg-black/[0.06] hover:text-[#111110] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
          <Button type="submit" disabled={loading} className="h-11 px-6">
            {WEB_COPY[locale].hero.searchButton}
          </Button>
        </div>

        {/* Inline pill filter row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <CustomSelect
              variant="pill"
              searchable
              searchPlaceholder={locale === 'hi' ? 'राज्य खोजें…' : 'Search state…'}
              ariaLabel={copy.filterState}
              value={stateCode}
              onChange={(val) => {
                setStateCode(val);
                void fetchDirectory({ q, stateCode: val, category, region, season, page: 1 });
              }}
              options={[
                { value: '', label: copy.filterState },
                ...states.map((st) => ({
                  value: st.code,
                  label: locale === 'hi' ? st.nameHi : st.nameEn,
                })),
              ]}
            />

            <CustomSelect
              variant="pill"
              ariaLabel={copy.filterCategory}
              value={category}
              onChange={(val) => {
                setCategory(val);
                void fetchDirectory({ q, stateCode, category: val, region, season, page: 1 });
              }}
              options={[
                { value: '', label: homeCopy.allCategories },
                ...categories.map((cat) => ({
                  value: cat.slug,
                  label: locale === 'hi' ? cat.labelHi : cat.labelEn,
                })),
              ]}
            />

            <CustomSelect
              variant="pill"
              ariaLabel={copy.filterRegion}
              value={region}
              onChange={(val) => {
                setRegion(val);
                void fetchDirectory({ q, stateCode, category, region: val, season, page: 1 });
              }}
              options={[
                { value: '', label: homeCopy.allRegions },
                ...regions.map((reg) => ({
                  value: reg.slug,
                  label: locale === 'hi' ? reg.nameHi : reg.nameEn,
                })),
              ]}
            />

            <CustomSelect
              variant="pill"
              ariaLabel={copy.filterSeason}
              value={season}
              onChange={(val) => {
                const next = val as '' | 'winter' | 'summer' | 'monsoon';
                setSeason(next);
                void fetchDirectory({ q, stateCode, category, region, season: next, page: 1 });
              }}
              options={[
                { value: '', label: homeCopy.seasonAll },
                { value: 'winter', label: homeCopy.seasonWinter },
                { value: 'summer', label: homeCopy.seasonSummer },
                { value: 'monsoon', label: homeCopy.seasonMonsoon },
              ]}
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium tabular-nums text-[#8A8984]">
              {pagination.total} {copy.resultsCount}
            </span>
            {hasActiveFilters ? (
              <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
                <RotateCcw className="h-3.5 w-3.5" />
                {copy.resetFilters}
              </Button>
            ) : null}
          </div>
        </div>
      </form>

      {loading ? (
        <div
          className="grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
        >
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="space-y-3">
              <div className="aspect-[4/3] animate-pulse rounded-2xl bg-[#F5F5F3]" />
              <div className="h-5 w-2/3 animate-pulse rounded-full bg-[#F5F5F3]" />
              <div className="h-4 w-full animate-pulse rounded-full bg-[#F5F5F3]" />
            </div>
          ))}
        </div>
      ) : errorMsg ? (
        <ErrorState
          title={feedback.errorTitle}
          body={errorMsg}
          retryLabel={feedback.errorRetry}
          onRetry={() => void fetchDirectory({ q, stateCode, category, region, season, page })}
        />
      ) : items.length === 0 ? (
        <EmptyState title={feedback.emptyTitle} body={feedback.emptyBody} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {items.map((dest) => (
              <DestinationCard key={dest.slug} destination={dest} locale={locale} />
            ))}
          </div>

          {pagination.totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-[#EAEAE6] pt-8">
              <Button
                type="button"
                variant="secondary"
                disabled={pagination.page <= 1}
                onClick={() =>
                  void fetchDirectory({
                    q,
                    stateCode,
                    category,
                    region,
                    season,
                    page: pagination.page - 1,
                  })
                }
              >
                <ChevronLeft className="h-4 w-4" />
                {copy.prevPage}
              </Button>

              <span className="text-xs font-semibold tabular-nums text-[#5E5D58]">
                {pagination.page} / {pagination.totalPages}
              </span>

              <Button
                type="button"
                variant="secondary"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() =>
                  void fetchDirectory({
                    q,
                    stateCode,
                    category,
                    region,
                    season,
                    page: pagination.page + 1,
                  })
                }
              >
                {copy.nextPage}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
