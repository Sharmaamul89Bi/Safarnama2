'use client';

import type { IndianRegion, Locale, StateSummaryDto, TerritoryType } from '@safarnama/shared-types';
import { ArrowUpRight, ChevronDown, MapPin, Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/ui/StateFeedback';
import { WEB_COPY } from '@/lib/i18n';

interface StatesExplorerClientProps {
  locale: Locale;
  states: StateSummaryDto[];
}

const REGIONS: readonly IndianRegion[] = [
  'North',
  'South',
  'East',
  'West',
  'Central',
  'Northeast',
  'Islands',
];

export function StatesExplorerClient({ locale, states }: StatesExplorerClientProps) {
  const copy = WEB_COPY[locale].statesPage;
  const feedback = WEB_COPY[locale].states;

  const [territoryFilter, setTerritoryFilter] = useState<'all' | TerritoryType>('all');
  const [regionFilter, setRegionFilter] = useState<'all' | IndianRegion>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return states.filter((s) => {
      if (territoryFilter !== 'all' && s.territoryType !== territoryFilter) return false;
      if (regionFilter !== 'all' && s.region !== regionFilter) return false;
      if (q) {
        const hay =
          `${s.nameEn} ${s.nameHi} ${s.capitalEn} ${s.capitalHi} ${s.code} ${s.highlightsEn ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [states, territoryFilter, regionFilter, query]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-[#EAEAE6] pb-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Segmented pill toggle */}
        <div className="inline-flex items-center gap-1 rounded-full bg-[#F5F5F3] p-1 self-start">
          {(
            [
              { id: 'all', label: copy.allTypes },
              { id: 'state', label: copy.statesOnly },
              { id: 'ut', label: copy.utsOnly },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTerritoryFilter(t.id)}
              className={`h-8 rounded-full px-4 text-xs font-semibold cursor-pointer transition-all ${
                territoryFilter === t.id
                  ? 'bg-white text-[#111110] shadow-sm'
                  : 'text-[#5E5D58] hover:text-[#111110]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Search + region pill */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8984]"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy.searchPlaceholder}
              aria-label={copy.searchPlaceholder}
              className="h-9 w-full rounded-full bg-[#F5F5F3] pl-9 pr-4 text-xs text-[#111110] placeholder:text-[#8A8984] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/15"
            />
          </div>

          <div className="relative">
            <select
              aria-label="Filter by region"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value as 'all' | IndianRegion)}
              className="h-9 appearance-none rounded-full bg-[#F5F5F3] pl-4 pr-9 text-xs font-medium text-[#111110] hover:bg-[#EAEAE6] focus:outline-none cursor-pointer"
            >
              <option value="all">{WEB_COPY[locale].homeSections.allRegions}</option>
              {REGIONS.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5E5D58]" />
          </div>

          <span className="px-2 text-xs font-medium tabular-nums text-[#8A8984]">
            {filtered.length} / {states.length}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={feedback.emptyTitle} body={feedback.emptyBody} />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((st) => {
            const name = locale === 'hi' ? st.nameHi : st.nameEn;
            const capital = locale === 'hi' ? st.capitalHi : st.capitalEn;
            const highlights = locale === 'hi' ? st.highlightsHi : st.highlightsEn;

            return (
              <article
                key={st.code}
                className="group flex flex-col justify-between rounded-2xl bg-[#F5F5F3] p-6 transition-all duration-200 hover:bg-white hover:shadow-[0_10px_30px_rgba(17,17,16,0.06)] hover:ring-1 hover:ring-black/[0.06]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex rounded-full bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#111110]">
                      {st.code}
                    </span>
                    <span className="text-[11px] font-medium text-[#8A8984]">
                      {st.territoryType === 'state' ? 'State' : 'UT'} · {st.region}
                    </span>
                  </div>

                  <h2 className="mt-4 text-xl font-bold tracking-[-0.02em] text-[#111110]">
                    {name}
                  </h2>
                  <p className="mt-1 text-xs text-[#5E5D58]">
                    {copy.capitalLabel}:{' '}
                    <span className="font-medium text-[#111110]">{capital}</span>
                  </p>
                  {highlights ? (
                    <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-[#5E5D58]">
                      {highlights}
                    </p>
                  ) : null}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-black/[0.06] pt-4 text-xs">
                  <Link
                    href={`/${locale}/map?stateCode=${st.code}`}
                    className="inline-flex items-center gap-1 font-medium text-[#5E5D58] transition-colors hover:text-[#1D4ED8]"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    {copy.viewOnMap}
                  </Link>

                  <Link
                    href={`/${locale}/destinations?stateCode=${st.code}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#111110] transition-colors hover:text-[#C2410C]"
                  >
                    {st.publishedDestinationCount > 0
                      ? `${copy.exploreState} (${st.publishedDestinationCount})`
                      : copy.exploreState}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
