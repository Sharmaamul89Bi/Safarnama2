'use client';

import type { DestinationSummaryDto, Locale } from '@safarnama/shared-types';
import { ArrowUpRight, BookOpen, Calendar, ChevronDown, Clock, Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { SafeEditorialImage } from './SafeEditorialImage';
import { EmptyState } from '@/components/ui/StateFeedback';

interface ArticlesIndexClientProps {
  locale: Locale;
  items: DestinationSummaryDto[];
}

function estimateReadMinutes(dest: DestinationSummaryDto): number {
  const words = `${dest.name} ${dest.tagline} ${dest.overview}`.split(/\s+/).length;
  return Math.max(3, Math.min(7, Math.round(words / 22) + 3));
}

function makeEditorialTitle(dest: DestinationSummaryDto, locale: Locale): string {
  const state = locale === 'hi' ? dest.stateNameHi : dest.stateNameEn;
  if (locale === 'hi') {
    return `${dest.name}: ${state} की यात्रा गाइड और अनुभव`;
  }
  const templates: Record<string, string> = {
    heritage: `Inside ${dest.name}: History, Architecture & Timeless Walks`,
    spiritual: `A Thoughtful Guide to ${dest.name}, ${state}`,
    mountain: `Into the Hills of ${dest.name}: Trails, Views & Slow Days`,
    wildlife: `Wild ${dest.name}: Safaris, Habitats & Best Months to Visit`,
    eco: `Discovering ${dest.name}: Nature, Landscapes & Local Care`,
    beach: `Coastal Escape to ${dest.name}: Sunsets, Bays & Sea Breeze`,
    adventure: `Exploring ${dest.name}: High Routes, Trails & Essential Tips`,
    cultural: `Living Culture in ${dest.name}: Stories, Arts & Markets`,
    culinary: `Eating Through ${dest.name}: Flavours of ${state}`,
    craft: `Makers & Heritage in ${dest.name}, ${state}`,
    wellness: `Unwinding in ${dest.name}: Calm Rivers, Rest & Rhythm`,
    rural: `Slow Travel in ${dest.name}: Villages & Living Traditions`,
    museum: `A Day in ${dest.name}: Architecture, Museums & Parks`,
    family: `Planning ${dest.name}: Highlights, Seasons & Family Tips`,
  };
  return templates[dest.primaryCategorySlug] || `The Complete Travel Guide to ${dest.name}`;
}

const CATEGORIES = [
  'all',
  'heritage',
  'mountain',
  'wildlife',
  'spiritual',
  'beach',
  'eco',
  'cultural',
  'adventure',
] as const;

export function ArticlesIndexClient({ locale, items }: ArticlesIndexClientProps) {
  const isHi = locale === 'hi';
  const [category, setCategory] = useState<string>('all');
  const [region, setRegion] = useState<string>('all');
  const [query, setQuery] = useState('');

  const regions = useMemo(() => {
    const set = new Set<string>();
    for (const d of items) {
      if (d.regionNameEn) set.add(d.regionNameEn);
    }
    return Array.from(set).sort();
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((d) => {
      if (category !== 'all' && d.primaryCategorySlug !== category) return false;
      if (region !== 'all' && d.regionNameEn !== region) return false;
      if (q) {
        const hay =
          `${d.name} ${d.tagline} ${d.stateNameEn} ${d.stateNameHi} ${d.primaryCategorySlug} ${d.overview}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, category, region, query]);

  const lead = filtered[0] ?? null;
  const rest = filtered.slice(1);

  return (
    <div className="space-y-12">
      {/* Minimal Search & Filters */}
      <div className="space-y-4 border-b border-[#EAEAE6] pb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8984]"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isHi
                  ? 'लेख खोजें (पचमढ़ी, हम्पी, तवांग, गोवा…)'
                  : 'Search stories (Pachmarhi, Hampi, Tawang, Goa…)'
              }
              aria-label="Search travel articles"
              className="h-10 w-full rounded-full bg-[#F5F5F3] pl-10 pr-4 text-xs text-[#111110] placeholder:text-[#8A8984] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/15"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                aria-label="Filter by region"
                className="h-9 appearance-none rounded-full bg-[#F5F5F3] pl-4 pr-9 text-xs font-medium text-[#111110] hover:bg-[#EAEAE6] focus:outline-none cursor-pointer"
              >
                <option value="all">{isHi ? 'सभी क्षेत्र' : 'All Regions'}</option>
                {regions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5E5D58]" />
            </div>

            <span className="text-xs font-medium tabular-nums text-[#8A8984] whitespace-nowrap">
              {filtered.length} {isHi ? 'लेख' : 'articles'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`h-8 rounded-full px-3.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[#111110] text-white'
                  : 'bg-[#F5F5F3] text-[#5E5D58] hover:bg-[#EAEAE6] hover:text-[#111110]'
              }`}
            >
              {cat === 'all' ? (isHi ? 'सभी विषय' : 'All Topics') : cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={isHi ? 'कोई लेख नहीं मिला' : 'No matching articles'}
          body={
            isHi
              ? 'कृपया विषय, क्षेत्र या खोज शब्द बदलकर प्रयास करें।'
              : 'Adjust your topic, region, or search query to explore more India stories.'
          }
        />
      ) : (
        <>
          {/* Featured Lead Story */}
          {lead ? (
            <article className="group grid grid-cols-1 gap-8 overflow-hidden rounded-[28px] bg-[#F5F5F3] lg:grid-cols-12 lg:items-center">
              <Link
                href={`/${locale}/articles/${lead.slug}`}
                className="relative aspect-[16/10] overflow-hidden lg:col-span-7 lg:aspect-[16/11]"
              >
                <SafeEditorialImage
                  src={lead.heroImageUrl}
                  alt={lead.name}
                  priority
                  className="motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.04]"
                />
              </Link>
              <div className="space-y-4 p-6 pt-0 sm:p-10 lg:col-span-5 lg:p-10">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                  <span className="rounded-full bg-white px-3 py-1 capitalize text-[#C2410C]">
                    {isHi ? 'प्रमुख लेख' : 'Featured'} · {lead.primaryCategorySlug}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#5E5D58]">
                    <Clock className="h-3 w-3" />
                    {estimateReadMinutes(lead)} {isHi ? 'मिनट पढ़ें' : 'min read'}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold leading-tight tracking-[-0.025em] text-[#111110]">
                  <Link
                    href={`/${locale}/articles/${lead.slug}`}
                    className="transition-colors group-hover:text-[#C2410C]"
                  >
                    {makeEditorialTitle(lead, locale)}
                  </Link>
                </h2>

                <p className="line-clamp-3 text-sm leading-relaxed text-[#5E5D58]">
                  {lead.overview}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-4 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#5E5D58]">
                    <Calendar className="h-3.5 w-3.5 text-[#C2410C]" />
                    {lead.bestSeasonLabel || (isHi ? 'वर्ष भर' : 'Year-round')}
                  </span>
                  <Link
                    href={`/${locale}/articles/${lead.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#111110] hover:text-[#C2410C]"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    {isHi ? 'पूरा लेख पढ़ें' : 'Read Story'}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ) : null}

          {/* Full Editorial Grid */}
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {rest.map((dest) => {
              const readMins = estimateReadMinutes(dest);
              const stateName = isHi ? dest.stateNameHi : dest.stateNameEn;
              return (
                <article key={dest.slug} className="group flex flex-col">
                  <Link
                    href={`/${locale}/articles/${dest.slug}`}
                    className="relative block aspect-[16/10] overflow-hidden rounded-2xl bg-[#F5F5F3]"
                  >
                    <SafeEditorialImage
                      src={dest.heroImageUrl}
                      alt={dest.name}
                      className="motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.04]"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-white/92 px-2.5 py-1 text-[10px] font-semibold capitalize text-[#111110] shadow-sm backdrop-blur-md">
                      {dest.primaryCategorySlug}
                    </span>
                  </Link>

                  <div className="flex flex-1 flex-col pt-3.5">
                    <div className="flex items-center gap-2 text-[11px] font-medium text-[#8A8984]">
                      <span>{stateName}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {readMins} {isHi ? 'मिनट' : 'min read'}
                      </span>
                    </div>

                    <h3 className="mt-1.5 text-[17px] font-bold leading-snug tracking-[-0.02em] text-[#111110]">
                      <Link
                        href={`/${locale}/articles/${dest.slug}`}
                        className="transition-colors group-hover:text-[#C2410C]"
                      >
                        {makeEditorialTitle(dest, locale)}
                      </Link>
                    </h3>

                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#5E5D58]">
                      {dest.tagline}
                    </p>

                    <div className="mt-auto flex items-center justify-between pt-3.5 text-[11px]">
                      <span className="inline-flex items-center gap-1 text-[#5E5D58]">
                        <Calendar className="h-3 w-3 text-[#C2410C]" />
                        {dest.bestSeasonLabel || (isHi ? 'वर्ष भर' : 'Year-round')}
                      </span>
                      <Link
                        href={`/${locale}/articles/${dest.slug}`}
                        className="inline-flex items-center gap-1 font-semibold text-[#111110] transition-colors group-hover:text-[#C2410C]"
                      >
                        {isHi ? 'पढ़ें' : 'Read'}
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
