import {
  appLinkReturnHref,
  createAuthCodeChallenge,
  decodeMobileAuthCallback,
  decodeWebSession,
  decodeWebSessionTicketEnvelope,
  decodeWebSessionUserEnvelope,
  encodeAuthRandomValue,
  isMobileAuthCallbackUrl,
  isMobileAuthRandomValue,
  type MobileAuthProvider,
  type WebSession,
  type WebSessionTicketEnvelope,
} from '@cuberoot/shared/auth/web-session';

import type { SupportedLanguage } from '../copy';

import { mobileApiUrl } from '../data/api-url';

const SITE_ORIGIN = 'https://cuberoot.me';
const SESSION_KEY = 'session';
const PENDING_KEY = 'pending_auth';
const PENDING_TTL_MS = 10 * 60 * 1000;
const REFRESH_BEFORE_MS = 30 * 24 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 12_000;

interface PendingMobileAuth {
  provider?: MobileAuthProvider | null;
  codeVerifier: string;
  createdAt: number;
  state: string;
}

export interface MobileAuthStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export interface MobileAuthRuntime {
  closeBrowser(): Promise<void>;
  digestSha256(value: Uint8Array): Promise<Uint8Array>;
  fetcher: typeof fetch;
  getAppId(): Promise<string>;
  now(): number;
  openBrowser(url: string): Promise<void>;
  randomBytes(length: number): Uint8Array;
  storage: MobileAuthStorage;
}

function decodePending(value: string | null): PendingMobileAuth | null {
  if (!value) return null;
  try {
    const pending = JSON.parse(value) as Partial<PendingMobileAuth>;
    if (!isMobileAuthRandomValue(pending.codeVerifier)
      || !isMobileAuthRandomValue(pending.state)
      || typeof pending.createdAt !== 'number'
      || !Number.isSafeInteger(pending.createdAt)
      || pending.createdAt <= 0) {
      return null;
    }
    return {
      provider: pending.provider,
      codeVerifier: pending.codeVerifier,
      createdAt: pending.createdAt,
      state: pending.state,
    };
  } catch {
    return null;
  }
}

export function jwtExpiresAt(token: string): number | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))) as {
      exp?: unknown;
    };
    return typeof decoded.exp === 'number' && Number.isFinite(decoded.exp)
      ? decoded.exp * 1000
      : null;
  } catch {
    return null;
  }
}

async function fetchWithTimeout(
  fetcher: typeof fetch,
  input: string,
  init: RequestInit,
): Promise<{ status: number; ok: boolean; body: unknown }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetcher(input, { ...init, signal: controller.signal });
    return { status: response.status, ok: response.ok, body: response.ok ? await response.json() : null };
  } finally {
    clearTimeout(timeout);
  }
}

export class InstalledAuthClient {
  private finishing: { url: string; promise: Promise<WebSession | null> } | null = null;
  private restoring: { revision: number; promise: Promise<WebSession | null> } | null = null;
  private readonly sessionListeners = new Set<(session: WebSession | null, change: 'restore' | 'commit') => void>();
  private starting: Promise<void> | null = null;
  private sessionRevision = 0;
  private rejectedRevision: number | null = null;
  private storageWrites: Promise<void> = Promise.resolve();
  // Android may deliver the same intent through appUrlOpen and getLaunchUrl.
  // Remember only a successfully consumed callback, never a session to replay.
  private completedCallback: string | null = null;
  private linkListener?: (receipt: string) => void;

  constructor(private readonly runtime: MobileAuthRuntime) {}

  listenForLinkReturn(listener: (receipt: string) => void) {
    this.linkListener = listener;
    return () => { if (this.linkListener === listener) this.linkListener = undefined; };
  }

  // Network and native-storage calls can finish after logout or a newer login.
  // Serialize writes so an already-running native write also precedes logout.
  private mutateStorage(revision: number, write: () => Promise<void>): Promise<boolean> {
    const operation = this.storageWrites.then(async () => {
      if (revision !== this.sessionRevision) return false;
      await write();
      return revision === this.sessionRevision;
    });
    this.storageWrites = operation.then(() => undefined, () => undefined);
    return operation;
  }

