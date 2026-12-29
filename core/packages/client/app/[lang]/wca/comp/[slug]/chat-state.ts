import { COMP_CHAT_REACTIONS, type ChatMention, type CompChatReaction } from '@cuberoot/shared/forum';
import type { DraftQuote } from './chat-results';
import type { ReplyTarget } from './CompetitionChat';

export type ReactionCount = { reaction: CompChatReaction; count: number; mine: boolean };
export function changeReaction(rows: ReactionCount[] | null | undefined, next: CompChatReaction | null) {
  return COMP_CHAT_REACTIONS.flatMap(reaction => {
    const old = rows?.find(row => row.reaction === reaction);
    const mine = reaction === next;
    const count = (old?.count ?? 0) - Number(!!old?.mine) + Number(mine);
    return count > 0 ? [{ reaction, count, mine }] : [];
  });
}

export function readSession(key: string) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}
export function writeSession(key: string, value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch { /* Private windows may disable storage. The in-memory draft still works. */ }
}

type Draft = { text: string; mentions?: ChatMention[]; quote?: DraftQuote | null; reply?: ReplyTarget | null };
export function readDraft(key: string): Draft {
  try {
    const saved = JSON.parse(readSession(key) ?? 'null') as Draft | null;
    if (saved && typeof saved.text === 'string' && (!saved.mentions || Array.isArray(saved.mentions)
      && saved.mentions.every(m => m && typeof m.name === 'string' && saved.text.startsWith('@' + m.name, m.start))) && (!saved.quote || typeof saved.quote.round === 'string'
      && typeof saved.quote.quote?.person === 'string') && (!saved.reply || typeof saved.reply.body === 'string'
      && typeof saved.reply.round === 'string' && /^[1-9]\d*$/.test(saved.reply.id))) return saved;
  } catch { /* Discard a damaged draft. */ }
  return { text: '' };
}
