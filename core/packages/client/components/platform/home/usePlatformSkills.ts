import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlatformSkillProfile } from '@cuberoot/shared/platform';
import { platformLearningRequest } from '@/lib/platform-learning';
import { emptySkillProfile } from '@/lib/platform-skills';
import { getOwnerKey, getSessionToken } from '@/lib/auth-store';
import { persistItem } from '@/lib/safe-storage';

type Profile = PlatformSkillProfile;
type Entry = { key: string; profile?: Profile; saving?: boolean; error?: 'load' | 'save' | 'conflict' };
const guestKey = (eventId: string) => 'cuberoot:platform:guest-skills:v1:' + eventId;

export function readGuestSkillProfile(eventId: string): Profile {
  const raw = localStorage.getItem(guestKey(eventId));
  if (!raw) return emptySkillProfile(eventId);
  const value = JSON.parse(raw) as Profile;
  if (value.eventId !== eventId || !Number.isInteger(value.version) || !value.skills || !Array.isArray(value.dismissed)) {
    throw new Error('Invalid skill profile');
  }
  return value;
}

export function usePlatformSkills(owner: string, eventId?: string, editing = false) {
  const [entry, setEntry] = useState<Entry>();
  const [attempt, setAttempt] = useState(0);
  const saving = useRef<AbortController | null>(null);
  const key = owner + ':' + eventId;
  const current = entry?.key === key ? entry : undefined;
  const guest = owner === 'guest';
  const session = useRef('');
  const sameAccount = useCallback(() =>
    owner === (getOwnerKey() || 'guest') && (guest || session.current === getSessionToken()), [owner, guest]);
  useEffect(() => {
    if (!eventId) return;
    const controller = new AbortController();
    const { signal } = controller;
    const storageKey = guestKey(eventId);
    session.current = guest ? '' : getSessionToken();
    function storage(event: StorageEvent) {
      if (event.key === storageKey) setAttempt(value => value + 1);
    }
    if (guest && !editing) window.addEventListener('storage', storage);
    async function load(id: string) {
      try {
        const profile = guest ? readGuestSkillProfile(id) : await platformLearningRequest<Profile>(
          '/me/skills?eventId=' + encodeURIComponent(id) + '&v=2', undefined, 'GET', AbortSignal.any([signal, AbortSignal.timeout(8000)]));
        if (profile.eventId !== id || !sameAccount()) throw new Error('Profile context changed');
        if (!signal.aborted) setEntry({ key, profile });
      } catch {
        if (!signal.aborted) setEntry({ key, error: 'load' });
      }
    }
    void load(eventId);
    return () => {
      controller.abort();
      saving.current?.abort();
      saving.current = null;
      window.removeEventListener('storage', storage);
    };
  }, [eventId, guest, key, attempt, editing, sameAccount]);

  async function save(changes: Partial<Pick<Profile, 'method' | 'skills' | 'dismissed'>>) {
    if (!current?.profile || saving.current || !eventId) return;
    if (!sameAccount()) {
      setEntry({ ...current, error: 'conflict' });
      return;
    }
    const { evidence, ...profile } = current.profile;
    const next = { ...profile, ...changes };
    const controller = new AbortController();
    saving.current = controller;
    setEntry({ key, profile: current.profile, saving: true });
    try {
      let saved: Profile;
      if (guest) {
        if (readGuestSkillProfile(eventId).version !== next.version) {
          setEntry({ ...current, error: 'conflict' });
          return;
        }
        saved = { ...next, version: next.version + 1 };
        if (!persistItem(guestKey(eventId), JSON.stringify(saved))) throw new Error('Storage unavailable');
      } else {
        saved = await platformLearningRequest<Profile>('/me/skills', next, 'PUT',
          AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]));
      }
      if (!controller.signal.aborted) setEntry(sameAccount()
        ? { key, profile: { ...saved, evidence } } : { key, error: 'load' });
    } catch (error) {
      if (!controller.signal.aborted) setEntry({ ...current, error: (error as { status?: number })?.status === 409 ? 'conflict' : 'save' });
    } finally {
      if (saving.current === controller) saving.current = null;
    }
  }
  return { ...current, save, reload: () => { setEntry(undefined); setAttempt(value => value + 1); } };
}
