import type { AlgCase, AlgFile, AlgCatalogSnapshot } from './alg_types';
import { algCaseHref } from './recon/alg_case_link';
import { ALG_CATALOG, getAlgSetMeta, requires3x3AlgCaseSetup, type AlgPuzzle } from './alg_catalog';
import { isAssistantAlgorithms, type AssistantAlgorithmCard, type AssistantAlgorithms, type AssistantAnswer } from './site_assistant';

/** The library and replies select from the same primary formula group. */
export function assistantAlgorithmSelection(c: AlgCase, puzzle: string, set: string, alternative: number) {
  const entries = c.algs[0]?.filter(entry => entry.alg.trim()) ?? [];
  const entry = entries[alternative];
  if (!entry) return undefined;
  return {alg: entry.alg, setup: entry.setup ?? (requires3x3AlgCaseSetup(puzzle, set) ? c.setup : undefined),
    sticker: c.sticker, alternative, alternativeCount: entries.length};
}

export function assistantLibraryCard(record: AlgCase, puzzle: AlgPuzzle, set: string, alternative: number): AssistantAlgorithmCard | undefined {
  const selected = assistantAlgorithmSelection(record, puzzle, set, alternative);
  if (selected) return {caseId:record.id, name:record.name, href:algCaseHref(puzzle, set, record), puzzle, set, ...selected};
}

export { algorithmSubjects, algorithmTopicRequest, algorithmTopicDefinition } from './site_assistant_algorithm_topics';
import { algorithmTopicRequest } from './site_assistant_algorithm_topics';

type OverviewSet = { puzzle: AlgPuzzle; set: string };

