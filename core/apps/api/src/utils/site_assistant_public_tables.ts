import {displayCuberName} from '@cuberoot/shared/cuber-name-display';
import {localizeCity} from '@cuberoot/shared/city-localize';
import {EVENT_CN_MAP} from '@cuberoot/shared/record-news';
import {EVENT_DISPLAY_ZH} from '@cuberoot/shared/wca-events';
import type {AssistantAnswer} from '@cuberoot/shared/site-assistant';
import type {JsonReader} from './site_assistant_tools.js';

// Only published tables. The user's text is a key within a verified snapshot,
// never a URL, a permission or a request to fetch an arbitrary resource.
const root='https://static.cuberoot.me/stats/';
// Published records include retired events that are absent from live notifications.
const eventNames=new Map(Object.entries({
  ...EVENT_CN_MAP,'3x3x3 With Feet':EVENT_DISPLAY_ZH['333ft'],
  '3x3x3 Multi-Blind Old Style':EVENT_DISPLAY_ZH['333mbo'],
  Magic:EVENT_DISPLAY_ZH.magic,'Master Magic':EVENT_DISPLAY_ZH.mmagic,
}));
function eventList(value:string,zh:boolean){
  if(!zh)return value;
  return value.split(',').map(item=>eventNames.get(item.trim())??item.trim()).join('、');
}
const tables={
  complete_competition_winners:['单场包揽全项冠军','Complete competition winners','events_count,person,citizen_of,competition'],
  most_records_at_single_competition:['单场比赛最多纪录','Most records at a single competition','records,person,results'],
  records_in_most_events:['打破纪录项目数最多','Records in the highest number of events','events,person,list']
} as const;
type Table=keyof typeof tables;
const urls=new Map(Object.keys(tables).map(key=>[root+key+'.json',key as Table]));
type Calendar={id:string;name:string;city:string;country:string;start_date:string;end_date:string;competitors:number;events:string[]};
type Section={recordScope?:{region:string;level:string;event:string;type:string};rows:unknown[][]};
type Published={id:string;header:{key:string}[];rows?:unknown[][];sections?:Section[]};
const past=root+'all_past_comps.json';
const index=new WeakMap<Calendar[],Map<string,Calendar|null>>();
export function publishedTableUrl(url:string){return urls.has(url)||url===past;}
export function validPublicTable(url:string,raw:unknown){
  if(url===past)return Array.isArray(raw)&&raw.length>0&&raw.every(row=>typeof row?.id==='string');
  const key=urls.get(url),data=raw as Published;
  return !!key&&data?.id===key&&Array.isArray(data.header)&&data.header.map(h=>h?.key).join()===tables[key][2]&&
    (key==='complete_competition_winners'?Array.isArray(data.rows)&&data.rows.length>0:
      Array.isArray(data.sections)&&data.sections.length>0&&data.sections.every(s=>Array.isArray(s?.rows)));
}
function lookup(rows:Calendar[],id:string){
  let cache=index.get(rows);
  if(!cache){
    cache=new Map();
    for(const entry of rows){
      const key=entry.id.toLowerCase();
      cache.set(key,cache.has(key)?null:entry);
    }
    index.set(rows,cache);
  }
  return cache.get(id.toLowerCase());
}
const dates=/^\d{4}-\d\d-\d\d$/;
const validCount=(value:unknown):value is number=>Number.isSafeInteger(value)&&Number(value)>=0;
function calendarField(entry:Calendar,field:string,zh:boolean){
  if(/城市|在哪里举办|city/i.test(field))return entry.city;
  if(/国家|地区|country/i.test(field))return /^[A-Z]{2}$/.test(entry.country)?entry.country:undefined;
  if(/结束|end/i.test(field))return dates.test(entry.end_date)?entry.end_date:undefined;
  if(/开始|开赛|start/i.test(field))return dates.test(entry.start_date)?entry.start_date:undefined;
  if(/项目|events/i.test(field))return Array.isArray(entry.events)&&entry.events.length?new Set(entry.events).size+(zh?' 个项目':' events'):undefined;
  if(/人数|参赛者|选手|competitors/i.test(field))return validCount(entry.competitors)?entry.competitors+(zh?' 人':' competitors'):undefined;
  if(/名称|name/i.test(field))return entry.name;
}
const fields='举办城市|城市|在哪座城市举办|在哪里举办|国家代码|国家或地区代码|开始日期|开赛日期|结束日期|参赛人数|有多少位?参赛者|有多少名?选手|项目数|有几个项目|比赛名称|英文名称|city|country code|start date|end date|number of competitors|number of events|name';
const meet=new RegExp('^(?:(?:请|帮我)?(?:查一下|查询|查查|查|告诉我)?(?:(?:WCA)?(?:比赛|赛事))?)([a-z0-9_-]{1,80}\\d{4})(?:这场比赛|比赛)?(?:的)?(?:是)?('+fields+')(?:是什么|是哪里|是多少|在哪天|是哪天|是哪座城市|是哪国|是几号|多少)?$','i');
const enMeet=new RegExp('^(?:what (?:is|was) the |show (?:the )?)('+fields+') (?:of|for|at) (?:WCA )?([a-z0-9_-]{1,80}\\d{4})$','i');
const person=/^\[([^\]]+)\]\(https:\/\/www\.worldcubeassociation\.org\/persons\/(\d{4}[A-Z]{4}\d{2})\)$/;
const competition=/^\[([^\]]+)\]\(https:\/\/www\.worldcubeassociation\.org\/competitions\/([a-zA-Z0-9_-]+)(?:\/results\/by_person#[A-Z0-9]+)?\)$/;
const regions:Record<string,string>={全球:'World',世界:'World',欧洲:'Europe',亚洲:'Asia',非洲:'Africa',大洋洲:'Oceania',北美洲:'North America',南美洲:'South America'};
// Keep the independently selected fields out of the rendered message and
// the public API, but available to the reasoning pass for this turn.
const selectedFields=new WeakMap<AssistantAnswer,Record<string,unknown>>();
export function selectionFor(answer:AssistantAnswer){return selectedFields.get(answer);}
function result(answer:string,title:string,href:string,selection:Record<string,unknown>):AssistantAnswer{
  const message={answer,sources:[{id:'published:'+href,title,href,read:true}]};
  selectedFields.set(message,selection);
  return message;
}
export async function publishedTableAnswer(question:string,lang:'zh'|'en',read:JsonReader,metadata?:(id:string)=>Promise<{title?:string}|undefined>):Promise<AssistantAnswer|undefined>{
  if(question.length>180)return;
  const raw=question.normalize('NFKC').trim().replace(/[。?!]+$/,'');
  const q=raw.replace(/\s+/g,'');
  const cn=meet.exec(raw.replace(/^WCA\s+/i,'').replace(/\s+/g,'')),en=enMeet.exec(raw),zh=lang==='zh';
  if(cn||en){
    const id=cn?.[1]??en![2],field=cn?.[2]??en![1];
    const data=await read(past);
    if(!Array.isArray(data)||!index.has(data)&&!validPublicTable(past,data))return;
    const entry=lookup(data,id);
    if(!entry||!entry.name)return;
    const name=(zh && !/英文名称/.test(field)?(await metadata?.(entry.id))?.title:undefined)??entry.name;
    const rawValue=calendarField(entry,field,zh);
    if(!rawValue)return;
    const value=zh&&metadata&&/城市|在哪里举办|city/i.test(field)?localizeCity(entry.city,true,entry.country)
      : /比赛名称/.test(field)?name:rawValue;
    return result(name+(zh?'，':', ')+value+(zh?'。':'.'),name,'/wca/comp/'+entry.id,{competition:entry.id,name,field,value});
  }
  const winners=/^(?:请查|查询|查一下|按|根据)?(?:本站)?(?:WCA)?(?:单场包揽全项冠军|全项冠军)(?:统计|榜单|表)?[,中里上:]*([a-z0-9_-]{1,80}\d{4})(?:这场比赛|比赛)?(?:的)?(?:谁|哪位选手|谁是|冠军是谁|由谁|包揽者是谁|冠军|获胜者|包揽者|选手|有多少个项目|共几项)(?:是|拿下|获得|包揽|赢得|夺得)?了?(?:全项冠军|全部项目|几个项目|几项|多少项|多少个项目|冠军)?(?:的冠军)?(?:姓名|WCAID)?(?:,?(?:和|及)项目数)?$/i.exec(q);
  const scoped=/^(?:查|请查|查询|按|根据)?(?:本站)?(?:WCA)?(单场比赛最多纪录|打破纪录项目数最多)(?:统计|榜单|表)?[,中里上:]*([\u4e00-\u9fa5]+)(WR|CR|NR)(?:分区|榜)?[,中里上:]*([0-9]{4}[a-z]{4}\d{2})(?:的|在)?(?:([a-z0-9_-]{1,80}\d{4})(?:比赛)?(?:中|上|的)?)?(?:一?共)?(?:有|打破|涉及|涵盖|刷新|创造|获得)?(?:过|了)?(?:(?:多少|几)(?:个项目|项纪录|项|次|条纪录)|(?:纪录|项目)数量是多少|哪些项目)$/i.exec(q);
  if(!winners&&!scoped)return;
  const key:Table=winners?'complete_competition_winners':scoped![1]==='单场比赛最多纪录'?'most_records_at_single_competition':'records_in_most_events';
  const url=root+key+'.json',data:Published=await read(url);
  if(!validPublicTable(url,data))return;
  let rows=data.rows;
  if(scoped){
    const region=regions[scoped[2]],level=scoped[3].toUpperCase();
    if(!region||key==='records_in_most_events'&&scoped[5])return;
    const partition=data.sections!.filter(({recordScope:s})=>s?.region===region&&s.level===level&&s.type==='all'&&!s.event);
    if(partition.length!==1)return;
    rows=partition[0].rows;
  }
  if(!rows)return;
  const hits=[];
  for(const row of rows){
    if(!Array.isArray(row)||!validCount(row[0]))continue;
    const who=person.exec(String(row[1]));
    if(!who||scoped&&who[2]!==scoped[4].toUpperCase())continue;
    const comp=competition.exec(String(row[winners?3:2]));
    const target=winners?.[1]??scoped?.[5];
    if(target&&comp?.[2].toLowerCase()!==target.toLowerCase())continue;
    if(key!=='records_in_most_events'&&!comp)continue;
    const unit=key==='most_records_at_single_competition'?(zh?' 项纪录':' records'):(zh?' 个项目':' events');
    // Keep an explicitly requested identifier alongside its readable label
    // in statistics tables. A label never becomes a query key.
    const name=zh&&comp?(await metadata?.(comp[2]))?.title??comp[1]:comp?.[1];
    const display=zh&&metadata?displayCuberName(who[1],true):who[1];
    const detail=comp?name+' ('+comp[2]+')':eventList(String(row[2]),zh);
    hits.push({selection:{
      table:tables[key][zh?0:1],competition:comp?.[2],competitionName:name,
      ...(winners?{winner:display}:{person:display,scope:scoped?.[2],level:scoped?.[3]}),
      wcaId:who[2],total:row[0]+unit
    },text:[display+' ('+who[2]+')',detail,row[0]+unit].join(zh?'，':', ')});
  }
  if(hits.length!==1)return;
  const source=tables[key][zh?0:1];
  return result((scoped?scoped[2]+' '+scoped[3].toUpperCase()+' ':'') +hits[0].text+(zh?'。':'.'),source,'/wca/'+key,hits[0].selection);
}
