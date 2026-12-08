'use client';

import { Children, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { NavigationMenu } from '@app-foundation/navigation-ui';
import AppLink from '@/components/AppLink';
import { CubeRootLogoImage } from '@/components/CubeRootLogo';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import SettingsDialog from '@/components/SettingsDialog';
import { tr } from '@/i18n/tr';
import '@app-foundation/navigation-ui/navigation.css';
import '@/components/menu-toggle-icon.css';
import './home-navigation.css';

// Keep this complementary to the mobile breakpoint in home-navigation.css.
const DESKTOP_NAV_QUERY = '(width > 900px)';

type HoverPoint = { x: number; y: number };

function insideFlyoutTriangle(origin: HoverPoint, point: HoverPoint, panel: DOMRect) {
  if (point.y <= origin.y || point.y > panel.top) return false;
  const progress = (point.y - origin.y) / (panel.top - origin.y);
  const left = origin.x + (panel.left - origin.x) * progress;
  const right = origin.x + (panel.right - origin.x) * progress;
  return point.x >= left && point.x <= right;
}

export default function HomeNavigation({ selected, onSelect, isAdmin = false, sections, brand, actions, drawerActions = actions, flyouts, className, navigationLabel, navigationKey }: {
  selected: string | null;
  onSelect?: (section: string) => void;
  isAdmin?: boolean;
  sections: readonly { id: string; title: { zh: string; en: string }; href?: string }[];
  brand: ReactNode;
  actions: ReactNode;
  drawerActions?: ReactNode;
  flyouts?: Record<string, ReactNode>;
  className?: string;
  navigationLabel?: string;
  navigationKey?: string;
}) {
  const navId = useId();
  const flyoutId = `${navId}-flyout`;
  const hasFlyouts = Boolean(flyouts);
  const [open, setOpen] = useState(false);
  const [drawerClosing, setDrawerClosing] = useState(false);
  const [drawerSection, setDrawerSection] = useState<string | null>(null);
  const [drawerTop, setDrawerTop] = useState(0);
  const drawerContentRef = useRef<HTMLDivElement>(null);
  const drawerStart = useRef<{ row: HTMLElement; top: number; content: HTMLElement | null; clip?: string }[]>([]);
  const toggleDrawerSection = (section: string) => {
    const drawer = drawerContentRef.current;
    if (drawer && CSS.supports('clip-path', 'inset(0)') &&
        window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      // Read the currently visible frame so rapid taps can retarget a move in progress.
      const rows = drawer.querySelectorAll<HTMLElement>('.af-nav-row, .home-navigation-drawer-actions');
      drawerStart.current = Array.from(rows, row => {
        const content = row.querySelector<HTMLElement>('.more-toggle-panel-content');
        return { row, top: row.getBoundingClientRect().top, content, clip: content ? getComputedStyle(content).clipPath : undefined };
      });
    }
    setDrawerSection(current => current === section ? null : section);
  };
  useLayoutEffect(() => {
    // Read all destinations before starting animations. Each reveal and its following
    // rows share a timeline, including when a third section interrupts the first two.
    const changes = drawerStart.current.map(({ row, top, content, clip }) => ({
      row, distance: top - row.getBoundingClientRect().top, content, clip,
      endClip: content && getComputedStyle(content).clipPath,
    }));
    drawerStart.current = [];
    const animations: Animation[] = [];
    const timing = { duration: 220, easing: 'ease' };
    for (const { row, distance, content, clip, endClip } of changes) {
      if (distance) animations.push(row.animate(
        { transform: [`translateY(${distance}px)`, 'translateY(0)'] }, timing,
      ));
      if (content && clip && endClip && clip !== endClip) {
        // Keep the links at their natural height until the closing clip is finished.
        animations.push(content.animate({ clipPath: [clip, endClip], height: ['auto', 'auto'] }, timing));
      }
    }
    return () => { for (const animation of animations) animation.cancel(); };
  }, [drawerSection, open]);
  const drawerDialogRef = useRef<{ close: () => void }>(null);
  const drawerToggleRef = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    // The header is inert while the dialog owns focus.
    if (!open && drawerClosing && document.activeElement === document.body) {
      drawerToggleRef.current?.focus({ preventScroll: true });
    }
  }, [open, drawerClosing]);
  // Keep the last content mounted while the panel and curtain finish closing.
  const [flyout, setFlyout] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [floating, setFloating] = useState(false);
  const [geometry, setGeometry] = useState({ top: 0, height: 0 });
  const headerRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverOrigin = useRef<HoverPoint | null>(null);
  const focusFrame = useRef<number | null>(null);
  const cancelHoverTimer = useCallback(() => {
    if (hoverTimer.current !== null) clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  }, []);
  const closeFlyout = useCallback(() => { cancelHoverTimer(); hoverOrigin.current = null; setExpanded(false); }, [cancelHoverTimer]);
  const scheduleClose = () => {
    cancelHoverTimer();
    hoverTimer.current = setTimeout(closeFlyout, 120);
  };
  const allowedFlyout = flyout && (flyout !== 'admin' || isAdmin) && Children.count(flyouts?.[flyout]) > 0 ? flyout : null;
  const shown = expanded && !!allowedFlyout && !open;
  const showFlyout = (id: string) => {
    cancelHoverTimer();
    if (!window.matchMedia?.(DESKTOP_NAV_QUERY).matches || !Children.count(flyouts?.[id])) {
      closeFlyout();
      return;
    }
    setFlyout(id);
    setExpanded(true);
  };
  const previewSection = (id: string | null, event: PointerEvent<HTMLElement>, entering: boolean) => {
    if (event.pointerType !== 'mouse') return;
    const point = { x: event.clientX, y: event.clientY };
    if (!shown || id === allowedFlyout) {
      hoverOrigin.current = point;
      if (entering) {
        cancelHoverTimer();
        if (!shown && id) hoverTimer.current = setTimeout(() => showFlyout(id), 180);
      }
      return;
    }

    const activate = () => {
      hoverOrigin.current = point;
      if (id) showFlyout(id);
      else closeFlyout();
    };
    cancelHoverTimer();
    const panel = contentRef.current;
    if (panel && hoverOrigin.current && insideFlyoutTriangle(hoverOrigin.current, point, panel.getBoundingClientRect())) {
      // Keep the original apex while crossing other triggers. A pause selects the hovered one.
      hoverTimer.current = setTimeout(activate, 300);
    } else {
      activate();
    }
  };
  const selectOverview = (id: string) => {
    closeFlyout();
    // The overview has its own grid. Remove the preview in the same update.
    setFlyout(null);
    onSelect?.(id);
  };
  useEffect(() => {
    closeFlyout();
    drawerDialogRef.current?.close();
  }, [closeFlyout, navigationKey]);
  useEffect(() => {
    const desktop = window.matchMedia?.(DESKTOP_NAV_QUERY);
    const syncFloating = () => {
      const offset = window.scrollY;
      // Small reversals near the top should not toggle the glass repeatedly.
      setFloating(current => offset > (current ? 4 : 12));
    };
    const onDesktopChange = (event: MediaQueryListEvent) => {
      if (event.matches) drawerDialogRef.current?.close();
    };
    const onScroll = (event: Event) => {
      if (!(event.target instanceof Node) || !contentRef.current?.parentElement?.contains(event.target)) closeFlyout();
    };
    desktop?.addEventListener('change', onDesktopChange);
    if (hasFlyouts) {
      window.addEventListener('resize', closeFlyout);
      window.addEventListener('scroll', onScroll, true);
    }
    window.addEventListener('scroll', syncFloating, { passive: true });
    window.addEventListener('resize', syncFloating);
    syncFloating();
    return () => {
      cancelHoverTimer();
      if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current);
      desktop?.removeEventListener('change', onDesktopChange);
      if (hasFlyouts) {
        window.removeEventListener('resize', closeFlyout);
        window.removeEventListener('scroll', onScroll, true);
      }
      window.removeEventListener('scroll', syncFloating);
      window.removeEventListener('resize', syncFloating);
    };
  }, [cancelHoverTimer, closeFlyout, hasFlyouts]);
  useLayoutEffect(() => {
    if (!shown || !headerRef.current || !contentRef.current) return;
    const header = headerRef.current;
    const content = contentRef.current;
    if (content.parentElement) content.parentElement.scrollTop = 0;
    const measure = () => {
      const top = header.getBoundingClientRect().bottom;
      const height = content.scrollHeight;
      setGeometry(previous => previous.top === top && previous.height === height ? previous : { top, height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, [shown, allowedFlyout, floating]);
  const label = navigationLabel ?? tr({ zh: '网站导航', en: 'Site navigation' });
  const items = [
    ...sections.map(section => ({ id: section.id, label: tr(section.title) })),
    ...(isAdmin ? [{ id: 'admin', label: tr({ zh: '管理', en: 'Admin' }) }] : []),
  ].map(item => ({ ...item, href: item.id, active: selected === item.id, icon: null }));
  const menu = (close?: () => void) => <NavigationMenu items={items} collapsed={false} label={label}
    renderLink={({ href, className, children, 'aria-current': current, 'aria-label': itemLabel }) => {
      const destination = sections.find(section => section.id === href)?.href;
      const links = flyouts?.[href];
      if (destination && !Children.count(links)) {
        return <AppLink className={className} href={destination} aria-current={current} aria-label={itemLabel}
          onClick={close} prefetch={false}>{children}</AppLink>;
      }
      if (close) {
        const drawerExpanded = drawerSection === href;
        const triggerId = `${navId}-drawer-${href}`;
        const submenuId = `${navId}-submenu-${href}`;
        return <>
          <MoreToggle id={triggerId} className={`${className} home-navigation-submenu-toggle`}
            expanded={drawerExpanded} aria-current={current} aria-label={itemLabel} aria-controls={submenuId}
            data-home-section={href} onToggle={() => toggleDrawerSection(href)}>
            {children}
          </MoreToggle>
          <MoreTogglePanel expanded={drawerExpanded} id={submenuId}
            className="home-navigation-submenu" role="region" aria-labelledby={triggerId}>
            <div className="home-navigation-submenu-links" onClickCapture={event => {
              if ((event.target as Element).closest('a')) close();
            }}>
              {!destination && <button type="button" className="home-navigation-card" onClick={() => { onSelect?.(href); close(); }}>
                <span className="landing-card-name">{tr({ zh: '总览', en: 'Overview' })}</span>
              </button>}
              {links}
            </div>
          </MoreTogglePanel>
        </>;
      }
      const trigger = {
        className,
        id: `${navId}-section-${href}`,
        'aria-current': current,
        'aria-label': itemLabel,
        'aria-expanded': shown && allowedFlyout === href,
        'aria-controls': flyoutId,
        'data-home-section': href,
        onPointerEnter: (event: PointerEvent<HTMLElement>) => previewSection(href, event, true),
        onPointerMove: (event: PointerEvent<HTMLElement>) => previewSection(href, event, false),
        onPointerLeave: cancelHoverTimer,
        onPointerDown: cancelHoverTimer,
        onFocus: () => { if (shown) showFlyout(href); },
        onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
          if (event.key !== 'ArrowDown') return;
          event.preventDefault();
          showFlyout(href);
          if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current);
          focusFrame.current = requestAnimationFrame(() => contentRef.current?.querySelector<HTMLAnchorElement>('a')?.focus());
        },
        onClick: () => selectOverview(href),
      };
      return destination
        ? <AppLink {...trigger} href={destination} prefetch={false}>{children}</AppLink>
        : <button {...trigger} type="button">{children}</button>;
    }} />;

  const brandPreview = {
    className: 'home-navigation-brand',
    onPointerEnter: hasFlyouts ? (event: PointerEvent<HTMLElement>) => previewSection(null, event, true) : undefined,
    onPointerMove: hasFlyouts ? (event: PointerEvent<HTMLElement>) => previewSection(null, event, false) : undefined,
    onPointerLeave: hasFlyouts ? cancelHoverTimer : undefined,
  };
  return <header ref={headerRef} className={['home-navigation', className].filter(Boolean).join(' ')} data-admin={isAdmin || undefined}
    data-drawer-open={open || undefined} data-drawer-closing={open && drawerClosing || undefined} inert={open}
    data-flyout-section={allowedFlyout ?? undefined} data-flyout-open={shown || undefined} data-floating={floating || undefined}
    style={{ '--home-nav-bottom': `${geometry.top}px`, '--home-flyout-height': `${geometry.height}px` } as CSSProperties}
    onPointerEnter={hasFlyouts ? cancelHoverTimer : undefined} onPointerLeave={hasFlyouts ? scheduleClose : undefined}
    onClickCapture={event => { if ((event.target as Element).closest('.home-navigation-actions')) closeFlyout(); }}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) closeFlyout(); }}
    onKeyDown={event => {
      if (event.key !== 'Escape' || !shown) return;
      event.preventDefault();
      headerRef.current?.querySelector<HTMLElement>(`.home-navigation-desktop [data-home-section="${allowedFlyout}"]`)?.focus();
      closeFlyout();
    }}>
    <span className="home-navigation-surface af-glass-surface" data-af-glass-optics="lens" data-af-glass-role="popover" aria-hidden="true" />
    {onSelect ? <button {...brandPreview} type="button" aria-label={tr({ zh: '首页', en: 'Home' })}
      onClick={() => selectOverview('home')}>{brand}</button>
      : <div {...brandPreview} onClickCapture={closeFlyout}>{brand}</div>}
    <div className="home-navigation-desktop">{menu()}</div>
    {actions}
    <button ref={drawerToggleRef} type="button" className="home-navigation-toggle menu-toggle-icon" aria-label={label} aria-expanded={open}
      data-menu-closing={open && drawerClosing || undefined}
      aria-haspopup="dialog" onClick={() => {
        closeFlyout();
        setDrawerTop(headerRef.current?.getBoundingClientRect().top ?? 0);
        setDrawerSection(items.find(item => item.active)?.id ?? null);
        setDrawerClosing(false);
        setOpen(true);
      }} />
    {flyouts && <>
      <div className="home-navigation-curtain" aria-hidden="true" onPointerEnter={scheduleClose} onClick={closeFlyout} />
      <div id={flyoutId} className="home-navigation-flyout af-glass-surface" data-af-glass-theme="" data-af-glass-role="popover" role="region"
        aria-labelledby={allowedFlyout ? `${navId}-section-${allowedFlyout}` : undefined} aria-hidden={!shown} inert={!shown}
        onPointerEnter={() => { cancelHoverTimer(); hoverOrigin.current = null; }}>
        <div ref={contentRef} className="home-navigation-flyout-content">
          <div key={allowedFlyout} className="home-navigation-flyout-grid" onClickCapture={event => {
            if ((event.target as Element).closest('a')) closeFlyout();
          }}>{allowedFlyout ? flyouts[allowedFlyout] : null}</div>
        </div>
      </div>
    </>}
    {open && <SettingsDialog ref={drawerDialogRef} curtain motionDuration={650} portalContainer={headerRef.current?.parentElement}
      backdropStyle={{ '--home-drawer-top': `${drawerTop}px` } as CSSProperties}
      label={label} heading={<CubeRootLogoImage />}
      renderCloseButton={(close, closing) => <button type="button"
        className="home-navigation-toggle home-navigation-drawer-toggle menu-toggle-icon"
        aria-label={tr({ zh: '关闭', en: 'Close' })} aria-expanded={!closing}
        aria-disabled={closing || undefined} onClick={close} />}
      surface="solid" panelClassName="home-navigation-drawer" onCloseStart={() => setDrawerClosing(true)} onClose={() => setOpen(false)}>
      {close => <div ref={drawerContentRef} className="home-navigation-drawer-content">
        {menu(close)}
        {drawerActions && <div className="home-navigation-drawer-actions"
          onClickCapture={event => { if ((event.target as Element).closest('a, button')) close(); }}>
          {drawerActions}
        </div>}
      </div>}
    </SettingsDialog>}
  </header>;
}
