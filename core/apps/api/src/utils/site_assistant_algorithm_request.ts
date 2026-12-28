import { ALG_CATALOG, getAlgSetMeta, type AlgFile, type AlgPuzzle } from '@cuberoot/shared/alg';
export { excludesFormulaCards, requestedAlgorithmDisplay, requestsDiagramInstead } from '@cuberoot/shared/site-assistant-algorithms';
import { assistantAlgorithmSelection, excludesFormulaCards, requestedAlgorithmDisplay, requestsDiagramInstead } from '@cuberoot/shared/site-assistant-algorithms';
import type { AssistantMessage, AssistantAlgorithms } from '@cuberoot/shared/site-assistant';
import { algorithmIntroductionSubject, algorithmCards, algorithmCaseAliases, matchingAlgorithmCases, type AlgorithmSelection } from './site_assistant_algorithms.js';

type CardReference = {id:number; name:string; alg:string; alternative:number};
type DisplayReference = {puzzle:AlgPuzzle; set:string; display:AssistantAlgorithms['display']; offset:number; total:number; nextOffset?:number; query?:string; cards:CardReference[]};
type Resolution = {selection:AlgorithmSelection; explain:boolean; cards?:AssistantAlgorithms['cards']; namedGroup?:boolean} | {message:string};
const escape = (text:string) => text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const clean = (text:string) => text.normalize('NFKC').toLowerCase().replace(/\bperm(?:utation)?\b/g,'').replace(/[\s_()（）]/g,'');
function mentioned(text:string,name:string) {
  const pattern=escape(name.normalize('NFKC')).replace(/\s+/g,'\\s*');
  return new RegExp(`(?<![a-z0-9+])${pattern}(?![a-z0-9+\\-])`,'i').test(text);
}
export function algorithmPuzzle(text:string) {
  const size=text.match(/([2-7])\s*[x×]\s*\1|([二三四五六七2-7])\s*阶/i);
  const n=size?.[1] ?? (size?.[2] ? String(Number(size[2]) || '零一二三四五六七'.indexOf(size[2])) : undefined);
  return (n ? `${n}x${n}` : squareOne.test(text) ? 'sq1' : /五魔|megaminx/i.test(text) ? 'megaminx' : /金字塔|pyraminx/i.test(text) ? 'pyraminx' : /斜转|skewb/i.test(text) ? 'skewb' : /八面体|\bfto\b/i.test(text) ? 'fto' : undefined) as AlgPuzzle|undefined;
}
export function setsIn(text:string,puzzle?:AlgPuzzle,ordered=false) {
  const matches=Object.entries(ALG_CATALOG).flatMap(([p,sets])=>puzzle && p!==puzzle ? [] : sets.flatMap(meta=>
    [meta.slug,meta.short,meta.zh,meta.en].filter((name):name is string=>!!name).flatMap(name=>{
      // A trailing case number is allowed: OLL57 and COLL AS1 are natural inputs.
      const pattern=escape(name).replace(/\s+/g,'\\s*');
      const match=new RegExp(`(?<![a-z0-9-])${pattern}(?![a-z-])`,'i').exec(text);
      return match ? [{puzzle:p as AlgPuzzle,set:meta.slug,length:match[0].length,start:match.index,end:match.index+match[0].length}] : [];
    })));
  if(ordered)matches.sort((a,b)=>a.start-b.start || Number(b.puzzle==='3x3')-Number(a.puzzle==='3x3'));
  return [...new Map(matches.filter(m=>!matches.some(other=>other.start<=m.start && other.end>=m.end && other.length>m.length))
    .map(({start:_start,end:_end,...m})=>[`${m.puzzle}/${m.set}`,m])).values()];
}
function ordinal(text:string) {
  const match=text.match(/第\s*([一二两三四五六七八九十\d]+)\s*(?:个|张|条|位)|\b(first|second|third|\d+(?:st|nd|rd|th))\b/i);
  if(!match)return;
  const value=match[1] ?? match[2].toLowerCase().replace(/^(\d+)(st|nd|rd|th)$/,'$1');
  const digits:Record<string,number>={一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,first:1,second:2,third:3};
  if(value.includes('十')) {const [t,u]=value.split('十');return (t ? digits[t] : 1)*10+(u ? digits[u] : 0);}
  return Number(value)||digits[value];
}

