import {displayEdit,orderPair} from './site_assistant_turn.js';
import type { AssistantAnswer, AssistantMessage } from '@cuberoot/shared/site-assistant';
import type { QueryScope } from './site_assistant_context.js';

export type AnnualAttempts = Extract<QueryScope,{kind:'annual-attempts'}>;
export type AnnualPair = Extract<QueryScope,{kind:'annual-pair'}>;
export type AnnualState = { previous?: QueryScope; next?: AnnualAttempts | AnnualPair | Extract<QueryScope,{kind:'annual-pending'}> };
type Boundary = AnnualAttempts['boundary'];
export type AnnualMeasure = NonNullable<AnnualAttempts['measures']>[number];
type Count = {measures?:AnnualMeasure[]; period?:string; seconds?:string; boundary?:Boundary};
const periodPattern = /今年|去年|(?:19|20)\d{2}年/u;
const secondsPattern = /(?:(sub\s*-?|低于|小于等于|小于|不到|不超过|<=|≤|<)\s*(\d+(?:\.\d{1,2})?)\s*(秒)?|(\d+(?:\.\d{1,2})?)秒(以内|之内|以下)|破(三|3)(?:秒)?)/iu;
const clean = (q:string) => q.normalize('NFKC').replace(/\s+/gu,'').replace(/[。?!]+$/,'')
  .replace(/3[x×]3(?:[x×]3)?/giu,'三阶')
  .replace(/(?<![0-9零一二三四五六七八九十百千万点])([一二两三四五六七八九十])(?=秒)/gu,
    (_,v:string)=>v==='两'?'2':String('零一二三四五六七八九十'.indexOf(v)));
function threshold(m:RegExpExecArray):Count {
  const seconds=m[2] ?? m[4] ?? '3';
  const boundary=m[5] ? 'ask' : /不超过|小于等于|≤|<=/.test(m[1]) ? 'inclusive' : 'strict';
  return {seconds,boundary};
}
function valid(seconds:string) {
  return Number(seconds)>0 && Number(seconds)<=86400;
}

// Extract only named count units. Keep all other words for the scope check,
// including qualifiers such as a country, another event or "respectively who".
function countUnits(text:string) {
  const wanted = new Set<AnnualMeasure>();
  const rest=text.replace(/(?:多少|几)(?:个)?(?:[名位]?选手|人|场(?:比赛|赛事)?|次比赛|比赛|赛事|把|次|条|笔)?|(?:比赛|赛事)?场(?:次|数)|人数|把数|选手数/gu,token=>{
    wanted.add(/选手|人/.test(token)?'people':/场|比赛|赛事/.test(token)?'events':'attempts');
    return '';
  });
  return {rest, measures:[...wanted]};
}

function measureNames(measures?:AnnualMeasure[]) {
  return measures?.map(m=>m==='people'?'人数':m==='events'?'场次':'把数').join('、');
}

function annualThresholdCount(question:string): Count | undefined {
  const q=clean(question);
  if (!/sub|WCA|三阶|3[x×]3|单次|魔方|成绩|破[三3]/i.test(q)) return;
  const period=periodPattern.exec(q);
  const cutoff=secondsPattern.exec(q);
  const target=cutoff ?? /达标|破线/u.exec(q);
  if (!target) return;
  if (cutoff && cutoff[1] && !/^sub/i.test(cutoff[1]) && !cutoff[3]) return;
  const {rest,measures}=countUnits(q.replace(target[0],'').replace(period?.[0] ?? '',''));
  if (!measures.length || rest.replace(/涉及|来自|出现在|赛事|选手|以及|和|都要|、|请问|请|帮我|统计一下|统计|查一下|全球|全世界|世界范围内|WCA|正式|官方|比赛|三阶|3[x×]3|魔方|单次|成绩|一共|共有|总共|总计|出现|有|的|在|中|了|呢|[,。?]/giu,'')) return;
  const result=cutoff ? threshold(cutoff) : {};
  if (result.seconds && !valid(result.seconds)) return;
  return {period:period?.[0],...result,...(measures.length===1 && measures[0]==='attempts'?{}:{measures})};
}

const baseQuestion=(period:string,seconds?:string,boundary?:Boundary)=>
  period+'全球三阶单次有多少把'+(!seconds?'达标':boundary==='ask'?seconds+'秒以内':
    (boundary==='inclusive'?'不超过':'低于')+seconds+'秒')+'？';
const yearPrompt=(seconds?:string,boundary?:Boundary)=>
  '你想统计哪一年的全球三阶'+(!seconds?'达标':boundary==='inclusive'?'不超过 '+seconds+' 秒':boundary==='ask'?seconds+' 秒以内':' sub'+seconds+' ')+'成绩？也可以输入具体年份。';
