'use client';

import {
  formatInr,
  type AssistantCitationDto,
  type AssistantMetricsDto,
  type AssistantReferencedDestinationDto,
  type AssistantTurnInput,
  type BudgetTier,
  type Locale,
  type TripPlanDto,
} from '@safarnama/shared-types';
import {
  ArrowUpRight,
  BookOpen,
  Compass,
  Loader2,
  Mail,
  Phone,
  Route,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { createBrowserApiClient } from '@/lib/api';
import { WEB_COPY } from '@/lib/i18n';

interface AssistantWorkspaceProps {
  locale: Locale;
}

const SUPPORT_CONTACT = {
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@safarnama.in',
  phone: process.env.NEXT_PUBLIC_SUPPORT_PHONE || '+91 731 400 2026',
  phoneHref: (process.env.NEXT_PUBLIC_SUPPORT_PHONE || '+917314002026').replace(/\s+/g, ''),
  hoursEn: 'Mon–Sat · 9:30 AM – 7:00 PM IST',
  hoursHi: 'सोम–शनि · सुबह 9:30 – शाम 7:00 बजे',
} as const;

interface RetrievedSnippetView {
  sourceId: string;
  destinationSlug: string;
  destinationName: string;
  stateName: string;
  score: number;
  excerpt: string;
}

interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isStreaming?: boolean;
  providerUnavailableNote?: string | null;
  errorMessage?: string | null;
  isGrounded?: boolean;
  isUncertain?: boolean;
  citations?: AssistantCitationDto[];
  referencedDestinations?: AssistantReferencedDestinationDto[];
  snippets?: RetrievedSnippetView[];
  proposedItinerary?: TripPlanDto | null;
  distinctionSummary?: {
    verifiedFactsNote: string;
    recommendationsNote: string;
    unavailableFieldsNote: string;
  };
  metrics?: AssistantMetricsDto;
}

const ORIGIN_HUBS = [
  'New Delhi',
  'Bengaluru',
  'Mumbai',
  'Kolkata',
  'Chennai',
  'Hyderabad',
];

const SUGGESTED_PROMPTS: Record<Locale, Array<{ label: string; prompt: string }>> = {
  en: [
    {
      label: '4-Day Hampi Heritage Route',
      prompt:
        'Plan a 4-day balanced heritage journey from Bengaluru covering Hampi on a midrange budget.',
    },
    {
      label: 'Konark & Cherrapunji Architecture',
      prompt:
        'Explain the architectural significance and best season to visit Konark Sun Temple and Cherrapunji living root bridges.',
    },
    {
      label: 'Fee & Draft Honesty Check',
      prompt:
        'What are the exact ASI entry ticket prices and 6am opening timings for Hampi and Kaziranga National Park?',
    },
    {
      label: 'Ladakh High-Altitude Guide',
      prompt:
        'What safety acclimatization and local etiquette should solo travellers follow in Leh-Ladakh?',
    },
  ],
  hi: [
    {
      label: '4-दिवसीय हम्पी धरोहर यात्रा',
      prompt:
        'बेंगलुरु से हम्पी के लिए 4 दिन की संतुलित और मध्यम बजट विरासत यात्रा योजना बनाएं।',
    },
    {
      label: 'लद्दाख मौसम और अनुकूलन',
      prompt:
        'लद्दाख यात्रा के लिए सही मौसम, ऊँचाई अनुकूलन सावधानियाँ और प्रमुख आकर्षण बताएं।',
    },
    {
      label: 'कोणार्क एवं काजीरंगा सत्यापन जांच',
      prompt:
        'कोणार्क सूर्य मंदिर का सटीक टिकट मूल्य, खुलने का समय और काजीरंगा राष्ट्रीय उद्यान की स्थिति बताएं।',
    },
    {
      label: 'जयपुर एवं वाराणसी परिपथ',
      prompt:
        'नई दिल्ली से जयपुर और वाराणसी के लिए सांस्कृतिक व पाक अनुभवों सहित सुझाव दें।',
    },
  ],
};

