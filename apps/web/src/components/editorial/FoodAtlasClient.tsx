'use client';

import type { IndianRegion, Locale } from '@safarnama/shared-types';
import { ArrowUpRight, Search, Utensils } from 'lucide-react';
import Link from 'next/link';
import { useDeferredValue, useMemo, useState } from 'react';
import { SafeEditorialImage } from './SafeEditorialImage';
import { EmptyState } from '@/components/ui/StateFeedback';
import type { StateCuisineEntry } from '@/data/state-cuisines';
import { getDishWikipediaUrl } from '@/lib/wikipedia';

interface FoodAtlasClientProps {
  locale: Locale;
  entries: readonly StateCuisineEntry[];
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

type DietFilter = 'all' | 'veg' | 'nonveg';

export function FoodAtlasClient({ locale, entries }: FoodAtlasClientProps) {
  const isHi = locale === 'hi';
  const [region, setRegion] = useState<'all' | IndianRegion>('all');
  const [diet, setDiet] = useState<DietFilter>('all');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return entries.filter((item) => {
      if (region !== 'all' && item.region !== region) return false;
      if (q) {
        const hay = [
          item.stateNameEn,
          item.stateNameHi,
          item.stateCode,
          item.region,
          item.veg.nameEn,
          item.veg.nameHi,
          item.veg.descEn,
          item.nonVeg.nameEn,
          item.nonVeg.nameHi,
          item.nonVeg.descEn,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, region, deferredQuery]);

  return (
    <div className="space-y-10">
      {/* Minimal Filter Controls */}
      <div className="space-y-4 border-b border-[#EAEAE6] pb-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Diet Segmented Control */}
          <div className="inline-flex items-center gap-1 rounded-full bg-[#F5F5F3] p-1 self-start">
            {(
              [
                { id: 'all', label: isHi ? 'दोनों (वेज व नॉन-वेज)' : 'Veg & Non-Veg' },
                { id: 'veg', label: isHi ? 'केवल शाकाहारी' : 'Vegetarian Only' },
                { id: 'nonveg', label: isHi ? 'मांसाहारी' : 'Non-Veg Only' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDiet(opt.id)}
                className={`h-8 rounded-full px-4 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  diet === opt.id
                    ? 'bg-white text-[#111110] shadow-sm'
                    : 'text-[#5E5D58] hover:text-[#111110]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Search Pill */}
          <div className="flex items-center gap-3">
            <div className="relative w-full sm:w-72">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8984]"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isHi
                    ? 'राज्य या व्यंजन खोजें (बिरयानी, ढोकला…)'
                    : 'Search state or dish (biryani, dosa, momo…)'
                }
                aria-label="Search state or dish"
                className="h-9 w-full rounded-full bg-[#F5F5F3] pl-9 pr-4 text-xs text-[#111110] placeholder:text-[#8A8984] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/15"
              />
            </div>
            <span className="text-xs font-medium tabular-nums text-[#8A8984] whitespace-nowrap">
              {filtered.length} / {entries.length}
            </span>
          </div>
        </div>

        {/* Region Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRegion('all')}
            className={`h-8 rounded-full px-3.5 text-xs font-medium transition-colors cursor-pointer ${
              region === 'all'
                ? 'bg-[#111110] text-white'
                : 'bg-[#F5F5F3] text-[#5E5D58] hover:bg-[#EAEAE6] hover:text-[#111110]'
            }`}
          >
            {isHi ? 'सभी क्षेत्र' : 'All Regions'}
          </button>
          {REGIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRegion(r)}
              className={`h-8 rounded-full px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                region === r
                  ? 'bg-[#111110] text-white'
                  : 'bg-[#F5F5F3] text-[#5E5D58] hover:bg-[#EAEAE6] hover:text-[#111110]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* State Cuisine Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          title={isHi ? 'कोई व्यंजन नहीं मिला' : 'No matching dishes found'}
          body={
            isHi
              ? 'कृपया खोज शब्द या क्षेत्र बदलकर पुनः प्रयास करें।'
              : 'Try clearing the search or picking another Indian region.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {filtered.map((entry) => {
            const stateName = isHi ? entry.stateNameHi : entry.stateNameEn;
            const note = isHi ? entry.noteHi : entry.noteEn;
            const codeLower = entry.stateCode.toLowerCase();
            const vegImg = entry.veg.imageUrl ?? `/images/food/${codeLower}-veg.jpg`;
            const nonVegImg = entry.nonVeg.imageUrl ?? `/images/food/${codeLower}-nonveg.jpg`;
            const vegWikiUrl = getDishWikipediaUrl(entry.stateCode, 'veg');
            const nonVegWikiUrl = getDishWikipediaUrl(entry.stateCode, 'nonveg');

            return (
              <article
                key={entry.stateCode}
                className="flex flex-col rounded-3xl bg-[#F5F5F3] p-5 sm:p-6 transition-shadow hover:shadow-[0_10px_30px_rgba(17,17,16,0.05)]"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-4 pb-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex rounded-full bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#111110]">
                        {entry.stateCode}
                      </span>
                      <span className="text-[11px] font-medium text-[#8A8984]">
                        {entry.region} India
                      </span>
                    </div>
                    <h2 className="mt-2 text-2xl font-bold tracking-[-0.025em] text-[#111110]">
                      {stateName}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#5E5D58]">{note}</p>
                  </div>

                  <Link
                    href={`/${locale}/destinations/${entry.destinationSlug}`}
                    aria-label={stateName}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#111110] transition-colors hover:bg-[#111110] hover:text-white"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>

                {/* Veg & Non-Veg Dish Cards */}
                <div
                  className={`grid flex-1 gap-3 ${
                    diet === 'all' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {diet !== 'nonveg' ? (
                    <div className="flex flex-col overflow-hidden rounded-2xl bg-white">
                      <div className="relative aspect-[16/10] overflow-hidden bg-[#EAEAE6]">
                        <SafeEditorialImage
                          src={vegImg}
                          alt={isHi ? entry.veg.nameHi : entry.veg.nameEn}
                          className="motion-safe:transition-transform motion-safe:duration-500 hover:scale-[1.04]"
                        />
                        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#15803D] shadow-sm backdrop-blur-md">
                          <span className="flex h-3 w-3 items-center justify-center rounded-[2px] border border-[#15803D]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                          </span>
                          {isHi ? 'शाकाहारी' : 'Veg'}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <h3 className="text-[15px] font-bold leading-snug tracking-[-0.015em] text-[#111110]">
                          {isHi ? entry.veg.nameHi : entry.veg.nameEn}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#5E5D58]">
                          {isHi ? entry.veg.descHi : entry.veg.descEn}
                        </p>
                        {vegWikiUrl ? (
                          <a
                            href={vegWikiUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-auto inline-flex items-center gap-1 pt-3 text-[11px] font-semibold text-[#111110] transition-colors hover:text-[#C2410C]"
                          >
                            <span>Wikipedia</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  {diet !== 'veg' ? (
                    <div className="flex flex-col overflow-hidden rounded-2xl bg-white">
                      <div className="relative aspect-[16/10] overflow-hidden bg-[#EAEAE6]">
                        <SafeEditorialImage
                          src={nonVegImg}
                          alt={isHi ? entry.nonVeg.nameHi : entry.nonVeg.nameEn}
                          className="motion-safe:transition-transform motion-safe:duration-500 hover:scale-[1.04]"
                        />
                        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#B91C1C] shadow-sm backdrop-blur-md">
                          <span className="flex h-3 w-3 items-center justify-center rounded-[2px] border border-[#B91C1C]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#B91C1C]" />
                          </span>
                          {isHi ? 'मांसाहारी' : 'Non-Veg'}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <h3 className="text-[15px] font-bold leading-snug tracking-[-0.015em] text-[#111110]">
                          {isHi ? entry.nonVeg.nameHi : entry.nonVeg.nameEn}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#5E5D58]">
                          {isHi ? entry.nonVeg.descHi : entry.nonVeg.descEn}
                        </p>
                        {nonVegWikiUrl ? (
                          <a
                            href={nonVegWikiUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-auto inline-flex items-center gap-1 pt-3 text-[11px] font-semibold text-[#111110] transition-colors hover:text-[#C2410C]"
                          >
                            <span>Wikipedia</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Honest culinary note */}
      <div className="flex items-start gap-3 rounded-2xl bg-[#F5F5F3] p-5 text-xs leading-relaxed text-[#5E5D58]">
        <Utensils className="mt-0.5 h-4 w-4 shrink-0 text-[#C2410C]" />
        <p>
          {isHi
            ? 'यह निर्देशिका सभी 28 राज्यों और 8 केंद्र शासित प्रदेशों की पारंपरिक शाकाहारी (हरे चिह्न) व मांसाहारी (लाल चिह्न) विरासत को दर्शाती है। किसी भी मंदिर नगर या आश्रम क्षेत्र में स्थानीय आहार नियमों का सम्मान करें।'
            : 'Featuring traditional Indian Veg (green mark) and Non-Veg (red mark) specialties across all 28 States & 8 Union Territories. Please respect local vegetarian guidelines inside temple towns and pilgrimage zones.'}
        </p>
      </div>
    </div>
  );
}
