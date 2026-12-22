import type {AssistantMessage} from '@cuberoot/shared/site-assistant';
import type {QueryScope} from './site_assistant_context.js';

type Population=Extract<QueryScope,{kind:'population'}>;
const compact=(s:string)=>s.normalize('NFKC').replace(/\s+/g,'').replace(/[?。!]+$/,'');
const verb='(?:选择|喜欢|参加|使用|报名|选|用|会|学|读)';
const group=new RegExp('^(?:(\\d+)人'+verb+'([\\p{Script=Han}A-Za-z]{1,12})|'+verb+'([\\p{Script=Han}A-Za-z]{1,12}?)的?(?:有)?(\\d+)人)$','u');
const both=new RegExp('^(?:(\\d+)人)?(?:两(?:项|种|个|边|门)|二者|两者|两个项目|两种颜色)(?:全|都)'+verb+'的?(?:有)?(?:(\\d+)人)?$');
const none=new RegExp('^(?:两(?:项|种|边|门)|两者|二者|两个项目|两种颜色)(?:都|全)(?:没(?:有)?|不|未)'+verb+'$');
const single=new RegExp('^(?:仅|只)'+verb+'(.+?)(?:但)?(?:没|未|不)'+verb+'(.+)$');

function metric(request:string,s:Population):Population['measure']|undefined{
  const key=request
    .replace(/^(?:最近|刚才)?这次(?:变动|调整|修改)后|^(?:现在|目前)/,'')
    .replace(/^(?:只|仅)?(?:打听|想知道|想问|看一下|重算|重新算)/,'')
    .replace(/^(?:那|改问|换成|请问|计算|再算|算一下|问|求)/,'')
    .replace(/(?:的)?(?:人数|有多少人|有几人|有多少位|几个人|多少人|几人|是多少|呢|占总人数多少|占全体多少|占比)?$/,'');
  const overlap=/^既(?:选|参加|喜欢)(?:了)?(.+?)又(?:选|参加|喜欢)(?:了)?(.+)$/.exec(key);
  if(overlap && overlap[1]!==overlap[2] && s.labels.includes(overlap[1]) && s.labels.includes(overlap[2]))return 'intersection';
  if(none.test(key))return 'neither';
  if(/^(?:至少|最少)(?:选|选了|用|参加|喜欢|学|会|使用|报名)?一(?:种|项|门|个)(?:的)?$/.test(key))return 'union';
  if(/^(?:恰好|只|仅)(?:选|选了|用|参加|喜欢|学|会|使用|报名)?一(?:种|项|门|个)$/.test(key))return 'exclusive';
  if(both.test(key) && !/\d/.test(key))return 'intersection';
  const m=single.exec(key);
  if(!m){
    const only=new RegExp('^(?:仅|只)'+verb+'(.+)$').exec(key);
    if(only && s.labels.includes(only[1]))return only[1]===s.labels[0]?'first':'second';
    return;
  }
  if(m[1]===m[2])return;
  const identify=(name:string)=>s.labels.map(v=>v===name || v===name+'魔方');
  const [a,b]=identify(m[1]),[c,d]=identify(m[2]);
  if(a && d && !b && !c)return 'first';
  if(b && c && !a && !d)return 'second';
}

function valid(s:Population){
  return s.total>0 && s.total<=1e7 && s.labels[0]!==s.labels[1] && s.shared>=0 &&
    Math.min(s.a,s.b)>=s.shared && s.a+s.b-s.shared<=s.total;
}

export function populationAnswer(s:Population){
  if(!valid(s))return;
  const union=s.a+s.b-s.shared;
  const n={union,neither:s.total-union,exclusive:union-s.shared,first:s.a-s.shared,second:s.b-s.shared,intersection:s.shared}[s.measure];
  if(s.format==='fraction'){
    let x=n,y=s.total;
    while(y)[x,y]=[y,x%y];
    return n/x+'/'+s.total/x;
  }
  return String(n)+(s.format==='count'?' 人。':'');
}

// Parse facts once, then only accept an update when every clause has a
// meaning. Numeric edits, selection and presentation are separate slots.
export function populationTurn(question:string,prior?:Population){
  if(question.length>220)return;
  const clauses=compact(question).split(/[,。;、?！!：:]+/).filter(Boolean);
  let s=prior && {...prior};
  let fresh=false;
  if(clauses.length>=5){
    const total=/^[^\d]{0,20}(\d{1,8})人(?:参加|参与|在场|报名)?$/.exec(clauses[0]);
    const groups=clauses.slice(1,4).map(x=>group.exec(x));
    const joint=clauses.slice(1,4).map(x=>both.exec(x));
    const items=groups.filter((m,i)=>m && !joint[i]);
    const common=joint.filter(Boolean);
    if(total && items.length===2 && common.length===1){
      const [a,b]=items;
      const j=common[0]!;
      if(Boolean(j[1])===Boolean(j[2]))return;
      s={kind:'population',total:+total[1],labels:[a![2]||a![3],b![2]||b![3]],a:+(a![1]||a![4]),b:+(b![1]||b![4]),
        shared:+(j[1]||j[2]),measure:'union',format:'count'};
      clauses.splice(0,4);fresh=true;
    }
  }
  if(!s || !valid(s))return;
  let selection:Population['measure']|undefined,format:Population['format']|undefined,updated=false;
  for(const part of clauses){
    if(!fresh && /^(?:(?:参加)?总(?:人数|数)|其余|其他(?:条件)?)(?:不改|不变|照旧)$|^(?:重算|重新回答上一个问题|重新计算|再算一遍|沿用上题|格式照旧)$/.test(part))continue;
    const change=/^(?:把|将)?(?:重叠|交集|共同参加|共同选择|两项都选|两种都用)(?:的)?(?:人数|人|数)?(?:从(\d+)人?)?(?:改为|改成|变成|调整到|换成|改到)(\d+)人?$/.exec(part);
    if(change){
      if(fresh || updated || change[1]!==undefined && +change[1]!==s.shared)return;
      s.shared=+change[2];updated=true;continue;
    }
    const output=/^(?:请)?(?:只|仅)?(?:给|报|发|写|要|输出|用)?(最简分数|人数数字|纯数字|数字|人数)(?:表示|即可)?$/.exec(part);
    if(output){
      if(format)return;
      format=output[1]==='最简分数'?'fraction':output[1]==='人数'?'count':'number';continue;
    }
    if(selection || !(selection=metric(part,s)))return;
  }
  if(!valid(s) || (fresh && !selection) || (!selection && !updated && !format))return;
  if(clauses.some(c=>/占/.test(c)) && format!=='fraction')return;
  s.measure=selection??s.measure;
  s.format=format??(clauses.some(c=>/格式照旧|其余不变/.test(c))?s.format:'count');
  return s;
}