/** Extract the subject without treating every acronym in an unrelated question as a request. */
export function algorithmIntroductionSubject(question: string): string | undefined {
  const text = question.normalize('NFKC').trim().replace(/[。.!！?？\s]+$/, '');
  const intro = /^(?:(?:请|麻烦|帮我|给我|为我|能不能|可以|简单|简要|详细)\s*)*(?:介绍|解释|讲解|讲讲|说说|比较|对比|我想了解|想了解|什么是)(?:一下)?\s*|^(?:please\s+)?(?:explain|introduce|describe|compare|tell me about|what(?:'s| is) the difference between|what (?:is|are))\s+/i;
  const ending = /\s*(?:是什么(?:意思)?|是啥|指什么|有(?:什么|哪些)区别|的区别)(?:呢|吗)?$/;
  if (intro.test(text) || ending.test(text)) return text.replace(intro, '').replace(ending, '').trim();
}

export function excludesFormulaCards(question:string) {
  // Declining a link or an explanation still permits the formula itself.
  question=question.replace(/(?:不要|不用|别|无需)(?:给我|给|附上)?公式(?:库)?(?:链接|入口|网址|讲解|解释)/g,'');
  const negative=/(?:不要|不用|不必|不需要|无需|别)(?:再|任何|给我|给|提供|列出|附上|附|显示|展示|写|发|用|加)*(?:任何)?(?:公式|算法卡|卡片)|\b(?:no|without) (?:any )?(?:algorithms?|formulas?|algorithm cards?)\b|\b(?:do not|don't) (?:give|show|include|use) (?:me )?(?:any )?(?:algorithms?|formulas?)\b/i;
  if (negative.test(question) || /(?:不要|不需要|不用|别)(?:给我|给|列)?(?:例子|示例)(?:或|和|及)(?:公式|卡片)/.test(question)) return true;
  const recognitionOnly=/(?:只|仅)(?:讲|说|解释)(?:如何)?(?:辨认|辨别|识别)/.test(question);
  const wantsCards=/(?:给我|给|展示|显示|附上|带上|列出|提供)[^。！？，；]{0,18}(?:公式|手顺|算法卡|卡片)/.test(question);
  return recognitionOnly && !wantsCards;
}

export function requestsDiagramInstead(question:string) {
  return excludesFormulaCards(question) && /(?:给我|给|要|看|画|显示|展示|附|加)[^，。！？；]{0,16}?(?:状态图|图片|图像|图(?=[，。！？；\s]|$))|\b(?:show|give|draw|only)\b[^.!?]{0,24}\b(?:diagrams?|images?)\b/i.test(question)
    && !/(?:不要|不用|无需|别)(?:给我|给|显示|展示)?(?:状态图|图片|图像)/.test(question);
}

/** A formula card carries both parts unless the visitor requests a different format. */
export function requestedAlgorithmDisplay(question:string):AssistantAlgorithms['display']|undefined {
  const text=question.normalize('NFKC');
  if(requestsDiagramInstead(text))return 'image';
  // A format change can describe concealing or restoring either part of the card.
  const diagram = '(?:案例图|配图|图片|状态图|图)';
  const moves = '(?:招式|公式(?:文字)?|动作|手顺(?:文字)?|文字)';
  const hide = '(?:遮住|遮|挡住|折起来|消失|去掉|盖住|藏住|藏起|收起来|藏起来|不需要)';
  const hiding = (part:string) => new RegExp(part+'(?:先|暂时|也|给我|先不)?'+hide+'|'+hide+'(?:的|这条|这张|当前)?'+part).test(text);
  const restoreDiagram = /(?:配图|图)(?:也|再|一起|也一起)?(?:放回|加回)|(?:手顺|动作|公式).{0,6}放回.{0,6}图|(?:公式和图|图和招式|图和手顺).{0,6}(?:放在一起|都亮出)|\b(?:bring|put) (?:the |its )?(?:moves|algorithm) back (?:alongside|next to) (?:the )?(?:picture|diagram)\b/i;
  const restorePart = /(?:状态图|图|手顺|动作|公式文字).{0,10}(?:补回|亮回|也配上|贴回图|同时显示|展开.{0,8}图也留着)|(?:手顺|公式)和图.{0,5}(?:同时|一起)显示|show the (?:picture|diagram) alongside .{0,16}moves/i;
  if (restorePart.test(text) && !/(?:不要|不用|别).{0,4}(?:补回|配上|展开|贴回)/.test(text)) return 'both';
  if (restoreDiagram.test(text) && !/别放|不要加|不用放/.test(text)) return 'both';
  if (hiding(diagram) && !hiding(moves)) return 'text';
  if (hiding(moves) && !hiding(diagram) || /(?:hide the moves|先别揭晓动作|只认案例图|留个图)/i.test(text)) return 'image';
  if (/(?:只放|只留下|只展示)[^，。！？]{0,12}图/.test(text)) return 'image';
  if(/纯文字|text[- ]only|hide (?:its|the) (?:picture|diagram)|动作单独列/i.test(text))return 'text';
  if(/(?:只|仅)(?:想|要|给|看|显示|让我|这个|这例|这张|案例|的|case|先|一下|\s){1,12}(?:状态图|图片|图)(?!文)|\b(?:just|only) the (?:image|diagram)\b/i.test(text))return 'image';
  if(/(?:公式|手顺)和(?:状态)?图一起(?:显示|看)|(?:恢复|重新显示|一起显示|一起看|加回|放回).{0,12}(?:图文|状态图|图和公式|手顺)|(?:手顺|动作文字|公式).{0,6}加回状态图|图.{0,12}放回手顺|\b(?:moves|algorithm) back next to the diagram/i.test(text))return 'both';
  if(/(?:只|仅|换成|改成)[^，。！？；]{0,16}(?:文字|文本)|(?:不要|不用|不需要|无需|别)(?:给我|给|配|放|显示|展示|附上)?(?:状态图|示意图|图片|图像|图)(?!文)|\b(?:text only|only text|no (?:images?|diagrams?))\b/i.test(text))return 'text';
  if(/(?:只|仅)(?:要|给|看|显示|展示|提供)?\s*(?:状态图|示意图|图片|图像|图)(?!文)|(?:换成|改成)\s*(?:状态图|示意图|图片|图像|图)(?!文)|\b(?:images?|diagrams?)\s+only\b|\bonly\s+(?:images?|diagrams?)\b/i.test(text))return 'image';
  if(/(?:带|加|附|配|要|看|看看)[^，。！？；]{0,16}(?:状态图|示意图|图片|图像|图)|图文|状态图和公式|\b(?:with|add|both)[^.!?]{0,35}(?:images?|diagrams?)\b/i.test(text))return 'both';
}

export function algorithmOverviewSets(question: string): OverviewSet[] {
  if (excludesFormulaCards(question) || requestedAlgorithmDisplay(question)) return [];
  const request = algorithmTopicRequest(question);
  if (request) return request.action === 'explain' ? request.topics : [];
  // A follow-up about the same technique still belongs to the prose answer.
  // Strip only a teaching clause, so format restrictions and named cases survive.
  const topic = question.split(/[，,；;。？?]\s*(?=(?:(?:它们?)?(?:适合|什么时候用|怎么学|如何学)|\b(?:when|why|how) (?:is|are|do|does|should)\b))/i)[0];
  const subjectText = algorithmIntroductionSubject(topic);
  if (!subjectText) return [];
  const subjects = subjectText.split(/\s*(?:和|与|、|\band\b|\bvs\.?\b)\s*/i);
  if (subjects.length > 3) return [];
  const targets: OverviewSet[] = [];
  for (const subject of subjects) {
    const size = subject.match(/^([2-7])\s*[×x]\s*\1\s*|^([二三四五六七])阶\s*/i);
    const n = size?.[1] ?? (size?.[2] && '零一二三四五六七'.indexOf(size[2]));
    const name = subject.slice(size?.[0].length ?? 0).replace(/(?:这套|的)?公式(?:集)?$|\s+algorithms?$/i, '').trim().toLowerCase();
    const matches = Object.entries(ALG_CATALOG).flatMap(([puzzle, sets]) =>
      n && puzzle !== n+'x'+n ? [] : sets.filter(meta => [meta.slug, meta.short, meta.zh, meta.en]
        .some(alias => alias?.toLowerCase() === name)).map(meta => ({puzzle: puzzle as AlgPuzzle, set: meta.slug})));
    const match = matches.length === 1 ? matches[0] : matches.find(m => m.puzzle === '3x3');
    if (!match) return [];
    if (!targets.some(t => t.puzzle === match.puzzle && t.set === match.set)) targets.push(match);
  }
  return targets;
}

export async function algorithmOverviewCards(targets: OverviewSet[], lang: 'zh'|'en', read: (puzzle: AlgPuzzle) => Promise<AlgCatalogSnapshot>) {
  const groups = await Promise.all(targets.map(async ({puzzle, set}) => {
    try {
      const catalog = await read(puzzle);
      const entry = catalog.puzzle === puzzle && catalog.sets.find(s => s.slug === set);
      if (!entry || !entry.first || !Number.isSafeInteger(entry.count) || entry.count < 1) return [];
      const meta = getAlgSetMeta(puzzle, set);
      const card = assistantLibraryCard(entry.first, puzzle, set, 0);
      if (!meta || !card) return [];
      const sample: AssistantAlgorithms = {kind:'algorithms', version:1, title:`${puzzle} ${meta[lang]}`, puzzle, set,
        display:'both', offset:0, total:entry.count, cards:[card]};
      if (entry.count > 1) sample.nextOffset = 1;
      return isAssistantAlgorithms(sample) ? [sample] : [];
    } catch {
      // The explanation remains useful if this optional public catalog is unavailable.
      return [];
    }
  }));
  return groups.flat();
}

export function nextAssistantAlgorithm(data: AlgFile, current: AssistantAlgorithmCard): AssistantAlgorithmCard {
  if (data.puzzle !== current.puzzle || data.set !== current.set || current.caseId === undefined) throw new Error('Mismatched algorithm library');
  const c = data.cases.find(item => item.id === current.caseId);
  if (!c) throw new Error('Algorithm case unavailable');
  const first = assistantAlgorithmSelection(c, current.puzzle, current.set, 0);
  if (!first) throw new Error('Algorithm unavailable');
  // Locate the saved formula after library edits/reordering. A removed formula
  // starts at the first; its old index must not select a different case.
  let found = -1;
  for (let i = 0; i < first.alternativeCount; i++) {
    const entry = assistantAlgorithmSelection(c, current.puzzle, current.set, i)!;
    if (entry.alg === current.alg && entry.setup === current.setup) { found = i; break; }
  }
  const selection = assistantAlgorithmSelection(c, current.puzzle, current.set, (found + 1) % first.alternativeCount)!;
  return {...current, ...selection};
}

/** Per-surface cache: coalesces requests, bounds memory and never caches failure. */
export function createAssistantAlgorithmLoader(load: (puzzle: AlgPuzzle, set: string) => Promise<AlgFile>) {
  const cache = new Map<string, {expires: number; file: Promise<AlgFile>}>();
  return async (card: AssistantAlgorithmCard) => {
    const key = `${card.puzzle}/${card.set}`;
    let entry = cache.get(key);
    if (entry && entry.expires <= Date.now()) { cache.delete(key); entry = undefined; }
    if (!entry) {
      const file = Promise.resolve().then(() => load(card.puzzle, card.set));
      entry = {expires: Date.now() + 300_000, file};
      cache.set(key, entry);
      while (cache.size > 8) cache.delete(cache.keys().next().value!);
    }
    try { return nextAssistantAlgorithm(await entry.file, card); }
    catch (error) { if (cache.get(key)===entry) cache.delete(key); throw error; }
  };
}

/** Immutable update shared by Web and mini programs. An obsolete async result
 * cannot overwrite a newer selection or a replacement conversation. */
export function replaceAssistantAlgorithm(answer: AssistantAnswer, artifactIndex: number, cardIndex: number,
  expected: AssistantAlgorithmCard, next: AssistantAlgorithmCard): AssistantAnswer {
  const artifact = answer.artifacts?.[artifactIndex];
  if (artifact?.kind !== 'algorithms' || artifact.cards[cardIndex] !== expected) return answer;
  if (next.puzzle !== expected.puzzle || next.set !== expected.set || next.caseId !== expected.caseId) throw new Error('Mismatched algorithm case');
  const updated = {...artifact, cards: artifact.cards.map((card, i) => i === cardIndex ? next : card)};
  if (!isAssistantAlgorithms(updated)) throw new Error('Invalid algorithm card');
  return {...answer, artifacts: answer.artifacts!.map((item, i) => i === artifactIndex ? updated : item)};
}
