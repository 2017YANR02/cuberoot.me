import { apnsConfig, type ApnsEnvironment } from './apns.js';
import { getuiConfig } from './getui.js';
import { huaweiConfig } from './huawei_push.js';
import { wnsConfig } from './wns.js';

export type PushProvider = 'getui' | 'apns' | 'huawei' | 'wns';
export interface PushTarget { provider: PushProvider; environment: ApnsEnvironment }

export function pushConfigured(appId: string, provider: string = 'getui', environment: string = 'production'): boolean {
  if (provider === 'apns') return (environment === 'production' || environment === 'sandbox') && !!apnsConfig(appId, environment);
  if (environment !== 'production') return false;
  if (provider === 'getui') return !!getuiConfig(appId);
  if (provider === 'wns') return !!wnsConfig(appId);
  return provider === 'huawei' && !!huaweiConfig(appId);
}
