'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { Search, X } from '@app-foundation/icons/lucide';
import { isAdminWcaId } from '@cuberoot/shared/admin';
import { tr, useLang } from '@/i18n/tr';
import { useAuthUser } from '@/lib/auth-store';
import { SEARCH_CARDS, isLandingSearchCardVisible } from '@/lib/landing-sections';
import LandingSearch from './LandingSearch';

export default function MiniProgramSearch() {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const lang = useLang() === 'en' ? 'en' : 'zh';
  const user = useAuthUser();
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute('data-mini-search-toggle', true);
    return () => document.documentElement.removeAttribute('data-mini-search-toggle');
  }, []);
  useLayoutEffect(() => {
    if (!open) return;
    const field = container.current?.querySelector<HTMLInputElement>('.landing-search-field');
    field?.focus();
    // A result or the + menu can receive a tap while the field still owns the keyboard.
    let tappingControl = false;
    const down = (event: PointerEvent) => {
      tappingControl = event.target instanceof Element && Boolean(event.target.closest('button, a'));
    };
    const release = () => { tappingControl = false; };
    const done = (event: FocusEvent) => {
      if (!tappingControl && !(event.relatedTarget instanceof Node && container.current?.contains(event.relatedTarget))) setOpen(false);
    };
    field?.addEventListener('blur', done);
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('click', release);
    document.addEventListener('pointercancel', release);
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', outside);
    return () => {
      field?.removeEventListener('blur', done);
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('click', release);
      document.removeEventListener('pointercancel', release);
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', outside);
    };
  }, [open]);
  return <div className="miniprogram-search-host" data-no-timer ref={container}>
    {open && <LandingSearch cards={SEARCH_CARDS.filter(card => isLandingSearchCardVisible(card, isAdminWcaId(user?.wcaId)))}
      lang={lang} workspaceEntry showChatLink />}
    {/* allow-component-reimplementation: One persistent search toggle retains focus and aria-expanded as its icon changes. */}
    <button type="button" className="miniprogram-tab-search" data-site-surface="popover"
      aria-label={open ? tr({ zh: '收起搜索', en: 'Close search' }) : tr({ zh: '全站搜索', en: 'Site search' })} aria-expanded={open}
      onClick={() => setOpen(!open)}>
      {open ? <X size={21} aria-hidden="true" /> : <Search size={21} aria-hidden="true" />}
    </button>
  </div>;
}
