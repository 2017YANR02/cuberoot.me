export { ASSISTANT_FEATURE_LINKS, ASSISTANT_MODE_DESTINATIONS, isAssistantNavigationTarget } from './site_assistant_destinations';
import { isValidIsoDate } from './iso-date';
import { WCA_EVENT_ORDER } from './wca_events';

export const SITE_ASSISTANT_DAILY_LIMIT = 1000;
/** Explicit opt-in keeps older clients on their supported table presentation. */
export const SITE_ASSISTANT_ARTIFACT_FORMAT = 'algorithms-v1';
export { resolveAssistantTime, resolveAssistantYears } from './site_assistant_time';
export const SITE_ASSISTANT_TIMEOUT_MS = 60_000;
/** Match the question and history limits accepted by the assistant API. */
export const SITE_ASSISTANT_QUESTION_MAX_LENGTH = 8000;
export const SITE_ASSISTANT_HISTORY_MESSAGE_MAX_LENGTH = 12000;
export const SITE_ASSISTANT_ANSWER_MAX_LENGTH = 12000;
export type AssistantThinkingMode = 'auto' | 'fast' | 'deep';
export const CHAT_PROVIDERS = ['openai', 'bailian', 'deepseek'] as const;
export type ChatProvider = typeof CHAT_PROVIDERS[number];
export type AssistantProvider = ChatProvider;
export function assistantTimeoutMs(mode: AssistantThinkingMode = 'auto'): number {
  return mode === 'fast' ? 30_000 : mode === 'deep' ? 90_000 : SITE_ASSISTANT_TIMEOUT_MS;
}
export const SITE_ASSISTANT_MAX_IMAGES = 3;
export const SITE_ASSISTANT_IMAGE_BYTES = 768 * 1024;
export const SITE_ASSISTANT_BODY_BYTES = 3_300_000;
/** Saved attachments use an opaque ID and empty data; bytes are resolved only after owner authentication. */
export interface AssistantImage { mediaType: 'image/png' | 'image/jpeg' | 'image/webp'; data: string; attachmentId?: string }
export type AssistantErrorCode = 'conversation_full' | 'steering_full' | 'provider_unavailable' | 'provider_region_unavailable' | 'analysis_context_limit' | 'request_too_large' | 'invalid_image' | 'vision_unavailable' | 'login_required' | 'wca_link_required' | 'account_forbidden' | 'daily_limit' | 'busy' | 'verification_required' | 'source_verification_required' | 'timeout' | 'network' | 'model_unavailable' | 'model_output_invalid' | 'model_rate_limited' | 'source_unavailable' | 'unavailable';
export interface AssistantSource { id: string; title: string; href: string; read: boolean }
/** Render only adapter-verified source metadata. Never apply this to model-authored links. */
export function isAssistantSourceHref(href: string): boolean {
  if (href.length > 2000 || /[\\\s\u0000-\u001f]/.test(href)) return false;
  if (/^\/(?!\/)/.test(href)) return true;
  try {
    const url = new URL(href), host = url.hostname.toLowerCase().replace(/\.$/, '');
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !host.includes('.')
      || host.includes(':') || /^[\d.]+$/.test(host) || /(?:^|\.)(?:localhost|local|internal|test|invalid|example)$/.test(host)) return false;
    return ![...url.searchParams.keys()].some(key => /^(?:accesstoken|apikey|password|passwd|secret|authorization|token|auth|session|key|signature)$/i.test(key.replace(/[-_]/g, '')));
  } catch { return false; }
}
export interface AssistantTable {
  kind: 'table'; title: string; columns: string[]; rows: string[][];
  /** One canonical source link for each row, supplied by the data adapter. */
  links?: string[];
  /** Additional canonical links by row and column; null supplies no cell-specific link. */
  cellLinks?: Array<Array<string | null>>;
  /** Semantic presentation supplied by the adapter, independent of translated headers. */
  columnKinds?: Array<'text' | 'country' | 'date'>;
}
export interface AssistantChart {
  kind: 'progress'; title: string; event: string; metric: 'single' | 'average';
  points: Array<{ date: string; value: number; label: string; person: string }>;
}
export interface AssistantAlgorithmCard {
  caseId?: number; name: string; href: string;
  puzzle: import('./alg_catalog').AlgPuzzle; set: string;
  alg: string; setup?: string; sticker: import('./alg_types').AlgSticker;
  alternative: number; alternativeCount: number;
}
export interface AssistantAlgorithms {
  kind: 'algorithms'; version: 1; title: string;
  display: 'both' | 'image' | 'text';
  puzzle: import('./alg_catalog').AlgPuzzle; set: string; query?: string; caseId?: number;
  offset: number; total: number; nextOffset?: number;
  cards: AssistantAlgorithmCard[];
}
/** Validate persisted/shared cards before passing their data to a renderer. */
export function isAssistantAlgorithms(value: unknown): value is AssistantAlgorithms {
  if (!value || typeof value !== 'object') return false;
  const a = value as AssistantAlgorithms;
  const text = (v: unknown, max = 4000): v is string => typeof v === 'string' && v.length <= max;
  const index = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) >= 0;
  const puzzle = (v: unknown) => ['2x2','3x3','4x4','5x5','6x6','7x7','sq1','pyraminx','skewb','megaminx','fto'].includes(String(v));
  const set = (v: unknown) => text(v,100) && /^[a-z0-9-]+$/i.test(v);
  const sticker = (v: unknown) => {
    if (!v || typeof v !== 'object') return false;
    const s = v as Record<string,unknown>;
    if (s.kind === 'f2l') return text(s.fl,1000);
    if (s.kind === 'face') return ['us','ub','uf','ul','ur'].every(k=>text(s[k],1000)) && ['mask','scheme'].every(k=>s[k]===undefined || text(s[k],1000));
    if (s.kind !== 'raw' || !text(s.tag,100) || !s.attrs || typeof s.attrs !== 'object' || Array.isArray(s.attrs)) return false;
    const attrs = Object.entries(s.attrs);
    return attrs.length<=30 && attrs.every(([k,v])=>/^[a-zA-Z0-9_-]+$/.test(k) && text(v,2000)
      && (k!=='image' || /^(?:images|alg|puzzles)\/[a-zA-Z0-9_./-]+$/.test(v) && !v.includes('..')));
  };
  return a.kind==='algorithms' && a.version===1 && text(a.title,200) && puzzle(a.puzzle) && set(a.set)
    && ['both','image','text'].includes(a.display) && index(a.offset) && index(a.total)
    && (a.nextOffset===undefined || index(a.nextOffset) && a.nextOffset>a.offset && a.nextOffset<a.total)
    && (a.query===undefined || text(a.query,100)) && (a.caseId===undefined || index(a.caseId))
    && Array.isArray(a.cards) && a.cards.length<=24 && a.cards.every(c=>c && text(c.name,200) && text(c.alg)
      && (c.setup===undefined || text(c.setup)) && puzzle(c.puzzle) && set(c.set) && c.puzzle===a.puzzle && c.set===a.set
      && text(c.href,2000) && /^\/alg\//.test(c.href) && isAssistantSourceHref(c.href)
      && index(c.alternative) && index(c.alternativeCount) && c.alternative<c.alternativeCount
      && (c.caseId===undefined || index(c.caseId)) && sticker(c.sticker));
}
/** Complete snapshots, also used by native clients and follow-up context. */
export function assistantAlgorithmsText(a: AssistantAlgorithms): string {
  return [a.title, `puzzle=${a.puzzle}; set=${a.set}; offset=${a.offset}; total=${a.total}; display=${a.display}${a.query ? `; query=${encodeURIComponent(a.query)}` : ''}`,
    ...a.cards.map((c, i) => `${i + 1}. ${c.name} [caseId=${c.caseId ?? ''}; alternative=${c.alternative}/${c.alternativeCount}] (${c.href})\n${c.alg}`),
    ...(a.nextOffset === undefined ? [] : [`nextOffset=${a.nextOffset}`]),
  ].join('\n');
}
export type AssistantArtifact = AssistantTable | AssistantChart | AssistantAlgorithms | import('./cube-photo/result').CubePhotoArtifact;
// Match complete tokens from left to right. An unfamiliar condition or additional
// request leaves a remainder and is handed back to the planner.
export function assistantPhraseWords(words:string) {
  const tokens=words.trim().split(/\s+/u).sort((a,b)=>b.length-a.length);
  return (text:string) => {
    const input=text.normalize('NFKC').replace(/[\s,。!?:、]/gu,'');
    const reachable=new Set([0]);
    for (const offset of reachable) {
      if (offset===input.length) return true;
      for (const token of tokens) {
        if (input.startsWith(token,offset)) reachable.add(offset+token.length);
      }
    }
    return false;
  };
}

