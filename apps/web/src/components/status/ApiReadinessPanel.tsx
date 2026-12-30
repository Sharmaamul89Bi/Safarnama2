'use client';

import type { HealthPayload, Locale, ReadinessPayload } from '@safarnama/shared-types';
import { ArrowUpRight, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { createBrowserApiClient } from '@/lib/api';
import { WEB_COPY } from '@/lib/i18n';
import { Button } from '../ui/Button';
import { ErrorState, LoadingState } from '../ui/StateFeedback';

interface ApiReadinessPanelProps {
  locale: Locale;
}

interface ProbeSnapshot {
  health: HealthPayload | null;
  readiness: ReadinessPayload | null;
  readinessDegradedNote?: string;
  requestId?: string;
}

export function ApiReadinessPanel({ locale }: ApiReadinessPanelProps) {
  const [snapshot, setSnapshot] = useState<ProbeSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const copy = WEB_COPY[locale];

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    const client = createBrowserApiClient();

    try {
      const healthRes = await client.getHealth();
      if (!healthRes.success) {
        setErrorMessage(healthRes.error.message);
        setLoading(false);
        return;
      }

      let readiness: ReadinessPayload | null = null;
      let readinessDegradedNote: string | undefined;
      try {
        const readyRes = await client.getReadiness();
        if (readyRes.success) {
          readiness = readyRes.data;
        }
      } catch (err) {
        readinessDegradedNote =
          err instanceof Error ? err.message : 'Database readiness probe returned 503';
      }

      setSnapshot({
        health: healthRes.data,
        readiness,
        readinessDegradedNote,
        requestId: healthRes.meta.requestId,
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to reach NestJS API');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  if (loading && !snapshot) {
    return <LoadingState title={copy.states.loadingTitle} body={copy.states.loadingBody} />;
  }

  if (errorMessage) {
    return (
      <ErrorState
        title={copy.states.errorTitle}
        body={errorMessage}
        retryLabel={copy.states.errorRetry}
        onRetry={() => void loadStatus()}
      />
    );
  }

  return (
    <div className="rounded-3xl bg-[#F5F5F3] p-6 sm:p-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/[0.06] pb-6">
        <div>
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111110]">
            {copy.statusPage.title}
          </h2>
          <p className="mt-1 text-sm text-[#5E5D58]">{copy.statusPage.subtitle}</p>
        </div>

        <Button variant="primary" size="sm" onClick={() => void loadStatus()} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{copy.statusPage.refreshBtn}</span>
        </Button>
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-5">
          <dt className="text-xs font-medium text-[#8A8984]">{copy.statusPage.livenessLabel}</dt>
          <dd className="mt-2 font-mono text-lg font-semibold text-[#111110] tabular-nums">
            {snapshot?.health?.status.toUpperCase() ?? 'UNKNOWN'}
          </dd>
        </div>

        <div className="rounded-2xl bg-white p-5">
          <dt className="text-xs font-medium text-[#8A8984]">{copy.statusPage.readinessLabel}</dt>
          <dd className="mt-2 font-mono text-lg font-semibold text-[#111110] tabular-nums">
            {snapshot?.readiness ? 'READY' : 'DEGRADED'}
          </dd>
        </div>

        <div className="rounded-2xl bg-white p-5">
          <dt className="text-xs font-medium text-[#8A8984]">{copy.statusPage.databaseLabel}</dt>
          <dd className="mt-2 font-mono text-sm font-medium text-[#111110]">
            {snapshot?.readiness
              ? `up (${snapshot.readiness.checks.database.latencyMs ?? 0} ms)`
              : 'offline (start Docker Postgres)'}
          </dd>
        </div>

        <div className="rounded-2xl bg-white p-5">
          <dt className="text-xs font-medium text-[#8A8984]">{copy.statusPage.postgisLabel}</dt>
          <dd className="mt-2 font-mono text-sm font-medium text-[#111110]">
            {snapshot?.readiness?.checks.database.postgisVersion ?? 'pending DB connection'}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#8A8984]">
        <span className="font-mono tabular-nums">
          x-request-id: {snapshot?.requestId ?? 'n/a'}
        </span>
        {snapshot?.readinessDegradedNote ? <span>{snapshot.readinessDegradedNote}</span> : null}
        <a
          href="/api/docs"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-[#111110] hover:text-[#C2410C]"
        >
          {copy.statusPage.openapiLink}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
