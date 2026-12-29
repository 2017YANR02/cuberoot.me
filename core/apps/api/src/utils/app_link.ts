import { createHash, randomBytes } from 'node:crypto';
import { type MobileAuthProvider, isWebSessionTicket, MOBILE_AUTH_CALLBACK_SCHEMES } from '@cuberoot/shared/auth/web-session';
import { sql } from '../db/connection.js';
import {
  addIdentity, normalizeCountryIso2, isValidCountryIso2, normalizeWcaBasicProfile,
  type AppleIdentityCredential,
} from './account.js';
import { appleAuthorize, exchangeAppleCode } from './apple_login.js';
import { verifyGoogleAssertion } from './google.js';
import { IdentityChoiceError, resolveDouyinIdentity } from './identity_choice.js';
import { isSocialProvider, exchangeSocialCode, socialAuthorizeUrl, verifySocialState } from './social_login.js';

const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const secret = () => randomBytes(32).toString('base64url');
const invalid = () => new IdentityChoiceError('INVALID_IDENTITY_TICKET');
const ttl = 600;

// The browser cannot claim a link. The App cannot provide a subject, alias or profile.
export async function startAppLink(uid: number, provider: MobileAuthProvider, returnScheme: string,
  language: string, supportsReturn: boolean) {
  const scheme = MOBILE_AUTH_CALLBACK_SCHEMES.find(value => value === returnScheme) ?? null;
  const locale = language === 'zh' || language === 'en' ? language : null;
  const autoReturn = !!scheme && supportsReturn;
  const claim = secret();
  const browser = secret();
  await sql`INSERT INTO auth_app_links (claim_hash, browser_hash, user_id, provider, return_scheme, app_language, auto_return, expires_at)
    VALUES (${digest(claim)}, ${digest(browser)}, ${uid}, ${provider}, ${scheme}, ${locale}, ${autoReturn}, NOW() + make_interval(secs => ${ttl}))`;
  return { browser, claim, expiresIn: ttl };
}

export async function openAppLink(browser: string, challenge: string) {
  if (!isWebSessionTicket(browser)) throw invalid();
  const [row] = await sql`SELECT provider, user_id, app_language FROM auth_app_links
    WHERE browser_hash = ${digest(browser)} AND state_hash IS NULL AND expires_at > NOW()`;
  if (!row) throw invalid();
  const provider: MobileAuthProvider = row.provider;
  let url: string | null = null;
  if (provider === 'apple') url = appleAuthorize('app_link', challenge).url;
  if (isSocialProvider(provider)) url = socialAuthorizeUrl(provider, 'app_link', Number(row.user_id));
  const state = url ? new URL(url).searchParams.get('state')
    : (provider === 'google' || provider === 'wca') ? 'app_link_' + secret() : null;
  if (!state) throw invalid();
  const updated = await sql`UPDATE auth_app_links SET state_hash = ${digest(state)}
    WHERE browser_hash = ${digest(browser)} AND state_hash IS NULL AND expires_at > NOW()`;
  if (!updated.count) throw invalid();
  return { provider, state, url, language: row.app_language };
}

export async function appLinkTarget(state: string, browser: string) {
  if (!state || state.length > 512) throw invalid();
  const [row] = await sql`SELECT l.provider, l.user_id, l.return_scheme, l.app_language, l.auto_return, u.display_name FROM auth_app_links l
    JOIN app_users u ON u.id = l.user_id AND u.merged_into_user_id IS NULL
    WHERE l.state_hash = ${digest(state)} AND l.expires_at > NOW() AND l.provider_uid IS NULL AND NOT l.declined
      AND (l.provider IN ('wechat','qq','alipay','douyin') OR l.browser_hash = ${digest(browser)})`;
  if (!row) throw invalid();
  const provider: MobileAuthProvider = row.provider;
  const uid = Number(row.user_id);
  // Alipay and other code providers can return in a different browser.
  if (isSocialProvider(provider) && verifySocialState(state, provider, uid)?.intent !== 'app_link') throw invalid();
  return { uid, provider, displayName: String(row.display_name ?? ''), returnScheme: row.return_scheme,
    language: row.app_language, autoReturn: row.auto_return };
}

export async function declineAppLink(state: string, browser: string) {
  await appLinkTarget(state, browser);
  await sql`UPDATE auth_app_links SET declined = TRUE
    WHERE state_hash = ${digest(state)} AND provider_uid IS NULL AND expires_at > NOW()`;
}

type LinkProfile = Partial<ReturnType<typeof normalizeWcaBasicProfile>> & {
  name?: string; avatar?: string | null; countryIso2?: string | null; alliedId?: string;
};
type Verified = { sub: string; profile: LinkProfile; apple?: AppleIdentityCredential };
type Proof = { state: string; code: string; codeVerifier: string; accessToken: string; assertion: string };

export class MissingWcaId extends Error {}

