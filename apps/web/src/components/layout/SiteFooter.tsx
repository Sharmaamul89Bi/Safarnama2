import type { Locale } from '@safarnama/shared-types';
import { Compass } from 'lucide-react';
import Link from 'next/link';
import { WEB_COPY } from '@/lib/i18n';
import { Container } from '../ui/Container';
import { TravellerJourneyStrip } from './TravellerJourneyStrip';

interface SiteFooterProps {
  locale: Locale;
}

export function SiteFooter({ locale }: SiteFooterProps) {
  const copy = WEB_COPY[locale].footer;
  const nav = WEB_COPY[locale].nav;
  const isHi = locale === 'hi';

  return (
    <footer className="mt-24 bg-[#F5F5F3] text-[#111110]">
      <TravellerJourneyStrip locale={locale} />
      <Container className="py-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Brand summary */}
          <div className="lg:col-span-5 space-y-4">
            <Link href={`/${locale}`} className="inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111110] text-white">
                <Compass className="h-4 w-4" strokeWidth={2} />
              </span>
              <span className="text-lg font-bold tracking-[-0.03em]">
                {WEB_COPY[locale].brand}
              </span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[#5E5D58]">{copy.scope}</p>
            <p className="inline-flex rounded-full bg-white px-3.5 py-1.5 text-[11px] font-medium text-[#5E5D58] shadow-[0_1px_2px_rgba(17,17,16,0.04)]">
              {copy.phase}
            </p>
          </div>

          {/* Sitemap columns */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-sm">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#8A8984]">
                {isHi ? 'खोजें' : 'Explore'}
              </p>
              <ul className="space-y-2.5 text-[#5E5D58]">
                <li>
                  <Link href={`/${locale}`} className="transition-colors hover:text-[#111110]">
                    {nav.discover}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/destinations`}
                    className="transition-colors hover:text-[#111110]"
                  >
                    {nav.destinations}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/states`}
                    className="transition-colors hover:text-[#111110]"
                  >
                    {nav.states}
                  </Link>
                </li>
                <li>
                  <Link href={`/${locale}/map`} className="transition-colors hover:text-[#111110]">
                    {nav.map}
                  </Link>
                </li>
                <li>
                  <Link href={`/${locale}/food`} className="transition-colors hover:text-[#111110]">
                    {isHi ? 'व्यंजन एटलस' : 'Food Atlas'}
                  </Link>
                </li>
                <li>
                  <Link href={`/${locale}/articles`} className="transition-colors hover:text-[#111110]">
                    {isHi ? 'यात्रा लेख' : 'Travel Journal'}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#8A8984]">
                {isHi ? 'योजना एवं उपकरण' : 'Plan & Studios'}
              </p>
              <ul className="space-y-2.5 text-[#5E5D58]">
                <li>
                  <Link
                    href={`/${locale}/planner`}
                    className="transition-colors hover:text-[#111110]"
                  >
                    {nav.planner}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/calculator`}
                    className="transition-colors hover:text-[#111110]"
                  >
                    {isHi ? 'यात्रा खर्च कैलकुलेटर' : 'Cost Calculator'}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/assistant`}
                    className="transition-colors hover:text-[#111110]"
                  >
                    {nav.assistant}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/virtual`}
                    className="transition-colors hover:text-[#111110]"
                  >
                    {nav.virtual}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#8A8984]">
                {isHi ? 'प्लेटफ़ॉर्म' : 'Platform'}
              </p>
              <ul className="space-y-2.5 text-[#5E5D58]">
                <li>
                  <Link
                    href={`/${locale}/status`}
                    className="transition-colors hover:text-[#111110]"
                  >
                    {copy.statusLink}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/design-system`}
                    className="transition-colors hover:text-[#111110]"
                  >
                    {isHi ? 'डिज़ाइन प्रणाली' : 'Design System'}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/architecture`}
                    className="transition-colors hover:text-[#111110]"
                  >
                    {isHi ? 'आर्किटेक्चर' : 'Architecture'}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-black/[0.06] pt-6 text-xs text-[#8A8984]">
          <p>{copy.tagline}</p>
          <p>{isHi ? 'अंग्रेज़ी एवं हिन्दी में उपलब्ध' : 'Available in English & हिन्दी'}</p>
        </div>
      </Container>
    </footer>
  );
}
