import { assistantTableProse } from '@cuberoot/shared/site-assistant';
import type { AssistantTurn } from '@/components/SiteAssistantDialog';

export interface AssistantMessageLocation {
  key: string;
  index: number;
  role: 'user' | 'assistant';
  match: string;
}
export interface AssistantMessageHit extends AssistantMessageLocation {
  before: string;
  after: string;
}

export function turnSearchKey(turn: AssistantTurn, index: number): string {
  return turn.messageId ?? turn.requestId ?? String(turn.createdAt ?? index);
}

// Completed answer objects are immutable. Reuse their readable text across keystrokes;
// streamed partial answers bypass the cache until they are complete.
const completedText = new WeakMap<NonNullable<AssistantTurn['result']>, string>();

function searchableAnswer(result: NonNullable<AssistantTurn['result']>, partial: boolean): string {
  const cached = !partial && completedText.get(result);
  if (typeof cached === 'string') return cached;
  const tables = result.artifacts?.flatMap(item => item.kind === 'table'
    ? [item.title, item.columns.join(' '), ...item.rows.map(row => row.join(' '))]
    : []) ?? [];
  const text = [partial ? result.answer : assistantTableProse(result), ...tables].join(' ').replace(/\s+/g, ' ')
    .replace(/\[\[[^\]\n]+\]\]/g, '')
    .replace(/\[([^\]\n]*)\]\([^\s)]*\)/g, '$1')
    .replace(/(\*\*|__|~~)([^\n]+?)\1/g, '$2');
  if (!partial) completedText.set(result, text);
  return text;
}

export type AssistantSearchScope='all'|'user'|'assistant'|'images'|'saved';
export function findAssistantMessages(turns: AssistantTurn[], query: string, scope:AssistantSearchScope='all', saved:string[]=[]): AssistantMessageHit[] {
  const term = query.trim().replace(/\s+/g, ' ');
  if (!term && scope==='all') return [];
  const literal = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'iu');
  const hits: AssistantMessageHit[] = [];
  function collect(key: string, index: number, role: AssistantMessageHit['role'], body: string) {
    const text = body.replace(/\s+/g, ' ').trim();
    if (!term) {
      hits.push({key,index,role,match:'',before:'',after:text.slice(0,60)+(text.length>60 ? '…' : '')});
      return;
    }
    const match = literal.exec(text);
    if (!match) return;
    const start = Math.max(0, match.index - 12);
    const end = match.index + match[0].length;
    hits.push({
      key, index, role, match: match[0],
      before: (start ? '…' : '') + text.slice(start, match.index),
      after: text.slice(end, end + 48) + (end + 48 < text.length ? '…' : ''),
    });
  }
  turns.forEach((turn, index) => {
    const key = turnSearchKey(turn, index);
    if (scope==='saved' && !saved.includes(key)) return;
    if (scope==='images' && !turn.images?.length && !turn.imagesExpired) return;
    if (scope!=='assistant' && scope!=='saved') collect(key,index,'user',turn.question);
    if (turn.result && scope!=='user' && (scope!=='images' || term)) {
      collect(key, index, 'assistant', searchableAnswer(turn.result, !!turn.partial));
    }
  });
  return hits;
}