/** Read the shared assistantAnswerHistory format, not arbitrary prose or user
 * messages. References select public library records; they are never evidence
 * for moves/stickers, which are always fetched again. */
export function displayed(history:AssistantMessage[]) {
  for(let index=history.length-1;index>=0;index--) {
    const message=history[index];
    if(message.role!=='assistant')continue;
    const groups:DisplayReference[]=[];
    const sections=[...message.content.matchAll(/^puzzle=([^;\n]+); set=([^;\n]+); offset=(\d+); total=(\d+); display=(both|image|text)(?:; query=([^\n]*))?$/gm)];
    for(let i=0;i<sections.length;i++) {
      const m=sections[i],puzzle=m[1] as AlgPuzzle,set=m[2];
      if(!getAlgSetMeta(puzzle,set))continue;
      const body=message.content.slice(m.index!+m[0].length,sections[i+1]?.index);
      const cards=[...body.matchAll(/^\d+\. (.{1,200}) \[caseId=(\d+); alternative=(\d+)\/\d+\] \(\/alg\/[^\n]+\)\n([^\n]*)/gm)]
        .slice(0,24).map(c=>({id:Number(c[2]),name:c[1],alternative:Number(c[3]),alg:c[4]}));
      if(!cards.length)continue;
      let query:string|undefined;
      try {query=m[6] ? decodeURIComponent(m[6]) : undefined;}catch {continue;}
      groups.push({puzzle,set,display:m[5] as DisplayReference['display'],offset:Number(m[3]),total:Number(m[4]),query,cards,
        nextOffset:body.match(/^nextOffset=(\d+)$/m)?.[1] ? Number(body.match(/^nextOffset=(\d+)$/m)![1]) : undefined});
    }
    if(groups.length)return {groups,immediate:!history.slice(index+1).some(m=>m.role==='assistant')};
  }
}

/** Resolve concrete formula requests centrally for every client. Case names
 * come from the selected library, so sentence wording is not a fixed command.
 * Concept/navigation questions remain with the ordinary planner. */
const squareOne = /\b(?:sq|square)[\s‐‑–-]*1\b|正方一号|方一/i;
export function isBigCubeParity(question: string) {
  return !squareOne.test(question) && /parit(?:y|ies)|特殊情况|奇偶/i.test(question)
    && /(?:高|大|[四五六七八九4-9])阶|[4-9]\s*[x×]\s*[4-9]|\b(?:higher[ -]order|big(?:ger)?|larger?|even[ -](?:order|layered))\s+(?:rubik.?s\s+)?cubes?\b/i.test(question);
}

// A request verb must govern the card or moves, not "a way to remember
// the moves". Keep an explicit second request ("and show the case").
export function asksForAlgorithmContent(text:string) {
  return text.split(/[,，。;；!?！？\n]/).some(clause=>{
    if(/(?:公式|手顺|算法|卡片|状态图)(?:请|麻烦)?(?:发给我|发我|给我看|列出来|有哪些|给我来一条)/.test(clause))return true;
    clause=clause.trim();
    const request=/(?:给我|给个|给一|发给我|发我|发一下|发一|发个|来一|来个|想看|看看|列出|展示|显示|附上|带上|提供|有哪些|^(?:请|麻烦|帮我)?(?:发(?!现|力|生)|给|看))|\b(?:show|give|list|include|see|send|want|need)\b/i.exec(clause);
    if(!request)return false;
    const object=clause.slice(request.index+request[0].length);
    const item=/公式|手顺|算法|卡片|案例图|状态图|图示|(?:案例|图文)卡|\b(?:algorithms?|moves?|cards?|diagrams?)\b/i.exec(object);
    if(!item || item.index>48)return false;
    const modifier=object.slice(0,item.index);
    return !/练习|练法|训练|记住|记忆|背诵|解释|讲解|分析|讲讲|为什么|如何|怎么|判断|建议|方法|计划|\b(?:practice|practise|learn|drill|remember|memorize|why|how|explain|tips?)\b/i.test(modifier)
      && !/^(?:的)?(?:练习方法|训练方法|练法|原理|记忆方法|学习建议)/.test(object.slice(item.index+item[0].length).trim());
  });
}

