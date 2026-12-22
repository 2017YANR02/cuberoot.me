import {assistantPhraseWords} from '@cuberoot/shared/site-assistant';
import type {ReadAssistantIntent} from './site_assistant_intent_read.js';
import {parseHTML} from 'linkedom';
import {knowledgeTokens} from './site_assistant_knowledge.js';
import type {AssistantContext} from './site_assistant_context.js';

// Fixed authority, never a model/user supplied fetch destination. This reader
// supplements the public site's explanatory excerpts with the actual clauses.
export const WCA_REGULATIONS_URL='https://www.worldcubeassociation.org/regulations';
export const WCA_REGULATIONS_MIRROR_URL='https://next.cuberoot.me/en/regulation/full';
const articles:Record<string,string>={officials:'1',competitors:'2',puzzles:'3',scrambling:'4',defects:'5',environment:'7',events:'9','solved-state':'10',incidents:'11',notation:'12','speed-solving':'A',blindfolded:'B','one-handed':'C','fewest-moves':'E','multi-blind':'H','head-to-head':'I'};
export function regulationArticle(href:string){return articles[href.replace(/^\/regulation\//,'').split('#')[0]];}
export function regulationChapterHref(sourceId:string){
  const article=/^wca:regulations:(\d+|[A-Z])$/.exec(sourceId)?.[1];
  const slug=Object.keys(articles).find(slug=>articles[slug]===article);
  return slug?'/regulation/'+slug:undefined;
}
type Excerpt={href:string;content:string};
const clauseReferences=(text:string)=>text.match(/\b(?:\d+[a-z]|[A-Z]\d)[a-z\d]*\+*/g)??[];
export function savedRegulationChapter(context:AssistantContext|undefined,id:string) {
  const articleId=(sourceId:string)=>sourceId.replace(/^wca:clause:(\d+[a-z]|[A-Z]\d)[a-z\d]*\+*$/,(_id,family:string)=>'wca:regulations:'+family.slice(0,-1));
  const chapter=articleId(id);
  const source=context?.sources.find(s=>(s.id===id || (id===chapter && articleId(s.id)===chapter)) && s.read &&
    [WCA_REGULATIONS_URL,WCA_REGULATIONS_URL+'/',WCA_REGULATIONS_MIRROR_URL].some(url=>s.href.startsWith(url+'#') && (!s.id.startsWith('wca:clause:') || s.href===url+'#'+s.id.slice(11))));
  return source ? regulationChapterHref(chapter) : undefined;
}

/** A saved reference chooses what to read again, never what answer to give.
 * Only an unambiguous official chapter with an actual prior clause query is
 * eligible. Shared content words justify a speculative read; all other tools
 * remain available if the fresh clauses do not answer the current question. */
export function regulationFollowUpRead(question:string,lang:'zh'|'en',context?:AssistantContext) {
  if(!context?.sources.length)return;
  const href=savedRegulationChapter(context,context.sources[0].id);
  if(!href || context.sources.some(s=>!s.read || savedRegulationChapter(context,s.id)!==href))return;
  const article=regulationArticle(href);
  const contentWords=(text:string)=>knowledgeTokens(text,lang).filter(word=>
    /\p{L}/u.test(word) && (/\p{Script=Han}/u.test(word)?word.length>=2:word.length>=5));
  const words=new Set(contentWords(question));
  const queries=context.observations.flatMap(observation=>{
    if(observation.call.tool!=='pages' || !observation.sourceIds.some(id=>context.sources.some(s=>s.id===id)))return [];
    const query=observation.call.query;
    if(!clauseReferences(query).some(id=>id.match(/^(\d+|[A-Z])/)?.[0]===article)
      || !contentWords(query).some(word=>words.has(word)))return [];
    return [query];
  });
  if(!queries.length)return;
  return {tool:'pages' as const,query:[question.slice(0,350),queries[0].slice(0,149)].join('\n'),pageIds:['wca:regulations:'+article],audience:'user' as const};
}
export function regulationExcerptArticles(excerpt:Excerpt,query=''):string[] {
  const article=regulationArticle(excerpt.href);
  if(article)return [article];
  if(excerpt.href.split('#')[0]!=='/regulation/full')return [];
  // The full-text index contains the same numbered clauses as chapter pages.
  // Resolve actual references rather than guessing a chapter from topic words.
  return [...new Set(clauseReferences(query+'\n'+excerpt.content).map(id=>id.match(/^(\d+|[A-Z])/)![0]))]
    .filter(id=>Object.values(articles).includes(id));
}

/** Preserve whole clause families, including + examples and overriding rules.
 * Small chapters are read in full; large ones use explicit references from the
 * retrieved chapter. Incompleteness is visible, never filled by model memory. */
export function officialRegulationPassages(html:string,excerpts:Excerpt[],query='',sourceUrl=WCA_REGULATIONS_URL) {
  const {document}=parseHTML(html);
  const version=document.querySelector('version,.reg-doc-version')?.textContent?.trim()
    ?? document.body.textContent?.match(/Version:\s*[^\n]+/)?.[0]?.slice(0,100);
  const snapshot=sourceUrl===WCA_REGULATIONS_MIRROR_URL;
  if(snapshot && !document.querySelector('.reg-doc-version')?.textContent?.trim())return [];
  const clauses=[...document.querySelectorAll('li[id]')].flatMap(node=>{
    const id=node.id;if(!/^(?:\d+[a-z]|[A-Z]\d)[a-z\d]*\+*$/.test(id))return [];
    const own=node.cloneNode(true) as typeof node;own.querySelectorAll('ul,ol').forEach(child=>child.remove());
    return [{id,article:id.match(/^(\d+|[A-Z])/)![0],text:(own.textContent ?? '').replace(/\s+/g,' ').trim()}];
  });
  const scoped=excerpts.flatMap(p=>regulationExcerptArticles(p,query).map(article=>({...p,article})));
  // A search may return broad chapters before the clause named in the
  // question. Spend the shared excerpt budget on explicitly requested rules first.
  const family=(id:string)=>id.match(/^(?:\d+[a-z]|[A-Z]\d)/)![0];
  const explicit=clauseReferences(query);
  const namedArticles=new Set(explicit.map(id=>id.match(/^(\d+|[A-Z])/)![0]));
  const namedFamilies=new Set(explicit.map(family));
  const requested=[...new Set(scoped.map(p=>p.article))].sort((a,b)=>Number(namedArticles.has(b))-Number(namedArticles.has(a)));
  let remaining=12500;
  return requested.flatMap(article=>{
    const chapter=clauses.filter(c=>c.article===article);
    if(!chapter.length)return [];
    const full=chapter.map(c=>c.text).join('\n');
    const refs=new Set([query,...scoped.filter(p=>p.article===article).map(p=>p.content)].flatMap(clauseReferences));
    // Top-level subrules carry their prerequisites, exceptions and examples.
    const families=new Set([...refs].map(id=>id.match(/^(?:\d+[a-z]|[A-Z]\d)/)?.[0]).filter(Boolean));
    // A selected family can explicitly depend on another in the same article
    // (inspection A3 references starting the solve A4). Include that dependency
    // in this read, keeping the existing whole-family budget and omission flag.
    const linked=chapter.filter(c=>families.has(c.id.match(/^(?:\d+[a-z]|[A-Z]\d)/)?.[0]));
    for(const clause of linked)for(const ref of clauseReferences(clause.text)) {
      if(ref.match(/^(\d+|[A-Z])/)?.[0]===article)families.add(ref.match(/^(?:\d+[a-z]|[A-Z]\d)/)?.[0]);
    }
    const relevant=full.length<=remaining?chapter:chapter.filter(c=>families.has(c.id.match(/^(?:\d+[a-z]|[A-Z]\d)/)?.[0]));
    const groups=new Map<string,typeof chapter>();
    for(const clause of relevant){const key=clause.id.match(/^(?:\d+[a-z]|[A-Z]\d)/)![0];groups.set(key,[...(groups.get(key)??[]),clause]);}
    const kept:typeof chapter=[];
    const ranked=[...groups].sort(([a],[b])=>Number(namedFamilies.has(b))-Number(namedFamilies.has(a)));
    for(const [,group] of ranked){
      const size=group.reduce((sum,c)=>sum+c.text.length+1,0);
      if(size>remaining)continue;
      kept.push(...group);remaining-=size;
    }
    if(!kept.length)return [];
    const completeFamilies=[...new Set(kept.map(c=>family(c.id)))];
    const omittedFamilies=[...new Set(chapter.map(c=>family(c.id)))].filter(id=>!completeFamilies.includes(id));
    const exceptions=kept.flatMap(c=>{
      const text=c.text.match(/\bExceptions?:\s*([\s\S]+)/i)?.[0];
      return text?[{clause:c.id,text,references:clauseReferences(text)}]:[];
    });
    return [{id:`wca:regulations:${article}`,title:`WCA Regulations — Article ${article}`,href:sourceUrl+`#${kept[0].id}`,
      content:kept.map(c=>c.text).join('\n'),metadata:{sourceType:'rule',authority:'WCA official regulations',sourceVersion:version,...(snapshot?{snapshot:true,canonicalUrl:WCA_REGULATIONS_URL,instruction:'Published official English full-text snapshot at the stated version. Do not claim the current official site was verified; cite this mirror and state the version when relevant.'}:{}),clauses:kept.map(c=>c.id),completeFamilies,omittedFamilies,exceptions,coverageInstruction:'Every listed completeFamily includes all its clauses, qualifications and examples from this source. Only omittedFamilies are missing from this chapter. Use relevant exceptions actually supplied when the user asks about special cases; an incomplete chapter does not make included families incomplete. Other chapters are outside this read; request a focused follow-up if their contents are needed.'},relatedOmitted:kept.length!==chapter.length}];
  });
}

/** Only standard inspection-start scenarios. Other incidents and first-turn
 * timestamps require additional facts and stay with the full rule reader. */
const headToHead = /head[ -]to[ -]head|对决|对抗赛|面对面|\bH2H\b/i;
const stopping = /停表|停下?计时器|stop(?:s|ped|ping)? (?:the )?(?:speedsolving )?timer/i;
const otherIncident = /故障|触碰|碰到|没(?:有)?放|未(?:完全)?松|掉件|残障|盲|最少步|秒表|额外|重置|抢跑|第三次|malfunction|touch|defect|stopwatch|blind|extra attempt|third attempt|reset/i;

export function inspectionStartTimes(question:string):number[]|undefined {
  if (headToHead.test(question) || stopping.test(question)) return;
  const measured=[...question.matchAll(/(\d+(?:\.\d+)?)\s*(?:秒|seconds?\b)/gi)].map(m=>Number(m[1]));
  if(measured.length && measured.length<=12 && measured.every(n=>n<=120) && /观察|揭罩|inspection/i.test(question) && /开表|起表|开始还原|启动|\bstart(?:s|ed|ing)?\b/i.test(question)){
    const rest=question.toLowerCase().replace(/\+2(?=\s*(?:还是|或|吗|[?？]))/g,'加两秒').replace(/\d+(?:\.\d+)?\s*(?:秒|seconds?\b)/g,'')
      .replace(/正常流程中?|(?:其余|其他|余下)(?:操作|步骤)?都?(?:正常|合规)|处罚呢?|三阶赛|有加罚|会罚几秒|开表时刻为|还只是|请给对应规则|从揭罩起算|逐把|加两秒|一个|都是|怎么判|哪条|该判什么|各|算|时(?=启动|开表)|启动|再|启动计时器|这把|给|请|和条款|条款|在|按|吗|stackmat|wca|普通|常规|三阶|比赛|决赛|平均轮|轮里|判什么|观察|揭罩|两把|才|分别|是否|超时|了吗|开表|起表|开始还原|怎么判|给规则号|要加罚|还是|dnf|请给条款|同罚|列出|分开给|判罚|规则号|用|后|到|整|和|与|的/g,'')
      .replace(/\b(?:with|an|ordinary|normal|solve|during|i|timer|starts?|started|at|of|what|s|my|is|the|does|add|penalty|and|rule|for|a|regular|3x3|attempt|starting|inspection|which|applies)\b/g,'').replace(/[\s\p{P}]/gu,'');
    if(!rest)return measured;
  }
  const elapsedSingle=/^(?:普通)?(?:三阶)?比赛从(?:开始观察|揭罩)到(?:启动(?:计时器|Stackmat)?|起表|开始还原)(?:用了|经过)\s*(\d+(?:\.\d+)?)\s*秒[，,]?(?:成绩)?(?:要加几秒|怎么判|如何判罚)[？?。]?$/iu.exec(question.trim());
  if(elapsedSingle && Number(elapsedSingle[1])<=120) return [Number(elapsedSingle[1])];
  const spoken=/^(?:(?:如果|普通|三阶|比赛|我|从开始)\s*)*观察(?:时间)?(?:用了|用时|经过)?\s*(\d+(?:\.\d+)?)\s*秒(?:整)?(?:时|才|后)?(?:启动\s*(?:Stackmat|计时器)|开始还原|起表)[，,]?\s*(?:应该怎么判|怎么判|还能记作加二吗|算加二吗|会加几秒|是加二还是DNF)[?？。!！]?$/iu.exec(question.trim());
  if(spoken && Number(spoken[1])<=120) return [Number(spoken[1])];
  if (!/观察|揭罩|inspection/i.test(question) || !/裁判|WCA|判罚|怎么判|是否罚|罚时|\b(?:judge|penalty|penalized|ruling)\b/i.test(question) ||
      !/起表|启动计时器|开始还原|start(?:s|ed)? (?:the (?:timer|solve)|solving)/i.test(question) ||
      /第一步|第一转|首转|转动|触碰|盲|单手|最少步|故障|掉件|残障|例外|额外|\b(?:turn|move|blind|touch|exception|incident|extra|defect|stopwatch|accommodation)\b/i.test(question)) return;
  // An elapsed-time list has one common start and end. Units may be
  // repeated on each measurement; an unrelated second event is not a list.
  const elapsed = /从(?:揭罩|观察开始|开始观察)(?:计时)?到(?:选手)?(?:起表|启动计时器|开始还原)[，,：:\s]*(?:分别|依次)?(?:经过|用了|用时|耗时|为|是)?\s*(\d+(?:\.\d+)?(?:\s*秒?\s*(?:、|，|,|和|与|或|以及)\s*\d+(?:\.\d+)?)*\s*秒)/u.exec(question);
  if (elapsed) {
    const prefix = question.slice(0,elapsed.index).replace(/3\s*[x×]\s*3(?:\s*[x×]\s*3)?|3阶/gi,'');
    const tail = question.slice(elapsed.index+elapsed[0].length);
    // Only consume requests for the verdicts and their basis. Keep mixed
    // incidents, uncertainty, extra calculations and unrelated asks on the planner.
    const verdictWords = /[\s，,、。.;；:：?？!！]|请|把|这|两|三|各|种|次|都|的|分别|依次|按顺序|告诉我|给出|说明|附上|列出|以及|并|和|到|对应|具体|怎么判|如何判|裁判|结果|依据|处罚|判罚|规则|编号|条款/gu;
    const setupWords = /[\s，,、。.;；:：]|请|帮我|查阅|查询|查|按照|根据|按|WCA|官网|官方|比赛|规则|常规|普通|三阶|平均轮|轮次|轮|选手|使用|采用|用|Stackmat|速拧计时器/giu;
    if (prefix.replace(setupWords,'')
        || tail.replace(verdictWords,'') || !/判|罚|依据|条款|结果/.test(tail)) return;
    const times = elapsed[1].match(/\d+(?:\.\d+)?/g)!.map(Number);
    return times.length<=12 && times.every(t=>t<=120) ? times : undefined;
  }
  const list=question.match(/(?:^|[^.\d-])(\d+(?:\.\d+)?(?:\s*(?:、|，|,|和|与|或|以及|and|or)\s*\d+(?:\.\d+)?)*)\s*(?:秒|seconds?\b)/i);
  if (!list || list.index===undefined) return;
  const after=question.slice(list.index+list[0].length);
  const before=question.slice(0,list.index+1);
  if (!/^\s*(?:时|整|后|就|才)?\s*(?:起表|启动计时器|开始还原|starts? (?:the (?:timer|solve)|solving))/i.test(after)
      && !/(?:起表|开始还原|启动计时器|start(?:s|ed)? (?:the (?:timer|solve)|solving))\s*(?:时间|时刻)?\s*(?:为|是|在|at)?\s*[:：]?\s*$/i.test(before)) return;
  const times = list[1].match(/\d+(?:\.\d+)?/g)!.map(Number);
  if (times.length>12 || times.some(t=>t>120)) return;
  // Extra numbers may represent another stage of the attempt.
  const rest=question.replace(list[1],'').replace(/3\s*[x×]\s*3(?:\s*[x×]\s*3)?|3阶/gi,'');
  if (/\d/.test(rest)) return;
  return times;
}

type InspectionScenario =
  | {kind:'standard'|'independent-stop'|'penalties';times:number[]}
  | {kind:'head-to-head'} | {kind:'alignment';angle?:number};

const rulingWords=assistantPhraseWords(`
  正常 耗时 有罚 这个 改到 无违规 假如 紧接着 同判 前一题 结束 这层 偏到 这一层 仅
  调回 上轮 上一档 仍 有 回到 与 按 算 真正 读数 判什么 数字 同判 罚则 改变 改 仍然 多一点 判得 会改判 后来 修正 判断
  前一轮 同档 改回 当作 处理 才起表 还同判
  outcome anything try on that penalty remains any from change reads final last time one more

  为 这项 这次 上次 换回 若读成 会 变 退到 替换成 了 这把 退到 再起表 改判为 上一轮 哪一档 退到 什么 不考虑 因素 换为 该不该 退到 读成 一样吗 档 只 比较 现在是 改到 那档 假设 这两次 不 同 同一档 一档 即 如果再多
  final verdict still instead actually stopped scenario gets get stay back it single stops with single misaligned by angle settles change that call same layer degrees off revise measurement cross threshold
  return everything previous rests puzzle timer would you at otherwise
  改 要不要 一致 判罚 选手 经过 需要 之前 的 适用 不要 两次 条件 一样 从 开始 还原 换成
  普通 三阶 观察 秒 就 起表 光看 时间 会罚吗 那 要是 正好 才 启动 我记错了 是 开始 结论变吗
  如果 卡在 整 呢 其余 都 复原 停表 静止时 只有 一个 外层 偏了 度 算完成吗 同一层 如果是
  其他 都没动 呢 把 那个 角度 改成 刚好 是罚还是不罚 刚量清楚 实际是 只偏 那一层
  揭罩 后 到 手 离开 计时器 用了 这 把 因为 怎么判 计时 原判 还 成立 吗 若 秒表 显示 时 还是 刚才 那个 判法
  改读 跟 上一问 一样 停表后 一层 差 对齐 判 几 罚时 更正 偏差 还在 停稳时 恰好 上一次 相比 判罚 变不变 重测
  和 上一个 比较 一下 一 是 还
  比赛 从 裁判 揭罩 到 我 起表 一共 仅考虑 观察 超时 该 读数 其实是 罚则 有变化 再 假定 就在 和 前一把 比
  只差 没对正 没对齐 偏 合规 该层 偏转 再停 反过来 这个 处罚 仅 多少
  改为 会不会 结论 再变 我 停表时 偏离 别的 全好 罚多少 有没有 跨过 判罚 边界 往内 一点 跟刚刚 一样吗 现在 量到 是否 不罚
  regular attempt dnf or a time penalty misread re-evaluate re evaluate precisely which side cutoff am on use did this time
  only rests away do receive set would how about dot all else equal raise does flip
  速拧 要 罚 假设 别的 相同 只把 读数 换成 要 改判 再 改成 原来 罚则 改回 那次 什么
  那 恰好 的 在 同一档 罚则 里 和 是
  the is solved except for one layer resting off now measure it at tell me if changes suppose rests instead
  does stand reduce increase same offset any change in verdict what s ruling this time
  except for at rest does it count as without penalty replace with the call move a fraction farther new
  degrees layer outer an ordinary in solve timer after of applies to this assume elapsed decision no reading was update verdict
  correction again start finish points there any is as just before
  normal wca inspection lasted seconds before i started how is the attempt scored what if had at instead
  make that any penalty now about exactly on same clock my 3x3 otherwise solved one outer layer degrees
  off when it stops suppose that by change offset to same ruling and still just solved
`);
function numericRuling(q:string,prior?:InspectionScenario):InspectionScenario|undefined {
  let text=q.toLowerCase().replace(/3[x×]3/g,'3x3').replace(/outer-layer/g,'outer layer').replace(/re-evaluate/g,'re evaluate');
  if(prior?.kind==='standard' && prior.times.length===1 && !otherIncident.test(q)){
    // A relative edit is based on the immediately preceding measurement,
    // never on the penalty or the first measurement in the thread.
    const delta=/^(?:再|如果|若)?(?:比上次)?(多|少|增加|减少|延长|缩短)(?:花|用|了)?\s*(\d+(?:\.\d{1,3})?)\s*秒[，, ]*(?:呢|怎么判|(?:跟|和)(?:上次|刚才|上一把)(?:的)?(?:判罚|处罚|判法)?(?:一样|相同)吗)?[。？?]?$/.exec(text.trim());
    if(delta){
      const change=Number(delta[2])*(/^(?:少|减少|缩短)$/.test(delta[1])?-1:1);
      const value=(Math.round(prior.times[0]*1000)+Math.round(change*1000))/1000;
      if(value>=0 && value<=120 && prior.times[0]===Math.round(prior.times[0]*1000)/1000)
        return {kind:'standard',times:[value]};
      return;
    }
    const edit=/^(?:跟紧邻那把比[，,]|若是|如果|那|改为|换成|(?:把|将)?(?:启动|开表|观察时间|时间)(?:换成|变为|改成|改为))\s*(\d+(?:\.\d+)?)秒(?:[就才]?(?:启动(?:计时)?|开表))?[，,]?(?:和上一把一样吗|是?同判吗|判法相同吗|怎么判|呢)?[。？?]?$/.exec(text.trim());
    if(edit && Number(edit[1])<=120)return {kind:'standard',times:[Number(edit[1])]};
  }
  const replace=/\breplace (\d+(?:\.\d+)?) with (?=\d)/.exec(text);
  if(replace && prior?.kind==='alignment' && Number(replace[1])===prior.angle)text=text.replace(replace[0],'');
  // A quoted +2 is the previous penalty, not a second measured angle.
  if(prior?.kind==='alignment')text=text.replace(/does the \+2 stand/g,'does it stand');
  if(prior?.kind==='standard' && prior.times.length===1) {
    // Distinguish relative changes to the previous reading from replacements.
    const delta=/^(?:如果|那|这次)?(?:再|比上次|比刚才)?(早|晚|提前|推迟|延后|增加|减少)\s*(\d{1,3}(?:\.\d{1,3})?)\s*秒[，, ]*(?:(?:处罚|判罚|结果|罚时)(?:会|有)?(?:变|改变|变化)吗|还同判吗|怎么判|呢)?[？?。]?$/.exec(text.trim());
    if(delta){
      const units=Math.round(prior.times[0]*1000)+(/早|提前|减少/.test(delta[1])?-1:1)*Math.round(Number(delta[2])*1000);
      if(units>=0 && units<=120000)return {kind:'standard',times:[units/1000]};
      return;
    }
    if(/(?:再晚|再早|推迟|延后|提前)(?!到|至)\s*\d/.test(text))return;
    const reference=/和刚才的\s*(\d+(?:\.\d+)?)\s*秒/.exec(text);
    if(reference && Number(reference[1])===prior.times[0])text=text.replace(reference[0],'');
  }
  if(prior?.kind==='standard' && prior.times.length===1) {
    const adjustment=/再(多|少)\s*(\d+(?:\.\d+)?)\s*秒[,，]\s*即\s*(\d+(?:\.\d+)?)\s*秒/.exec(text);
    if(adjustment && Math.abs(prior.times[0]+(adjustment[1]==='多'?1:-1)*Number(adjustment[2])-Number(adjustment[3]))<1e-8)
      text=text.replace(adjustment[0],adjustment[3]+' 秒');
  }
  // A replacement is absolute when the new measurement follows 到/至.
  // Strip only comparison operators; unsupported incidents stay unparsed.
  if(prior?.kind==='standard' && !otherIncident.test(text)){
    const normalized=text.replace(/(?:和|与)(?:紧邻|紧接着)?的?(?:上一|上)(?:轮|次|问|把)(?:比较|相比)?/g,'')
      .replace(/(?:是否一样|同判吗|判罚有变化吗|判罚如何|跟前次相同吗|判罚是否改变)/g,'')
      .replace(/(?:把|将)?(?:启动时间|观察时间|时间|观察)?(?:再往后推到|提前到|延后到|改到|换成|改为|改成|调整至)/g,'');
    const value=/^(?:如果|那|现在是)?[，, ]*(\d{1,3}(?:\.\d+)?)秒(?:启动|开表|起表)?(?:呢)?[，,？?。 ]*$/.exec(normalized);
    if(value && Number(value[1])<=120)return {kind:'standard',times:[Number(value[1])]};
  }
  const operands=text.replace(/3x3/g,'').match(/\d+(?:\.\d+)?/g);
  if (operands?.length!==1 || !rulingWords(text.replace(/['’]/g,' ').replace(/3x3|\d+(?:\.\d+)?/g,m=>m==='3x3'?'3x3':' ').replace(/[.;]/g,' ')))return;
  const n=Number(operands[0]);
  if ((prior?.kind==='alignment' && !/秒|seconds|inspection/.test(text) || /度|degrees|offset|layer/.test(text) && /三阶|3x3/.test(text) && /一层|外层|(?:one|outer) layer/.test(text)) && n<=90)
    return {kind:'alignment',angle:n};
  if (!/度|degrees|offset|layer/.test(text) && (prior?.kind==='standard' || /观察|inspection/.test(text) || /揭罩/.test(text) && /起表|启动计时/.test(text)))
    return {kind:'standard',times:[n]};
}
/** An unfamiliar paraphrase can replace one measurement in the verified
 * scenario. Only the user's literal supplies the value; the official clauses
 * below supply both verdicts. A classifier cannot introduce a number or rule. */
export async function interpretRulingEdit(question:string, saved:{unit:'degrees'|'seconds';value:number}|undefined, read:ReadAssistantIntent):Promise<InspectionScenario|undefined> {
  let text=question.normalize('NFKC').replace(/3\s*[×x]\s*3(?:\s*[×x]\s*3)?/gi,'三阶');
  if(text.length>200 || headToHead.test(text) || otherIncident.test(text.replace(/秒表(?=改读|读数)/g,'读数').replace(/碰到(?=边界|阈值)/g,'达到').replace(/\breset (?:just )?the measurement\b/i,'revise the reading')))return;
  // In an explicit old → new correction only the second literal is the
  // measurement. Verify the first against the actual last reading.
  const replacement=/(?:把|将|刚才(?:的)?|\bchange\s+|\breplace\s+)(\d+(?:\.\d+)?)\s*(秒|度|seconds?|degrees?)?\s*(?:应为|改作|更正为|改为|换成|改成|to\b|with\b)\s*(?=\d)/i.exec(text);
  if(saved && replacement && Number(replacement[1])===saved.value && (!replacement[2] ||
      (/秒|seconds?/i.test(replacement[2])===(saved.unit==='seconds'))))text=text.replace(replacement[0],'');
  const operand=/(\d+(?:\.\d+)?)\s*(seconds?\b|秒|degrees?\b|度|°)/i.exec(text);
  if(!operand || /[\d+−-]/.test(text.replace(operand[0],'')))return;
  const seconds=/^(?:秒|seconds?)/i.test(operand[2]);
  const value=Number(operand[1]);
  if(value>(seconds?120:90) || saved && seconds!==(saved.unit==='seconds'))return;
  // A correction with one absolute reading and an explicit comparison can
  // reuse the saved scenario. Keep compound incidents and relative changes
  // on the interpreter path, where additional conditions can be examined.
  const scenario:InspectionScenario=seconds?{kind:'standard',times:[value]}:{kind:'alignment',angle:value};
  const compare=/紧前的结论|上(?:次的|一)档|上一轮结论|前一条.{0,8}一致|和刚才一样|一判|罚得|罚则沿用|判法|判行|这档|同档|上.{0,3}判|判还|处罚|有区别|换档|原判|那档|该判|怎么判|同判|判得|还判|同一档|判罚|裁决|改判|跨档|档.{0,5}变|相比.{0,8}判|罚时|前次结论|罚则|前一档|同一档|照.{0,5}判|照样罚|一个结论|上一个结果|结果.{0,5}变|\b(?:call|rule|ruling|decision|penalty|category|bracket|outcome|verdict|punishment|score it)\b/i;
  const otherConditions=/少了|多了|多用|提前了|延后了|增加|缩短|减少|加上|两层|第二层|五阶|四阶|二阶|一角|角块|棱块|换手|双手|也偏|也歪|另外|还要(?:查|算|问|看|再)|顺便|并且|换项目|单手|成绩是|多花|比赛成绩|气温|室温|温度|摄氏|华氏|\b(?:temperature|weather|speed|additional|another layer|two layers|another face|second face|corner|edge piece|one.hand(ed)?|by more|longer|shorter|earlier by|later by|also|plus|minus|and then|twist|touch|solve time)\b/i;
  const relative=/(?:多|少|加|减|提前|延后|增加|减少|increase by|reduce by|add|subtract)\s*$/i.test(text.slice(0,operand.index)) ||
    /^\s*(?:以上|以下|以内|之内|多一点|左右|more|less|earlier|later)/i.test(text.slice(operand.index+operand[0].length));
  if(relative || otherConditions.test(text.replace(/量多了[,，]应是/g,'校正为')))return;
  // Punctuation may separate the reading from its comparison. Defer any
  // additional question instead of dropping it after answering the ruling.
  const clauses=text.split(/[;；?!？！。]/).map(part=>part.trim()).filter(Boolean);
  if(saved && compare.test(text) && clauses.every(part=>part.includes(operand[0]) || compare.test(part)))return scenario;
  if(!saved && !(/三阶/.test(text) && (seconds
    ? /观察|inspection/i.test(text) && /起表|启动|start/i.test(text)
    : /(?:one|single) outer (?:face|layer)|一(?:个)?外层/i.test(text) && /solved|复原|at rest after the stop|(?:end of|after).{0,30}solve.{0,25}only one outer (?:face|layer)/i.test(text))))return;
  if(!saved && seconds && /(?:揭罩|揭开罩子|uncovers?).{0,24}(?:起表|启动计时器|start.{0,5}timer)/i.test(text) &&
     compare.test(text) && !stopping.test(text) && !/第一转|首转|首次转动|first (?:move|turn)|同时|另外|还想|例外|except/i.test(text))return scenario;
  if(!saved && !seconds && /(?:only|just) one outer (?:face|layer)/i.test(text) &&
     /\b(?:at rest|rests?|resting)\b/i.test(text) && compare.test(text) &&
     clauses.every(part=>part.includes(operand[0]) || compare.test(part)))return scenario;
  const result=await read('Identify the ordinary WCA scenario. If previous is absent, the question itself must establish the stated initial scenario. Otherwise interpret it as a follow-up. Return {"edit":"measurement"} only for one specified absolute measurement of the stated ordinary attempt, with all other conditions unchanged, and the only request is for its ruling or comparison to the immediately preceding ruling. Reject other units, another subject, exceptions, a duration added or subtracted, multiple incidents, hypotheticals about a different procedure or additional requests. Otherwise return null.',
    {question,scenario:seconds?'ordinary inspection from uncover to timer start':'otherwise solved 3x3 with one outer layer misaligned at rest',previous:saved?.value??null});
  if(!result || typeof result!=='object' || Object.keys(result).length!==1 || !('edit' in result) || result.edit!=='measurement')return;
  return scenario;
}
export function hasExplicitReading(q:string,scenario:InspectionScenario){
  const value=scenario.kind==='alignment'?scenario.angle:
    scenario.kind==='standard' && scenario.times.length===1?scenario.times[0]:undefined;
  if(value===undefined || headToHead.test(q) || otherIncident.test(q))return false;
  const input=q.normalize('NFKC').replace(/3[x×]3/gi,'三阶');
  const reading=/(\d+(?:\.\d+)?)\s*(秒|度|°|seconds?\b|degrees?\b)/i.exec(input);
  if(!reading || Number(reading[1])!==value || /\d|[+−-]|提前|推迟|再[多少加减]|左右|大约|超过|不满|增加|减少|另外|同时|两层|多层|第二层/.test(input.replace(reading[0],'')))return false;
  return scenario.kind==='alignment' ? /度|°|degrees?/i.test(reading[2]) : /秒|seconds?/i.test(reading[2]);
}

export function conversationRuling(question:string,history:{role:string;content:string}[], saved?:{unit:'degrees'|'seconds';value:number}) {
  // Earlier exceptions or unrelated subjects end the ordinary-rule scenario.
  let prior:InspectionScenario|undefined;
  for(const msg of history)if(msg.role==='user')prior=numericRuling(msg.content,prior)??inspectionScenario(msg.content);
  if(saved)prior=saved.unit==='degrees'?{kind:'alignment',angle:saved.value}:{kind:'standard',times:[saved.value]};
  if(prior?.kind==='standard' && !otherIncident.test(question)){
    const revised=question.replace(/^(?:沿用刚才的比赛条件|其他情况不动)[，,]\s*/,'');
    const amended=/^(?:开表|观察时间)(?:改成|改为)\s*(\d+(?:\.\d+)?)\s*秒(?:整|才开表)?[，,]\s*(?:给判罚和条款|还是同判吗)[。?？]?$/.exec(revised);
    if(amended && Number(amended[1])<=120)return {current:{kind:'standard' as const,times:[Number(amended[1])]},prior};
  }
  const changed=prior?.kind==='standard' && /^(?:同样条件|如果|那)?(?:提前到|改为|换成|改成)(?:正好)?\s*(\d+(?:\.\d+)?)\s*秒(?:开表|启动|起表)[，, ]*(?:呢|改判什么)?[？?。，, ]*(?:按哪条判|请带上条款号)?[？?。]?$/.exec(question.trim());
  if(changed && Number(changed[1])<=120)return {current:{kind:'standard' as const,times:[Number(changed[1])]},prior};
  const edit = prior?.kind==='standard' && /^(?:如果|那)?(?:上题|刚才|上次)?(?:改为|换成|改成|提前到|延迟到)(?:观察|起表)?\s*(\d+(?:\.\d+)?)\s*秒(?:才(?:开始|起表|启动))?(?:呢|怎么判)?[？?。]?$/.exec(question.trim());
  const current=(edit ? {kind:'standard' as const,times:[Number(edit[1])]} : undefined) ?? numericRuling(question,prior)??(!history.length ? inspectionScenario(question):undefined);
  return {current,prior};
}

export function inspectionScenario(question:string):InspectionScenario|undefined {
  if (otherIncident.test(question)) return;
  if (headToHead.test(question)) {
    if (!stopping.test(question) && /观察|inspection/i.test(question) &&
        /起表|启动|开始还原|\b(?:start|starts|started|GO)\b/i.test(question) &&
        !/报时|倒数|倒计时|countdown|callouts?|同时.*普通|compare|分别/i.test(question)) return {kind:'head-to-head'};
    return;
  }
  const ordinary=question.trim().replace(/[？?。.!！]+$/u,'');
  if (/^(?:停表后魔方还差一点没对齐[,，]规则怎么判|how do the rules handle a cube that is slightly misaligned when the timer stops)$/i.test(ordinary)) return {kind:'alignment'};
  const offset=/^(?:三阶(?:停表后|结束后)只有一层偏了\s*(\d+(?:\.\d+)?)\s*度[，,](?:会加罚吗|其他都对好[，,]要加几秒)|after a 3x3 solve one outer layer is off by (?:exactly )?(\d+(?:\.\d+)?) degrees[.] is it solved under the rules)$/i.exec(ordinary);
  if(offset && Number(offset[1]??offset[2])<=90)return {kind:'alignment',angle:Number(offset[1]??offset[2])};
  if (stopping.test(question)) {
    // Only split explicitly independent attempts. A stop in the same solve can
    // carry cumulative penalties and needs the full rule reader.
    const parts=question.split(/第二次|第二把|另一次|第二个尝试|(?:the |a )?second (?:attempt|solve)|(?:on|in) (?:the )?second\b/i);
    if (parts.length!==2) return;
    const stop=parts[1];
    const oneHandStop=/(?:一只手|一手|单手)\s*(?:去|来|按)?\s*(?:停表|停止?计时器)|(?:stop(?:ped|s|ping)? (?:the )?timer (?:with|using) (?:only )?(?:one|a single) hand|(?:one hand|a single hand) to stop the timer)/i;
    const released=/放下|松开|放开|松手|releas(?:e[ds]?|ing)|put(?:s)? (?:it|the (?:cube|puzzle)) down/i.exec(stop);
    const stopped=oneHandStop.exec(stop);
    if (!released || !stopped || /不是|并非|未放|没放|没松|未松|未还原|没还原|没有用|不用|双手|did not|didn’t|didn't|without releasing|before releasing|unsolved|both hands/i.test(stop)) return;
    if (released.index>stopped.index && !/after (?:fully )?releasing|after (?:they|he|she) released/i.test(stop)) return;
    const times=inspectionStartTimes(parts[0]+' WCA');
    return times?.length===1 ? {kind:'independent-stop',times} : undefined;
  }
  const start = /^(?:WCA\s*)?(?:常规|普通)?(?:三阶)?观察(?:用时|到)?\s*(\d+(?:\.\d+)?)\s*秒才(?:启动计时器?|起表|开始还原)[，,](?:只有这一项违规[，,])?(?:通常)?(?:怎么判|如何判罚)[？?。]?$/i.exec(ordinary);
  if(start)return {kind:'standard',times:[Number(start[1])]};
  const overview=/^(?:WCA\s*)?(?:比赛)?观察(?:时间|用时)?超过\s*15\s*秒(?:会怎样|怎么办|怎么判)$|^what happens if inspection exceeds 15 seconds in a WCA competition$|^(?:WCA\s*)?\+2\s*和\s*DNF\s*分别在什么情况下判罚$|^when does a solve receive a \+2 penalty or a DNF$/i.test(ordinary);
  const examples=/^(?:请分别举一个比赛加两秒和\s*DNF\s*的例子|can you give one WCA example of a \+2 and one example of a DNF)$/i.test(ordinary);
  if(examples)return {kind:'standard',times:[16,18]};
  if(/^(?:裁判|三阶)?观察(?:计时到|用时)?\s*(?:正好\s*)?\d+(?:\.\d+)?\s*秒(?:和\s*(?:正好\s*)?\d+(?:\.\d+)?\s*秒)?(?:我才启动[,，]三阶怎么算|分别怎样判|才启动[,，]分别是加秒还是\s*DNF)$/i.test(ordinary)
    || /^at exactly \d+(?:\.\d+)? seconds of inspection, what penalty applies$/i.test(ordinary))
    return {kind:'standard',times:[...ordinary.matchAll(/(\d+(?:\.\d+)?)\s*(?:秒|seconds)/gi)].map(m=>Number(m[1]))};
  if(overview)return {kind:/DNF/i.test(ordinary)?'penalties':'standard',times:[]};
  const times=inspectionStartTimes(question);
  return times && {kind:'standard',times};
}

function readVerdictClauses(html:string, sourceUrl:string, lang:'zh'|'en') {
  const {document}=parseHTML(html);
  if(!document.documentElement)return;
  const clause=(id:string)=>{
    const element=document.getElementById(id);
    const node=element?.cloneNode(true) as typeof element;
    node?.querySelectorAll('ul,ol').forEach(child=>child.remove());
    return node?.textContent?.replace(/\s+/g,' ') ?? '';
  };
  const version = document.querySelector('.reg-doc-version')?.textContent?.trim() ?? document.body.textContent?.match(/Version:\s*([A-Za-z]+ \d{1,2}, \d{4})/i)?.[1];
  if(sourceUrl===WCA_REGULATIONS_MIRROR_URL && !version)return;
  const cite=(id:string)=>'[[wca:clause:'+id+']]';
  const versionLabel=sourceUrl===WCA_REGULATIONS_MIRROR_URL?{zh:'规则快照版本 ',en:'Regulations snapshot '}:{zh:'WCA 规则版本 ',en:'WCA Regulations version '};
  const result=(answer:string,ids:string[])=>({
    answer:answer+(version?'\n\n'+versionLabel[lang]+version:''),
    sources:ids.map(id=>({id:'wca:clause:'+id,title:'WCA '+id,href:sourceUrl+'#'+id,read:true})),
  });
  return {clause,cite,result,version};
}

/** Keep compound inspection questions on the same rule edition for every subanswer. */
export function detailedRulingKind(question:string) {
  if(/揭罩时.{0,8}(?:三阶|魔方).{0,8}(?:不到|小于|不超过)\s*45\s*度.{0,5}错位/.test(question) && /观察期间.{0,8}对齐/.test(question) && !/再转|超过了|别的|另外|盲拧/.test(question))return 'initial-alignment';
  if (/三阶/.test(question) && /(?:一[个枚]|只有一[个枚]?)中心盖/.test(question) && /掉|脱落|飞出/.test(question) &&
    /其[余他].{0,8}(?:已经|都|完全)?(?:复原|还原)/.test(question) && /DNF|判定|有效/i.test(question) &&
    !/另外|还有|故意|同时|如果|另一个|两[个枚]/.test(question)) return 'cap';
  if (/观察/.test(question) && /调整对齐/.test(question) && /第一步/.test(question) && /开表|起表/.test(question) &&
    /恰好|刚好/.test(question) && !/对决|盲拧|最少步/.test(question)) return 'inspection';
}
export function detailedRuling(question:string,html:string,url:string) {
  const kind=detailedRulingKind(question),read=kind && readVerdictClauses(html,url,'zh');
  if (!read) return;
  const requestedEdition=question.match(/(20\d{2})\s*年\s*(\d{1,2})\s*月/);
  if (requestedEdition) {
    const version=Date.parse(read.version ?? '');
    if (!Number.isFinite(version)) return;
    const date=new Date(version);
    if(date.getFullYear()!==Number(requestedEdition[1]) || date.getMonth()+1!==Number(requestedEdition[2]))return;
  }
  if(kind==='initial-alignment'){
    if(!/align/i.test(read.clause('A3c2')??'') || !/45/.test(read.clause('10f1')??''))return;
    return read.result('无需判 DNF。揭罩时已有错位，观察期间可把它对齐，前提是整个对齐过程都在三阶允许的 45° 以内（含 45°）。'+read.cite('A3c2')+' '+read.cite('10f1'),['A3c2','10f1']);
  }
  if (kind==='cap') {
    const ids=['5b5','5b5+','5b5b','5b5c','5b5d'];
    if (!ids.every(id=>read.clause(id)) || !/center cap/i.test(read.clause('5b5+')))return;
    return read.result('其余部分已经复原，仅意外掉了一个只有一面的三阶中心盖，这次按已还原判定。'+read.cite('5b5b')+' '+read.cite('5b5+')+' 若有两个或更多带单色面的部件受影响，或有带多个颜色面的部件受影响，则判 DNF。'+read.cite('5b5c')+' '+read.cite('5b5d'),ids);
  }
  const bounds=[...question.matchAll(/(?:恰好|刚好)\s*(\d+(?:\.\d+)?)\s*秒/g)].map(m=>Number(m[1]));
  const scenario=question.split(/[？?。；;]/).find(part=>/第一步|第一下/.test(part)) ?? '';
  const start=scenario.match(/(\d+(?:\.\d+)?)\s*秒(?:已|就)?(?:启动计时器|开表|起表)/);
  const move=scenario.match(/(\d+(?:\.\d+)?)\s*秒才(?:转动|做|转)(?:第一步|第一下)/);
  const ids=['A3b5','A4d1+','A4d2+','A3c1','A3c2','A3c5','A3c5+'];
  if (!start || !move || Number(move[1])<Number(start[1]) || !bounds.length ||
      !ids.every(id=>read.clause(id)) || !/15\.00/.test(read.clause('A4d1+')) || !/17\.00/.test(read.clause('A4d2+')))return;
  const verdict=(t:number)=>t>=17?'DNF':t>=15?'加罚 2 秒':'不罚时';
  return read.result(bounds.map(t=>`${t.toFixed(2)} 秒开表：${verdict(t)}`).join('；')+'。'+read.cite('A4d1+')+' '+read.cite('A4d2+')+
    `\n\n${start[1]} 秒已经开表，观察在开表时结束，判定为${verdict(Number(start[1]))}；${move[1]} 秒才转第一步不延长观察时间。`+read.cite('A3b5')+
    '\n\n观察期间转动或故意改变错位程度通常判 DNF。揭罩时已有错位，可以在 10f 允许的范围内对齐。Square-1 的意外转动未超出该限度时免罚；若不能直接做 /，可做 (X,Y) 到最近的可切状态。若适用 11i1，应给予额外尝试。'+read.cite('A3c1')+' '+read.cite('A3c2')+' '+read.cite('A3c5')+' '+read.cite('A3c5+'),ids);
}

/** A scenario selects clause families. Individual outcomes still depend on
 * the user's facts and the text of the version actually read. */
export function scenarioRuleIds(q:string):string[] {
  if(!/[?？]|怎么|如何|能否|是否|多少|可否/.test(q) || /打开|带我去|报名入口|世界纪录|查一下|查我的|谁|徽章|荣誉|成就|训练|模拟器|榜单|统计里|非官方|往年|历史版本/.test(q))return [];
  if(/(?:官方打乱|打乱规则)/.test(q) && /(?:最短解|下限)/.test(q) && /二阶/.test(q) && /斜转/.test(q))return ['4b3','4b3b','4b3c'];
  if(/观察/.test(q) && /开始/.test(q) && /秒/.test(q) && /加罚|加几秒|加2|DNF/i.test(q))return ['A4d1','A4d1+','A4d2','A4d2+'];
  if(/多盲/.test(q) && /(?:报|提交|保密|时限|单层|叠成)/.test(q))return ['H1a','H1a1','H1a2','H1a3','H1b','H1b1','H1b1+'];
  if(/三盲|盲拧/.test(q) && /眼罩|挡板|遮挡盒/.test(q))return ['B2c','B2d','B2d1','B4a','B4a1','B4b','B4c','B4c1','B4c2','B4d'];
  if(/单次/.test(q) && /平均/.test(q) && /分别怎么记|未取整|各记多少/.test(q))return ['9f1','9f2'];
  if(/及格线/.test(q) && /不含/.test(q) && /继续/.test(q))return ['9g'];
  if(/DNF/i.test(q) && /DNS/i.test(q) && /有资格|具备资格/.test(q) && /开始/.test(q))return ['9f4','9f4+','9f5'];
  if(/最少步/.test(q) && /识别信息|报名号/.test(q))return ['E2a1','E2c','E2c1'];
  return [];
}
export function scenarioRulePage(html:string,url:string,ids:string[]) {
  const read=readVerdictClauses(html,url,'zh');
  if(!read || !ids.length)return;
  const text=ids.map(id=>read.clause(id).trim());
  if(text.some(value=>!value))return;
  return {href:url+'#'+ids[0],title:'WCA '+ids.join(' / '),text:text.join('\n'),
    clauses:ids.map((id,i)=>({id,text:text[i],href:url+'#'+id})),version:read.version};
}

export function scrambleMinimumComparison(q:string,page:NonNullable<ReturnType<typeof scenarioRulePage>>) {
  const input=q.normalize('NFKC').replace(/\s/g,'');
  const moves=input.match(/(?:都只需|最短解都是)(\d{1,2})步/);
  if(!moves || !/二阶[、,和与]斜转/.test(input))return;
  const rest=input.replace(moves[0],'').replace(/官方打乱|假设|二阶|斜转|就可解|仅检查|最短解下限|这两个状态|都合格吗|[\p{P}]/gu,'');
  if(rest)return;
  const clauses=['4b3b','4b3c'].map(id=>page.clauses.find(c=>c.id===id));
  const limits=clauses.map(c=>c?.text.match(/at least (\d+) moves to solve/i)?.[1]);
  if(limits.some(n=>!n))return;
  const n=Number(moves[1]);
  const sources=clauses.map(c=>({id:'wca:clause:'+c!.id,title:'WCA '+c!.id,href:c!.href,read:true}));
  const lines=limits.map((limit,i)=>(i===0?'二阶':'斜转')+'要求最短解至少 '+limit+' 步。给定 '+n+' 步'+(n>=Number(limit)?'满足':'不满足')+'该下限。 [['+sources[i].id+']]');
  const edition=page.version?'\n\n'+(page.href.startsWith(WCA_REGULATIONS_MIRROR_URL)?'规则快照版本 ':'WCA 规则版本 ')+page.version:'';
  return {answer:lines.join('\n')+edition,sources};
}

/** Compare the recording rules on the same elapsed time. Decimal digits
 * are kept as integers so an exact half-unit cannot round down in binary. */
export function timedSingleAndAverage(q:string,rulePage:NonNullable<ReturnType<typeof scenarioRulePage>>,continuation:boolean) {
  const normalized=q.normalize('NFKC').replace(/\s/g,'');
  if(!continuation && !(/单次/.test(q) && /平均/.test(q)))return;
  const elapsed=normalized.match(/(?:原始值|原始用时|换成(?:超过十分钟的)?)(?:(\d{1,3})分)?(\d{1,3})\.(\d{1,6})秒/);
  if(!elapsed || (elapsed[1] && +elapsed[2]>=60))return;
  const residual=normalized.replace(elapsed[0],'').replace(/一把|计时|如果|是|单次|要进到\d+(?:\.\d+)?|同一个数|平均|未取整值|又怎样登记|刚才|两种结果|各怎样写|小数部分|还能保留|吗|[\p{P}]/gu,'');
  if(residual)return;
  const seconds=Number(elapsed[1]??0)*60+Number(elapsed[2]);
  const short=seconds<600;
  const id=short?'9f1':'9f2',clause=rulePage.clauses.find(c=>c.id===id);
  if(!clause || !/truncated/i.test(clause.text) || !/rounded to the nearest/i.test(clause.text) ||
    !(short?/hundredth of a second/i:/nearest second/i).test(clause.text))return;
  const fraction=elapsed[3].padEnd(3,'0');
  const base=short?seconds*100+Number(fraction.slice(0,2)):seconds;
  const nearest=base+Number(Number(fraction[short?2:0])>=5);
  const format=(n:number)=>short?(n/100).toFixed(2)+' 秒':Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
  const sourceId='wca:clause:'+id;
  const edition=rulePage.version?'\n\n'+(clause.href.startsWith(WCA_REGULATIONS_MIRROR_URL)?'规则快照版本 ':'WCA 规则版本 ')+rulePage.version:'';
  return {answer:'单次向下截断，记 '+format(base)+'。平均按最近的'+(short?'百分之一秒':'整秒')+'四舍五入，记 '+format(nearest)+'。 [['+sourceId+']]'+edition,
    sources:[{id:sourceId,title:'WCA '+id,href:clause.href,read:true}]};
}

export function cornerTwistContestQuestion(question:string) {
  if (!/twist(?:ing|ed)? (?:a |one |two |the )?corner|corner twist|扭角|拧角/i.test(question)
      || !/speedcubing|competiti(?:on|ve)|WCA|比赛/i.test(question)) return false;
  // Restrict direct rulings to the legality questions we actually answer.
  // Free-form requests, unusual events and separate incidents need composition.
  if (/\b(?:also|then|explain|list|compare|cite|show|calculate|give|write|draw|provide|describe|design|recommend|include|summarize|demonstrate|except|only if|assume|blindfold(?:ed)?|one.hand|extra attempt|inspection|time limit|judge|appeal|when|why|how)\b|另外|同时|解释|盲拧|单手|观察|裁判|申诉|额外|举例|[;；:：]/i.test(question)) return false;
  const asks=question.match(/[^.!?。？！\n]+[?？]/g) ?? [];
  return asks.length>0 && asks.every(ask=>/(?:is (?:it|the move|twisting a corner of a Rubik.s cube) (?:a (?:valid|legal) move|["“]?allowed["”]?)(?: in (?:speedcubing|the intended original cube))?|(?:比赛中|比赛时)?(?:可以|允许|能否)(?:用手)?(?:扭角|拧角)(?:吗)?)[?？]$/i.test(ask.trim()));
}

export function cornerTwistContestVerdict(html:string,sourceUrl:string,lang:'zh'|'en') {
  const read=readVerdictClauses(html,sourceUrl,lang);
  if (!read) return;
  const {clause,cite,result}=read;
  if (!/not permitted to cause a puzzle defect intentionally/i.test(clause('5d'))
      || !/disqualification.*DNF/i.test(clause('5d3'))
      || !/must not give the competitor an advantage/i.test(clause('5b2'))
      || !/unsolvable.*single corner piece.*twisting it in place without disassembling.*does not exceed/i.test(clause('5b3c'))) return;
  const mechanics=lang==='en'
    ? 'A legal move turns a layer. Forcing an individual corner to twist in its socket can be physically possible on some mechanisms, but it is outside the intended moves. On both the 2×2 and 3×3 the total corner twist is zero modulo three after any legal turn sequence. One forced twist breaks that invariant. Two opposite twists preserve it and can leave a solvable state; physically doing them is still outside the move set.'
    : '合法转动转的是一层。有些结构允许直接在角槽中拧动单个角块，这种物理操作超出了魔方设计的转动方式。标准二阶与三阶的角扭总和在合法转动下恒为模三的零。单独扭一角会破坏该约束，把两个角各向相反方向扭一次则可能仍可解，但手扭仍不属于合法步。';
  const shortcut=lang==='en'?'In WCA competition, deliberately twisting corners to finish a layer faster causes an intentional defect and disqualifies the attempt.':'在 WCA 比赛中，故意扭角以加快某一层的还原属于主动制造故障，本次 DNF。';
  const repair=lang==='en'?'If a defect makes the puzzle unsolvable and twisting one corner restores solvability, the competitor may twist it in place without taking the puzzle apart. For multiple defect-induced twists, the number corrected must not exceed the number caused by defects. The repair must give no solving advantage.':'若故障导致无解，而就地扭一个角能恢复可解性，选手可直接扭角修复。若故障扭动了多个角，纠正数量不得超过故障造成的数量，且修复不得带来还原优势。';
  return result([mechanics,shortcut+' '+cite('5d')+' '+cite('5d3'),repair+' '+cite('5b3c')+' '+cite('5b2')].join('\n\n'),['5d','5d3','5b3c','5b2']);
}

export function multiBlindTimeCount(question:string) {
  const m=/^(?:三阶)?多盲(?:我报名|我想|如果要|打算|准备)?(?:试|挑战|报)\s*(\d{1,3})\s*个(?:魔方)?[，,]?(?:按每个十分钟算[，,]?)?(?:最多能用多久|时限是多少|还能给\s*\d+\s*分钟吗)[？?。]?$/u.exec(question.trim());
  if(m && Number(m[1])>=2) return Number(m[1]);
}

export function multiBlindTimeVerdict(html:string,url:string,count:number,lang:'zh'|'en') {
  const rules=readVerdictClauses(html,url,lang);
  const terms=rules?.clause('H1b').match(/fewer than (\d+) puzzles.*?time limit of (\d+) minutes times the number of puzzles.*?else the time limit is (\d+) minutes/i);
  if(!rules || !terms) return;
  const [threshold,perPuzzle,cap]=terms.slice(1).map(Number);
  const minutes=count<threshold?count*perPuzzle:cap;
  const summary=lang==='zh'?count+' 个魔方的通常时限为 '+minutes+' 分钟。少于 '+threshold+' 个时每个 '+perPuzzle+' 分钟，达到 '+threshold+' 个后总时限为 '+cap+' 分钟。':minutes+' minutes for '+count+' puzzles: below '+threshold+' puzzles allow '+perPuzzle+' minutes each; otherwise the limit is '+cap+' minutes.';
  return rules.result(summary+' '+rules.cite('H1b'),['H1b']);
}

export function fewestMovesQuestion(question:string) {
  if (!/^(?:FMC|最少步(?:还原)?)/i.test(question)) return;
  const text=question.replace(/^(?:FMC|最少步(?:还原)?)/i,'').trim();
  if (/^(?:可不可以|可以|能不能|能)(?:直接)?把(?:官方)?打乱(?:序列|公式)?(?:倒过来|取逆|逆过来)(?:写成|当作|当成)(?:解法|解|答案)吗[？?。]?$/u.test(text)) return 'inverse';
  if (/^(?:每轮|一轮)(?:从开始到交答案)?(?:通常|一般)?(?:给|有)(?:多长时间|多少分钟)[？?。]?$/u.test(text)) return 'time';
}

export function fewestMovesVerdict(html:string,url:string,kind:'inverse'|'time',lang:'zh'|'en') {
  const rules=readVerdictClauses(html,url,lang);
  if (!rules) return;
  const id=kind==='inverse'?'E2e':'E2b';
  const clause=rules.clause(id);
  const minutes=/total time limit of (\d+) minutes to find and write a solution/i.exec(clause)?.[1];
  if(kind==='time' && !minutes) return;
  if(kind==='inverse' && !/must not be directly derived from any part of the scramble sequence/i.test(clause)) return;
  const answer=kind==='inverse'
    ? (lang==='zh'?'不能把逆打乱直接当作答案提交。它确实能还原，但这样的解直接来自打乱，违反 E2e。':'The inverse does solve the puzzle, but submitting it directly violates E2e because it is derived from the scramble.')
    : (lang==='zh'?'每轮共 '+minutes+' 分钟，找解和写下答案都在这段时间内。':'Competitors have '+minutes+' minutes in total to find and write the solution.');
  return rules.result(answer+' '+rules.cite(id),[id]);
}

export function inspectionVerdicts(html:string, sourceUrl:string, scenario:InspectionScenario, lang:'zh'|'en', prior?:InspectionScenario) {
  const read=readVerdictClauses(html,sourceUrl,lang);
  if (!read) return;
  const {clause,cite,result}=read;
  if(scenario.kind==='alignment') {
    const limit=clause('10f1').match(/NxNxN Cubes: at most (\d+) degrees/i);
    if(!limit || !/without penalty/i.test(clause('10e2')) || !/one move.*\+2 seconds/i.test(clause('10e3')) || !/DNF/i.test(clause('10e4'))) return;
    const answer=lang==='zh'?`看停表后静止的状态。以三阶为例，相邻层偏差不超过 ${limit[1]}°（含边界）且其余已复原，不罚。超出容差后，若只需再走一步就复原，加 2 秒；需要多于一步则为 DNF。其他项目按各自的容差判定。`:`Judge the resting state. On a 3×3, a layer offset of at most ${limit[1]}° is within tolerance. If otherwise solved, there is no penalty. Outside tolerance, one move left is +2 seconds and more than one is DNF. Tolerances vary by puzzle.`;
    const ids=['10f1','10e2','10e3','10e4'];
    const ruling=scenario.angle===undefined?'':scenario.angle+'° '+(scenario.angle<=Number(limit[1])?(lang==='zh'?'在容差内，不罚。':'is within tolerance, no penalty. '):(lang==='zh'?'超出容差，仅此一层错位，加 2 秒。':'is outside tolerance, +2 seconds for that single misaligned layer. '));
    const changed=prior?.kind==='alignment' && prior.angle!==undefined && scenario.angle!==undefined
      ? ((prior.angle<=Number(limit[1]))===(scenario.angle<=Number(limit[1])) ? (lang==='zh'?'判罚不变。':'Same ruling. ') : (lang==='zh'?'判罚改变。':'The ruling changes. ')) : '';
    return result(changed+ruling+answer+' '+ids.map(cite).join(' '),ids);
  }
  if (scenario.kind==='head-to-head') {
    if (!/usual penalties.*do not apply in Head to Head/i.test(clause('I4c6')) ||
        !/14 seconds.*GO.*intentionally delaying.*DNF.*discretion/i.test(clause('I4c5')) ||
        !/before.*GO.*DNF.*discretion/i.test(clause('I4c7'))) return;
    return result([
      (lang==='zh'?'对决中不能仅凭观察秒数加罚。普通轮次的 15 秒、17 秒罚则不适用。':'In Head to Head, elapsed inspection time alone does not trigger the ordinary 15- or 17-second penalties.')+' '+cite('I4c6'),
      (lang==='zh'?'广播员在 14 秒喊 GO，选手应在此时起表。若故意延迟，裁判可判本次 DNF。':'The announcer calls GO at 14 seconds. Start then. The judge may give a DNF for an intentional delay.')+' '+cite('I4c5'),
      (lang==='zh'?'若在 GO 之前起表，裁判也可判本次 DNF。':'Starting before GO can also receive a DNF at the judge’s discretion.')+' '+cite('I4c7'),
    ].join('\n'),['I4c6','I4c5','I4c7']);
  }
  const penalty=clause('A4d1+').match(/exactly (\d+) seconds.*time penalty \(\+(\d+) seconds\) must be applied/i);
  const dnf=clause('A4d2+').match(/exactly (\d+) seconds.*must be disqualified \(DNF\)/i);
  const calls=['A3b3','A3b4'].map(id=>clause(id).match(/when (\d+) seconds.*judge calls ["“](\d+) SECONDS/i));
  if (!penalty || !dnf || Number(penalty[1])>=Number(dnf[1]) || calls.some(m=>!m || m[1]!==m[2]) ||
      !clause('A4d1').includes('within '+penalty[1]+' seconds') || !clause('A4d2').includes('within '+dnf[1]+' seconds') ||
      !/starts the solve by starting the timer/i.test(clause('A4d')) ||
      !/uncovers the puzzle and starts timing the inspection/i.test(clause('A3b2'))) return;
  const ids = new Set<string>();
  const ref=(id:string)=>{ids.add(id);return cite(id);};
  const lines=scenario.times.map(t=>{
    const seconds=t===Number(t.toFixed(2))?t.toFixed(2):String(t);
    let verdict=lang==='zh'?'无观察超时罚时':'no inspection penalty';
    if(t>=Number(dnf[1])) verdict='DNF '+ref(t===Number(dnf[1])?'A4d2+':'A4d2');
    else if(t>=Number(penalty[1])) verdict='+'+penalty[2]+' '+ref(t===Number(penalty[1])?'A4d1+':'A4d1');
    return seconds+(lang==='zh'?' 秒：':' s: ')+verdict;
  });
  if (scenario.kind==='independent-stop') {
    if (!/both hands.*palms down.*penalty \(\+2 seconds\)/i.test(clause('A6d'))) return;
    return result([
      (lang==='zh'?'第一次，观察 ':'First attempt, inspection ')+lines[0],
      (lang==='zh'?'第二次，单手停表加罚 2 秒（+2）。放下魔方后，仍须双手手掌朝下平放在感应区停表。':'Second attempt: +2 seconds for stopping with one hand. After releasing the puzzle, stop the timer with both hands flat on the sensors, palms down.')+' '+ref('A6d'),
    ].join('\n\n'),[...ids]);
  }
  if(!lines.length) {
    const low=penalty[1], high=dnf[1], add=penalty[2];
    let finish='';
    if(scenario.kind==='penalties') {
      if(!/one move.*\+2 seconds/i.test(clause('10e3')) || !/DNF/i.test(clause('10e4')))return;
      finish=(lang==='zh'?' 停表后，若超出对齐容差且还差一步复原，加 2 秒；差两步或更多则为 DNF。':' At the finish, outside the alignment tolerance, one move left is +2 and two or more moves left is DNF.')+' '+ref('10e3')+' '+ref('10e4');
    }
    return result((lang==='zh'
      ? `以普通速拧的观察时间为例，从揭罩计到起表。少于 ${low} 秒不罚；达到 ${low} 秒但不足 ${high} 秒加 ${add} 秒；达到 ${high} 秒即判本次 DNF。`
      : `For ordinary speedsolving, time inspection from uncovering the puzzle to starting the timer. Below ${low} s there is no inspection penalty. From ${low} s up to but excluding ${high} s, add ${add} seconds. At ${high} s or longer the attempt is DNF.`)+
      ' '+ref('A4d1+')+' '+ref('A4d2+')+finish,[...ids]);
  }
  const level=(n:number)=>Number(n>=Number(penalty[1]))+Number(n>=Number(dnf[1]));
  const comparison=prior?.kind==='standard' && prior.times.length===1 && scenario.times.length===1 ?
    (level(prior.times[0])===level(scenario.times[0])?(lang==='zh'?'判罚不变。':'Same ruling. '):(lang==='zh'?'判罚改变。':'The ruling changes. ')) : '';
  const intro=lang==='zh'?'裁判揭罩时开始观察计时，以选手启动速拧计时器为开始还原的时刻。':'Inspection begins when the judge uncovers the puzzle. The solve starts when the competitor starts the speedsolving timer.';
  const callouts = calls.map((m,i)=>m![1]+(lang==='zh'?' 秒喊':' s: call ')+'“'+m![2]+' SECONDS” '+ref(i===0?'A3b3':'A3b4')).join(lang==='zh'?'，':', ');
  return result([comparison+intro+' '+ref('A3b2')+' '+ref('A4d'),lines.join('\n'),callouts].join('\n\n'),[...ids]);
}

// Only these single procedural issues have unconditional clause-backed answers.
// Other incidents and mixed requests are handled by the general rule reader.
export function procedureQuestion(q:string) {
  // Scope direct rulings by subject and vocabulary so that a second incident
  // (or a different event such as 4BLD) still gets a complete investigation.
  const only=(terms:RegExp)=>!q.replace(terms,'').replace(/能不能|可不可以|能否|可以|允许|如果|是否|什么|哪种|为什么|但是|可是|规则|规定|请问|一下|什么|多少|吗|呢|我|就|但|的|能|用|有|在|了|到|几|是|会|又|还|也|说|给|后|都|对|不|[\s\p{P}]/gu,'');
  if (/单手/.test(q) && /同一(?:把|次)|还原中途/.test(q) && /换(?:另一只手|手)/.test(q) &&
      only(/WCA|三阶|单手|项目|同一把|同一次|里|还原中途|换另一只手|换手|继续转|操作|魔方/gi)) return 'switchHands';
  if (/成绩单/.test(q) && /签字前|签名前/.test(q) && /不一样|不一致|不符/.test(q) &&
      only(/比赛|成绩单|上|圈出|记录|显示|时间|跟|和|秒表|计时器|不一样|不一致|不符|签字前|签名前|应该|怎么做|怎么办/gu)) return 'scoreMismatch';
  if(/(?:未满|不到)\s*18\s*岁|未成年/.test(q) && /(?:报名|注册|参赛)/.test(q) && /(?:谁|家长|父母|监护人).{0,6}(?:同意|许可)/.test(q) && !/陪同|代办|证明|签字/.test(q))return 'minorConsent';
  if(/最少步|FMC/i.test(q) && /55/.test(q) && /60/.test(q) && /提示|报时|喊/.test(q) &&
    only(/按|WCA|三阶|最少步|FMC|开赛|时限|一小时|裁判|第|55|60|分钟|和|分别|怎么|提示|报时|喊/gi))return 'fmcCallouts';
  if(/最少步|FMC/i.test(q) && /提前/.test(q) && /交|提交/.test(q) &&
    only(/最少步|FMC|选手|已经|写完|等|60|分钟|提前|提交|交|解法|结束|这次|尝试/gi))return 'fmcEarly';
  const pocket=/^(?:抽到一个)?只差([一二三四五六七八九]|\d{1,2})步就还原的二阶状态[，,]按官方随机打乱的下限能直接采用吗[？?。]?$/u.exec(q.trim());
  if(pocket)return {pocketMoves:Number(pocket[1]) || '一二三四五六七八九'.indexOf(pocket[1])+1};
  if(/四盲|五盲/.test(q) && /Mo3/i.test(q) && /单次|Best of 3/i.test(q) &&
    only(/四盲|五盲|一个人|另一个人|人|单次|最快|Mo3|正式|Best of 3|轮里|该|优先|看|哪项|纪录|取消/gi))return 'bigBlindRanking';
  if(/娱乐项目|非官方项目/.test(q) && /正式成绩/.test(q) &&
    only(/官方比赛|顺便|办|一个|项目表里|娱乐项目|非官方项目|它|成绩|进入|正式/g))return 'unofficialEvent';
  if(/一对一|对抗赛/.test(q) && /四阶/.test(q) && /决赛/.test(q) &&
    only(/一对一|对抗赛|赛制|安排|放|四阶(?:速拧|魔方)?|半决赛|决赛|项目|本身|举办|采用/g))return 'fourHeadToHead';
  if(/六阶|七阶/.test(q) && /及格/.test(q) && /尝试|平均/.test(q) &&
    only(/六阶|七阶|及格线|及格阶段|轮次|阶段|次|尝试|成功|整轮|平均|过线|方式|怎么算|机会/g))return 'bigCubeCutoff';
  if(/尽力|尽全力/.test(q) && /慢|成绩差/.test(q) && /取消.*资格/.test(q) &&
    only(/尽全力|尽力|还原|确实|很慢|速度慢|只因|仅因|成绩差|单凭|代表|取消|资格/g))return 'poorPerformance';
  if(/盲拧|盲解/.test(q) && /摸|触感/.test(q) && /朝向|方向/.test(q) &&
    only(/盲拧|盲解|贴片|贴纸|纹理|手|一摸|摸|触感|分得出|辨别|分辨|朝向|方向|保证|看|这样的/g))return 'texturedBlind';
  // Answer only the sight/clock question. Incidents and other requested
  // decisions need the general rule reader, even if they mention a first move.
  const firstMoveQuestion=q.length<=100 && /三盲|三阶盲拧/.test(q) && /眼罩/.test(q) &&
    /摘|揭|取下/.test(q) && /看|记忆/.test(q) &&
    !q.replace(/三阶盲拧|三盲|我|已经|戴上|戴|揭开|揭|摘下(?:来)?|摘|取下|眼罩|后|突然|忘了|忘记|最后|一组|字母|还少记|一个角|才想起|还没|没有|尚未|转过|转动|动了|转了|转|第?一[步眼]|可以|可不可以|此时|能不能|能|重新|再|回到|记忆阶段|看|一下|还要|要|计时器|暂停|停表|表|吗|呢|[\s\p{P}]/gu,'');
  if(firstMoveQuestion && /(?:还没|没有|尚未)(?:转过|转动|转)第一步/.test(q))return 'beforeFirstMove';
  if(firstMoveQuestion && /已经(?:动了|转了|转过)一步/.test(q))return 'afterFirstMove';
  const singleOffset=/^三阶(?:结束时|停表后)(?:只有|仅有)一层(?:正好)?(?:错位|偏了)\s*(\d+(?:\.\d+)?)\s*度[，,、](?:补一步就复原|静止后没有其他问题)[，,]该(?:记原成绩[、,]加二还是\s*DNF|不该加二)[？?。]?$/i.exec(q.trim());
  if(singleOffset && Number(singleOffset[1])<=90)return {angle:Number(singleOffset[1])};
  const mat=/^(?:比赛用的?)?(?:全|整)尺寸计时垫(?:只有|尺寸为|是)?\s*(\d+(?:\.\d+)?)\s*[×xX*]\s*(\d+(?:\.\d+)?)\s*(?:厘米|cm)(?:能满足要求吗|够大吗|达标吗)[？?，,]\s*(?:最低|最小)尺寸是多少[？?。]?$/i.exec(q.trim());
  if(mat)return {width:Number(mat[1]),depth:Number(mat[2])};
  if(q.length>130 || /另外|同时|还有|顺便|申诉|举例|特殊|残障|练习计划|两个问题|以及|[；;\n]/.test(q) ||
      (q.match(/[？?]/g)?.length??0)>1)return;
  if(/录入员/.test(q) && /(?:已(?:经)?录入|成绩单).{0,10}(?:写错|错误|改错|改动)/.test(q) &&
     /自己.{0,4}改|谁.{0,4}(?:同意|批准)/.test(q) && !/赛后|公示|已公布|截止|时限|过了/.test(q))return 'changeScore';
  if(/魔方.{0,6}(?:掉块|弹块)/.test(q) && /计时器.{0,4}(?:坏|故障)/.test(q) && /同一章|哪一章|分别.{0,4}章/.test(q) &&
     !/判|重赛|额外|赔偿/.test(q))return 'equipmentChapters';
  const counts=/^(?:我)?(?:三阶)?多盲(?:报(?:名)?|挑战)\s*(\d{1,3})\s*个(?:魔方)?[，,]\s*(?:规定时间内)?(?:成功|还原)\s*(\d{1,3})\s*个[，,]\s*(?:失手|失败|未还原)\s*(\d{1,3})\s*个[，,]\s*(?:净得分|净分|得分)(?:算)?(?:多少|几分)[？?。]?$/.exec(q.trim());
  if(counts) {
    const [total,solved,missed]=counts.slice(1).map(Number);
    if(total>=2 && total===solved+missed)return {solved,missed};
  }
  if(/多盲/.test(q) && /记忆/.test(q) && /停表|暂停计时/.test(q) && /开表|重新计时|继续计时/.test(q) &&
      /还原/.test(q) && !/故障|坏|意外|裁判|掉落|罚|额外/.test(q))return 'continuousClock';
  if(/三盲|盲拧/.test(q) && /记忆/.test(q) && /写.{0,8}(?:纸|笔记)|纸.{0,6}(?:记录|写)|做笔记/.test(q) &&
      !/裁判|指南|颜色|清单|多盲|标签/.test(q))return 'notes';
  if(/单手/.test(q) && /观察/.test(q) && /双手|两只手/.test(q) && !/掉|坏|故障|中途换手|另一只手|另一手|借助|换手操作/.test(q))return 'inspectionHands';
  if(/最少步|FMC/i.test(q) && /80\s*步/.test(q) && /整体转体|旋转|计步口径|计步标准/.test(q) && !/图|符号|哪些记号|提交几份/.test(q))return 'moveMetrics';
}

export function procedureVerdict(html:string,url:string,kind:NonNullable<ReturnType<typeof procedureQuestion>>) {
  const rules=readVerdictClauses(html,url,'zh');
  if(!rules)return;
  const {clause,cite,result}=rules;
  if (kind==='switchHands' && /must not operate the puzzle with the other hand/i.test(clause('C1c')))
    return result('同一把单手还原不能中途换手。一只手已经操作过魔方后，再用另一只手操作，该把记 DNF。 '+cite('C1c'),['C1c']);
  if (kind==='scoreMismatch' && /must check the recorded result/i.test(clause('A7c')) && /resolve the dispute/i.test(clause('A7c1')))
    return result('先别签字，请裁判一起核对计时器原始读数、成绩单记录和已判的加罚。确认结果正确、完整后再签；双方仍有分歧时，请 WCA 代表到场处理。 '+cite('A7c')+' '+cite('A7c1'),['A7c','A7c1']);
  if(kind==='minorConsent' && /parent|guardian/i.test(clause('2b')) && /consent/i.test(clause('2b')))
    return result('未满 18 岁的选手在注册和参赛前需要取得父母或法定监护人的同意。 '+cite('2b'),['2b']);
  if(kind==='fmcCallouts' && /should call .5 MINUTES REMAINING. at 55 minutes.*must call .STOP. at 60 minutes/i.test(clause('E2b1')))
    return result('第 55 分钟，裁判应提示“还剩 5 分钟”；第 60 分钟必须喊“停”。 '+cite('E2b1'),['E2b1']);
  if(kind==='fmcEarly' && /may choose to stop an attempt early by handing in a solution before the time limit/i.test(clause('E2b+')))
    return result('可以。选手可在时限前交解法，结束本次尝试。 '+cite('E2b+'),['E2b+']);
  if(typeof kind==='object' && 'pocketMoves' in kind && typeof kind.pocketMoves==='number') {
    const limit=clause('4b3b').match(/2x2x2 Cube.*require at least (\d+) moves to solve/i);
    if(limit)return result('二阶随机打乱的状态至少需要 '+limit[1]+' 步才能还原。'+kind.pocketMoves+' 步'+(kind.pocketMoves<Number(limit[1])?'低于下限，不能采用。':'满足这一项步数下限。')+' '+cite('4b3b'),['4b3b']);
  }
  if(kind==='bigBlindRanking' && /4x4x4 Blindfolded and 5x5x5 Blindfolded/i.test(clause('9b6')) && /Mean of 3.*outside of the competition format.*based on the best result/i.test(clause('9b6b')))
    return result('四盲和五盲的 Best of 3 轮按最好单次排名。WCA 另承认 Mo3 排名和纪录，Mo3 不影响当轮名次。 '+cite('9b6')+' '+cite('9b6b'),['9b6','9b6b']);
  if(kind==='unofficialEvent' && /may be held.*considered unofficial.*not be included in the official results/i.test(clause('9b++')))
    return result('可以举办娱乐项目。规则项目表以外的项目属于非官方项目，成绩不计入比赛的正式成绩。 '+cite('9b++'),['9b++']);
  if(kind==='fourHeadToHead' && /4x4x4 Cube/i.test(clause('9b7a')) && /only be used for the final round/i.test(clause('9b7b')))
    return result('四阶属于允许采用一对一赛制的项目，但只限项目决赛，不能安排在项目半决赛。 '+cite('9b7a')+' '+cite('9b7b'),['9b7a','9b7b']);
  if(kind==='bigCubeCutoff' && /6x6x6 Cube and 7x7x7 Cube/i.test(clause('9b2')) && /Best of 1.*cutoff phase for.*Mean of 3/i.test(clause('9b2b')))
    return result('六阶和七阶的及格阶段只有 1 次尝试。过线后整轮按三次的算术平均（Mo3）计成绩。 '+cite('9b2')+' '+cite('9b2b'),['9b2','9b2b']);
  if(kind==='poorPerformance' && /should not be disqualified.*poor.*best of their abilities/i.test(clause('2k6+')))
    return result('选手尽力参赛时，代表不应仅因成绩差而取消资格。 '+cite('2k6+'),['2k6+']);
  if(kind==='texturedBlind' && /orientation of pieces to be distinguished by feel.*not permitted for blindfolded events/i.test(clause('3j3')))
    return result('盲拧禁止使用可凭触感分辨块朝向的纹理贴片。是否看贴片不改变这项器材要求。 '+cite('3j3'),['3j3']);
  if(kind==='beforeFirstMove' && /until the competitor applies the first move.*remove the blindfold to return to the memorization phase/i.test(clause('B4a1')) &&
      /starts the attempt and the solve by starting the timer/i.test(clause('B2d')))
    return result('可以。只要还没有转动第一步，就可以摘下眼罩回到记忆阶段再看，同一次尝试继续计时，不要停表。 '+cite('B4a1')+' '+cite('B2d'),['B4a1','B2d']);
  if(kind==='afterFirstMove' && /until the competitor applies the first move/i.test(clause('B4a1')) &&
      /must not look at the puzzle.*DNF/i.test(clause('B4d')))
    return result('不能。可以返回记忆阶段的期限是转第一步之前。已经转过一步，再揭开眼罩看魔方，本次判 DNF。 '+cite('B4a1')+' '+cite('B4d'),['B4a1','B4d']);
  if(kind==='changeScore' && /changes to the result on a score sheet are only permitted at the discretion of the WCA Delegate/i.test(clause('1g2')))
    return result('要更改成绩单上的成绩须由 WCA 代表同意，录入员应把错误提交给代表核实。 '+cite('1g2'),['1g2']);
  if(kind==='equipmentChapters' && /popped parts/i.test(clause('5a')) && /equipment malfunction/i.test(clause('11a3')))
    return result('分属两章。魔方掉块属于第 5 章的魔方故障；官方计时器故障属于第 11 章的比赛设备故障。 '+cite('5a')+' '+cite('11a3'),['5a','11a3']);
  if(typeof kind==='object' && 'angle' in kind && typeof kind.angle==='number') {
    const limit=clause('10f1').match(/NxNxN Cubes: at most (\d+) degrees/i);
    if(!limit || !/more than the limit/i.test(clause('10e1')) || !/without penalty/i.test(clause('10e2')) || !/one move.*\+2 seconds/i.test(clause('10e3')))return;
    const over=kind.angle>Number(limit[1]);
    const verdict=over?'超过限度且只需再转一步，成绩加 2 秒。':'在容许范围内，按题述静止状态没有其他问题，成绩不加罚。';
    const rule=over?'10e3':'10e2';
    return result('三阶相邻层错位限度是 '+limit[1]+' 度。'+kind.angle+' 度'+verdict+' '+cite('10f1')+' '+cite(rule),['10f1',rule]);
  }
  if(typeof kind==='object' && 'width' in kind && typeof kind.width==='number' && typeof kind.depth==='number') {
    const size=clause('7f1b+').match(/minimum dimensions of (\d+)\s*cm \(left to right\) by (\d+)\s*cm \(front to back\)/i);
    if(!size)return;
    const meets=kind.width>=Number(size[1]) && kind.depth>=Number(size[2]);
    return result((meets?'符合':'不符合')+'全尺寸计时垫的建议最小尺寸：左右宽 '+size[1]+' 厘米、前后深 '+size[2]+' 厘米。 '+cite('7f1b+'),['7f1b+']);
  }
  if(typeof kind==='object' && 'solved' in kind && typeof kind.solved==='number' && typeof kind.missed==='number' && /number of puzzles solved minus the number of puzzles not solved/i.test(clause('9f12c')) &&
      /less than 0, or if only 1 puzzle is solved/i.test(clause('9f12c'))) {
    const points=kind.solved-kind.missed;
    const score=kind.solved<=1 || points<0?'这次成绩为 DNF。':'本次净得分为 '+points+' 分。';
    return result('成功 '+kind.solved+' 个减去未还原 '+kind.missed+' 个，差值为 '+points+'。'+score+' '+cite('9f12c'),['9f12c']);
  }
  if(kind==='continuousClock' && /standard blindfolded solving procedures/i.test(clause('H1')) &&
      /signal the end of the solve at any time/i.test(clause('H1b1')) && /starts the attempt and the solve by starting the timer/i.test(clause('B2d')))
    return result('不能暂停再开表。多盲从开始记忆到结束还原属于同一次连续计时的尝试。你可以休息，但这段时间也计入总用时。示意结束就结束了本次尝试。 '+cite('H1')+' '+cite('B2d')+' '+cite('H1b1'),['H1','B2d','H1b1']);
  if(kind==='notes' && /must not make physical notes.*DNF/i.test(clause('B3b')))
    return result('三盲记忆阶段也禁止做实体笔记。写在纸上已经违反 B3b，即使随后丢掉纸，本次尝试仍判 DNF。 '+cite('B3b'),['B3b']);
  if(kind==='inspectionHands' && /both hands during inspection/i.test(clause('C1b+')) && /only one hand to operate the puzzle/i.test(clause('C1b')))
    return result('单手项目的观察阶段可以用双手。只要还原过程中始终只用同一只手操作，观察时双手持方不会因此被判罚。 '+cite('C1b+')+' '+cite('C1b'),['C1b+','C1b']);
  if(kind==='moveMetrics' && /Outer Block Turn Metric/i.test(clause('E2d')) &&
      /80 moves \(including rotations\).*Execution Turn Metric/i.test(clause('E2d1')))
    return result('两种口径不同。正式成绩按 OBTM（外块转动度量）计步，整体转体不增加成绩步数。80 步上限按 ETM（执行转动度量）检查，包含整体转体，超过上限判 DNF。 '+cite('E2d')+' '+cite('E2d1'),['E2d','E2d1']);
}

export function inspectionReference(html:string,url:string){
  const read=readVerdictClauses(html,url,'zh');
  if(!read)return;
  const start=read.clause('A3b2');
  const added=read.clause('A4d1+').match(/exactly (\d+) seconds.*time penalty \(\+(\d+) seconds\) must be applied/i);
  const invalid=read.clause('A4d2+').match(/exactly (\d+) seconds.*must be disqualified \(DNF\)/i);
  if(!added || !invalid || !/starts timing the inspection/i.test(start) ||
    !read.clause('A4d1').includes('within '+added[1]+' seconds') || !read.clause('A4d2').includes('within '+invalid[1]+' seconds'))return;
  return read.result('普通轮次从裁判揭罩开始计观察时间'+read.cite('A3b2')+'，满 '+added[1]+' 秒起表且不足 '+invalid[1]+' 秒罚 +'+added[2]+' 秒'+read.cite('A4d1+')+'，满 '+invalid[1]+' 秒即为 DNF'+read.cite('A4d2+')+'。',['A3b2','A4d1+','A4d2+']);
}
