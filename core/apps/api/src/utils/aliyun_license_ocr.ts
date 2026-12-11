import { createHash, createHmac, randomBytes } from 'node:crypto';
import { HTTPException } from 'hono/http-exception';
import { licenseImage } from './enterprise_verification.js';

export type RecognizedEnterpriseLicense = {
  legalName: string;
  creditCode: string;
  representative: string;
};

const DEFAULT_ENDPOINT = 'ocr-api.cn-hangzhou.aliyuncs.com';
const API_ACTION = 'RecognizeBusinessLicense';
const API_VERSION = '2021-07-07';
const REQUEST_TIMEOUT_MS = 15_000;

export function aliyunLicenseOcrEnabled(): boolean {
  return process.env.ALIYUN_OCR_ENABLED === 'true'
    && Boolean(process.env.ALIYUN_OCR_ACCESS_KEY_ID?.trim() && process.env.ALIYUN_OCR_ACCESS_KEY_SECRET?.trim());
}

function ocrConfig() {
  if (!aliyunLicenseOcrEnabled()) {
    throw new HTTPException(503, { message: 'Business license OCR is not enabled' });
  }
  const endpoint = (process.env.ALIYUN_OCR_ENDPOINT ?? DEFAULT_ENDPOINT)
    .trim().replace(/^https?:\/\//i, '').replace(/\/+$/g, '');
  if (!/^[a-z0-9.-]+$/i.test(endpoint)) {
    throw new HTTPException(503, { message: 'Business license OCR endpoint is invalid' });
  }
  return {
    accessKeyId: process.env.ALIYUN_OCR_ACCESS_KEY_ID!.trim(),
    accessKeySecret: process.env.ALIYUN_OCR_ACCESS_KEY_SECRET!.trim(),
    endpoint,
  };
}

function sha256Hex(data: Buffer | string) {
  return createHash('sha256').update(data).digest('hex');
}

function buildAcs3Headers(params: {
  accessKeyId: string;
  accessKeySecret: string;
  host: string;
  body: Buffer;
}) {
  const payloadHash = sha256Hex(params.body);
  const acsDate = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const nonce = randomBytes(16).toString('hex');
  const canonicalMap: Record<string, string> = {
    'content-type': 'application/octet-stream',
    host: params.host,
    'x-acs-action': API_ACTION,
    'x-acs-content-sha256': payloadHash,
    'x-acs-date': acsDate,
    'x-acs-signature-nonce': nonce,
    'x-acs-version': API_VERSION,
  };
  const keys = Object.keys(canonicalMap).sort();
  const canonicalHeaders = keys.map(key => `${key}:${canonicalMap[key]}\n`).join('');
  const signedHeaders = keys.join(';');
  const canonicalRequest = ['POST', '/', '', canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const stringToSign = `ACS3-HMAC-SHA256\n${sha256Hex(canonicalRequest)}`;
  const signature = createHmac('sha256', params.accessKeySecret).update(stringToSign).digest('hex');
  return {
    'Content-Type': 'application/octet-stream',
    'x-acs-action': API_ACTION,
    'x-acs-content-sha256': payloadHash,
    'x-acs-date': acsDate,
    'x-acs-signature-nonce': nonce,
    'x-acs-version': API_VERSION,
    Authorization: `ACS3-HMAC-SHA256 Credential=${params.accessKeyId},SignedHeaders=${signedHeaders},Signature=${signature}`,
  };
}

function pickString(obj: Record<string, unknown> | null | undefined, keys: readonly string[]) {
  if (!obj) return '';
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function parsePayload(raw: unknown): RecognizedEnterpriseLicense {
  const root = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  let parsed: unknown = root.Data ?? root.data;
  if (typeof parsed === 'string') {
    try { parsed = JSON.parse(parsed); } catch { parsed = {}; }
  }
  const outer = parsed && typeof parsed === 'object' ? parsed as Record<string, unknown> : {};
  const inner = outer.data && typeof outer.data === 'object' ? outer.data as Record<string, unknown> : outer;
  const legalName = pickString(inner, ['companyName', 'CompanyName', 'name', 'Name', 'entName', 'enterpriseName']);
  const rawCode = pickString(inner, ['creditCode', 'CreditCode', 'regNumber', 'RegNumber', 'reg_num', 'creditNo'])
    .toUpperCase().replace(/\s+/g, '');
  const creditCode = /^[0-9A-Z]{18}$/.test(rawCode) ? rawCode : '';
  const representative = pickString(inner, ['legalPerson', 'LegalPerson', 'person', 'Person', 'operName']);
  if (!legalName && !creditCode && !representative) {
    throw new HTTPException(400, { message: 'Could not recognize business license details' });
  }
  return { legalName, creditCode, representative };
}

export async function recognizeBusinessLicenseDataUrl(licenseDataUrl: unknown): Promise<RecognizedEnterpriseLicense> {
  const validated = licenseImage(licenseDataUrl);
  const base64 = validated.slice(validated.indexOf(',') + 1);
  const imageBuffer = Buffer.from(base64, 'base64');
  const config = ocrConfig();
  const headers = buildAcs3Headers({
    accessKeyId: config.accessKeyId,
    accessKeySecret: config.accessKeySecret,
    host: config.endpoint,
    body: imageBuffer,
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`https://${config.endpoint}/`, {
      method: 'POST',
      redirect: 'error',
      headers,
      body: new Uint8Array(imageBuffer),
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => null) as Record<string, unknown> | null;
    if (!response.ok) {
      const code = typeof payload?.Code === 'string' ? payload.Code : 'unknown';
      console.warn('[enterprise-license-ocr] provider failed', {
        httpStatus: response.status,
        code: /^[A-Za-z0-9._-]{1,64}$/.test(code) ? code : 'unknown',
      });
      if (response.status === 400 || code.includes('InvalidImage') || code.includes('IllegalImage')) {
        throw new HTTPException(400, { message: 'Could not recognize business license image' });
      }
      throw new HTTPException(503, { message: 'Business license OCR is temporarily unavailable' });
    }
    return parsePayload(payload);
  } catch (error) {
    if (error instanceof HTTPException) throw error;
    console.warn('[enterprise-license-ocr] transport error', error instanceof Error ? error.name : 'unknown');
    throw new HTTPException(503, { message: 'Business license OCR is temporarily unavailable' });
  } finally {
    clearTimeout(timer);
  }
}
