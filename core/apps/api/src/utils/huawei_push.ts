import { milestoneKinds } from '@cuberoot/shared/competition-notifications';
import { readFile } from 'node:fs/promises';
import jwt from 'jsonwebtoken';
import { notificationOpenUrl } from '@cuberoot/shared/notification-push';
import { fitPushBody, pushTtlSeconds, pushOpen, type NotificationPushInput } from './push_message.js';

export function huaweiConfig(appId: string) {
  const project = process.env.HUAWEI_PUSH_PROJECT_ID ?? '';
  const keyFile = process.env.HUAWEI_PUSH_SERVICE_ACCOUNT_FILE;
  return process.env.RECORD_PUSH_ENABLED === '1' && appId === 'me.cuberoot.app' && /^\d{1,32}$/.test(project) && keyFile
    ? { project, keyFile } : null;
}

let cached: { keyFile: string; expires: number; value: string } | undefined;
// Huawei scopes service categories to declared scenarios. Other inbox events
// still reach the system notification channel under its general content category.
const huaweiCategories = new Map<string, string>([
  ['friend_message', 'IM'],
  ['cal_reminder', 'WORK'],
  ...milestoneKinds.map(kind => [kind, 'SUBSCRIPTION'] as const),
  ['wca_result_change', 'SUBSCRIPTION'],
  ['wca_record', 'SUBSCRIPTION'],
  ['comp_announcement', 'SUBSCRIPTION'],
]);

async function serviceToken(keyFile: string) {
  if (cached?.keyFile === keyFile && cached.expires > Date.now()) return cached.value;
  const key = JSON.parse(await readFile(keyFile, 'utf8')) as { private_key?: string; key_id?: string; sub_account?: string };
  if (!key.key_id || !key.sub_account || !key.private_key) throw new Error('Invalid Huawei service account');
  const value = jwt.sign({}, key.private_key, { algorithm: 'PS256', keyid: key.key_id, issuer: key.sub_account,
    audience: 'https://oauth-login.cloud.huawei.com/oauth2/v3/token', expiresIn: 3600 });
  cached = { keyFile, expires: Date.now() + 50 * 60_000, value };
  return value;
}

export async function sendHuawei(appId: string, input: NotificationPushInput, sourceKind: string) {
  const config = huaweiConfig(appId);
  if (!config) throw new Error('Huawei push not configured');
  const uri = notificationOpenUrl(appId, pushOpen(input));
  const category = huaweiCategories.get(sourceKind) ?? 'MARKETING';
  const ttl = pushTtlSeconds(input);
  const requestBody = (body: string, tokens: string[]) => JSON.stringify({
    payload: { notification: { category, title: input.title, body, clickAction: { actionType: 1, uri },
      foregroundShow: true, notifyId: input.notificationId % 2147483646 + 1 } },
    target: { token: tokens }, pushOptions: { ttl },
  });
  const body = fitPushBody(input.excerpt || input.title, 4096, text => requestBody(text, []));
  const token = await serviceToken(config.keyFile);
  const response = await fetch(`https://push-api.cloud.huawei.com/v3/${config.project}/messages:send`, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, 'push-type': '0' },
    body: requestBody(body, [input.clientId]),
  });
  if (response.status === 401) cached = undefined;
  if (!response.ok) throw new Error(`huawei push ${response.status}`);
  const data = await response.json() as { code?: string };
  if (data.code !== '80000000') throw new Error(`huawei push ${/^\d{8}$/.test(data.code ?? '') ? data.code : 'failed'}`);
}
