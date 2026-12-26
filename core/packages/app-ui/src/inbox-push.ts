import { NOTIFICATION_PUSH_VERSION } from '@cuberoot/shared/notification-push';
import type { WebSession } from '@cuberoot/shared/auth/web-session';
import { guestCompetitionChange, guestCompetitionRevision, guestCompetitionSettings, guestCountries } from './guest-competition-settings';
import { useCallback, useEffect, useRef } from 'react';
import type { MobileAuthStorage } from './auth/installed-auth';
import type { InstalledAppAuth } from './platform';
import { mobileApiUrl } from './data/api-url';

export interface PushStatus { configured: boolean; enabled: boolean; clientId: string | null; provider?: 'getui' | 'apns' | 'huawei' | 'wns'; environment?: 'sandbox' | 'production' }
interface PushIdentity { installationId: string; secret: string; uid: number; revoke: boolean }
export interface RecordPushPort {
  storage: MobileAuthStorage;
  appId(): Promise<string>;
  identity(): { installationId: string; secret: string };
  request(method: 'GET' | 'PUT' | 'DELETE', path: string, body?: unknown, token?: string): Promise<{ enabled?: boolean }>;
  /** Optional local consent gate. Never starts an SDK or contacts the server. */
  authorize?(explicit?: boolean): Promise<boolean>;
  start(): Promise<PushStatus>;
  status(): Promise<PushStatus>;
  stop(): Promise<unknown>;
}

const KEY = 'record_push_device';

/** One serialized lifecycle per native installation; credentials never enter iframe messages. */
export class RecordPushController {
  private desired: WebSession | null = null;
  private pendingExplicit = false;
  private queue: Promise<void> = Promise.resolve();
  private startedFor: number | null = null;
  private registered = '';
  private registeredAt = 0;
  private loggedOutToken: string | null = null;
  constructor(private readonly port: RecordPushPort) {}

  /** Hosts with a local launch prompt can settle it before mounting online content. */
  async prepareLaunch(): Promise<void> {
    if (this.port.authorize && guestCompetitionSettings().settings?.enabled) await this.port.authorize(false);
  }

  sync(session: WebSession | null, explicit = false): Promise<void> {
    if (session?.token === this.loggedOutToken) return this.queue.catch(() => undefined);
    this.desired = session;
    if (explicit) this.pendingExplicit = true;
    const run = this.queue.catch(() => undefined).then(() => this.reconcile());
    this.queue = run;
    return run;
  }

  async logout(): Promise<void> {
    this.loggedOutToken = this.desired?.token ?? null;
    this.desired = null;
    // Stop immediately, but make the next account wait for that stop and the
    // previous device revocation before it can register.
    const stopped = Promise.allSettled([this.queue, this.port.stop()]);
    const run = stopped.then(async ([, stop]) => {
      const device = await this.read();
      if (device) await this.revoke(device);
      this.startedFor = null;
      this.registered = '';
      if (stop.status === 'rejected') throw stop.reason;
    });
    this.queue = run;
    return run;
  }