  private saveSession(session: WebSession, revision: number): Promise<boolean> {
    return this.mutateStorage(revision, () => this.runtime.storage.setItem(SESSION_KEY, JSON.stringify(session)));
  }

  private clearSession(revision: number): Promise<boolean> {
    return this.mutateStorage(revision, () => this.runtime.storage.removeItem(SESSION_KEY));
  }

  private async rejectSession(revision: number): Promise<null> {
    if (revision === this.sessionRevision) this.rejectedRevision = revision;
    // A temporarily unavailable keyring must not turn a definitive 401 into
    // an offline login. Retry removal the next time this generation is read.
    await this.clearSession(revision).catch(() => false);
    return null;
  }

  private async readSession(revision: number): Promise<WebSession | null> {
    await this.storageWrites;
    const raw = await this.runtime.storage.getItem(SESSION_KEY);
    if (revision !== this.sessionRevision) return null;
    if (!raw) return null;
    if (revision === this.rejectedRevision) return this.rejectSession(revision);
    try {
      const session = decodeWebSession(JSON.parse(raw));
      if (session) return session;
    } catch {
      // Invalid secure-storage data is removed below.
    }
    await this.clearSession(revision);
    return null;
  }

  private async refreshIfNeeded(session: WebSession, revision: number): Promise<WebSession | null> {
    const expiresAt = jwtExpiresAt(session.token);
    if (expiresAt === null || expiresAt - this.runtime.now() > REFRESH_BEFORE_MS) return session;
    try {
      const response = await fetchWithTimeout(
        this.runtime.fetcher,
        mobileApiUrl('/v1/auth/refresh'),
        { method: 'POST', headers: { Authorization: `Bearer ${session.token}` } },
      );
      if (revision !== this.sessionRevision) return null;
      if (response.status === 401) return this.rejectSession(revision);
      if (!response.ok) return session;
      const refreshed = decodeWebSession(response.body);
      if (revision !== this.sessionRevision) return null;
      if (!refreshed) return session;
      if (refreshed.user.uid !== session.user.uid) return this.rejectSession(revision);
      return await this.saveSession(refreshed, revision) ? refreshed : null;
    } catch {
      return revision === this.sessionRevision ? session : null;
    }
  }

  subscribeSession(listener: (session: WebSession | null, change: 'restore' | 'commit') => void): () => void {
    this.sessionListeners.add(listener);
    return () => { this.sessionListeners.delete(listener); };
  }

  private publishSession(session: WebSession | null, change: 'restore' | 'commit'): void {
    for (const listener of this.sessionListeners) listener(session, change);
  }

  restore(): Promise<WebSession | null> {
    const revision = this.sessionRevision;
    if (this.restoring?.revision === revision) return this.restoring.promise;
    const promise = this.restoreOnce(revision).then(session => {
      if (revision !== this.sessionRevision) return null;
      this.publishSession(session, 'restore');
      return session;
    }).finally(() => {
      if (this.restoring?.promise === promise) this.restoring = null;
    });
    this.restoring = { revision, promise };
    return promise;
  }

  private async restoreOnce(revision: number): Promise<WebSession | null> {
    const stored = await this.readSession(revision);
    if (!stored) return null;
    const session = await this.refreshIfNeeded(stored, revision);
    if (!session || revision !== this.sessionRevision) return null;
    try {
      const response = await fetchWithTimeout(
        this.runtime.fetcher,
        mobileApiUrl('/v1/auth/me'),
        { headers: { Authorization: `Bearer ${session.token}` } },
      );
      if (revision !== this.sessionRevision) return null;
      if (response.status === 401) return this.rejectSession(revision);
      if (!response.ok) return session;
      const envelope = decodeWebSessionUserEnvelope(response.body);
      if (revision !== this.sessionRevision) return null;
      if (envelope && envelope.user.uid !== session.user.uid) return this.rejectSession(revision);
      // Both profiles have the canonical field order from decodeWebSessionUser.
      if (!envelope || JSON.stringify(envelope.user) === JSON.stringify(session.user)) return session;
      const validated = { ...session, user: envelope.user };
      return await this.saveSession(validated, revision) ? validated : null;
    } catch {
      // Offline startup retains the last valid local session.
      return revision === this.sessionRevision ? session : null;
    }
  }

