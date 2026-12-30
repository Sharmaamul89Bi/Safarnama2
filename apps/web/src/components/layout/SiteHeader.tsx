'use client';

import type { Locale } from '@safarnama/shared-types';
import { Compass, Globe, Menu, Route, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { buildSwitchedLocalePath, WEB_COPY } from '@/lib/i18n';

interface SiteHeaderProps {
  locale: Locale;
}

function LanguageSwitchLink({
  locale,
  pathname,
  label,
}: {
  locale: Locale;
  pathname: string;
  label: string;
}) {
  const searchParams = useSearchParams();
  const targetLocale: Locale = locale === 'en' ? 'hi' : 'en';
  const switchedPath = buildSwitchedLocalePath(pathname, targetLocale, searchParams?.toString());

  return (
    <Link
      href={switchedPath}
      hrefLang={targetLocale}
      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#F5F5F3] px-3.5 text-xs font-semibold text-[#111110] transition-colors hover:bg-[#EAEAE6] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111110]"
    >
      <Globe className="h-3.5 w-3.5 text-[#5E5D58]" />
      <span>{label}</span>
    </Link>
  );
}

export function SiteHeader({ locale }: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname() || `/${locale}`;
  const copy = WEB_COPY[locale];
  const isHi = locale === 'hi';
  const targetLocale: Locale = locale === 'en' ? 'hi' : 'en';
  const fallbackSwitchedPath = buildSwitchedLocalePath(pathname, targetLocale);

  // Calm, purpose-driven 5-tab top navigation
  const primaryNav = [
    { href: `/${locale}`, label: isHi ? 'खोजें' : 'Explore' },
    { href: `/${locale}/map`, label: isHi ? 'मेरा मानचित्र' : 'My Map' },
    { href: `/${locale}/articles`, label: isHi ? 'लेख' : 'Journal' },
    { href: `/${locale}/food`, label: isHi ? 'व्यंजन' : 'Food' },
    { href: `/${locale}/assistant`, label: isHi ? 'AI गाइड' : 'AI Guide' },
  ];

  const plannerActive =
    pathname.startsWith(`/${locale}/planner`) || pathname.startsWith(`/${locale}/calculator`);

  const mobileGroups = [
    {
      title: isHi ? 'खोजें' : 'Explore',
      items: [
        { href: `/${locale}`, label: isHi ? 'मुख्य पृष्ठ' : 'Home' },
        { href: `/${locale}/destinations`, label: isHi ? 'सभी 102 स्थान' : 'All 102 Places' },
        { href: `/${locale}/states`, label: isHi ? '36 राज्य व UT' : '36 States & UTs' },
        { href: `/${locale}/articles`, label: isHi ? 'यात्रा लेख' : 'Travel Journal' },
        { href: `/${locale}/food`, label: isHi ? 'वेज व नॉन-वेज व्यंजन' : 'Food Atlas' },
        { href: `/${locale}/virtual`, label: isHi ? '360° दर्शन' : '360° Tours' },
      ],
    },
    {
      title: isHi ? 'योजना और ट्रैक' : 'Track & Plan',
      items: [
        { href: `/${locale}/map`, label: isHi ? 'मेरा मानचित्र एवं दूरी' : 'My Map & Nearby' },
        { href: `/${locale}/planner`, label: isHi ? 'यात्रा योजनाकार' : 'Trip Planner' },
        { href: `/${locale}/calculator`, label: isHi ? 'खर्च एवं मुद्रा कैलकुलेटर' : 'Cost Calculator' },
        { href: `/${locale}/assistant`, label: isHi ? 'AI मार्गदर्शक' : 'AI Guide' },
      ],
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/85 backdrop-blur-xl">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-full focus:bg-[#111110] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        {copy.skipToContent}
      </a>

      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-5 py-3 sm:px-8 lg:px-10">
        {/* Brand */}
        <Link
          href={`/${locale}`}
          className="group flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111110] rounded-full"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111110] text-white transition-transform duration-200 group-hover:scale-105">
            <Compass className="h-4 w-4" strokeWidth={2} />
          </span>
          <span className="text-[17px] font-bold tracking-[-0.03em] text-[#111110]">
            {copy.brand}
          </span>
        </Link>

        {/* Clean 5-item pill nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1 rounded-full bg-[#F5F5F3] p-1"
        >
          {primaryNav.map((item) => {
            const active =
              item.href === `/${locale}`
                ? pathname === `/${locale}` ||
                  pathname.startsWith(`/${locale}/destinations`) ||
                  pathname.startsWith(`/${locale}/states`)
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap shrink-0 rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111110] ${
                  active
                    ? 'bg-white text-[#111110] shadow-[0_1px_3px_rgba(17,17,16,0.08)]'
                    : 'text-[#5E5D58] hover:text-[#111110]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-2 shrink-0">
          <Suspense
            fallback={
              <Link
                href={fallbackSwitchedPath}
                hrefLang={targetLocale}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#F5F5F3] px-3.5 text-xs font-semibold text-[#111110] whitespace-nowrap shrink-0"
              >
                <Globe className="h-3.5 w-3.5 text-[#5E5D58]" />
                <span>{copy.switchLocaleLabel}</span>
              </Link>
            }
          >
            <LanguageSwitchLink
              locale={locale}
              pathname={pathname}
              label={copy.switchLocaleLabel}
            />
          </Suspense>

          <Link
            href={`/${locale}/planner`}
            className={`hidden sm:inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 ${
              plannerActive
                ? 'bg-[#C2410C] text-white'
                : 'bg-[#111110] text-white hover:bg-[#2a2a28]'
            }`}
          >
            <Route className="h-3.5 w-3.5" />
            <span>{isHi ? 'यात्रा योजना' : 'Plan Trip'}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Toggle mobile navigation"
            className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F5F3] text-[#111110] transition-colors hover:bg-[#EAEAE6] cursor-pointer"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Grouped Mobile Drawer */}
      {mobileOpen ? (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-black/[0.06] bg-white px-5 py-5 space-y-5"
        >
          {mobileGroups.map((group) => (
            <div key={group.title} className="space-y-2">
              <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8A8984]">
                {group.title}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {group.items.map((item) => {
                  const active =
                    item.href === `/${locale}`
                      ? pathname === `/${locale}`
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center rounded-2xl px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#111110] text-white'
                          : 'bg-[#F5F5F3] text-[#111110] hover:bg-[#EAEAE6]'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      ) : null}
    </header>
  );
}
