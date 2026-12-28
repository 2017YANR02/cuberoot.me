import type { DownloadReport, StoreSnapshot, AnalyticsReportAudience, ProductAnalyticsReport } from '@cuberoot/shared/product-analytics';
import { apiUrl } from './api-base';
import { authHeaders, handleApi } from './admin-api';
import { sessionFetch } from './session-fetch';

export type ProductAnalyticsSnapshot = ProductAnalyticsReport & { generatedAt?: string };

export async function fetchProductAnalytics(
  days: number,
  audience: AnalyticsReportAudience,
  signal?: AbortSignal,
  refresh = false,
): Promise<ProductAnalyticsSnapshot | null> {
  const query = new URLSearchParams({ v: '3', days: String(days), audience });
  if (refresh) query.set('refresh', '1');
  const response = await sessionFetch(apiUrl(`/v1/platform/admin/product-analytics?${query}`), {
    headers: authHeaders(false), cache: 'no-store', signal,
  });
  if (response.status === 202) return null;
  return handleApi<ProductAnalyticsSnapshot>(response);
}

export async function fetchDownloadAnalytics(signal: AbortSignal) {
  return handleApi<DownloadReport>(await sessionFetch(apiUrl('/v1/admin/downloads?v=2'), {
    headers: authHeaders(false), cache: 'no-store', signal,
  }));
}

export async function saveDownloadSnapshot(row: StoreSnapshot) {
  return handleApi<StoreSnapshot>(await sessionFetch(apiUrl('/v1/admin/downloads/store'), {
    headers: authHeaders(), method: 'PUT', body: JSON.stringify(row), cache: 'no-store',
  }));
}
