import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aliyunLicenseOcrEnabled, recognizeBusinessLicenseDataUrl } from '../src/utils/aliyun_license_ocr.js';

const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jkV8AAAAASUVORK5CYII=';
const image = `data:image/png;base64,${png}`;
const origin = 'https://ocr-api.cn-hangzhou.aliyuncs.com/';
const fetchStub = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv('ALIYUN_OCR_ENABLED', 'true');
  vi.stubEnv('ALIYUN_OCR_ACCESS_KEY_ID', 'offline-key-id');
  vi.stubEnv('ALIYUN_OCR_ACCESS_KEY_SECRET', 'offline-only-fixture');
  vi.stubEnv('ALIYUN_OCR_ENDPOINT', 'ocr-api.cn-hangzhou.aliyuncs.com');
  vi.stubGlobal('fetch', fetchStub.mockReset());
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('Aliyun business license recognition', () => {
  it('requires the administrator opt-in and credentials before sending any image', async () => {
    vi.stubEnv('ALIYUN_OCR_ENABLED', 'false');
    expect(aliyunLicenseOcrEnabled()).toBe(false);
    await expect(recognizeBusinessLicenseDataUrl(image)).rejects.toMatchObject({ status: 503 });
    vi.stubEnv('ALIYUN_OCR_ENABLED', 'true');
    vi.stubEnv('ALIYUN_OCR_ACCESS_KEY_SECRET', '');
    expect(aliyunLicenseOcrEnabled()).toBe(false);
    await expect(recognizeBusinessLicenseDataUrl(image)).rejects.toMatchObject({ status: 503 });
    expect(fetchStub).not.toHaveBeenCalled();
  });
  it('sends the original image with signed ACS headers and decodes the provider result', async () => {
    const data = { companyName: ' 测试单位 ', creditCode: '91310000test012345', legalPerson: '测试代表' };
    fetchStub.mockResolvedValue(Response.json({ Data: JSON.stringify({ data }) }));
    await expect(recognizeBusinessLicenseDataUrl(image)).resolves.toEqual({
      legalName: '测试单位', creditCode: '91310000TEST012345', representative: '测试代表',
    });
    const bytes = Buffer.from(png, 'base64');
    expect(fetchStub).toHaveBeenCalledWith(origin, expect.objectContaining({
      method: 'POST', redirect: 'error', body: new Uint8Array(bytes), headers: expect.objectContaining({
        'Content-Type': 'application/octet-stream', 'x-acs-action': 'RecognizeBusinessLicense',
        'x-acs-version': '2021-07-07', 'x-acs-content-sha256': createHash('sha256').update(bytes).digest('hex'),
        Authorization: expect.stringMatching(/^ACS3-HMAC-SHA256 Credential=offline-key-id,SignedHeaders=[\w;-]+,Signature=[0-9a-f]{64}$/),
      }),
    }));
  });
  it('validates the file before calling the provider', async () => {
    await expect(recognizeBusinessLicenseDataUrl(image.replace('image/png', 'image/jpeg'))).rejects.toMatchObject({ status: 400 });
    expect(fetchStub).not.toHaveBeenCalled();
  });
  it('returns a generic service failure without exposing provider diagnostics', async () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    fetchStub.mockResolvedValue(Response.json({ Code: 'AccessDenied', Message: 'provider-private-detail' }, { status: 403 }));
    await expect(recognizeBusinessLicenseDataUrl(image)).rejects.toMatchObject({
      status: 503, message: 'Business license OCR is temporarily unavailable',
    });
    expect(JSON.stringify(warning.mock.calls)).not.toContain('provider-private-detail');
  });
});