async function verifyProof(provider: MobileAuthProvider, proof: Proof): Promise<Verified> {
  if (provider === 'wca' && proof.accessToken) {
    const response = await fetch('https://www.worldcubeassociation.org/api/v0/me', {
      headers: { Authorization: 'Bearer ' + proof.accessToken }, signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw invalid();
    const { me } = await response.json() as { me?: {
      wca_id?: string; name?: string; country_iso2?: string; gender?: unknown; avatar?: { url?: string };
    } };
    if (!me?.wca_id) throw new MissingWcaId();
    const name = me.name?.normalize('NFC').trim();
    if (!name) throw invalid();
    const country = normalizeCountryIso2(me.country_iso2 ?? '');
    return { sub: me.wca_id, profile: { name, avatar: me.avatar?.url ?? null,
      countryIso2: country && isValidCountryIso2(country) ? country : null, ...normalizeWcaBasicProfile(me) } };
  }
  if (provider === 'apple' && proof.code) {
    const apple = await exchangeAppleCode(proof.code, proof.state, 'app_link', proof.codeVerifier);
    return { sub: apple.sub, profile: {}, apple };
  }
  if (provider === 'google' && proof.assertion) {
    const user = verifyGoogleAssertion(proof.assertion);
    return { sub: user.sub, profile: { name: user.name ?? '' } };
  }
  if (isSocialProvider(provider) && proof.code && proof.code.length <= 1024) {
    const user = await exchangeSocialCode(provider, proof.code);
    return { sub: user.sub, profile: { name: user.name ?? '',
      ...(provider === 'douyin' && user.alliedId ? { alliedId: user.alliedId } : {}) } };
  }
  throw invalid();
}

export async function verifyAppLink(browser: string, proof: Proof) {
  const { provider, autoReturn } = await appLinkTarget(proof.state, browser);
  const identity = await verifyProof(provider, proof);
  // A forwarded browser link must not let the sender collect another person's
  // identity. The private App claim alone cannot read or confirm an automatic return.
  const receipt = autoReturn ? secret() : null;
  // Only verified data survives the callback. No access token, auth code or session is stored.
  const updated = await sql`UPDATE auth_app_links SET provider_uid = ${identity.sub},
    return_receipt_hash = ${receipt ? digest(receipt) : null},
    profile = ${sql.json(identity.profile)}, apple_refresh_token_encrypted = ${identity.apple?.encryptedToken ?? null},
    apple_token_key_version = ${identity.apple?.keyVersion ?? null}
    WHERE state_hash = ${digest(proof.state)} AND provider_uid IS NULL AND NOT declined AND expires_at > NOW()`;
  if (!updated.count) throw invalid();
  return receipt ? { ok: true, receipt } : { ok: true };
}

export async function manageAppLink(uid: number, claim: string, action: 'status' | 'cancel' | 'confirm', receipt: string) {
  if (!isWebSessionTicket(claim)) throw invalid();
  const hash = digest(claim);
  if (action === 'cancel') {
    await sql`DELETE FROM auth_app_links WHERE claim_hash = ${hash} AND user_id = ${uid}`;
    return { ok: true };
  }
  const receiptHash = isWebSessionTicket(receipt) ? digest(receipt) : null;
  if (action === 'status') {
    const [row] = await sql`SELECT provider, provider_uid, profile, declined,
      (NOT auto_return OR return_receipt_hash = ${receiptHash}) AS can_view FROM auth_app_links
      WHERE claim_hash = ${hash} AND user_id = ${uid} AND expires_at > NOW()`;
    if (!row) throw invalid();
    const ready = !!row.provider_uid && !!row.can_view;
    return { ready, declined: !!row.declined, provider: row.provider,
      label: !ready ? '' : row.provider === 'wca' ? row.provider_uid : row.profile.name ?? '' };
  }
  return sql.begin(async tx => {
    const [row] = await tx`DELETE FROM auth_app_links WHERE claim_hash = ${hash} AND user_id = ${uid}
      AND (NOT auto_return OR return_receipt_hash = ${receiptHash})
      AND provider_uid IS NOT NULL AND expires_at > NOW() RETURNING *`;
    if (!row) throw invalid();
    const provider: MobileAuthProvider = row.provider;
    const profile: LinkProfile = row.profile;
    if (provider === 'douyin') {
      const keys = profile.alliedId ? [row.provider_uid, profile.alliedId] : [row.provider_uid];
      await resolveDouyinIdentity(tx, keys, uid);
    } else {
      const account = await tx`SELECT id FROM app_users WHERE id = ${uid} AND merged_into_user_id IS NULL FOR UPDATE`;
      if (!account.length) throw new IdentityChoiceError('ACCOUNT_CHANGED');
      const apple = provider === 'apple' ? { encryptedToken: row.apple_refresh_token_encrypted,
        keyVersion: row.apple_token_key_version } : undefined;
      const result = await addIdentity(uid, provider, row.provider_uid, provider === 'wca' ? row.provider_uid : undefined,
        profile.name, profile.avatar, profile.countryIso2, apple, tx, profile);
      if (result !== 'ok') throw new IdentityChoiceError('IDENTITY_CONFLICT');
    }
    return { ok: true };
  });
}
