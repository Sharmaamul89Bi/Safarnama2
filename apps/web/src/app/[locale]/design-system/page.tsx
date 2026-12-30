import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/StateFeedback';
import { resolveLocale, WEB_COPY } from '@/lib/i18n';

interface DesignSystemPageProps {
  params: Promise<{ locale: string }>;
}

const SWATCHES = [
  {
    name: 'Pure Canvas',
    hex: '#FFFFFF',
    bgClass: 'bg-white ring-1 ring-black/[0.08]',
    role: 'Primary background',
  },
  {
    name: 'Soft Stone',
    hex: '#F5F5F3',
    bgClass: 'bg-[#F5F5F3]',
    role: 'Subtle cards & pill surfaces',
  },
  {
    name: 'Obsidian Ink',
    hex: '#111110',
    bgClass: 'bg-[#111110]',
    role: 'Primary text & action pills',
  },
  {
    name: 'Burnished Saffron',
    hex: '#C2410C',
    bgClass: 'bg-[#C2410C]',
    role: 'Highlights & location markers',
  },
  {
    name: 'Spatial Blue',
    hex: '#1D4ED8',
    bgClass: 'bg-[#1D4ED8]',
    role: 'Maps, 3D & WebXR accents',
  },
];

export default async function DesignSystemPage({ params }: DesignSystemPageProps) {
  const { locale: rawLocale } = await params;
  const locale = resolveLocale(rawLocale);
  const copy = WEB_COPY[locale];

  return (
    <Container className="py-12 lg:py-16 space-y-12">
      <header className="max-w-2xl space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#C2410C]">
          {locale === 'hi' ? 'विज़ुअल सिस्टम' : 'Visual Foundation'}
        </p>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-[-0.03em] text-[#111110]">
          {locale === 'hi' ? 'डिज़ाइन प्रणाली एवं टोकन' : 'Design System & Tokens'}
        </h1>
        <p className="text-base leading-relaxed text-[#5E5D58]">
          {locale === 'hi'
            ? 'आधुनिक न्यूनतम रंग प्रणाली, देवनागरी-सक्षम टाइपोग्राफी और मानक स्थिति पैटर्न।'
            : 'Contemporary minimal color palette, bilingual Devanagari typography, pill controls, and standardized UI feedback patterns.'}
        </p>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
        {SWATCHES.map((swatch) => (
          <div key={swatch.hex} className="rounded-3xl bg-[#F5F5F3] p-5 space-y-4">
            <div className={`h-24 w-full rounded-2xl ${swatch.bgClass}`} />
            <div>
              <p className="text-sm font-bold text-[#111110]">{swatch.name}</p>
              <p className="font-mono text-xs text-[#8A8984]">{swatch.hex}</p>
              <p className="mt-1 text-xs text-[#5E5D58]">{swatch.role}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-4 border-t border-[#EAEAE6] pt-10">
        <h2 className="text-2xl font-bold tracking-[-0.025em] text-[#111110]">
          {locale === 'hi' ? 'खाली अवस्था उदाहरण' : 'Reusable Empty State Pattern'}
        </h2>
        <EmptyState title={copy.states.emptyTitle} body={copy.states.emptyBody} />
      </section>
    </Container>
  );
}
