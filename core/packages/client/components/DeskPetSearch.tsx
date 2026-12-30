'use client';
import MoreToggle from '@/components/MoreToggle';
import { currentEntryHref } from '@/lib/entry-navigation';
import './settings-typography.css';
import { Spinner } from '@/components/Spinner/Spinner';

// Desk-pet workspace — single-layer conversation sidebar plus independent conversations.
// The existing LandingSearch assistant owns each request/composer; the workspace
// only coordinates selection and page-session snapshots. Lazy-loaded by DeskPet.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useCallback, useSyncExternalStore } from 'react';
import { useHorizontalSwipe } from '@cuberoot/timer-ui/horizontal-swipe';
import { SidebarToggle } from '@app-foundation/navigation-ui';
import '@app-foundation/navigation-ui/navigation.css';
import { Check, Lock, LockOpen, ArrowLeft, ArrowRight, Pencil, Trash2, RotateCcw, Maximize2, Coffee, Sun, Home, Sparkles, Shuffle, Trophy, ChartLine, History, GitBranch, MessageSquare, SquarePen, Pin, Search, AudioLines, Settings, PawPrint, Bell, Ellipsis, X } from '@app-foundation/icons/lucide';
import type { DeskPetEntry } from '@cuberoot/shared/deskpet';
import { CompactSelect } from '@/components/CompactSelect';
import { SearchInput } from '@/components/SearchInput';
import BoolToggle from '@/components/BoolToggle';
import { useDeskPetVisible } from '@/hooks/useDeskPetVisible';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useDialogMotion, useModalDismiss } from '@/hooks/useModalDismiss';
import CubeRootLogo from '@/components/CubeRootLogo';
import AssistantConversationView from '@/components/AssistantConversationView';
import { chatReturnPoint, clearChatReturn } from '@/lib/assistant-entry';
import { conversationGroup, assistantConversations, assistantOwner, type AssistantConversation } from '@/lib/assistant-conversations';
import { turnSearchKey, type AssistantSearchScope, findAssistantMessages, type AssistantMessageLocation, type AssistantMessageHit } from '@/lib/assistant-message-search';
import ChatAccountMenu from '@/components/ChatAccountMenu';
import DonateModal from '@/components/DonateModal';
import FeedbackModal from '@/components/FeedbackModal';
import { isInstalledWebsiteSurface, useInstalledCommunityDisabled } from '@/lib/installed-content';
import { SEARCH_CARDS, isLandingSearchCardVisible } from '@/lib/landing-sections';
import { hasAdminAccess, useAuthUser } from '@/lib/auth-store';
import { useFeedbackUnread, refreshFeedbackUnread } from '@/lib/feedback-unread';
import { tr } from '@/i18n/tr';
import { ClearButton } from '@/components/ClearButton';
import { Tooltip } from '@/components/Tooltip';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';

