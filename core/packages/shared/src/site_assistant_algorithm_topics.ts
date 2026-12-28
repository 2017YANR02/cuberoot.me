import {getAlgSetMeta, type AlgPuzzle} from './alg_catalog';

type Definition = {zh:string; en:string};
const definitions: Record<string, Definition> = {
  '1lll': {
    zh:'1LLL（One Look Last Layer，一步顶层）是在前两层完成后，一次识别并用一条公式同时解决所有顶层块的朝向和位置。',
    en:'1LLL (One Look Last Layer) solves both orientation and permutation of the entire last layer in one recognition and algorithm after F2L.',
  },
  f2l: {
    zh:'F2L（First Two Layers，前两层）在底层十字完成后，把底层角块和对应的中层棱块配对，逐对放回四个槽位。',
    en:'F2L (First Two Layers) pairs each bottom-layer corner with its middle-layer edge and inserts the four pairs after the cross.',
  },
  oll: {
    zh:'OLL（Orientation of the Last Layer，顶层定向）用一次识别把顶层块的朝向调对，使顶面同色。侧面的块还可能需要换位。',
    en:'Full OLL (Orientation of the Last Layer) orients the last-layer pieces in one look so the top face has one colour. The pieces may still need to change position.',
  },
  pll: {
    zh:'PLL（Permutation of the Last Layer，顶层排列）在顶面已同色时，一次识别并把顶层块换到正确的位置，保持它们的朝向。最后按需转动顶层对齐侧面。',
    en:'Full PLL (Permutation of the Last Layer) permutes the already oriented last-layer pieces in one look, preserving their orientation. A final U adjustment aligns the sides if needed.',
  },
  coll: {
    zh:'COLL 在顶层棱块已定向时，一步完成顶层角块的朝向和排列，同时保留棱块朝向。结束后可能还要调整棱块的位置。',
    en:'COLL solves the orientation and permutation of the last-layer corners while preserving already oriented edges. The edges may still need to be permuted.',
  },
  zbll: {
    zh:'ZBLL（Zborowski–Bruchem Last Layer）在顶层棱块已经定向时，一次识别并还原整个顶层，同时解决角块和剩余的排列。',
    en:'ZBLL (Zborowski–Bruchem Last Layer) solves the entire last layer in one look when its edges are already oriented, including the corners and remaining permutation.',
  },
  cmll: {
    zh:'CMLL 是桥式（Roux）在左右两个块建好后还原四个顶层角块的一步。它保留两侧块，允许中间 M 层变化，剩余六棱留到下一步。',
    en:'In Roux, CMLL solves the four last-layer corners after the two side blocks. It preserves those blocks but allows the M slice to change, leaving the last six edges for the next step.',
  },
  ell: {
    zh:'ELL（Edges of the Last Layer）在前两层和顶层角块已还原时，解决最后一层棱块的朝向和位置。',
    en:'ELL (Edges of the Last Layer) solves the orientation and permutation of the last-layer edges when the first two layers and last-layer corners are solved.',
  },
  ollcp: {
    zh:'OLLCP 同时完成顶层定向（OLL）和角块排列（CP）。顶面同色、角块归位后，棱块可能还需要换位。',
    en:'OLLCP orients the entire last layer and permutes its corners in the same step. Once the corners are solved, the edges may still need permutation.',
  },
  'oll-parity': {
    zh:'四阶降阶后，OLL Parity 会让顶层看起来有奇数条组合棱翻向，例如只有一条翻棱。用四阶特殊公式修正棱的朝向后，再按三阶步骤继续。',
    en:'After 4×4 reduction, OLL parity can leave an odd number of apparently flipped edge pairs, for example just one. A parity algorithm fixes the edge orientation before continuing the 3×3 stages.',
  },
  'pll-parity': {
    zh:'四阶降阶后，PLL Parity 表现为三阶上不会单独出现的排列，例如只剩两组组合棱要互换。用四阶特殊公式改变排列奇偶性，再完成顶层排列。',
    en:'After 4×4 reduction, PLL parity produces a permutation impossible on a regular 3×3, such as just two paired edges needing to swap. A parity algorithm changes the permutation parity so PLL can be finished.',
  },
};
export type AlgorithmTopic = {puzzle: AlgPuzzle; set: string};
const sets = [...Object.keys(definitions), '2-look-oll', '2-look-pll'];
const aliases = new Map<string, AlgorithmTopic>();
for (const set of sets) {
  const puzzle = set.endsWith('-parity') ? '4x4' : '3x3';
  const meta = getAlgSetMeta(puzzle, set)!;
  for (const alias of [set, meta.en, meta.zh, meta.en.replace(/^(\d+) look /i,'$1-look ')]) aliases.set(alias.toLowerCase(), {puzzle, set});
}
const escape = (s:string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const subject = new RegExp('(^|[^a-z0-9-])('+[...aliases.keys()].sort((a,b)=>b.length-a.length).map(escape).join('|')+')(?![a-z0-9-])','gi');

// Retrieval is independent of the requested action. Shared aliases are
// the only authority for both the page selection and its definition.
export function algorithmSubjects(question:string):AlgorithmTopic[]{
  if(question.length>360)return [];
  const terms=question.normalize('NFKC').toLowerCase().replace(/顶层定向/g,'oll').replace(/顶层排列/g,'pll');
  const found=new Set<AlgorithmTopic>();
  for(const match of terms.matchAll(subject)){
    const topic=aliases.get(match[2]);
    if(topic)found.add(topic);
  }
  return [...found].map(topic=>({...topic}));
}

/** Bind named subjects first, then require the remaining sentence to ask a
 * complete supported question. A case number, personal result or extra task
 * left in the sentence keeps it on the normal answer path. */
export function algorithmTopicRequest(question: string) {
  if (question.length > 360) return;
  const topics: AlgorithmTopic[] = [];
  const raw = question.normalize('NFKC').toLowerCase().trim().replace(/顶层定向/g,'oll').replace(/顶层排列/g,'pll');
  let text = raw.replace(subject, (_, prefix: string, match: string) => {
    const topic = aliases.get(match)!;
    if (!topics.some(t => t.puzzle === topic.puzzle && t.set === topic.set)) topics.push(topic);
    return prefix + '@';
  });
  if (!topics.length || topics.length > 3) return;
  const size = text.match(/([2-7])[x×]\1|([二三四五六七])阶/);
  if (size && topics.some(t=>t.puzzle[0] !== (size[1] ?? String('零一二三四五六七'.indexOf(size[2]))))) return;
  text = text.replace(/[2-7][x×][2-7]|[二三四五六七]阶/g,'').replace(/[，,。.!！?？；;]/g,' ').replace(/\s+/g,' ').trim();
  const compact = text.replace(/\s/g,'');
  if(topics.length===1 && topics[0].set==='cmll' && (/^(?:我想学桥式的@公式|桥式最后两角块组的@公式库入口在哪)$/.test(compact) || text==='i want to learn @ algorithms for roux'))
    return {topics,action:'explain' as const,level:false};
  if (topics.length===2 && (/^@和@分别处理哪件事$|^把@、@的目标各说一句再举个例子$/.test(compact) || /^explain what changes in @ and what changes in @$/.test(text)))
    return {topics,action:'explain' as const,level:false};
  if (topics.length === 1) {
    if (/^(?:(?:我想|帮我|请)?(?:打开|进入)|只发)@的?公式库(?:页面|的?入口链接)?$|^@的?公式库在哪里(?:给链接就好)?$/.test(compact)
      || /^(?:where is the|open the)\s+@ algorithm library(?: just the link please)?$/.test(text))
      return {topics, action:/打开|进入|^open /.test(text) ? 'open' as const : 'link' as const};
    if (/^(?:完整)?@有(?:多少|几)个(?:case|情况)(?:只报数量)?$/.test(compact) || /^how many cases are in (?:full )?@(?: just the number)?$/.test(text))
      return {topics,action:'count' as const};
  }
  const level=/它适合(?:新手吗|什么水平学)/.test(text);
  if (level && (topics.length!==1 || !['1lll','zbll'].includes(topics[0].set))) return;
  // Qualifiers here affect presentation only. Keep all other clauses intact.
  text=text.replace(/它适合(?:新手吗|什么水平学)|(?:只用文字|只说概念|只讲区别)|一两句话就好|(?:不要|不用|无需|别)(?:给我|给|附|加|展示)?(?:例子或)?(?:公式卡片|公式卡|卡片|公式)|(?:without any algorithms|no algorithm cards(?: please)?)/g,' ').trim();
  const zh=text.replace(/\s+/g,'').replace(/^(?:(?:零基础提问|给新手|换个话题|回到概念|回到|我总分不清|想听听|想了解|可以|能|请|麻烦|先|再|那|为我|给我|帮我|简要|简单|详细|对比|比较|介绍|解释|讲讲|说说|一下|什么是|在roux里面))+/,'');
  const definition=/^@(?:(?:和|与|跟|、)@){0,2}(?:在里)?(?:是?(?:什么(?:意思)?|干什么的)|指什么|这一步负责什么|(?:分别|各)?(?:解决什么(?:问题)?|负责哪一部分)|有(?:什么|哪些)区别|的区别|的目标一样吗|能对比讲讲吗|只解释这个词)?(?:呢|吧|吗)?$/.test(zh);
  const english=/^what do @ and @ each solve$/.test(text) || /^(?:(?:please |can you )?(?:introduce|explain|describe|compare|tell me about)|what(?:'s| is| are)(?: the (?:difference between|idea behind))?|what does|how does) @(?:(?: and | vs\.? | differ from )@)?(?: mean(?: in speedcubing)?| solve| in plain english)?$/.test(text);
  if ((definition || english) && /介绍|说说|讲讲|解释|指什么|意思|是什么|什么是|干什么|负责|区别|对比|比较|分不清|目标|解决什么|explain|introduce|describe|compare|tell me|what|how does/i.test(raw))
    return {topics,action:'explain' as const,level};
}

export function algorithmTopicDefinition(topic: AlgorithmTopic, lang:'zh'|'en') {
  const meta = getAlgSetMeta(topic.puzzle, topic.set);
  const definition = definitions[topic.set]?.[lang];
  return definition ?? (meta?.intro && meta[lang]+' — '+meta.intro[lang]);
}
