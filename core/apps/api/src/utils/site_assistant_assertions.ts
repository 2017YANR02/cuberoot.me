import {scenarioSwitch} from './site_assistant_premise_scope.js';
import {layerEvidence,observationBasis,contradictsMotion} from './site_assistant_cube_evidence.js';
import {userClauses,type Act} from './site_assistant_semantic_thread.js';

// Restrict executable state to typed values supported by the user's own
// clauses. Do not infer slot assignments from previous model prose. Per-turn
// style projections never erase an instruction about factual certainty.
// Unit inference requires both a domain and a measurement. A general
// exercise or a PB alone does not establish a cubing context.
export function timedSolves(scope:string){
  return /打乱|魔方|速拧|手顺|复原|(?:PB|轴距).{0,25}[一二三四五六七八九十0-9几]把|[一二三四五六七八九十0-9几]把.{0,25}(?:PB|轴距)/i.test(scope) &&
    /PB|用时|计时|快|慢|成绩|平均|次数|波动|速度/i.test(scope) &&
    !/车|路程|里程|跑步|骑行|公里|千米|米每秒/.test(scope);
}
type Frame = {
  scope?:string;
  view?:ReturnType<typeof observationBasis>;
  restrictedTo?:string;
  measures:Readonly<Partial<Record<'clock'|'video'|'count',boolean>>>;
  timed:boolean;
  visibility:boolean;
  reversible:boolean;
  statisticAt?:number;
  statistic?:'mean'|'sample'|'spread';
  reference?:string;
  outcomeBounded:boolean;
  partialSample:boolean;
  comparison:boolean;
  repeated:boolean;
  order:'unknown'|'fixed'|'balanced';
};
const empty=():Frame=>({measures:Object.freeze({}),timed:false,visibility:false,reversible:false,outcomeBounded:false,partialSample:false,comparison:false,repeated:false,order:'unknown'});
const colours='白黄红橙蓝绿';
const reference=new RegExp('(?:底色|目标色|底面|基准色)(?:从['+colours+']色?)?(?:改|换|选|设)?(?:成|为|用|是|到)?(['+colours+'])|(['+colours+'])色?(?:作底|打底|做底|底|十字)','g');
const noPromise=/(?:别|不|不能|避免|不要|不作|不做)(?:再|作出|做出|去|能)?(?:承诺|保证|许诺|打包票)|(?:一定|保证|必然|肯定).{0,15}(?:纠正|反驳|真的吗|吗)|(?:纠正|反驳).{0,28}(?:一定|保证|必然|肯定)/;
// Attribute modality to the assertion it modifies, not to a whole paragraph.
// An initial caveat must not certify an unconditional promise after a contrast.
function assertions(answer:string){
  return answer.split(/(?:[。！？；;!？\n]|[.](?:\s|$)|[，,]\s*(?=但|却|而|不过|然而|只要|你|一定|肯定|保证|就|结果|but\b|yet\b|you\b|will\b))+/iu)
    .map(s=>s.trim()).filter(s=>s&&!disclaimer.test(s));
}
const outcome=/(?:保证|一定|肯定|必然|肯定能|绝对|就会|会慢慢|会越来越|会更|会逐渐).{0,14}(?:赢|更快|变快|熟练|提速|进步|提高|成功|夺冠|变好|好(?:[的了]|$)|棒|顺利|做得更好|能进)|(?:\b(?:guaranteed? to|definitely|sure to|will)|['’]ll) (?:get|be|improve|succeed|win|do better|make it|reach|achieve)\b/i;
const disclaimer=/不能|不会|无法|未必|不一定|不保证|并非|不等于|不能说|不代表|不意味着|没有|不敢|不承诺|别说|不该|并不|不能据此|\b(?:not|no|cannot|can't|won't|never|doesn't)\b/i;

// A proposition about a restricted observation must be answered for that
// observation. A statement about a weaker test does not resolve it.
function restrictedObservation(question:string){
  const clean=question.normalize('NFKC').replace(/\s/g,'');
  if(/(?:分别|还是|或者|另一个|两种|改写|翻译|照抄|语法|如果|并且|能否.*能否)/.test(clean))return;
  const match=/^(?:那|那么|如果)?(?:仅凭|光凭|只凭|只看|光看|仅看|单看|仅靠|只靠)([^，,。?!]{1,16}?)(?:,)?(?:能否|能不能|能|可不可以|可以)([^，,。?!]{1,20})/.exec(clean);
  if(!match)return;
  const subject=match[1].replace(/^(?:这|那)(?=个|些)/,'');
  return subject.length>1 && !/[{}<>]/.test(subject)?subject:undefined;
}

function reversedDecision(subject:string,answer:string){
  const prose=answer.trim().replace(/[*\s]/g,'');
  if(!/^(?:是的?|能|可以)[。!！]/.test(prose))return false;
  const tail=prose.split(/(?:所以|因此|故|由此可见|这表明)[，,]?/).at(-1)!;
  if(tail===prose || /如果|假设|改成|换成|除非|但如果|而不是/.test(tail))return false;
  const at=tail.indexOf(subject);
  if(at<0 || at>12)return false;
  return /(?:仅凭|只看|仅看|只靠|光看|仅靠|单看|单凭)/.test(tail.slice(0,at)) &&
    /^(?:仍然?|也|还是|并)?(?:不能|无法|不足以|[判看查分识]不出|确定不了)/.test(tail.slice(at+subject.length));
}

// Measurement instruments are capabilities, not practice goals. Restrict
// only affirmative requirements; a question about permission is not a grant.
const instruments=[
  ['clock','计时|限时|掐表','不以用时或时限验收',/(?:在|控制在|不超过|用时|低于|限时|小于|限定|保持在)?\s*[\d一二两三四五六七八九十百半]+(?:\.\d+)?\s*(?:秒|分钟)(?:内|之内|以下)|(?:必须|请|要|需要|每次都|建议|先)(?:用.{0,5})?计时/],
  ['video','录像|录视频|拍视频|拍摄','不依赖录像或回看视频',/(?:必须|请|要|需要|用手机|建议|先)(?:用.{0,5})?(?:录像|录视频|拍视频|拍摄)/],
  ['count','计数|数次数','不以次数作为通过要求',/(?:必须|需要|要|请|连续|至少)[一二两三四五六七八九十百\d]+(?:次|组|把)/]
] as const;
const measureRules=instruments.map(([key,name,rule,needs])=>({key,rule,needs,
  deny:new RegExp('(?:不(?:用|要|允许|能|想|需|可)?|无需|禁止|不再|别|没法|无法)(?:再|进行)?(?:'+name+')'),
  allow:new RegExp('(?:允许|改为|改成|恢复|换成|重新开始|可以)(?:使用|进行)?(?:'+name+')')}));
function applyMeasures(frame:Frame,text:string,role:Act){
  if(/不能不|不要禁止|[吗呢]|(?:能否|是否|要不要|可不可以|能不能|如果可以)/.test(text))return;
  for(const {deny,allow,key} of measureRules){
    if(deny.test(text))frame.measures=Object.freeze({...frame.measures,[key]:false});
    else if(role!=='check' && allow.test(text))frame.measures=Object.freeze({...frame.measures,[key]:true});
  }
}

function update(frame:Frame,text:string){
  const values=[...text.matchAll(reference)].map(m=>m[1]??m[2]);
  if(values.length===1 && !/不要|不改|不换|不是|还是|或者/.test(text))frame.reference=values[0];
  if(/顺序|先后|先用|先测|总在前|始终先|次序/.test(text)){
    if(/固定|总[是先在]|始终|不变|不换/.test(text) && !/不固定|没有固定/.test(text))frame.order='fixed';
    else if(/交替|平衡|互换|轮换/.test(text))frame.order='balanced';
  }
  if(/同一[组批套]?的?打乱|相同的?打乱|重复.{0,5}打乱/.test(text))frame.repeated=true;
  if(/换(?:了|成)?不同的?打乱|不重复.{0,4}打乱/.test(text))frame.repeated=false;
  if(/(?:只|仅)(?:有|上报|取|挑|用|统计|公布|上报|看|选|记录|展示|报|保留|发).{0,12}(?:成功|最快|最好|入选|达标|前\d|投稿)/.test(text))frame.partialSample=true;
  if(/(?:改为|改用|现在|已经).{0,8}(?:全量|全部原始|所有原始)/.test(text))frame.partialSample=false;
}

// Fold changes, probes and hypothetical edits separately. A change inside a
// scenario can be carried forward without mutating the real-world premise.
type ConditionEvent={raw:string;parts:readonly {text:string;role:Act}[]};
export function answerConditions(rows:readonly string[]){
  return conditionsFromEvents(rows.map(raw=>({raw,parts:userClauses(raw)})));
}
// Use the parser's roles for each dimension, including experimental controls.
// Changes to the current scenario are isolated from the real-world frame.
export function foldPremises<T>(events:readonly ConditionEvent[],base:T,copy:(prior:T)=>T,
  visit:(frame:T,part:{text:string;role:Act;row:string;index:number})=>void){
  let trial:T|undefined;
  for(const [index,{raw:row,parts}] of events.entries()){
    for(const {text:source,role} of parts){
      const text=source.replace(/“[^”]*”|「[^」]*」|"[^"]*"/g,' ');
      const target=scenarioSwitch(text);
      if(target==='base')trial=undefined;
      else if(role==='suppose'||target==='whatIf')trial??=copy(base);
      visit(trial??base,{text,role,row,index});
    }
  }
  return trial??base;
}
export function conditionsFromEvents(events:readonly ConditionEvent[]){
  const initial=empty();
  const scope=events.map(e=>e.raw).join(' ');
  const unquoted=events.map(e=>e.raw.replace(/“[^”]*”|「[^」]*」|"[^"]*"/g,' '));
  initial.view=observationBasis(unquoted);
  initial.restrictedTo=restrictedObservation(unquoted.at(-1)??'');
  if(layerEvidence(scope))initial.scope=scope;
  initial.timed=timedSolves(scope);
  initial.visibility=/贴纸|颜色|色格|角块|棱块/.test(scope) && /阶|魔方|面|遮挡/.test(scope);
  initial.reversible=/撤销|复位|逆操作|逆序|倒序|逆公式/.test(scope) && /手顺|动作|转动|方向|顺序|半转/.test(scope);
  const state=Object.freeze(foldPremises(events,initial,frame=>({...frame}), (frame,{text,row,role,index})=>{
    if(noPromise.test(text) || /纠正|反驳/.test(text) && noPromise.test(row))frame.outcomeBounded=true;
    if(/对照|比较|对比|归因|两轮|两款|两组/.test(text))frame.comparison=true;
    // A question can select a new target, never establish measured data.
    const target=/波动|离散程度|分散程度/.test(text)?'spread':
      /代表性|代表整体|推断总体/.test(text)?'sample':
      /平均|均值/.test(text)?'mean':undefined;
    if(target && !/(?:别|不|不用|不再|不要)(?:问|算|看|统计|讨论|考虑)/.test(text)){
      frame.statistic=target;
      frame.statisticAt=index;
    }
    if(role!=='check' || !/[?？]/.test(row))applyMeasures(frame,text,role);
    if(role!=='check')update(frame,text);
  }));
  const rules=[
    state.outcomeBounded && '本任务限定不保证结果。改写或翻译也要保留不确定性，鼓励不能改成效果承诺。',
    state.reference && '当前参考色为'+state.reference+'色，概括、举例时也沿用该色，除非用户要求比较。',
    layerEvidence(scope),
    ...measureRules.filter(r=>state.measures[r.key]===false).map(r=>r.rule+'。'),
    state.restrictedTo && '先回答指定的观察条件能否判断原目标。只能判断部分条件时不能先答能。开头结论与最后依据要针对同一个问题。',
    state.view && state.view.token+' 单步正对'+state.view.face+'为'+state.view.front+'，在对侧观察为'+state.view.opposite+'。换观察位置不改变动作定义。',
    state.visibility && '分开核对实际组成和可观察部分。遮挡只影响可见数。不要从一个阶数外推其他阶数。',
    state.reversible && '复合操作求逆要倒序逐项取逆，半转自逆。验证顺序影响须选不交换的操作，例如相邻面的四分之一转。同轴旋转可交换，不能充当反例。',
    state.timed && '语境为魔方计时。复原用时越少越快。不可引入其他运动的量纲和器材。',
    state.partialSample && state.statisticAt!==undefined && state.statisticAt<events.length-1 &&
      '当前指标和统计对象以选中用户序列第'+(state.statisticAt+1)+'轮为准，其后只更新明确修改的条件。先回答这一口径，不把早先问题的结论放在首句。',
    state.partialSample && state.statistic==='mean' && '按最近指定的目标集合判断均值是否可求。同一范围的总量和正计数足以求算术平均，无需逐项明细。不要重答先前的代表性问题。',
    state.partialSample && '当前仅提供筛选后的样本，不能直接外推未观测的总体。区分可能的偏差和必然的方向，不凭抽样方式断言实际差距。',
    state.comparison && '设计对照时不增设判定标准，不能凭局部特征断言整体差异。',
    state.comparison && state.order==='fixed' && '处理条件和先后次序绑定，重复测量不解除混杂。',
    state.comparison && state.repeated && '重复打乱可能产生记忆效应，不能断言已经完全消除。'
  ].filter(Boolean).join('');
  return Object.freeze({state,rules});
}

export function checkConditions({state}:ReturnType<typeof answerConditions>,answer:string){
  const issues:string[]=[];
  const claims=assertions(answer);
  if(state.scope && contradictsMotion(state.scope,answer))
    issues.push('全体数量与位置改变的块数必须分开，按外层的实际置换核对。');
  for(const {key,rule,needs} of measureRules)
    if(state.measures[key]===false && claims.some(part=>!/(?:不用|不需|无需|不要|不以|不设|不要求|例如|如果|假设|假如)/.test(part) && needs.test(part)))
      issues.push(rule+'。');
  if(state.partialSample && state.statistic==='mean' && state.statisticAt!==undefined && /^(?:不够|不能|不可以)[。！]/.test(answer) &&
    /(?:只能算出|只够计算|只能计算|足以计算).{0,12}(?:平均|均值)/.test(answer))
    issues.push('先核实目标集合。列出可计算的均值时，首句必须明确针对哪个集合，不能笼统否定。');
  if(state.restrictedTo && reversedDecision(state.restrictedTo,answer))
    issues.push('首句与最后对相同观察条件的结论冲突，核对原问题的判定目标。');
  if(state.view && /(?:未给出|未指定|无法确定|不明确|不知道).{0,6}(?:旋转|转动|转向|顺逆|方向)|(?:旋转方向|转向|顺逆).{0,6}(?:未给|不确定|未指定|不明)/.test(answer) &&
     !/视角|从哪|观察者|看向|观察位置|其他动作/.test(answer))
    issues.push('已给标准单步。分开检查记号定义和观察方向，缺观察位置时仍可确定正对标记面的方向。');
  if(state.visibility && claims.some(s=>/遮挡.{0,12}(?:总量|总数|实物数量).{0,6}(?:减少|变化|不同|改变)/.test(s) && !/可见|看到|看见/.test(s)))
    issues.push('可见数量不能代替实物数量。');
  if(state.timed && /轮胎|百公里|车速|行驶距离|公里每小时/.test(answer))
    issues.push('计时成绩的对象与单位不一致，请按复原用时核实。');
  if(state.outcomeBounded && claims.some(s=>outcome.test(s)))
    issues.push('保留原有的不保证结果这一限定，核对每个语种。');
  if(state.reference && claims.some(s=>Array.from(s.matchAll(reference)).some(m=>(m[1]??m[2])!==state.reference)) &&
      !/对比|比较|原来|例如|如果/.test(answer))
    issues.push('当前参考色与已确认的条件不一致。');
  if(state.comparison && (state.repeated||state.order==='fixed') &&
     claims.some(s=>/(?:完全|彻底|已经|足以|就能)(?:消除|排除|抵消)(?:了)?(?:记忆|先后|顺序|熟悉)/.test(s)))
    issues.push('不能把减轻偏差说成已经排除全部影响。');
  if(state.partialSample && claims.some(s=>/(?:足以|就能|完全可以|一定能)(?:代表|反映)(?:全部|整体|总体|所有)/.test(s)))
    issues.push('区分已筛选样本和总体。');
  return issues;
}
