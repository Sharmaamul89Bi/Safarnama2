import type {
  DestinationSummaryDto,
  MapClientConfigDto,
  TripPlanDto,
} from '@safarnama/shared-types';
import type { Metadata } from 'next';
import { TripPlannerWorkspace } from '@/components/planner/TripPlannerWorkspace';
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
  const copy = WEB_COPY[locale].plannerPage;
  return {
    title: `${copy.title} | ${WEB_COPY[locale].brand}`,
    description: copy.subtitle,
  };
}

export default async function PlannerPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale: rawLocale } = await params;
  const sp = await searchParams;
  const locale = resolveLocale(rawLocale);
  const copy = WEB_COPY[locale].plannerPage;

  const shareSlug = typeof sp.share === 'string' ? sp.share : '';
  const initialPreset = typeof sp.preset === 'string' ? sp.preset : '';
  const initialDestSlug = typeof sp.dest === 'string' ? sp.dest : '';

  const api = createServerApiClient();
  const [mapConfigRes, destRes, sharedRes] = await Promise.allSettled([
    api.getMapConfig(),
    api.getDestinations({ locale, limit: 150 }),
    shareSlug ? api.getSharedTrip(shareSlug) : Promise.resolve(null),
  ]);

  const mapConfig: MapClientConfigDto =
    mapConfigRes.status === 'fulfilled' && mapConfigRes.value.success
      ? mapConfigRes.value.data
      : {
          provider: 'maplibre-osm',
          styleUrl: '',
          useEmbeddedVectorBasemap: true,
          attributionText: '© Safarnama Cartography',
          defaultCenter: { lat: 22.3511, lng: 78.6677 },
          defaultZoom: 4.3,
          tilePolicyNote: 'Embedded archival vector basemap active.',
        };

  const destinations: DestinationSummaryDto[] =
    destRes.status === 'fulfilled' && destRes.value.success ? destRes.value.data.items : [];

  const initialSharedTrip: TripPlanDto | null =
    sharedRes.status === 'fulfilled' && sharedRes.value && sharedRes.value.success
      ? sharedRes.value.data
      : null;

  return (
    <Container className="py-10 lg:py-12">
      <div className="flex flex-col gap-4 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#C2410C]">
            {locale === 'hi' ? 'सूचना एवं यात्रा योजना' : 'Planning Only · No Bookings'}
          </p>
          <h1 className="mt-2 text-4xl sm:text-5xl font-bold tracking-[-0.03em] text-[#111110]">
            {copy.title}
          </h1>
          <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#5E5D58]">
            {copy.subtitle}
          </p>
        </div>
        <a
          href={`/${locale}/calculator`}
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#F5F5F3] px-5 text-xs font-semibold text-[#111110] transition-colors hover:bg-[#EAEAE6] self-start sm:self-auto whitespace-nowrap"
        >
          {locale === 'hi' ? 'खर्च एवं मुद्रा कैलकुलेटर →' : 'Cost & FX Calculator →'}
        </a>
      </div>

      <TripPlannerWorkspace
        locale={locale}
        mapConfig={mapConfig}
        destinations={destinations}
        initialSharedTrip={initialSharedTrip}
        initialPreset={initialPreset}
        initialDestSlug={initialDestSlug}
      />
    </Container>
  );
}
