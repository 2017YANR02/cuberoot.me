import { isAndroidPushAppId, notificationOpenUrl, type ANDROID_PUSH_APP_IDS } from '@cuberoot/shared/notification-push';
import { pushOpen, pushExpiry, type NotificationPushInput } from './push_message.js';
import { recordPushUrl } from './record_push_link.js';
import { createHash } from 'node:crypto';

interface GetuiConfig { appId: string; appKey: string; masterSecret: string }
const prefixes: Record<typeof ANDROID_PUSH_APP_IDS[number], string> = {
  'me.cuberoot.app': 'GETUI_',
  'me.cuberoot.app.debug': 'GETUI_DEBUG_',
  'me.cuberoot.app.huawei': 'GETUI_HUAWEI_',
};
export function getuiConfig(appId: string): GetuiConfig | null {
  if (!isAndroidPushAppId(appId) || process.env.RECORD_PUSH_ENABLED !== '1') return null;
  const prefix = prefixes[appId];
  const values = ['APP_ID', 'APP_KEY', 'MASTER_SECRET'].map(key => process.env[prefix + key]?.trim());
  return values.every(Boolean) ? { appId: values[0]!, appKey: values[1]!, masterSecret: values[2]! } : null;
}

interface Reply { code: number; data?: Record<string, unknown> }
const tokens = new Map<string, { token: string; expires: number }>();
async function request(config: GetuiConfig, path: string, body: unknown, token?: string): Promise<Reply> {
  const response = await fetch(`https://restapi.getui.com/v2/${encodeURIComponent(config.appId)}${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { token } : {}) },
    body: JSON.stringify(body), signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`getui HTTP ${response.status}`);
  const reply = await response.json() as Reply;
  if (typeof reply.code !== 'number') throw new Error('getui invalid response');
  return reply;
}

async function tokenFor(config: GetuiConfig): Promise<string> {
  const cached = tokens.get(config.appId);
  if (cached && cached.expires > Date.now() + 60_000) return cached.token;
  const timestamp = String(Date.now());
  const sign = createHash('sha256').update(config.appKey + timestamp + config.masterSecret).digest('hex');
  const reply = await request(config, '/auth', { appkey: config.appKey, timestamp, sign });
  if (reply.code !== 0 || typeof reply.data?.token !== 'string' || !Number.isFinite(Number(reply.data.expire_time))) {
    throw new Error(`getui auth ${reply.code}`);
  }
  tokens.set(config.appId, { token: reply.data.token, expires: Number(reply.data.expire_time) });
  return reply.data.token;
}

export function recordPushPayload(input: NotificationPushInput & { requestId: string }, appId = 'me.cuberoot.app') {
  const opened = pushOpen(input);
  const deepLink = notificationOpenUrl(appId, opened);
  const intent = deepLink.replace(appId + ':', 'intent:') + '#Intent;scheme=' + appId
    + ';launchFlags=0x14000000;package=' + appId + ';component=' + appId + '/me.cuberoot.app.MainActivity;end';
  const title = Array.from(input.title);
  const body = Array.from(input.excerpt || input.title);
  const notification = {
    ...((input.pushVersion ?? 1) >= 2 ? { click_type: 'intent', intent } : { click_type: 'url', url: recordPushUrl(input.link) }),
    notify_id: (input.notificationId % 2_147_483_646) + 1,
  };
  return { request_id: input.requestId, audience: { cid: [input.clientId] },
    settings: { ttl: Math.max(1, Math.floor(pushExpiry(input) - Date.now())) }, push_message: { notification: {
      ...notification, title: title.slice(0, 50).join(''), body: body.slice(0, 256).join(''),
      ...(body.length > 256 && { big_text: body.slice(0, 512).join('') }),
    } },
    push_channel: { android: { ups: { notification: { ...notification, title: title.slice(0, 32).join(''), body: body.slice(0, 100).join('') } } } } };
}

export async function sendRecordPush(appId: string, input: Parameters<typeof recordPushPayload>[0]): Promise<void> {
  const config = getuiConfig(appId);
  if (!config) throw new Error('getui not configured');
  let token = await tokenFor(config);
  let reply = await request(config, '/push/single/cid', recordPushPayload(input, appId), token);
  if (reply.code === 10001) {
    tokens.delete(config.appId);
    token = await tokenFor(config);
    reply = await request(config, '/push/single/cid', recordPushPayload(input, appId), token);
  }
  if (reply.code !== 0) throw new Error(`getui push ${reply.code}`);
  const statuses = Object.values(reply.data ?? {}).flatMap(task =>
    task && typeof task === 'object' ? Object.values(task) : []);
  if (!statuses.some(status => status === 'successed_online' || status === 'successed_offline')) {
    throw new Error('getui did not accept recipient');
  }
}