const CSS = `
.deskpet-search-workspace{position:fixed;left:0;right:0;top:0;height:100dvh;z-index:100010;overflow:hidden;
  background:var(--background);}
.deskpet-mobile-control{display:none;}
:root[data-miniprogram-tab="chat"] .deskpet-search-workspace:not([role="dialog"]) :is(.deskpet-mobile-control--back,.deskpet-workspace-close,.deskpet-home-logo){display:none;}
.deskpet-search-workspace:has(.landing-search-panel,.appearance-menu,.deskpet-detail-column,.site-assistant-embedded){z-index:100025;}
.deskpet-search-workspace .donate-overlay{z-index:100035;}
/* Accent options are portaled to body, outside the sidebar's stacking context. */
body:has(.deskpet-navigation .appearance-menu) .accent-color-menu{z-index:100030;}
.deskpet-navigation.af-navigation{--af-nav-header-height:48px;--deskpet-divider-size:0.5px;--deskpet-control-icon-size:18px;
  --af-nav-panel-width:clamp(240px,var(--deskpet-panel-width,280px),calc(100vw - 320px));
  --af-nav-sidebar-bg:var(--background);--af-nav-content-bg:transparent;--af-nav-text:var(--muted-foreground);
  --af-nav-font-size:0.875rem;--af-nav-active:var(--accent);--af-nav-hover:var(--muted);
  --af-nav-selected:var(--accent-soft);display:flex;flex-direction:column;height:100%;min-height:0;}
.deskpet-navigation-header{display:flex;align-items:center;flex:none;height:var(--af-nav-header-height);
  box-sizing:border-box;padding:0 10px;position:relative;z-index:2;background:var(--background);}
.deskpet-navigation-header::after{content:'';position:absolute;bottom:0;left:0;right:0;
  height:var(--deskpet-divider-size);background:var(--border-default);pointer-events:none;transition:left 240ms ease;}
.deskpet-navigation-header .af-nav-toggle{margin:0;}
.deskpet-sidebar-toggle-wrap{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;}
.deskpet-sidebar-toggle-wrap .deskpet-chat-unread{top:5px;right:5px;}
.deskpet-home-logo{display:flex;align-items:center;justify-content:center;flex:none;width:44px;height:44px;margin-left:auto;}
.deskpet-home-logo img{display:block;height:24px;width:auto;}

/* Native-window control colors sampled from the supplied macOS reference;
   this control keeps its red appearance independently of the site palette. */
.deskpet-navigation-header .deskpet-workspace-close{
  --window-close-top:#f8675b;--window-close-middle:#f34f46;--window-close-bottom:#ee695f;
  --window-close-rim:#ffb0a6;--window-close-glyph:#8c0000;
  position:relative;inset:auto;width:14px;height:14px;margin-inline:12px 15px;border-radius:50%;cursor:default;
  background:linear-gradient(var(--window-close-top),var(--window-close-middle) 52%,var(--window-close-bottom));
  box-shadow:inset 0 0 0 .5px var(--window-close-rim),inset 0 .5px .5px color-mix(in srgb,var(--window-close-rim) 70%,transparent);
  color:var(--window-close-glyph);transition:none;}
.deskpet-workspace-close .clear-btn-icon{width:12px;height:12px;opacity:0;}
.deskpet-workspace-close .clear-btn-icon path{stroke-width:1.4;}
.deskpet-workspace-close:is(:hover,:focus-visible) .clear-btn-icon{opacity:1;}
.deskpet-navigation-header .deskpet-workspace-close:active{
  background:linear-gradient(color-mix(in srgb,var(--window-close-top) 85%,black),
    color-mix(in srgb,var(--window-close-middle) 85%,black) 52%,color-mix(in srgb,var(--window-close-bottom) 85%,black));}
@media (hover:none){.deskpet-workspace-close .clear-btn-icon{opacity:1;}}

.deskpet-workspace-body{position:relative;flex:1;min-height:0;display:flex;align-items:stretch;overflow:hidden;}
.deskpet-detail-column{position:fixed;top:var(--af-nav-header-height);bottom:0;left:0;width:var(--af-nav-panel-width);z-index:1;
  display:flex;flex-direction:column;box-sizing:border-box;padding:16px 12px 10px;background:var(--background);
  box-shadow:inset calc(-1 * var(--deskpet-divider-size)) 0 0 var(--border-default);
  transform:translateX(0);opacity:1;visibility:visible;
  transition:transform 240ms ease,opacity 180ms ease,visibility 0s;}
.deskpet-navigation[data-sidebar-open='false'] .deskpet-detail-column{
  transform:translateX(-100%);opacity:0;visibility:hidden;pointer-events:none;
  transition:transform 240ms ease,opacity 180ms ease,visibility 0s 240ms;}
.deskpet-chat-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;}
.deskpet-sidebar-footer{flex:none;margin-top:8px;padding-top:8px;}
.deskpet-sidebar-backdrop{display:none;}

.deskpet-search-main{flex:1;min-width:0;height:100%;display:flex;align-items:stretch;
  margin-left:var(--af-nav-panel-width);transition:margin-left 240ms ease;}
.deskpet-navigation[data-sidebar-open='false'] .deskpet-search-main{margin-left:0;}
.deskpet-search-box{min-width:0;width:100%;height:100%;}
.deskpet-conversation{height:100%;min-width:0;}
.deskpet-conversation[hidden]{display:none;}
.deskpet-conversation-title{display:flex;align-items:center;gap:10px;min-width:0;position:absolute;left:104px;right:64px;margin:0;padding:0 12px;border:0;background:transparent;color:var(--foreground);font:400 .875rem/1.5 var(--font-sans);text-align:left;cursor:pointer;transition:left 240ms ease;}
.deskpet-conversation-title::before{content:'';position:absolute;top:0;bottom:0;left:calc(-1 * var(--deskpet-divider-size));
  width:var(--deskpet-divider-size);background:var(--border-default);pointer-events:none;}
.deskpet-conversation-title svg{flex:none;}
.deskpet-conversation-title span,.deskpet-chat-list .af-nav-link span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.deskpet-navigation .deskpet-chat-list .af-nav-link{font-weight:400;gap:8px;}
.deskpet-chat-list .af-nav-link[aria-current='page']{font-weight:500;color:var(--foreground);background:var(--muted);}
.deskpet-chat-heading{display:flex;align-items:center;gap:8px;margin:0 4px 4px;font-size:1.05rem;font-weight:600;color:var(--foreground);}
.deskpet-chat-heading strong{flex:1;}
.deskpet-chat-action{display:inline-flex;align-items:center;justify-content:center;flex:none;width:36px;height:36px;border:0;border-radius:8px;background:transparent;color:var(--muted-foreground);cursor:pointer;}
.deskpet-chat-action:hover,.deskpet-chat-action:focus-visible{background:var(--accent-soft);color:var(--foreground);}
/* One visual weight for workspace controls; hit targets retain their own sizes. */
.deskpet-navigation :is(.deskpet-chat-action,.deskpet-mobile-control,.deskpet-conversation-title,.af-nav-toggle) svg,
.deskpet-navigation .af-nav-icon svg{
  width:var(--deskpet-control-icon-size);height:var(--deskpet-control-icon-size);flex-shrink:0;opacity:1;}
.deskpet-navigation :is(.deskpet-chat-action,.deskpet-mobile-control,.deskpet-conversation-title,.af-nav-toggle) svg{
  color:var(--muted-foreground);}
.deskpet-navigation :is(.deskpet-chat-action,.deskpet-mobile-control,.deskpet-conversation-title,.af-nav-toggle):is(:hover,:focus-visible) svg{
  color:var(--foreground);}
.deskpet-chat-bell{position:relative;}
.deskpet-chat-unread{position:absolute;top:5px;right:5px;width:7px;height:7px;border-radius:50%;background:var(--accent);pointer-events:none;}
.deskpet-reply-menu{z-index:100030;width:min(300px,calc(100vw - 24px));}
.deskpet-chat-menu{z-index:100030;}
.deskpet-chat-menu .compact-select-option{display:flex;align-items:center;gap:8px;}
.deskpet-reply-menu .compact-select-option{white-space:normal;text-align:left;}
.deskpet-reply-item{display:flex;flex-direction:column;gap:4px;min-width:0;overflow-wrap:anywhere;}
.deskpet-reply-item small,.deskpet-reply-empty{font-size:12px;color:var(--muted-foreground);}
.deskpet-reply-empty{margin:0;padding:12px;}
.deskpet-chat-section{margin:16px 10px 6px;font-size:.8rem;color:var(--muted-foreground);}
.deskpet-chat-complete{display:block;width:8px;height:8px;border-radius:50%;background:var(--accent);}
.deskpet-chat-status{display:flex;align-items:center;justify-content:center;flex:0 0 18px;margin-left:auto;}
.deskpet-outline summary{padding:8px 14px;cursor:pointer;color:var(--muted-foreground);font-size:.875rem;}
@media(prefers-reduced-motion:no-preference){
  .deskpet-chat-row .af-nav-link{transition:background-color 160ms ease-out,color 160ms ease-out;}
  .deskpet-message-hit{animation:deskpet-hit-appear 160ms ease-out;}
  @keyframes deskpet-hit-appear{from{opacity:.3;transform:translateY(2px)}}
}
.deskpet-chat-row{display:flex;align-items:center;min-width:0;}
.deskpet-chat-row-actions{display:flex;align-items:center;flex:none;}
.deskpet-chat-row .af-nav-link{flex:1;min-width:0;}
.deskpet-chat-row .af-nav-link>.deskpet-chat-title{flex:1;text-align:start;line-height:1.5;min-width:0;overflow:hidden;text-overflow:ellipsis;}
@media (hover:hover) and (pointer:fine){
  .deskpet-chat-row-actions{width:0;overflow:hidden;opacity:0;pointer-events:none;}
  .deskpet-chat-row:is(:hover,:focus-within,:has([aria-expanded="true"])) .deskpet-chat-row-actions{width:auto;overflow:visible;opacity:1;pointer-events:auto;}
  .deskpet-chat-row:is(:hover,:focus-within,:has([aria-expanded="true"])) .deskpet-chat-title{text-overflow:clip;
    -webkit-mask-image:linear-gradient(to right,black calc(100% - 24px),transparent);
    mask-image:linear-gradient(to right,black calc(100% - 24px),transparent);}
}
.deskpet-chat-rename{display:flex;align-items:center;width:100%;min-width:0;}
.deskpet-chat-name-field{display:flex;align-items:center;flex:1;min-width:0;border:1px solid var(--input);border-radius:8px;background:var(--background);}
.deskpet-chat-name-field input{width:100%;min-width:0;padding:8px;border:0;outline:0;background:transparent;color:var(--foreground);font:inherit;}
.deskpet-chat-name-field .clear-btn{flex:none;}
.deskpet-chat-rename button:disabled{opacity:.4;cursor:default;}
.deskpet-chat-search{width:100%;margin-bottom:8px;}
.deskpet-search-scope{margin:2px 8px 8px;font-size:.8rem;color:var(--muted-foreground);}
.deskpet-message-hit{display:flex;gap:6px;align-items:baseline;width:100%;min-height:36px;padding:6px 10px;text-align:start;font:inherit;color:var(--foreground);border:0;border-radius:8px;background:transparent;cursor:pointer;}
.deskpet-message-hit:is(:hover,:focus-visible){background:var(--muted);}
.deskpet-hit-role{flex:none;color:var(--muted-foreground);font-size:.78rem;}
.deskpet-hit-snippet{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;font-size:.85rem;line-height:1.5;}
.deskpet-hit-snippet mark{background:var(--accent-soft);color:var(--accent);font-weight:600;}
.deskpet-conversation [data-search-highlight]{outline:2px solid var(--accent);outline-offset:2px;border-radius:6px;}
@media(max-width:767px){.deskpet-message-hit{min-height:44px;}}
.deskpet-search-box:has(.landing-search-plus-menu){z-index:1;}
.deskpet-search-box .landing-search{margin:0;}
/* Results open above the bottom-anchored search. */
.deskpet-search-box .landing-search-panel{top:auto;bottom:calc(100% + 0.5rem);}

.deskpet-navigation .deskpet-divider{position:fixed;top:var(--af-nav-header-height);z-index:2;pointer-events:auto;}
.deskpet-divider--panel{left:calc(var(--af-nav-panel-width) - 12px);}
.deskpet-navigation:has(.resize-divider.is-dragging) :is(.deskpet-detail-column,.deskpet-search-main,.deskpet-conversation-title,.deskpet-navigation-header::after){transition:none;}
@media (min-width:768px){
  .deskpet-navigation[data-sidebar-open='true'] .deskpet-conversation-title{
    left:var(--af-nav-panel-width);
  }
  .deskpet-navigation[data-sidebar-open='true'] .deskpet-navigation-header::after{
    left:var(--af-nav-panel-width);
  }
}
@media (max-width:767px){
  .deskpet-search-workspace{contain:layout;}
  .deskpet-navigation.af-navigation{--af-nav-header-height:calc(56px + var(--sat));--af-nav-panel-width:min(288px,76vw);}
  .deskpet-navigation .deskpet-divider,
  .deskpet-navigation-header .deskpet-workspace-close{display:none;}
  .deskpet-navigation-header{padding:var(--sat) max(8px,env(safe-area-inset-right,0px)) 0 calc(7px + env(safe-area-inset-left,0px));gap:2px;}
  .deskpet-navigation-header::after,.deskpet-conversation-title::before{display:none;}
  .deskpet-mobile-control{display:inline-flex;align-items:center;justify-content:center;flex:none;width:44px;height:44px;border:0;border-radius:10px;background:transparent;color:var(--foreground);cursor:pointer;}
  .deskpet-sidebar-toggle-wrap{width:44px;height:44px;}
  .deskpet-sidebar-toggle-wrap .af-nav-toggle{display:grid;width:44px;height:44px;margin:0;}
  .deskpet-conversation-title{position:static;flex:1;right:auto;left:auto;padding:0 6px;height:44px;}
  .deskpet-conversation-title>svg{display:none;}
  .deskpet-navigation .af-nav-link{min-height:44px;height:auto;margin-block:2px;padding-block:8px;}
  .deskpet-detail-column{z-index:3;padding:16px 12px max(12px,var(--sab,0px)) calc(12px + env(safe-area-inset-left,0px));
    box-shadow:0 12px 36px color-mix(in srgb,var(--classic-dark-background) 18%,transparent);}
  .deskpet-sidebar-backdrop{display:block;position:fixed;inset:var(--af-nav-header-height) 0 0;z-index:2;border:0;padding:0;
    background:color-mix(in srgb,var(--classic-dark-background) 32%,transparent);cursor:default;}
  .deskpet-search-main{margin-left:0;isolation:isolate;}
  .deskpet-search-workspace[data-mobile-panel='true'] .deskpet-search-box{pointer-events:none;}
}
@media (pointer:coarse){
  .deskpet-workspace-close::after{content:'';position:absolute;inset:-15px;}
}
@media (prefers-reduced-motion:reduce){
  .deskpet-detail-column,.deskpet-search-main,.deskpet-conversation-title,.deskpet-navigation-header::after{transition:none;}
}

/* Desk pet settings modal (opened from the bottom menu) */
.deskpet-pet-overlay{position:fixed;inset:0;z-index:100035;display:flex;align-items:center;justify-content:center;padding:16px;
  background:color-mix(in srgb,var(--foreground) 38%,transparent);
  -webkit-backdrop-filter:var(--glass-filter);backdrop-filter:var(--glass-filter);}
.deskpet-pet-modal{position:relative;width:min(420px,94vw);max-height:85dvh;display:flex;flex-direction:column;
  background:var(--popover);border:1px solid var(--border-default);border-radius:16px;overflow:hidden;
  box-shadow:0 24px 60px color-mix(in srgb,var(--foreground) 22%,transparent);}
.deskpet-pet-modal-head{display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding:14px 14px 10px 18px;border-bottom:var(--deskpet-divider-size) solid var(--border-default);}
.deskpet-pet-modal-head h2{margin:0;font-size:1rem;font-weight:600;color:var(--foreground);}
.deskpet-pet-modal-close{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border:0;border-radius:8px;
  background:transparent;color:var(--muted-foreground);cursor:pointer;}
.deskpet-pet-modal-close:is(:hover,:focus-visible){background:var(--muted);color:var(--foreground);}
.deskpet-pet-modal-body{padding:12px 14px 14px;overflow-y:auto;overscroll-behavior:contain;}
.deskpet-character-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;}
.deskpet-character-action{display:flex;align-items:center;gap:10px;width:100%;min-height:40px;padding:6px 10px;border:0;border-radius:8px;
  background:transparent;color:var(--foreground);font:inherit;text-align:left;cursor:pointer;}
.deskpet-character-action:is(:hover,:focus-visible){background:var(--muted);}
.deskpet-character-action.active{background:var(--muted);font-weight:500;}
.deskpet-character-grid .deskpet-character-action{position:relative;justify-content:center;padding:10px 4px;min-width:0;}
.deskpet-character-grid .deskpet-character-option{flex-direction:column;gap:4px;white-space:normal;text-align:center;overflow-wrap:anywhere;}
.deskpet-character-admin{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid var(--border-default);}
.deskpet-character-admin button{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:32px;padding:6px 8px;border:0;border-radius:6px;background:var(--muted);color:var(--foreground);font:inherit;cursor:pointer;}
.deskpet-character-admin button:disabled{opacity:.45;cursor:default;}
.deskpet-character-admin form{display:flex;flex-wrap:wrap;gap:6px;width:100%;}
.deskpet-character-admin label{display:flex;flex-direction:column;gap:4px;width:100%;}
.deskpet-character-admin input{min-width:0;width:100%;padding:6px;background:var(--background);color:var(--foreground);border:1px solid var(--border-default);border-radius:4px;}
.deskpet-character-lock{position:absolute;top:6px;right:6px;display:flex;color:var(--muted-foreground);}
.deskpet-character-status{display:flex;align-items:center;gap:4px;min-height:14px;color:var(--muted-foreground);}
.deskpet-character-error{color:var(--destructive);font-size:12px;}
.deskpet-character-option{display:flex;align-items:center;gap:10px;white-space:nowrap;min-height:32px;}
.deskpet-character-thumb{display:flex;align-items:center;justify-content:center;width:32px;height:32px;overflow:hidden;flex:none;}
.deskpet-character-thumb img{width:32px;height:32px;object-fit:contain;}
.deskpet-character-compact{display:flex;align-items:center;justify-content:center;gap:5px;height:32px;padding:0 8px;border:1px solid var(--border-strong);border-radius:999px;background:var(--muted);}
.deskpet-character-check{flex:none;margin-left:2px;}
.deskpet-character-settings,.deskpet-character-gallery{margin-top:8px;padding-top:8px;border-top:1px solid var(--border-default);}
.deskpet-character-settings{display:flex;flex-direction:column;gap:2px;}
.deskpet-character-setting{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;padding:6px 10px;font-size:13px;}
.deskpet-character-settings .bool-toggle{width:100%;justify-content:space-between;}
.deskpet-character-sizes{display:flex;gap:4px;}
.deskpet-character-size{width:auto;min-height:34px;padding:6px 10px;white-space:nowrap;justify-content:center;}
.deskpet-character-random .pill-toggle{flex:none;}
`;

