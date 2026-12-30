import { ApiReadinessPanel } from '@/components/status/ApiReadinessPanel';
import { Container } from '@/components/ui/Container';
import { resolveLocale } from '@/lib/i18n';

interface StatusPageProps {
  params: Promise<{ locale: string }>;
}

export default async function StatusPage({ params }: StatusPageProps) {
  const { locale: rawLocale } = await params;
  const locale = resolveLocale(rawLocale);

  return (
    <Container className="py-12 lg:py-16 space-y-8">
      <div className="max-w-2xl space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#15803D]">
          {locale === 'hi' ? 'जीवंत निदान' : 'Live Diagnostics'}
        </p>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-[-0.03em] text-[#111110]">
          {locale === 'hi' ? 'प्लेटफ़ॉर्म एवं डेटाबेस स्थिति' : 'Platform & Database Status'}
        </h1>
      </div>
      <ApiReadinessPanel locale={locale} />
    </Container>
  );
}
