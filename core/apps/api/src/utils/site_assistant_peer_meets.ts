import {z} from 'zod';
import {displayCuberName} from '@cuberoot/shared/cuber-name-display';
import {localizeCompName} from '@cuberoot/shared/comp-localize';
import {formatWcaResult} from '@cuberoot/shared/wca-format-result';
import {resolveAssistantYears,type AssistantAnswer,type AssistantTable} from '@cuberoot/shared/site-assistant';
import type {QueryScope} from './site_assistant_context.js';
import type {JsonReader} from './site_assistant_tools.js';
import {findAssistantPeople} from './site_assistant_people.js';

type Scope=Extract<QueryScope,{kind:'person-data'}>;
export const peerMeetRequest=/(?:我(?:和|跟|与)|\d{4}[a-z]{4}\d{2}\s*(?:和|跟|与)).{2,20}(?:一起参加|共同参加|同场|一起比过).{0,12}(?:哪些|几场|多少场|列表|明细)|(?:哪些|多少场).{0,6}比赛.{0,10}我(?:和|跟|与).{2,10}同场/i;
const id=/\d{4}[a-z]{4}\d{2}/ig;
const comp=z.string().regex(/^[A-Za-z0-9_-]+$/);
const parse=(subject:string)=>z.object({wcaId:z.literal(subject),profile:z.object({person:z.object({wca_id:z.literal(subject),name:z.string().min(1)})}),
  comps:z.array(z.object({id:comp,name:z.string(),start_date:z.string().regex(/^\d{4}-\d\d-\d\d$/)})),
  results:z.array(z.object({competition_id:comp,event_id:z.string(),best:z.number().int(),average:z.number().int()})).min(1)});
export async function peerMeetAnswer(text:string,lang:'zh'|'en',viewer:string|undefined,prior:QueryScope|undefined,read:JsonReader,signal:AbortSignal,find:typeof findAssistantPeople,referenceYear:number){
  const saved=prior?.kind==='person-data'&&prior.peerId?prior:undefined;
  const follow=saved&&/^(?:那|只看|换成|再看|这些比赛中|其中)?(?:(?:今|去|前|\d{4})年|全部年份|谁的三阶平均更好|三阶平均谁更好|有哪些比赛|哪些比赛)(?:的|呢|成绩)*[？?。]?$/i.test(text);
  if(!follow&&!peerMeetRequest.test(text))return;
  const t=(cn:string,en:string)=>lang==='zh'?cn:en;
  const simple=(answer:string)=>({result:{answer,sources:[]} as AssistantAnswer});
  const ids=text.match(id)?.map(x=>x.toUpperCase())??[];
  const years=resolveAssistantYears(text.replace(id,''),referenceYear);
  if(years.length>1||ids.length>2||/本月|近.{1,3}年|\d+月/.test(text))return simple(t('请指定两位选手和一个年份。','Choose two competitors and a single year.'));
  const year=years[0]??(follow&&!text.includes('全部年份')?saved?.year:undefined);
  const first=follow?saved!.wcaId:ids.length===2?ids[0]:viewer;
  let second=follow?saved!.peerId:ids.at(-1);
  if(!first)return simple(t('请先绑定自己的 WCA 账号，或输入两个 WCA ID。','Link your account or provide two WCA IDs.'));
  if(!second){
    const name=text.match(/我(?:和|跟|与)\s*([\p{Script=Han}]{2,6}?)\s*(?=一起|共同|同场)/u)?.[1];
    if(name){
      const people=await find(name).catch(()=>null);
      signal.throwIfAborted();
      if(people?.length===1&&people[0].match==='exact')second=people[0].wcaId;
    }
  }
  if(!second||first===second)return simple(t('请提供另一位选手的 WCA ID。','Enter the other competitor’s WCA ID.'));
  const scope:Scope={kind:'person-data',wcaId:first,peerId:second,year,keys:['peers'],events:[],interval:'month',worlds:false,cancelled:false,streak:false};
  const compare=/三阶平均/.test(text);
  const load=async(subject:string)=>{
    const data=parse(subject).parse(await read('https://api.cuberoot.me/v1/wca/person-page?wcaId='+subject+'&v=2'));
    const comps=new Map(data.comps.map(c=>[c.id,c]));
    const attended=new Set<string>(),averages=new Map<string,number>();
    for(const r of data.results){
      if(r.best<=0&&r.average<=0)continue;
      if(!comps.has(r.competition_id))throw Error('Missing competition');
      attended.add(r.competition_id);
      if(r.event_id==='333'&&r.average>0)averages.set(r.competition_id,Math.min(r.average,averages.get(r.competition_id)??Infinity));
    }
    return {comps,attended,averages,subject,name:displayCuberName(data.profile.person.name,lang==='zh')};
  };
  try{
    const [a,b]=await Promise.all([load(first),load(second)]);
    const rows=[...a.attended].filter(k=>b.attended.has(k)).map(k=>a.comps.get(k)!)
      .filter(c=>!year||c.start_date.startsWith(year+'-')).sort((x,y)=>y.start_date.localeCompare(x.start_date)||x.id.localeCompare(y.id));
    if(rows.some(c=>b.comps.get(c.id)?.start_date!==c.start_date))throw Error('Date mismatch');
    const people=[a,b],title=a.name+t('和',' and ')+b.name;
    const best=(p:typeof a,k:string)=>p.averages.get(k);
    const scores=(k:string)=>people.map(p=>best(p,k)?formatWcaResult(best(p,k)!,'333','average'):'—');
    const table:AssistantTable={kind:'table',title,columns:[t('比赛','Competition'),t('日期','Date'),...(compare?people.map(p=>p.name+t('最佳平均',' best average')):[])],
      rows:rows.map(c=>[localizeCompName(c.id,c.name,lang==='zh',{date:c.start_date}),c.start_date,...(compare?scores(c.id):[])]),
      links:rows.map(c=>'/wca/comp/'+c.id)};
    let answer=t(title+'共同参加了 '+rows.length+' 场比赛。',title+' shared '+rows.length+' competitions.');
    if(compare){
      const comparable=rows.filter(c=>best(a,c.id)&&best(b,c.id));
      const wins=(p:typeof a,q:typeof a)=>comparable.filter(c=>best(p,c.id)!<best(q,c.id)!).length;
      const x=wins(a,b),y=wins(b,a);
      answer+=t('按每场三阶最佳平均比较，'+a.name+' 领先 '+x+' 场，'+b.name+' 领先 '+y+' 场，平局 '+(comparable.length-x-y)+' 场，缺少可比成绩 '+(rows.length-comparable.length)+' 场。',
        'Best 3x3 averages per competition: '+a.name+' '+x+', '+b.name+' '+y+', tied '+(comparable.length-x-y)+', unavailable '+(rows.length-comparable.length)+'.');
    }
    const result:AssistantAnswer={answer:(year?year+' ':'')+answer,artifacts:rows.length?[table]:[],sources:people.map(p=>({id:'profile:'+p.subject,title:p.name,href:'/wca/persons/'+p.subject,read:true}))};
    return {scope,result};
  }catch{
    signal.throwIfAborted();
    return simple(t('暂时无法核实两位选手的完整参赛记录。','Could not verify both competition histories.'));
  }
}
