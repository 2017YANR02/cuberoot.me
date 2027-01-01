// Development-only synthetic competition. No account or external chat service is used.
import { persistItem, readPersistedItem } from '@/lib/safe-storage';
import type { EventMeta, LiveResult, User } from '@/lib/competition-podium';
import type { ChatQuote, Observation } from './chat-results';
import { changeReaction } from './chat-state';
import type { ChatMention, CompChatReaction } from '@cuberoot/shared/forum';
import type { ChatMessage } from './CompetitionChat';

export function previewCompetition(slug: string, name: string) {
  const names = ['林嘉屿','陈云舟','叶星然','宋知远','方小满','徐文澈','许知夏','季川','徐小白','顾行舟','安铭','夏晨','何之言','唐雨','蒋一禾','沈知微','苏琳','柯可','艾夕','范墨','邓乔','卢真','高帆','穆言'];
  const users: Record<string, User> = {};
  names.forEach((name, i) => {
    users[i+1] = { number: i+1, name, region: 'CN', wcaid: '' };
  });
  const resultsByRound: Record<string, LiveResult[]> = {};
  const events: EventMeta[] = Object.entries({ '333': 570, '222': 180, '444': 2220, '555': 4600,
    '333oh': 1060, pyram: 235, skewb: 310, 'sq1': 760 }).map(([e, base]) => {
    const rs = ['1', 'f'].map((r, index) => {
      resultsByRound[e + ':' + r] = names.slice(0, index ? 16 : 24).map((_, i) => {
        const demoRecord = e === '333' && r === 'f' && i === 0;
        const v = demoRecord ? [391, 373, 321, 299, 348] : [0,1,2,3,4].map(j => Math.round(base * (1 + i * .023 + (1-index)*.08 + .12*Math.cos(i*7+j*13.8))));
        const sorted = v.slice().sort((a,b) => a-b);
        return { i, c: 1, n: i+1, e, r, f: 'a', v, b: sorted[0], a: Math.round((sorted[1]+sorted[2]+sorted[3])/3), sr: '', ar: demoRecord ? 'WR' : '' };
      });
      return { i: r, e, f: 'a', co: 0, tl: 6000, n: 0, s: 1, rn: index+1, tt: 2, name: index ? 'Final' : 'First Round' };
    });
    return { i: e, name: e, rs };
  });
  return { slug, name, compId: 1, type: 'wca', source: 'wca' as const, events, users, resultsByRound,
    startDate: '2026-12-27', endDate: '2026-12-27', fetchedAt: Date.now() };
}

const key = 'comp-chat-preview-v3';
type PreviewRow = Omit<ChatMessage, 'reply'> & { replyTo?: string };
function seed(): PreviewRow[] {
  const lines = [
    ['小白', '333:1', '今天三阶决赛几点开始呀？', 'postbird'],
    ['溪流', '333:1', '下午四点，刚看了赛程', 'ray'],
    ['Leo', '222:f', '二阶最后一把太快了！', 'hermit-crab'],
    ['一颗方糖', '333:f', '来了来了，三阶决赛开始了', 'fox'],
    ['阿屿', '333:f', '第三把 3.21！', 'owl'],
    ['小白', '333oh:f', '刚才单手决赛有人录视频吗？', 'postbird'],
    ['Leo', '333:f', '刚才那把太快了！', 'hermit-crab'],
    ['溪流', '333:f', '最后一把稳住啊', 'ray'],
    ['阿屿', '333:f', '这个平均太漂亮了！', 'owl'],
    ['一颗方糖', '333:f', '恭喜嘉屿夺冠！🏆', 'fox'],
  ];
  return lines.map(([name,round,body,pet],i) => ({
    id: String(i+1), userId: String(lines.findIndex(row => row[0] === name)+1), name, round, body,
    quote: i === 4 ? { person: '林嘉屿', kind: 3 } : undefined,
    reactions: i === 9 ? [{ reaction: '🔥', count: 4, mine: false }, { reaction: '❤️', count: 2, mine: false }]
      : i === 4 ? [{ reaction: '😮', count: 3, mine: false }] : [],
    replyTo: i === 6 ? '5' : undefined,
    previewNumber: name === '小白' ? 9 : undefined,
    avatarUrl: '/deskpet/originals/' + pet + '/01-idle.svg?v=1',
    createdAt: new Date(Date.now() - (lines.length-i)*61000).toISOString(),
  }));
}

