import type { Metadata } from 'next';
import {
  TripCalculatorWorkspace,
  type CalculatorDestination,
} from '@/components/calculator/TripCalculatorWorkspace';
import { Container } from '@/components/ui/Container';
import { createServerApiClient } from '@/lib/server-api';
import { resolveLocale, WEB_COPY } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  return {
    title:
      locale === 'hi'
        ? `यात्रा खर्च एवं मुद्रा कैलकुलेटर | ${WEB_COPY[locale].brand}`
        : `Trip Cost & Currency Calculator | ${WEB_COPY[locale].brand}`,
    description:
      locale === 'hi'
        ? 'लाइव विनिमय दरों और सत्यापित दैनिक मानकों के साथ भारत यात्रा बजट की गणना करें।'
        : 'Estimate your India trip cost across stay, food, transit, and activities with live Frankfurter ECB currency conversion.',
  };
}

export default async function CalculatorPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = resolveLocale(rawLocale);
  const isHi = locale === 'hi';

  const api = createServerApiClient();
  const listRes = await api.getDestinations({ locale, limit: 150 }).catch(() => null);
  const summaries = listRes && listRes.success ? listRes.data.items : [];

  // Pull real per-destination daily budget benchmarks from detail records
  const detailResults = await Promise.allSettled(
    summaries.map((s) => api.getDestinationBySlug(s.slug, locale)),
  );

  const destinations: CalculatorDestination[] = summaries.map((sum, idx) => {
    const detRes = detailResults[idx];
    const benchmarks =
      detRes && detRes.status === 'fulfilled' && detRes.value.success
        ? detRes.value.data.dailyBudgetBenchmarksInr
        : null;

    return {
      slug: sum.slug,
      name: sum.name,
      stateName: isHi ? sum.stateNameHi : sum.stateNameEn,
      category: sum.primaryCategorySlug,
      coordinates: sum.coordinates,
      suggestedDaysMin: sum.suggestedDaysMin,
      suggestedDaysMax: sum.suggestedDaysMax,
      dailyBenchmarksInr: benchmarks
        ? {
            budget: benchmarks.budget,
            midrange: benchmarks.midrange,
            comfort: benchmarks.comfort,
            note: benchmarks.note,
          }
        : {
            budget: 1800,
            midrange: 4200,
            comfort: 9500,
          },
    };
  });

  return (
    <Container className="py-10 lg:py-14">
      <div className="max-w-2xl pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#C2410C]">
          {isHi ? 'लाइव विनिमय दर · कोई बुकिंग नहीं' : 'Live ECB Rates · Planning Tool'}
        </p>
        <h1 className="mt-2 text-4xl sm:text-5xl font-bold tracking-[-0.03em] text-[#111110]">
          {isHi ? 'यात्रा खर्च एवं मुद्रा कैलकुलेटर' : 'Trip Cost & Currency Calculator'}
        </h1>
        <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#5E5D58]">
          {isHi
            ? 'अपने मार्ग, यात्री संख्या और बजट स्तर के अनुसार भारत यात्रा का स्पष्ट खर्च अनुमान देखें और किसी भी प्रमुख मुद्रा में तुरंत बदलें।'
            : 'Calculate realistic stay, food, local transit, and intercity travel costs using verified Safarnama destination benchmarks and live Frankfurter exchange rates.'}
        </p>
      </div>

      <TripCalculatorWorkspace locale={locale} destinations={destinations} />
    </Container>
  );
}
