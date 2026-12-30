import { Container } from '@/components/ui/Container';
import { resolveLocale } from '@/lib/i18n';

interface ArchitecturePageProps {
  params: Promise<{ locale: string }>;
}

export default async function ArchitecturePage({ params }: ArchitecturePageProps) {
  const { locale: rawLocale } = await params;
  const locale = resolveLocale(rawLocale);
  const isHi = locale === 'hi';

  const modules = [
    {
      index: '01',
      name: 'apps/web',
      tech: 'Next.js 15 App Router',
      role: isHi
        ? 'SSR/SEO गंतव्य मार्ग (/en, /hi), आधुनिक न्यूनतम डिज़ाइन सिस्टम, और क्लाइंट-साइड स्थानीय यात्रा योजना।'
        : 'SSR/SEO locale routes (/en, /hi), minimal editorial design system, and local-first trip planner shell.',
    },
    {
      index: '02',
      name: 'apps/api',
      tech: 'NestJS + Fastify',
      role: isHi
        ? 'मॉड्यूलर मोनोलिथ REST API (/api/v1), OpenAPI दस्तावेज़, कोरिलेशन ID और Zod सत्यापन।'
        : 'Modular monolith REST API (/api/v1), Swagger/OpenAPI docs, correlation IDs, and strict request validation.',
    },
    {
      index: '03',
      name: 'Database',
      tech: 'PostgreSQL + PostGIS + Drizzle',
      role: isHi
        ? 'सभी 28 राज्यों और 8 केंद्र शासित प्रदेशों के लिए GEOGRAPHY(Point, 4326) स्कीमा और GIST इंडेक्स।'
        : 'Canonical GEOGRAPHY(Point, 4326) spatial schema, GIST indexes, and transactional SQL migrations.',
    },
    {
      index: '04',
      name: 'packages/*',
      tech: 'shared-types · validation · api-client',
      role: isHi
        ? 'फ्रंटएंड और बैकएंड के बीच साझा TypeScript अनुबंध और Zod स्कीमा।'
        : 'Shared TypeScript contracts, Zod schemas, and typed HTTP client across web and API.',
    },
  ];

  return (
    <Container className="py-12 lg:py-16 space-y-10">
      <header className="max-w-2xl space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#1D4ED8]">
          {isHi ? 'मॉड्यूलर मोनोलिथ' : 'System Blueprint'}
        </p>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-[-0.03em] text-[#111110]">
          {isHi ? 'सिस्टम आर्किटेक्चर एवं कार्यक्षेत्र सीमाएं' : 'System Architecture & Domain Boundaries'}
        </h1>
        <p className="text-base leading-relaxed text-[#5E5D58]">
          {isHi
            ? 'मॉड्यूलर मोनोलिथ, प्रदाता एब्स्ट्रैक्शन और शून्य-बुकिंग सीमा स्थापित की गई है।'
            : 'Modular monolith boundaries, provider abstractions, and strict non-booking platform scope.'}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {modules.map((mod) => (
          <div key={mod.name} className="rounded-3xl bg-[#F5F5F3] p-7 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-[#8A8984]">{mod.index}</span>
              <span className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-[#5E5D58]">
                {mod.tech}
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-[-0.025em] text-[#111110]">{mod.name}</h2>
            <p className="text-sm leading-relaxed text-[#5E5D58]">{mod.role}</p>
          </div>
        ))}
      </div>
    </Container>
  );
}