function previewRows(): PreviewRow[] {
  const saved = readPersistedItem(key);
  if (saved) {
    const messages: PreviewRow[] = JSON.parse(saved);
    // Refresh the sample commentary without replacing locally authored messages.
    if (!messages.some(m => Number(m.id) <= 10 && !m.reactions)) return messages;
    const samples = seed();
    return messages.map(m => {
      const sample = samples.find(row => row.id === m.id);
      return sample ? { ...sample, ...m } : m;
    });
  }
  const initial = seed();
  persistItem(key, JSON.stringify(initial));
  return initial;
}
export function previewMessages(): ChatMessage[] {
  const rows = previewRows();
  const byId = new Map(rows.map(m => [m.id, m]));
  return rows.map(m => ({ ...m, reply: m.replyTo ? byId.get(m.replyTo) : undefined }));
}
export function previewObservations(rows: ChatMessage[]): Observation[] {
  const near = rows.find(m => m.id === '9') ?? rows.at(-1);
  return near ? [{ round: '333:f', person: '林嘉屿', kind: 'average', value: 347,
    at: new Date(Date.parse(near.createdAt) - 1000).toISOString() }] : [];
}
type BroadcastReaction = import('./chat-state').ReactionCount & { target: string };
const broadcastStorage = key + ':broadcasts';
export function previewBroadcasts(): BroadcastReaction[] {
  return JSON.parse(readPersistedItem(broadcastStorage) ?? '[]');
}
// Fixture counts are aggregate only. Give each sample reaction a distinct, stable cast.
export function previewReactors(id: string, emoji: CompChatReaction) {
  const rows = id.startsWith('[') ? previewBroadcasts().filter(r => r.target === id)
    : previewRows().find(m => m.id === id)?.reactions;
  const row = rows?.find(r => r.reaction === emoji);
  if (!row) return [];
  const friends = [
    ['小白', 'postbird'], ['溪流', 'ray'], ['Leo', 'hermit-crab'], ['阿屿', 'owl'],
    ['小满', 'fox'], ['方舟', 'postbird'],
  ];
  const start = id === '10' && emoji === '❤️' ? 4 : 0;
  const people = friends.slice(start, start + row.count - Number(row.mine)).map(([name, pet]) => ({
    name, avatarUrl: '/deskpet/originals/' + pet + '/01-idle.svg?v=1', mine: false,
  }));
  return row.mine ? [{ name: 'CubeRoot', avatarPreset: 'happy', mine: true }, ...people] : people;
}

export function previewReaction(id: string, reaction: CompChatReaction | null) {
  if (id.startsWith('[')) {
    const rows = previewBroadcasts();
    const updated = changeReaction(rows.filter(r => r.target === id), reaction).map(row => ({ ...row, target: id }));
    persistItem(broadcastStorage, JSON.stringify([...rows.filter(r => r.target !== id), ...updated]));
    return;
  }
  const rows = previewRows();
  const target = rows.find(m => m.id === id);
  if (!target) return;
  target.reactions = changeReaction(target.reactions, reaction);
  persistItem(key, JSON.stringify(rows));
}

// One incoming message per interaction in the local demo, never sent to the API.
export function previewArrival(reason: 'reading' | 'closed', round: string) {
  const rows = previewRows();
  const body = reason === 'reading' ? '这场三阶决赛太精彩了！' : '刚才那把有复盘了吗？';
  rows.push({ id: String(Date.now()), name: '溪流', userId: '2', round, body,
    createdAt: new Date().toISOString(), avatarUrl: '/deskpet/originals/ray/01-idle.svg?v=1' });
  persistItem(key, JSON.stringify(rows));
}

export function updatePreview(action: string, round: string, value: string, quote?: ChatQuote, replyTo?: string, mentions?: ChatMention[]) {
  const rows = previewRows();
  if (action === 'send' && replyTo && !rows.some(m => m.id === replyTo && m.round === round)) return false;
  if (action === 'send') rows.push({ id: String(Date.now()), userId: 'demo', name: 'CubeRoot', round,
    quote, replyTo, mentions, body: value, createdAt: new Date().toISOString(), avatarPreset: 'happy' });
  return persistItem(key, JSON.stringify(action === 'delete' ? rows.filter(m => m.id !== value) : rows));
}
