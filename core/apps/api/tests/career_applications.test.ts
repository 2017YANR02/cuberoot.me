import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { QueryRunner } from '../src/db/connection.js';
const mocks = vi.hoisted(() => ({ query: vi.fn(), requireAdmin: vi.fn(), checkRateLimit: vi.fn(), sendEmail: vi.fn() }));
vi.mock('../src/db/connection.js', () => ({ query: mocks.query, withTransaction: (run: (query: QueryRunner) => unknown) => run(mocks.query) }));
vi.mock('../src/utils/recon_helpers.js', () => ({ requireAdmin: mocks.requireAdmin, checkRateLimit: mocks.checkRateLimit }));
vi.mock('../src/utils/analytics_helpers.js', () => ({ getIp: () => '127.0.0.1' }));
vi.mock('../src/utils/session.js', () => ({ JWT_SECRET: 'fixture' }));
vi.mock('../src/utils/email.js', () => ({ emailConfigured: () => true, sendEmail: mocks.sendEmail }));
import { ADMIN_WCA_IDS } from '@cuberoot/shared/admin';
import { careerApplicationRoutes } from '../src/routes/career_applications.js';
const id = 'a583944b-1fb2-4f2e-a372-a9cda825bc64';
function application() {
  const form = new FormData();
  for (const [key, value] of Object.entries({ id, position: 'engineering', city: 'shanghai', wcaId: '2017yanr02', name: 'Test', phone: '123456', email: 'test@example.test', education: '', experience: '', channel: '', consent: 'yes' })) form.set(key, value);
  form.set('resume', new File(['%PDF-1.4 test'], 'resume.pdf', { type: 'application/pdf' }));
  return form;
}
describe('career applications', () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.requireAdmin.mockRejectedValue(new Error('Not authorized')); });
  it('exposes only availability without returning applicant data', async () => {
    mocks.query.mockResolvedValue([]);
    const response = await careerApplicationRoutes.request('/career-applications/status');
    expect(await response.json()).toEqual({ available: true });
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(mocks.query.mock.calls[0][0]).toBe('SELECT 1 FROM career_applications LIMIT 1');
  });
  it('rejects anonymous access before querying applications or attachments', async () => {
    for (const path of ['/career-applications', `/career-applications/${id}/resume`]) {
      const response = await careerApplicationRoutes.request(path);
      expect(response.status).not.toBe(200);
      expect(response.headers.get('cache-control')).toBe('no-store');
    }
    expect(mocks.query).not.toHaveBeenCalled();
  });
  it('rejects missing consent and invalid attachment contents before saving', async () => {
    const missingConsent = application(); missingConsent.delete('consent');
    expect((await careerApplicationRoutes.request('/career-applications', { method: 'POST', body: missingConsent })).status).toBe(400);
    const invalid = application(); invalid.set('resume', new File(['not a pdf'], 'resume.pdf'));
    expect((await careerApplicationRoutes.request('/career-applications', { method: 'POST', body: invalid })).status).toBe(400);
    const invalidPhoto = application(); invalidPhoto.set('photo', new File(['not an image'], 'photo.'));
    expect((await careerApplicationRoutes.request('/career-applications', { method: 'POST', body: invalidPhoto })).status).toBe(400);
    expect(mocks.query).not.toHaveBeenCalled();
  });
  it('rejects oversized resume before saving', async () => {
    const form = application(); form.set('resume', new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'resume.pdf'));
    expect((await careerApplicationRoutes.request('/career-applications', { method: 'POST', body: form })).status).toBe(400);
    expect(mocks.query).not.toHaveBeenCalled();
  });
  it('saves an application once and rejects a reused id with changed content', async () => {
    mocks.query.mockImplementation(async (sql: string) => sql.includes('FROM auth_identities')
      ? [{ provider_uid: 'admin@example.test', lang: 'zh' }]
      : [{ id }]);
    const response = await careerApplicationRoutes.request('/career-applications', { method: 'POST', body: application() });
    expect(response.status).toBe(201); expect(response.headers.get('cache-control')).toBe('no-store');
    expect(mocks.query.mock.calls[0][1][12]).toBeInstanceOf(Buffer);
    await vi.waitFor(() => expect(mocks.sendEmail).toHaveBeenCalledTimes(ADMIN_WCA_IDS.length));
    expect(mocks.sendEmail.mock.calls[0][0]).toMatchObject({
      to: 'admin@example.test', text: expect.stringContaining('/admin?section=system&view=workspace'),
    });
    const hash = mocks.query.mock.calls[0][1][1];
    const notifications = mocks.query.mock.calls.filter(([sql]) => sql.includes('INSERT INTO notifications'));
    expect(notifications.map(([, params]) => params[0])).toEqual(ADMIN_WCA_IDS);
    expect(notifications[0][1]).toMatchObject({ 1: 'career_application', 6: '/admin?section=system&view=workspace', 7: id });

    mocks.query.mockClear();
    mocks.query.mockResolvedValueOnce([]).mockResolvedValueOnce([{ payload_hash: hash }]);
    expect((await careerApplicationRoutes.request('/career-applications', { method: 'POST', body: application() })).status).toBe(201);
    mocks.query.mockResolvedValueOnce([]).mockResolvedValueOnce([{ payload_hash: 'different' }]);
    expect((await careerApplicationRoutes.request('/career-applications', { method: 'POST', body: application() })).status).toBe(409);
    expect(mocks.query.mock.calls.some(([sql]) => sql.includes('INSERT INTO notifications'))).toBe(false);
  });
  it.each(['engineering', 'content-operations', 'partnerships'])('saves Shanghai internship applications for %s', async position => {
    mocks.query.mockResolvedValue([{ id }]);
    const form = application(); form.set('position', position); form.set('city', 'shanghai-internship');
    form.set('computer', 'macOS · MacBook Air M3 13-inch'); form.set('mobile', 'iOS · iPhone 16');
    form.set('aiTools', 'Claude、Codex\nChatGPT'); form.set('aiSubscriptionCost', '40 美元/月');
    form.set('github', 'https://github.com/example/project'); form.set('website', 'https://example.com');
    const response = await careerApplicationRoutes.request('/career-applications', { method: 'POST', body: form });
    expect(response.status).toBe(201);
    expect(mocks.query.mock.calls[0][1].slice(2, 4)).toEqual([position, 'shanghai-internship']);
    expect(mocks.query.mock.calls[0][1].slice(16)).toEqual(['macOS · MacBook Air M3 13-inch', 'iOS · iPhone 16', 'Claude、Codex\r\nChatGPT', '40 美元/月', 'https://github.com/example/project', 'https://example.com', '2017YANR02', null]);
  });
  it('accepts a self-reported average when the applicant has no WCA ID', async () => {
    mocks.query.mockResolvedValue([{ id }]);
    const form = application();
    form.delete('wcaId');
    form.set('cubeAverage', '25 秒');
    expect((await careerApplicationRoutes.request('/career-applications', { method: 'POST', body: form })).status).toBe(201);
    expect(mocks.query.mock.calls[0][1].slice(-2)).toEqual([null, '25 秒']);
  });
  it.each([['', '  '], ['invalid', ''], ['2017YANR02', '25 秒']])('rejects invalid cubing answers %s / %s', async (wcaId, cubeAverage) => {
    const form = application();
    form.set('wcaId', wcaId);
    form.set('cubeAverage', cubeAverage);
    expect((await careerApplicationRoutes.request('/career-applications', { method: 'POST', body: form })).status).toBe(400);
    expect(mocks.query).not.toHaveBeenCalled();
  });
  it.each([['aiTools', 501], ['aiSubscriptionCost', 201]])('rejects oversized %s before saving', async (field, length) => {
    const form = application(); form.set(field, 'x'.repeat(length));
    expect((await careerApplicationRoutes.request('/career-applications', { method: 'POST', body: form })).status).toBe(400);
    expect(mocks.query).not.toHaveBeenCalled();
  });
  it.each(['github', 'website'])('rejects invalid %s URLs before saving', async field => {
    const form = application(); form.set(field, 'javascript:alert(1)');
    expect((await careerApplicationRoutes.request('/career-applications', { method: 'POST', body: form })).status).toBe(400);
    expect(mocks.query).not.toHaveBeenCalled();
  });
  it('rejects oversized device descriptions before saving', async () => {
    const form = application(); form.set('computer', 'x'.repeat(201));
    expect((await careerApplicationRoutes.request('/career-applications', { method: 'POST', body: form })).status).toBe(400);
    expect(mocks.query).not.toHaveBeenCalled();
  });
  it.each(['invalid', 'remote-internship'])('rejects %s before saving', async city => {
    const form = application(); form.set('city', city);
    expect((await careerApplicationRoutes.request('/career-applications', { method: 'POST', body: form })).status).toBe(400);
    expect(mocks.query).not.toHaveBeenCalled();
  });
  it('downloads only for an authorized administrator as an attachment', async () => {
    mocks.requireAdmin.mockResolvedValue({ isAdmin: true });
    mocks.query.mockResolvedValue([{ data: Buffer.from('%PDF-1.4 test'), ext: 'pdf' }]);
    const response = await careerApplicationRoutes.request(`/career-applications/${id}/resume`);
    expect(response.status).toBe(200); expect(response.headers.get('content-disposition')).toBe('attachment; filename="resume.pdf"');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
  it('requires administrator access to delete, and deletes the entire application including its attachments', async () => {
    const denied = await careerApplicationRoutes.request(`/career-applications/${id}`, { method: 'DELETE' });
    expect(denied.status).not.toBe(200);
    expect(mocks.query).not.toHaveBeenCalled();
    mocks.requireAdmin.mockResolvedValue({ isAdmin: true });
    mocks.query.mockResolvedValue([]);
    const result = await careerApplicationRoutes.request(`/career-applications/${id}`, { method: 'DELETE' });
    expect(result.status).toBe(200);
    expect(result.headers.get('cache-control')).toBe('no-store');
    expect(mocks.query).toHaveBeenCalledWith('DELETE FROM career_applications WHERE id = ?', [id]);
    const invalid = await careerApplicationRoutes.request('/career-applications/not-a-uuid', { method: 'DELETE' });
    expect(invalid.status).toBe(404);
    expect(mocks.query).toHaveBeenCalledTimes(1);
  });
});
