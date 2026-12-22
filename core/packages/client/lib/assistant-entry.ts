import { SITE_DIRECTORY_GROUPS } from '@cuberoot/shared/site-directory';
import { hasAdminAccess, type WcaUser } from './auth-store';

const lockedEntries = new Set<string>(SITE_DIRECTORY_GROUPS.flatMap(group => group.entries
  .filter(entry => ('lockedForNonAdmin' in entry && entry.lockedForNonAdmin) || ('adminOnly' in entry && entry.adminOnly))
  .map(entry => entry.href)));

// The employee workspace has its own membership check, independent of site admin.
export function assistantEntryAccess(href: string, user: Pick<WcaUser, 'wcaId' | 'isAdmin'> | null) {
  const local = href.replace(/^\/(?:zh|en)(?=\/)/, '');
  const path = local.split(/[?#]/, 1)[0].replace(/\/$/, '');
  const workspace = /^\/admin\/team(?:\/|$)/.test(path);
  const restricted = !workspace && (/^\/(?:platform\/)?admin(?:\/|$)/.test(path)
    || lockedEntries.has(path) || lockedEntries.has(local));
  const personal = path === '/notifications' || path === '/forum/mine'
    || (path === '/recon' && new URLSearchParams(local.split('?')[1]?.split('#')[0]).get('favorites') === 'true')
    || /^\/platform\/(?:account(?:\/|$)|progress$|courses\/[^/]+\/learn\/)/.test(path);
  if (!user && (restricted || workspace || personal)) return 'login';
  if (restricted && !hasAdminAccess(user)) return 'restricted';
  return 'available';
}

// Bind return state to the browser history entry. No draft, account identifier,
// attachments, URL or executable action is copied into browser history.
const key = 'cuberootChatReturn';
const chatPath = /^\/(?:(?:zh|en)\/)?chat\/?$/;
type ReturnPoint = { chat: string; message?: string; offset: number; top: number };

export function chatReturnPoint(): ReturnPoint | undefined {
  if (typeof window === 'undefined' || !chatPath.test(location.pathname)) return;
  const value = window.history.state?.[key];
  if (value && typeof value.chat === 'string' && Number.isFinite(value.top) && Number.isFinite(value.offset)
    && (value.message === undefined || typeof value.message === 'string')) return value;
}

export function saveChatReturn(chat: string, log?: HTMLElement | null, target?: Element) {
  if (!chatPath.test(location.pathname)) return;
  const row = target?.closest<HTMLElement>('[data-chat-message]');
  const point: ReturnPoint = {
    chat, message: row?.dataset.chatMessage, top: log?.scrollTop ?? 0,
    offset: row && log ? row.offsetTop - log.scrollTop : 0,
  };
  try { window.history.replaceState({ ...window.history.state, [key]: point }, ''); } catch { /* Navigation remains available. */ }
}

export function clearChatReturn() {
  if (!chatReturnPoint()) return;
  const state = { ...window.history.state };
  delete state[key];
  try { window.history.replaceState(state, ''); } catch { /* History storage may be disabled. */ }
}