function parseSseChunk(
  rawEventBlock: string,
): { event: string; data: unknown } | null {
  const lines = rawEventBlock.split('\n');
  let eventName = 'message';
  const dataLines: string[] = [];

  for (const line of lines) {
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trim());
    }
  }

  if (dataLines.length === 0) return null;
  const joined = dataLines.join('\n');
  try {
    return { event: eventName, data: JSON.parse(joined) };
  } catch {
    return { event: eventName, data: { text: joined } };
  }
}

export function AssistantWorkspace({ locale }: AssistantWorkspaceProps) {
  const copy = WEB_COPY[locale].assistantPage;
  const router = useRouter();

  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [input, setInput] = useState('');
  const [originLabel, setOriginLabel] = useState('New Delhi');
  const [budgetTier, setBudgetTier] = useState<BudgetTier>('midrange');
  const [preferredDays, setPreferredDays] = useState(4);
  const [busy, setBusy] = useState(false);

  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);

  function updateMessage(id: string, updater: (prev: ConversationMessage) => ConversationMessage) {
    setMessages((current) => current.map((m) => (m.id === id ? updater(m) : m)));
  }

  function handleOpenInPlanner(plan: TripPlanDto) {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('safarnama:trip-draft:v1', JSON.stringify(plan));
      } catch {
        // Fall back to query params below if storage quota blocks write
      }
    }
    const primarySlug = plan.orderedDestinationSlugs[0];
    router.push(
      primarySlug
        ? `/${locale}/planner?dest=${encodeURIComponent(primarySlug)}`
        : `/${locale}/planner`,
    );
  }

  async function handleSend(overrideText?: string) {
    const queryText = (overrideText ?? input).trim();
    if (!queryText || busy) return;

    const userMsgId = `u-${Date.now()}`;
    const assistantMsgId = `a-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;

    const historyPayload: AssistantTurnInput[] = messages
      .filter((m) => m.content.trim().length > 0 && !m.errorMessage)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: 'user', content: queryText },
      { id: assistantMsgId, role: 'assistant', content: '', isStreaming: true },
    ]);

    if (!overrideText) {
      setInput('');
    }
    setBusy(true);

    setTimeout(() => {
      bottomAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);

    try {
      const api = createBrowserApiClient();
      const retrievePromise = api
        .retrieveGroundedContext({ query: queryText, locale, limit: 4 })
        .catch(() => null);

      const streamRes = await fetch('/api/v1/assistant/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({
          message: queryText,
          locale,
          history: historyPayload,
          preferredOriginLabel: originLabel,
          preferredBudgetTier: budgetTier,
          preferredDays,
          includeItineraryPreview: true,
        }),
      });

      const retrieveResult = await retrievePromise;
      const retrievedSnippets: RetrievedSnippetView[] =
        retrieveResult && retrieveResult.success ? retrieveResult.data.snippets : [];

      if (retrievedSnippets.length > 0) {
        updateMessage(assistantMsgId, (m) => ({ ...m, snippets: retrievedSnippets }));
      }

      const contentType = streamRes.headers.get('content-type') || '';
      if (!streamRes.ok || !contentType.includes('text/event-stream')) {
        updateMessage(assistantMsgId, (m) => ({
          ...m,
          isStreaming: false,
          errorMessage: 'SUPPORT_FALLBACK',
        }));
        return;
      }

      const reader = streamRes.body?.getReader();
      if (!reader) {
        updateMessage(assistantMsgId, (m) => ({
          ...m,
          isStreaming: false,
          errorMessage: 'Browser stream reader unavailable.',
        }));
        return;
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split('\n\n');
        buffer = blocks.pop() ?? '';

        for (const block of blocks) {
          const parsed = parseSseChunk(block);
          if (!parsed) continue;

          if (parsed.event === 'metadata') {
            const meta = parsed.data as {
              citations?: AssistantCitationDto[];
              referencedDestinations?: AssistantReferencedDestinationDto[];
              proposedItinerary?: TripPlanDto | null;
              distinctionSummary?: ConversationMessage['distinctionSummary'];
              isGrounded?: boolean;
              isUncertain?: boolean;
            };
            updateMessage(assistantMsgId, (m) => ({
              ...m,
              citations: meta.citations ?? [],
              referencedDestinations: meta.referencedDestinations ?? [],
              proposedItinerary: meta.proposedItinerary ?? null,
              distinctionSummary: meta.distinctionSummary,
              isGrounded: Boolean(meta.isGrounded),
              isUncertain: Boolean(meta.isUncertain),
            }));
          } else if (parsed.event === 'delta') {
            const chunk = parsed.data as { text?: string };
            if (chunk.text) {
              updateMessage(assistantMsgId, (m) => ({
                ...m,
                content: `${m.content}${chunk.text}`,
              }));
            }
          } else if (parsed.event === 'done') {
            const donePayload = parsed.data as { metrics?: AssistantMetricsDto };
            updateMessage(assistantMsgId, (m) => ({
              ...m,
              isStreaming: false,
              metrics: donePayload.metrics,
            }));
          } else if (parsed.event === 'error') {
            updateMessage(assistantMsgId, (m) => ({
              ...m,
              isStreaming: false,
              errorMessage: 'SUPPORT_FALLBACK',
            }));
          }
        }
      }

      updateMessage(assistantMsgId, (m) => (m.isStreaming ? { ...m, isStreaming: false } : m));
    } catch {
      updateMessage(assistantMsgId, (m) => ({
        ...m,
        isStreaming: false,
        errorMessage: 'SUPPORT_FALLBACK',
      }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header & Planning Context Bar */}
      <header className="space-y-4 border-b border-[#EAEAE6] pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#C2410C]">
          {copy.kicker}
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-2">
            <h1 className="font-display tracking-[-0.025em] text-4xl sm:text-5xl font-semibold tracking-tight text-[#111110]">
              {copy.title}
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-[#5E5D58]">{copy.subtitle}</p>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-[#EAEAE6] bg-[#F5F5F3] p-3 text-xs shrink-0">
            <div className="space-y-1">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5E5D58]">
                {copy.originLabel}
              </span>
              <CustomSelect
                variant="compact"
                ariaLabel={copy.originLabel}
                value={originLabel}
                onChange={(val) => setOriginLabel(val)}
                options={ORIGIN_HUBS.map((hub) => ({ value: hub, label: hub }))}
              />
            </div>

            <div className="space-y-1">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5E5D58]">
                {copy.tierLabel}
              </span>
              <CustomSelect
                variant="compact"
                ariaLabel={copy.tierLabel}
                value={budgetTier}
                onChange={(val) => setBudgetTier(val as BudgetTier)}
                options={[
                  { value: 'budget', label: locale === 'hi' ? 'किफ़ायती' : 'Budget' },
                  { value: 'midrange', label: locale === 'hi' ? 'मध्यम' : 'Midrange' },
                  { value: 'comfort', label: locale === 'hi' ? 'आरामदायक' : 'Comfort' },
                ]}
              />
            </div>

            <div className="space-y-1">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5E5D58]">
                {copy.daysLabel}
              </span>
              <CustomSelect
                variant="compact"
                align="right"
                ariaLabel={copy.daysLabel}
                value={preferredDays}
                onChange={(val) => setPreferredDays(val)}
                options={[2, 3, 4, 5, 6, 7, 8, 10, 14].map((d) => ({
                  value: d,
                  label: `${d} ${locale === 'hi' ? 'दिन' : 'Days'}`,
                }))}
                menuClassName="min-w-[120px]"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Split Workspace (equal heights on desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:items-stretch">
        {/* Left Conversation Pane */}
        <section
          className="lg:col-span-8 flex flex-col gap-4 min-h-0"
          aria-label="AI conversation workspace"
        >
          <div className="flex-1 flex flex-col rounded-2xl border border-[#EAEAE6] bg-[#FFFFFF] p-5 sm:p-6 min-h-[420px] space-y-6">
            {messages.length === 0 ? (
              <div className="my-auto py-10 text-center max-w-xl mx-auto space-y-3">
                <Sparkles className="mx-auto h-7 w-7 text-[#C2410C]" />
                <h2 className="font-display tracking-[-0.025em] text-2xl font-semibold text-[#111110]">
                  {copy.emptyConversationTitle}
                </h2>
                <p className="text-sm leading-relaxed text-[#5E5D58]">
                  {copy.emptyConversationBody}
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div
                      key={msg.id}
                      className="ml-auto max-w-2xl rounded-2xl border border-[#E2E2DC] bg-[#F5F5F3] px-4 py-3 text-sm text-[#111110]"
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#C2410C] mb-1">
                        {locale === 'hi' ? 'यात्री प्रश्न' : 'Traveller Inquiry'}
                      </p>
                      <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  );
                }

                return (
                  <article
                    key={msg.id}
                    className="space-y-4 rounded-2xl border border-[#EAEAE6] bg-[#FFFFFF] p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAEAE6] pb-2.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] font-semibold">
                        {locale === 'hi' ? 'सफ़रनामा संश्लेषण' : 'Safarnama Grounded Synthesis'}
                      </span>
                      {msg.isStreaming ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#C2410C]">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          {copy.sendingLabel}
                        </span>
                      ) : null}
                    </div>

                    {msg.errorMessage ? (
                      <div
                        role="status"
                        className="rounded-2xl bg-[#F5F5F3] p-5 text-sm text-[#111110] space-y-4"
                      >
                        <div className="space-y-1.5">
                          <p className="font-semibold text-[#111110]">
                            {locale === 'hi'
                              ? 'हमारा AI यात्रा सहायक अभी अस्थायी रूप से उपलब्ध नहीं है'
                              : 'Our AI travel assistant is temporarily unavailable right now'}
                          </p>
                          <p className="text-xs leading-relaxed text-[#5E5D58]">
                            {locale === 'hi'
                              ? 'निश्चिंत रहें — हमारी ट्रैवल टीम व्यक्तिगत रूप से आपकी भारत यात्रा की योजना बनाने में सहायता करेगी। कृपया ईमेल या फ़ोन द्वारा सीधे संपर्क करें।'
                              : 'No worries — our travel team will gladly help plan your India trip personally. Reach out directly by email or phone and we’ll get back to you shortly.'}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <a
                            href={`mailto:${SUPPORT_CONTACT.email}`}
                            className="inline-flex h-9 items-center gap-2 rounded-full bg-[#111110] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#2a2a28]"
                          >
                            <Mail className="h-3.5 w-3.5" />
                            <span>{SUPPORT_CONTACT.email}</span>
                          </a>
                          <a
                            href={`tel:${SUPPORT_CONTACT.phoneHref}`}
                            className="inline-flex h-9 items-center gap-2 rounded-full bg-white px-4 text-xs font-semibold text-[#111110] ring-1 ring-black/[0.08] transition-colors hover:bg-[#EAEAE6]"
                          >
                            <Phone className="h-3.5 w-3.5 text-[#C2410C]" />
                            <span className="font-mono tabular-nums">{SUPPORT_CONTACT.phone}</span>
                          </a>
                        </div>

                        <p className="text-[11px] text-[#8A8984]">
                          {locale === 'hi' ? SUPPORT_CONTACT.hoursHi : SUPPORT_CONTACT.hoursEn}
                        </p>
                      </div>
                    ) : null}

                    {msg.providerUnavailableNote ? (
                      <div className="rounded-xl border border-[#E2E2DC] bg-[#F5F5F3] p-3.5 text-xs text-[#5E5D58] space-y-1">
                        <p className="font-semibold text-[#C2410C]">{copy.ragFallbackBanner}</p>
                        <p className="text-[11px] font-semibold text-[#5E5D58]">
                          {msg.providerUnavailableNote}
                        </p>
                      </div>
                    ) : null}

                    {msg.content ? (
                      <div className="text-sm sm:text-[15px] leading-relaxed text-[#111110] whitespace-pre-wrap">
                        {msg.content}
                      </div>
                    ) : null}

                    {/* Grounded Editorial Snippets */}
                    {msg.snippets && msg.snippets.length > 0 ? (
                      <div className="pt-3 border-t border-[#EAEAE6] space-y-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#15803D] font-semibold">
                          {copy.verifiedLabel} · RAG Editorial Excerpts
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {msg.snippets.map((snippet) => (
                            <Link
                              key={`${msg.id}-${snippet.sourceId}`}
                              href={`/${locale}/destinations/${snippet.destinationSlug}`}
                              className="group rounded-xl border border-[#EAEAE6] bg-[#F5F5F3]/70 p-3 hover:border-[#111110]/60 transition-colors"
                            >
                              <div className="flex items-center justify-between text-xs font-semibold text-[#111110] group-hover:text-[#C2410C]">
                                <span>
                                  {snippet.destinationName} · {snippet.stateName}
                                </span>
                                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                              </div>
                              <p className="mt-1 text-xs leading-relaxed text-[#5E5D58] line-clamp-3">
                                {snippet.excerpt}
                              </p>
                            </Link>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {/* Validated Proposed Itinerary Preview */}
                    {msg.proposedItinerary ? (
                      <div className="pt-3 border-t border-[#EAEAE6] space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1D4ED8] font-semibold">
                              {copy.recommendationLabel}
                            </p>
                            <h3 className="font-display tracking-[-0.025em] text-xl font-semibold text-[#111110]">
                              {msg.proposedItinerary.title}
                            </h3>
                          </div>
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => handleOpenInPlanner(msg.proposedItinerary!)}
                            className="inline-flex items-center gap-1.5"
                          >
                            <Route className="h-3.5 w-3.5" />
                            {copy.openInPlanner}
                          </Button>
                        </div>

                        <div className="grid grid-cols-3 gap-3 rounded-xl border border-[#EAEAE6] bg-[#F5F5F3] p-3 text-xs">
                          <div>
                            <span className="block text-[10px] font-semibold uppercase text-[#5E5D58]">
                              {locale === 'hi' ? 'अवधि' : 'Duration'}
                            </span>
                            <span className="font-semibold tabular-nums text-[#111110]">
                              {msg.proposedItinerary.totalDays} {locale === 'hi' ? 'दिन' : 'Days'}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[10px] font-semibold uppercase text-[#5E5D58]">
                              {locale === 'hi' ? 'दूरी अनुमान' : 'Est. Distance'}
                            </span>
                            <span className="font-semibold tabular-nums text-[#111110]">
                              ~{msg.proposedItinerary.totalEstimatedDistanceKm} km
                            </span>
                          </div>
                          <div>
                            <span className="block text-[10px] font-semibold uppercase text-[#5E5D58]">
                              {locale === 'hi' ? 'अनुमानित बजट' : 'Est. Budget'}
                            </span>
                            <span className="font-semibold tabular-nums text-[#C2410C]">
                              {formatInr(msg.proposedItinerary.budget.totalEstimatedInr, locale)}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1.5 text-xs text-[#5E5D58]">
                          {msg.proposedItinerary.days.map((day) => (
                            <p key={day.dayNumber} className="leading-relaxed">
                              <strong className="text-[#111110]">
                                {locale === 'hi' ? `दिन ${day.dayNumber}` : `Day ${day.dayNumber}`}:{' '}
                                {day.focusDestinationName}
                              </strong>{' '}
                              — {day.summary}
                            </p>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {/* Epistemic Distinction + Source Citations */}
                    {msg.distinctionSummary ? (
                      <div className="pt-3 border-t border-[#EAEAE6] space-y-2 text-xs text-[#5E5D58]">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5E5D58]">
                          {copy.distinctionHeading}
                        </p>
                        <ul className="space-y-1">
                          <li>
                            <strong className="text-[#15803D]">{copy.verifiedLabel}:</strong>{' '}
                            {msg.distinctionSummary.verifiedFactsNote}
                          </li>
                          <li>
                            <strong className="text-[#1D4ED8]">{copy.recommendationLabel}:</strong>{' '}
                            {msg.distinctionSummary.recommendationsNote}
                          </li>
                          <li>
                            <strong className="text-[#C2410C]">{copy.unavailableLabel}:</strong>{' '}
                            {msg.distinctionSummary.unavailableFieldsNote}
                          </li>
                        </ul>
                      </div>
                    ) : null}

                    {msg.citations && msg.citations.length > 0 ? (
                      <div className="pt-2 border-t border-[#EAEAE6] text-xs space-y-1.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5E5D58] flex items-center gap-1.5">
                          <BookOpen className="h-3 w-3 text-[#C2410C]" />
                          {copy.citationsHeading}
                        </p>
                        <ul className="space-y-1 text-[#5E5D58]">
                          {msg.citations.map((c) => (
                            <li key={`${msg.id}-${c.sourceId}`}>
                              <Link
                                href={`/${locale}/destinations/${c.destinationSlug}`}
                                className="font-medium text-[#111110] hover:text-[#C2410C] underline underline-offset-2"
                              >
                                {c.destinationName}
                              </Link>{' '}
                              — {c.title} ({c.publisher} · {c.reliabilityTier})
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {msg.metrics ? (
                      <div className="pt-2 border-t border-[#EAEAE6] flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold tabular-nums text-[#5E5D58]">
                        <span>
                          {copy.metricsLabel}: {msg.metrics.latencyMs}ms (RAG{' '}
                          {msg.metrics.retrievalLatencyMs}ms)
                        </span>
                        <span>Model: {msg.metrics.model}</span>
                        <span>
                          Tokens ~{msg.metrics.inputTokensEstimated} in /{' '}
                          {msg.metrics.outputTokensEstimated} out
                        </span>
                        <span>Est. ₹{msg.metrics.estimatedCostInr.toFixed(4)}</span>
                        {msg.metrics.piiRedacted ? (
                          <span className="text-[#C2410C]">PII scrubbed</span>
                        ) : null}
                      </div>
                    ) : null}
                  </article>
                );
              })
            )}
            <div ref={bottomAnchorRef} />
          </div>

          {/* Prompt Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="rounded-2xl border border-[#E2E2DC] bg-[#F5F5F3] p-3 flex flex-col sm:flex-row gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={copy.inputPlaceholder}
              disabled={busy}
              aria-label={copy.inputPlaceholder}
              className="flex-1 rounded-xl border border-[#E2E2DC] bg-[#FFFFFF] px-4 py-2.5 text-sm text-[#111110] placeholder:text-[#78716C] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
            />
            <Button type="submit" disabled={busy || input.trim().length < 2}>
              {busy ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {copy.sendingLabel}
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  {copy.sendButton}
                </>
              )}
            </Button>
          </form>
        </section>

        {/* Right Guidance & Safety Rail */}
        <aside className="lg:col-span-4 flex flex-col justify-between gap-5">
          <section className="rounded-2xl border border-[#EAEAE6] bg-[#F5F5F3] p-5 space-y-3">
            <h2 className="font-display tracking-[-0.025em] text-xl font-semibold text-[#111110]">
              {copy.suggestionsHeading}
            </h2>
            <div className="space-y-2.5">
              {SUGGESTED_PROMPTS[locale].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSend(item.prompt)}
                  className="w-full text-left rounded-xl border border-[#E2E2DC] bg-[#FFFFFF] p-3 hover:border-[#111110] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#C2410C]">
                    {item.label}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#111110]">{item.prompt}</p>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[#EAEAE6] bg-[#FFFFFF] p-5 space-y-3 text-xs text-[#5E5D58]">
            <div className="flex items-center gap-2 font-semibold text-[#111110]">
              <ShieldCheck className="h-4 w-4 text-[#15803D]" />
              <span>{locale === 'hi' ? 'सुरक्षा एवं गोपनीयता सीमाएँ' : 'Safeguards & Grounding'}</span>
            </div>
            <p className="leading-relaxed">{copy.safetyNotice}</p>
            <div className="pt-2 border-t border-[#EAEAE6] flex flex-wrap gap-3">
              <Link
                href={`/${locale}/planner`}
                className="inline-flex items-center gap-1 font-semibold text-[#C2410C] hover:underline"
              >
                <Route className="h-3.5 w-3.5" />
                {WEB_COPY[locale].nav.planner}
              </Link>
              <Link
                href={`/${locale}/map`}
                className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
              >
                <Compass className="h-3.5 w-3.5" />
                {WEB_COPY[locale].nav.map}
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
