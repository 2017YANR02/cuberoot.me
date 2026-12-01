export const APNS_APP_IDS = ['me.cuberoot.app', 'me.cuberoot.app.debug', 'me.cuberoot.desktop'] as const;
const defaultKeyFields = ['APNS_KEY_ID', 'APNS_PRIVATE_KEY_PATH'] as const;
const sandboxKeyFields = ['APNS_SANDBOX_KEY_ID', 'APNS_SANDBOX_PRIVATE_KEY_PATH'] as const;
export const APNS_CONFIG_KEYS = ['RECORD_PUSH_ENABLED', 'APNS_ENABLED', 'APNS_TEAM_ID', ...defaultKeyFields, ...sandboxKeyFields] as const;
export type ApnsEnvironment = 'sandbox' | 'production';
export type ApnsConfigEnv = Record<string, string | undefined>;

export function apnsKeyFields(environment: ApnsEnvironment, env: ApnsConfigEnv) {
  if (environment === 'sandbox' && sandboxKeyFields.some(key => env[key]?.trim())) return sandboxKeyFields;
  return defaultKeyFields;
}

export function readApnsConfig(appId: string, env: ApnsConfigEnv, environment: ApnsEnvironment) {
  if (env.RECORD_PUSH_ENABLED !== '1' || env.APNS_ENABLED !== '1'
    || (environment !== 'sandbox' && environment !== 'production')
    || !APNS_APP_IDS.some(id => id === appId)) return null;
  const teamId = env.APNS_TEAM_ID?.trim();
  const [idField, pathField] = apnsKeyFields(environment, env);
  const keyId = env[idField]?.trim();
  const keyPath = env[pathField]?.trim();
  return teamId && keyId && keyPath ? { teamId, keyId, keyPath, topic: appId } : null;
}
