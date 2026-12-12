import { isAndroidPushAppId } from '@cuberoot/shared/notification-push';
import type { PushTarget } from './push_provider.js';
import { createHash } from 'node:crypto';

/** The channel is supplied by a client. Never forward our bearer token outside WNS. */
export function isWnsChannel(value: string): boolean {
  if (value.length > 2048 || !/^https:\/\/[a-z0-9-]+\.notify\.windows\.com\/\?token=[a-z\d%+/=_-]+$/i.test(value)) return false;
  const url = new URL(value);
  return (url.searchParams.get('token')?.length ?? 0) >= 16;
}

export function parsePushDevice(value: unknown, revoke = false): { installationId: string; secretHash: string; appId: string; clientId: string; pushVersion: number } & PushTarget | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const body = value as Record<string, unknown>;
  if (Object.keys(body).some(key => !['installationId', 'secret', ...(revoke ? [] : ['appId', 'clientId', 'provider', 'environment', 'pushVersion'])].includes(key))) return null;
  if (typeof body.installationId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.installationId)
    || typeof body.secret !== 'string' || !/^[0-9a-f]{64}$/.test(body.secret)) return null;
  const credential = { installationId: body.installationId, secretHash: createHash('sha256').update(body.secret).digest('hex') };
  if (revoke) return { ...credential, pushVersion: 1, provider: 'getui', environment: 'production', appId: '', clientId: '' };
  const { appId, clientId, provider = 'getui', environment = 'production', pushVersion = 1 } = body;
  if (typeof appId !== 'string' || typeof clientId !== 'string' || (pushVersion !== 1 && pushVersion !== 2 && pushVersion !== 3)
    || (environment !== 'sandbox' && environment !== 'production')) return null;
  const ios = appId === 'me.cuberoot.app' || appId === 'me.cuberoot.app.debug';
  switch (provider) {
    case 'getui':
      if (!isAndroidPushAppId(appId) || environment !== 'production' || !/^[A-Za-z0-9_-]{16,128}$/.test(clientId)) return null;
      break;
    case 'apns':
      if (!(ios || (appId === 'me.cuberoot.desktop' && pushVersion === 3)) || !body.environment || !/^[a-f0-9]{32,128}$/i.test(clientId)) return null;
      break;
    case 'huawei':
      if (appId !== 'me.cuberoot.app' || pushVersion !== 3 || environment !== 'production' || !/^[A-Za-z0-9_=+:/.-]{16,1024}$/.test(clientId)) return null;
      break;
    case 'wns':
      if (appId !== 'me.cuberoot.desktop' || pushVersion !== 3 || environment !== 'production' || !isWnsChannel(clientId)) return null;
      break;
    default: return null;
  }
  return { ...credential, provider, environment, appId, clientId, pushVersion };
}
