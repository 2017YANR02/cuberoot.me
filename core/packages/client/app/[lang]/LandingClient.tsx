'use client';
import { HomeToolbarIcon } from '@/components/HomeToolbarIcon';
import { IcpRegistration, PublicSecurityRegistration } from '@app-foundation/registration-ui';
import beianBadge from '@app-foundation/registration-ui/beian-badge.png';
import { useDouyinToolSurface } from '@/lib/douyin-content';
import { douyinContentAvailable } from '@cuberoot/shared/douyin-content';
import { isInstalledWebsiteSurface, isInstalledCommunityHref, useInstalledCommunityDisabled } from '@/lib/installed-content';

import { rememberInstalledToolsHome } from '@/lib/installed-tools-home';
import { useRetainedState } from '@/hooks/useRetainedState';
import { subscribeToContentRefresh } from '@/hooks/useContentRefreshKey';
import { usePageNoticeDismissals } from '@/hooks/usePageNoticeDismissals';
import { useHomeScrollRestoration } from '@/hooks/useHomeScrollRestoration';
import { applyHomeSectionOrder } from '@/lib/home-section-order';
import { SkeletonBlock } from '@/components/ContentSkeleton';

/** Site entrypoint — Landing page. */
import { listenForMiniProgramTabSession } from '@/lib/miniprogram-tab-session';
import { memo, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { parseAsBoolean, parseAsString, useQueryState } from 'nuqs';
import { ArrowRight, BookOpen, Building2, Crown, Folder, Heart, LayoutDashboard, Lock, LockOpen, User, type LucideIcon } from '@app-foundation/icons/lucide';
import Link from '@/components/AppLink';
import { SHOP_ROOT } from '@/lib/shop';
import { RecordBadge } from '@/components/RecordBadge';
import { CubingIcon } from '@cuberoot/event-icon';
import HeaderToggles from '@/components/HeaderToggles';
import PageNoticeBar from '@/components/PageNoticeBar';
import HomeNavigation from '@/components/HomeNavigation';
import HomeBackground from '@/components/HomeBackground';
import { CubeRootLogoImage } from '@/components/CubeRootLogo';
import { Tooltip } from '@/components/Tooltip';
import { ClearButton } from '@/components/ClearButton';
import OnboardingGuideModal from '@/components/OnboardingGuideModal';
import { isOnboardingGuided, markOnboardingGuided } from '@/lib/onboarding';
import './home-background.css';
import { useAuthUser, nextQuery, authActions } from '@/lib/auth-store';
import { fmtVipId } from '@/lib/membership-format';
import FilmPreview from './films/FilmPreview';
import LandingSearch from '@/components/LandingSearch';
import PersonUpcomingComps from '@/components/persons/sections/PersonUpcomingComps';
import { useCompFollows } from '@/components/CompFollow';
import SearchInput from '@/components/SearchInput';
import LazyVisible from '@/components/LazyVisible';
import { RecentWorldRecords, useRecentRecords } from '@/components/RecentRecords';
import {
  FOOTER_ENTRIES,
  PRIMARY_CARDS,
  SEARCH_CARDS,
  SECTIONS,
  TEXTS,
  WCA_CARDS,
  applyLandingCardOrder,
  isLandingSearchCardVisible,
  type CardConfig,
} from '@/lib/landing-sections';

// Below-the-fold widgets — dynamic to defer client hydrate / chunk fetch.
// The dynamic fallback and viewport placeholder use the same measured height,
// so crossing the lazy boundary does not collapse the page before data arrives.
const OngoingComps = dynamic(() => import('@/components/OngoingComps'), {
  loading: () => <SkeletonBlock className="landing-widget-skeleton" />,
});
const RecentScrambles = dynamic(() => import('@/components/RecentScrambles'), {
  loading: () => <SkeletonBlock className="landing-widget-skeleton" />,
});
const TodayRecon = dynamic(() => import('@/components/TodayRecon'), {
  loading: () => <SkeletonBlock className="landing-widget-skeleton" />,
});
const DailyCubeHomeCard = dynamic(() => import('@/components/DailyCubeHomeCard'), {
  ssr: false,
  loading: () => <SkeletonBlock className="landing-widget-skeleton" />,
});
const ForumFeedPreview = dynamic(() => import('@/components/forum/ForumFeedPreview'), {
  loading: () => <SkeletonBlock className="landing-widget-skeleton" />,
});
const ContactDetails = dynamic(() => import('@/components/ContactDetails'), { ssr: false });
import '../landing.css';
import '@/components/landing-bento.css';
import { LandingBentoVisual } from '@/components/LandingBentoVisual';
import {
  BENTO_CARD_SUBTITLES,
  buildBentoSectionPlan,
  isBentoSection,
  type BentoSectionId,
  type BentoSlot,
  type BentoVariant,
} from '@/lib/landing-bento';
import { trFor, useLang } from '@/i18n/tr';
import { isAdminWcaId } from '@cuberoot/shared/admin';
import { fetchPageNotices, type PageNotice } from '@/lib/page-notices-api';
import { colorFor, homepageNoticeTitle, iconFor } from '@/lib/page-notice-visuals';
import { displayCuberName } from '@/lib/cuber-name-display';
import { WcaPersonTeamBadge } from '@/components/WcaPersonTeamBadge';
import { listPublicMembers, type PublicMember } from '@/lib/membership-api';
import { getHomeLayout, reorderHomeCards, setHomeCardLock } from '@/lib/home-card-order-api';
import type { HomeLayoutSnapshot } from '@/lib/home-layout';
import { getPinnedRecons, setReconHomePin } from '@/lib/recon-api';
import { HOME_MEMBER_SECTION_IDS } from '@cuberoot/shared/site-directory';

const ABOUT_FOOTER_ENTRY = FOOTER_ENTRIES.find((entry) => entry.id === 'about')!;
const CONTACT_FOOTER_ENTRY = FOOTER_ENTRIES.find((entry) => entry.id === 'contact')!;
const CREDITS_FOOTER_ENTRY = FOOTER_ENTRIES.find((entry) => entry.id === 'credits')!;
const SUPPORT_FOOTER_ENTRY = FOOTER_ENTRIES.find((entry) => entry.id === 'support')!;
const GITHUB_FOOTER_ENTRY = FOOTER_ENTRIES.find((entry) => entry.id === 'github')!;

const ADMIN_HUB_LINKS: readonly { id: string; href: string; Icon: LucideIcon; label: { zh: string; en: string } }[] = [
  { id: 'admin-hub', href: '/admin', Icon: LayoutDashboard, label: { zh: '管理后台', en: 'Admin Hub' } },
  { id: 'admin-console', href: '/admin/team?section=hub', Icon: Building2, label: { zh: '团队控制台', en: 'Team Console' } },
  { id: 'admin-content', href: '/admin?section=content', Icon: BookOpen, label: { zh: '内容与业务', en: 'Content & Commerce' } },
  { id: 'admin-work', href: '/admin?section=system&view=workspace', Icon: Folder, label: { zh: '工作资料', en: 'Work Resources' } },
];

const EMPTY_NOTICES: PageNotice[] = [];

// Temporary homepage feature; restore the managed notice on 2026-09-17 (UTC+8).
const HISTORY_HOME_FEATURE: PageNotice = {
  id: -1, path: '/', placement: 'home_featured', level: 'info',
  bodyZh: '把时间，走成风景。', bodyEn: 'Walk through a landscape of time.',
  href: '/dev/changelog', enabled: true, dismissible: false,
  endsAt: '2026-09-17T00:00:00+08:00', updatedAt: '2026-09-09T00:00:00+08:00',
};

const loadCardEditor = () => import('./LandingCardEditor');
const prepareCardEditor = () => { void loadCardEditor().catch(() => { /* Retry on click. */ }); };

// A click inside the embedded homepage can restore window focus. Revalidate
// these small JSON responses without redrawing every link when nothing changed.
function keepUnchanged<T extends PageNotice[] | HomeLayoutSnapshot>(previous: T | null, next: T): T {
  return previous && JSON.stringify(previous) === JSON.stringify(next) ? previous : next;
}

interface LandingCardContentProps {
  label: string;
  Icon?: LucideIcon;
  toolbarCalendar?: boolean;
  iconImg?: string;
  record?: string;
  iconText?: string;
  puzzleIcon?: string;
}

const LandingCardContent = memo(function LandingCardContent({ label, Icon, toolbarCalendar, iconImg, record, iconText, puzzleIcon }: LandingCardContentProps) {
  return (
    <>
      {(iconImg || Icon || record || iconText || puzzleIcon) && (
        <div className="landing-card-icon">
          {puzzleIcon ? <CubingIcon icon={puzzleIcon} /> : iconText ? <span className="landing-card-icon-text">{iconText}</span> : record ? <RecordBadge record={record} /> : iconImg
            ? <img src={iconImg} alt="" className="landing-card-logo" aria-hidden="true" />
            : toolbarCalendar ? <HomeToolbarIcon name="calendar-days" /> : Icon
              ? <Icon size={30} strokeWidth={1.5} />
              : null}
        </div>
      )}
      <div className="landing-card-name">
        <span>{label}</span>
      </div>
    </>
  );
});

type ReconSolve = Awaited<ReturnType<typeof getPinnedRecons>>[number];

// Only the guide consumes query state; its production prerender bailout must not hide the homepage.
function LandingOnboarding({ mounted, personalLoading, isHome, selectHome }: { mounted: boolean; personalLoading: boolean; isHome: boolean; selectHome: () => void }) {
  const user = useAuthUser();
  const [guideOpen, setGuideOpen] = useState(false);
  const [navigationSearch] = useQueryState('navigationSearch', parseAsString);
  const [replayGuide, setReplayGuide] = useQueryState('guide', parseAsBoolean.withDefault(false));
  useEffect(() => {
    setGuideOpen(false);
    // The navigation search frame reuses the homepage, including during preload.
    if (!mounted || navigationSearch === '1') return;
    let active = true;
    let timer: number | undefined;
    let observer: MutationObserver | undefined;
    if (replayGuide) {
      if (!isHome) selectHome();
      else setGuideOpen(true);
    } else if (isHome) {
      // Inline Tools search can open before the lookup finishes or during the tour.
      const root = document.documentElement;
      const searching = () => root.hasAttribute('data-embedded-search-open');
      if (searching()) return;
      void isOnboardingGuided(user).then(seen => {
        if (!active || seen || searching()) return;
        observer = new MutationObserver(() => {
          if (!searching()) return;
          window.clearTimeout(timer);
          setGuideOpen(false);
          observer?.disconnect();
        });
        observer.observe(root, { attributes: true, attributeFilter: ['data-embedded-search-open'] });
        timer = window.setTimeout(() => setGuideOpen(true), 600);
      });
    }
    return () => { active = false; observer?.disconnect(); window.clearTimeout(timer); };
  }, [mounted, navigationSearch, user?.uid, user?.wcaId, replayGuide, isHome, selectHome]);
  const closeGuide = useCallback(() => {
    setGuideOpen(false);
    void markOnboardingGuided(user);
    if (replayGuide) void setReplayGuide(null);
  }, [user, replayGuide, setReplayGuide]);
  return <OnboardingGuideModal open={navigationSearch !== '1' && isHome && guideOpen && !personalLoading} onClose={closeGuide} />;
}

// Flip the color layer from the entry tile without moving its link or glass surface.
function turnShortcutLayers(event: PointerEvent<HTMLDivElement>) {
  const grid = event.currentTarget;
  // Keep the first tile's turn until the pointer leaves the entire grid, including its gaps.
  if (grid.hasAttribute('data-turning')) return;
  if (event.pointerType !== 'mouse' || event.buttons || !(event.target instanceof Element)) return;
  const card = event.target.closest('.landing-card');
  if (!card) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const layers = Array.from(grid.querySelectorAll<HTMLElement>('.home-turn-mask > span'));
  const source = layers.findIndex(layer => card.contains(layer));
  if (layers.length !== 9 || source < 0) return;
  const col = source % 3;
  const row = Math.floor(source / 3);
  const rect = card.getBoundingClientRect();
  const entryX = Math.abs((event.clientX - rect.left) / rect.width - 0.5);
  const entryY = Math.abs((event.clientY - rect.top) / rect.height - 0.5);
  const columns = source === 4 || (col !== 1 && (row === 1 || entryX > entryY));
  grid.dataset.turning = '';
  layers.forEach((layer, index) => {
    const dx = index % 3 - col;
    const dy = Math.floor(index / 3) - row;
    const primary = columns ? dx : dy;
    const secondary = columns ? dy : dx;
    const direction = Math.sign(primary) || ((columns ? col : row) === 2 ? -1 : 1);
    layer.style.transformOrigin = columns
      ? (direction > 0 ? 'left' : 'right')
      : (direction > 0 ? 'top' : 'bottom');
    const axis = columns ? 'Y' : 'X';
    const angle = direction * (columns ? -88 : 88);
    layer.getAnimations().forEach(animation => animation.cancel());
    layer.animate([
      { transform: `perspective(360px) rotate${axis}(${angle}deg)`, opacity: 0.18 },
      { transform: `perspective(360px) rotate${axis}(0deg)`, opacity: 1 },
    ], {
      delay: Math.abs(primary) * 110 + Math.abs(secondary) * 45,
      duration: 360, easing: 'cubic-bezier(.2,.68,.25,1)', fill: 'backwards',
    });
  });
}

function fadeShortcutLayers(event: PointerEvent<HTMLDivElement>) {
  const grid = event.currentTarget;
  if (!grid.hasAttribute('data-turning')) return;
  // Fade unfinished flips from their visible angle as well.
  grid.querySelectorAll('.home-turn-mask > span').forEach(layer => {
    layer.getAnimations().forEach(animation => animation.pause());
  });
  delete grid.dataset.turning;
}

function useShortcutScrollColor(enabled: boolean) {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!enabled || !grid) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const rows = ['--home-logo-row-1', '--home-logo-row-2', '--home-logo-row-3'];
    const previous = [0, 0, 0];
    let frame: number | null = null;

    const update = () => {
      frame = null;
      const scroll = Math.max(0, window.scrollY - 8);
      // Start after the page moves and the grid approaches the visible area.
      const distance = motion.matches || scroll === 0
        ? 0
        : Math.min(scroll, window.innerHeight * 0.9 - grid.getBoundingClientRect().top);
      rows.forEach((property, index) => {
        const phase = Math.max(0, Math.min(1, (distance - index * 34) / 96));
        const percent = Math.round(phase * phase * (3 - 2 * phase) * 1000) / 10;
        if (percent === previous[index]) return;
        previous[index] = percent;
        grid.style.setProperty(property, `${percent}%`);
      });
    };
    const schedule = () => { frame ??= window.requestAnimationFrame(update); };
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    resize?.observe(grid);
    resize?.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    motion.addEventListener('change', schedule);
    schedule();
    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      motion.removeEventListener('change', schedule);
      resize?.disconnect();
      rows.forEach(property => grid.style.removeProperty(property));
    };
  }, [enabled]);

  return gridRef;
}