export const asksForDrill=/(?:怎么|如何|怎样)(?:去|来)?(?:练|训练)|练法|练习方法|训练方法|\b(?:how (?:can i |do i |to )?(?:practi[cs]e|train)|practice drill)\b/i;
const drillRequest=/(?:怎么|怎样|如何|咋)(?:才能|可以|去|来)?(?:练|训练|记|学|改善|提高|判断|区分|识别)|练法|(?:训练|练习|记忆)(?:方法|建议|步骤|计划)|怎么办|不知道|总是|老是|经常|总会|总把|分不清|记不住|认不出|容易混|放错|卡住|\b(?:drills?|exercises?|keep (?:forgetting|mixing|getting)|struggl\w*|how (?:can|do|should) i (?:practi[cs]e|train|remember|improve|recognize))\b/i;
const mechanismRequest=/原理|为什么|为何|怎么回事|怎么理解|如何理解|怎么起作用|\b(?:why|how (?:do|does).{1,60}(?:work|preserve|affect|without)|mechanism|principle)\b/i;

// Short abbreviations like CS or CO need additional cube context.
const skillNames=[...new Set(Object.values(ALG_CATALOG).flat().map(meta=>meta.slug).filter(name=>name.length>=3 && name!=='parity'))];
export const algorithmTopic=new RegExp('(?<![a-z0-9])(?:cfop|roux|'+skillNames.map(escape).join('|')+')(?![a-z])','i');

/** The same decision gates both direct catalog access and model tool use. */
export function algorithmLearningGoal(question:string) {
  const text=question.normalize('NFKC').trim();
  if(!algorithmTopic.test(text) && !/公式|手顺|魔方|角块|棱块|空槽|槽位|识别|换手|\b(?:algorithms?|perms?|cubing|cube|eg[12]?)\b/i.test(text))return;
  if(requestsDiagramInstead(text) || asksForAlgorithmContent(text))return;
  if(mechanismRequest.test(text) && !asksForDrill.test(text))return 'principle';
  if(asksForDrill.test(text) || drillRequest.test(text))return 'practice';
}

// A named formula card includes its own practice action. Match only a complete
// card request, leaving navigation-only, coaching and comparison turns alone.
export function namedPracticeCard(question:string):string|undefined {
  if(question.length>180 || !/PLL|OLL/i.test(question))return;
  const text=question.normalize('NFKC').trim();
  const match=/(?:PLL\s*(?:[AJNRU][ab]|G[abcd]|[AU][+-]|[EFHLTVYZ])|OLL\s*(?:[1-4]\d|5[0-7]|[1-9]))(?![a-z0-9])/i.exec(text);
  if(!match)return;
  const before=text.slice(0,match.index).trim();
  const after=text.slice(match.index+match[0].length).trim();
  const subject=match[0].replace(/^(PLL|OLL)\s*/i,'$1 ');
  if(/^(?:(?:请问|请|麻烦|帮我|给我|我想|我需要|能否|可以|帮忙|再)\s*){0,4}(?:了解|查找|查询|查|看看|看|展示|显示|列出|给出|提供|发我|找|来个)?(?:一下)?\s*(?:三阶|3阶|3[x×]3)?$/i.test(before)
    && /^(?:号|案例|情况|case)?\s*的?\s*(?:公式|手顺|算法)(?:卡片?)?(?:\s*(?:和|与|以及|及|、|并(?:给出|附上)?|还有)\s*(?:对应的?)?(?:(?:专项)?(?:练习|训练)(?:入口|链接|网址)|状态图|案例图))?\s*(?:吗|吧)?[?。!]*$/i.test(after))
    return `请展示三阶 ${subject} 的公式卡。`;
  if(/^(?:please\s*)?(?:(?:show|give|send)(?: me)?\s*)?(?:the\s*)?(?:3[x×]3)?$/i.test(before)
    && /^(?:case\s+)?(?:algorithm|alg|moves)(?: card)?(?:\s+(?:and|with)\s+(?:(?:a|the|its)\s+)?(?:practice|training)\s+link)?[.!?]*$/i.test(after))
    return `Show the ${subject} algorithm card.`;
}

