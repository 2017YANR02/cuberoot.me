'use client';

import { useRetainedState } from '@/hooks/useRetainedState';
import { useContentRefreshKey } from '@/hooks/useContentRefreshKey';

// 每页顶部管理员通知条(维护中 / WIP / 已知 bug)。全站注入(见 app/[lang]/layout.tsx)。
//   - 访客:看到匹配当前页的 enabled 通知,可关闭。首页专属通知按 ID 隐藏，其他通知按版本隐藏。
//   - 管理员:首页顶部公告从导航栏进入编辑，其他页面仍支持直接编辑。
// 数据走 /v1/page-notices(公开读 + admin 写),鉴权 authHeaders(WCA OAuth / X-Admin-Key)。
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowRight, ExternalLink, Pencil } from '@app-foundation/icons/lucide';
import { useIsAdmin } from '@/lib/auth-store';
import { useDouyinToolSurface } from '@/lib/douyin-content';
import { douyinContentAvailable } from '@cuberoot/shared/douyin-content';
import { tr, useLang } from '@/i18n/tr';
import dynamic from 'next/dynamic';
import AppLink from './AppLink';
import { ClearButton } from './ClearButton';
import type { NoticeFormState } from './PageNoticeEditor';
import { usePageNoticeDismissals } from '@/hooks/usePageNoticeDismissals';
import {
  type PageNotice, type NoticePlacement,
  fetchPageNotices, fetchAllPageNotices, noticeTargetKind,
  PAGE_NOTICE_EDITOR_EVENT, pageKeyFromPathname, matchNotices,
} from '@/lib/page-notices-api';
import {
  isColorKey as isColor, iconFor,
} from '@/lib/page-notice-visuals';
import { useMembershipReminder } from './MembershipReminder';
import './PageNoticeBar.css';

const PageNoticeEditor = dynamic(() => import('./PageNoticeEditor'));

