import { formatInr, type DestinationSummaryDto } from '@safarnama/shared-types';
import {
  ArrowLeft,
  ArrowUpRight,
  Calculator,
  Calendar,
  Clock,
  Compass,
  MapPin,
  Route,
  Train,
  Utensils,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SafeEditorialImage } from '@/components/editorial/SafeEditorialImage';
import { Container } from '@/components/ui/Container';
import { INDIA_STATE_CUISINES } from '@/data/state-cuisines';
import { createServerApiClient } from '@/lib/server-api';
import { resolveLocale, WEB_COPY } from '@/lib/i18n';
import { getDishWikipediaUrl, getPlaceWikipediaUrl } from '@/lib/wikipedia';

export const dynamic = 'force-dynamic';

function buildHeadline(name: string, state: string, category: string, isHi: boolean): string {
  if (isHi) return `${name}: ${state} की विस्तृत यात्रा कहानी और मार्गदर्शिका`;
  const map: Record<string, string> = {
    heritage: `Inside ${name}: History, Architecture & Timeless Walks`,
    spiritual: `A Thoughtful Journey Through ${name}, ${state}`,
    mountain: `Into the Hills of ${name}: Trails, Views & Slow Days`,
    wildlife: `Wild ${name}: Safaris, Habitats & Best Months to Visit`,
    eco: `Discovering ${name}: Nature, Landscapes & Local Care`,
    beach: `Coastal Escape to ${name}: Sunsets, Bays & Sea Breeze`,
    adventure: `Exploring ${name}: Routes, Passes & Essential Advice`,
    cultural: `Living Culture in ${name}: Stories, Arts & Markets`,
    culinary: `Eating Through ${name}: Signature Flavours of ${state}`,
    craft: `Makers & Heritage in ${name}, ${state}`,
    wellness: `Unwinding in ${name}: Calm Rivers, Rest & Rhythm`,
    rural: `Slow Travel in ${name}: Villages & Living Traditions`,
    museum: `A Day in ${name}: Architecture, Museums & Parks`,
    family: `Planning ${name}: Highlights, Seasons & Practical Tips`,
  };
  return map[category] || `The Complete Travel Guide to ${name}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = resolveLocale(raw);
  const api = createServerApiClient();
  try {
    const res = await api.getDestinationBySlug(slug, locale);
    if (!res.success) return { title: `Article | ${WEB_COPY[locale].brand}` };
    const d = res.data;
    const state = locale === 'hi' ? d.stateNameHi : d.stateNameEn;
    return {
      title: `${buildHeadline(d.name, state, d.primaryCategorySlug, locale === 'hi')} | ${WEB_COPY[locale].brand}`,
      description: d.tagline,
    };
  } catch {
    return { title: `Article | ${WEB_COPY[locale].brand}` };
  }
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  const locale = resolveLocale(rawLocale);
  const isHi = locale === 'hi';

  const api = createServerApiClient();
  const detailRes = await api.getDestinationBySlug(slug, locale).catch(() => null);
  if (!detailRes || !detailRes.success) {
    notFound();
  }

  const dest = detailRes.data;
  const stateLabel = isHi ? dest.stateNameHi : dest.stateNameEn;
  const headline = buildHeadline(dest.name, stateLabel, dest.primaryCategorySlug, isHi);

  // Pull paired Veg & Non-Veg regional food from our 36-state Food Atlas
  const stateFood = INDIA_STATE_CUISINES.find((f) => f.stateCode === dest.stateCode) ?? null;
  const placeWikiUrl = getPlaceWikipediaUrl(dest.slug);
  const vegWikiUrl = stateFood ? getDishWikipediaUrl(stateFood.stateCode, 'veg') : null;
  const nonVegWikiUrl = stateFood ? getDishWikipediaUrl(stateFood.stateCode, 'nonveg') : null;

  // Fetch related stories nearby
  const nearbyRes = await api
    .getNearbyDestinations({
      lat: dest.coordinates.lat,
      lng: dest.coordinates.lng,
      radiusKm: 1200,
      limit: 3,
      locale,
      excludeSlug: dest.slug,
    })
    .catch(() => null);
  const relatedStories: DestinationSummaryDto[] =
    nearbyRes && nearbyRes.success ? nearbyRes.data : [];

  const wordCount = [
    dest.overview,
    dest.historySummary,
    dest.gettingThere,
    dest.localEtiquette,
    ...dest.attractions.map((a) => a.summary),
  ]
    .filter(Boolean)
    .join(' ')
    .split(/\s+/).length;
  const readMins = Math.max(3, Math.min(8, Math.round(wordCount / 160) + 3));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline,
    description: dest.tagline,
    image: dest.heroImageUrl ? [dest.heroImageUrl] : undefined,
    author: { '@type': 'Organization', name: 'Safarnama Editorial' },
    about: { '@type': 'TouristDestination', name: dest.name },
  };

  return (
    <article className="pb-20">
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      {/* Editorial Header */}
      <Container className="pt-8 lg:pt-12">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href={`/${locale}/articles`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F5F5F3] px-4 text-xs font-medium text-[#111110] transition-colors hover:bg-[#EAEAE6]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {isHi ? 'सभी लेख' : 'All Stories'}
            </Link>

            <div className="flex items-center gap-2 text-xs text-[#8A8984]">
              <span className="rounded-full bg-[#FFF1EC] px-3 py-1 font-semibold capitalize text-[#C2410C]">
                {dest.primaryCategorySlug}
              </span>
              <span className="inline-flex items-center gap-1 font-medium">
                <Clock className="h-3.5 w-3.5" />
                {readMins} {isHi ? 'मिनट पढ़ें' : 'min read'}
              </span>
            </div>
          </div>

          <header className="mt-8 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#8A8984]">
              {stateLabel} · {dest.regionNameEn || 'India'}
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-bold leading-[1.06] tracking-[-0.035em] text-[#111110]">
              {headline}
            </h1>
            <p className="text-lg sm:text-xl leading-relaxed text-[#5E5D58]">{dest.tagline}</p>

            <div className="flex flex-wrap items-center gap-4 border-y border-[#EAEAE6] py-4 text-xs text-[#5E5D58]">
              <span className="font-semibold text-[#111110]">
                {isHi ? 'सफ़रनामा संपादकीय डेस्क' : 'Safarnama Editorial Desk'}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#C2410C]" />
                {isHi ? 'सर्वोत्तम समय:' : 'Best time:'}{' '}
                <strong className="text-[#111110]">
                  {dest.bestSeasonLabel || (isHi ? 'वर्ष भर' : 'Year-round')}
                </strong>
              </span>
              <span>·</span>
              <span>
                {dest.suggestedDaysMin}–{dest.suggestedDaysMax} {isHi ? 'दिन सुझावित' : 'days ideal'}
              </span>
              {placeWikiUrl ? (
                <>
                  <span>·</span>
                  <a
                    href={placeWikiUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#111110] hover:text-[#C2410C]"
                  >
                    <span>Wikipedia</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </>
              ) : null}
            </div>
          </header>

          {/* Hero Photograph */}
          <figure className="mt-8 overflow-hidden rounded-[28px] bg-[#F5F5F3]">
            <div className="aspect-[16/9] overflow-hidden">
              <SafeEditorialImage
                src={dest.heroImageUrl}
                alt={dest.heroAltText || dest.name}
                priority
              />
            </div>
            <figcaption className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-[11px] text-[#8A8984]">
              <span>
                {dest.name}, {stateLabel}
              </span>
              <span className="font-mono tabular-nums">
                {dest.coordinates.lat.toFixed(4)}° N, {dest.coordinates.lng.toFixed(4)}° E
              </span>
            </figcaption>
          </figure>
        </div>

        {/* Long-Form Magazine Reading Body */}
        <div className="mx-auto mt-14 max-w-3xl space-y-12">
          {/* Why Go */}
          <section className="space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111110]">
              {isHi ? `${dest.name} क्यों जाएँ?` : `Why Visit ${dest.name}`}
            </h2>
            <p className="text-[17px] leading-[1.85] text-[#2A2926] first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-5xl first-letter:font-bold first-letter:leading-none first-letter:text-[#C2410C]">
              {dest.overview}
            </p>
            <p className="text-[16px] leading-[1.85] text-[#5E5D58]">
              {isHi
                ? `${dest.name} की यात्रा की योजना सामान्यतः ${dest.suggestedDaysMin} से ${dest.suggestedDaysMax} दिनों के लिए उपयुक्त रहती है। सर्वोत्तम अनुभव हेतु ${dest.bestSeasonLabel || 'अनुकूल मौसम'} में भ्रमण करें।`
                : `Most travellers find ${dest.suggestedDaysMin} to ${dest.suggestedDaysMax} days gives ${dest.name} the breathing room it deserves—leaving time for slow mornings, golden-hour monument or nature light, and relaxed local meals. Plan your window around ${dest.bestSeasonLabel || 'favourable seasonal weather'} for the clearest skies and easiest roads.`}
            </p>
          </section>

          {/* Historical Story */}
          {dest.historySummary ? (
            <section className="space-y-4 border-t border-[#EAEAE6] pt-10">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111110]">
                {isHi ? 'इतिहास और सांस्कृतिक कहानी' : 'The Story & Heritage Behind It'}
              </h2>
              <p className="text-[16px] leading-[1.85] text-[#2A2926]">{dest.historySummary}</p>
            </section>
          ) : null}

          {/* Highlights You Shouldn't Miss */}
          {dest.attractions.length > 0 ? (
            <section className="space-y-6 border-t border-[#EAEAE6] pt-10">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111110]">
                {isHi ? 'प्रमुख आकर्षण जो बिल्कुल न छोड़ें' : 'Highlights You Shouldn’t Miss'}
              </h2>
              <div className="divide-y divide-[#EAEAE6]">
                {dest.attractions.map((attr, idx) => (
                  <div key={attr.slug} className="flex gap-4 py-5 first:pt-1">
                    <span className="mt-1 font-mono text-xs font-semibold text-[#C2410C] tabular-nums">
                      0{idx + 1}
                    </span>
                    <div className="space-y-1.5">
                      <h3 className="text-lg font-bold text-[#111110]">{attr.name}</h3>
                      <p className="text-[15px] leading-relaxed text-[#5E5D58]">{attr.summary}</p>
                      <p className="font-mono text-[11px] text-[#8A8984]">
                        {attr.suggestedDurationMinutes
                          ? `~${attr.suggestedDurationMinutes} min · `
                          : ''}
                        {attr.coordinates.lat.toFixed(4)}° N, {attr.coordinates.lng.toFixed(4)}° E
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* On the Plate — Real Veg & Non-Veg State Pairing */}
          {stateFood ? (
            <section className="space-y-5 border-t border-[#EAEAE6] pt-10">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Utensils className="h-5 w-5 text-[#C2410C]" />
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111110]">
                    {isHi ? `थाली में क्या आज़माएँ (${stateLabel})` : `What to Eat in ${stateLabel}`}
                  </h2>
                </div>
                <Link
                  href={`/${locale}/food`}
                  className="text-xs font-semibold text-[#C2410C] hover:underline whitespace-nowrap"
                >
                  {isHi ? 'पूरा व्यंजन एटलस →' : 'Full Food Atlas →'}
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="overflow-hidden rounded-2xl bg-[#F5F5F3]">
                  <div className="aspect-[16/10] overflow-hidden">
                    <SafeEditorialImage
                      src={`/images/food/${stateFood.stateCode.toLowerCase()}-veg.jpg`}
                      alt={isHi ? stateFood.veg.nameHi : stateFood.veg.nameEn}
                    />
                  </div>
                  <div className="p-4 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#15803D]">
                      {isHi ? '● शाकाहारी' : '● Must-Try Veg'}
                    </span>
                    <h3 className="text-base font-bold text-[#111110]">
                      {isHi ? stateFood.veg.nameHi : stateFood.veg.nameEn}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#5E5D58]">
                      {isHi ? stateFood.veg.descHi : stateFood.veg.descEn}
                    </p>
                    {vegWikiUrl ? (
                      <a
                        href={vegWikiUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 pt-2 text-[11px] font-semibold text-[#111110] hover:text-[#C2410C]"
                      >
                        <span>Wikipedia</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl bg-[#F5F5F3]">
                  <div className="aspect-[16/10] overflow-hidden">
                    <SafeEditorialImage
                      src={`/images/food/${stateFood.stateCode.toLowerCase()}-nonveg.jpg`}
                      alt={isHi ? stateFood.nonVeg.nameHi : stateFood.nonVeg.nameEn}
                    />
                  </div>
                  <div className="p-4 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#B91C1C]">
                      {isHi ? '● मांसाहारी' : '● Must-Try Non-Veg'}
                    </span>
                    <h3 className="text-base font-bold text-[#111110]">
                      {isHi ? stateFood.nonVeg.nameHi : stateFood.nonVeg.nameEn}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#5E5D58]">
                      {isHi ? stateFood.nonVeg.descHi : stateFood.nonVeg.descEn}
                    </p>
                    {nonVegWikiUrl ? (
                      <a
                        href={nonVegWikiUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 pt-2 text-[11px] font-semibold text-[#111110] hover:text-[#C2410C]"
                      >
                        <span>Wikipedia</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            </section>
          ) : null}

          {/* Practical Notes: Getting There, Etiquette & Budget */}
          <section className="space-y-6 border-t border-[#EAEAE6] pt-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111110]">
              {isHi ? 'कैसे पहुँचें और व्यावहारिक सुझाव' : 'Getting There & Good to Know'}
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#F5F5F3] p-5 space-y-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111110]">
                  <Train className="h-3.5 w-3.5 text-[#C2410C]" />
                  {isHi ? 'रेल एवं हवाई संपर्क' : 'Access & Hubs'}
                </p>
                <p className="text-xs leading-relaxed text-[#5E5D58]">
                  {dest.gettingThere ||
                    `${dest.nearestRailwayStation || '—'} · ${dest.nearestAirport || '—'}`}
                </p>
                <p className="pt-1 text-[11px] font-medium text-[#111110]">
                  Rail: {dest.nearestRailwayStation || '—'}
                </p>
                <p className="text-[11px] font-medium text-[#111110]">
                  Airport: {dest.nearestAirport || '—'}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F5F5F3] p-5 space-y-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111110]">
                  <Compass className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  {isHi ? 'शिष्टाचार एवं सावधानी' : 'Etiquette & Safety'}
                </p>
                {dest.localEtiquette ? (
                  <p className="text-xs leading-relaxed text-[#5E5D58]">{dest.localEtiquette}</p>
                ) : null}
                {dest.safetyNote ? (
                  <p className="pt-1 text-xs leading-relaxed text-[#111110]">{dest.safetyNote}</p>
                ) : null}
              </div>
            </div>

            {dest.dailyBudgetBenchmarksInr ? (
              <div className="rounded-3xl bg-[#111110] p-6 text-white space-y-4">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-white/60">
                  {isHi ? 'दैनिक बजट मानक (प्रति व्यक्ति)' : 'Indicative Daily Spend (Per Person)'}
                </p>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-[11px] text-white/60">{isHi ? 'बजट' : 'Budget'}</p>
                    <p className="mt-1 font-mono text-lg font-bold tabular-nums">
                      {formatInr(dest.dailyBudgetBenchmarksInr.budget, locale)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-white/60">{isHi ? 'मध्यम' : 'Mid-range'}</p>
                    <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#FB923C]">
                      {formatInr(dest.dailyBudgetBenchmarksInr.midrange, locale)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-white/60">{isHi ? 'आराम' : 'Comfort'}</p>
                    <p className="mt-1 font-mono text-lg font-bold tabular-nums">
                      {formatInr(dest.dailyBudgetBenchmarksInr.comfort, locale)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Link
                    href={`/${locale}/planner?dest=${dest.slug}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#111110] hover:bg-white/90"
                  >
                    <Route className="h-3.5 w-3.5" />
                    {isHi ? 'यात्रा योजना बनाएं' : 'Plan This Trip'}
                  </Link>
                  <Link
                    href={`/${locale}/calculator`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-4 text-xs font-semibold text-white ring-1 ring-white/20 hover:bg-white/25"
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    {isHi ? 'खर्च कैलकुलेटर' : 'Cost Calculator'}
                  </Link>
                  <Link
                    href={`/${locale}/map?dest=${dest.slug}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-4 text-xs font-semibold text-white ring-1 ring-white/20 hover:bg-white/25"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    {isHi ? 'मानचित्र पर देखें' : 'View on Map'}
                  </Link>
                </div>
              </div>
            ) : null}
          </section>
        </div>

        {/* Related Stories */}
        {relatedStories.length > 0 ? (
          <section className="mx-auto mt-20 max-w-5xl border-t border-[#EAEAE6] pt-14">
            <h2 className="text-3xl font-bold tracking-[-0.03em] text-[#111110]">
              {isHi ? 'आसपास के अन्य लेख' : 'Keep Reading Nearby'}
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {relatedStories.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/${locale}/articles/${rel.slug}`}
                  className="group space-y-3"
                >
                  <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-[#F5F5F3]">
                    <SafeEditorialImage
                      src={rel.heroImageUrl}
                      alt={rel.name}
                      className="motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.04]"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-[#8A8984]">
                      {isHi ? rel.stateNameHi : rel.stateNameEn} · {rel.primaryCategorySlug}
                    </p>
                    <h3 className="mt-0.5 flex items-center justify-between gap-2 text-base font-bold text-[#111110] group-hover:text-[#C2410C]">
                      <span>{rel.name}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </Container>
    </article>
  );
}
