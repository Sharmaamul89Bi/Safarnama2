import type {
  DestinationSummaryDto,
  Locale,
  StateSummaryDto,
  TourismCategoryDto,
} from '@safarnama/shared-types';
import {
  ArrowUpRight,
  BookOpen,
  Calculator,
  Compass,
  MapPin,
  Navigation,
  Route,
  Sparkles,
  Utensils,
} from 'lucide-react';
import Link from 'next/link';
import { DestinationCard } from '@/components/editorial/DestinationCard';
import { HeroSearchAutocomplete } from '@/components/editorial/HeroSearchAutocomplete';
import { NearbyTripFinder } from '@/components/editorial/NearbyTripFinder';
import { SafeEditorialImage } from '@/components/editorial/SafeEditorialImage';
import { VisualDiscoveryAtlas } from '@/components/editorial/VisualDiscoveryAtlas';
import { Container } from '@/components/ui/Container';
import { createServerApiClient } from '@/lib/server-api';
import { getInternalApiUrl } from '@/lib/env';
import { resolveLocale, WEB_COPY } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

const PANORAMA_PREVIEWS: Record<string, string> = {
  hampi: '/images/panoramas/hampi-360.jpg',
  konark: '/images/panoramas/konark-360.jpg',
  ladakh: '/images/panoramas/ladakh-360.jpg',
  'leh-ladakh': '/images/panoramas/ladakh-360.jpg',
};

const CURATED_JOURNEYS = [
  {
    id: 'royal-ganga',
    titleEn: 'Royal Rajasthan & Sacred Ganga Arc',
    titleHi: 'राजसी राजस्थान एवं पवित्र गंगा परिपथ',
    daysLabelEn: '5 Days · Heritage & Spiritual',
    daysLabelHi: '5 दिन · धरोहर एवं आध्यात्मिक',
    routeEn: 'New Delhi → Jaipur → Varanasi',
    routeHi: 'नई दिल्ली → जयपुर → वाराणसी',
    summaryEn:
      'Pair Kachwaha-era Jaipur astronomical observatories and crafts with Varanasi riverfront ghats and Sarnath.',
    summaryHi:
      'जयपुर की खगोलीय वेधशाला व शिल्प परंपरा को वाराणसी के घाटों और सारनाथ की धरोहर से जोड़ें।',
    presetSlug: 'royal-ganga',
  },
  {
    id: 'deccan-backwaters',
    titleEn: 'Deccan Boulders to Malabar Backwaters',
    titleHi: 'दक्कन प्रस्तर धरोहर से मालाबार बैकवाटर्स',
    daysLabelEn: '6 Days · Heritage & Eco-Tourism',
    daysLabelHi: '6 दिन · धरोहर एवं इको-पर्यटन',
    routeEn: 'Bengaluru → Hampi → Alappuzha Backwaters',
    routeHi: 'बेंगलुरु → हम्पी → अलप्पुझा बैकवाटर्स',
    summaryEn:
      'Contrast Vijayanagara granite temple architecture with Kuttanad canals, public ferries, and coastal cuisine.',
    summaryHi:
      'विजयनगर की ग्रेनाइट वास्तुकला के साथ कुट्टनाड की शांत नहरों और केरल भोजन का अनुभव करें।',
    presetSlug: 'deccan-backwaters',
  },
  {
    id: 'eastern-monsoon-sun',
    titleEn: 'Kalinga Coast & Khasi Living Bridges',
    titleHi: 'कलिंग तट एवं खासी जीवित जड़ पुल',
    daysLabelEn: '5 Days · Hidden Gems & Crafts',
    daysLabelHi: '5 दिन · अनछुए रत्न एवं शिल्प',
    routeEn: 'Kolkata → Konark → Cherrapunji (Sohra)',
    routeHi: 'कोलकाता → कोणार्क → चेरापूंजी (सोहरा)',
    summaryEn:
      'Discover 13th-century Odisha sandstone temple sculpture and Meghalaya’s community-woven Ficus bridges.',
    summaryHi:
      '13वीं शताब्दी के ओडिशा सूर्य मंदिर और मेघालय के जीवित रबर-अंजीर पुलों की यात्रा।',
    presetSlug: 'eastern-gems',
  },
] as const;

