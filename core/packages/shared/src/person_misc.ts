import { displayCuberName } from './cuber_name_display.ts';
import type { AssistantTable } from './site_assistant';

export const miscSections = {
  closest: {zh:'最亲密魔友',en:'Closest cubers',fields:['closest[].wcaId','closest[].name','closest[].shared','closest[].iso2']},
  met: {zh:'见过的魔友',en:'Cubers met',fields:['totalMet','distribution[].shared','distribution[].cubers']},
  streak: {zh:'连续个人纪录',en:'Personal record streak',fields:['recordStreak.current','recordStreak.longest']},
  regions: {zh:'去过的省份',en:'Regions visited',fields:['comps[].city','comps[].country_iso2']},
} as const;
export type MiscMetric=keyof typeof miscSections;
export type PeerSelection={metric:Exclude<MiscMetric,'regions'>;rank?:number;shared?:number;year?:number};
export type PersonMisc = {
  wcaId:string;year?:number;rank?:number;myComps:number;totalMet:number;
  closest:{wcaId:string;name:string;iso2?:string|null;shared:number;place?:number}[];
  distribution:{shared:number;cubers:number}[];
  recordStreak:Record<'current'|'longest',{compId:string;name:string;date:string|null}[]>;
};
export const miscHref=(id:string)=>'/wca/persons/'+id+'?tab=misc';
const positive=(v:number)=>Number.isSafeInteger(v)&&v>0;
const idPattern=/^\d{4}[A-Z]{4}\d{2}$/;
export function validPersonMisc(data:PersonMisc,id:string,year?:number,rank?:number):boolean {
  if(!data||data.wcaId!==id||!idPattern.test(id)||data.year!==year||data.rank!==rank||
    !positive(data.myComps+1)||!positive(data.totalMet+1)||!Array.isArray(data.closest)||!Array.isArray(data.distribution)||
    ![data.recordStreak?.current,data.recordStreak?.longest].every(list=>Array.isArray(list)&&list.every(r=>
      r&&typeof r.compId==='string'&&/^[\w-]+$/.test(r.compId)&&typeof r.name==='string'&&(r.date===null||typeof r.date==='string'))))return false;
  const counts=new Map<number,number>();
  let sum=0;
  for(const d of data.distribution){
    if(!d||!positive(d.shared)||d.shared>data.myComps||!positive(d.cubers)||counts.has(d.shared))return false;
    counts.set(d.shared,d.cubers);
    sum+=d.cubers;
  }
  const offset=(rank??1)-1;
  if(sum!==data.totalMet||data.closest.length!==Math.min(20,Math.max(0,sum-offset)))return false;
  const ids=new Set([id]);
  const groups=[...counts].sort(([a],[b])=>b-a);
  let index=0,place=1;
  for(const [shared,count] of groups){
    while(index<data.closest.length&&offset+index<place-1+count){
      const p=data.closest[index++];
      if(!p||!idPattern.test(p.wcaId)||ids.has(p.wcaId)||typeof p.name!=='string'||!p.name.trim()||
        (p.iso2!=null&&!/^[A-Z]{2}$/.test(p.iso2))||p.shared!==shared||(rank&&p.place!==place))return false;
      ids.add(p.wcaId);
    }
    place+=count;
  }
  return true;
}

