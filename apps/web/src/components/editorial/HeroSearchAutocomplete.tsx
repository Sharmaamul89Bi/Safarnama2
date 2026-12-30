'use client';

import type { DestinationSummaryDto, Locale, StateSummaryDto } from '@safarnama/shared-types';
import { ArrowRight, Loader2, MapPin, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import { WEB_COPY } from '@/lib/i18n';

interface HeroSearchAutocompleteProps {
  locale: Locale;
  initialDestinations: DestinationSummaryDto[];
  states: StateSummaryDto[];
}

export function HeroSearchAutocomplete({
  locale,
  initialDestinations,
  states,
}: HeroSearchAutocompleteProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const copy = WEB_COPY[locale].hero;

  const suggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return {
        destinations: initialDestinations.slice(0, 4),
        states: [] as StateSummaryDto[],
      };
    }

    const matchedDest = initialDestinations
      .filter((d) => {
        const hay =
          `${d.name} ${d.tagline} ${d.stateNameEn} ${d.stateNameHi} ${d.primaryCategorySlug} ${d.overview} ${d.slug}`.toLowerCase();
        return hay.includes(trimmed);
      })
      .slice(0, 5);

    const matchedStates = states
      .filter((s) => {
        const hay = `${s.nameEn} ${s.nameHi} ${s.capitalEn} ${s.code}`.toLowerCase();
        return hay.includes(trimmed);
      })
      .slice(0, 4);

    return { destinations: matchedDest, states: matchedStates };
  }, [initialDestinations, query, states]);

  function runSearch() {
    const trimmed = query.trim();
    setFocused(false);
    setSubmitting(true);
    const target = trimmed
      ? `/${locale}/destinations?q=${encodeURIComponent(trimmed)}`
      : `/${locale}/destinations`;
    router.push(target);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    runSearch();
  }

  const showDropdown =
    focused && (suggestions.destinations.length > 0 || suggestions.states.length > 0);

  return (
    <div className="relative w-full max-w-2xl">
      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label={copy.searchButton}
        className="flex items-center gap-2 rounded-full bg-white p-1.5 pl-4 shadow-[0_12px_40px_rgba(17,17,16,0.18)] ring-1 ring-black/[0.06]"
      >
        <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-[#8A8984]" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setTimeout(() => setFocused(false), 180);
          }}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={copy.searchPlaceholder}
          aria-label={copy.searchPlaceholder}
          className="w-full min-h-[40px] bg-transparent pr-2 text-sm text-[#111110] placeholder:text-[#8A8984] focus:outline-none"
        />
        <button
          type="submit"
          onMouseDown={(e) => e.preventDefault()}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#111110] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#2a2a28] cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>{copy.searchButton}</span>
          {submitting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ArrowRight className="h-3.5 w-3.5" />
          )}
        </button>
      </form>

      {showDropdown ? (
        <div
          role="listbox"
          onMouseDown={(e) => e.preventDefault()}
          className="absolute left-0 right-0 z-30 mt-2.5 overflow-hidden rounded-3xl bg-white p-2 shadow-[0_20px_50px_rgba(17,17,16,0.16)] ring-1 ring-black/[0.06]"
        >
          {suggestions.destinations.length > 0 ? (
            <div>
              <p className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8A8984]">
                {locale === 'hi' ? 'प्रकाशित गंतव्य' : 'Destinations'}
              </p>
              {suggestions.destinations.map((dest) => (
                <Link
                  key={dest.slug}
                  href={`/${locale}/destinations/${dest.slug}`}
                  className="flex items-center justify-between rounded-2xl px-4 py-2.5 text-sm transition-colors hover:bg-[#F5F5F3]"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-[#111110]">{dest.name}</span>
                    <span className="ml-2 text-xs text-[#8A8984]">
                      {locale === 'hi' ? dest.stateNameHi : dest.stateNameEn} ·{' '}
                      <span className="capitalize">{dest.primaryCategorySlug}</span>
                    </span>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#8A8984]" />
                </Link>
              ))}
            </div>
          ) : null}

          {suggestions.states.length > 0 ? (
            <div className="mt-1 border-t border-[#EAEAE6] pt-1.5">
              <p className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8A8984]">
                {locale === 'hi' ? 'राज्य एवं केंद्र शासित प्रदेश' : 'States & UTs'}
              </p>
              {suggestions.states.map((st) => (
                <Link
                  key={st.code}
                  href={`/${locale}/destinations?stateCode=${st.code}`}
                  className="flex items-center justify-between rounded-2xl px-4 py-2.5 text-sm transition-colors hover:bg-[#F5F5F3]"
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-[#C2410C]" />
                    <span className="font-medium text-[#111110]">
                      {locale === 'hi' ? st.nameHi : st.nameEn}
                    </span>
                    <span className="text-[11px] font-medium text-[#8A8984]">{st.code}</span>
                  </div>
                  <span className="text-xs text-[#8A8984]">
                    {st.publishedDestinationCount} {locale === 'hi' ? 'गंतव्य' : 'guides'}
                  </span>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
