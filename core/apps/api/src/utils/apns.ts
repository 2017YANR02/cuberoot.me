import { fitPushBody, pushOpen, pushExpiry, type NotificationPushInput } from './push_message.js';
import { readFileSync } from 'node:fs';
import { connect, type ClientHttp2Session } from 'node:http2';
import jwt from 'jsonwebtoken';
import { readApnsConfig, type ApnsEnvironment } from './apns_config.js';

export type { ApnsEnvironment } from './apns_config.js';
export class ApnsError extends Error {
  constructor(public readonly status: number, public readonly reason: string) {
    super(`apns ${status} ${reason}`);
  }
  get invalidDevice(): boolean { return this.reason === 'Unregistered' || this.reason === 'BadDeviceToken' || this.reason === 'DeviceTokenNotForTopic'; }
  get retryable(): boolean { return this.status === 429 || this.status >= 500 || this.reason === 'ExpiredProviderToken'; }
}
export function apnsConfig(appId: string, environment: ApnsEnvironment) {
  return readApnsConfig(appId, process.env, environment);
}
const sessions = new Map<string, ClientHttp2Session>();
const tokens = new Map<string, { token: string; expires: number }>();
function providerToken(config: NonNullable<ReturnType<typeof apnsConfig>>, identity: string): string {
  const cached = tokens.get(identity);
  if (cached && cached.expires > Date.now()) return cached.token;
  const token = jwt.sign({ iss: config.teamId, iat: Math.floor(Date.now() / 1000) }, readFileSync(config.keyPath),
    { algorithm: 'ES256', keyid: config.keyId });
  tokens.set(identity, { token, expires: Date.now() + 50 * 60_000 });
  return token;
}
function sessionFor(origin: string, identity: string): ClientHttp2Session {
  const sessionKey = JSON.stringify([origin, identity]);
  const existing = sessions.get(sessionKey);
  if (existing && !existing.closed && !existing.destroyed) return existing;
  const session = connect(origin);
  sessions.set(sessionKey, session);
  const forget = () => { if (sessions.get(sessionKey) === session) sessions.delete(sessionKey); };
  session.on('error', () => { forget(); session.destroy(); });
  session.on('goaway', () => { forget(); session.close(); });
  session.on('close', forget);
  session.setTimeout(60_000, () => session.close());
  session.unref();
  return session;
}
export type ApnsRecordInput = NotificationPushInput;
export function apnsPayload(input: ApnsRecordInput) {
  const opened = pushOpen(input);
  const payload = (body: string) => ({ aps: { alert: { title: input.title, body },
    sound: 'default', 'thread-id': opened.kind }, ...opened });
  const body = fitPushBody(input.excerpt || input.title, 4096, text => JSON.stringify(payload(text)));
  return payload(body);
}
export async function sendApnsRecord(appId: string, environment: ApnsEnvironment, input: ApnsRecordInput): Promise<void> {
  const config = apnsConfig(appId, environment);
  if (!config) throw new Error('APNs not configured');
  const body = JSON.stringify(apnsPayload(input));
  if (Buffer.byteLength(body) > 4096) throw new Error('APNs payload too large');
  const identity = JSON.stringify([config.teamId, config.keyId, config.keyPath]);
  const token = providerToken(config, identity);
  const origin = environment === 'sandbox' ? 'https://api.sandbox.push.apple.com' : 'https://api.push.apple.com';
  await new Promise<void>((resolve, reject) => {
    const request = sessionFor(origin, identity).request({ ':method': 'POST', ':path': `/3/device/${input.clientId}`,
      authorization: `bearer ${token}`, 'apns-topic': config.topic, 'apns-push-type': 'alert',
      'apns-priority': '10', 'apns-expiration': String(Math.floor(pushExpiry(input) / 1000)),
      'apns-collapse-id': `${input.kind ?? 'wca_record'}:${input.notificationId}` });
    let status = 0;
    let response = '';
    request.setEncoding('utf8');
    request.on('response', headers => { status = Number(headers[':status']); });
    request.on('data', chunk => { response += chunk; if (response.length > 8192) request.destroy(new Error('APNs invalid response')); });
    request.setTimeout(12_000, () => request.destroy(new Error('APNs timeout')));
    request.on('error', () => reject(new Error('APNs transport failed')));
    request.on('end', () => {
      if (status === 200) { resolve(); return; }
      let reason = 'Unknown';
      try { const parsed = JSON.parse(response); if (typeof parsed.reason === 'string' && /^[A-Za-z]{1,64}$/.test(parsed.reason)) reason = parsed.reason; } catch { /* No response body is retained. */ }
      if (reason === 'ExpiredProviderToken' && tokens.get(identity)?.token === token) tokens.delete(identity);
      reject(new ApnsError(status || 503, reason));
    });
    request.end(body);
  });
}