const cutoffPrompt=(period:string)=>period+'的全球三阶单次，低于多少秒算达标？也可以输入其他秒数。';

export function thresholdClarification({period,seconds,boundary,measures}:Count): AssistantAnswer {
  const qualify=(text:string)=>measures ? text.replace('有多少把','').replace('？','，统计'+measureNames(measures)+'？') : text;
  const suffix=measures?'统计'+measureNames(measures)+'。':'';
  if (period && seconds && boundary==='ask') {
    return {answer:period+'全球三阶单次统计中，刚好 '+seconds+' 秒的成绩算达标吗？',sources:[],
      clarificationOptions: (['strict','inclusive'] as const).map(b=>({
        label:(b==='strict'?'低于 ':'不超过 ')+seconds+' 秒',reply:qualify(baseQuestion(period,seconds,b)),
      }))};
  }
  const options=period ? ['3','5','10'].map(v=>({label:'低于 '+v+' 秒',reply:qualify(baseQuestion(period,v))})) :
    ['今年','去年'].map(year=>({label:year,reply:qualify(baseQuestion(year,seconds,boundary))}));
  return {answer:(period?cutoffPrompt(period):yearPrompt(seconds,boundary))+suffix,clarificationOptions:options,sources:[]};
}

function revise(q:string, prior:Count):Count|undefined {
  const period=periodPattern.exec(q)?.[0];
  let rest=q.replace(period ?? '','');
  const match=secondsPattern.exec(rest);
  if (match) rest=rest.replace(match[0],'');
  const change=match ? threshold(match) : {};
  // A duration without a new comparator is an edit to the value only.
  // Accept one edit per field and reject conflicting or leftover operands.
  const equal=/(?:等于|刚好)(\d+(?:\.\d{1,2})?)秒的?/.exec(rest);
  if (equal) {
    if (Number(equal[1])!==Number(prior.seconds)) return;
    rest=rest.replace(equal[0],'');
  }
  const toggle=/(?:不含等号|去掉等号|不算等于|排除刚好达标的|严格(?:低于|小于)|不包含等号|不含|不算|含等号|包含等号|含等于|等于也算|算上等号|等号也算(?:进去)?|不超过|小于等于|算上|包含)/u.exec(rest);
  if (toggle) {
    if (change.boundary) return;
    change.boundary=/^不(?!超过)|严格|排除|去掉/.test(toggle[0])?'strict':'inclusive';
    rest=rest.replace(toggle[0],'');
  } else if (equal) return;
  const value=/(\d+(?:\.\d{1,2})?)秒/.exec(rest);
  if (value && !match) {
    if (!/改|换|调|门槛|阈值/.test(rest)) return;
    change.seconds=value[1];
    rest=rest.replace(value[0],'');
  }
  const units=countUnits(rest);
  if (units.measures.length) {
    change.measures=units.measures;
    rest=units.rest.replace(/只看|改看|只要|只统计|涉及|来自|共有|一共|有|做到|和|以及|、|都要|统计|达标/g,'');
  }
  if (!period && !change.seconds && !change.boundary && !change.measures) return;
  if (change.seconds && !valid(change.seconds)) return;
  if (rest.replace(/那|再|只|把|换成|换到|换|改看|改成|改回|改为|改到|改|调到|调成|看|年份|到|门槛|阈值|还是|的|呢|,|其他不变|其余不变/g,'')) return;
  return {...prior,period:period ?? prior.period,...change};
}

