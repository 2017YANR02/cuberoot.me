import { notificationOpenUrl } from '@cuberoot/shared/notification-push';
import { isWnsChannel } from './push_device.js';
import { fitPushBody, pushTtlSeconds, pushOpen, type NotificationPushInput } from './push_message.js';

const guid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
export function wnsConfig(appId: string) {
  const tenant = process.env.WNS_TENANT_ID ?? '';
  const client = process.env.WNS_CLIENT_ID ?? '';
  const secret = process.env.WNS_CLIENT_SECRET;
  return process.env.RECORD_PUSH_ENABLED === '1' && appId === 'me.cuberoot.desktop'
    && guid.test(tenant) && guid.test(client) && secret ? { tenant, client, secret } : null;
}

let cached: { identity: string; value: string; expires: number } | undefined;
async function accessToken(config: NonNullable<ReturnType<typeof wnsConfig>>) {
  const identity = config.tenant + '/' + config.client;
  if (cached?.identity === identity && cached.expires > Date.now() + 60_000) return cached.value;
  const res = await fetch(`https://login.microsoftonline.com/${config.tenant}/oauth2/v2.0/token`, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: config.client, client_secret: config.secret,
      scope: 'https://wns.windows.com/.default' }),
  });
  if (!res.ok) throw new Error(`wns auth ${res.status}`);
  const data = await res.json() as { access_token?: string; expires_in?: number };
  if (!data.access_token || !Number.isFinite(Number(data.expires_in))) throw new Error('Invalid WNS authorization response');
  cached = { identity, value: data.access_token, expires: Date.now() + Number(data.expires_in) * 1000 };
  return cached.value;
}

const xml = (s: string) => s.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export class ExpiredWnsChannel extends Error {}
export async function sendWns(appId: string, input: NotificationPushInput) {
  const config = wnsConfig(appId);
  if (!config || !isWnsChannel(input.clientId)) throw new Error('Invalid WNS destination');
  const launch = notificationOpenUrl('me.cuberoot.app', pushOpen(input));
  const toast = (text: string) => `<toast activationType="protocol" launch="${xml(launch)}"><visual><binding template="ToastGeneric"><text>${xml(input.title)}</text><text>${xml(text)}</text></binding></visual></toast>`;
  const body = toast(fitPushBody(input.excerpt || input.title, 5000, toast));
  const token = await accessToken(config);
  const response = await fetch(input.clientId, { method: 'POST', body, redirect: 'error', signal: AbortSignal.timeout(10000),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'text/xml', 'X-WNS-Type': 'wns/toast', 'X-WNS-RequestForStatus': 'true',
      'X-WNS-TTL': String(pushTtlSeconds(input)) } });
  if (response.status === 404 || response.status === 410) throw new ExpiredWnsChannel('Expired WNS channel');
  if (response.status === 401) cached = undefined;
  const status = response.headers.get('x-wns-notificationstatus') ?? response.headers.get('x-wns-status');
  if (!response.ok || status?.toLowerCase() !== 'received') throw new Error(`wns push ${response.status}`);
}
