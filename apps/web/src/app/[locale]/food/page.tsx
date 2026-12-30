import type { Metadata } from 'next';
import { FoodAtlasClient } from '@/components/editorial/FoodAtlasClient';
import { Container } from '@/components/ui/Container';
import { INDIA_STATE_CUISINES } from '@/data/state-cuisines';
import { resolveLocale, WEB_COPY } from '@/lib/i18n';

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
        ? `भारत का व्यंजन एटलस (वेज व नॉन-वेज) | ${WEB_COPY[locale].brand}`
        : `India Food Atlas: Veg & Non-Veg by State | ${WEB_COPY[locale].brand}`,
    description:
      locale === 'hi'
        ? 'भारत के सभी 28 राज्यों और 8 केंद्र शासित प्रदेशों के सर्वश्रेष्ठ शाकाहारी एवं मांसाहारी व्यंजन।'
        : 'Must-try vegetarian and non-vegetarian dishes with photos from every single one of India’s 28 states and 8 union territories.',
  };
}

export default async function FoodPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const isHi = locale === 'hi';

  return (
    <Container className="py-12 lg:py-16">
      <div className="max-w-3xl pb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#C2410C]">
          {isHi ? '28 राज्य एवं 8 केंद्र शासित प्रदेश' : 'All 36 States & Union Territories'}
        </p>
        <h1 className="mt-2 text-4xl sm:text-5xl font-bold tracking-[-0.03em] text-[#111110]">
          {isHi
            ? 'भारत के सर्वश्रेष्ठ शाकाहारी एवं मांसाहारी व्यंजन'
            : 'India’s Must-Try Veg & Non-Veg Food Atlas'}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#5E5D58]">
          {isHi
            ? 'हर राज्य और केंद्र शासित प्रदेश की पहचान बनने वाले प्रामाणिक शाकाहारी व मांसाहारी व्यंजन—चित्रों और सरल विवरण के साथ।'
            : 'A curated plate-by-plate guide to the most iconic vegetarian and non-vegetarian dish in every Indian state and union territory, complete with photos and local context.'}
        </p>
      </div>

      <FoodAtlasClient locale={locale} entries={INDIA_STATE_CUISINES} />
    </Container>
  );
}