type CharacterOption = DeskPetEntry & { label: { zh: string; en: string }; thumb: string; thumbScale?: number };

function DeskPetSettingsModal({
  lang,
  character,
  characters,
  catalogAdmin,
  catalogDisabled,
  catalogError,
  onUpdateCatalog,
  size,
  resting,
  petVisible,
  setPetVisible,
  onSelectChar,
  onSelectSize,
  onToggleRest,
  onNaturalSleep,
  randomMode,
  onToggleRandom,
  onOpenPetHome,
  onClose: onClosed,
}: {
  lang: 'zh' | 'en';
  character: string;
  characters: CharacterOption[];
  catalogAdmin: boolean;
  catalogDisabled: boolean;
  catalogError: boolean;
  onUpdateCatalog: (entries: DeskPetEntry[]) => Promise<boolean>;
  size: 's' | 'm' | 'l';
  resting: boolean;
  petVisible: boolean;
  setPetVisible: (visible: boolean) => void;
  onSelectChar: (character: string) => void;
  onSelectSize: (size: 's' | 'm' | 'l') => void;
  onToggleRest: () => void;
  onNaturalSleep?: (mode: 'drowsy' | 'sleep') => void;
  randomMode: boolean;
  onToggleRandom: () => void;
  onOpenPetHome: () => void;
  onClose: () => void;
}) {
  const { motionRef, close } = useDialogMotion(onClosed);
  const backdropProps = useModalDismiss(close);
  const currentCharacter = characters.find(item => item.id === character);
  const [editingName, setEditingName] = useState(false);
  const [nameZh, setNameZh] = useState('');
  const [nameEn, setNameEn] = useState('');
  useEffect(() => { setEditingName(false); }, [character]);

  const catalogEntries = () => characters.map(({ id, locked, removed, label }) => ({ id, locked, removed, label }));
  const patchCharacter = (patch: Partial<DeskPetEntry>) =>
    onUpdateCatalog(catalogEntries().map(entry => entry.id === character ? { ...entry, ...patch } : entry));
  const moveCharacter = (delta: number) => {
    const entries = catalogEntries();
    const index = entries.findIndex(entry => entry.id === character);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= entries.length) return;
    [entries[index], entries[target]] = [entries[target], entries[index]];
    void onUpdateCatalog(entries);
  };

  return (
    <div ref={motionRef} className="deskpet-pet-overlay" {...backdropProps} role="dialog" aria-modal="true"
      aria-label={tr({ zh: '桌宠设置', en: 'Desk pet settings' })}>
      <div className="deskpet-pet-modal settings-typography" data-site-surface="popover">
        <div className="deskpet-pet-modal-head">
          <h2>{tr({ zh: '桌宠', en: 'Desk pet' })}</h2>
          <ClearButton variant="standalone" className="deskpet-pet-modal-close"
            ariaLabel={tr({ zh: '关闭', en: 'Close' })} onClick={close} />
        </div>
        <div className="deskpet-pet-modal-body">
          <div className="deskpet-character-grid" role="radiogroup" aria-label={tr({ zh: '选择桌宠形象', en: 'Choose pet character' })}>
            <button type="button" role="radio" aria-checked={character === 'none'}
              className={`deskpet-character-action${character === 'none' ? ' active' : ''}`}
              onClick={() => onSelectChar('none')}>
              <span className="deskpet-character-option">
                <span className="deskpet-character-compact" aria-hidden><SquarePen size={13} /><AudioLines size={13} /><Settings size={13} /></span>
                <span>{tr({ zh: '无', en: 'None' })}</span>
                <span className="deskpet-character-status"><Check size={14} aria-hidden style={{ visibility: character === 'none' ? 'visible' : 'hidden' }} /></span>
              </span>
            </button>
            {characters.map(item => (
              <button key={item.id} type="button" role="radio" aria-checked={item.id === character}
                className={`deskpet-character-action${item.id === character ? ' active' : ''}`}
                onClick={() => onSelectChar(item.id)}>
                <span className="deskpet-character-option">
                  <span className="deskpet-character-thumb" aria-hidden>
                    <img src={item.thumb} alt="" style={{ transform: `scale(${item.thumbScale ?? 1})` }} />
                  </span>
                  <span>{tr(item.label)}</span>
                  <span className="deskpet-character-status">
                    <Check size={14} className="deskpet-character-check" aria-hidden
                      style={{ visibility: item.id === character ? 'visible' : 'hidden' }} />
                    {catalogAdmin && <span className="deskpet-character-lock">
                      {item.removed ? <Trash2 size={14} aria-label={tr({ zh: '已移除', en: 'Removed' })} />
                        : item.locked ? <Lock size={14} aria-label={tr({ zh: '仅管理员可见', en: 'Admin only' })} />
                          : <LockOpen size={14} aria-label={tr({ zh: '已开放', en: 'Public' })} />}
                    </span>}
                  </span>
                </span>
              </button>
            ))}
          </div>

          {catalogAdmin && currentCharacter && <div className="deskpet-character-admin">
            <button type="button" disabled={catalogDisabled || currentCharacter.removed} onClick={() => { void patchCharacter({ locked: !currentCharacter.locked }); }}>
              {currentCharacter.locked ? <Lock size={14} /> : <LockOpen size={14} />}
              {currentCharacter.locked ? tr({ zh: '开放', en: 'Make public' }) : tr({ zh: '锁定', en: 'Lock' })}
            </button>
            <button type="button" disabled={catalogDisabled || characters[0]?.id === character} onClick={() => moveCharacter(-1)} aria-label={tr({ zh: '向前移动', en: 'Move earlier' })}><ArrowLeft size={14} /></button>
            <button type="button" disabled={catalogDisabled || characters.at(-1)?.id === character} onClick={() => moveCharacter(1)} aria-label={tr({ zh: '向后移动', en: 'Move later' })}><ArrowRight size={14} /></button>
            <button type="button" disabled={catalogDisabled} onClick={() => { setNameZh(currentCharacter.label.zh); setNameEn(currentCharacter.label.en); setEditingName(true); }}><Pencil size={14} />{tr({ zh: '名称', en: 'Name' })}</button>
            <button type="button" disabled={catalogDisabled} onClick={() => { void patchCharacter({ removed: !currentCharacter.removed, locked: true }); }}>
              {currentCharacter.removed ? <RotateCcw size={14} /> : <Trash2 size={14} />}
              {currentCharacter.removed ? tr({ zh: '恢复', en: 'Restore' }) : tr({ zh: '移除', en: 'Remove' })}
            </button>
            {editingName && <form onSubmit={event => { event.preventDefault(); void patchCharacter({ label: { zh: nameZh.trim(), en: nameEn.trim() } }).then(saved => { if (saved) setEditingName(false); }); }}>
              <label>{tr({ zh: '中文名称', en: 'Chinese name' })}<input autoComplete="off" value={nameZh} maxLength={80} onChange={event => setNameZh(event.target.value)} /></label>
              <label>{tr({ zh: '英文名称', en: 'English name' })}<input autoComplete="off" value={nameEn} maxLength={80} onChange={event => setNameEn(event.target.value)} /></label>
              <button type="submit" disabled={catalogDisabled || !nameZh.trim() || !nameEn.trim()}>{tr({ zh: '保存', en: 'Save' })}</button>
              <button type="button" onClick={() => setEditingName(false)}>{tr({ zh: '取消', en: 'Cancel' })}</button>
            </form>}
            {catalogError && <span className="deskpet-character-error" role="alert">{tr({ zh: '配置加载或保存失败，请重新打开后重试。', en: 'Could not load or save settings. Reopen and retry.' })}</span>}
          </div>}

          <div className="deskpet-character-gallery">
            <button type="button" className="deskpet-character-action" onClick={() => { close(); onOpenPetHome(); }}>
              <span className="deskpet-character-option"><span className="deskpet-character-thumb" aria-hidden><Home size={18} /></span>
                {tr({ zh: '领养 / 小窝', en: 'Adopt / My pet' })}</span>
            </button>
            {onNaturalSleep && <>
              <button type="button" className="deskpet-character-action" onClick={() => onNaturalSleep('drowsy')}>
                {tr({ zh: '渐进困倦（体验）', en: 'Try gradual drowsiness' })}
              </button>
              <button type="button" className="deskpet-character-action" onClick={() => onNaturalSleep('sleep')}>
                {tr({ zh: '原地睡着', en: 'Sleep in place' })}
              </button>
            </>}
          </div>

          <div className="deskpet-character-settings">
            <BoolToggle className="deskpet-character-setting"
              value={petVisible} onChange={setPetVisible}
              label={tr({ zh: '桌宠', en: 'Desk pet' })} />
            {character !== 'none' && <>
              <div className="deskpet-character-setting">
                <span className="deskpet-character-option">
                  <span className="deskpet-character-thumb" aria-hidden><Maximize2 size={18} /></span>
                  <span>{tr({ zh: '大小', en: 'Size' })}</span>
                </span>
                <div className="deskpet-character-sizes" role="group" aria-label={tr({ zh: '桌宠大小', en: 'Pet size' })}>
                  {([
                    { value: 's', label: { zh: '小', en: 'S' } },
                    { value: 'm', label: { zh: '中', en: 'M' } },
                    { value: 'l', label: { zh: '大', en: 'L' } },
                  ] as const).map(item => (
                    <button key={item.value} type="button"
                      className={`deskpet-character-action deskpet-character-size${size === item.value ? ' active' : ''}`}
                      aria-pressed={size === item.value} onClick={() => onSelectSize(item.value)}>
                      {tr(item.label)}
                    </button>
                  ))}
                </div>
              </div>
              <BoolToggle className="deskpet-character-setting deskpet-character-random"
                value={randomMode} onChange={onToggleRandom}
                ariaLabel={tr({ zh: '随机动画', en: 'Random animations' })}
                label={<span className="deskpet-character-option">
                  <span className="deskpet-character-thumb" aria-hidden><Shuffle size={18} /></span>
                  <span>{tr({ zh: '随机动画', en: 'Random animations' })}</span>
                </span>} />
              <button type="button" className="deskpet-character-action" onClick={onToggleRest}>
                <span className="deskpet-character-option">
                  <span className="deskpet-character-thumb" aria-hidden>
                    {resting ? <Sun size={18} /> : <Coffee size={18} />}
                  </span>
                  <span>{resting ? tr({ zh: '唤醒桌宠', en: 'Wake up' }) : tr({ zh: '休息一下', en: 'Take a nap' })}</span>
                </span>
              </button>
            </>}
          </div>

          {character !== 'none' && <div className="deskpet-character-gallery">
            <button type="button" className="deskpet-character-action" onClick={() => {
              close();
              window.location.assign(currentEntryHref(`${lang === 'zh' ? '/zh' : ''}/pets/gallery?pet=${character}`));
            }}>
              <span className="deskpet-character-option">
                <span className="deskpet-character-thumb" aria-hidden><Sparkles size={18} /></span>
                <span>{tr({ zh: '图鉴', en: 'Gallery' })}</span>
              </span>
            </button>
          </div>}
        </div>
      </div>
    </div>
  );
}