  start(
    language: SupportedLanguage,
    provider: MobileAuthProvider | null = null,
  ): Promise<void> {
    if (this.starting) return this.starting;
    const operation = this.startOnce(language, provider).finally(() => {
      if (this.starting === operation) this.starting = null;
    });
    this.starting = operation;
    return operation;
  }

  async appScheme(): Promise<string> {
    const appId = await this.runtime.getAppId();
    if (!isMobileAuthCallbackUrl(`${appId}://auth/callback`)) throw new Error('unsupported app identity');
    return appId;
  }

  private async startOnce(
    language: SupportedLanguage,
    provider: MobileAuthProvider | null,
  ): Promise<void> {
    const revision = this.sessionRevision;
    const callbackUrl = `${await this.appScheme()}://auth/callback`;

    await this.storageWrites;
    let pending = decodePending(await this.runtime.storage.getItem(PENDING_KEY));
    if (pending && this.runtime.now() - pending.createdAt > PENDING_TTL_MS) pending = null;
    // A late callback from a different provider must never complete the latest request.
    if (pending && (pending.provider ?? null) !== provider) pending = null;
    const created = !pending;
    pending ??= {
      provider,
      codeVerifier: encodeAuthRandomValue(this.runtime.randomBytes(32)),
      createdAt: this.runtime.now(),
      state: encodeAuthRandomValue(this.runtime.randomBytes(32)),
    };
    const codeChallenge = await createAuthCodeChallenge(
      pending.codeVerifier,
      (value) => this.runtime.digestSha256(value),
    );
    if (!isMobileAuthRandomValue(pending.codeVerifier)
      || !isMobileAuthRandomValue(pending.state)
      || !isMobileAuthRandomValue(codeChallenge)) {
      throw new Error('mobile auth randomness unavailable');
    }

    if (revision !== this.sessionRevision) return;
    if (created && !await this.mutateStorage(revision,
      () => this.runtime.storage.setItem(PENDING_KEY, JSON.stringify(pending)))) return;

    const url = new URL('/auth/mobile', SITE_ORIGIN);
    url.searchParams.set('callback_url', callbackUrl);
    url.searchParams.set('code_challenge', codeChallenge);
    url.searchParams.set('lang', language);
    url.searchParams.set('state', pending.state);
    if (provider) url.searchParams.set('provider', provider);
    try {
      await this.runtime.openBrowser(url.toString());
    } catch (error) {
      if (created) await this.mutateStorage(revision, () => this.runtime.storage.removeItem(PENDING_KEY));
      throw error;
    }
  }