// 通知正文里的裸 http/https URL 自动变成可点链接(正文由管理员撰写,可信;只认 http/https,
// 天然排除 javascript:/data:)。URL 结尾紧贴的中英句读 / 右括号不算进链接。
const URL_RE = /https?:\/\/\S+/g;
const URL_TRAIL_RE = /[.,;:!?'")\]}，。;：！？、）】》]+$/;

function linkifyText(text: string): ReactNode {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  URL_RE.lastIndex = 0;
  for (let m = URL_RE.exec(text); m; m = URL_RE.exec(text)) {
    let url = m[0];
    const trail = url.match(URL_TRAIL_RE)?.[0] ?? '';
    if (trail) url = url.slice(0, -trail.length);
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(
      <a key={key++} className="page-notice-link" href={url} target="_blank" rel="noopener noreferrer">{url}</a>,
    );
    if (trail) out.push(trail);
    last = m.index + m[0].length;
  }
  if (out.length === 0) return text;          // 没有 URL:原样返回,避免多包一层
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function dateTimeInputValue(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function formForNotice(n: PageNotice): NoticeFormState {
  return {
    id: n.id,
    path: n.path,
    placement: n.placement ?? 'page_top',
    level: n.level,
    icon: n.icon ?? '',
    color: n.color ?? '',
    bodyZh: n.bodyZh,
    bodyEn: n.bodyEn,
    href: n.href ?? '',
    enabled: n.enabled,
    dismissible: n.dismissible,
    startsAt: dateTimeInputValue(n.startsAt),
    endsAt: dateTimeInputValue(n.endsAt),
  };
}

export function SubpageNoticeBar() {
  const pathname = usePathname();
  return pageKeyFromPathname(pathname || '/') === '/' ? null : <PageNoticeBar />;
}

export default function PageNoticeBar() {
  const pathname = usePathname();
  const lang = useLang();
  const isAdmin = useIsAdmin();
  const douyin = useDouyinToolSurface();
  const key = pageKeyFromPathname(pathname || '/');

  const [notices, setNotices] = useRetainedState<PageNotice[]>('page-notices:public', []);
  const { dismissed, dismiss } = usePageNoticeDismissals(notices);
  const [form, setForm] = useState<NoticeFormState | null>(null);
  const refreshKey = useContentRefreshKey(form === null);

  // layout 常驻：导航和返回页面时核对通知；后端失败时保留已有内容。
  useEffect(() => {
    let active = true;
    fetchPageNotices().then(rows => { if (active) setNotices(rows); }).catch(() => {});
    return () => { active = false; };
  }, [key, refreshKey, setNotices]);

  // 写操作后用返回行就地更新，改动即时可见。
  const applyResult = (row: PageNotice) => {
    setNotices((prev) => {
      const rest = prev.filter((n) => n.id !== row.id && !(
        n.path === row.path && (n.placement ?? 'page_top') === (row.placement ?? 'page_top')
      ));
      return row.enabled ? [...rest, row] : rest;
    });
  };

  const openNew = useCallback(async () => {
    // 拉 manage(含 disabled)看本页 key 是否已有被关掉的通知,有则预填避免重复。
    let existing: PageNotice | undefined;
    try {
      existing = (await fetchAllPageNotices()).find(
        (n) => n.path === key && (n.placement ?? 'page_top') === 'page_top',
      );
    } catch { /* 拿不到就当全新 */ }
    setForm(existing
      ? formForNotice(existing)
      : { id: null, path: key, placement: 'page_top', level: 'info', icon: '', color: '', bodyZh: '', bodyEn: '', href: '', enabled: true, dismissible: true, startsAt: '', endsAt: '' });
  }, [key]);

  const openFeatured = useCallback(async () => {
    let existing: PageNotice | undefined;
    try {
      existing = (await fetchAllPageNotices()).find(
        (n) => n.path === '/' && n.placement === 'home_featured',
      );
    } catch { /* 拿不到就当全新 */ }
    setForm(existing
      ? formForNotice(existing)
      : { id: null, path: '/', placement: 'home_featured', level: 'info', icon: 'megaphone', color: 'terracotta', bodyZh: '', bodyEn: '', href: '', enabled: true, dismissible: false, startsAt: '', endsAt: '' });
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    const openEditor = (event: Event) => {
      const placement = (event as CustomEvent<NoticePlacement>).detail;
      void (placement === 'home_featured' ? openFeatured() : openNew());
    };
    window.addEventListener(PAGE_NOTICE_EDITOR_EVENT, openEditor);
    return () => window.removeEventListener(PAGE_NOTICE_EDITOR_EVENT, openEditor);
  }, [isAdmin, openFeatured, openNew]);

  const openEdit = (n: PageNotice) => {
    setForm(formForNotice(n));
  };

  const pick = (n: PageNotice) => (lang === 'en' ? (n.bodyEn || n.bodyZh) : (n.bodyZh || n.bodyEn));

  const onHome = key === '/';
  const visible = matchNotices(notices, key)
    .map((notice) => ({
      notice,
      canDismiss: notice.dismissible && (!isAdmin || (onHome && notice.path === '/')),
    }))
    .filter(({ notice, canDismiss }) => !canDismiss || !dismissed.has(notice.id));
  const membershipReminder = useMembershipReminder();
  const hasBanner = membershipReminder !== null || visible.length > 0;

  // 把本条实际高度写进 --page-notice-h,供全屏页(position:fixed;inset:0,如 /sim /paint)
  // 顶部让位。编辑器在独立弹窗里，无横幅时置 0。
  const wrapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    const el = wrapRef.current;
    if (!el) { root.style.setProperty('--page-notice-h', '0px'); return; }
    const write = () => root.style.setProperty('--page-notice-h', `${el.offsetHeight}px`);
    write();
    const ro = new ResizeObserver(write);
    ro.observe(el);
    return () => { ro.disconnect(); root.style.setProperty('--page-notice-h', '0px'); };
  }, [hasBanner]);

  return (
    <>
      {hasBanner && <div className="page-notice-wrap" data-home={onHome || undefined} data-analytics-disabled="true" ref={wrapRef}>
        {membershipReminder}
        {visible.map(({ notice: n, canDismiss }) => {
          const Icon = iconFor(n);
          const kind = douyin && n.href?.startsWith('/') && !douyinContentAvailable(n.href) ? null : noticeTargetKind(n.href);
          const showLinkIcon = !onHome || !canDismiss;
          const content = <>
            <Icon className="page-notice-icon" size={17} aria-hidden />
            <span className="page-notice-body">{kind ? pick(n) : linkifyText(pick(n))}</span>
            {showLinkIcon && kind === 'internal' && <ArrowRight className="page-notice-arrow" size={16} aria-hidden />}
            {showLinkIcon && kind === 'external' && <ExternalLink className="page-notice-arrow" size={15} aria-hidden />}
          </>;
          return (
            <div key={n.id} className="page-notice" data-level={n.level}
              data-color={isColor(n.color) ? n.color : undefined} role="status">
              {isAdmin && (!onHome || n.path !== '/' || douyin) && (
                <button type="button" className="page-notice-btn page-notice-edit" onClick={() => openEdit(n)}
                  aria-label={tr({ en: 'Edit notice', zh: '编辑通知' })}>
                  <Pencil size={15} aria-hidden />
                </button>
              )}
              {/* allow-nested-link: linked banners use plain text; inline URLs are rendered only without a target. */}
              {n.href && kind === 'internal'
                ? <AppLink className="page-notice-content page-notice-target" href={n.href}>{content}</AppLink>
                : n.href && kind === 'external'
                  ? <a className="page-notice-content page-notice-target" href={n.href} target="_blank" rel="noopener noreferrer">{content}</a>
                  : <div className="page-notice-content">{content}</div>}
              {canDismiss && (
                <div className="page-notice-actions">
                  <ClearButton variant="standalone" className="page-notice-btn" onClick={() => dismiss(n)}
                    ariaLabel={tr({ en: 'Dismiss', zh: '关闭' })} />
                </div>
              )}
            </div>
          );
        })}
      </div>}
      {isAdmin && form && (
        <PageNoticeEditor form={form} setForm={setForm} onSaved={applyResult}
          onDeleted={id => setNotices(prev => prev.filter(notice => notice.id !== id))} />
      )}
    </>
  );
}