export function peerAnswer(data:PersonMisc,selection:PeerSelection,lang:'zh'|'en'){
  const {metric,rank=1,shared,year}=selection;
  const zh=lang==='zh';
  const t=(cn:string,en:string)=>zh?cn:en;
  const titleHref=miscHref(data.wcaId);
  const prefix=year?t(year+' 年',year+' '):'';
  const tables:AssistantTable[]=[];
  const groups=[...data.distribution].sort((a,b)=>b.shared-a.shared);
  const ranks=new Map<number,number>();
  let place=1;
  for(const g of groups){ranks.set(g.shared,place);place+=g.cubers;}
  const closest=data.closest.filter(p=>metric==='met'&&shared!==undefined
    ? p.shared===shared : !selection.rank||ranks.get(p.shared)===rank);
  const person=(p:PersonMisc['closest'][number])=>displayCuberName(p.name,zh);
  let answer='';
  if(metric==='met'){
    const total=shared===undefined?data.totalMet:groups.find(g=>g.shared===shared)?.cubers??0;
    answer=shared===undefined?t('共见过 '+total+' 位魔友（按同场参赛统计）。','Competed alongside '+total+' distinct cubers.'):
      t('同场参赛 '+shared+' 次的魔友有 '+total+' 人。',total+' cubers shared exactly '+shared+' competitions.');
    if(shared!==undefined && total>0){
      const listed=closest.slice(0,5).map(person);
      if(listed.length)answer+=t('其中有'+listed.join('、')+'。',' These include '+listed.join(', ')+'.');
      if(closest.length<total)answer+=t('当前名单只显示 '+closest.length+' 人。',' Showing '+closest.length+' names.');
    }
  }else if(metric==='streak'){
    const {current,longest}=data.recordStreak;
    answer=t('当前连续 '+current.length+' 场刷新个人纪录，最长连续 '+longest.length+' 场。',
      'Current PR streak: '+current.length+' competitions. Longest: '+longest.length+'.');
  }else if(!closest.length){
    answer=!data.myComps?t('没有收录的参赛记录。','No recorded competitions.'):
      !data.totalMet?t('没有同场参赛的其他选手。','No other competitors recorded.'):
      t('没有第 '+rank+' 名，请查看并列名次和同场次数分布。','No rank '+rank+'. Check ties and the distribution.');
  }else{
    const top=closest[0]!;
    const count=groups.find(g=>g.shared===top.shared)!.cubers;
    const names=closest.filter(p=>p.shared===top.shared).slice(0,5).map(person);
    const label=names.join(t('、',', '))+(names.length<count?t('等 '+count+' 人',' and '+(count-names.length)+' others'):'');
    answer=t((rank===1?'按同场比赛次数统计，最亲密的魔友是':(count>1?'并列':'')+'第 '+rank+' 名是')+label+'，共同参加了 '+top.shared+' 场比赛。',
      (rank===1?'Most shared competitions':'Rank '+rank)+': '+label+' ('+top.shared+' competitions).');
  }
  if(metric!=='streak'){
    if(closest.length)tables.push({kind:'table',titleHref,title:prefix+miscSections.closest[lang],
      columns:[t('排名','Rank'),t('选手','Person'),t('同场次数','Shared competitions')],
      rows:closest.map(p=>[String(ranks.get(p.shared)),person(p),String(p.shared)]),
      cellLinks:closest.map(p=>[null,'/wca/persons/'+p.wcaId,null]),personCountries:closest.map(p=>p.iso2??null)});
    if(groups.length){
      const table:AssistantTable={kind:'table',titleHref,title:prefix+miscSections.met[lang],
        columns:[t('同场次数','Shared competitions'),t('人数','People')],
        rows:groups.map(d=>[String(d.shared),String(d.cubers)])};
      if(metric==='met')tables.unshift(table);else tables.push(table);
    }
  }
  return {answer:prefix+answer,tables};
}

export interface RegionStat {
  key: string;
  label: string;
  iso2: string | null; // 国家分支带该国旗;中国省份分支带 CN 国旗;XW/X* 伪代码为 null
  count: number;
}

export function groupVisitedRegions(comps: readonly {city:string;country_iso2:string}[], isZh:boolean, resolveCnProvince:(city:string)=>{zh:string;en:string}|null, countryName:(iso:string,zh:boolean)=>string): RegionStat[] {
  const m = new Map<string, RegionStat>();
  for (const c of comps) {
    const iso2 = (c.country_iso2 || '').toUpperCase();
    const prov = iso2 === 'CN' ? resolveCnProvince(c.city || '') : null;
    let key: string;
    let label: string;
    let flag: string | null;
    if (prov) {
      key = `P:${prov.en}`;
      // 国际站语境下省份单写「广东」歧义,统一加中国国旗 + 「中国」前缀
      label = isZh ? `中国${prov.zh}` : `${prov.en}, China`;
      flag = 'CN';
    } else {
      key = `C:${iso2}`;
      label = iso2 ? countryName(iso2, isZh) : '—';
      // WCA 多国/大洲伪代码(XW 全球 / XA-XO 各洲,如 FMC 同时多国)无国旗,只显名称
      flag = iso2 && !iso2.startsWith('X') ? iso2 : null;
    }
    const cur = m.get(key);
    if (cur) cur.count++;
    else m.set(key, { key, label, iso2: flag, count: 1 });
  }
  return [...m.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}