  private async read(): Promise<PushIdentity | null> {
    const raw = await this.port.storage.getItem(KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as PushIdentity;
    if (typeof value.installationId !== 'string' || typeof value.secret !== 'string' || !Number.isSafeInteger(value.uid)) {
      throw new Error('Invalid stored push identity');
    }
    return value;
  }

  private async revoke(device: PushIdentity): Promise<void> {
    this.startedFor = null;
    this.registered = '';
    await this.port.storage.setItem(KEY, JSON.stringify({ ...device, revoke: true }));
    const results = await Promise.allSettled([
      this.port.stop(),
      this.port.request('DELETE', '/notifications/push/device', { installationId: device.installationId, secret: device.secret }),
    ]);
    for (const result of results) {
      if (result.status === 'rejected') throw result.reason;
    }
    await this.port.storage.removeItem(KEY);
  }

  private async reconcile(): Promise<void> {
    let device = await this.read();
    const session = this.desired;
    const uid = session?.user.uid ?? 0;
    const guest = session ? null : guestCompetitionSettings().settings;
    // A guest is always represented by null, even after an opt-out.
    const revision = guestCompetitionRevision;
    const stale = () => this.desired !== session || (!session && revision !== guestCompetitionRevision);
    if (device && (device.revoke || device.uid !== uid || guest?.enabled === false)) {
      await this.revoke(device);
      device = null;
    }
    if (!session && !guest) return;
    if (guest?.enabled === false || stale()) {
      if (!session) { this.startedFor = null; await this.port.stop(); }
      return;
    }
    const explicit = this.pendingExplicit;
    this.pendingExplicit = false;
    const initial = await this.port.status();
    if (!initial.configured || stale()) return;
    if (this.port.authorize && !await this.port.authorize(explicit)) {
      if (device) await this.revoke(device);
      this.startedFor = null;
      return;
    }
    if (stale()) return;
    const appId = await this.port.appId();
    if (stale()) return;
    const target = new URLSearchParams({ appId, provider: initial.provider ?? 'getui', environment: initial.environment ?? 'production' });
    const config = await this.port.request('GET', `/notifications/push/config?${target}`, undefined, session?.token);
    if (!config.enabled || stale()) {
      if (!config.enabled) { await this.port.stop(); this.startedFor = null; }
      return;
    }
    let status = initial;
    if (this.startedFor !== uid || (status.enabled && !status.clientId)) {
      status = await this.port.start();
      this.startedFor = uid;
    }
    if (stale()) { this.startedFor = null; await this.port.stop(); return; }
    if (!status.enabled) {
      if (device) await this.revoke(device);
      return;
    }
    if (!status.clientId) return; // SDK registers asynchronously; next poll/resume reads the CID.
    if (!device) {
      device = { ...this.port.identity(), uid, revoke: false };
      await this.port.storage.setItem(KEY, JSON.stringify(device));
    }
    const countries = guest ? guestCountries(guest.regions) : undefined;
    const milestones = guest ? guest.milestones ?? ['comp_registration_open'] : undefined;
    const binding = `${uid}:${JSON.stringify(countries)}:${JSON.stringify(milestones)}:${status.provider}:${status.environment}:${status.clientId}`;
    if (this.registered === binding && Date.now() - this.registeredAt < 3_600_000) return;
    if (stale()) return;
    await this.port.request('PUT', '/notifications/push/device', {
      installationId: device.installationId, secret: device.secret, appId, clientId: status.clientId, pushVersion: NOTIFICATION_PUSH_VERSION,
      ...(guest ? { guestCountries: countries, guestMilestones: milestones } : {}),
      ...(status.provider ? { provider: status.provider, environment: status.environment } : {}),
    }, session?.token);
    this.registered = binding;
    this.registeredAt = Date.now();
  }
}

type NativeInboxPush = Pick<RecordPushPort, 'storage' | 'appId' | 'authorize' | 'start' | 'status' | 'stop'>;

export function createInstalledInboxPush(native: NativeInboxPush): RecordPushController {
  return new RecordPushController({
    ...native,
    identity: () => ({
      installationId: crypto.randomUUID(),
      secret: Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join(''),
    }),
    async request(method, path, body, token) {
      const response = await fetch(mobileApiUrl(`/v1${path}`), {
        method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) throw new Error(`Push registration ${response.status}`);
      return response.json();
    },
  });
}

export function useInboxPushAuth(auth: InstalledAppAuth, push: RecordPushController | null,
  listenResume?: (sync: () => void) => Promise<{ remove(): Promise<void> }>): InstalledAppAuth {
  const seenUidRef = useRef<number | null | undefined>(undefined);
  useEffect(() => {
    if (!push || auth.loading || auth.accountReadError) return;
    const uid = auth.session?.user.uid ?? null;
    const signedInDuringSession = seenUidRef.current !== undefined && uid !== null && seenUidRef.current !== uid;
    seenUidRef.current = uid;
    const sync = () => { void push.sync(auth.session, false).catch(() => undefined); };
    const syncExplicit = () => { void push.sync(auth.session, true).catch(() => undefined); };
    void push.sync(auth.session, signedInDuringSession).catch(() => undefined);
    const timer = window.setInterval(sync, 30_000);
    window.addEventListener('focus', sync);
    window.addEventListener(guestCompetitionChange, syncExplicit);
    const listener = listenResume?.(sync);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', sync);
      window.removeEventListener(guestCompetitionChange, syncExplicit);
      void listener?.then(handle => handle.remove()).catch(() => undefined);
    };
  }, [auth.loading, auth.accountReadError, auth.session, push, listenResume]);
  const logout = useCallback(async () => {
    void push?.logout().catch(() => { /* Offline revocations remain in secure storage. */ });
    await auth.logout();
  }, [push, auth.logout]);
  return { ...auth, logout };
}
