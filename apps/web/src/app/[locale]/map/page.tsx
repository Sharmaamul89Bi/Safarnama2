import type {
  AttractionSummaryDto,
  DestinationSummaryDto,
  MapClientConfigDto,
  StateSummaryDto,
  TourismCategoryDto,
} from '@safarnama/shared-types';
import type { Metadata } from 'next';
import { MapDiscoveryWorkspace } from '@/components/map/MapDiscoveryWorkspace';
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
  const copy = WEB_COPY[locale].mapPage;
  return {
    title: `${copy.title} | ${WEB_COPY[locale].brand}`,
    description: copy.subtitle,
  };
}

export default async function MapPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale: rawLocale } = await params;
  const sp = await searchParams;
  const locale = resolveLocale(rawLocale);
  const copy = WEB_COPY[locale].mapPage;

  const initialStateCode = typeof sp.stateCode === 'string' ? sp.stateCode.toUpperCase() : '';
  const initialDestSlug = typeof sp.dest === 'string' ? sp.dest : '';
  const initialHubId = typeof sp.hub === 'string' ? sp.hub.toLowerCase() : '';
  const initialRadiusKm = Math.max(
    100,
    Math.min(1000, Number(typeof sp.radius === 'string' ? sp.radius : '250') || 250),
  );

  const api = createServerApiClient();
  const [mapConfigRes, destRes, attrRes, statesRes, catRes] = await Promise.allSettled([
    api.getMapConfig(),
    api.getDestinations({
      locale,
      ...(initialStateCode ? { stateCode: initialStateCode } : {}),
      limit: 150,
    }),
    api.getAttractions({ locale, limit: 50 }),
    api.getStates({ limit: 50 }),
    api.getCategories(),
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

  const initialDestinations: DestinationSummaryDto[] =
    destRes.status === 'fulfilled' && destRes.value.success ? destRes.value.data.items : [];
  const initialAttractions: AttractionSummaryDto[] =
    attrRes.status === 'fulfilled' && attrRes.value.success ? attrRes.value.data.items : [];
  const states: StateSummaryDto[] =
    statesRes.status === 'fulfilled' && statesRes.value.success ? statesRes.value.data.items : [];
  const categories: TourismCategoryDto[] =
    catRes.status === 'fulfilled' && catRes.value.success ? catRes.value.data : [];

  return (
    <Container className="py-10 lg:py-12">
      <div className="max-w-2xl pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#1D4ED8]">
          Official India Vector Atlas & PostGIS
        </p>
        <h1 className="mt-2 text-4xl sm:text-5xl font-bold tracking-[-0.03em] text-[#111110]">
          {copy.title}
        </h1>
        <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#5E5D58]">
          {copy.subtitle}
        </p>
      </div>

      <MapDiscoveryWorkspace
        locale={locale}
        mapConfig={mapConfig}
        initialDestinations={initialDestinations}
        initialAttractions={initialAttractions}
        states={states}
        categories={categories}
        initialStateCode={initialStateCode}
        initialDestSlug={initialDestSlug}
        initialHubId={initialHubId}
        initialRadiusKm={initialRadiusKm}
      />
    </Container>
  );
}