const menuPointerWords=assistantPhraseWords(`
  给我 帮我 请 麻烦 替我 帮忙 直接 现在 还是 只是 只 就 再 改 返回 之前 先前 此前 起初 最初
  回到 回头看 换回 切回 回 刚才 刚刚 刚列过 列出的 刚列的 列表 菜单 清单 单子 功能 选项 序号 编号
  对应 页面 那一页 那页 一组 那组 那一组 这一组 那份 这份 那一份 那张 这张 盲拧训练 盲拧 对战计时
  把 你 上面 原来 原先 原 中 里面 里 的 这次 进去看看 看看 那个 那一项 它 我 吧 也 从
`);
/** Resolve the action independently of its position before or after the index. */
export function assistantMenuSelection(question:string) {
  let text=question.normalize('NFKC').trim();
  if (text.length>180) return;
  const digit='[1-9]\\d?|十[一二三四五六七八九]?|[一二两三四五六七八九]';
  const number=new RegExp('(?:排)?第('+digit+')(?:项|个|条|的)|(?:序号|编号)('+digit+')|('+digit+')号|(排?最后(?:的)?(?:那一项|一项|一个))','u').exec(text);
  if (!number) return;
  text=text.replace(number[0],'');
  const link=/只(?:给|发|要)|(?:发|给).{0,6}(?:地址|网址|链接)|是什么入口/u.test(text) && /链接|网址|地址|入口/u.test(text);
  const open=/打开|点开|点进去|带我进去|直接开|这次开|进去|进|改开/u.test(text);
  if (!link && !open) return;
  text=text.replace(/不用开|不用跳转|不要跳转/gu, m=>link?'':m)
    .replace(/是什么入口|链接|网址|地址|打开|改开|直接开|这次开|点开|点进去|带我进去|进去|进|发|给/gu,'');
  if (!menuPointerWords(text)) return;
  const raw=number[1] ?? number[2] ?? number[3];
  const numerals='零一二三四五六七八九';
  const index=!raw ? -1 : /^\d+$/u.test(raw)?Number(raw):raw.startsWith('十')?10+numerals.indexOf(raw.slice(1)):numerals.indexOf(raw.replace('两','二'));
  return {index,mode:link?'link' as const:'open' as const};
}
// Resolve only training tools whose complete noun phrase is unambiguous.
// Both the server and the chat client use the same explicit-open decision.
const practiceDestinations: Array<[string,RegExp]> = [
  ['/sq1/cs/name/train', /(?:单层)?形状(?:命名|名字|名称)|shape nam(?:e|ing)/i],
  ['/alg/sq1/train', /(?:上下层)?形状组合|shape pair/i],
  ['/alg/sq1/algorithm-trainer', /(?:方一|sq[ -]?1|square[ -]?1)\s*的?(?:公式(?:练习|训练)|练公式)|square[ -]?1 algorithm train(?:er|ing)?/i],
  ['/alg/sq1/parity-game', /(?:方一|sq[ -]?1|square[ -]?1)\s*的?(?:奇偶(?:小?游戏)|parity game)|parity game(?: link)? for square[ -]?1/i],
  ['/alg/skewb-trainer', /(?:skewb|斜转)\s*(?:技巧|专项|练习|训练)/i],
  ['/xcross_trainer', /拓展十字|扩展十字|x[ -]?cross/i],
  ['/cross_trainer', /(?:三阶|底层|普通)?十字|cross trainer/i],
];
const practiceNavigationWords=assistantPhraseWords(`
 方一 sq1 square-1 有没有 专练 单层 形状 名字 名称 的 地方 哪里 在 哪儿 哪 训练器 训练 练习 游戏 小
 站内 上下层 组合 工具 页面 页 直达 地址 网址 入口 链接 跳转 只要 发 给 我 替 帮 把 让 请 个 有 也
 项 又 只 先 不用 不要 别 打开 不 跳 它 这次 直接 想 换成 改成 再 收藏 就 行 好 啊 吗 呢 下 一下 还 自己 点
 刚才 刚 那 那个 这个 这 上面 说 你 去 到 带 进 进入 进去 来 可以 了 现在 就是 吧 成 对 还是 练
 看 命名 暂时 方才 贴 个 贴下 麻烦 改 主意 好了 上条 上一条 什么 用 哪个 换 一个 过去 跳过去 点开 点进 开 找 是 先发 不用 过来 的那个 能
 决定 那一页 后面那个 sq-1 告诉 下一条 器 也发 后发 后面 最近 最后 上次 发来 发给 发的 接着 下一条 接下来 这会儿 仍然 收着 然后 拿到 目标 发下 新的 最后给的 暂时 过 自动 先别 再贴 后来 发过 打开它
 next i'd like a regular time this the more recent of those two last reply your in could taking there
 actually only please one without opening it take can i find where is the square-1 just send its link now shape naming trainer for me that game you linked go ahead and open to
`);
export function isAssistantPracticeDestination(href:string, reference:string) {
  if (!practiceDestinations.some(([path])=>path===href)) return false;
  if (/游戏|\bgame\b/i.test(reference)) return href==='/alg/sq1/parity-game';
  if (/命名|\bnaming\b/i.test(reference)) return href==='/sq1/cs/name/train';
  if (/组合/.test(reference)) return href==='/alg/sq1/train';
  return true;
}
export function assistantPracticeNavigation(question:string) {
  const q=question.normalize('NFKC').trim().toLowerCase();
  if(q.length>110)return;
  const link=/链接|入口|地址|网址|在哪|哪里|(?:发|贴).{0,6}(?:一下|给我)|where is|\blink\b/.test(q);
  const denyOpen=/(?:先?别|不(?:要|用|想|必|能)?)\s*(?:替我|帮我|直接)?(?:跳|开|打开|带我|进)|without (?:opening|taking)|(?:别|不要)自动(?:进|跳)|\b(?:don't|do not) (?:open|take me)\b/.test(q)
    || q.replace(/不用我自己点/g, '').includes('自己点');
  const locates=/哪(?:里|儿)?(?:能|可以)?打开|在哪|哪里|where (?:is|can)|只(?:要|给|发)|just (?:send|link)\b/i.test(q);
  const open=!locates && !denyOpen && /打开|带我(?:去|进)|(?:请|直接)进(?:去|入)|直接去|(?:帮我|那就)进|直接进|(?:^|请)开一下|直接点开|(?:直接|替我|帮我)开|^开(?:后面|刚才|那个)|跳到|直接进去|直接把我带过|帮我点进|替我跳过|\btake me to\b|\bopen\b/.test(q);
  if(!link && !open)return;
  // An extended or pseudo cross is not an additional plain-cross destination.
  const plainCrossText=q.replace(/(?:拓展|扩展|伪)十字|x[ -]?cross/g, ' ');
  const matches=practiceDestinations.filter(([path,re])=>re.test(path==='/cross_trainer' ? plainCrossText : q));
  if(matches.length>1)return;
  const target=matches[0];
  const remainder=(target?q.replace(target[1],''):q).replace(/[.,!?，。！？]/g,' ');
  if(!practiceNavigationWords(remainder))return;
  const previous=!target && open && /刚|方才|上条|上一条|上面|那个|这个|后发|后面|最后|刚发|that|more recent|last reply|you (?:just )?linked/.test(q);
  if(!target && !previous)return;
  return {href:target?.[0],previous,mode:open?'open' as const:'link' as const};
}

export function assistantOpenTarget(question:string):string|undefined {
  const text=question.normalize('NFKC').trim().replace(/[。.！!？?]+$/u,'').trim();
  const practice=assistantPracticeNavigation(text);
  if(practice)return practice.mode==='open' ? practice.href ?? text : undefined;
  const selectionIntent=assistantMenuSelection(text);
  if (selectionIntent) return selectionIntent.mode==='open' ? (selectionIntent.index<0?'最后一项':'第'+selectionIntent.index+'项') : undefined;
  const redirect=/^(?:现在)?(?:请|帮我)?(?:直接)?(?:带我到|切到)([^,。?!]+)$|^(?:改成|换成)([^,。?!]+),直接过去$/u.exec(text);
  if (redirect && !/[不别没“”「」]|如果|是否|怎么|解释/u.test(text)) return redirect[1] ?? redirect[2];
  // Match a numbered selection only when the visitor explicitly requests opening it.
  const menuChoice=/^(?:回到|从|原来|刚才|我要|现在|你|请|麻烦|帮我|打开|进去|进|上面|刚列的|列表里|那份|那张|原|菜单|清单|盲拧|对战计时|的|也|改开|,|\s)*(第(?:\d{1,2}|十[一二三四五六七八九]?|[一二两三四五六七八九])(?:项|个))(?:也?帮我打开|,打开它)?$/u.exec(text);
  if (menuChoice && /打开|进去|改开|进第/u.test(text)) return menuChoice[1];
  const explicitChoice=/^(?:你列的|请打开你刚列的)?(第(?:\d{1,2}|十[一二三四五六七八九]?|[一二两三四五六七八九])(?:项|个))(?:吧?,(?:帮我打开吧?|带我进去))?$/u.exec(text);
  if (explicitChoice && /打开|带我进去/u.test(text)) return explicitChoice[1];
  const selection=/^(?:我点|我决定用|我选|我要)(第(?:\d{1,2}|十[一二三四五六七八九]?|[一二两三四五六七八九])(?:项|个)),(?:帮我进去|直接进去|帮我打开|打开吧?)$/u.exec(text);
  if (selection) return selection[1];
  const ordinal=/^(?:麻烦)?(?:就打开你列的|选)(第(?:\d{1,2}|十[一二三四五六七八九]?|[一二两三四五六七八九]))(?:项|种|个)(?:进去|,替我打开|吧)?$/u.exec(text);
  if (ordinal) return ordinal[1]+'项';
  const namedCommand=/^([^,。;!?]{1,55}),\s*(?:请|帮我)?(?:直接打开|带我进去|点进去|直接进去吧?)$/u.exec(text);
  if (namedCommand && !/[“「『"'不别没]|假如|是否|怎么|解释|问/u.test(namedCommand[1])) return namedCommand[1].replace(/^(?:这次)?换成|^改(?=在线)/u,'');
  const spoken=text.replace(/^这次要(?=直接打开)/u,'').replace(/^现在去(.+?),帮我直接打开$/u,'打开$1').replace(/^(?:现在)?帮我开(?=(?:双人|两人|三人|四人|联机对战|普通)计时器?$)/u,'打开')
    .replace(/^(?:帮我进(?!入|行)|进一下|那就去)/u,'打开')
    .replace(/^(?:换成|改用)([^,]+),帮我打开它$/u,'打开$1')
    .replace(/^可以(?:帮我打开|带我进)(.+)吗$/u,'打开$1')
    .replace(/^(?:帮忙打开|替我进入|麻烦进一下|去一下)/u,'打开').replace(/^现在就带我去/u,'带我去')
    .replace(/(?:好了|给我)$/u,'').replace(/^(?:那就|现在)(?=带我去)/u,'')
    .replace(/^(?:请直接去|带我直接去)/u,'带我去').replace(/^现在请(?=进入|打开)/u,'请').replace(/^替我(?=打开)/u,'帮我').replace(/用一下(?=吧?$)/u,'').replace(/^(?:好|好的)[,，]\s*/u,'').replace(/^我现在要(?=进入|打开)/u,'').replace(/^就进(?=第)/u,'进入').replace(/^(?:我(?:想|选|要)|那就|现在|就)(?=打开)/u,'')
    .replace(/^可以(带我去.+)吗$/u,'$1').replace(/吧$/u,'')
    .replace(/^我(?:选|要)(第(?:\d{1,2}|十[一二三四五六七八九]?|[一二两三四五六七八九])(?:个|项))(?:,|，)(?:直接进去|帮我打开)$/u,'打开$1');
  const command=/^(?:请(?:帮我)?|麻烦(?:你)?(?:帮我)?|帮我)?(?:直接)?(?:带我去|带我进入|跳转到|前往|打开|进入|开一下|进(?=第))\s*(.+)$|^(?:please )?(?:open|take me to|go to) (.+)$/i;
  const direct=command.exec(spoken);
  if (direct) return direct[1] ?? direct[2];

  // A first-person setup can precede a separate request. Speech transcripts
  // often omit the comma; require an explicit addressee at that boundary.
  const trailing=/^(?:这次)?((?:我?想|我要)[^，,。；;！？!?]{1,60})[，,。；;]\s*(?:请|帮我)?(?:直接)?(?:带我去|带我过去|帮我打开)$/u.exec(text);
  if (trailing && !/[“”「」『』"'‘’]|不要|别|如果|假如|怎么|解释|说|翻译/.test(trailing[1])) return trailing[1].replace(/^我?想(?:要)?|^我要/u,'');
  const scene=/^((?:想|我想|我要|我在|我和|我跟|我俩|我们)[^，,。；;！？!?]{1,80}?)(?:[，,。；;]\s*|(?=请帮我|帮我|麻烦你))(.+)$/u.exec(text);
  if (!scene || /[“”「」『』"'‘’]|不|别|没|假如|如果|要是|是否|知道|了解|问|怎么|如何|为什么|举例|解释|说|告诉|让|以为|教|翻译|引用|这句话|这句指令|听到|写下/.test(scene[1])) return;
  return command.exec(scene[2])?.[1];
}
export interface AssistantAnswer {
  navigation?: 'choose' | 'link' | 'open';
  answer: string; sources: AssistantSource[]; artifacts?: AssistantArtifact[];
  /** Verified destinations selected from site catalogs or public data adapters. */
  actions?: Array<{ id: string; title: string; href: string }>;
}
export interface AssistantMessage { role: 'user' | 'assistant'; content: string; images?: AssistantImage[] }
/** Immutable browser snapshot. It is user-provided context, never verified evidence. */
export interface AssistantReference {
  messageId: string;
  messageVersion: number;
  role: 'user' | 'assistant';
  selectedText: string;
  sourceStatus: 'complete' | 'partial' | 'stopped';
}
export const SITE_ASSISTANT_REFERENCE_MAX_LENGTH = 12000;
export type AssistantRunState = 'running' | 'stopping' | 'completed' | 'cancelled' | 'error' | 'interrupted';
/** Keep recent complete turns within a bounded context, without summarizing away user meaning. */
export function boundAssistantHistory(history: AssistantMessage[]): AssistantMessage[] {
  const recent = history.slice(-10);
  let size = recent.reduce((sum, message) => sum + message.content.length, 0);
  while (recent.length && size > 40_000) size -= recent.shift()!.content.length;
  if (recent[0]?.role === 'assistant') recent.shift();
  return recent;
}

export type AssistantStatus = { phase: 'planning' | 'querying' | 'writing'; tool?: string };
export interface AssistantProgressScope {
  event?: (typeof WCA_EVENT_ORDER)[number];
  from?: string;
  to?: string;
}

/** Only public event IDs and valid calendar bounds are displayed as query scope. */
export function assistantProgressScope(value:unknown):AssistantProgressScope|undefined {
  if (!value || typeof value!=='object') return;
  const {event,from,to}=value as {event?:unknown;from?:unknown;to?:unknown};
  const publicEvent=WCA_EVENT_ORDER.find(id=>id===event);
  const range=typeof from==='string' && typeof to==='string' && from<=to && isValidIsoDate(from) && isValidIsoDate(to) ? {from,to} : undefined;
  if (publicEvent || range) return {...(publicEvent?{event:publicEvent}:{}),...range};
}

/** Execution metadata only: never provider reasoning, tool arguments or draft answers. */
export interface AssistantProgress {
  retryAt?: number;
  reused?: boolean;
  id: number;
  phase: 'model' | 'review' | 'tool';
  activity?: 'plan' | 'write';
  state: 'running' | 'complete' | 'partial' | 'error';
  tool?: string;
  scope?: AssistantProgressScope;
  elapsedMs: number;
  durationMs?: number;
  sourceCount?: number;
}
/** Browser-reported durations from submission, separate from server measurements. */
export interface AssistantBrowserTiming {
  firstProgressMs?: number;
  firstAnswerMs?: number;
  firstVisibleAnswerMs?: number;
  responseMs: number;
  visibleMs: number;
  renderDelayMs: number;
  wasHidden: boolean;
  transport: 'sse' | 'json';
}
export type AssistantStreamEvent =
  | { type: 'cancelled' }
  | { type: 'status'; status: AssistantStatus }
  | { type: 'progress'; progress: AssistantProgress }
  | { type: 'answer'; answer: string; sources: AssistantSource[]; artifacts?: AssistantArtifact[] }
  | { type: 'done'; result: AssistantAnswer }
  | { type: 'error'; error: AssistantErrorCode };

/** Bounded SSE reader shared by the provider adapter and the browser client. */
export async function* readAssistantEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '', size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      size += value?.byteLength ?? 0;
      if (size > 8_000_000) throw new Error('assistant stream too large');
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      // Normalize CRLF only once a complete line has arrived (CR can split chunks).
      let boundary: RegExpExecArray | null;
      while ((boundary = /\r?\n\r?\n/.exec(buffer))) {
        const frame = buffer.slice(0, boundary.index);
        buffer = buffer.slice(boundary.index + boundary[0].length);
        const data = frame.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).replace(/^ /, '')).join('\n');
        if (data) yield data;
      }
      if (done) break;
    }
  } finally { await reader.cancel(); reader.releaseLock(); }
}

export { assistantTableProse, assistantAnswerText, assistantAnswerHistory, assistantSpokenText } from './site_assistant_export';

export const ASSISTANT_ERROR_TEXT: Record<AssistantErrorCode, { zh: string; en: string }> = {
  conversation_full: {zh:'本会话已达到消息上限，请新建会话。',en:'This chat has reached its message limit. Start a new chat.'},
  steering_full: {zh:'当前任务的补充内容已达上限，请改为加入队列。',en:'This task has reached its update limit. Add your message to the queue instead.'},
  provider_unavailable: { zh: '所选模型暂不可用，请切换到阿里云。', en: 'The selected provider is unavailable. Please switch to Alibaba Cloud.' },
  provider_region_unavailable: { zh: '当前网络暂时无法使用 GPT，请选择其他可用模型后重新发送。', en: 'GPT is unavailable on this network. Choose another available model and send again.' },
  analysis_context_limit: { zh: '这次分析需要处理的资料超过了模型上限。可以指定要比较的项目或时间范围，再继续查询。', en: 'The material for this analysis exceeds the model limit. Specify the events or time period to compare and try again.' },
  request_too_large: { zh: '内容超过发送上限。请缩小图片或缩短本条消息后重试。', en: 'This message exceeds the sending limit. Reduce image sizes or shorten this message and retry.' },
  invalid_image: { zh: '图片无法发送。请使用 JPG、PNG 或 WebP，每次最多 3 张，并尝试缩小图片。', en: 'Images could not be sent. Use up to 3 JPG, PNG or WebP images and try reducing their size.' },
  vision_unavailable: { zh: '图片识别暂时不可用，请稍后重试。', en: 'Image understanding is temporarily unavailable. Please try again later.' },
  login_required: { zh: '请先登录并绑定 WCA 账号，再使用 AI 问答。普通搜索仍可使用。', en: 'Sign in and link your WCA account to use AI. Regular search is still available.' },
  wca_link_required: { zh: '请在账号页绑定 WCA 账号，再使用 AI 问答。普通搜索仍可使用。', en: 'Link your WCA account on the account page to use AI. Regular search is still available.' },
  account_forbidden: { zh: '当前账号无法使用 AI 问答。', en: 'AI questions are unavailable for this account.' },
  daily_limit: { zh: `全站今日 ${SITE_ASSISTANT_DAILY_LIMIT} 次提问额度已用完，北京时间零点恢复。`, en: `The site’s daily allowance of ${SITE_ASSISTANT_DAILY_LIMIT} questions is used up. It resets at midnight Beijing time (UTC+8).` },
  busy: { zh: '当前提问较多，请稍后重试。', en: 'Too many requests right now. Please try again shortly.' },
  verification_required: { zh: '访问验证已失效，请完成验证后重新提问。', en: 'Access verification is required. Complete verification, then ask again.' },
  source_verification_required: { zh: '资料来源要求验证或拒绝访问，暂时无法读取。请稍后重试。', en: 'A source requires verification or has denied access. Please try again later.' },
  timeout: { zh: '这次查询超时了，请稍后重试。', en: 'This query timed out. Please try again shortly.' },
  network: { zh: '连接中断，请检查网络后重试。', en: 'The connection was interrupted. Check your network and retry.' },
  model_unavailable: { zh: '模型服务暂时无法回答，请稍后重试。', en: 'The model service is temporarily unavailable. Please try again later.' },
  model_output_invalid: { zh: '回答生成未完成，请重试。', en: 'The answer could not be completed. Please try again.' },
  model_rate_limited: { zh: '模型服务当前请求较多，请稍后重试。', en: 'The model service is receiving too many requests. Please try again shortly.' },
  source_unavailable: { zh: '查询资料时发生错误，请稍后重试。', en: 'A data source could not be read. Please try again later.' },
  unavailable: { zh: '问答服务暂时不可用，请稍后重试。', en: 'The assistant is temporarily unavailable. Please try again later.' },
};

/** Owner-only durable inbox. Tool checkpoints never leave the server. */
export type AssistantDeliveryMode = 'steer' | 'queue';
export interface AssistantDurableInput {
  question: string; lang: 'zh'|'en'; thinking: AssistantThinkingMode; provider: AssistantProvider;
  timeZone: string; images?: AssistantImage[]; references?: AssistantReference[];
  history: AssistantMessage[];
}
export interface AssistantQueuedMessage {
  id: string; sequence: number; targetId?: string; mode: AssistantDeliveryMode;
  state: 'queued'|'running'|'applied'|'completed'|'stopped'|'error';
  input: AssistantDurableInput; answer?: AssistantAnswer; progress: AssistantProgress[];
  error?: AssistantErrorCode; requestId?: string; attempts: number; createdAt: number; updatedAt: number;
}
export interface AssistantQueueSnapshot {
  conversationId: string; revision:number; paused: boolean; activeId?: string; recovering: boolean;
  messages: AssistantQueuedMessage[];
}
