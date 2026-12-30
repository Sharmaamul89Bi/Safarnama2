import { describe, expect, it } from 'vitest';
import { resolveCatalogFallback } from './server-catalog';

async function getJson<T>(path: string): Promise<{ success: boolean; data: T } | null> {
  const res = resolveCatalogFallback(new URL(`http://local${path}`), 'GET');
  if (!res) return null;
  return (await res.json()) as { success: boolean; data: T };
}

describe('embedded server catalog fallback', () => {
  it('serves all 102 published destinations and 36 states/UTs', async () => {
    const dests = await getJson<{ items: Array<{ slug: string }> }>(
      '/api/v1/destinations?locale=en&limit=150',
    );
    const states = await getJson<{ items: Array<{ code: string }> }>('/api/v1/states?limit=50');
    const cats = await getJson<Array<{ slug: string }>>('/api/v1/categories');
    const regions = await getJson<Array<{ slug: string }>>('/api/v1/regions');

    expect(dests?.success).toBe(true);
    expect(dests?.data.items).toHaveLength(102);
    expect(states?.data.items).toHaveLength(36);
    expect(cats?.data).toHaveLength(14);
    expect(regions?.data).toHaveLength(8);
  });

  it('serves full article detail and nearby recommendations', async () => {
    const detail = await getJson<{
      name: string;
      historySummary: string;
      attractions: unknown[];
      dailyBudgetBenchmarksInr: { midrange: number };
    }>('/api/v1/destinations/pachmarhi?locale=en');
    const nearby = await getJson<Array<{ slug: string }>>(
      '/api/v1/destinations/nearby?lat=22.7196&lng=75.8577&radiusKm=250&limit=10',
    );

    expect(detail?.data.name).toContain('Pachmarhi');
    expect(detail?.data.historySummary.length).toBeGreaterThan(20);
    expect(detail?.data.attractions.length).toBeGreaterThan(0);
    expect(detail?.data.dailyBudgetBenchmarksInr.midrange).toBeGreaterThan(0);
    expect(nearby?.data.some((d) => d.slug === 'mandu-mandav')).toBe(true);
  });

  it('serves map config, attractions, and virtual scenes', async () => {
    const mapCfg = await getJson<{ provider: string }>('/api/v1/maps/config');
    const attrs = await getJson<{ items: unknown[] }>('/api/v1/attractions?limit=150');
    const scenes = await getJson<unknown[]>('/api/v1/virtual/scenes');

    expect(mapCfg?.data.provider).toBe('none');
    expect(attrs?.data.items.length).toBeGreaterThan(50);
    expect(scenes?.data).toHaveLength(3);
  });
});
