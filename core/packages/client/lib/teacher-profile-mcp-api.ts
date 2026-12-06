import { apiUrl } from './api-base';
import { authHeaders, handleApi } from './admin-api';
import { sessionFetch } from './session-fetch';

export interface TeacherMcpToken {
  id: string;
  label: string;
  tokenPrefix: string;
  scopes: string[];
  expiresAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

const url = (id: number) => apiUrl(`/v1/teachers/${id}/mcp-tokens`);

export async function listTeacherMcpTokens(id: number) {
  return (await handleApi<{ records: TeacherMcpToken[] }>(await sessionFetch(url(id), {
    headers: authHeaders(false), cache: 'no-store',
  }))).records;
}

export async function createTeacherMcpToken(id: number, input: { label: string; scope: 'read' | 'write'; expiresInDays: 7 | 30 | 90 }) {
  return handleApi<{ token: string; record: TeacherMcpToken }>(await sessionFetch(url(id), {
    method: 'POST', headers: authHeaders(), body: JSON.stringify(input), cache: 'no-store',
  }));
}

export async function revokeTeacherMcpToken(id: number, tokenId: string) {
  await handleApi(await sessionFetch(`${url(id)}/${encodeURIComponent(tokenId)}`, {
    method: 'DELETE', headers: authHeaders(false), cache: 'no-store',
  }));
}