export function twoSetCount(q:string,history:AssistantMessage[]){
  let s:Population|undefined;
  for(const line of [...history.filter(m=>m.role==='user').map(m=>m.content),q]){
    s=populationTurn(line,s);
    if(!s)return;
  }
  return s && populationAnswer(s);
}

// A two-set problem can be underdetermined until a later turn supplies
// the complement. Bounds and example distributions are read-only. Rebuild
// counts from the user ledger rather than accepting a prior model estimate.
export function populationProjection(rows:readonly string[]){
  if(rows.length<2 || rows.length>8 || rows.some(r=>r.length>160))return;
  const digit=(s:string)=>s.replace(/(?<![零一二两三四五六七八九十百千万])[一二两三四五六七八九十](?=人|位|名)/g,
    n=>String('零一二三四五六七八九十'.indexOf(n==='两'?'二':n)));
  if(rows.some(q=>/[一二两三四五六七八九]十|十[一二两三四五六七八九]|[百千万]|只给|只报|仅要|解释|列式|比例|占比/.test(q)))return;
  const clauses=rows.map(q=>digit(compact(q)).split(/[,。;、?:!]+/).filter(Boolean));
  const initial=clauses[0];
  const head=/^(?:共|共有|一共|总共|总人数|全班|一班|有)?(\d{1,7})(?:人|位|名)(?:同学|学员|成员|受访者|报名者|参与者|选手|学生|到场)?(?:中|里)?(?:有)?(?=\d|$)/.exec(initial[0]??'');
  if(!head || !Number(head[1]))return;
  initial[0]=initial[0].slice(head[0].length);
  if(!initial[0])initial.shift();
  const members=initial.splice(0,2).map(c=>group.exec(c));
  if(members.length!==2 || members.some(m=>!m))return;
  const total=Number(head[1]);
  const [a,b]=members.map(m=>Number(m![1]??m![4]));
  const [left,right]=members.map(m=>m![2]??m![3]);
  if([left,right].some(s=>/只有|只|仅|另外|还有|不|都|同时|共|除|没|[且或]/.test(s)))return;
  const tail=clauses.flat();
  const question=tail.pop();
  if(!question || !/多少|几人|几位|人数/.test(question))return;
  let shared:number|undefined;
  for(const c of tail){
    // Prior projections never become assignments. Unrecognised new
    // evidence, negation or a second conflicting assignment aborts.
    if(/^(?:至少|至多|最多|最少|恰好|交集|并集|重叠|两样|两项|两组|能举|举一|有没有|给出).{0,20}(?:几人|多少|吗|分布|例子|人数)/.test(c) &&
       !/\d|改变|改成|排除|除了|增加|减少|再加|改为|换成|不计/.test(c))continue;
    if(/^(?:基于|按|根据|沿用)(?:最后|当前|刚才|以上|前面|上述)?(?:这[个条项]?)?条件$/.test(c))continue;
    if(/还剩|减少|增加|剩余|改成|改为|换成|合并|改动|至少|至多/.test(c))return;
    const evidence=c.replace(/^(?:如果|假设|若)?(?:已知|另知|确认|确定|还有|其中)?有?/,'');
    const count=/^(?:(\d+)人)?(?:两[种样项门组者]|二者)(?:全|都)(不|未|没(?:有)?)?(?:会|参加|选择|选|学|用|使用|喜欢|报名)(?:的)?(?:有)?(?:(\d+)人)?$/.exec(evidence);
    if(!count || !!count[1]===!!count[3] || shared!==undefined)return;
    const n=Number(count[1]??count[3]);
    shared=count[2]?a+b-(total-n):n;
  }
  if(shared===undefined)return;
  const state:Population={kind:'population',total,labels:[left,right],a,b,shared,measure:'union',format:'count'};
  const target=metric(question.replace(/^恰好(?=只|仅)/,'').replace(/的(?=(?:有)?(?:多少人|几人)$)/,''),state);
  if(!target)return;
  state.measure=target;
  const answer=populationAnswer(state);
  if(answer)return {state,answer,task:'核对两集合的总人数、各组人数、交集与补集。确认统计目标和所有用户条件一致。'};
}
