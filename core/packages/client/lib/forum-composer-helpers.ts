import { persistItem } from './safe-storage';
'use client';

import { useEffect, useState } from 'react';
import { isForumReplyProfileComplete, type AccountBasicProfile } from '@cuberoot/shared/account';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { tr } from '@/i18n/tr';
import { fetchAccountBasicProfile } from '@/lib/account-api';
import { useAuthUser, useOwnerKey } from '@/lib/auth-store';

export type ForumProfileStatus = 'guest' | 'loading' | 'ready' | 'needs_profile' | 'banned';

const profileCache = new Map<string, AccountBasicProfile>();

function evaluateProfile(profile: AccountBasicProfile): Exclude<ForumProfileStatus, 'guest' | 'loading'> {
  if (profile.forumBanned) return 'banned';
  if (profile.forumProfileExempt) return 'ready';
  return isForumReplyProfileComplete(profile, toLocalIsoDate(new Date())) ? 'ready' : 'needs_profile';
}

/**
 * Checks whether the signed-in user actually needs to complete their private profile
 * (or is forum-banned). Re-validates when returning to the tab after editing /account.
 */
export function useForumProfileStatus(): ForumProfileStatus {
  const user = useAuthUser();
  const ownerKey = useOwnerKey();
  const cacheKey = user ? (ownerKey || String(user.uid ?? '')) : '';
  const [status, setStatus] = useState<ForumProfileStatus>('loading');

  useEffect(() => {
    if (!user || !cacheKey) {
      setStatus('guest');
      return;
    }
    const cached = profileCache.get(cacheKey);
    setStatus(cached ? evaluateProfile(cached) : 'loading');

    let active = true;
    let controller: AbortController | null = null;

    const refresh = () => {
      controller?.abort();
      controller = new AbortController();
      void fetchAccountBasicProfile(controller.signal)
        .then((profile) => {
          if (!active) return;
          profileCache.set(cacheKey, profile);
          setStatus(evaluateProfile(profile));
        })
        .catch(() => {
          // Keep existing cached status or stay quiet rather than showing a false nag banner.
          if (active && !profileCache.has(cacheKey)) setStatus('ready');
        });
    };

    refresh();
    const onFocus = () => refresh();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      controller?.abort();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [user, cacheKey]);

  return user ? status : 'guest';
}

export interface FormattedForumError {
  message: string;
  needsProfile: boolean;
}

export function formatForumError(error: unknown): FormattedForumError {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  if (raw === 'FORUM_BANNED') {
    return {
      message: tr({
        zh: '你的账号已被禁止在论坛发帖和评论。',
        en: 'Your account is banned from posting and commenting in the forum.',
      }),
      needsProfile: false,
    };
  }
  if (raw === 'FORUM_PROFILE_INCOMPLETE') {
    return {
      message: tr({
        zh: '请先完善并保存姓名、出生日期、性别、国家及可选的省份和城市，再提交内容。',
        en: 'Save your name, birth date, gender, country, and available state and city selections before posting.',
      }),
      needsProfile: true,
    };
  }
  return { message: raw, needsProfile: false };
}

export function readForumDraft<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeForumDraft(key: string, value: unknown): void {
  try {
    persistItem(key, JSON.stringify(value));
  } catch {
    // Ignore private-mode or quota errors.
  }
}

export function clearForumDraft(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage unavailability.
  }
}
