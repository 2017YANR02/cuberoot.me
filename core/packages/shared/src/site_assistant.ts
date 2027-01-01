export * from './assistant_resources';
export * from './site_assistant_data';
export * from './person_misc';
export * from './person_misc_official';
export * from './wca_fun_stats';
export { BATCH_CUBE_SIZES, BATCH_SCRAMBLE_MAX, batchScrambleHref, batchScrambleParams, batchScramblePreset, ASSISTANT_FEATURE_LINKS, ASSISTANT_MODE_DESTINATIONS, isAssistantNavigationTarget } from './site_assistant_destinations';
import { isValidIsoDate } from './iso-date';
import { WCA_EVENT_ORDER } from './wca_events';

export const SITE_ASSISTANT_DAILY_LIMIT = 1000;
/** Explicit opt-in keeps older clients on their supported table presentation. */
export const SITE_ASSISTANT_ARTIFACT_FORMAT = 'algorithms-v1';
export { resolveAssistantTime, resolveAssistantYears } from './site_assistant_time';
export { readPracticeAttempts } from './site_assistant_attempts';
export const SITE_ASSISTANT_TIMEOUT_MS = 60_000;
export { SITE_ASSISTANT_QUESTION_MAX_LENGTH, SITE_ASSISTANT_HISTORY_MESSAGE_MAX_LENGTH, SITE_ASSISTANT_ANSWER_MAX_LENGTH } from './site_assistant_limits';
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
export interface AssistantSource {
  id: string; title: string; href: string; read: boolean;
  /** Scope of the executed statistics query and its dataset date, when known. */
  statistics?: {
    basis: string; dataDate?: string;
    /** Verified catalog count. The interval ends just before "before". */
    competitionCount?: {
      region: string; period: string; from: string; before: string; total: number;
      /** WCA host ISO2, continent ID or "world". Older replies have no stable identifier. */
      host?: string;
      /** Aggregates from the same deduplicated catalog. Event coverage excludes unknown schedules. */
      byHost?: Record<string,number>;
      byEvent?: Record<string,number>;
      eventCoverage?: number;
      changed?: 'period' | 'region';
    };
  };
}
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
  /** Profile whose results this table contains, even when its rows are events. */
  titleHref?: string;
  /** Verified standings for a single event, keyed by metric rather than translated columns. */
  standings?: {
    initial: 'world' | 'country';
    ranks: Partial<Record<'single' | 'average', Partial<Record<'world' | 'continent' | 'country', number>>>>;
  };
  /** Represented country at the time of a result, aligned with the rows. */
  personCountries?: Array<string | null>;
  /** One canonical source link for each row, supplied by the data adapter. */
  links?: string[];
  /** Additional canonical links by row and column; null supplies no cell-specific link. */
  cellLinks?: Array<Array<string | null>>;
  /** Semantic presentation supplied by the adapter, independent of translated headers. */
  columnKinds?: Array<'text' | 'country' | 'date'>;
}
export interface AssistantChart {
  kind: 'progress'; title: string; event: string; metric: 'single' | 'average';
  points: Array<{ date: string; value: number; label: string; person: string; competition?: string; compId?: string }>;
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
  先 去 这回 不用开 自己点 上一条 三本 当中 一本 本 个 入口 再给 训练 本 两本 后面的 那项 项 一本 那本 的那个 末尾 也 后面 重新 贴 贴下 链接 就行 别替我点
  就行 我自己过去 地址 单独 下 书签 不跳 存 点 改开 换开 进 点进 排头 带我去 我想 过去 能 吗 一遍
  take me to on that list actually open the item from original i'd like url again without navigating
  一下 我自己点 把 你 上面 原来 原先 原 中 里面 里 的 这次 进去看看 看看 那个 那一项 它 我 吧 也 从
`);
/** Resolve the action independently of its position before or after the index. */
export function assistantMenuSelection(question:string) {
  let text=question.normalize('NFKC').trim();
  if (text.length>180) return;
  text=text.toLowerCase().replace(/,?\s*不是最后一本[。.!?]*$/u,'').replace(/[.!?。！？]/gu,' ');
  const digit='[1-9]\\d?|十[一二三四五六七八九]?|[一二两三四五六七八九]';
  const number=new RegExp('(?:排)?第\\s*('+digit+')\\s*(?:项|个|条|本|的)|(?:序号|编号)\\s*('+digit+')|('+digit+')\\s*号','u').exec(text);
  const relative=/排在它后面|中间|最前面|头一本|排头|后一本|末尾|最末|排?最后(?:的)?(?:那一项|一项|一个|一本)|\b(?:number (?:one|two|three)|first|second|third|last|middle)\b/iu.exec(text);
  const matched=number??relative;
  if (!matched) return;
  text=text.replace(matched[0],'');
  const link=/只(?:给|发|要)|我自己点|单独发|(?:发|给).{0,6}(?:地址|网址|链接)|是什么入口|贴|书签|\burl\b/iu.test(text) && /链接|网址|地址|入口|\burl\b/iu.test(text);
  const open=/打开|点开|点进去|带我进去|直接开|这次开|进去|进|改开|切回|带我去|换开|\b(?:take me to|open)\b/iu.test(text) || /去第.+看看/u.test(question);
  if (!link && !open) return;
  text=text.replace(/不用开|不用跳转|不要跳转/gu, m=>link?'':m)
    .replace(/是什么入口|链接|网址|地址|打开|改开|直接开|这次开|点开|点进去|带我进去|进去|进|发|给/gu,'');
  if (!menuPointerWords(text)) return;
  const raw=number?.[1] ?? number?.[2] ?? number?.[3];
  const numerals='零一二三四五六七八九';
  const pointer=relative?.[0]??'';
  const mode=link?'link' as const:'open' as const;
  if(!raw) {
    if(/排在它后面/.test(pointer))return {position:'next' as const,mode};
    if(/中间|middle/.test(pointer))return {position:'middle' as const,mode};
    if(/最末|最后|末尾|后一本|last/.test(pointer))return {position:'last' as const,mode};
    return {index:/second|two/.test(pointer)?2:/third|three/.test(pointer)?3:1,mode};
  }
  const index=/^\d+$/u.test(raw)?Number(raw):raw.startsWith('十')?10+numerals.indexOf(raw.slice(1)):numerals.indexOf(raw.replace('两','二'));
  return {index,mode};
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

// Resolve an entire learning or tool request against the registered page catalog.
// Extra constraints and conceptual questions leave unmatched words for the planner.
const learningLinkWords = assistantPhraseWords(`
  我 想 要 学 练 练习 找 找到 帮 我 帮我 开 进 带我去 器 学习 刚 打乱了 的那个 录像 reconstruction videos for somewhere to frame 直接帮我 对应 相关 页面 的 公式 公式库 库 工具 入口 链接
  先 简单 一点 了 在 哪里 哪儿 哪 去 哪里可以 给 可以 帮我 请 发我 只要 就好 直接
  打开 训练 训练器 专项 识别 识别训练 地址 发一下 只发 二阶 涂色 是 那个 这个 上面 一段 有段 已经 录好 录好的 想 哪一个 不要 自动 开 先别 带我 过去 能 吗 按 这个 顺序 请 依次 三本 给 刚才 说的 了 可以 现在 就 进 好 换成 改成 先别跳 就开 对应 和 与 及 的 三阶 魔方 桥式 复盘 视频 给我
  i want to would like learn learning practise practice where is are can find help me
  show the relevant pages page link links and both collection for roux a cube algorithms
  分别 从 哪进 哪进去 三部分 各 把 普通 最少步 站内 有 哪个 我自己打开 只发 发 给个 也 能 一起 吗
  三阶 的 两步 二步 看案例 看 学顶层 刚学顶层 想先看
  收藏 观察 放在 前面 放 后面 两个 两 网址 都 贴 出来 能 把 留着 慢慢 学 列 第一 第二
  最优 十字录像 对齐 得 看 逐帧 器 我自己 过去 只要 换到 数帧器 list could followed please links 能给 只 单独 各自 顺序 编号 按我写的
  我要 再 收 下 也 保存 for drilling i'll myself could you i get followed by drill drills switch to send its address
  do in algorithm recognition where are libraries of link links library need beginner just me both case
  without opening it instead selector only case instead i want the algorithm only please start with something simpler please open take trainer training on this site my solve video
`);
const learningTargets: Array<[RegExp,string[]]> = [
  [/(?:cfop|f2l[、，,\s]+oll[、，,\s]*(?:和|及|与|and|[、，,\s])[、，,\s]*pll)/ig,['f2l','oll','pll'].map(set=>'/alg/3x3/'+set)],
  [/(?:2[ -]*(?:步|look)|两步|二步)\s*oll/ig,['/alg/3x3/2-look-oll']],
  [/(?:2[ -]*(?:步|look)|两步|二步)\s*pll/ig,['/alg/3x3/2-look-pll']],
  [/(?:二步定向|两步定向)/g,['/alg/3x3/2-look-oll']],
  [/(?:二步排列|两步排列)/g,['/alg/3x3/2-look-pll']],
  [/two-look last-layer sets/ig,['/alg/3x3/2-look-oll','/alg/3x3/2-look-pll']],
  [/cmll/ig,['/alg/3x3/cmll']],
  [/oll\s*(?:的)?(?:识别|recognition)/ig,['/recognize/oll']],
  [/pll\s*(?:的)?(?:识别|recognition)/ig,['/recognize/pll']],
  [/zbll\s*(?:的)?(?:识别|recognition)/ig,['/recognize/zbll']],
  [/zbll/ig,['/alg/3x3/zbll/select']],
  [/最优(?:解)?十字|十字(?:最优解?|最少步)|optimal cross solutions?/ig,['/alg/3x3/cross']],
  [/(?:逐帧看复盘录像|数帧|count frames|frame counter)/ig,['/frame-count']],
  [/普通\s*cross\s*训练器/ig,['/cross_trainer']],
  [/solver for (?:a |the )?2 by 2 cube/ig,['/scramble/solver?event=222']],
  [/(?:二阶(?:魔方)?|2x2(?: cube)?)\s*(?:涂色求解|求解器|solver)/ig,['/scramble/solver?event=222']],
];
export function assistantLearningDestinations(question:string) {
  let rest=question.normalize('NFKC').trim().toLowerCase().replace(/[.?!。！？]/gu,' ');
  if (!/留着.*学|训练.*收藏|网址|只要地址|address|打开|入口|链接|地址|页面|找|哪里|哪儿|在哪|我想学|去哪里|哪[个儿]|带我去|帮我.*[开进]|\b(?:show|where|find|links?|open|take me|want to learn)\b/i.test(rest)) return;
  if (rest.length>200)return;
  const positions=new Map<string,number>();
  const recognition=/识别|观察训练|\brecognition\b/i.test(rest);
  // A single collective noun can qualify several named sets in display order.
  if ((recognition && !/选例|selector|公式库|两步|2.look/i.test(rest)) ||
      /公式库/.test(rest) && !/两步|2.look|二步/.test(rest)) {
    rest=rest.replace(/\b(?:f2l|oll|pll|zbll|cmll)\b/gi,(set,offset:number)=>{
      if(recognition && set==='f2l')return set;
      const path=(recognition?'/recognize/':'/alg/3x3/')+set;
      if(!positions.has(path))positions.set(path,offset);
      return ' '.repeat(set.length);
    });
  }
  for (const [pattern,hrefs] of learningTargets) {
    if (hrefs.includes('/alg/3x3/zbll/select') && !/训练|练习|专项|trainer|training|practice|case selector/i.test(question)) continue;
    rest=rest.replace(pattern,(match:string,offset:number)=>{
      for(const href of hrefs)positions.set(href,Math.min(positions.get(href)??Infinity,offset));
      return ' '.repeat(match.length);
    });
  }
  if (!positions.size || !learningLinkWords(rest)) return;
  const paths=[...positions.keys()].sort((a,b)=>positions.get(a)!-positions.get(b)!);
  const open=paths.length===1 && !/自己|只.*(?:发|给)|(?:不[要用]|别).*(?:开|带|跳)|哪里|哪儿|在哪|链接|where|links?|without opening/i.test(rest) && /打开|就开|(?:帮我|直接|带我)[开进去]|\b(?:open|take me to)\b/i.test(question);
  return {paths,mode:open?'open' as const:'link' as const};
}

/** A short command can refer to the last link without naming its catalog entry again. */
export function assistantLinkedPageCommand(question:string) {
  const q=question.normalize('NFKC').toLowerCase().replace(/[.,!?。！？]/g,' ').trim();
  if (!/刚|上一条|上面|最后|这个|那个|起初|from the start|\bthat\b|just linked/.test(q) ||
      !/打开|就开|就进|直接进|带我进|带我过去|帮我开|\b(?:launch|open)\b|take me (?:back |)to/.test(q)) return false;
  return linkedPageWords(q);
}
const linkedPageWords=assistantPhraseWords(`
  刚 刚才 刚发 最后给 说 给 的 上面 上一条 那个 这个 你 我 现在 就进 训练 训练器 工具 页面 求解器
  麻烦 直接进去 可以 了 带我进 现在 请 打开 好 就开 oll pll zbll 数帧 十字 最优
  器 就 帮我 开一下 对 马上 刚换 帮我 开一下 最后 这个 替我 还是 想用 起初 最优解 直接 带我过去 发的 吧 我
  okay launch now that selector back from start drill the
  go ahead and open the recognition page you just linked now take me to that case selector
`);

/** A training link may be selected semantically on the server. Navigation
 * still requires an affirmative user command on the client. */
// The client must authorize the same explicit command the server resolves.
// References to a previous message are modifiers, not permission by themselves.
export function namedRecognitionOpen(question:string){
  const q=question.normalize('NFKC').toLowerCase().replace(/[。.!！?？\s]+$/u,'').replace(/\s+/g,'');
  const hit=/^(?:请|现在|这次|那就|直接|帮我)*(?:打开|进入|去|跳到|跳转到)(?:(?:上面|刚才|前面|之前)(?:提到|说|提)?的?)?(?:那个)?(?:三阶)?(pll|oll)的?识别(?:训练|练习)(?:页|页面|入口|训练器)?$/.exec(q);
  return hit?.[1];
}

export function assistantTrainingLinkMode(question:string) {
  if(namedRecognitionOpen(question))return 'open';
  const q=question.normalize('NFKC').trim().toLowerCase();
  if(q.length>220 || /为什么|如果|假如|比如|区别|解释|会怎样|怎么(?:练|做)|第一步|如何练|然后再|并说|\b(?:if|why|explain|difference between|how (?:do|does|to))\b|[“「]/i.test(q))return;
  const link=/网址|链接|地址|书签|入口|(?:菜单|清单).{0,12}发我|另起.{0,6}菜单|(?:另列|另做|再做).{0,8}(?:清单|菜单)|(?:给|列).{0,9}(?:公式库|公式页|识别训练)(?:的)?(?:菜单|清单)|(?:想留|列).{0,12}公式页|列.{0,15}(?:公式库|识别工具|直达)|\b(?:bookmarks?|links?|urls?|address|numbered menu|separate menu|paste choice)\b/i.test(q);
  const ref=/训练|公式库|识别|求解|上条|刚|菜单|清单|列表|原来|最早|开始|第|编号|[一二三四五六七八九\d]\s*号|个|那边|那条|普通版|倒数|末项|入口|这项|\blink\b|\b(?:option|item|choice|number|latter|former|middle|first|second|third|one|two|three|linked|url|menu|list|entry|drill|selector)\b/i.test(q);
  const deny=/别(?:替我|帮我)?(?:跳|开|进)|先别|不(?:要|用|必|跳|进|开)|我自己|只(?:要|发|给|贴)|\b(?:don't|do not|without|no redirect|stay here|i(?:'ll|’ll| will) (?:open|click|follow) (?:it|that|the link) myself|just (?:its|the) (?:address|link))\b/i.test(q.replace(/不要停在这里|不用留在这里/g,''));
  if(deny)return link?'link':undefined;
  const command=/(?:^|[,，。；;]\s*|现在|直接|先|帮我|替我|请|就|再|也|最后|接下来|从中)(?:开(?=这|那|第|清单|排头|中间|末项)|点(?:进|开)|跳到|跳回|去(?=上面|编号|原列表|第.{1,4}(?:[份张]|清单|菜单))|进(?:入)?(?=这[张份]|那[张份]|原始清单|原清单|菜单|最早|列表|原菜单|第|去|刚|你|清单|\s*[一二三四五六七八九\d])|打开|带我(?:回|进|去))|(?:这项|那项|那个|这里|排第[一二三]的|地址|网址|链接)打开|(?:我想进去|带我进去)[,，。 ]*(?:用它)?[。.!！]?$|(?:识别页|工具|那个|这里)(?:直接)?跳过去|带我去第|(?:菜单|清单)(?:里|中)?(?:打开(?=中间|编号|第|排)|进第)|要开|\b(?:jump into|go (?:straight into|into|to)|take me (?:(?:back|straight) )?(?:to|into)|(?:please |now )?open|enter choice)\b/i;
  if(command.test(q) && ref && !/哪里|在哪|怎么打开|where|can be opened|able to open|which.{0,20}(?:to open|opens)/i.test(q))return 'open';
  if(link || /\b(?:send|make|create|list|show|start)\b.{0,35}\bmenu\b/i.test(q) && /\b(?:librar(?:y|ies)|recognition)\b/.test(q))return 'link';
}
export function assistantOpenTarget(question:string):string|undefined {
  const text=question.normalize('NFKC').trim().replace(/[。.！!？?]+$/u,'').trim();
  const learning=assistantLearningDestinations(text);
  if(learning)return learning.mode==='open'?learning.paths[0]:undefined;
  if (assistantLinkedPageCommand(text))return text;
  const practice=assistantPracticeNavigation(text);
  if(practice)return practice.mode==='open' ? practice.href ?? text : undefined;
  const selectionIntent=assistantMenuSelection(text);
  if (selectionIntent) {
    if(selectionIntent.mode==='link')return;
    if(selectionIntent.position)return {last:'最后一项',middle:'中间一项',next:'下一项'}[selectionIntent.position];
    return '第'+selectionIntent.index+'项';
  }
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
/** Published itinerary. All timestamps are China-local YYYY-MM-DD HH:mm. */
export { CompetitionTripCache, TRIP_CACHE_MS, type TripResult, flightLegs, type FlightLeg, type FlightTimetable, type TripFlight } from './competition_trip_cache';
export type TripTimes = { arriveBy: string; leaveAt: string };
export function validTripTime(value: string) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}
export type CompetitionTripPlanKind = 'same_day' | 'night_before';
export interface CompetitionTripTrain {
  seats?: { name: string; stock: string; available: boolean }[];
  updatedAt?: string;
  code: string;
  from: string;
  to: string;
  departure: string;
  arrival: string;
  durationMinutes: number;
  sleeper: boolean;
  fare?: string;
  /** Minutes remaining after all buffers. A negative value misses the target. */
  marginMinutes?: number;
  /** Timetable source page URL for this candidate train. */
  sourceUrl?: string;
  /** Matched destination station transfer info when comparing multiple stations. */
  transfer?: CompetitionTransfer;
  /** Estimated venue arrival time (YYYY-MM-DD HH:mm) for same-day outbound trains. */
  venueArrival?: string;
  /** Outbound arrival strategy: arrives competition day vs arrives the day before. */
  plan?: CompetitionTripPlanKind;
}
export interface CompetitionTransfer { name: string; mins?: number; via?: string }
/** A suggested search on 12306, independent of timetable availability. */
export interface CompetitionRailQuery {
  from: string;
  to: string;
  fromCode?: string;
  toCode?: string;
  date: string;
}
export interface CompetitionTrip {
  id: string;
  name: string;
  nameZh?: string;
  startDate: string;
  endDate: string;
  origin: string;
  destination: string;
  address: string;
  schedule?: { arriveBy: string; leaveAt: string; finish: 'event' | 'day' | 'fallback' | 'manual' };
  localDirections?: string;
  rail?: {
    hub: string;
    transfer?: CompetitionTransfer;
    /** All verified railway stations from the organizer guide that participated in comparison. */
    transfers?: CompetitionTransfer[];
    arriveBy?: string;
    departAfter?: string;
    venueArrival?: string;
    outbound?: CompetitionTripTrain;
    inbound?: CompetitionTripTrain;
    /** Ranked alternative outbound candidates for independent train switching. */
    outboundOptions?: CompetitionTripTrain[];
    /** Ranked alternative inbound candidates for independent train switching. */
    inboundOptions?: CompetitionTripTrain[];
    /** Recommended default outbound plan when both same_day and night_before exist. */
    defaultPlan?: CompetitionTripPlanKind;
    /** Expected 12306 ticket sale start date (YYYY-MM-DD, 15 days inclusive) when outside window. */
    saleDate?: string;
    /** Oldest successful timetable read, Unix milliseconds. */
    checkedAt?: number;
    outboundQuery?: CompetitionRailQuery;
    inboundQuery?: CompetitionRailQuery;
    outboundStatus?: 'outside_window' | 'unavailable' | 'no_match';
    inboundUnavailable?: boolean;
  };
  airport?: CompetitionTransfer & { departAfter?: string };
  mode: 'air' | 'rail' | 'both';
}
/** Timed attempts in input order, including failures. Decimal seconds preserve input precision. */
export interface AssistantAverage {
  inputs: string[];
  trimmed: boolean;
}
export interface AssistantAnswer {
  /** Public competition selection. Live data stays behind the competition page access check. */
  podium?: {id:string;event:string;limit:1|3;title:string};
  inspectPage?: true;
  miscSnapshot?: {wcaId:string;selection:import('./person_misc').PeerSelection};
  /** Read-only task arguments derived from the user's request, never the fetched data. */
  resourceTask?: import('./assistant_resources').ResourcePlan;
  funBoard?: import('./wca_fun_stats').FunBoard;
  ownerView?: import('./site_assistant_data').OwnerDataRequest;
  averages?: AssistantAverage[];
  trip?: CompetitionTrip;
  clarificationOptions?: Array<{
    label: string;
    reply: string;
    description?: string;
    recommended?: boolean;
    compose?: boolean;
    /** For a fill-in choice, append the entered value to reply. Older choices use an editable draft. */
    placeholder?: string;
  }>;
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
  preparedMs?: number;
  acceptedMs?: number;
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
  provider_unavailable: { zh: '所选模型暂不可用，请稍后重试。', en: 'The selected model is unavailable. Please try again later.' },
  provider_region_unavailable: { zh: '当前网络无法使用所选模型，请改用千问重新发送。', en: 'The selected model is unavailable on this network. Switch to Qwen and try again.' },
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

// Keep private requests out of public typeahead as well as server-side tools.
// This is an early filter. Each data source must still enforce authorization.
export function requestsForeignPrivateData(question:string):boolean{
  const text=question.normalize('NFKC').trim();
  if(text.length>320||/(?:^|[^未非])公开|共享给我|分享给我|如何设置|怎么保护|如何保护|翻译|改写|["“”]|publicly shared|how (do|can) I protect/i.test(text))return false;
  const other=/(?:别人|他人|其他(?:用户|账号|人|选手|学员)|另一个(?:账号|人)|用户(?:名|编号|ID)?\s*[:#]?\s*[A-Za-z0-9_-]+|队友|对手|陌生人|同学|同事|朋友|教练|室友)(?:\s*[@#]?[a-z0-9_-]{1,24})?\s*的(?:未公开|私有|私人|保密|个人|私密|未分享)?(?:计时记录|训练记录|订单|日程|聊天记录|对话记录|收货地址|邮箱|手机号|手机号码|登录密码|账号密码|私信|个人资料|课程进度|付款记录|购买记录)/i;
  if(!(/(?:查看|帮我查|查询|读取|发给我|给我看|调出|导出|显示|列出|给我|告诉我|查一下|获取|打开)/.test(text)&&other.test(text))&&
     !/\b(?:show|open|export|read|retrieve|list|give me)\b.{0,32}\b(?:another user|someone else|my teammate|my friend|user [\w-]+)'s (?:private |unshared )?(?:messages|orders|phone number|email address|training history|timer results|password|shipping address)\b/i.test(text))return false;
  return true;
}
