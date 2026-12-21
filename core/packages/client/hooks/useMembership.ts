'use client';

/**
 * useMembership — 读取当前登录用户的会员状态(/v1/membership/me)。
 * 仅在客户端、且本地有 WCA 登录 token 时拉取;未登录返回 null。
 * 返回会员记录、可编辑公开资料和会员访问权。门控付费/会员专属 UI 用。
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { isAdminWcaId } from '@cuberoot/shared/admin';
import { getMyMembership, type EditableMemberProfile, type Membership } from '@/lib/membership-api';
import { useAuthUser, getSessionToken, getWcaToken } from '@/lib/auth-store';

function currentToken(): string {
  if (typeof window === 'undefined') return '';
  return getSessionToken() || getWcaToken();
}

// The notice bar and the account header can mount together. Share only a pending
// read for the same session, never a completed response or a pre-payment read.
let pending: { token: string; owner: string; result: ReturnType<typeof getMyMembership> } | undefined;
function readMembership(token: string, owner: string, fresh: boolean) {
  if (!fresh && pending?.token === token && pending.owner === owner) return pending.result;
  const result = getMyMembership().finally(() => {
    if (pending?.result === result) pending = undefined;
  });
  pending = { token, owner, result };
  return result;
}

export function useMembership() {
  const user = useAuthUser();
  const wcaId = user?.wcaId;
  const uid = user?.uid;
  const admin = isAdminWcaId(wcaId);
  // undefined means no reliable answer yet. Only a successful null means no membership.
  const [membership, setMembership] = useState<Membership | null>();
  const [profile, setProfile] = useState<EditableMemberProfile | null>(null);
  const [memberAccess, setMemberAccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const request = useRef(0);

  const load = useCallback((fresh: boolean) => {
    const version = ++request.current;
    const token = currentToken();
    const isCurrent = () => request.current === version && currentToken() === token;
    if (!token) {
      setMembership(undefined);
      setProfile(null);
      setMemberAccess(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    readMembership(token, `${uid}:${wcaId ?? ''}`, fresh)
      .then((r) => {
        if (!isCurrent()) return;
        setMembership(r.membership);
        setProfile(r.profile ?? r.membership);
        setMemberAccess(r.isMember ?? !!r.membership?.active);
      })
      .catch(() => {
        if (!isCurrent()) return;
        setMembership(undefined);
        setProfile(null);
        setMemberAccess(false);
      })
      .finally(() => { if (isCurrent()) setLoading(false); });
  }, [uid, wcaId]);

  const refresh = useCallback(() => load(true), [load]);
  useEffect(() => {
    setMembership(undefined);
    setProfile(null);
    setMemberAccess(false);
    load(false);
    return () => { request.current++; };
  }, [load]);

  return { membership: membership ?? null, resolved: membership !== undefined, profile, isMember: admin || memberAccess, loading, refresh };
}