export default function DeskPetSearch({
  open,
  lang,
  origin,
  onClose,
  returnTo,
  character,
  characters,
  catalogAdmin, catalogDisabled, catalogError, onUpdateCatalog,
  size,
  resting,
  onSelectChar,
  onSelectSize,
  onToggleRest,
  onNaturalSleep,
  randomMode,
  onToggleRandom,
  onOpenPetHome,
}: {
  open: boolean;
  lang: 'zh' | 'en';
  origin?: { x: number; y: number } | null;
  onClose: () => void;
  returnTo?: 'replay' | 'competition';
  character: string;
  characters: CharacterOption[];
  catalogAdmin: boolean;
  catalogDisabled: boolean;
  catalogError: boolean;
  onUpdateCatalog: (entries: DeskPetEntry[]) => Promise<boolean>;
  size: 's' | 'm' | 'l';
  resting: boolean;
  onSelectChar: (character: string) => void;
  onSelectSize: (size: 's' | 'm' | 'l') => void;
  onToggleRest: () => void;
  onNaturalSleep?: (mode: 'drowsy' | 'sleep') => void;
  randomMode: boolean;
  onToggleRandom: () => void;
  onOpenPetHome: () => void;
}) {
  const [petVisible, setPetVisible] = useDeskPetVisible();
  const user = useAuthUser();
  const mobile = useIsMobile(767);
  const communityDisabled = useInstalledCommunityDisabled();
  const owner = assistantOwner(user);
  const readConversations = useCallback(() => assistantConversations.read(owner), [owner]);
  const chats = useSyncExternalStore(assistantConversations.subscribe, readConversations, assistantConversations.serverSnapshot);
  const unreadReplies = chats.conversations.filter(chat => chat.unreadReply).slice().reverse();
  useEffect(() => {
    assistantConversations.restorePinned(owner);
    if (!assistantConversations.read(owner).conversations.length) assistantConversations.create(owner, crypto.randomUUID());
  }, [owner]);

  // On a full document return the workspace only knows the recent chats,
  // whose order need not match the chat that launched the tool.
  useEffect(() => {
    if(!open)return;
    const point=chatReturnPoint();
    if(point)assistantConversations.select(owner,point.chat);
  },[open,owner]);

  const [desktopSidebar, setDesktopSidebar] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches
  );
  // A desktop sidebar must never make an open dialog inert when the viewport narrows.
  const [overlay, setOverlay] = useState(false);
  const sidebarOpen=mobile ? overlay : desktopSidebar;
  const drawerOpen = mobile && sidebarOpen;
  const setSidebarOpen=mobile ? setOverlay : setDesktopSidebar;
  const [activeModal, setActiveModal] = useState<'pet' | 'feedback' | 'donate' | null>(null);
  const [scope,setScope]=useState<AssistantSearchScope>('all');
  const hold=useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held=useRef<string | null>(null);
  function cancelHold() {clearTimeout(hold.current);}
  useEffect(()=>cancelHold,[]);
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [chatSearch, setChatSearch] = useState('');
  useEffect(() => { setChatSearch(''); setChatSearchOpen(false); setScope('all'); setMessageJump(null); }, [owner]);
  // A new branch may not match the filter used to find its parent.
  const lastChat=useRef(chats.activeId);
  useEffect(()=>{
    if(chats.activeId===lastChat.current) return;
    lastChat.current=chats.activeId;
    if(chats.conversations.at(-1)?.id===chats.activeId && chats.conversations.at(-1)?.parentId){
      setChatSearch(''); setScope('all'); setChatSearchOpen(false);
    }
  },[chats.activeId,chats.conversations]);
  const [editingChat, setEditingChat] = useState<{ id: string; title: string } | null>(null);
  useEffect(() => { if (!mobile) setOverlay(false); }, [mobile]);

  const workspaceRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const blurComposer = () => {
    boxRef.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea')?.blur();
  };
  const showSidebar = (expand: boolean) => {
    if (expand === sidebarOpen) return;
    if (expand) blurComposer();
    setSidebarOpen(expand);
  };
  const sidebarSwipe = useHorizontalSwipe({
    accepts: target => open && !activeModal && !target.closest('dialog, [role="dialog"], .deskpet-divider'),
    onSwipe: direction => showSidebar(direction === 'right'),
  });
  const openModal = (modal: 'pet' | 'feedback' | 'donate') => {
    blurComposer();
    if (mobile) setSidebarOpen(false);
    setActiveModal(modal);
  };

  const newChat = () => {
    clearChatReturn();
    assistantConversations.create(owner, crypto.randomUUID());
    if (window.matchMedia('(max-width:767px)').matches) setSidebarOpen(false);
  };
  const [messageJump, setMessageJump] = useState<{ owner: string; chatId: string; location: AssistantMessageLocation } | null>(null);
  const selectChat = (id: string, hit?: AssistantMessageLocation) => {
    setMessageJump(hit ? { owner, chatId: id, location: { ...hit } } : null);
    clearChatReturn();
    assistantConversations.select(owner, id);
    if (window.matchMedia('(max-width:767px)').matches) setSidebarOpen(false);
  };
  const searchCards = SEARCH_CARDS.filter((card) => isLandingSearchCardVisible(card, hasAdminAccess(user)));

  const petSettingsOpen = activeModal === 'pet';
  const donateOpen = activeModal === 'donate';
  const feedbackOpen = activeModal === 'feedback' && !communityDisabled;
  const fbUnread = useFeedbackUnread();

  // 反馈按钮红点跟共享未读数;关掉反馈弹窗后复查一次(可能刚读过)。轮询由桌宠统一做。
  useEffect(() => {
    if (!feedbackOpen) refreshFeedbackUnread();
  }, [feedbackOpen]);
  const zh = lang === 'zh';
  const t = (z: string, e: string) => (zh ? z : e);
  const returnLabel = returnTo === 'competition' ? t('返回比赛', 'Return to competition')
    : returnTo === 'replay' ? t('返回本局复盘', 'Return to this replay') : undefined;
  const chatTitle = (chat: AssistantConversation | undefined) => {
    if(chat?.temporary&&chat.title)return t('临时对话 ','Temporary chat ')+chat.title;
    if(chat?.temporary)return t('临时对话','Temporary chat');
    if (typeof chat?.title === 'string' && chat.title) return chat.title;
    const report = chat?.snapshot.turns[0]?.replayReport ?? (!chat?.snapshot.turns.length && chat?.snapshot.replayDraft?.report);
    if (report) {
      const time = (report.summary.timeMs / 1000).toFixed(3);
      return report.afterPractice ? t(`${time} 秒 训练复测`, `${time} s Practice retest`) : t(`${time} 秒 复盘分析`, `${time} s Solve review`);
    }
    return chat?.snapshot.turns[0]?.question || chat?.snapshot.draft.trim() || t('新聊天', 'New chat');
  };
  const term = chatSearch.trim();
  const filtering=chatSearchOpen && (!!term || scope!=='all');
  const filters=[
    {value:'all',label:t('全部','All')},{value:'user',label:t('问题','Questions')},{value:'assistant',label:t('回答','Answers')},
    {value:'images',label:t('含图片','With images')},{value:'saved',label:t('收藏的回答','Bookmarked answers')},
  ] as const;
  const groups=[
    ['pinned',t('置顶','Pinned')],['today',t('今天','Today')],['yesterday',t('昨天','Yesterday')],
    ['week',t('近七天','Last 7 days')],['older',t('更早','Earlier')],
  ];
  function chatIcon(chat:AssistantConversation) {
    const turn=chat.snapshot.turns.at(-1);
    const Icon=turn?.replayReport ? History : turn?.result?.sources.some(source=>source.statistics?.competitionCount) ? Trophy :
      turn?.result?.artifacts?.some(a=>a.kind==='progress' || (a.kind==='table' && a.standings)) ? ChartLine : chat.parentId ? GitBranch : MessageSquare;
    return <Icon size={18}/>;
  }
  const bodyMatches = useMemo<Map<string, AssistantMessageHit[]>>(() => {
    if (!filtering || !sidebarOpen) return new Map();
    return new Map(chats.conversations.filter(chat=>!chat.temporary).map(chat => [chat.id, findAssistantMessages(chat.snapshot.turns,term,scope,chat.savedAnswers)]));
  }, [chats.conversations, term, scope, filtering, sidebarOpen]);
  const visibleChats = chats.conversations.filter(chat => {
    const hasContent = chat.temporary || chat.snapshot.turns.length || chat.snapshot.draft.trim() || chat.snapshot.images.length || chat.title;
    return hasContent && (!filtering || scope==='all' && chatTitle(chat).toLocaleLowerCase().includes(term.toLocaleLowerCase()) || bodyMatches.get(chat.id)?.length);
  });
  const currentCharacter = characters.find(item => item.id === character);

  // Entrance: the box grows from the pet's position out to its centered spot.
  useLayoutEffect(() => {
    if (!open) return;
    const box = boxRef.current, backdrop = workspaceRef.current;
    if (!box) return;
    // Focus synchronously in the commit phase: on touch this still runs inside
    // the tap gesture, so mobile browsers raise the keyboard (a deferred
    // useEffect would land after the gesture and silently fail on iOS).
    if (!window.matchMedia('(pointer:coarse)').matches) box.querySelector<HTMLInputElement>('input[type="text"]')?.focus();
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    const backdropAnimation = backdrop?.animate([{ opacity: 0 }, { opacity: 1 }],
      { duration: 200, easing: 'ease-out', fill: 'both' });

    const r = box.getBoundingClientRect();
    const from = origin ?? { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const dx = from.x - (r.left + r.width / 2);
    const dy = from.y - (r.top + r.height / 2);
    const boxAnimation = box.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(.35)`, opacity: 0 },
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
    ], { duration: 260, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'both' });
    return () => { backdropAnimation?.cancel(); boxAnimation.cancel(); };
  }, [origin, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open], .chat-account-menu')) return;
      if (e.key === 'Escape' && document.querySelector('.assistant-workspace[open]')) return;
      if (e.key === 'Escape' && e.target instanceof HTMLTextAreaElement && e.target.closest('.site-assistant-choice-custom')) return;
      if (e.key === 'Escape' && e.target instanceof Element && e.target.closest('.site-assistant-dialog:has(.assistant-suggestion-anchor)')) return;
      if (e.key === 'Escape' && editingChat) {
        e.preventDefault();
        e.stopPropagation();
        setEditingChat(null);
        return;
      }
      if (e.key === 'Escape' && document.querySelector('.deskpet-reply-menu, .deskpet-chat-menu, .site-assistant-settings-menu, .assistant-section-nav details[open], .site-assistant-compose [aria-describedby]')) return;
      if (e.key === 'Escape' && (donateOpen || feedbackOpen || petSettingsOpen)) return;
      if (e.key === 'Escape' && mobile && sidebarOpen) {
        e.preventDefault();
        e.stopPropagation();
        setSidebarOpen(false);
        return;
      }
      if (e.key === 'Escape' && !document.querySelector('.deskpet-gallery-overlay, .deskpet-navigation .appearance-menu')) {
        if (!returnTo && isInstalledWebsiteSurface()) return;
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, donateOpen, feedbackOpen, petSettingsOpen, mobile, sidebarOpen, open, editingChat?.id]);

  // Prefetch the donate QRs on hover, not on open: fetching them at mount put two
  // WebPs on the wire during the entrance animation for every user who opens
  // search, and almost none of them head for the donate button. Pointer-enter
  // still lands well before the click, so the modal opens with the QRs ready.
  const donatePrefetched = useRef(false);
  const prefetchDonate = () => {
    if (donatePrefetched.current) return;
    donatePrefetched.current = true;
    ['/donate/alipay.webp', '/donate/wechat.webp'].forEach((href) => {
      const img = new Image();
      img.src = href;
    });
  };

  // Mobile keyboard: position:fixed tracks the layout viewport, which doesn't
  // shrink when the on-screen keyboard opens — so the bottom-anchored box ends
  // up hidden behind it. Pin the backdrop to the visual viewport instead, so
  // align-items:flex-end keeps the search box just above the keyboard.
  useEffect(() => {
    if (!open) return;
    const vv = window.visualViewport;
    if (!vv) return;
    const apply = () => {
      const b = workspaceRef.current;
      if (!b) return;
      const height = `${vv.height}px`, top = `${vv.offsetTop}px`;
      const width = `${vv.width}px`, left = `${vv.offsetLeft}px`;
      if (b.style.height !== height) b.style.height = height;
      if (b.style.top !== top) b.style.top = top;
      if (b.style.width !== width) b.style.width = width;
      if (b.style.left !== left) b.style.left = left;
    };
    apply();
    vv.addEventListener('resize', apply);
    vv.addEventListener('scroll', apply);
    return () => {
      vv.removeEventListener('resize', apply);
      vv.removeEventListener('scroll', apply);
    };
  }, [open]);

  const resizePanel = (handle: HTMLElement, requested: number) => {
    const navigation = handle.closest<HTMLElement>('.deskpet-navigation');
    if (!navigation) return;
    const available = workspaceRef.current?.clientWidth ?? window.innerWidth;
    const contentMinimum = available >= 768 ? 320 : 0;
    const minimum = 240;
    const maximum = Math.max(minimum, available - contentMinimum);
    const next = Math.round(Math.max(minimum, Math.min(requested, maximum)));
    navigation.style.setProperty('--deskpet-panel-width', `${next}px`);
    return next;
  };

  const sidebarToggleUnread = !sidebarOpen && unreadReplies.length > 0;

  return (
    // This workspace closes explicitly; blank space is not a dismiss target.
    <div className="deskpet-search-workspace" role={returnTo ? 'dialog' : undefined}
      aria-modal={returnTo ? true : undefined} aria-label={returnTo === 'competition' ? t('路线', 'Routes') : returnTo ? t('复盘对话', 'Replay conversation') : undefined}
      data-no-timer data-mobile-panel={drawerOpen} ref={workspaceRef} style={open ? undefined : { display: 'none' }} inert={!open}>
      <style>{CSS}</style>
      <div ref={sidebarSwipe} data-sidebar-swipe className="deskpet-navigation af-navigation" data-mobile-layout="rail" data-sidebar-open={sidebarOpen}>
        <div className="deskpet-navigation-header">
          <button className="deskpet-mobile-control deskpet-mobile-control--back" type="button" aria-label={returnLabel ?? t('返回', 'Back')} onClick={onClose}><ArrowLeft size={21} /></button>
          <ClearButton variant="standalone" className="deskpet-workspace-close"
            ariaLabel={returnLabel ?? t('关闭窗口', 'Close window')} onClick={onClose} />
          <span className="deskpet-sidebar-toggle-wrap" data-navigation-panel-toggle>
            <SidebarToggle collapsed={!sidebarOpen} showLabel={t('展开侧栏', 'Expand sidebar')} hideLabel={t('收起侧栏', 'Collapse sidebar')} onToggle={() => showSidebar(!sidebarOpen)} />
            {sidebarToggleUnread && <span className="deskpet-chat-unread" aria-hidden />}
          </span>
          <button type="button" className="deskpet-conversation-title" onClick={newChat}
            aria-label={t('新聊天', 'New chat')}><SquarePen size={18} /><span>{chatTitle(chats.conversations.find(chat => chat.id === chats.activeId))}</span></button>
          <button className="deskpet-mobile-control" type="button" aria-label={t('新聊天', 'New chat')} onClick={newChat}><SquarePen size={21} /></button>
          <CubeRootLogo className="deskpet-home-logo" height={24} variant="mark" />
        </div>
        <div className="deskpet-workspace-body">
          {drawerOpen && <button type="button" className="deskpet-sidebar-backdrop"
            aria-label={t('关闭侧栏', 'Close sidebar')} onClick={() => setSidebarOpen(false)} />}
          <aside className="deskpet-detail-column"
            aria-label={t('聊天列表', 'Conversations')} aria-hidden={!sidebarOpen} inert={!sidebarOpen}>
            <nav className="deskpet-chat-list settings-typography" aria-label={t('聊天列表', 'Conversations')}>
              <div className="deskpet-chat-heading"><strong>CubeRoot</strong>
                <CompactSelect unstyledTrigger triggerClassName="deskpet-chat-action deskpet-chat-bell" popupClassName="deskpet-reply-menu"
                  ariaLabel={unreadReplies.length ? tr({ zh: `回答通知，${unreadReplies.length} 条未读`, en: `Reply notifications, ${unreadReplies.length} unread` }) : tr({ zh: '回答通知', en: 'Reply notifications' })}
                  label={<><Bell size={18} aria-hidden />{unreadReplies.length > 0 && <span className="deskpet-chat-unread" aria-hidden />}</>}
                  items={unreadReplies.map(chat => ({ value: chat.id, label: <span className="deskpet-reply-item"><span>{chatTitle(chat)}</span><small>{tr({ zh: '回答已完成', en: 'Answer ready' })}</small></span> }))}
                  panelContent={unreadReplies.length ? undefined : <p className="deskpet-reply-empty">{tr({ zh: '暂无未读回答', en: 'No unread replies' })}</p>}
                  onChange={id => selectChat(id)} />
                <span className="sr-only" role="status">{unreadReplies.length > 0 ? tr({ zh: `有 ${unreadReplies.length} 个聊天的回答已完成`, en: `${unreadReplies.length} conversations have new replies` }) : ''}</span>
                <button type="button" className="deskpet-chat-action" aria-label={t('搜索聊天', 'Search conversations')} aria-expanded={chatSearchOpen} onClick={() => { setChatSearchOpen(value => !value); setChatSearch(''); setScope('all'); }}><Search size={18} /></button>
              </div>
              {chatSearchOpen && <SearchInput className="deskpet-chat-search" value={chatSearch} onChange={setChatSearch} placeholder={t('搜索聊天', 'Search conversations')} />}
              {chatSearchOpen && <CompactSelect<AssistantSearchScope> showArrow popupClassName="deskpet-chat-menu"
                ariaLabel={t('筛选聊天','Filter conversations')} value={scope} onChange={setScope} label={filters.find(item=>item.value===scope)?.label} items={filters}/>}
              {chatSearchOpen && <p className="deskpet-search-scope">{scope==='all' ? tr({ zh: '搜索标题和已加载的问答', en: 'Search chat titles and loaded messages' }) :
                tr({zh:'仅搜索已加载的消息',en:'Loaded messages only'})}</p>}
              <button type="button" className="af-nav-link" onClick={newChat}>
                <span className="af-nav-icon" aria-hidden="true"><SquarePen size={18} /></span><span>{t('新聊天', 'New chat')}</span>
              </button>
              {groups.map(([group,label]) => {
                const items = visibleChats.filter(chat => conversationGroup(chat)===group).reverse().sort((a,b)=>(b.activityAt ?? 0)-(a.activityAt ?? 0));
                return items.length ? <div key={group}><div className="deskpet-chat-section">{label}</div>{items.map(chat => <div key={chat.id}><div className="deskpet-chat-row">
                  {editingChat?.id === chat.id ? <form className="deskpet-chat-rename" onSubmit={event => {
                    event.preventDefault();
                    if (!editingChat.title.trim()) return;
                    assistantConversations.rename(owner, chat.id, editingChat.title);
                    setEditingChat(null);
                  }}>
                    <div className="deskpet-chat-name-field">
                      <input autoComplete="off" autoFocus maxLength={120} value={editingChat.title} aria-label={tr({ zh: '聊天名称', en: 'Conversation name' })}
                        onFocus={event => event.currentTarget.select()} onChange={event => setEditingChat({ id: chat.id, title: event.target.value })} />
                      {editingChat.title && <ClearButton onClick={() => setEditingChat({ id: chat.id, title: '' })} />}
                    </div>
                    <Tooltip content={tr({ zh: '保存名称', en: 'Save name' })}>{tip => <button {...tip} type="submit" className="deskpet-chat-action" disabled={!editingChat.title.trim()} aria-label={tr({ zh: '保存名称', en: 'Save name' })}><Check size={18} aria-hidden /></button>}</Tooltip>
                    <Tooltip content={tr({ zh: '取消重命名', en: 'Cancel rename' })}>{tip => <button {...tip} type="button" className="deskpet-chat-action" aria-label={tr({ zh: '取消重命名', en: 'Cancel rename' })} onClick={() => setEditingChat(null)}><X size={18} aria-hidden /></button>}</Tooltip>
                  </form> : <>
                    <button type="button" className="af-nav-link" aria-current={chat.id === chats.activeId ? 'page' : undefined} onPointerDown={event=>{
                        cancelHold(); held.current=null;
                        if(event.pointerType!=='touch') return;
                        const row=event.currentTarget.closest('.deskpet-chat-row');
                        hold.current=setTimeout(()=>{
                          const menu=row?.querySelector<HTMLButtonElement>('.deskpet-chat-row-actions button');
                          if(menu?.isConnected){held.current=chat.id;menu.click();}
                        },500);
                      }}
                      onPointerCancel={cancelHold} onPointerMove={cancelHold} onPointerUp={cancelHold}
                      onContextMenu={event=>{if(held.current===chat.id) event.preventDefault();}}
                      onClick={event=>{
                        if(event.detail && held.current===chat.id){held.current=null;return;}
                        selectChat(chat.id, bodyMatches.get(chat.id)?.[0]);
                      }}><span className="af-nav-icon" aria-hidden="true">{chatIcon(chat)}</span><Tooltip onlyWhenOverflow content={chatTitle(chat)}>{tip=><span {...tip} className="deskpet-chat-title">{chatTitle(chat)}</span>}</Tooltip>{(chat.responding || chat.pending || chat.unreadReply) && <span className="deskpet-chat-status">{chat.responding || chat.pending
                      ? <Spinner size={16} label={chat.responding === 'writing' ? t('回答输出中', 'Writing answer') : t('思考中', 'Thinking')} />
                      : chat.unreadReply ? <span className="deskpet-chat-complete" role="img" aria-label={t('回答已完成，未读', 'Answer complete, unread')} />
                        : null}</span>}</button>
                    <div className="deskpet-chat-row-actions">
                      {!chat.temporary&&<CompactSelect unstyledTrigger triggerClassName="deskpet-chat-action" popupClassName="deskpet-chat-menu"
                        ariaLabel={tr({ zh: '聊天更多操作', en: 'More conversation actions' })} label={<Ellipsis size={18} aria-hidden />}
                        items={[{ value: 'pin', label: <><Pin size={16} aria-hidden />{chat.pinned ? tr({ zh: '取消置顶', en: 'Unpin conversation' }) : tr({ zh: '置顶聊天', en: 'Pin conversation' })}</> }]}
                        onChange={() => assistantConversations.setPinned(owner, chat.id, !chat.pinned)} />}
                      <Tooltip content={tr({ zh: '重命名聊天', en: 'Rename conversation' })}>{tip => <button {...tip} type="button" className="deskpet-chat-action" aria-label={tr({ zh: '重命名聊天', en: 'Rename conversation' })} onClick={() => setEditingChat({ id: chat.id, title: chatTitle(chat) })}><SquarePen size={18} aria-hidden /></button>}</Tooltip>
                    </div>
                  </>}
                </div>
                  {!filtering && chat.id===chats.activeId && chat.parentId && chats.conversations.some(c=>c.id===chat.parentId) &&
                    <button type="button" className="deskpet-message-hit" onClick={()=>selectChat(chat.parentId!)}>
                      <GitBranch size={15} aria-hidden/>{t('返回原对话','Go to original chat')}
                    </button>}
                  {!filtering && chat.id===chats.activeId && chat.snapshot.turns.length>=5 &&
                    <details className="deskpet-outline"><MoreToggle as="summary">{t('对话目录','Conversation outline')}</MoreToggle>
                      {chat.snapshot.turns.map((turn,index)=>{
                        const key=turnSearchKey(turn,index);
                        return <button type="button" key={key} className="deskpet-message-hit"
                          onClick={()=>selectChat(chat.id,{key,index,role:'user',match:''})}>
                          <span className="deskpet-hit-role">{index+1}</span><span className="deskpet-hit-snippet">{turn.question || t('图片提问','Image question')}</span>
                        </button>;
                      })}
                    </details>}
                  {bodyMatches.get(chat.id)?.map(hit => <button key={hit.index + ':' + hit.role} type="button" className="deskpet-message-hit" onClick={() => selectChat(chat.id, hit)}>
                    <span className="sr-only">{chatTitle(chat)}　</span>
                    <span className="deskpet-hit-role">{tr(hit.role === 'user' ? { zh: '问题', en: 'Question' } : { zh: '回答', en: 'Answer' })}</span>
                    <span className="deskpet-hit-snippet">{hit.before}<mark>{hit.match}</mark>{hit.after}</span>
                  </button>)}
                </div>)}</div> : null;
              })}
              {filtering && !visibleChats.length && <p className="deskpet-search-scope" role="status">{tr({ zh: '没有找到匹配的聊天或消息', en: 'No matching chats or messages' })}</p>}
            </nav>
            <div className="deskpet-sidebar-footer">
              <ChatAccountMenu
                expanded
                onOpenPetSettings={() => openModal('pet')}
                petIcon={currentCharacter ? <img src={currentCharacter.thumb} alt="" style={{ transform: `scale(${currentCharacter.thumbScale ?? 1})` }} /> : <PawPrint size={18} />}
                onOpenFeedback={!communityDisabled ? () => openModal('feedback') : undefined}
                feedbackUnread={fbUnread}
                onOpenDonate={() => openModal('donate')}
                onPrefetchDonate={prefetchDonate}
              />
            </div>
          </aside>
          {sidebarOpen && <ResizeDivider className="deskpet-divider deskpet-divider--panel" label={t('调整侧栏宽度', 'Resize side panel')}
            getSize={handle => handle.closest('.deskpet-navigation')?.querySelector('.deskpet-detail-column')?.getBoundingClientRect().width ?? 280}
            onResize={(handle, requested) => resizePanel(handle, requested)} />}
          <div className="deskpet-search-main">
            <div className="deskpet-search-box" ref={boxRef} inert={drawerOpen}>
              {chats.conversations.map(chat => <AssistantConversationView
                key={`${owner}:${chat.id}`} owner={owner} conversation={chat}
                searchTarget={messageJump?.owner === owner && messageJump.chatId === chat.id ? messageJump.location : undefined}
                selected={open && chat.id === chats.activeId} covered={drawerOpen}
                cards={searchCards} lang={lang} />)}
            </div>
          </div>
        </div>
      </div>

      {petSettingsOpen && <DeskPetSettingsModal
        lang={lang}
        character={character}
        characters={characters}
        catalogAdmin={catalogAdmin}
        catalogDisabled={catalogDisabled}
        catalogError={catalogError}
        onUpdateCatalog={onUpdateCatalog}
        size={size}
        resting={resting}
        petVisible={petVisible}
        setPetVisible={setPetVisible}
        onSelectChar={onSelectChar}
        onSelectSize={onSelectSize}
        onToggleRest={onToggleRest}
        onNaturalSleep={onNaturalSleep}
        randomMode={randomMode}
        onToggleRandom={onToggleRandom}
        onOpenPetHome={onOpenPetHome}
        onClose={() => setActiveModal(null)}
      />}
      {donateOpen && <DonateModal lang={lang} onClose={() => setActiveModal(null)} />}
      {feedbackOpen && <FeedbackModal lang={lang} onClose={() => setActiveModal(null)} />}
    </div>
  );
}