async function fetchHomeData(locale: Locale) {
  const api = createServerApiClient();
  const [destRes, statesRes, catRes, regionRes] = await Promise.allSettled([
    api.getDestinations({ locale, limit: 150 }),
    api.getStates({ limit: 50 }),
    api.getCategories(),
    fetch(`${getInternalApiUrl()}/api/v1/regions`, {
      cache: 'no-store',
    }).then((r) => r.json()),
  ]);

  const destinations: DestinationSummaryDto[] =
    destRes.status === 'fulfilled' && destRes.value.success ? destRes.value.data.items : [];
  const states: StateSummaryDto[] =
    statesRes.status === 'fulfilled' && statesRes.value.success ? statesRes.value.data.items : [];
  const categories: TourismCategoryDto[] =
    catRes.status === 'fulfilled' && catRes.value.success ? catRes.value.data : [];
  const regions: Array<{ slug: string; nameEn: string; nameHi: string }> =
    regionRes.status === 'fulfilled' && regionRes.value?.success ? regionRes.value.data : [];

  return { destinations, states, categories, regions };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = resolveLocale(rawLocale);
  const isHi = locale === 'hi';
  const copy = WEB_COPY[locale];

  const { destinations, states, categories, regions } = await fetchHomeData(locale);

  const hiddenGems = destinations.filter((d) => d.isHiddenGem).slice(0, 4);
  const virtualReady = destinations.filter((d) => d.hasVirtual3D);

  const intentCards = [
    {
      href: '#nearby-trip-finder',
      icon: Navigation,
      tint: 'bg-[#FFF1EC] text-[#C2410C]',
      title: isHi ? 'नज़दीकी यात्रा खोजें' : 'Trips Near My City',
      desc: isHi
        ? 'जैसे इंदौर से 250 किमी के भीतर 6 दिन'
        : 'Pick any city, radius & days (e.g. Indore · 250 km)',
    },
    {
      href: `/${locale}/map`,
      icon: MapPin,
      tint: 'bg-[#ECFDF5] text-[#15803D]',
      title: isHi ? 'मेरा भारत मानचित्र' : 'Track My India Map',
      desc: isHi
        ? 'देखे गए और आगामी स्थान चिह्नित करें'
        : `Mark visited & wishlist across ${destinations.length} places`,
    },
    {
      href: `/${locale}/calculator`,
      icon: Calculator,
      tint: 'bg-[#EFF6FF] text-[#1D4ED8]',
      title: isHi ? 'बजट व मुद्रा कैलकुलेटर' : 'Calculate Trip Cost',
      desc: isHi
        ? 'लाइव INR/USD दरों के साथ कुल खर्च'
        : 'Real destination costs + live FX rates',
    },
    {
      href: `/${locale}/food`,
      icon: Utensils,
      tint: 'bg-[#FEF9C3] text-[#A16207]',
      title: isHi ? 'वेज व नॉन-वेज व्यंजन' : 'Eat Like a Local',
      desc: isHi
        ? 'सभी 36 राज्यों व UT के प्रसिद्ध व्यंजन'
        : 'Iconic Veg & Non-Veg dishes in 36 states',
    },
  ];

  return (
    <div className="space-y-4">
      {/* 1. Full-Bleed Hero */}
      <Container className="pt-5 sm:pt-6">
        <section className="relative flex min-h-[500px] lg:min-h-[560px] flex-col justify-between overflow-hidden rounded-[28px] bg-[#111110]">
          <div className="absolute inset-0">
            <SafeEditorialImage
              src="/images/hero_hampi_heritage_1798546108101.jpg"
              alt={copy.hero.featuredCaption}
              priority
              className="object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/38 to-black/22" />
          </div>

          <div className="relative z-10 flex items-center justify-between gap-4 p-6 sm:p-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md ring-1 ring-white/20">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FB923C]" />
              {destinations.length} {isHi ? 'स्थान · 36 राज्य एवं केंद्र शासित प्रदेश' : 'Destinations · All 36 States & UTs'}
            </span>
          </div>

          <div className="relative z-10 p-6 sm:p-10 lg:p-14">
            <div className="max-w-3xl space-y-5">
              <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-bold leading-[1.04] tracking-[-0.035em] text-white">
                {copy.hero.title}
              </h1>
              <p className="max-w-xl text-sm sm:text-base leading-relaxed text-white/80">
                {isHi
                  ? 'जगह खोजें, मानचित्र पर घूमे हुए स्थान चिह्नित करें, यात्रा लेख पढ़ें और तुरंत अपना बजट बनाएं।'
                  : 'Discover places across India, track where you’ve been on the map, read curated stories, and calculate real trip costs in one calm workspace.'}
              </p>

              <div className="pt-1">
                <HeroSearchAutocomplete
                  locale={locale}
                  initialDestinations={destinations}
                  states={states}
                />
              </div>
            </div>
          </div>
        </section>
      </Container>

      {/* 2. Purpose-Driven 4-Card Quick-Launch Hub */}
      <Container className="pt-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {intentCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group flex flex-col justify-between rounded-2xl bg-white p-5 ring-1 ring-black/[0.06] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(17,17,16,0.06)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-2xl ${card.tint}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-[#8A8984] transition-colors group-hover:text-[#111110]" />
                </div>
                <div className="mt-4">
                  <h2 className="text-[15px] font-bold tracking-[-0.015em] text-[#111110]">
                    {card.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#5E5D58]">{card.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </Container>

      {/* 3. Smart "Where can you go from your city?" Trip Finder */}
      <Container className="pt-10">
        <div id="nearby-trip-finder" className="scroll-mt-24">
          <NearbyTripFinder locale={locale} destinations={destinations} />
        </div>
      </Container>

      {/* 4. Explore by Region, Theme & Season */}
      <Container>
        <VisualDiscoveryAtlas
          locale={locale}
          initialDestinations={destinations.slice(0, 12)}
          categories={categories}
          regions={regions}
        />

        {/* Quick browse links under Atlas */}
        <div className="-mt-6 flex flex-wrap items-center justify-center gap-3 pb-14">
          <Link
            href={`/${locale}/destinations`}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#111110] px-6 text-xs font-semibold text-white hover:bg-[#2a2a28]"
          >
            {isHi ? `सभी ${destinations.length} गंतव्य देखें` : `Browse All ${destinations.length} Places`}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href={`/${locale}/states`}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#F5F5F3] px-6 text-xs font-semibold text-[#111110] hover:bg-[#EAEAE6]"
          >
            {isHi ? '36 राज्य व केंद्र शासित देखें' : 'Explore 36 States & UTs'}
          </Link>
        </div>

        {/* 5. Hidden Gems */}
        {hiddenGems.length > 0 ? (
          <section className="border-t border-[#EAEAE6] py-16">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-xl">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#C2410C]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {isHi ? 'विशेष चयन' : 'Off the Beaten Path'}
                </p>
                <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111110]">
                  {copy.homeSections.hiddenGemsTitle}
                </h2>
              </div>
              <Link
                href={`/${locale}/articles`}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F5F5F3] px-4 text-xs font-semibold text-[#111110] hover:bg-[#EAEAE6] self-start sm:self-auto"
              >
                <BookOpen className="h-3.5 w-3.5" />
                {isHi ? 'सभी लेख पढ़ें' : 'Read Travel Journal'}
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {hiddenGems.map((dest) => (
                <DestinationCard key={dest.slug} destination={dest} locale={locale} />
              ))}
            </div>
          </section>
        ) : null}

        {/* 6. Food & Journal Split */}
        <section className="border-t border-[#EAEAE6] py-16">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Link
              href={`/${locale}/food`}
              className="group relative flex aspect-[16/10] flex-col justify-end overflow-hidden rounded-[28px] bg-[#111110] p-8 text-white"
            >
              <SafeEditorialImage
                src="/images/story_indian_thali_1798548756813.jpg"
                alt={isHi ? 'भारत का व्यंजन एटलस' : 'India Food Atlas'}
                className="absolute inset-0 motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <div className="relative z-10 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#FB923C]">
                  {isHi ? '36 राज्य · 72 चित्र' : '36 States · 72 Dish Photos'}
                </p>
                <h3 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em]">
                  {isHi ? 'वेज एवं नॉन-वेज व्यंजन एटलस' : 'India Veg & Non-Veg Food Atlas'}
                </h3>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 group-hover:text-white">
                  {isHi ? 'सभी राज्यों के व्यंजन देखें' : 'Explore every state’s plate'}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>

            <Link
              href={`/${locale}/articles`}
              className="group relative flex aspect-[16/10] flex-col justify-end overflow-hidden rounded-[28px] bg-[#111110] p-8 text-white"
            >
              <SafeEditorialImage
                src="/images/places/ajanta-ellora.jpg"
                alt={isHi ? 'सफ़रनामा यात्रा पत्रिका' : 'Safarnama Travel Journal'}
                className="absolute inset-0 motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <div className="relative z-10 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#93C5FD]">
                  {isHi ? `${destinations.length} विस्तृत लेख` : `${destinations.length} Curated Stories`}
                </p>
                <h3 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em]">
                  {isHi ? 'हर पर्यटन स्थल की यात्रा कहानी' : 'Stories for Every Place on the Map'}
                </h3>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 group-hover:text-white">
                  {isHi ? 'पत्रिका खोलें' : 'Open Travel Journal'}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          </div>
        </section>
      </Container>

      {/* 7. Curated Multi-Day Circuits */}
      <Container>
        <section className="rounded-[28px] bg-[#111110] px-6 py-14 text-white sm:px-12 lg:py-16">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FB923C]">
                {isHi ? 'यात्रा परिपथ' : 'Ready-Made Circuits'}
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.03em]">
                {copy.homeSections.journeysTitle}
              </h2>
            </div>
            <Link
              href={`/${locale}/planner`}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-5 text-xs font-semibold text-[#111110] hover:bg-white/90 self-start md:self-auto"
            >
              <Route className="h-3.5 w-3.5" />
              {isHi ? 'योजनाकार खोलें' : 'Open Trip Planner'}
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {CURATED_JOURNEYS.map((journey) => (
              <article
                key={journey.id}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition-colors hover:bg-white/[0.07]"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-white/85">
                    {isHi ? journey.daysLabelHi : journey.daysLabelEn}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold leading-snug">
                    {isHi ? journey.titleHi : journey.titleEn}
                  </h3>
                  <p className="mt-1.5 text-xs font-medium text-[#93C5FD]">
                    {isHi ? journey.routeHi : journey.routeEn}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-white/65">
                    {isHi ? journey.summaryHi : journey.summaryEn}
                  </p>
                </div>

                <div className="mt-6 border-t border-white/10 pt-4">
                  <Link
                    href={`/${locale}/planner?preset=${journey.presetSlug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#FB923C]"
                  >
                    {copy.homeSections.launchPlanner}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </Container>

      {/* 8. 360° Panorama Tours */}
      <Container>
        <section className="py-16">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#1D4ED8]">
                <Compass className="h-3.5 w-3.5" />
                {isHi ? '360° दृश्य पूर्वावलोकन' : '360° Panoramic Tours'}
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-[#111110]">
                {copy.homeSections.virtualTitle}
              </h2>
            </div>
            <Link
              href={`/${locale}/virtual`}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#F5F5F3] px-5 text-xs font-semibold text-[#111110] hover:bg-[#EAEAE6] self-start md:self-auto"
            >
              {isHi ? 'सभी 360° दृश्य खोलें' : 'Launch 360° Explorer'}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {virtualReady.map((dest) => {
              const previewSrc =
                PANORAMA_PREVIEWS[dest.slug] || dest.heroImageUrl || '/images/panoramas/hampi-360.jpg';
              return (
                <Link
                  key={dest.slug}
                  href={`/${locale}/virtual?scene=${encodeURIComponent(dest.slug)}`}
                  className="group relative flex aspect-[4/3] flex-col justify-between overflow-hidden rounded-2xl bg-[#111110] p-5"
                >
                  <SafeEditorialImage
                    src={previewSrc}
                    alt={dest.name}
                    className="absolute inset-0 motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/20" />
                  <span className="relative z-10 inline-flex w-fit rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
                    360° View
                  </span>
                  <div className="relative z-10 text-white">
                    <h3 className="text-lg font-semibold">{dest.name}</h3>
                    <p className="text-xs text-white/75">
                      {isHi ? dest.stateNameHi : dest.stateNameEn}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </Container>
    </div>
  );
}
