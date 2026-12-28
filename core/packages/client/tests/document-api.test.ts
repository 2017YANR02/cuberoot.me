import { expect, it, vi } from 'vitest';
import { normalizeDocumentId } from '@/lib/document-api';

vi.mock('@/lib/session-fetch', () => ({ sessionFetch: vi.fn() }));
vi.mock('@/lib/api-base', () => ({ apiUrl: (path: string) => path }));
vi.mock('@/lib/admin-api', () => ({ authHeaders: () => ({}), handleApi: (response: Response) => response.json() }));

it('uses one canonical room for either spelling of a valid document or sheet ID', () => {
  const id = 'fdf304af-11c7-4551-abd9-d12651e2c9d8';
  expect(normalizeDocumentId(id.toUpperCase())).toBe(id);
  expect(normalizeDocumentId(id)).toBe(id);
});

it.each(['', 'people', 'fdf304af-11c7-4551-abd9', '00000000-0000-0000-0000-00000000000z'])(
  'treats %s as a missing file before initiating a request or joining a room',
  id => expect(normalizeDocumentId(id)).toBe(''),
);
