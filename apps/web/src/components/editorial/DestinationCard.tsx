import type { DestinationSummaryDto, Locale } from '@safarnama/shared-types';
import { ArrowUpRight, Calendar, Compass, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { memo } from 'react';
import { SafeEditorialImage } from './SafeEditorialImage';

interface DestinationCardProps {
  destination: DestinationSummaryDto;
  locale: Locale;
  surface?: 'paper' | 'limestone' | 'white' | 'subtle';
  aspectClass?: string;
}

export const DestinationCard = memo(function DestinationCard({
  destination,
  locale,
  aspectClass = 'aspect-[4/3]',
}: DestinationCardProps) {
  const stateName = locale === 'hi' ? destination.stateNameHi : destination.stateNameEn;
  const daysUnit = locale === 'hi' ? 'दिन' : 'days';
  const hiddenGemLabel = locale === 'hi' ? 'अनछुआ रत्न' : 'Hidden Gem';
  const virtualLabel = locale === 'hi' ? '360°' : '360° View';

  return (
    <article className="group flex flex-col">
      <Link
        href={`/${locale}/destinations/${destination.slug}`}
        className={`relative block ${aspectClass} overflow-hidden rounded-2xl bg-[#F5F5F3]`}
      >
        <SafeEditorialImage
          src={destination.heroImageUrl}
          alt={destination.heroAltText || destination.name}
          className="motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-out motion-safe:group-hover:scale-[1.04]"
        />

        {/* Minimal floating badges */}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium capitalize text-[#111110] shadow-sm backdrop-blur-md">
            {destination.primaryCategorySlug}
          </span>
          {destination.isHiddenGem ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#111110]/80 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
              <Sparkles className="h-3 w-3" />
              {hiddenGemLabel}
            </span>
          ) : destination.hasVirtual3D ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#111110]/80 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
              <Compass className="h-3 w-3" />
              {virtualLabel}
            </span>
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col pt-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[18px] font-semibold leading-snug tracking-[-0.02em] text-[#111110]">
              <Link
                href={`/${locale}/destinations/${destination.slug}`}
                className="transition-colors group-hover:text-[#C2410C]"
              >
                {destination.name}
              </Link>
            </h3>
            <p className="mt-0.5 text-xs font-medium text-[#8A8984]">
              {stateName} · {destination.suggestedDaysMin}–{destination.suggestedDaysMax} {daysUnit}
            </p>
          </div>
          <Link
            href={`/${locale}/destinations/${destination.slug}`}
            aria-label={destination.name}
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F5F5F3] text-[#111110] transition-all duration-150 group-hover:bg-[#111110] group-hover:text-white"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[#5E5D58]">
          {destination.tagline}
        </p>

        {destination.bestSeasonLabel ? (
          <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-[#5E5D58]">
            <Calendar className="h-3 w-3 shrink-0 text-[#C2410C]" />
            <span>
              {locale === 'hi' ? 'सर्वोत्तम समय:' : 'Best time:'}{' '}
              <span className="text-[#111110]">{destination.bestSeasonLabel}</span>
            </span>
          </div>
        ) : null}
      </div>
    </article>
  );
});
