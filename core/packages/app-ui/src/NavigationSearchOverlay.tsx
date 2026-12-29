import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { AppearancePreferences } from '@cuberoot/shared/appearance';
import { decodeMobileEmbedExternal, decodeMobileEmbedNavigation, MOBILE_EMBED_APPLE_STORE_FRAME_NAMES, MOBILE_EMBED_FRAME_NAMES,
  MOBILE_EMBED_NO_GENERATIVE_AI_FRAME_NAMES, mobileEmbedInitMessage } from '@cuberoot/shared/mobile-embed';
import { startWebSurfaceHandshake } from './web-surface-handshake';

import { receiveEmbeddedExport } from './file-export';
import type { InstalledAppHost } from './platform';

interface Props {
  open?: boolean;
  retryInitialLoad?: boolean;
  onExportError?(): void;
  exportBlob?: InstalledAppHost['exportBlob'];
  url: string;
  restricted: boolean;
  communityRestricted?: boolean;
  appearance?: AppearancePreferences;
  label: string;
  loading: string;
  error: string;
  retry: string;
  findLabel: string;
  onFindOnPage?(query: string): Promise<void>;
  onFindError(): void;
  nativeQuery: string | null;
  clearance: number;
  keyboard: boolean;
  onDismiss(): void;
  onNavigate(href: string): void;
  onExternal(href: string): void;
}

// Keep the active tab mounted. Only a chosen result goes through normal App navigation.
export function NavigationSearchOverlay(props: Props) {
  const open = props.open !== false;
  const pageQuery = props.nativeQuery?.trim();
  const frame = useRef<HTMLIFrameElement>(null);
  const [hydrated, setHydrated] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const retried = useRef(false);
  const fail = () => {
    if (props.retryInitialLoad && open && !retried.current && !hydrated) {
      retried.current = true;
      setStatus('loading');
      setAttempt(n => n + 1);
    } else setStatus('error');
  };
  const needsResetRef = useRef(false);
  const latest = useRef(props);
  const origin = new URL(props.url).origin;
  const prevUrlRef = useRef(`${props.url}|${props.restricted}|${Boolean(props.communityRestricted)}`);
  useEffect(() => {
    const sig = `${props.url}|${props.restricted}|${Boolean(props.communityRestricted)}`;
    if (prevUrlRef.current === sig) return;
    retried.current = false;
    prevUrlRef.current = sig;
    setHydrated(false);
    setStatus('loading');
    setAttempt(n => n + 1);
  }, [props.url, props.restricted, props.communityRestricted]);
  const postInit = () => {
    const { appearance, keyboard } = latest.current;
    frame.current?.contentWindow?.postMessage(mobileEmbedInitMessage('tools', {
      appearance, chrome: { bottom: 0, toolsSearch: { expanded: latest.current.open !== false, keyboard: keyboard || undefined } },
    }), origin);
  };
  useLayoutEffect(() => { latest.current = props; });
  useEffect(() => {
    // A closed overlay must not spin the 12s handshake and reload loop.
    if (!open || status === 'error' || (status === 'ready' && hydrated)) return;
    return startWebSurfaceHandshake(postInit, 400, props.retryInitialLoad ? 75 : 30, fail);
  }, [attempt, origin, status, hydrated, open]);
  useEffect(() => {
    if (status === 'ready') postInit();
  }, [open, props.keyboard, props.appearance, status]);
  // The first paint can contain the server-rendered field. Activate the keyboard
  // after the site bridge has hydrated and the visible frame owns the real input.
  useEffect(() => {
    if (!open || status !== 'ready' || !hydrated) return;
    const message = props.nativeQuery === null ? { type: 'cuberoot:mobile:focus-navigation-search' }
      : { surface: 'tools', type: 'cuberoot:mobile:native-search-input', query: props.nativeQuery };
    frame.current?.contentWindow?.postMessage(message, origin);
  }, [open, status, hydrated, origin, props.nativeQuery]);
  useEffect(() => {
    if (open && needsResetRef.current) {
      needsResetRef.current = false;
      setHydrated(false);
      setStatus('loading');
      setAttempt(n => n + 1);
    }
  }, [open]);
  useEffect(() => {
    if (!open) retried.current = false;
    if (!open && status === 'error' && props.retryInitialLoad) {
      needsResetRef.current = true;
    } else if (!open && status === 'error') {
      setHydrated(false);
      setStatus('loading');
      setAttempt(n => n + 1);
    }
  }, [open, status, props.retryInitialLoad]);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (!frame.current || event.source !== frame.current.contentWindow || event.origin !== origin) return;
      if (latest.current.open !== false && receiveEmbeddedExport(event, latest.current.exportBlob, latest.current.onExportError)) return;
      const { onDismiss, onNavigate, onExternal } = latest.current;
      if (event.data?.type === 'cuberoot:mobile:search-overlay-ready') setStatus('ready');
      else if (event.data?.type === 'cuberoot:mobile:search-overlay-close') {
        if (latest.current.open !== false) onDismiss();
      }
      else {
        const external = decodeMobileEmbedExternal(event.data);
        if (external) { onDismiss(); onExternal(external.href); return; }
        const navigation = decodeMobileEmbedNavigation(event.data);
        if (!navigation) return;
        let target: URL;
        try { target = new URL(navigation.href); } catch { return; }
        if (target.origin !== origin) return;
        if (target.href === frame.current.src || (!navigation.depth && /^\/(?:en|zh)?\/?$/.test(target.pathname))) {
          setHydrated(true);
          return;
        }
        onDismiss();
        onNavigate(target.href);
        // Defer reloading the overlay until it is reopened so it never competes with the chosen page.
        needsResetRef.current = true;
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && latest.current.open !== false) latest.current.onDismiss();
    };
    window.addEventListener('message', receive);
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('message', receive);
      window.removeEventListener('keydown', escape);
    };
  }, [origin]);
  const src = new URL(props.url);
  src.searchParams.set('navigationSearch', '1');
  return <div className="navigation-search-overlay" data-no-timer hidden={!open} inert={!open} style={{ bottom: props.clearance }}
    onClick={event => { if (event.target === event.currentTarget) props.onDismiss(); }}>
    <div className="navigation-search-results" onClick={event => {
      if (event.target === event.currentTarget) props.onDismiss();
    }}>
      {open && status !== 'ready' && (props.nativeQuery === null || pageQuery) && <div className="navigation-search-status" role="status">
        {status === 'loading' ? props.loading : <>{props.error} <button type="button" onClick={() => {
          retried.current = false;
          setHydrated(false);
          setStatus('loading');
          setAttempt(n => n + 1);
        }}>{props.retry}</button></>}
      </div>}
      <iframe key={attempt} ref={frame} src={src.href} title={props.label}
        name={(props.restricted ? MOBILE_EMBED_NO_GENERATIVE_AI_FRAME_NAMES : props.communityRestricted ? MOBILE_EMBED_APPLE_STORE_FRAME_NAMES : MOBILE_EMBED_FRAME_NAMES).tools}
        allow="clipboard-write; microphone; focus-without-user-activation https://cuberoot.me"
        data-ready={open && status === 'ready' && (props.nativeQuery === null || Boolean(pageQuery) && hydrated) || undefined} onLoad={postInit}
        onError={fail} />
    </div>
    {open && pageQuery && props.onFindOnPage && <button type="button" className="navigation-page-find"
      onClick={() => { void props.onFindOnPage?.(pageQuery).catch(props.onFindError); }}>
      {props.findLabel}
    </button>}
  </div>;
}