  async issueWebSessionTicket(): Promise<WebSessionTicketEnvelope> {
    const revision = this.sessionRevision;
    const session = await this.readSession(revision);
    if (!session) throw new Error('mobile auth session unavailable');
    const response = await fetchWithTimeout(
      this.runtime.fetcher,
      mobileApiUrl('/v1/auth/web-session/ticket'),
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.token}` },
        cache: 'no-store',
      },
    );
    if (revision !== this.sessionRevision) throw new Error('mobile auth session changed');
    // Ticket availability governs the embedded page. The native session is
    // validated separately through restore() and the account endpoints.
    if (!response.ok) throw new Error('web session ticket request failed');
    const ticket = decodeWebSessionTicketEnvelope(response.body);
    if (revision !== this.sessionRevision) throw new Error('mobile auth session changed');
    if (!ticket) throw new Error('invalid web session ticket response');
    return ticket;
  }

  finish(callbackUrl: string): Promise<WebSession | null> {
    if (callbackUrl.includes('://auth/callback?app_link=return')) {
      // Only a live request can receive a receipt. It still needs the originating
      // session, private claim and explicit confirmation to bind an identity.
      const listener = this.linkListener;
      const receipt = callbackUrl.split('#receipt=')[1];
      return this.runtime.getAppId().then(async id => {
        if (appLinkReturnHref(id, receipt) !== callbackUrl) return null;
        if (receipt && (!listener || listener !== this.linkListener)) return null;
        if (receipt) listener?.(receipt);
        await this.runtime.closeBrowser();
        return null;
      }).catch(() => null);
    }
    if (!decodeMobileAuthCallback(callbackUrl) || this.completedCallback === callbackUrl) return Promise.resolve(null);
    if (this.finishing?.url === callbackUrl) return this.finishing.promise;
    const revision = this.sessionRevision;
    const previous = this.finishing?.promise;
    const operation = (previous ? previous.catch(() => null) : Promise.resolve()).then(() =>
      revision === this.sessionRevision ? this.finishOnce(callbackUrl) : null
    ).finally(() => {
      if (this.finishing?.promise === operation) this.finishing = null;
    });
    this.finishing = { url: callbackUrl, promise: operation };
    return operation;
  }

  async installCredentialSession(session: WebSession, isCurrent: () => boolean): Promise<WebSession | null> {
    const validated = decodeWebSession(session);
    if (!validated || !isCurrent()) return null;
    const revision = ++this.sessionRevision;
    const saved = await this.mutateStorage(revision, async () => {
      if (!isCurrent()) return;
      await this.runtime.storage.removeItem(PENDING_KEY);
      if (!isCurrent()) return;
      const previous = await this.runtime.storage.getItem(SESSION_KEY);
      if (!isCurrent()) return;
      await this.runtime.storage.setItem(SESSION_KEY, JSON.stringify(validated));
      if (!isCurrent()) {
        if (previous) await this.runtime.storage.setItem(SESSION_KEY, previous);
        else await this.runtime.storage.removeItem(SESSION_KEY);
      }
    });
    if (!saved || !isCurrent()) return null;
    this.publishSession(validated, 'commit');
    return validated;
  }

  private async finishOnce(callbackUrl: string): Promise<WebSession | null> {
    const revision = this.sessionRevision;
    const callback = decodeMobileAuthCallback(callbackUrl);
    if (!callback || this.completedCallback === callbackUrl) return null;
    await this.storageWrites;
    const pending = decodePending(await this.runtime.storage.getItem(PENDING_KEY));
    if (revision !== this.sessionRevision) return null;
    if (!pending) throw new Error('mobile auth request unavailable');
    if (callback.state !== pending.state) throw new Error('mobile auth state mismatch');
    if (this.runtime.now() - pending.createdAt > PENDING_TTL_MS) {
      await this.mutateStorage(revision, () => this.runtime.storage.removeItem(PENDING_KEY));
      throw new Error('mobile auth request expired');
    }

    const response = await fetchWithTimeout(
      this.runtime.fetcher,
      mobileApiUrl('/v1/auth/mobile-session/exchange'),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticket: callback.ticket,
          codeVerifier: pending.codeVerifier,
        }),
      },
    );
    if (revision !== this.sessionRevision) return null;
    if (!response.ok) {
      if (response.status === 401) await this.mutateStorage(revision, () => this.runtime.storage.removeItem(PENDING_KEY));
      throw new Error('mobile auth exchange failed');
    }
    const session = decodeWebSession(response.body);
    if (revision !== this.sessionRevision) return null;
    if (!session) throw new Error('invalid mobile auth session');
    const nextRevision = ++this.sessionRevision;
    if (!await this.saveSession(session, nextRevision)) return null;
    if (!await this.mutateStorage(nextRevision, () => this.runtime.storage.removeItem(PENDING_KEY))) return null;
    this.completedCallback = callbackUrl;
    this.publishSession(session, 'commit');
    try {
      await this.runtime.closeBrowser();
    } catch {
      // Some Android browser implementations close themselves after the deep link.
    }
    return nextRevision === this.sessionRevision ? session : null;
  }

  async logout(): Promise<void> {
    const revision = ++this.sessionRevision;
    const cleared = await this.mutateStorage(revision, async () => {
      const results = await Promise.allSettled([
        this.runtime.storage.removeItem(SESSION_KEY),
        this.runtime.storage.removeItem(PENDING_KEY),
      ]);
      for (const result of results) if (result.status === 'rejected') throw result.reason;
    });
    if (cleared) this.publishSession(null, 'commit');
  }
}