export function thresholdRequest(question:string,history:AssistantMessage[],scope?:QueryScope):Count|undefined {
  const current=annualThresholdCount(question);
  const last=history.at(-1);
  const lastAnswer=last?.role==='assistant'?last.content.trim():'';
  const suffix=/统计((?:把数|人数|场次)(?:、(?:把数|人数|场次)){0,2})。$/.exec(lastAnswer);
  const pending=suffix?{measures:countUnits(suffix[1]).measures}:{};
  const prompt=suffix?lastAnswer.slice(0,suffix.index):lastAnswer;
  const q=clean(question);
  const ordinal=/^(?:我?选)?第([一二三四五六七八九1-9])(?:个|项)?$/u.exec(q)?.[1];
  const index=ordinal ? ('一二三四五六七八九'.includes(ordinal)?'一二三四五六七八九'.indexOf(ordinal):Number(ordinal)-1) : -1;
  if(scope?.kind==='annual-pending'){
    if(current)return {...current,period:current.period ?? (scope.year?scope.year+'年':undefined)};
    const previous:Count={period:scope.year?scope.year+'年':undefined,
      seconds:scope.cutoff?String(scope.cutoff/100):undefined,boundary:scope.boundary,measures:scope.measures};
    if(!scope.year){
      const period=['今年','去年'][index] ?? /^(?:只看|就看|看|选|按)?(今年|去年|(?:19|20)\d{2}年?)(?:算|统计)?$/u.exec(q)?.[1];
      if(period)return {...previous,period:period.replace(/(\d)$/u,'$1年')};
    }else{
      const value=['3','5','10'][index] ?? /^(\d+(?:\.\d{1,2})?)秒?$/u.exec(q)?.[1];
      if(value && valid(value))return {...previous,seconds:value,boundary:'strict'};
    }
    if(ordinal || /^(?:不确定|没想好|再说一次)$/u.test(q))return previous;
    return revise(q,previous);
  }
  if (scope?.kind==='annual-attempts') {
    const previous:Count={period:scope.year+'年',seconds:String(scope.cutoff/100),boundary:scope.boundary,measures:scope.measures};
    if (current) return {...current,period:current.period ?? previous.period};
    if (scope.boundary==='ask' && /^(算|是|包括)$/.test(q)) return {...previous,boundary:'inclusive'};
    if (scope.boundary==='ask' && ordinal) return {...previous,boundary:index===0?'strict':index===1?'inclusive':'ask'};
    return revise(q,previous);
  }
  // Existing conversations saved before the structured scope was introduced.
  const known=/按已导入的 WCA 比赛成绩，(\d{4}) 年全球三阶有效单次(严格低于|不超过) (\d+(?:\.\d+)?) 秒的共有/.exec(prompt);
  if (known && current) return {...current,period:current.period ?? known[1]+'年',seconds:current.seconds ?? known[3]};
  const priorSeconds=/全球三阶(?: sub|不超过 )?([0-9.]+)(?: 秒| 秒以内)?/u.exec(prompt)?.[1];
  const boundary=prompt.includes('以内')?'ask':prompt.includes('不超过')?'inclusive':'strict';
  const priorPeriod=/^(今年|去年|(?:19|20)\d{2}年)的全球三阶单次/u.exec(prompt)?.[1];
  if (prompt===yearPrompt(priorSeconds,boundary)) {
    const value=['今年','去年'][index] ?? /^(?:只看|就看|看|选|按)?(今年|去年|(?:19|20)\d{2}年?)(?:算|统计)?$/u.exec(q)?.[1];
    if (value) return {...pending,period:value.replace(/(\d)$/u,'$1年'),seconds:priorSeconds,boundary};
    if (ordinal || /^(?:不确定|没想好|再说一次)$/u.test(q)) return {...pending,seconds:priorSeconds,boundary};
  }
  if (priorPeriod && prompt===cutoffPrompt(priorPeriod)) {
    const value=['3','5','10'][index] ?? /^(?:sub-?|低于|小于|不到)?(\d+(?:\.\d{1,2})?)秒?$/iu.exec(q)?.[1];
    if (value && valid(value)) return {...pending,period:priorPeriod,seconds:value};
    if (value || ordinal || /^(?:不确定|没想好|再说一次)$/u.test(q)) return {...pending,period:priorPeriod};
  }
  return current;
}

// Only reuse a verified pair for a fully understood, adjacent change. The
// displayed score is never carried forward; each year is queried again.
function pairEdit(question:string,scope?: QueryScope) {
  if (scope?.kind!=='annual-pair') return;
  const q=clean(question);
  const year=periodPattern.exec(q)?.[0];
  const {rest,order,conflict}=displayEdit(q.replace(year ?? '',''));
  if(conflict)return;
  const metric=/(?:谁|哪个|哪位)?(?:更)?(?:稳定性|稳定|稳|快)|标准差|有效轮(?:次)?数|最佳平均/g;
  const parts=rest.match(metric) ?? [];
  const stability=parts.some(t=>/稳|标准差/.test(t));
  const best=parts.some(t=>/快|最佳平均/.test(t));
  const view:AnnualPair['view']=stability?(best?'both':'stability'):best?'best':parts.length?'rounds':scope.view;
  if (!year && !order && !parts.length) return;
  if (rest.replace(metric,'').replace(/其他不变|其余不变|只换成|只|一下|然后|接着|换成|换到|改成|改为|改看|只看|看|那|再|两人|他们|呢|的|和|、|,|把|请|也/g,'')) return;
  const {pair:ids,reversed}=orderPair(scope.ids,!!scope.reversed,order);
  return {period:year ?? scope.year+'年',ids,view,reversed};
}

export function revisePair(question:string,scope?:QueryScope) {
  const edit=pairEdit(question,scope);
  if(edit)return {request:'对比'+edit.period+edit.ids.join('和')+'的三阶平均',view:edit.view};
}

export function annualIntent(question:string,history:AssistantMessage[],scope?:QueryScope) {
  const count=thresholdRequest(question,history,scope);
  if(count)return {kind:'threshold' as const,count};
  const pair=pairEdit(question,scope);
  if(pair)return {kind:'comparison' as const,pair};
}
