'use client';

import { sessionFetch } from '@/lib/session-fetch';
import { Bookmark } from '@app-foundation/icons/lucide';
import { useEffect, useRef, useState } from 'react';
import AppLink from '@/components/AppLink';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { nextQuery, useAuthUser } from '@/lib/auth-store';
import { apiUrl } from '@/lib/api-base';
import { authHeaders, handleApi } from '@/lib/admin-api';
import { executePlatformAction, PlatformPermissionError } from '@/lib/platform-gateway';
import type { PlatformRouteDefinition } from '@/lib/platform-types';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { userErrorMessage } from '@/lib/user-error';

type Props = {
  definition: PlatformRouteDefinition;
  targetType: 'course' | 'product' | 'event' | 'news';
  entityId?: string;
  iconOnly?: boolean;
  courseTitle?: string;
  /** Catalog rows share a single read. A standalone detail still loads its own status. */
  collection?: { active: boolean; onSaved: (active: boolean) => void };
};

function FavoriteLoginLink({ href, label, iconOnly }: { href: string; label: string; iconOnly?: boolean }) {
  if (!iconOnly) return <AppLink className="platform-button" href={href}>{label}</AppLink>;
  return <Tooltip content={label} placement="bottom">{tip =>
    <AppLink {...tip} className="platform-button platform-course-tool" href={href} aria-label={label}>
      <Bookmark size={18} aria-hidden />
    </AppLink>}
  </Tooltip>;
}

function favoriteLoginHref(lang: string, targetType: Props['targetType'], entityId?: string) {
  const root = { course: '/platform/courses', product: '/shop', event: '/platform/events', news: '/platform/news' }[targetType];
  return `/account${nextQuery(`${lang === 'zh' ? '/zh' : ''}${root}${entityId ? `/${encodeURIComponent(entityId)}` : ''}`)}`;
}

/** Uses the resolved entity UUID, never the route's potentially slug-valued parameter. */
export function PlatformFavoriteButton(props: Props) {
  const user = useAuthUser();
  const t = useT();
  const lang = useLang();
  if (!user) return <FavoriteLoginLink href={favoriteLoginHref(lang, props.targetType, props.entityId)} iconOnly={props.iconOnly} label={props.courseTitle ? t(`登录后收藏「${props.courseTitle}」`, `Sign in to save ${props.courseTitle}`) : t('登录后收藏', 'Sign in to save')} />;
  if (!props.entityId) return null;
  return <AuthenticatedFavorite key={`${user.uid ?? user.wcaId}:${props.targetType}:${props.entityId}`} {...props} entityId={props.entityId} />;
}

function AuthenticatedFavorite({ definition, targetType, entityId, iconOnly, collection, courseTitle }: Props & { entityId: string }) {
  const t = useT();
  const lang = useLang();
  const [individual, setActive] = useState<boolean | null>(null);
  const active = collection?.active ?? individual;
  const shared = Boolean(collection);
  const [loading, setLoading] = useState(!shared);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [signIn, setSignIn] = useState(false);
  const [revision, setRevision] = useState(0);
  const mounted = useRef(false);
  const mutationPending = useRef(false);
  const wishlist = targetType === 'product';
  useEffect(() => {
    mounted.current = true;
    if (shared) return () => { mounted.current = false; };
    const controller = new AbortController();
    setLoading(true); setError(''); setSignIn(false);
    void (async () => {
      try {
        const response = await sessionFetch(apiUrl(`/v1/platform/me/${wishlist ? 'wishlist' : 'favorites'}`), { headers: authHeaders(false), signal: controller.signal });
        if (response.status === 401) { setSignIn(true); return; }
        const result = await handleApi<{ items: { id: string; targetType: string }[] }>(response);
        if (!controller.signal.aborted) setActive(result.items.some(item => item.id === entityId && item.targetType === targetType));
      } catch (reason) {
        if (!controller.signal.aborted) setError(userErrorMessage(reason, { zh: '无法读取收藏状态，请重试。', en: 'Could not load saved status.' }));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => { mounted.current = false; controller.abort(); };
  }, [entityId, targetType, wishlist, revision, shared, t]);

  async function toggle() {
    if (active === null || loading || mutationPending.current) return;
    const next = !active;
    mutationPending.current = true; setSaving(true); setError('');
    try {
      await executePlatformAction(definition, { action: wishlist ? 'wishlist' : 'favorite', resourceId: entityId, payload: { targetType, active: next } });
      if (collection) collection.onSaved(next);
      else if (mounted.current) setActive(next);
    } catch (reason) {
      if (mounted.current) {
        if (reason instanceof PlatformPermissionError && reason.status === 401) setSignIn(true);
        setError(userErrorMessage(reason, { zh: '收藏未更新，请重试。', en: 'Could not update saved status. Try again.' }));
      }
    } finally {
      mutationPending.current = false;
      if (mounted.current) setSaving(false);
    }
  }

  const label = active ? wishlist ? t('移出心愿单', 'Remove from wishlist') : t('取消收藏', 'Remove from saved')
    : wishlist ? t('加入心愿单', 'Add to wishlist') : t('收藏', 'Save');
  const statusLabel = loading ? t('正在读取收藏…', 'Loading saved status…') : saving ? t('正在保存…', 'Saving…') : label;
  const buttonProps = { 'aria-pressed': active === true, disabled: loading || active === null, onClick: () => { void toggle(); } };
  return <div className="platform-domain-stack">
    {signIn ? <FavoriteLoginLink href={favoriteLoginHref(lang, targetType, entityId)} iconOnly={iconOnly} label={t('请重新登录后收藏', 'Sign in again to save')} />
      : iconOnly ? <Tooltip content={statusLabel} placement="bottom">{tip =>
        <button {...tip} {...buttonProps} type="button" className="platform-button platform-course-tool"
          aria-label={courseTitle ? t(`收藏「${courseTitle}」`, `Save ${courseTitle}`) : wishlist ? t('加入心愿单', 'Add to wishlist') : t('收藏', 'Save')} aria-busy={loading || saving}
          aria-disabled={saving || undefined}>
          <Bookmark size={18} aria-hidden fill={active ? 'currentColor' : 'none'} />
        </button>}
      </Tooltip>
      : <button {...buttonProps} type="button" className="platform-button" disabled={buttonProps.disabled || saving}>
        {loading ? <LoadingIndicator>{statusLabel}</LoadingIndicator> : statusLabel}
      </button>}
    {error ? <p role="alert">{error}</p> : null}
    {error && active === null && !signIn ? <button type="button" className="platform-button" disabled={loading} onClick={() => setRevision(value => value + 1)}>{t('重新读取收藏', 'Retry loading saved status')}</button> : null}
  </div>;
}