export default function LandingPage({ initialLayout = null }: { initialLayout?: HomeLayoutSnapshot | null }) {
  useEffect(() => listenForMiniProgramTabSession('tools'), []);
  const douyin = useDouyinToolSurface();
  const communityDisabled = useInstalledCommunityDisabled();
  // Title is owned by page.tsx's generateMetadata (lib/page-meta.ts, key '').
  // The useDocumentTitle('', '') call that used to live here forced the tab back
  // to the bare brand after hydration, which would now overwrite that title.
  const lang = useLang();
  const tr = trFor(lang);
  // Browser-only onboarding and hostname-based registration display wait for hydration.
  const [mounted, setMounted] = useState(false);
  const [showBeian, setShowBeian] = useState(false);

  useEffect(() => {
    // Navigation is interactive. Firefox may cancel optional widget imports
    // during a reload, before pagehide fires. They cannot fail this boot.
    window.dispatchEvent(new Event('app-boot-stop'));
    setMounted(true);
    const h = window.location.hostname;
    setShowBeian(/(^|\.)cuberoot\.me$/i.test(h) || h === 'localhost' || h === '127.0.0.1');
  }, []);

  // Only warm the two fixed learning directories visible in an installed App.
  // Detail links and the rest of the catalog stay on demand.
  const network = mounted ? (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection : undefined;
  const inInstalledApp = mounted && isInstalledWebsiteSurface();
  const warmLearningRoutes = inInstalledApp && navigator.onLine
    && !network?.saveData && !['slow-2g', '2g'].includes(network?.effectiveType ?? '');
  const { records, filled: recentRecords } = useRecentRecords(lang === 'zh');
  const user = useAuthUser();
  const compFollows = useCompFollows();
  const personalKey = user ? `${user.uid ?? ''}:${user.wcaId}` : null;
  const [personalReadyKey, setPersonalReadyKey] = useRetainedState<string | null>('home:personalReadyKey', null);
  const onPersonalReady = useCallback(() => setPersonalReadyKey(personalKey), [personalKey, setPersonalReadyKey]);
  // Maintainer requested URL-stable home sections; retain only within this session.
  const [selectedSection, setSelectedSection] = useRetainedState('home:section', 'home');
  const selectHome = useCallback(() => setSelectedSection('home'), [setSelectedSection]);
  const personalLoading = Boolean(user && (!compFollows.loaded || personalReadyKey !== personalKey));
  const isAdmin = Boolean(user?.isAdmin || isAdminWcaId(user?.wcaId));
  const activeSection = selectedSection === 'admin' && !isAdmin ? 'home' : selectedSection;
  useHomeScrollRestoration(activeSection !== 'home' || !personalLoading, activeSection);
  const shortcutGridRef = useShortcutScrollColor(activeSection === 'home' && !douyin);
  const selectSection = (section: string) => {
    if (section === 'admin' && !isAdmin) return;
    setSelectedSection(section);
  };
  const [featuredNotices, setFeaturedNotices] = useRetainedState<PageNotice[] | null>('home:featuredNotices', null);
  const { dismissed, dismiss } = usePageNoticeDismissals(featuredNotices ?? EMPTY_NOTICES);
  const [publicMembers, setPublicMembers] = useRetainedState<PublicMember[] | null>('home:publicMembers', null);
  const [visibleWidgets, setVisibleWidgets] = useRetainedState<Record<string, boolean>>('home:visibleWidgets', {});
  const rememberWidget = (key: string) => setVisibleWidgets(previous => previous[key] ? previous : { ...previous, [key]: true });
  const [memberQueries, setMemberQueries] = useState({ enterprise: '', individual: '' });
  const orderedMembers = useMemo(() => [...(publicMembers ?? [])].sort((a, b) => {
    const aId = /^VIP(\d+)$/.exec(a.vipId ?? '');
    const bId = /^VIP(\d+)$/.exec(b.vipId ?? '');
    if (!aId) return bId ? 1 : 0;
    if (!bId) return -1;
    const aNumber = BigInt(aId[1]);
    const bNumber = BigInt(bId[1]);
    return aNumber < bNumber ? -1 : aNumber > bNumber ? 1 : 0;
  }), [publicMembers]);

  useEffect(() => {
    let active = true;
    let managedNotices: PageNotice[] = [];
    const endsAt = Date.parse(HISTORY_HOME_FEATURE.endsAt!);
    const publish = () => {
      const next = Date.now() < endsAt ? [HISTORY_HOME_FEATURE, ...managedNotices] : managedNotices;
      setFeaturedNotices(previous => keepUnchanged(previous, next));
    };
    if (Date.now() < endsAt) publish();
    const expiryTimer = Date.now() < endsAt ? window.setTimeout(publish, endsAt - Date.now()) : undefined;
    const refresh = () => {
      fetchPageNotices()
        .then((rows) => {
          if (!active) return;
          managedNotices = rows.filter((row) => row.placement === 'home_featured' && row.path === '/');
          publish();
        })
        .catch(() => {
          if (active) setFeaturedNotices(previous => previous ?? EMPTY_NOTICES);
        });
    };
    refresh();
    const stop = subscribeToContentRefresh(refresh);
    return () => { active = false; stop(); window.clearTimeout(expiryTimer); };
  }, [setFeaturedNotices]);

  const t = useCallback((key: keyof typeof TEXTS) => TEXTS[key][lang], [lang]);

  // 右上角 登录 / 我的 入口,两态都是真链接、都指 /account(全站无登录弹层)。useAuthUser
  // 是 hydration-safe(SSG 首帧按未登录渲染,挂载后才切到已登录),避免 SSG/CSR 错配。

  const [editor, setEditor] = useState<Awaited<ReturnType<typeof loadCardEditor>> | null>(null);
  const [openingEditor, setOpeningEditor] = useState(false);
  const canEditCards = isAdmin && editor !== null;
  const toggleCardEditor = async () => {
    if (!isAdmin || openingEditor) return;
    if (editor) {
      setEditor(null);
      return;
    }
    setOpeningEditor(true);
    try {
      setEditor(await loadCardEditor());
    } catch {
      alert(tr({ zh: '卡片编辑器加载失败，请重试。', en: 'Could not load the card editor. Try again.' }));
    } finally {
      setOpeningEditor(false);
    }
  };
  const [pinnedRecons, setPinnedRecons] = useRetainedState<ReconSolve[] | null>('home:pinnedRecons', null);
  const [savingPin, setSavingPin] = useState(false);
  const pendingPin = useRef(false);
  const pinRevision = useRef(0);
  const [pinError, setPinError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    const revision = pinRevision.current;
    getPinnedRecons().then(rows => { if (active && pinRevision.current === revision) setPinnedRecons(rows); }).catch(() => {
      if (active && pinRevision.current === revision) setPinError(tr({ zh: '置顶复盘加载失败，请刷新重试。', en: 'Could not load pinned recons. Please refresh to retry.' }));
    });
    return () => { active = false; };
  }, [setPinnedRecons, tr]);
  const onPin = async (solve: ReconSolve, pinned: boolean) => {
    if (!canEditCards || pendingPin.current) return;
    pendingPin.current = true;
    setSavingPin(true);
    setPinError(null);
    try {
      await setReconHomePin(solve.id, pinned);
      pinRevision.current++;
      setPinError(null);
      setPinnedRecons(prev => pinned
        ? [solve]
        : (prev ?? []).filter(item => item.id !== solve.id));
    } catch {
      setPinError(tr({ zh: '置顶设置未保存，请重试。', en: 'Could not save the pin. Please try again.' }));
    } finally {
      pendingPin.current = false;
      setSavingPin(false);
    }
  };
  const [homeLayout, setHomeLayout] = useState(initialLayout);
  useEffect(() => {
    if (homeLayout) rememberInstalledToolsHome(<LandingPage initialLayout={homeLayout} />);
  }, [homeLayout, user]);
  const cardOrders = homeLayout?.orders ?? {};
  const cardLocks = homeLayout?.locks ?? {};
  const locksLoaded = homeLayout !== null;
  const showMembers = isAdmin || Object.values(HOME_MEMBER_SECTION_IDS).some(id => cardLocks[id] === false);
  useEffect(() => {
    if (!showMembers) return;
    const request = new AbortController();
    listPublicMembers(request.signal)
      .then(members => { if (!request.signal.aborted) setPublicMembers(members); })
      .catch(() => { /* 会员名单不可阻断首页 */ });
    return () => request.abort();
  }, [showMembers, setPublicMembers]);

  const [locksFailed, setLocksFailed] = useState(false);
  const [locksRetry, setLocksRetry] = useState(0);
  const [savingLocks, setSavingLocks] = useState<Set<string>>(new Set());
  useEffect(() => {
    let controller: AbortController | undefined;
    let timeout: number | undefined;
    const refresh = () => {
      controller?.abort();
      window.clearTimeout(timeout);
      const request = new AbortController();
      controller = request;
      setLocksFailed(false);
      const deadline = window.setTimeout(() => {
        request.abort();
        setLocksFailed(true);
      }, 8_000);
      timeout = deadline;
      getHomeLayout(request.signal).then((layout) => {
        if (!request.signal.aborted) setHomeLayout(previous => keepUnchanged(previous, layout));
      }).catch(() => {
        if (!request.signal.aborted) setLocksFailed(true);
      }).finally(() => window.clearTimeout(deadline));
    };
    refresh();
    const stop = subscribeToContentRefresh(refresh);
    window.addEventListener('online', refresh);
    return () => {
      stop();
      controller?.abort();
      window.clearTimeout(timeout);
      window.removeEventListener('online', refresh);
    };
  }, [locksRetry]);

  const searchCards = useMemo(
    () => SEARCH_CARDS.filter((card) => (isAdmin || locksLoaded)
      && isLandingSearchCardVisible({ ...card, lockedForNonAdmin: cardLocks[card.id] ?? card.lockedForNonAdmin }, isAdmin)),
    [isAdmin, cardLocks, locksLoaded],
  );
  const pathname = usePathname();
  // 已登录时右上角只保留头像(去掉名字);无头像退回 User 图标。
  const authInner = user && (
    user.avatar
      ? <img src={user.avatar} alt="" className="landing-auth-avatar" />
      : <HomeToolbarIcon name="user" />
  );

  const renderLock = (id: string, locked: boolean, adminOnly = false, label?: string) => canEditCards && (
    <button type="button" className="landing-card-lock" aria-pressed={locked}
      disabled={adminOnly || !locksLoaded || savingLocks.has(id)}
      title={adminOnly ? tr({ zh: '仅管理员可见', en: 'Administrators only' }) : !locksLoaded ? tr({ zh: '锁定状态尚未加载', en: 'Lock status has not loaded' }) : locked ? tr({ zh: '解锁', en: 'Unlock' }) : tr({ zh: '锁定', en: 'Lock' })}
      aria-label={adminOnly ? tr({ zh: '仅管理员可见', en: 'Administrators only' }) : locked ? tr({ zh: `解锁${label ?? '卡片'}`, en: `Unlock ${label ?? 'card'}` }) : tr({ zh: `锁定${label ?? '卡片'}`, en: `Lock ${label ?? 'card'}` })}
      onClick={async () => {
        setSavingLocks((current) => new Set(current).add(id));
        try {
          await setHomeCardLock(id, !locked);
          setHomeLayout(current => current && { ...current, locks: { ...current.locks, [id]: !locked } });
        } catch (error) {
          alert(tr({ zh: `保存失败：${error instanceof Error ? error.message : String(error)}`, en: `Save failed: ${error instanceof Error ? error.message : String(error)}` }));
        } finally {
          setSavingLocks((current) => { const next = new Set(current); next.delete(id); return next; });
        }
      }}>
      {locked ? <Lock size={14} /> : <LockOpen size={14} />}
    </button>
  );

  const isCardLocked = (card: CardConfig) => Boolean(card.adminOnly)
    || (cardLocks[card.id] ?? Boolean(card.lockedForNonAdmin || card.comingSoon));

  const renderCard = (
    card: CardConfig,
    editable: boolean,
    shortcut: boolean,
    idPrefix = 'card-',
    bento?: { sectionId: BentoSectionId; variant: BentoVariant; draggable: boolean; slotClassName: string },
  ) => {
    const locked = isCardLocked(card);
    const isLocked = locked && !isAdmin;
    const isDevelopment = locked && !card.adminOnly;
    const developmentLabel = locked
      ? tr({ zh: '开发中', en: 'In development' })
      : t('comingSoon');
    const cardContent = (
      <LandingCardContent
        label={t(card.nameKey)}
        Icon={card.Icon}
        toolbarCalendar={card.id === 'calendar'}
        iconImg={card.iconImg}
        record={card.record}
        iconText={card.iconText}
        puzzleIcon={card.puzzleIcon}
      />
    );
    const subtitle = bento && bento.variant !== 'utility' ? BENTO_CARD_SUBTITLES[card.id] : undefined;
    const content = bento && bento.variant !== 'utility' ? (
      <>
        <div className="landing-bento-head">
          <div className="landing-bento-title-row">{cardContent}</div>
          {subtitle && <p className="landing-bento-sub" title={tr(subtitle.description)}>{tr(subtitle)}</p>}
        </div>
        {activeSection === bento.sectionId && <LandingBentoVisual cardId={card.id} />}
      </>
    ) : (
      <>
        {shortcut && <span className="home-turn-mask" aria-hidden="true"><span /></span>}
        {cardContent}
      </>
    );
    const isDisabled = isLocked;
    const isCalendar = card.id === 'calendar';
    const useGlass = !isDisabled && !isCalendar;
    const bentoCardClass = bento ? ` landing-bento-card landing-bento-card--${bento.variant}` : '';
    const className = `landing-card tier-${card.tier}${useGlass ? ' af-glass-surface' : ''}${isDevelopment && !isAdmin ? ' is-disabled' : ''}${bentoCardClass}`;
    const domId = `${idPrefix}${card.id}`;
    let cardElement;
    if (isDisabled) {
      cardElement = (
        <div className={className} id={domId}
          title={developmentLabel} aria-label={isCalendar ? t(card.nameKey) : undefined}
          aria-disabled="true" role="link">
          {content}
        </div>
      );
    } else if (card.internal) {
      cardElement = (
        <Link href={inInstalledApp && card.href === '/alg' ? '/alg/3x3' : card.href} className={className} id={domId}
          prefetch={warmLearningRoutes && (card.href === '/tutorial' || card.href === '/alg') ? null : false}
          data-analytics-entry={card.id}
          aria-label={isCalendar ? t(card.nameKey) : undefined}>
          {content}
        </Link>
      );
    } else {
      cardElement = (
        <a href={card.href} className={className} id={domId}
          data-analytics-entry={card.id}
          target="_blank" rel="noopener noreferrer">
          {content}
        </a>
      );
    }
    const slotClassName = bento?.slotClassName ?? '';
    // Read-only grids retain their server links without registering drag targets.
    if (!editable || !editor || idPrefix !== 'card-') {
      return <div key={domId} style={idPrefix === 'card-' ? { position: 'relative', height: '100%' } : undefined}
        className={`sortable-card${slotClassName ? ` ${slotClassName}` : ''}`}>{cardElement}</div>;
    }
    const cardDraggable = bento?.draggable ?? true;
    return (
      <editor.SortableCard
        key={card.id}
        id={card.id}
        draggable={cardDraggable}
        disabled={!cardDraggable}
        className={slotClassName}
      >
        {renderLock(card.id, locked, card.adminOnly)}
        {cardElement}
      </editor.SortableCard>
    );
  };

  const getCardGroup = (groupId: string, cards: CardConfig[], adminArea = false) => {
    const orderedCards = adminArea
      ? applyLandingCardOrder(cards, cardOrders[groupId] ?? [])
      : applyHomeSectionOrder(groupId, cards, cardOrders[groupId] ?? []);
    // The community's aggregate forum entry stays first; preserve stored order for the rest.
    if (groupId === 'other' && !adminArea) orderedCards.sort((a, b) => Number(b.id === 'forum') - Number(a.id === 'forum'));
    // Split the same full group by access; keep all IDs when saving its order.
    const visibleCards = orderedCards.filter((card) => (!douyin || douyinContentAvailable(card.href))
      && (!communityDisabled || !isInstalledCommunityHref(card.href)) && (isAdmin || locksLoaded)
      && (adminArea ? isAdmin && isCardLocked(card) : !isCardLocked(card)));
    return { orderedCards, visibleCards };
  };

  const groupSecondaryCards = (
    cards: CardConfig[],
    secondaryLabel?: { zh: string; en: string },
    secondaryGroups?: readonly { id: string; label: { zh: string; en: string } }[],
    extraSecondaryCards: CardConfig[] = [],
  ) => {
    const allSecondary = [...cards, ...extraSecondaryCards];
    if (allSecondary.length === 0) return [];
    if (!secondaryGroups?.length) {
      return [{ id: 'secondary', label: secondaryLabel, cards, extraCards: extraSecondaryCards }];
    }
    const assigned = new Set<string>();
    const groups: Array<{
      id: string;
      label?: { zh: string; en: string };
      cards: CardConfig[];
      extraCards: CardConfig[];
    }> = secondaryGroups
      .map(group => {
        const matched = cards.filter(card => card.secondaryGroup === group.id);
        matched.forEach(card => assigned.add(card.id));
        return { id: group.id, label: group.label, cards: matched, extraCards: [] as CardConfig[] };
      })
      .filter(group => group.cards.length > 0);
    const remaining = cards.filter(card => !assigned.has(card.id));
    if (remaining.length > 0 || extraSecondaryCards.length > 0) {
      groups.push({ id: 'other', label: secondaryLabel, cards: remaining, extraCards: extraSecondaryCards });
    }
    return groups;
  };

  const renderCardGrid = (
    groupId: string,
    cards: CardConfig[],
    className: string,
    adminArea = false,
    options?: {
      splitSecondary?: boolean;
      secondaryLabel?: { zh: string; en: string };
      secondaryGroups?: readonly { id: string; label: { zh: string; en: string } }[];
      leadingCards?: CardConfig[];
      extraSecondaryCards?: CardConfig[];
    },
  ) => {
    const { orderedCards, visibleCards } = getCardGroup(groupId, cards, adminArea);
    const leadingCards = options?.leadingCards ?? [];
    const extraSecondaryCards = options?.extraSecondaryCards ?? [];
    if (leadingCards.length === 0 && visibleCards.length === 0 && extraSecondaryCards.length === 0) return null;
    const shortcut = !adminArea && !douyin && !canEditCards && (groupId === 'main' || groupId === 'wca');
    const bentoOverview = Boolean(options?.splitSecondary && !adminArea && isBentoSection(groupId));
    const saveOrder = (current: string[], next: string[]) => {
      if (!canEditCards) return;
      setHomeLayout(current => current && { ...current, orders: { ...current.orders, [groupId]: next } });
      reorderHomeCards(groupId, next).catch((error) => {
        console.error('homepage card reorder failed', error);
        alert(tr({ zh: `排序失败：${error.message}`, en: `Reorder failed: ${error.message}` }));
        setHomeLayout(layout => layout && { ...layout, orders: { ...layout.orders, [groupId]: current } });
      });
    };
    const editable = canEditCards && groupId !== 'calendar';
    const renderGrid = (grid: ReactNode, items?: string[], tierById?: ReadonlyMap<string, string>) => {
      if (!editable || !editor) return grid;
      return (
        <editor.EditorGrid key={groupId} groupId={groupId} orderedIds={orderedCards.map(card => card.id)}
          items={items ?? visibleCards.map(card => card.id)} tierById={tierById} onReorder={saveOrder}>
          {grid}
        </editor.EditorGrid>
      );
    };
    const placement = groupId === 'calendar' ? 'header' : groupId;
    const analyticsDisabled = adminArea || canEditCards ? 'true' : undefined;
    if (bentoOverview && isBentoSection(groupId)) {
      const primaryCards = visibleCards.filter(card => !card.secondary);
      const secondaryCards = visibleCards.filter(card => card.secondary);
      const secondaryGroups = groupSecondaryCards(
        secondaryCards,
        options?.secondaryLabel,
        options?.secondaryGroups,
        extraSecondaryCards,
      );
      const plan = buildBentoSectionPlan({
        sectionId: groupId,
        leadingCards,
        primaryCards,
        secondaryGroups,
        editable,
      });
      const renderSlot = (slot: BentoSlot<CardConfig>, layout: 'bento' | 'utility') => {
        const slotClassName = layout === 'utility'
          ? 'landing-bento-slot'
          : `landing-bento-slot bento-span-${slot.span}${slot.rowSpan ? ` bento-row-${slot.rowSpan}` : ''} bento-mobile-${slot.mobileSpan}`;
        return renderCard(slot.card, slot.editable, false, slot.idPrefix, {
          sectionId: groupId,
          variant: slot.variant,
          draggable: plan.draggableIds.has(slot.card.id),
          slotClassName,
        });
      };
      const grid = (
        <>
          {plan.primarySlots.length > 0 && (
            <div
              className={`landing-bento-grid${editable ? ' is-editing' : ''}`}
              data-analytics-placement={placement}
              data-analytics-disabled={analyticsDisabled}
            >
              {plan.primarySlots.map(slot => renderSlot(slot, 'bento'))}
            </div>
          )}
          {plan.secondaryGroups.map(group => (
            <div key={group.id} className="cards-secondary-group">
              {group.label && <h3 className="cards-secondary-label">{tr(group.label)}</h3>}
              <div
                className={`${group.layout === 'utility' ? 'landing-bento-utility-grid' : 'landing-bento-grid'}${editable ? ' is-editing' : ''}`}
                data-analytics-placement={placement}
                data-analytics-disabled={analyticsDisabled}
              >
                {group.slots.map(slot => renderSlot(slot, group.layout))}
              </div>
            </div>
          ))}
        </>
      );
      if (!editable) return grid;
      const sortableIds = [
        ...plan.primarySlots,
        ...plan.secondaryGroups.flatMap(group => group.slots),
      ]
        .filter(slot => slot.idPrefix === 'card-' && plan.draggableIds.has(slot.card.id))
        .map(slot => slot.card.id);
      return renderGrid(grid, sortableIds, plan.tierById);
    }
    if (options?.splitSecondary) {
      const primaryCards = visibleCards.filter(card => !card.secondary);
      const secondaryCards = visibleCards.filter(card => card.secondary);
      const secondaryGroups = groupSecondaryCards(
        secondaryCards,
        options.secondaryLabel,
        options.secondaryGroups,
        extraSecondaryCards,
      );
      const grid = (
        <>
          {(leadingCards.length > 0 || primaryCards.length > 0) && (
            <div className={className} data-analytics-placement={placement} data-analytics-disabled={analyticsDisabled}>
              {leadingCards.map(card => renderCard(card, false, false, `${groupId}-ref-`))}
              {primaryCards.map(card => renderCard(card, editable, shortcut))}
            </div>
          )}
          {secondaryGroups.map(group => (
            <div key={group.id} className="cards-secondary-group">
              {group.label && <h3 className="cards-secondary-label">{tr(group.label)}</h3>}
              <div className={`${className} cards-container--secondary${editable ? ' is-editing' : ''}`}
                data-analytics-placement={placement} data-analytics-disabled={analyticsDisabled}>
                {group.cards.map(card => renderCard(card, editable, false))}
                {group.extraCards.map(card => renderCard(card, false, false, `${groupId}-ref-`))}
              </div>
            </div>
          ))}
        </>
      );
      return renderGrid(grid);
    }
    const grid = (
      <div key={groupId} className={className} data-analytics-placement={placement}
        data-analytics-disabled={analyticsDisabled}>{visibleCards.map(card => renderCard(card, editable, shortcut))}</div>
    );
    return renderGrid(grid);
  };

  const renderNavigationCards = (cards: CardConfig[], startIndex = 0, secondary = false) => cards.map((card, index) => {
    const content = <LandingCardContent label={t(card.nameKey)} Icon={card.Icon} iconImg={card.iconImg}
      iconText={card.iconText} puzzleIcon={card.puzzleIcon} record={card.record} />;
    const style = { '--nav-item-index': startIndex + index } as CSSProperties;
    const className = secondary
      ? 'home-navigation-card home-navigation-card--secondary af-glass-surface'
      : 'home-navigation-card af-glass-surface';
    return card.internal
      ? <Link key={card.id} href={card.href} className={className} style={style} prefetch={false}>{content}</Link>
      : <a key={card.id} href={card.href} className={className} style={style} target="_blank" rel="noopener noreferrer">{content}</a>;
  });
  const renderSectionFlyout = (
    cards: CardConfig[],
    secondaryLabel?: { zh: string; en: string },
    secondaryGroups?: readonly { id: string; label: { zh: string; en: string } }[],
    leadingCards: CardConfig[] = [],
    extraSecondaryCards: CardConfig[] = [],
  ) => {
    const primary = [...leadingCards, ...cards.filter(card => !card.secondary)];
    const secondary = cards.filter(card => card.secondary);
    const groups = groupSecondaryCards(secondary, secondaryLabel, secondaryGroups, extraSecondaryCards);
    if (primary.length === 0 && groups.length === 0) return [];
    let itemOffset = primary.length;
    return [
      ...renderNavigationCards(primary),
      ...groups.map(group => {
        const items = [...group.cards, ...group.extraCards];
        const start = itemOffset;
        itemOffset += items.length;
        return (
          <div key={`secondary-${group.id}`} className="home-navigation-secondary">
            {group.label && <div className="home-navigation-secondary-label">{tr(group.label)}</div>}
            <div className="home-navigation-secondary-grid">
              {renderNavigationCards(items, start, true)}
            </div>
          </div>
        );
      }),
    ];
  };
  const visibleWcaCards = getCardGroup('wca', WCA_CARDS).visibleCards;
  const visibleCalcCards = getCardGroup('tool', SECTIONS.find(s => s.id === 'tool')?.cards.filter(c => c.id === 'calc') ?? []).visibleCards;
  const adminLockedCards = isAdmin ? [
    ...getCardGroup('main', PRIMARY_CARDS, true).visibleCards,
    ...getCardGroup('wca', WCA_CARDS, true).visibleCards,
    ...SECTIONS.flatMap(section => getCardGroup(section.id, section.cards, true).visibleCards),
  ] : [];
  const navigationFlyouts: Record<string, React.ReactNode> = {
    home: renderNavigationCards([
      ...getCardGroup('main', PRIMARY_CARDS).visibleCards,
      ...visibleWcaCards,
    ]),
    ...Object.fromEntries(SECTIONS.map(section => [section.id,
      renderSectionFlyout(
        getCardGroup(section.id, section.cards.filter(card => card.id !== 'calendar')).visibleCards,
        section.secondaryLabel,
        section.secondaryGroups,
        section.id === 'comp' ? visibleWcaCards : [],
        section.id === 'comp' ? visibleCalcCards : [],
      ),
    ])),
    ...(isAdmin ? {
      admin: [
        ...ADMIN_HUB_LINKS.map((item, index) => (
          <Link key={item.id} href={item.href} className="home-navigation-card af-glass-surface"
            style={{ '--nav-item-index': index } as CSSProperties} prefetch={false}>
            <LandingCardContent label={tr(item.label)} Icon={item.Icon} />
          </Link>
        )),
        ...(adminLockedCards.length > 0 ? [
          <div key="secondary-unpublished" className="home-navigation-secondary">
            <div className="home-navigation-secondary-label">{tr({ zh: '待开放功能', en: 'Unpublished' })}</div>
            <div className="home-navigation-secondary-grid">
              {renderNavigationCards(adminLockedCards, ADMIN_HUB_LINKS.length, true)}
            </div>
          </div>,
        ] : []),
      ],
    } : {}),
  };

  const renderMemberSections = (adminArea = false) => ([
    { id: 'enterprise', enterprise: true, eyebrow: tr({ zh: '企业', en: 'Enterprise' }), title: tr({ zh: '企业 Pro', en: 'Enterprise Pro' }) },
    { id: 'individual', enterprise: false, eyebrow: tr({ zh: '个人', en: 'Individual' }), title: tr({ zh: '个人 Pro', en: 'Personal Pro' }) },
  ] as const).map((section) => {
    const lockId = HOME_MEMBER_SECTION_IDS[section.id];
    const locked = cardLocks[lockId] ?? true;
    if ((!isAdmin && !locksLoaded) || (adminArea ? !isAdmin || !locked : locked)) return null;
    const query = memberQueries[section.id].trim().toLowerCase();
    const sectionMembers = orderedMembers.filter((member) => member.planSlug.startsWith('enterprise_') === section.enterprise);
    if (sectionMembers.length === 0) return null;
    const members = sectionMembers.filter((member) => !query || [
      member.name, member.wcaId, member.vipId ?? '', fmtVipId(member.vipId ?? ''),
    ].some((value) => value.toLowerCase().includes(query)));
    return (
      <section key={section.id} className="cards-section" aria-labelledby={`${section.id}-members-title`}>
        <div className="section-header">
          <div className="landing-member-heading">
            <h2 id={`${section.id}-members-title`} className="section-title-serif">{section.title}</h2>
            {renderLock(lockId, locked, false, section.title)}
          </div>
          <SearchInput
            value={memberQueries[section.id]}
            onChange={(value) => setMemberQueries((current) => ({ ...current, [section.id]: value }))}
            className="landing-member-search"
            placeholder={tr({ zh: '搜索姓名、WCA ID 或 VIP 编号', en: 'Search name, WCA ID or VIP number' })}
            ariaLabel={tr({ zh: `搜索${section.title}`, en: `Search ${section.title.toLowerCase()}` })}
          />
          {members.length === 0 && <div className="section-sub" role="status">{tr({ zh: '没有匹配的 Pro', en: 'No matching Pro members' })}</div>}
        </div>
        {members.length > 0 && (
          <div className="landing-members">
            {members.map((member) => (
              <Link key={member.wcaId} href={`/wca/persons/${member.wcaId}`} className="landing-member" prefetch={false}>
                {member.avatarUrl
                  ? <img src={member.avatarUrl} alt="" className="landing-member-avatar" />
                  : <User size={24} aria-hidden="true" />}
                <span><WcaPersonTeamBadge wcaId={member.wcaId} linked={false} />{displayCuberName(member.name, lang === 'zh')}{member.vipId ? ` ${fmtVipId(member.vipId)}` : ''}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    );
  });

  // Lock-dependent links stay hidden until verified; optional data never hides the page.
  const entryStatus = !locksLoaded && (locksFailed
    ? <div role="alert">
        <p>{tr({ zh: '首页入口加载失败，请重试。', en: 'Home links could not load. Please retry.' })}</p>
        <button type="button" className="app-startup-button app-startup-button-primary"
          onClick={() => setLocksRetry(value => value + 1)}>{tr({ zh: '重试', en: 'Retry' })}</button>
      </div>
    : <SkeletonBlock className="landing-widget-skeleton" />);

  if (douyin) return <div className="landing-page">
    <div className="landing-auth"><HeaderToggles /><Link href="/account" prefetch={false}>{tr({ zh: '我的', en: 'Account' })}</Link></div>
    <div className="brand-line"><span className="brand-name">CubeRoot</span></div>
    <p>{tr({ zh: '计时、成绩记录与比赛信息查询', en: 'Timing, solve records and competition information' })}</p>
    {entryStatus}
    <div className="hero-grids">
      {renderCardGrid('main', PRIMARY_CARDS, 'primary-hero-grid')}
      {renderCardGrid('wca', WCA_CARDS, 'wca-hero-grid')}
    </div>
    {renderCardGrid('tools', SECTIONS.flatMap(section => section.cards), 'cards-container')}
  </div>;

  return (
    <>
    {/* Sample the composited backdrop throughout scrolling. Glisse otherwise swaps
        the raw scenery image for CSS frost when a control crosses a viewport edge. */}
    <div className="landing-page landing-page--navigation" data-home-section={activeSection} data-glisse-refraction="off">
      {activeSection === 'home' && <HomeBackground />}
      <HomeNavigation selected={activeSection} onSelect={selectSection} isAdmin={isAdmin} flyouts={navigationFlyouts}
        sections={SECTIONS} brand={<span className="brand-line">
        <CubeRootLogoImage className="brand-logo" />
        <span className="brand-name">{t('brand')}</span>
      </span>} actions={<div className="landing-auth home-navigation-actions">
        {isAdmin && <>
        <button type="button" className="landing-auth-icon landing-edit-cards"
          aria-label={canEditCards ? tr({ zh: '完成卡片编辑', en: 'Finish editing cards' }) : tr({ zh: '编辑首页卡片', en: 'Edit homepage cards' })}
          aria-busy={openingEditor} disabled={openingEditor}
          onPointerEnter={prepareCardEditor} onFocus={prepareCardEditor} onClick={toggleCardEditor}>
          <HomeToolbarIcon name={canEditCards ? 'check' : 'pencil'} />
        </button>
        <Link href={SHOP_ROOT} className="landing-auth-icon"
          aria-label={tr({ zh: '商店', en: 'Shop' })} prefetch={false}>
          <HomeToolbarIcon name="shopping-bag" />
        </Link>
        <Link href="/download" className="landing-auth-icon"
          aria-label={tr({ zh: '下载', en: 'Download' })} prefetch={false}>
          <HomeToolbarIcon name="download" />
        </Link>
        </>}

        <Link href="/membership" className="landing-auth-icon landing-membership-icon"
          prefetch={false}>
          Pro
        </Link>
        {renderCardGrid('calendar', SECTIONS.flatMap((section) => section.cards).filter((card) => card.id === 'calendar'), 'landing-calendar-link')}
        {!user ? (
          <Link href={`/account${nextQuery(pathname)}`} className="landing-auth-btn is-login" prefetch={false}
            data-mini-program-target="account"
            onClick={event => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); authActions.login(); } }}
            aria-label={tr({ zh: '登录', en: 'Sign in' })}>
            <HomeToolbarIcon name="user" />
            <span>{tr({ zh: '登录', en: 'Sign in' })}</span>
          </Link>
        ) : (
          <Link
            href="/account"
            data-mini-program-target="account"
            aria-label={tr({ zh: '个人页面', en: 'Account' })}
            className="landing-auth-btn is-avatar"
            prefetch={false}
          >
            {authInner}
          </Link>
        )}
      </div>} />
      {activeSection === 'home' && !communityDisabled && !douyin && <FilmPreview />}
      {activeSection === 'home' && <div className="landing-notice-row">
        <PageNoticeBar />
        <div className="landing-featured-notices">
        {featuredNotices === null && <SkeletonBlock className="landing-notice-skeleton" />}
        {featuredNotices?.map((featuredNotice) => {
          const { href } = featuredNotice;
          if (!href || dismissed.has(featuredNotice.id)) return null;
          const body = tr(homepageNoticeTitle(featuredNotice));
          if (featuredNotice === HISTORY_HOME_FEATURE) {
            return (
              <Link key={featuredNotice.id} href={href} className="landing-featured-news landing-history-feature" prefetch={false}>
                <img className="landing-history-preview" src="/assets/history-home-v1.webp" width={1080} height={293} alt="" decoding="async" />
                <span className="landing-featured-news-body">
                  <span className="landing-history-label">{tr({ zh: '新功能：交互历史画卷', en: 'New: an interactive history scroll' })}</span>
                  <span className="landing-history-title">{body}</span>
                  <span className="landing-history-invitation">{tr({ zh: '进入画卷，沿途看看 CubeRoot 的每一次更新。', en: 'Explore CubeRoot’s story, one day at a time.' })}</span>
                </span>
                <ArrowRight className="landing-featured-news-arrow" size={16} aria-hidden="true" />
              </Link>
            );
          }
          const FeaturedIcon = iconFor(featuredNotice);
          const inner = (
            <>
              <FeaturedIcon className="landing-featured-news-icon" size={15} aria-hidden="true" />
              <span className="landing-featured-news-body">{body}</span>
            </>
          );
          return (
            <div key={featuredNotice.id} className="landing-featured-news"
              style={{ '--home-news-color': colorFor(featuredNotice) } as CSSProperties}>
              {href.startsWith('/') && !href.startsWith('//')
                ? <Link href={href} className="landing-featured-news-target" prefetch={false}>{inner}</Link>
                : <a href={href} className="landing-featured-news-target" target="_blank" rel="noopener noreferrer">{inner}</a>}
              <div className="page-notice-actions">
                <ClearButton variant="standalone" className="page-notice-btn" onClick={() => dismiss(featuredNotice)}
                  ariaLabel={tr({ en: `Dismiss ${body}`, zh: `关闭${body}` })} />
              </div>
            </div>
          );
        })}
        </div>
      </div>}
      <LandingSearch cards={searchCards} lang={lang} workspaceEntry showChatLink />
      <div className="landing-home-content" hidden={activeSection !== 'home'}>
      <div className="landing-shortcuts-and-notices">
        <div className="scroll-panel-edges">
          <div className="landing-records-training-row">
            {records === null
              ? <SkeletonBlock className="landing-records-skeleton" />
              : <RecentWorldRecords records={recentRecords} isZh={lang === 'zh'} />}
            <div className="landing-training-links">
              <Link href="/news" className="landing-card af-glass-surface" prefetch={false}>
                <LandingCardContent label={tr({ zh: '魔方资讯', en: 'Cubing News' })} />
              </Link>
              <Link href="/alg/3x3/zbll/run" className="landing-card af-glass-surface" prefetch={false}>
                <LandingCardContent label={tr({ zh: 'ZBLL 训练', en: 'ZBLL Training' })} />
              </Link>
              <Link href="/timer?content=lsll&source=cases&view=select&train.resume=1" className="landing-card af-glass-surface" prefetch={false}>
                <LandingCardContent label={tr({ zh: 'LSLL 训练', en: 'LSLL Training' })} />
              </Link>
            </div>
          </div>
        </div>
        {user && compFollows.loaded && <div className="landing-personal-comps">
          <PersonUpcomingComps key={personalKey} wcaId={user.wcaId || undefined} isZh={lang === 'zh'}
            onReady={onPersonalReady}
            compactDetails
            hideHomeCountryFlag
            title={null}
            followedIds={compFollows.follows} />
        </div>}
      </div>

      {entryStatus}
      <div className="landing-home-hero">
        <TodayRecon lang={lang} pinnedRecons={pinnedRecons} isAdmin={isAdmin} canEditPins={canEditCards} savingPin={savingPin}
          pinError={pinError} onPin={onPin} emptyPin={<RecentScrambles lang={lang} />} />
        <div className="hero-grids" ref={shortcutGridRef} onPointerOver={turnShortcutLayers}
          onFocus={event => {
            // Firefox can treat a shortcut behind the fixed search bar as already in view.
            if (event.target.matches('.landing-card:focus-visible')) {
              event.target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
            }
          }}
          onPointerLeave={fadeShortcutLayers}>
          {renderCardGrid('main', PRIMARY_CARDS, 'primary-hero-grid')}
          {renderCardGrid('wca', WCA_CARDS, 'wca-hero-grid')}
        </div>
      </div>

      {isAdmin && <DailyCubeHomeCard lang={lang} />}

      {pinnedRecons === null && !pinError ? (
        <div className="landing-widget landing-widget--scrambles"><SkeletonBlock className="landing-widget-skeleton" /></div>
      ) : !!pinnedRecons?.length && (
        <LazyVisible className="landing-widget landing-widget--scrambles" minHeight={0} rootMargin="120px 0px" initiallyVisible={visibleWidgets.scrambles} onVisible={() => rememberWidget('scrambles')}>
          <RecentScrambles lang={lang} />
        </LazyVisible>
      )}

      <LazyVisible className="landing-widget landing-widget--comps" minHeight={0} rootMargin="120px 0px" initiallyVisible={visibleWidgets.comps} onVisible={() => rememberWidget('comps')}>
        <OngoingComps lang={lang} compFollows={compFollows} records={recentRecords} />
      </LazyVisible>

      </div>

      <div className="cards-sections" hidden={activeSection === 'home' || activeSection === 'admin'}>
        {activeSection !== 'home' && entryStatus}
        {SECTIONS.map((sec) => {
          const grid = renderCardGrid(sec.id, sec.cards.filter((card) => card.id !== 'calendar'), 'cards-container', false, {
            splitSecondary: true,
            secondaryLabel: sec.secondaryLabel,
            secondaryGroups: sec.secondaryGroups,
            leadingCards: sec.id === 'comp' ? visibleWcaCards : undefined,
            extraSecondaryCards: sec.id === 'comp' ? visibleCalcCards : undefined,
          });
          return (
            <section key={sec.id} id={`section-${sec.id}`} className="cards-section" aria-label={tr(sec.title)} hidden={activeSection !== sec.id}>
              {!communityDisabled && sec.id === 'other' && activeSection === 'other' && locksLoaded && !isCardLocked(sec.cards.find(card => card.id === 'forum')!) && (
                <LazyVisible className="landing-widget landing-widget--forum" minHeight={0} rootMargin="120px 0px"
                  initiallyVisible={visibleWidgets.forum} onVisible={() => rememberWidget('forum')}>
                  <ForumFeedPreview />
                </LazyVisible>
              )}
              {grid}
            </section>
          );
        })}
        <div className="landing-community-members" hidden={activeSection !== 'other'}>{renderMemberSections()}</div>
      </div>

      {isAdmin && (
        <section id="landing-admin-content" hidden={activeSection !== 'admin'} className="cards-sections" aria-label={tr({ zh: '管理', en: 'Admin' })}>
          <div className="cards-section">
            <div className="cards-container">
              {ADMIN_HUB_LINKS.map(item => (
                <div key={item.id} className="sortable-card">
                  <Link href={item.href} className="landing-card tier-medium af-glass-surface" prefetch={false}>
                    <LandingCardContent label={tr(item.label)} Icon={item.Icon} />
                  </Link>
                </div>
              ))}
            </div>
            {adminLockedCards.length > 0 && (
              <div className="cards-secondary-group">
                <h3 className="cards-secondary-label">{tr({ zh: '待开放功能', en: 'Unpublished' })}</h3>
                <div className={`cards-container cards-container--secondary${canEditCards ? ' is-editing' : ''}`}>
                  {renderCardGrid('main', PRIMARY_CARDS, 'landing-admin-card-group', true)}
                  {renderCardGrid('wca', WCA_CARDS, 'landing-admin-card-group', true)}
                  {SECTIONS.map((sec) => renderCardGrid(sec.id, sec.cards, 'landing-admin-card-group', true))}
                </div>
              </div>
            )}
          </div>
          {renderMemberSections(true)}
        </section>
      )}

      <footer className="landing-footer-layout">
      {activeSection === 'home' && <div className="landing-contact-details">
        <LazyVisible minHeight={180} rootMargin="300px 0px" unwrapWhenVisible>
          <ContactDetails />
        </LazyVisible>
      </div>}
      <div className="landing-footer-info">
      <div className="footer">
        {/* allow-nested-link: footer entries are sibling links with text-only contents. */}
        <Link href={ABOUT_FOOTER_ENTRY.href} className="footer-about" prefetch={false}>
          {t(ABOUT_FOOTER_ENTRY.nameKey)}
        </Link>
        <Link href={CONTACT_FOOTER_ENTRY.href} prefetch={false}>
          {t(CONTACT_FOOTER_ENTRY.nameKey)}
        </Link>
        <Link href="/careers" prefetch={false}>
          {tr({ zh: '加入我们', en: 'Careers' })}
        </Link>
        <Link href={CREDITS_FOOTER_ENTRY.href} prefetch={false}>
          {t(CREDITS_FOOTER_ENTRY.nameKey)}
        </Link>
        <Link href={SUPPORT_FOOTER_ENTRY.href} className="footer-credits" prefetch={false}>
          <Heart className="site-support-heart" size={12} aria-hidden="true" />
          <span>{t(SUPPORT_FOOTER_ENTRY.nameKey)}</span>
        </Link>
        <Link href="/membership" className="footer-membership" prefetch={false}>
          <Crown size={14} aria-hidden="true" />
          <span>Pro</span>
        </Link>
        <a
          href={GITHUB_FOOTER_ENTRY.href}
          target="_blank"
          rel="noopener noreferrer"
          className="footer-github"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
          </svg>
          <span>{t(GITHUB_FOOTER_ENTRY.nameKey)}</span>
        </a>
        <Link href="/terms" prefetch={false}>
          {tr({ zh: '用户协议', en: 'User agreement' })}
        </Link>
        <Link href="/privacy" prefetch={false}>
          {tr({ zh: '隐私政策', en: 'Privacy policy' })}
        </Link>
      </div>

      <div className="landing-footer-legal">
      <div className="beian company-contact">
        <span>{tr({ zh: '上海魔方根科技有限公司', en: 'Shanghai CubeRoot Technology Co., Ltd.' })}</span>
        <Tooltip openOnClick content={tr({
          zh: '上海市徐汇区龙耀路8号阿里巴巴徐汇滨江园区X区X5-406',
          en: 'X5-406, Zone X, Alibaba Xuhui Riverside Campus, 8 Longyao Road, Xuhui District, Shanghai',
        })}>
          {(tip) => <button {...tip} type="button" className="company-contact-address">{tr({ zh: '联系地址', en: 'Contact address' })}</button>}
        </Tooltip>
      </div>

      {showBeian && (
        <div className="beian">
          <IcpRegistration number="沪ICP备2025130431号" />
          {/* Loading the badge after hostname detection must not hide the page. */}
          <Suspense fallback={null}>
            <span className="beian-sep">|</span>
            <PublicSecurityRegistration
              number="沪公网安备31010902100930号"
              code="31010902100930"
              badgeSrc={typeof beianBadge === "string" ? beianBadge : beianBadge.src}
              className="beian-mps"
            />
          </Suspense>
        </div>
      )}
      </div>
      </div>
      </footer>
      <Suspense fallback={null}><LandingOnboarding mounted={mounted} personalLoading={personalLoading} isHome={activeSection === 'home'} selectHome={selectHome} /></Suspense>
    </div>
    </>
  );
}