export async function resolveAssistantAlgorithmRequest(question:string,history:AssistantMessage[],lang:'zh'|'en',load:(puzzle:AlgPuzzle,set:string)=>Promise<AlgFile>):Promise<Resolution|undefined> {
  const text=question.normalize('NFKC').trim();
  if(!text || text.length>1000)return;
  if(algorithmLearningGoal(text))return;
  const say=(zh:string,en:string)=>({message:lang==='zh'?zh:en});
  // Explicit negation, counts, navigation and drills do not ask for formula content.
  // A recognition-only drill uses the shown case as a subject, not a
  // request to fetch another algorithm or select the next case.
  if(/认图|识别|辨认/.test(text) && /练法|练习方法|怎么练|如何练|训练方法|怎么训练/.test(text) &&
    !/卡片|公式图|案例图|图示|画出|展示|手顺|公式表/.test(text))return;
  const diagramInstead=requestsDiagramInstead(text);
  if((excludesFormulaCards(text) && !diagramInstead) || /只(?:要|给|发).*(?:链接|入口|网址)|(?:打开|进入|跳转|在哪|哪里).*(?:页面|公式库|指南)|(?:入口|链接|网址)|(?:多少|几个|数量|总数)|\b(?:how many|count|link|url|open|navigate)\b/i.test(text))return;
  if(/训练|练习|怎么练|如何练|练(?:了|上)?\s*[一二两三四五六七八九十半\d]+\s*(?:分钟|小时)|学习顺序|怎么记|如何记|记忆方法|\b(?:training|practice|memori[sz](?:e|ing|ation))\b/i.test(text)
    && !asksForAlgorithmContent(text) && !diagramInstead)return;

  // Method names in a terminology question do not select algorithm cases.
  if (/term for|name for|what.{0,16}(?:method|approach).{0,12}called|叫(?:什么|啥).{0,5}(?:方法|解法)|解法.{0,5}叫什么/i.test(text)
      && !/(?:show|give|include|list|展示|附上|列出).{0,35}(?:algorithms?|cases?|cards?|公式|卡片)/i.test(text)) return;
  const previous=displayed(history);
  const puzzle=algorithmPuzzle(text);
  // A catalog slug called "parity" is not enough to identify the puzzle.
  // Higher-order is a family, not an instruction to default to a specific size.
  if (!puzzle && isBigCubeParity(text)) return;
  let targets=setsIn(text,puzzle);
  // Layer names occur in ordinary NxN explanations too. FTO's catalog uses
  // "Top Layer" as an English title; require its puzzle or an existing FTO card.
  if (!/八面体|\b(?:FTO|octahedron)\b/i.test(text) && !previous?.groups.some(group=>group.puzzle==='fto')) {
    targets=targets.filter(target=>target.puzzle!=='fto' || !/top layer|顶层/i.test(text));
  }
  if(targets.length>1 && !puzzle) {
    const recent=previous?.groups;
    const inherited=targets.filter(t=>recent?.some(g=>g.puzzle===t.puzzle && g.set===t.set));
    targets=inherited.length===1 ? inherited : targets.filter(t=>t.puzzle==='3x3');
  }
  const explicit=targets.length>0;
  const perm=text.match(/(?<![a-z0-9])([a-z][abcd]?|[au][+-])\s*[- ]?perm(?:utation)?\b/i);
  if(!targets.length && perm && (!puzzle || puzzle==='3x3'))targets=[{puzzle:'3x3',set:'pll',length:0}];
  if(!targets.length && previous && !previous.immediate) {
    const lastUser=[...history].reverse().find(m=>m.role==='user');
    const recent=lastUser ? setsIn(lastUser.content,puzzle ?? '3x3') : [];
    if(recent.length===1)targets=recent;
  }
  if(!targets.length && previous)targets=previous.groups.filter(g=>!puzzle || puzzle===g.puzzle).map(g=>({...g,length:0}));
  if(!targets.length) {
    const lastUser=[...history].reverse().find(m=>m.role==='user');
    const recent=lastUser ? setsIn(lastUser.content,puzzle ?? '3x3') : [];
    if(recent.length===1)targets=recent;
  }
  const inheritedTarget=targets.length>0 && !explicit && !perm;
  // Conventional "T 公式" names default to PLL only without another subject.
  if(!targets.length && /(?<![a-z])(?:T|Ua|Ub|Ga|Gb|Gc|Gd|Ja|Jb|Ra|Rb|Na|Nb|Aa|Ab|H|Z|Y|V|F|E)\s*(?:公式|换位|怎么(?:拧|转|做)|如何(?:拧|转|做))|(?:公式|换位)\s*(?:T|Ua|Ub|Ga|Gb|Gc|Gd|Ja|Jb|Ra|Rb|Na|Nb|Aa|Ab|H|Z|Y|V|F|E)(?![a-z])/i.test(text)
    && (!puzzle || puzzle==='3x3'))targets=[{puzzle:'3x3',set:'pll',length:0}];

  const nextCase=/(?:下一个|换一个|另一个)\s*(?:case|情况|状态)|^(?:那|看)?下(?:一)?个(?:呢|吧)?[?？。!！\s]*$|\bnext\s+case\b/i.test(text);
  // Only a change request advances the variant. A reference to the current
  // alternative can accompany a format change without changing the moves.
  const changeRequest = text.replace(/(?:别|不(?:要|用)?)(?:再)?换[^，,。；;!?！？]*/gi,'')
    .replace(/\b(?:this|that|same|current) alternative\b/gi,'');
  const keepVariant = /(?:沿用|保留|保持|不换).{0,8}(?:选好|原来|刚才|当前|手顺|公式)|\bkeep\b.{0,18}\b(?:alternative|algorithm|moves|sequence)\b/i.test(text);
  const another=!nextCase && !keepVariant && /(?:选|给|看)(?:一条|个)?备选|换(?:一(?:条|个|种|下)|条|个|种|公式)|再来|另一|(?:其他|其它|别的).*(?:公式|手顺|算法)|还有别|还有其他|还有其它|\b(?:another|alternative|different)\b/i.test(changeRequest);
  const more=/^(?:请|再)?(?:继续|接着|剩下的|还有呢|后面的)[。！?？\s]*$|(?:继续(?:展示|加载|看|列)|加载|剩下的|后面的).*(?:公式|case)|\b(?:continue|remaining|load more|next page)\b/i.test(text);
  // An ordinal attached to "moves" identifies a variant within one case.
  // A bare card ordinal can still select the second case in a displayed list.
  const variant = text.match(/第\s*([一二两三四五六七八九十\d]+)\s*(?:条|(?:个|种|项)\s*(?:备选)?(?:手顺|走法|算法)|种\s*公式)/)
    ?? text.match(/(?:手顺|公式)(?:栏|列表)?(?:选|里|中)?的?\s*第\s*([一二两三四五六七八九十\d]+)\s*(?:个|项)/)
    ?? text.match(/编号\s*([一二两三四五六七八九十\d]+)\s*的?(?:手顺|走法)/);
  const enVariant = text.match(/\b(?:algorithm|alternative|variant|move sequence)\s+(?:number\s+)?(one|two|three|\d+)\b|\b(first|second|third|\d+(?:st|nd|rd|th))\s+(?:algorithm|alternative|variant|move sequence)\b/i);
  const numbered:Record<string,number> = {one:1, two:2, three:3};
  const enNumber = enVariant?.[1]?.toLowerCase();
  const variantIndex = variant ? ordinal('第'+variant[1]+'条') : enNumber
    ? (numbered[enNumber] ?? Number(enNumber)) : enVariant ? ordinal(enVariant[0]) : undefined;
  const format=requestedAlgorithmDisplay(text);
  const lastOfPair = /(?:后(?:面)?(?:那|这|一)(?:张|例|个)|右边那张)/.test(text);
  const ordinalSubject = text.replace(/(?:别(?:回到|选)|先不看|不要(?:选|看))\s*第\s*[一二两三四五六七八九十\d]+\s*(?:个|张)(?:案例|公式卡|case)?/gi,' ')
    .replace(variant?.[0] ?? enVariant?.[0] ?? /^$/, ' ');
  const position = ordinal(ordinalSubject);
  const refer=lastOfPair || position!==undefined || /[这那](?:个|条|张)|刚才|刚刚|上(?:一)?[个条]|第\s*[一二两三四五六七八九十\d]+\s*个|\b(?:this|that|previous|first|second|third)\b/i.test(text);
  const formula=/公式|手顺|算法|(?:案例|图文)卡|case|\bcards?\b|(?:这|一)张卡|(?:卡片|的卡(?:吗|呢|给|[。！？?]|$))|状态图|\b(?:algorithms?|moves?|perms?)\b/i.test(text);
  const want=asksForAlgorithmContent(text) || /想要|我要|只要|来个|给个|有哪些|怎么做|怎么拧|怎么转|如何做|如何拧|\bhow (?:do i|to) (?:solve|execute)\b/i.test(text);
  const contextual=!!previous && (previous.immediate || formula || refer) && (another||more||nextCase||refer||!!format||variantIndex!==undefined);
  if(!targets.length)return contextual ? say('你想看哪个公式集或 case？','Which algorithm set or case do you mean?') : undefined;
  if(targets.length!==1)return contextual ? say('你指的是哪个公式集或 case？请说出名称。','Which algorithm set or case do you mean? Please name it.') : undefined;
  const target=targets[0];
  const priorGroups=previous?.groups.filter(g=>g.puzzle===target.puzzle && g.set===target.set) ?? [];
  const prior=priorGroups.length===1 ? priorGroups[0] : undefined;
  const short=clean(text.replace(/(?:那|呢|吧|吗|的|公式|case|[?？。!！])/gi,''));
  const implicitCase=!!prior && /^[a-z0-9][a-z0-9+-]{0,11}$/i.test(short);
  const meta=getAlgSetMeta(target.puzzle,target.set);
  const introSubject=algorithmIntroductionSubject(text);
  const namedCase=explicit && [meta?.slug,meta?.short,meta?.zh,meta?.en].some(name=>name &&
    new RegExp(`^${escape(name)}\\s*(?:的\\s*)?[a-z0-9][a-z0-9+\\-\\s]{0,11}[?？]?$`,'i').test(introSubject ?? text));
  // Mentioning a set in a page, glossary or reconstruction question is not a
  // request to fetch its formulas. Keep concise case names such as "PLL T".
  const execution=/(?:怎么|如何)(?:拧|转|做)|\bhow\b.*\b(?:do|solve|execute)\b/i.test(text);
  const comparingCases=target.set==='pll' && /区分|认混|对比|比较|区别|compare|distinguish|tell.+apart|difference/i.test(text) && /和|与|、|\b(?:and|vs|versus|from)\b/i.test(text);
  if(!formula && !execution && !contextual && !perm && !namedCase && !implicitCase && !comparingCases)return;
  // A display verb alone does not carry the last formula subject into a new request.
  if(inheritedTarget && !formula && !execution && !contextual && !implicitCase)return;
  if(!explicit && !perm && previous && !previous.immediate && !formula && !refer)return;

  const data=await load(target.puzzle,target.set);
  if(data.puzzle!==target.puzzle || data.set!==target.set || !Array.isArray(data.cases))throw new Error('Mismatched algorithm library');
  // Strip the suffix on every explicit PLL name, including hyphenated aliases.
  const permPattern=/(?<![a-z0-9])([a-z](?:[abcd+]|-(?=[\s-]))?)\s*[- ]?perm(?:utation)?\b/gi;
  const permNames=target.set==='pll'?[...text.matchAll(permPattern)].map(m=>m[1]):[];
  const variantToken = variant?.[0] ?? enVariant?.[0];
  const caseSubject = variantToken ? text.replace(variantToken,' ') : text;
  const caseText=(permNames.length?caseSubject.replace(permPattern,'$1 '):caseSubject)
    .replace(/第\s*[一二两三四五六七八九十\d]+\s*(?:张|个|条)(?:案例|公式卡|case)?/gi,' ');
  const unknown=permNames.find(name=>!data.cases.some(c=>[c.name,...algorithmCaseAliases(data,c.name)].some(alias=>clean(alias)===clean(name))));
  if (unknown && permNames.length>1) return say('在该公式集中未找到 '+unknown+'，请核对这个名称。','Could not find '+unknown+' in this set. Please check the name.');
  const named=data.cases.filter(c=>mentioned(caseText,c.name) || mentioned(caseText,c.name.replace(/\s+perm(?:utation)?$/i,'')) || (perm && clean(c.name)===clean(perm[1]))
    || (c.name.toLowerCase().startsWith(target.set.toLowerCase()) && mentioned(caseText,c.name.slice(target.set.length).trim()))
    || algorithmCaseAliases(data,c.name).some(alias=>mentioned(caseText,alias) || (perm && clean(alias)===clean(perm[1]))));

  const display=format ?? (!explicit && prior ? prior.display : 'both');
  const explain=!!introSubject || asksForDrill.test(text) || !(format==='image' && /(?:练识别|猜做法|让我认|我想.{0,5}(?:认|猜)|so I can recogni[sz]e)/i.test(text)) && /解释|讲解|原理|识别|记忆|怎么记|如何记|为什么|区别|区分|认混|对比|比较|\b(?:explain|recognize|recognise|why|memorize|differences?|distinguish|compare|tell.+apart)\b/i.test(text);
  const start=text.match(/从第\s*(\d+)\s*个\s*(?:case)?\s*开始|starting at case\s*(\d+)/i);
  if(start && (more || /继续|continue/i.test(text))) {
    const offset=Number(start[1] ?? start[2])-1;
    if(offset<0 || offset>50000)return;
    return {selection:{puzzle:target.puzzle,set:target.set,query:prior?.query,offset,display,limit:24},explain};
  }
  const row=lastOfPair && prior?.cards.length===2 ? 2 : position;
  let selected=named.length===1 ? named[0] : undefined;
  if (named.length>1 && named.length<=24 &&
      /先.{1,25}后|分别|各[自给用有]|对比|比较|区别|区分|与|和|、|\b(?:and|then|both|each|compare|difference|versus|vs)\b/i.test(text) &&
      !/二选一|选一个|还是|\b(?:either|or|choose one)\b/i.test(text)) {
    const order=(name:string)=>Math.min(...[name,...algorithmCaseAliases(data,name)].map(alias=>{
      const index=caseText.search(new RegExp('(?<![a-z0-9+])'+escape(alias)+'(?![a-z0-9+\\-])','i'));
      return index<0?Infinity:index;
    }));
    const selection={puzzle:target.puzzle,set:target.set,display,limit:1};
    const cards=named.sort((a,b)=>order(a.name)-order(b.name)).flatMap(c=>algorithmCards(data,{...selection,caseId:c.id},lang).cards);
    if (cards.length===named.length) return {selection,explain,cards,namedGroup:true};
  }
  if(named.length>1)return say('你想看哪个 case？请补充完整名称。','Which case do you mean? Please give its full name.');
  if(!selected && row) {
    const ref=!explicit && prior ? prior.cards[row-1] : undefined;
    selected=!explicit && prior ? data.cases.find(c=>c.id===ref?.id) : data.cases[row-1];
    if(!selected)return say('这个位置没有已展示的 case，请指定名称。','There is no displayed case at that position. Please name the case.');
  }
  if(!selected && (another||nextCase||refer||format||row||variantIndex!==undefined) && prior?.cards.length===1)selected=data.cases.find(c=>c.id===prior.cards[0].id);
  if((another||nextCase||refer) && !selected && !more && !format)return say('你指哪个 case？请说名称，或“第几个 case”。','Which case do you mean? Give its name or position in the displayed cards.');
  if(nextCase && selected) {
    const cases=matchingAlgorithmCases(data,{puzzle:target.puzzle,set:target.set,query:prior?.query});
    const index=cases.findIndex(c=>c.id===selected!.id);
    selected=cases[index+1];
    if(!selected)return say('已经是这个公式集的最后一个 case。','This is the last case in this algorithm set.');
  }
  if(selected) {
    const ref=prior?.cards.find(c=>c.id===selected!.id);
    let alternative=0;
    if(another) {
      const entries=selected.algs[0]?.filter(entry=>entry.alg.trim()) ?? [];
      const current=ref ? entries.findIndex(entry=>entry.alg===ref.alg) : -1;
      alternative=entries.length ? ((current>=0?current:ref?.alternative ?? 0)+1)%entries.length : 0;
    } else if(!nextCase && ref && (format||refer)) {
      const entries=selected.algs[0]?.filter(entry=>entry.alg.trim()) ?? [];
      alternative=Math.max(0,entries.findIndex(entry=>entry.alg===ref.alg));
    }
    if(variantIndex!==undefined)alternative=variantIndex-1;
    if(!assistantAlgorithmSelection(selected,target.puzzle,target.set,alternative))return say('这个 case 没有对应的备选公式。','This case has no algorithm at that alternative position.');
    return {selection:{puzzle:target.puzzle,set:target.set,caseId:selected.id,alternative,display},explain};
  }
  if(more && prior) {
    if(prior.nextOffset===undefined)return say('这一组 case 已全部展示。','All cases in this selection have been shown.');
    return {selection:{puzzle:target.puzzle,set:target.set,query:prior.query,offset:prior.nextOffset,display,limit:24},explain};
  }
  if(format && prior && !explicit)return {selection:{puzzle:target.puzzle,set:target.set,query:prior.query,offset:prior.offset,limit:prior.cards.length,display},explain,namedGroup:prior.offset===0 && !prior.nextOffset && prior.total===prior.cards.length && prior.total<data.cases.length && !prior.query,
    cards:prior.cards.flatMap(ref=>{
      const c=data.cases.find(c=>c.id===ref.id);if(!c)return [];
      const alternative=Math.max(0,(c.algs[0]?.filter(entry=>entry.alg.trim()) ?? []).findIndex(entry=>entry.alg===ref.alg));
      return algorithmCards(data,{puzzle:target.puzzle,set:target.set,caseId:c.id,alternative,display},lang).cards;
    })};
  const subgroups=[...new Set(data.cases.map(c=>c.subgroup).filter(group=>group && mentioned(text,group)))];
  if(subgroups.length===1 && (want||formula))return {selection:{puzzle:target.puzzle,set:target.set,query:subgroups[0],display,limit:24},explain};
  // Do not turn an unresolved named/numbered case into the entire library.
  if(/(?:case\s*[a-z0-9]|\b(?:oll|pll|coll|zbll|f2l)\s*\d|第.*(?:号|case))/i.test(text) || /\b[A-Z][a-d]?\s*(?:公式|perm|case)|\b[A-Z][a-d]\b/.test(text))return say('未找到这个 case，请核对公式集和 case 名称。','This case was not found. Please check the algorithm set and case name.');
  if(explicit && want && (formula||format))return {selection:{puzzle:target.puzzle,set:target.set,display,limit:24},explain};
}
