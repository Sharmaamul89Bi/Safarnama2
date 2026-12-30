import type { Metadata } from 'next';
import { ArticlesIndexClient } from '@/components/editorial/ArticlesIndexClient';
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
        ? `भारत यात्रा पत्रिका एवं लेख | ${WEB_COPY[locale].brand}`
        : `India Travel Journal & Articles | ${WEB_COPY[locale].brand}`,
    description:
      locale === 'hi'
        ? 'मानचित्र के सभी 102 भारतीय पर्यटन स्थलों पर विस्तृत यात्रा लेख, इतिहास, भोजन और सर्वोत्तम समय।'
        : 'In-depth editorial travel stories, history, local food guides, and seasonal tips for all 102 destinations on the Safarnama India map.',
  };
}

export default async function ArticlesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const isHi = locale === 'hi';

  const api = createServerApiClient();
  const res = await api.getDestinations({ locale, limit: 150 }).catch(() => null);
  const items = res && res.success ? res.data.items : [];

  return (
    <Container className="py-12 lg:py-16">
      <div className="max-w-3xl pb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#C2410C]">
          {isHi ? 'सफ़रनामा संपादकीय पत्रिका' : 'Safarnama Editorial Journal'}
        </p>
        <h1 className="mt-2 text-4xl sm:text-5xl font-bold tracking-[-0.03em] text-[#111110]">
          {isHi
            ? 'भारत के हर पर्यटन स्थल पर विस्तृत यात्रा लेख'
            : 'Stories & Guides for Every Place on the Map'}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#5E5D58]">
          {isHi
            ? `सभी 28 राज्यों और 8 केंद्र शासित प्रदेशों के ${items.length} स्थलों का इतिहास, मुख्य आकर्षण, शाकाहारी-मांसाहारी व्यंजन और यात्रा का सर्वोत्तम समय।`
            : `Read curated long-form guides for all ${items.length} destinations across India’s 28 states and 8 union territories — including history, highlights, local Veg & Non-Veg food, and best time to visit.`}
        </p>
      </div>

      <ArticlesIndexClient locale={locale} items={items} />
    </Container>
  );
}
