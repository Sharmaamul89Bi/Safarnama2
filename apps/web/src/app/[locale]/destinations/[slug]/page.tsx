import { formatInr, type DestinationSummaryDto } from '@safarnama/shared-types';
import {
  ArrowLeft,
  ArrowUpRight,
  Box,
  Calendar,
  Compass,
  Info,
  MapPin,
  Route,
  ShieldAlert,
  Train,
  Utensils,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DestinationCard } from '@/components/editorial/DestinationCard';
import { DestinationShareButton } from '@/components/editorial/DestinationShareButton';
import { SafeEditorialImage } from '@/components/editorial/SafeEditorialImage';
import { Container } from '@/components/ui/Container';
import { createServerApiClient } from '@/lib/server-api';
import { resolveLocale, WEB_COPY } from '@/lib/i18n';
import { getPlaceWikipediaUrl } from '@/lib/wikipedia';

export const dynamic = 'force-dynamic';

const MONTH_NAMES_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_NAMES_HI = ['जन', 'फ़र', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अग', 'सितं', 'अक्टू', 'नवं', 'दिसं'];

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
    if (!res.success) {
      return { title: `Destination | ${WEB_COPY[locale].brand}` };
    }
    const d = res.data;
    return {
      title: d.seo.title || `${d.name} | ${WEB_COPY[locale].brand}`,
      description: d.seo.description || d.tagline,
      alternates: {
        languages: {
          en: `/en/destinations/${d.slug}`,
          hi: `/hi/destinations/${d.slug}`,
        },
      },
      openGraph: {
        title: d.seo.title || d.name,
        description: d.tagline,
        images: d.heroImageUrl ? [{ url: d.heroImageUrl, alt: d.heroAltText || d.name }] : [],
      },
    };
  } catch {
    return { title: `Destination | ${WEB_COPY[locale].brand}` };
  }
}

