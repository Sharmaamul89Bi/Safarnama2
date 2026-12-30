import { SafarnamaApiClient } from '@safarnama/api-client';
import { getInternalApiUrl } from './env';
import { fetchWithCatalogFallback } from './server-catalog';

export function createServerApiClient(): SafarnamaApiClient {
  return new SafarnamaApiClient({
    baseUrl: `${getInternalApiUrl()}/api/v1`,
    fetchImpl: fetchWithCatalogFallback,
  });
}