export default async function DestinationDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  const locale = resolveLocale(rawLocale);
  const copy = WEB_COPY[locale].destinationDetail;

  const api = createServerApiClient();
  let detailRes;
  try {
    detailRes = await api.getDestinationBySlug(slug, locale);
  } catch {
    notFound();
  }

  if (!detailRes || !detailRes.success) {
    notFound();
  }

  const dest = detailRes.data;

  const nearbyRes = await api
    .getNearbyDestinations({
      lat: dest.coordinates.lat,
      lng: dest.coordinates.lng,
      radiusKm: 1500,
      limit: 3,
      locale,
      excludeSlug: dest.slug,
    })
    .catch(() => null);
  const nearby: DestinationSummaryDto[] =
    nearbyRes && nearbyRes.success ? nearbyRes.data : [];

  const monthNames = locale === 'hi' ? MONTH_NAMES_HI : MONTH_NAMES_EN;
  const stateLabel = locale === 'hi' ? dest.stateNameHi : dest.stateNameEn;
  const placeWikiUrl = getPlaceWikipediaUrl(dest.slug);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TouristDestination',
    name: dest.name,
    description: dest.overview,
    url: `/${locale}/destinations/${dest.slug}`,
    geo: {
      '@type': 'GeoCoordinates',
      latitude: dest.coordinates.lat,
      longitude: dest.coordinates.lng,
    },
    containedInPlace: {
      '@type': 'AdministrativeArea',
      name: stateLabel,
    },
  };

  return (
    <article className="pb-16">
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      {/* Full-bleed Rounded Hero Banner */}
      <Container className="pt-5 sm:pt-6">
        <div className="relative flex min-h-[440px] lg:min-h-[520px] flex-col justify-between overflow-hidden rounded-[28px] bg-[#111110]">
          <div className="absolute inset-0">
            <SafeEditorialImage
              src={dest.heroImageUrl}
              alt={dest.heroAltText || dest.name}
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/25" />
          </div>

          <div className="relative z-10 flex items-center justify-between gap-4 p-6 sm:p-10">
            <Link
              href={`/${locale}/destinations`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-4 text-xs font-medium text-white backdrop-blur-md ring-1 ring-white/20 transition-colors hover:bg-white/25"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {WEB_COPY[locale].nav.destinations}
            </Link>

            <span className="inline-flex rounded-full bg-white/15 px-3.5 py-1 text-xs font-medium capitalize text-white backdrop-blur-md ring-1 ring-white/20">
              {dest.primaryCategorySlug}
            </span>
          </div>

          <div className="relative z-10 p-6 sm:p-10 lg:p-12">
            <div className="max-w-3xl space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-white/75">
                {stateLabel} · {dest.regionNameEn || dest.stateCode}
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.03] tracking-[-0.035em] text-white">
                {dest.name}
              </h1>

              <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-white/80">
                {dest.tagline}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <Link
                  href={`/${locale}/planner?dest=${dest.slug}`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-white px-5 text-xs font-semibold text-[#111110] transition-colors hover:bg-[#F5F5F3]"
                >
                  <Route className="h-3.5 w-3.5" />
                  {copy.addToPlanner}
                </Link>

                <Link
                  href={`/${locale}/map?dest=${dest.slug}`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-white/15 px-5 text-xs font-semibold text-white backdrop-blur-md ring-1 ring-white/25 transition-colors hover:bg-white/25"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  {copy.viewOnMap}
                </Link>

                <Link
                  href={`/${locale}/articles/${dest.slug}`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-white/15 px-5 text-xs font-semibold text-white backdrop-blur-md ring-1 ring-white/25 transition-colors hover:bg-white/25"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  {locale === 'hi' ? 'यात्रा लेख पढ़ें' : 'Read Story'}
                </Link>

                {placeWikiUrl ? (
                  <a
                    href={placeWikiUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-white/15 px-5 text-xs font-semibold text-white backdrop-blur-md ring-1 ring-white/25 transition-colors hover:bg-white/25"
                  >
                    <span>Wikipedia</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                ) : null}

                <DestinationShareButton
                  label={copy.shareLink}
                  copiedLabel={copy.copiedLink}
                  className="h-10 bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-md hover:bg-white/25"
                />
              </div>
            </div>
          </div>
        </div>

        {dest.translationFallback ? (
          <p className="mt-4 rounded-2xl bg-[#F5F5F3] px-5 py-3 text-xs text-[#5E5D58]">
            {copy.translationFallbackNotice}
          </p>
        ) : null}

        {/* Minimal Logistics Ledger */}
        <div className="grid grid-cols-2 lg:grid-cols-5 border-b border-[#EAEAE6] py-8 gap-y-5">
          <div className="pr-4 lg:border-r lg:border-[#EAEAE6]">
            <p className="text-[11px] font-medium text-[#8A8984]">{copy.durationLabel}</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-[#111110]">
              {dest.suggestedDaysMin}–{dest.suggestedDaysMax} {locale === 'hi' ? 'दिन' : 'Days'}
            </p>
          </div>
          <div className="lg:px-6 lg:border-r lg:border-[#EAEAE6]">
            <p className="text-[11px] font-medium text-[#8A8984]">{copy.coordinatesLabel}</p>
            <p className="mt-1 font-mono text-xs font-medium tabular-nums text-[#111110]">
              {dest.coordinates.lat.toFixed(4)}° N, {dest.coordinates.lng.toFixed(4)}° E
            </p>
          </div>
          <div className="pr-4 lg:px-6 lg:border-r lg:border-[#EAEAE6]">
            <p className="text-[11px] font-medium text-[#8A8984]">{copy.elevationLabel}</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-[#111110]">
              {dest.elevationMeters !== null ? `${dest.elevationMeters} m` : '—'}
            </p>
          </div>
          <div className="lg:px-6 lg:border-r lg:border-[#EAEAE6]">
            <p className="text-[11px] font-medium text-[#8A8984]">{copy.railLabel}</p>
            <p className="mt-1 text-xs font-semibold text-[#111110]">
              {dest.nearestRailwayStation || '—'}
            </p>
          </div>
          <div className="col-span-2 lg:col-span-1 lg:pl-6">
            <p className="text-[11px] font-medium text-[#8A8984]">{copy.airportLabel}</p>
            <p className="mt-1 text-xs font-semibold text-[#111110]">
              {dest.nearestAirport || '—'}
            </p>
          </div>
        </div>

        {/* Main 2-column Editorial Layout */}
        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Narrative Column */}
          <div className="lg:col-span-8 space-y-14">
            <section aria-labelledby="overview-heading" className="space-y-4">
              <h2 id="overview-heading" className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111110]">
                {copy.overviewTitle}
              </h2>
              <p className="text-base sm:text-[17px] leading-[1.75] text-[#2F2E2B]">
                {dest.overview}
              </p>
            </section>

            {dest.historySummary ? (
              <section
                aria-labelledby="history-heading"
                className="space-y-4 border-t border-[#EAEAE6] pt-10"
              >
                <h2 id="history-heading" className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111110]">
                  {copy.historyTitle}
                </h2>
                <p className="text-[15px] leading-[1.75] text-[#5E5D58]">
                  {dest.historySummary}
                </p>
              </section>
            ) : null}

            {/* Major Attractions */}
            <section
              aria-labelledby="attractions-heading"
              className="space-y-6 border-t border-[#EAEAE6] pt-10"
            >
              <h2 id="attractions-heading" className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111110]">
                {copy.attractionsTitle}
              </h2>

              <div className="flex items-start gap-3 rounded-2xl bg-[#F5F5F3] p-4 text-xs leading-relaxed text-[#5E5D58]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C2410C]" />
                <div className="space-y-1">
                  <p>{copy.unverifiedFeeNotice}</p>
                  <p>{copy.unverifiedHoursNotice}</p>
                </div>
              </div>

              <div className="divide-y divide-[#EAEAE6]">
                {dest.attractions.map((attr, idx) => (
                  <div key={attr.slug} className="py-6 first:pt-2">
                    <div className="flex items-start gap-4">
                      <span className="mt-1 font-mono text-xs tabular-nums text-[#8A8984]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="space-y-2">
                        <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#8A8984]">
                          {attr.attractionKind.replace(/_/g, ' ')}
                          {attr.suggestedDurationMinutes
                            ? ` · ~${attr.suggestedDurationMinutes} min`
                            : ''}
                        </p>
                        <h3 className="text-xl font-bold tracking-[-0.02em] text-[#111110]">
                          {attr.name}
                        </h3>
                        <p className="text-sm leading-relaxed text-[#5E5D58]">{attr.summary}</p>
                        <p className="pt-1 font-mono text-[11px] text-[#8A8984]">
                          {attr.coordinates.lat.toFixed(4)}° N, {attr.coordinates.lng.toFixed(4)}° E ·{' '}
                          {attr.entryFeeVerified && attr.entryFeeIndianInr !== null
                            ? `${formatInr(attr.entryFeeIndianInr, locale)}`
                            : locale === 'hi'
                              ? 'प्रवेश शुल्क आधिकारिक पोर्टल पर सत्यापित करें'
                              : 'Entry fee: Verify on official portal'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Cultural Experiences */}
            {dest.experiences.length > 0 ? (
              <section
                aria-labelledby="experiences-heading"
                className="space-y-6 border-t border-[#EAEAE6] pt-10"
              >
                <h2 id="experiences-heading" className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111110]">
                  {copy.experiencesTitle}
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {dest.experiences.map((exp) => (
                    <div
                      key={exp.slug}
                      className="rounded-2xl bg-[#F5F5F3] p-6 space-y-2"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#C2410C]">
                        {exp.experienceKind.replace(/_/g, ' ')}
                        {exp.durationMinutes ? ` · ${exp.durationMinutes} min` : ''}
                      </p>
                      <h3 className="text-lg font-bold tracking-[-0.02em] text-[#111110]">
                        {exp.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-[#5E5D58]">{exp.description}</p>
                      {exp.safetyGuidance ? (
                        <p className="pt-1 text-[11px] font-medium text-[#111110]">
                          {exp.safetyGuidance}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Food & Festivals */}
            <div className="grid grid-cols-1 gap-8 border-t border-[#EAEAE6] pt-10 md:grid-cols-2">
              {dest.cuisines.length > 0 ? (
                <section aria-labelledby="food-heading" className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Utensils className="h-4 w-4 text-[#C2410C]" />
                    <h2 id="food-heading" className="text-xl font-bold tracking-[-0.02em] text-[#111110]">
                      {copy.foodTitle}
                    </h2>
                  </div>
                  <div className="divide-y divide-[#EAEAE6]">
                    {dest.cuisines.map((c) => (
                      <div key={c.slug} className="py-4 first:pt-1 space-y-1">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8A8984]">
                          {c.courseType} · {c.dietaryClassification}
                        </p>
                        <h3 className="text-base font-bold text-[#111110]">{c.dishName}</h3>
                        <p className="text-xs leading-relaxed text-[#5E5D58]">{c.description}</p>
                        {c.whereCommonlyFound ? (
                          <p className="text-[11px] font-medium text-[#111110]">
                            {c.whereCommonlyFound}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              {dest.festivals.length > 0 ? (
                <section aria-labelledby="festivals-heading" className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-[#1D4ED8]" />
                    <h2 id="festivals-heading" className="text-xl font-bold tracking-[-0.02em] text-[#111110]">
                      {copy.festivalsTitle}
                    </h2>
                  </div>
                  <div className="divide-y divide-[#EAEAE6]">
                    {dest.festivals.map((f) => (
                      <div key={f.slug} className="py-4 first:pt-1 space-y-1">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8A8984]">
                          {f.typicalMonths.map((m) => monthNames[m - 1] ?? m).join(' / ')}
                        </p>
                        <h3 className="text-base font-bold text-[#111110]">{f.name}</h3>
                        <p className="text-xs leading-relaxed text-[#5E5D58]">{f.significance}</p>
                        {f.visitorEtiquette ? (
                          <p className="text-[11px] font-medium text-[#111110]">
                            {f.visitorEtiquette}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          </div>

          {/* Right Sticky Reference Sidebar */}
          <aside className="lg:col-span-4 space-y-5">
            {/* Dark Virtual 3D & AR Promo */}
            <section
              id="virtual-preview"
              className="rounded-3xl bg-[#111110] p-6 text-white space-y-4"
            >
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/85">
                <Box className="h-3.5 w-3.5 text-[#93C5FD]" />
                <span>
                  {dest.hasVirtual3D
                    ? locale === 'hi'
                      ? '360° दृश्य उपलब्ध'
                      : '360° Panorama Live'
                    : locale === 'hi'
                      ? 'विरासत संग्रह'
                      : 'Panorama Studio'}
                </span>
              </div>
              <h2 className="text-xl font-bold tracking-[-0.02em]">{copy.virtualTitle}</h2>
              <p className="text-xs leading-relaxed text-white/70">{copy.virtualDesc}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href={`/${locale}/virtual?scene=${encodeURIComponent(dest.slug)}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#111110] transition-colors hover:bg-[#F5F5F3]"
                >
                  <Compass className="h-3.5 w-3.5" />
                  {locale === 'hi' ? '360° दृश्य देखें' : 'Open 360° Explorer'}
                </Link>
              </div>
            </section>

            {/* Travel Info / Etiquette / Safety */}
            <section className="rounded-3xl bg-[#F5F5F3] p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Train className="h-4 w-4 text-[#C2410C]" />
                <h2 className="text-lg font-bold tracking-[-0.02em] text-[#111110]">
                  {copy.travelInfoTitle}
                </h2>
              </div>

              {dest.gettingThere ? (
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8A8984]">
                    {locale === 'hi' ? 'कैसे पहुँचें' : 'Getting There'}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#111110]">{dest.gettingThere}</p>
                </div>
              ) : null}

              {dest.localEtiquette ? (
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8A8984]">
                    {locale === 'hi' ? 'स्थानीय शिष्टाचार' : 'Local Etiquette'}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#111110]">{dest.localEtiquette}</p>
                </div>
              ) : null}

              {dest.accessibilityInfo ? (
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8A8984]">
                    {locale === 'hi' ? 'सुगम्यता' : 'Accessibility Notes'}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#111110]">
                    {dest.accessibilityInfo}
                  </p>
                </div>
              ) : null}

              {dest.safetyNote ? (
                <div className="rounded-2xl bg-white p-4 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-[#C2410C]">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>{locale === 'hi' ? 'यात्रा सावधानी' : 'Visitor Safety'}</span>
                  </div>
                  <p className="mt-1 leading-relaxed text-[#5E5D58]">{dest.safetyNote}</p>
                </div>
              ) : null}
            </section>

            {/* Indicative Daily INR Benchmarks */}
            {dest.dailyBudgetBenchmarksInr ? (
              <section className="rounded-3xl bg-[#F5F5F3] p-6 space-y-4">
                <h2 className="text-lg font-bold tracking-[-0.02em] text-[#111110]">
                  {copy.budgetTitle}
                </h2>
                <div className="space-y-3.5 text-xs">
                  {[
                    {
                      label: locale === 'hi' ? 'किफ़ायती' : 'Budget',
                      value: dest.dailyBudgetBenchmarksInr.budget,
                      pct: Math.min(
                        100,
                        Math.round(
                          (dest.dailyBudgetBenchmarksInr.budget /
                            Math.max(dest.dailyBudgetBenchmarksInr.comfort, 1)) *
                            100,
                        ),
                      ),
                    },
                    {
                      label: locale === 'hi' ? 'मध्यम' : 'Mid-range',
                      value: dest.dailyBudgetBenchmarksInr.midrange,
                      pct: Math.min(
                        100,
                        Math.round(
                          (dest.dailyBudgetBenchmarksInr.midrange /
                            Math.max(dest.dailyBudgetBenchmarksInr.comfort, 1)) *
                            100,
                        ),
                      ),
                    },
                    {
                      label: locale === 'hi' ? 'आरामदायक' : 'Comfort',
                      value: dest.dailyBudgetBenchmarksInr.comfort,
                      pct: 100,
                    },
                  ].map((row) => (
                    <div key={row.label} className="space-y-1.5">
                      <div className="flex justify-between">
                        <span className="font-medium text-[#5E5D58]">{row.label}</span>
                        <span className="font-mono font-semibold tabular-nums text-[#111110]">
                          {formatInr(row.value, locale)} / day
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white">
                        <div
                          className="h-full rounded-full bg-[#111110]"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] leading-relaxed text-[#8A8984]">
                  {dest.dailyBudgetBenchmarksInr.note}
                </p>
              </section>
            ) : null}

            {/* Seasonal Windows */}
            {dest.seasonalWindows.length > 0 ? (
              <section className="rounded-3xl bg-[#F5F5F3] p-6 space-y-3">
                <h2 className="text-lg font-bold tracking-[-0.02em] text-[#111110]">
                  {copy.seasonalTitle}
                </h2>
                <div className="divide-y divide-black/[0.06]">
                  {dest.seasonalWindows.map((win, idx) => (
                    <div key={idx} className="py-3 first:pt-1 last:pb-0 text-xs">
                      <p className="font-semibold text-[#C2410C]">
                        {monthNames[win.month_start - 1]} – {monthNames[win.month_end - 1]} ·{' '}
                        <span className="capitalize">
                          {win.suitability.replace(/_/g, ' ')}
                        </span>
                      </p>
                      <p className="mt-1 leading-relaxed text-[#5E5D58]">
                        {locale === 'hi' ? win.summary_hi : win.summary_en}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Related Circuits */}
            {dest.relatedDestinations.length > 0 ? (
              <section className="rounded-3xl bg-[#F5F5F3] p-6 space-y-3">
                <h2 className="text-lg font-bold tracking-[-0.02em] text-[#111110]">
                  {copy.relatedTitle}
                </h2>
                <div className="space-y-2">
                  {dest.relatedDestinations.map((rel) => (
                    <Link
                      key={rel.slug}
                      href={`/${locale}/destinations/${rel.slug}`}
                      className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 text-xs transition-shadow hover:shadow-sm"
                    >
                      <span className="font-semibold text-[#111110]">{rel.name}</span>
                      <span className="flex items-center gap-1 font-mono text-[#8A8984]">
                        {rel.approx_distance_km ? `~${rel.approx_distance_km} km` : ''}
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#111110]" />
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Provenance */}
            <section className="rounded-3xl border border-[#EAEAE6] p-6 space-y-2 text-xs text-[#8A8984]">
              <div className="flex items-center gap-1.5 font-semibold text-[#111110]">
                <Compass className="h-3.5 w-3.5" />
                <span>{copy.sourcesTitle}</span>
              </div>
              {dest.media.map((m, i) => (
                <p key={i}>
                  Media: {m.creator_attribution} · {m.license_code}
                </p>
              ))}
              {dest.sources.map((s, i) => (
                <p key={i}>
                  {s.title} — {s.publisher} ({s.reliability_tier})
                </p>
              ))}
            </section>
          </aside>
        </div>

        {/* Nearby Destinations Section */}
        {nearby.length > 0 ? (
          <section className="mt-20 border-t border-[#EAEAE6] pt-14">
            <h2 className="text-3xl font-bold tracking-[-0.03em] text-[#111110]">
              {copy.nearbyTitle}
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-3">
              {nearby.map((item) => (
                <DestinationCard key={item.slug} destination={item} locale={locale} />
              ))}
            </div>
          </section>
        ) : null}
      </Container>
    </article>
  );
}
