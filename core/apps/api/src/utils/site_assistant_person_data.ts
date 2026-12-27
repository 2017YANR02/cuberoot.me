import {assistantDeadline} from './site_assistant_diagnostics.js';
import {peerMeetAnswer,peerMeetRequest} from './site_assistant_peer_meets.js';
import { officialPersonMisc, miscHref, miscSections, validPersonMisc, peerAnswer, groupVisitedRegions, type PeerSelection, type PersonMisc } from '@cuberoot/shared/site-assistant';
import { countryName } from '@cuberoot/shared/country-name';
import { resolveCnProvince } from '@cuberoot/shared/city-localize';
import { peerRequest, peerIntent } from './site_assistant_misc_intent.js';
import { groupAwardMedals } from '@cuberoot/shared/cubing-live';
import { z } from 'zod';
import { resolveAssistantYears, personDataPath, type PersonDataKey, type AssistantTable, type AssistantAnswer } from '@cuberoot/shared/site-assistant';
import { EVENT_DISPLAY_EN, EVENT_DISPLAY_ZH } from '@cuberoot/shared/wca-events';
import { formatWcaResult } from '@cuberoot/shared/wca-format-result';
import { displayCuberName } from '@cuberoot/shared/cuber-name-display';
import { championshipLevelLabel, localizeCompName } from '@cuberoot/shared/comp-localize';
import { findAssistantPeople, findPublicAssistantPeople } from './site_assistant_people.js';
import { roundEventMentions } from './site_assistant_event_scope.js';
import type { JsonReader } from './site_assistant_tools.js';
import type { QueryScope } from './site_assistant_context.js';

const identifiers = /\b\d{4}[a-z]{4}\d\d\b/ig;
const resources: Record<PersonDataKey, [RegExp,string,string]> = {
  categories: [/分组(?:获奖|领奖台|奖牌|登台)|组别(?:获奖|奖牌)|(?:category|group) (?:awards?|medals?|podiums?)/i,'已收录的分组获奖','Collected category awards'],
  former: [/曾用名|曾用身份|曾属国|曾用国籍|原名|former (?:names?|identities|nationalit)|previous names?/i,'曾用身份','Former identities'],
  peers: [peerRequest,'同场记录和连续个人纪录','Shared competitions and PR streaks'],
  podiums: [/(?:锦标赛|冠军赛|世锦赛).{0,8}(?:领奖台|登台|奖牌)|championship podiums?/i,'锦标赛领奖台','Championship podiums'],
  history: [/(?:排名|名次)(?:的)?(?:变化|走势|曲线|历史|趋势)|历史(?:世界|洲际|国内)?排名(?:曲线|走势|变化|记录)?|年末.{0,8}排名|rank(?:ing)? (?:history|trend)|year.end rank/i,'排名历史','Rank history'],
  best: [/(?:生涯|曾经|最好|最佳|最高|巅峰).{0,14}(?:排名|名次|排第)|(?:排名|名次).{0,6}(?:最高|最佳|最好)|(?:best|peak|highest).{0,22}rank/i,'生涯最佳排名','Career best ranks'],
  combos: [/最佳项目组合|最优(?:项目)?组合|最强项目组合|best event combo/i,'最佳项目组合','Best event combinations'],
  subset: [/自选(?:项目|组合)排名|subset ranks/i,'自选项目名次和','Selected event rank sums'],
  sum: [/名次和|排名总和|排名之和|\bso[wcn]?r\b|sum of ranks/i,'排名总和','Sum of ranks'],
  live: [/直播成绩|未收录的成绩|未入库的成绩|live results/i,'直播成绩（非官方）','Live results (unofficial)'],
};
export const personDataRequest=(q:string)=>peerMeetRequest.test(q)||Object.values(resources).some(([matcher])=>matcher.test(q));
const int = z.number().int();
const pos = int.positive();
const event = z.string().regex(/^[a-z0-9]+$/i);
const comp = z.string().regex(/^[a-zA-Z0-9_-]+$/);
const rank = z.object({rank:pos,year:int,value:int.nullable()});
const scopeRanks = z.object({world:rank.optional(), continent:rank.optional(), country:rank.optional()});

const metric = z.object({rank:pos,total:int.nullable(),year:int.optional(),continentRank:pos.optional(),countryRank:pos.optional()});
const triple = z.object({eventsDone:int.nonnegative().optional(),sowr:metric.nullable(),socr:metric.nullable(),sonr:metric.nullable()}).nullable();
const combo = z.object({rank:pos,comboCount:int.nonnegative(),combos:z.array(z.array(event))});
const historyRow = z.object({year:pos,month:pos.max(12).optional(),single:int.nullable(),average:int.nullable(),
  singleWorldRank:int.nullable(),singleContinentRank:int.nullable(),singleCountryRank:int.nullable(),
  avgWorldRank:int.nullable(),avgContinentRank:int.nullable(),avgCountryRank:int.nullable()});
type Scope = Extract<QueryScope,{kind:'person-data'}>;
type Lang = 'zh'|'en';

export function presentPersonSection(key:PersonDataKey, input:unknown, state:Scope, lang:Lang):AssistantTable[] {
  const {wcaId}=state;
  if(key!=='categories')z.object({wcaId:z.literal(wcaId)}).parse(input);
  const zh=lang==='zh';
  const t=(cn:string,en:string)=>zh?cn:en;
  const eventName=(id:string)=>(zh?EVENT_DISPLAY_ZH:EVENT_DISPLAY_EN)[id]??id;
  const matches=(id:string)=>!state.events.length || state.events.includes(id);
  const kinds = state.metric?[state.metric]:['single','average'] as const;
  const levels = state.level?[state.level]:['world','continent','country'] as const;
  const type={single:t('单次','Single'),average:t('平均','Average')};
  const area={world:t('世界','World'),continent:t('洲际','Continent'),country:t('国内','National')};
  const href=key==='peers'?miscHref(wcaId):'/wca/persons/'+wcaId+(key==='categories'?'?tab=group-awards':'');
  const title=t(resources[key][1],resources[key][2]);
  const table=(columns:string[],rows:string[][],links?:string[],caption=title):AssistantTable=>({
    kind:'table',title:caption,titleHref:href,columns,rows,...(links?{links}:{})});
  const project=t('项目','Event'),place=t('名次','Rank'),score=t('成绩','Result'),year=t('年份','Year');
  const labels=[project,t('类型','Type'),t('范围','Scope'),place];
  const competition=t('比赛','Competition');
  const result=(v:number|null,id:string,m:'single'|'average')=>v===null?'—':formatWcaResult(v,id,m);
  const attempts=(values:number[],id:string)=>values.map(value=>value?result(value,id,'single'):'—').join(', ')||'—';
  const compName=(id:string,name:string|null,date?:string|null)=>localizeCompName(id,name||id,zh,{date:date??undefined});
  switch(key){
    case 'categories': {
      const award=z.object({
        wcaId:z.literal(wcaId),competitionId:comp,competitionName:z.string(),date:z.string(),endDate:z.string().nullable(),
        eventId:event,roundNumber:pos,place:pos,best:int,average:int,attempts:z.array(int),provisional:z.boolean(),
        group:z.object({type:z.string(),age:pos.optional(),under:z.boolean().optional()}),
      });
      const data=z.object({rows:z.array(award),coverage:z.literal('collected'),stale:z.boolean()}).parse(input);
      const rows=data.rows.filter(r=>matches(r.eventId)&&(!state.year||r.date.startsWith(state.year+'-')));
      const medals=groupAwardMedals(rows);
      const caption=[title,t('金','Gold'),medals[0],t('银','Silver'),medals[1],t('铜','Bronze'),medals[2],
        data.stale?t('保存的记录','Saved records'):''].join(' ').trim();
      return [table([competition,t('日期','Date'),project,t('组别','Category'),t('轮次','Round'),place,
        ...kinds.map(k=>type[k]),t('详细成绩','Solves')],rows.map(r=>[
          compName(r.competitionId,r.competitionName,r.date),r.endDate&&r.endDate!==r.date?r.date+' – '+r.endDate:r.date,
          eventName(r.eventId),r.group.type==='age'&&r.group.age?(r.group.under?'U':'O')+r.group.age:
            r.group.type==='female'?t('女子组','Female'):r.group.type==='newcomer'?t('新人组','Newcomer'):r.group.type,
          'R'+r.roundNumber,String(r.place)+(r.provisional?t('（暂定）',' (provisional)'):''),
          ...kinds.map(k=>result(k==='single'?r.best:r.average>0?r.average:null,r.eventId,k)),attempts(r.attempts,r.eventId),
        ]),rows.map(r=>'/wca/comp/'+r.competitionId),caption)];
    }
    case 'former': {
      const {former}=z.object({former:z.array(z.object({name:z.string(),iso2:z.string().nullable()}))}).parse(input);
      return [table([t('曾用姓名','Former name'),t('国家或地区','Country or region')],former.map(row=>[displayCuberName(row.name,zh),row.iso2||'—']),former.map(()=>href))];
    }
    case 'best': {
      const {events}=z.object({events:z.record(event,z.object({single:scopeRanks.optional(),average:scopeRanks.optional()}))}).parse(input);
      const rows:string[][]=[];
      for(const [id,values] of Object.entries(events)) if(matches(id)) for(const m of kinds) for(const l of levels){
        const cell=values[m]?.[l];
        if(cell)rows.push([eventName(id),type[m],area[l],String(cell.rank),cell.year?String(cell.year):'—',result(cell.value,id,m)]);
      }
      return [table([...labels,year,score],rows)];
    }
    case 'history': {
      const id=state.events[0]!;
      const data=z.object({eventId:z.literal(id),granularity:z.literal(state.interval),rows:z.array(historyRow)}).parse(input);
      const rows=data.rows.filter(row=>!state.year||state.year===row.year).map(row=>{
        if(state.interval==='month'&&!row.month)throw Error('Missing month');
        const date=row.month?row.year+'-'+String(row.month).padStart(2,'0'):String(row.year);
        return [date,eventName(id),...kinds.flatMap(m=>[result(row[m],id,m),...levels.map(l=>{
          const ranks=m==='single'?{world:row.singleWorldRank,continent:row.singleContinentRank,country:row.singleCountryRank}
            :{world:row.avgWorldRank,continent:row.avgContinentRank,country:row.avgCountryRank};
          return String(ranks[l]||'—');
        })])];
      });
      return [table([t('时间','Period'),project,...kinds.flatMap(m=>[type[m],...levels.map(l=>area[l]+' '+type[m]+' '+place)])],rows)];
    }
    case 'peers': {
      const data=input as PersonMisc;
      if(!validPersonMisc(data,wcaId,state.year,state.peerRank)&&
        !(state.peerRank&&state.peerRank<=20&&validPersonMisc(data,wcaId,state.year)))throw Error('Invalid person statistics');
      const tables=state.year?[]:[table([t('参赛场数','Competitions'),t('见过的魔友','Cubers met'),t('当前连续 PR','Current PR streak'),t('最长连续 PR','Longest PR streak')],
        [[data.myComps,data.totalMet,data.recordStreak.current.length,data.recordStreak.longest.length].map(String)])];
      if(state.streak){
        for(const k of ['current','longest'] as const) {
          const rows=data.recordStreak[k];
          tables.push(table([competition,t('日期','Date')],rows.map(r=>[compName(r.compId,r.name,r.date),r.date??'—']),
            rows.map(r=>'/wca/comp/'+r.compId),k==='current'?t('当前连续 PR','Current PR streak'):t('最长连续 PR','Longest PR streak')));
        }
      }else{
        tables.unshift(...peerAnswer(data,selectionFor(state),lang).tables);
      }
      return tables;
    }
    case 'podiums': {
      const {rows}=z.object({rows:z.array(z.object({compId:comp,compName:z.string().nullable(),compDate:z.string().nullable(),
        eventId:event,level:z.string(),place:pos.max(3),best:int,average:int,attempts:z.array(int),
        singleRecord:z.string().nullable(),averageRecord:z.string().nullable()}))}).parse(input);
      const chosen=rows.filter(r=>matches(r.eventId)&&(!state.worlds||r.level==='world')&&(!state.year||r.compDate?.startsWith(String(state.year))));
      return [table([competition,t('日期','Date'),project,t('级别','Level'),place,type.single,type.average,
        t('每次成绩','Attempts'),t('单次纪录','Single record'),t('平均纪录','Average record')],chosen.map(r=>[
        compName(r.compId,r.compName,r.compDate),r.compDate??'—',eventName(r.eventId),championshipLevelLabel(r.level,lang),
        String(r.place),result(r.best,r.eventId,'single'),result(r.average,r.eventId,'average'),
        attempts(r.attempts,r.eventId),r.singleRecord||'—',r.averageRecord||'—']),chosen.map(r=>'/wca/comp/'+r.compId))];
    }
    case 'live': {
      const data=z.object({unavailable:z.boolean().optional(),comps:z.array(z.object({id:comp,name:z.string()})),
        results:z.array(z.object({competition_id:comp,event_id:event,round_type_id:z.string(),best:int,average:int,pos:int,attempts:z.array(int)}))}).parse(input);
      if(data.unavailable)throw Error('Live feed unavailable');
      const names=new Map(data.comps.map(c=>[c.id,c.name]));
      const rows=data.results.filter(r=>matches(r.event_id));
      return [table([competition,project,t('轮次','Round'),place,type.single,type.average,t('每次成绩','Attempts')],rows.map(r=>[
        compName(r.competition_id,names.get(r.competition_id)??null),eventName(r.event_id),r.round_type_id,String(r.pos),
        result(r.best,r.event_id,'single'),result(r.average,r.event_id,'average'),
        attempts(r.attempts,r.event_id)]),rows.map(r=>'/wca/comp/'+r.competition_id))];
    }
    case 'subset': {
      const row=z.object({events:z.array(event),eventsDone:int.nonnegative(),isAvg:z.boolean(),
        sowr:metric.nullable(),socr:metric.nullable(),sonr:metric.nullable()}).parse(input);
      if(row.isAvg!==(state.metric==='average')||row.events.length!==state.events.length||
        !state.events.every(e=>row.events.includes(e)))throw Error('Event subset mismatch');
      const caption=state.events.map(eventName).join(', ');
      return [table([project,t('类型','Type'),t('完成项目','Events done'),t('指标','Index'),title,place],
        (['sowr','socr','sonr'] as const).flatMap(k=>{
          const entry=row[k];
          return entry?[[caption,type[row.isAvg?'average':'single'],String(row.eventsDone),k.toUpperCase(),String(entry.total??'—'),String(entry.rank)]]:[];
        }))];
    }
    case 'sum': {
      const data=z.object({single:triple,average:triple,bestSingle:triple,bestAverage:triple,inclCancelled:z.boolean().optional()}).parse(input);
      if(!!data.inclCancelled!==state.cancelled)throw Error('Event scope mismatch');
      const rows:string[][]=[];
      for(const m of kinds)for(const best of [false,true])for(const k of ['sowr','socr','sonr'] as const){
        const row=(best?data[m==='single'?'bestSingle':'bestAverage']:data[m])?.[k];
        if(row)rows.push([type[m],k.toUpperCase(),best?t('历史最佳','Best'):t('当前','Current'),String(row.total??'—'),String(row.rank),String(row.year||'—'),
          String(row.continentRank??'—'),String(row.countryRank??'—'),String(best?'—':data[m]?.eventsDone??'—')]);
      }
      return [table([t('类型','Type'),t('指标','Index'),t('时间','Period'),title,place,year,
        t('同一指标洲内排名','Continental subrank'),t('同一指标国内排名','National subrank'),t('完成项目','Events done')],rows)];
    }
    case 'combos': {
      const {best}=z.object({inclCancelled:z.literal(state.cancelled),best:z.object({single:combo.optional(),average:combo.optional()})}).parse(input);
      return [table([t('类型','Type'),place,t('组合总数','Total combinations'),t('已列组合','Listed combinations')],kinds.flatMap(m=>{
        const row=best[m];
        return row?[[type[m],String(row.rank),String(row.comboCount),row.combos.map(ids=>ids.map(eventName).join(', ')).join(' / ')||'—']]:[];
      }))];
    }
  }
}

function selectionFor(state:Scope):PeerSelection{
  return {metric:state.streak?'streak':state.peerMetric==='met'?'met':'closest',year:state.year,rank:state.peerRank,shared:state.sharedCount};
}

type Delivery={result:AssistantAnswer;scope?:Scope};
export async function personDataAnswer(q:string,lang:Lang,viewer:string|undefined,prior:QueryScope|undefined,
  read:JsonReader,signal:AbortSignal,find=findAssistantPeople,referenceYear=new Date().getUTCFullYear()):Promise<Delivery|undefined>{
  const t=(zh:string,en:string)=>lang==='zh'?zh:en;
  const text=q.normalize('NFKC').trim();
  if(/翻译|改写|如何计算|怎么算|计算规则|什么是|translate|define|how (?:do|is)/i.test(text))return;
  const saved=prior?.kind==='person-data'?prior:undefined;
  if(peerMeetRequest.test(text)||saved?.peerId){
    const pair=await peerMeetAnswer(text,lang,viewer,prior,read,signal,find,referenceYear);
    if(pair)return pair;
  }
  const peer=peerIntent(text);
  // An inequality is not an exact bucket in the profile distribution.
  if(peer.shared!==undefined && /至少|至多|以上|以下|超过|不少于|不超过|多于|少于/.test(text))return;
  const continuing=saved?.keys.length===1&&saved.keys[0]==='peers'&&peer.follow;
  const detected=(Object.keys(resources) as PersonDataKey[]).filter(k=>resources[k][0].test(text));
  if(continuing&&!detected.length)detected.push('peers');
  if(!detected.length&&(!saved||saved.peerId))return;
  const events=roundEventMentions(text.replace(identifiers,'')).flatMap(m=>m.event?[m.event]:[]);
  const ids=text.match(identifiers)?.map(s=>s.toUpperCase())??[];
  const metric=/单次|\bsingles?\b/i.test(text)?'single':/平均|\baverages?\b/i.test(text)?'average':undefined;
  const level=/世界|全球|world/i.test(text)?'world':/国内|全国|national/i.test(text)?'country':/洲际|洲排名|continental/i.test(text)?'continent':undefined;
  const years=resolveAssistantYears(text.replace(identifiers,''),referenceYear);
  if(years.length>1)return;
  const year=years[0];
  const follow=saved&&text.length<=45&&(/^(?:那|再|换|只|改|看|按|还有|这个|他|她|呢|what about|and |now |show |only )/i.test(text)||/[呢?？]$/.test(text))
    && (metric||level||year||events.length||ids.length||/按年|按月|含废止|所有项目/.test(text))
    && !/比赛|训练|判罚|复盘|纪录|公式|冠军|世界纪录|天气|哪里|怎么|链接|打开|为什么|比赛|练习|解释/.test(text);
  if(!detected.length&&!follow)return;
  const keys=detected.length?detected:[...saved!.keys];
  if(keys.includes('history') && keys.includes('best') && !/最佳|最高|best|peak|highest/i.test(text))keys.splice(keys.indexOf('best'),1);
  const peers=keys.includes('peers');
  const request=text.replace(/^(?:请问|请|帮我|给我|查查|查一下|查询|查看|查|看看|选手|我想知道|我想看|show me |show |what is |tell me )+/i,'').trim();
  const self=peers&&/^(?:(?:请|帮我|查一下|告诉我|请问|看一下|想知道|看看|查查)\s*)*我|(?:和|跟|与)我|\b(?:I|me|my)\b/i.test(request)||/(?:^|查|看|下|问)我(?:的|自己|在|和|有|曾|最|[二三四五六七]阶|单手|金字塔|时钟|斜转|五魔|盲拧|\s*\d)|\bmy\b/i.test(text);
  // The possessive particle in 最亲密的魔友 belongs to the metric, even
  // when the speaker omits the possessive after the competitor's name.
  const peerStart=peers?request.search(peerRequest):-1;
  const namedPeer=peerStart>0?request.slice(0,peerStart).trim()
    .replace(/的?最?$/,'').replace(/(?:今年|去年|前年|历年|[0-9]{4}年)$/,'').replace(/的$/,'').trim():undefined;
  const subject=namedPeer&&/^[\p{Script=Han}]{2,4}$/u.test(namedPeer)?namedPeer:
    peerStart>=0&&!namedPeer?undefined:request.match(/^([\p{Script=Han}]{2,6}?|[a-z]+(?: [a-z]+){1,3})(?:的|在|曾用名|'s)/iu)?.[1];
  // A year filter belongs to the history series. Never present a career
  // peak as a peak in a requested year.
  if(year&&keys.some(k=>k!=='peers'&&k!=='history'&&k!=='podiums'&&k!=='categories'))return;
  const simple=(answer:string):Delivery=>({result:{answer,sources:[]}});
  if(/(?:去年同期|本月|近[一二三四五六七八九十0-9]+年|上月|\d+月)/i.test(text))return;
  if(ids.length>1||/对比|比较|compare/i.test(text))return;
  let wcaId=ids[0]??(self?viewer:undefined);
  let name:string|undefined;
  if(!wcaId&&!self&&subject&&!/^(?:这位|这个|选手|刚才|之前|上面|上一个|历史|排名|他的|她的)/.test(subject)&&!roundEventMentions(subject).length){
    let people=await find(subject).catch(()=>null);
    signal.throwIfAborted();
    if(!people?.length&&find===findAssistantPeople&&subject===namedPeer&&/^[\p{Script=Han}]{2,4}$/u.test(subject)){
      people=await findPublicAssistantPeople(subject,read,false,true).catch(()=>null);
    }
    if(!people){signal.throwIfAborted();return simple(t('暂时无法读取选手目录，请稍后重试。','Competitor directory unavailable. Please retry.'));}
    signal.throwIfAborted();
    if(people.length>1||people[0]?.match==='partial'||people[0]?.match==='pinyin'){
      const options=people.slice(0,5).map(p=>({
        label:displayCuberName(p.name,lang==='zh')+' ('+p.country+')',
        description:p.wcaId,reply:text.replace(subject,p.wcaId),
      }));
      return {result:{answer:t('请选择要查询的选手，或输入 WCA ID。','Choose a competitor or enter a WCA ID.'),sources:[],clarificationOptions:options}};
    }
    if(!people.length)return simple(t('没有匹配到这位选手，请补充 WCA ID。','No competitor matched. Please provide the WCA ID.'));
    wcaId=people[0].wcaId;
    name=displayCuberName(people[0].name,lang==='zh');
  }
  const inherit=!!saved&&!self&&!ids.length&&(continuing||!subject||/^(?:这位|这个|选手|刚才|之前|上面|上一个|历史|排名|他的|她的)/.test(subject)||!!roundEventMentions(subject).length);
  if(inherit){wcaId=saved.wcaId;name=saved.name;}
  if(!wcaId){
    if(peers&&!self)return simple(t('想查哪位选手？请提供姓名或 WCA ID。','Which competitor? Enter a name or WCA ID.'));
    if(self)return simple(t('请先绑定自己的 WCA 账号。','Please link your WCA account first.'));
    return;
  }
  const old=inherit||saved&&saved.wcaId===wcaId&&follow?saved:undefined;
  if(!name)name=old?.name;
  const same=old&&keys.length===old.keys.length&&keys.every(k=>old.keys.includes(k));
  const peerMetric=continuing&&!peer.rank&&!peer.shared&&peer.metric==='closest'?saved.peerMetric:peer.metric;
  if(peers&&peerMetric==='streak'&&(year||events.length))return simple(t('主页按生涯和全部项目统计连续场次。','The profile tracks career PR streaks across calendar years.'));
  if(peers&&events.length&&peerMetric!=='streak')return simple(t('主页同场统计涵盖所有项目。要查看全部项目吗？','The profile counts shared competitions across all events. Show all events?'));
  const state:Scope={kind:'person-data',keys,wcaId,name,
    events:/全(?:部|部的)?项目|所有项目|all events/i.test(text)?[]:events.length?[...new Set(events)]:old?.events??[],
    metric:/单次.{0,4}平均|平均.{0,4}单次|both/i.test(text)?undefined:metric??(same?old.metric:undefined),
    level:/所有范围|各级/.test(text)?undefined:level??(same?old.level:undefined),
    year:year??(same&&(!peers||continuing)&&!/全部年份|历年/.test(text)?old.year:undefined),
    interval:/逐年|按年|年末|yearly|annual/i.test(text)?'year':/按月|逐月|monthly/i.test(text)?'month':old?.interval??'month',
    worlds:/世锦赛|世界锦标赛|world championship/i.test(text)||!!(same&&old.worlds&&!detected.length),
    cancelled:/不含|排除/.test(text)?false:/含.*(?:废止|停办)|21\s*项|include cancelled/i.test(text)||!!(same&&old.cancelled),
    ...(peers?{peerMetric,peerRank:peer.rank,sharedCount:peer.shared}:{}),
    streak:peers?peerMetric==='streak':/连续|streak/i.test(text)||!!(same&&old.streak&&!detected.length)};
  if(keys.includes('sum')&&state.events.length&&(events.length||!detected.length)){
    state.keys=[...new Set(keys.map(k=>k==='sum'?'subset':k))];
  }
  if(state.keys.includes('subset')&&!state.events.length){
    if(/全部项目|所有项目|all events/i.test(text))state.keys=state.keys.map(k=>k==='subset'?'sum':k);
    else return {scope:state,result:{answer:t('要合计哪些项目的名次？','Which events should I add?'),sources:[],
      clarificationOptions:[{label:t('输入项目','Enter events'),reply:wcaId+' '+t('自选项目排名 ','subset ranks '),compose:true}]}};
  }
  if(keys.includes('history')&&state.events.length!==1)
    return {scope:state,result:{answer:t('要查看哪个项目的排名变化？','Which event should the history show?'),sources:[],
      clarificationOptions:['333','222','444'].map(id=>({label:(lang==='zh'?EVENT_DISPLAY_ZH:EVENT_DISPLAY_EN)[id],reply:t('只看','Only ')+id+'?'}))}};
  const queries=state.keys.flatMap(key=>key==='subset'&&!state.metric
    ? (['single','average'] as const).map(metric=>({key,scope:{...state,metric}})) : [{key,scope:state}]);
  let conclusion:string|undefined;
  let official:string|undefined;
  const output=await Promise.allSettled(queries.map(async ({key,scope})=>{
    if(key==='peers'&&state.peerMetric==='regions'){
      const bundle=await read('https://api.cuberoot.me/v1/wca/person-page?wcaId='+wcaId+'&v=2');
      const {comps}=z.object({wcaId:z.literal(wcaId),comps:z.array(z.object({id:comp,city:z.string(),country_iso2:z.string(),start_date:z.string()})).min(1)}).parse(bundle);
      if(new Set(comps.map(c=>c.id)).size!==comps.length)throw Error('Duplicate competition');
      const regions=groupVisitedRegions(comps.filter(c=>!state.year||c.start_date.startsWith(state.year+'-')),lang==='zh',resolveCnProvince,countryName);
      const title=miscSections.regions[lang];
      conclusion=t('按主页统计，共到过 '+regions.length+' 个省份或国家和地区。','Visited '+regions.length+' regions using the profile grouping.');
      return [{kind:'table' as const,title,titleHref:miscHref(wcaId),columns:[t('省份或国家和地区','Region'),t('参赛场数','Competitions')],rows:regions.map(r=>[r.label,String(r.count)])}];
    }
    const path=personDataPath(key,wcaId,{year:scope.year,rank:scope.peerRank,events:scope.events,average:scope.metric==='average',event:state.events[0],cancelled:state.cancelled,granularity:state.interval});
    let data:unknown;
    try{
      data=await read('https://api.cuberoot.me'+path);
    }catch(error){
      signal.throwIfAborted();
      if(key!=='peers')throw error;
      const local=process.env.NODE_ENV!=='production'&&process.env.CUBEROOT_LOCAL_DB==='1'&&process.env.NODE_ENV!=='test';
      const cached=local?await import('./person_misc_snapshot.js').then(m=>m.readMiscSnapshot(m.miscSnapshotDir(),wcaId,scope.year,(scope.peerRank??1)>20?scope.peerRank:undefined)):undefined;
      if(cached){
        data=cached.data;
        official=t('WCA 公开成绩快照','WCA results snapshot')+' '+new Date(cached.observedAt).toISOString().slice(0,10);
      }else{
        data=await officialPersonMisc(wcaId,(url,deadline)=>assistantDeadline(()=>read(url),deadline),signal,scope.year,scope.peerRank);
        official=t('WCA 公开成绩','WCA results');
      }
    }
    // The distribution covers all competitors, the default list only the first
    // twenty. Fetch the exact tied group when the question asks for identities.
    if(key==='peers' && scope.sharedCount!==undefined && /谁|哪些|名字|名单/.test(text)){
      const first=data as PersonMisc;
      if(!validPersonMisc(first,wcaId,scope.year,scope.peerRank))throw Error('Invalid person statistics');
      const shared=scope.sharedCount;
      const count=first.distribution.find(d=>d.shared===shared)?.cubers??0;
      const rank=1+first.distribution.reduce((n,d)=>n+(d.shared>shared?d.cubers:0),0);
      if(count && rank>1 && first.closest.filter(p=>p.shared===shared).length<Math.min(count,20)){
        try {
          const next=await read('https://api.cuberoot.me'+personDataPath('peers',wcaId,{year:scope.year,rank})) as PersonMisc;
          if(validPersonMisc(next,wcaId,scope.year,rank) && next.closest[0]?.shared===shared &&
            next.closest[0]?.place===rank && next.distribution.find(d=>d.shared===shared)?.cubers===count){
            const windowScope={...scope,peerRank:rank};
            const tables=presentPersonSection(key,next,windowScope,lang);
            conclusion=peerAnswer(next,selectionFor(windowScope),lang).answer;
            return tables;
          }
        }catch{signal.throwIfAborted();} // Keep the verified total and disclose partial names.
      }
    }
    const tables=presentPersonSection(key,data,scope,lang);
    if(key==='peers')conclusion=peerAnswer(data as PersonMisc,selectionFor(scope),lang).answer;
    return tables;
  }));
  signal.throwIfAborted();
  const sources:AssistantAnswer['sources']=[];
  const artifacts:AssistantTable[]=[];
  const notices:string[]=[];
  output.forEach((value,index)=>{
    const {key:k,scope}=queries[index];
    const title=t(resources[k][1],resources[k][2])+(k==='subset'?(scope.metric==='single'?t('单次',' single'):t('平均',' average')):'');
    const display=k==='peers'?miscSections[state.peerMetric??'closest'][lang]:title;
    const heading=name?name+' '+display:display;
    sources.push({id:'person-data:'+k+':'+wcaId+(k==='subset'?':'+scope.metric:''),title:heading,href:k==='peers'?miscHref(wcaId):'/wca/persons/'+wcaId+(k==='categories'?'?tab=group-awards':''),read:value.status==='fulfilled'});
    if(k==='peers'&&official&&value.status==='fulfilled'){
      sources[sources.length-1].read=false;
      sources.push({id:'wca:shared:'+wcaId,title:official,href:'https://www.worldcubeassociation.org/persons/'+wcaId,read:true});
    }
    if(value.status==='rejected'){notices.push(heading+t('暂时无法读取，请稍后重试。',' could not be loaded. Please retry.'));return;}
    if(k!=='peers'&&!value.value.some(table=>table.rows.length))notices.push(heading+t('没有匹配的已收录记录。',' has no matching published records.'));
    for(const table of value.value)if(table.rows.length){
      artifacts.push({...table,title:(name?name+' ':'')+table.title});
    }
  });
  if(peers&&!conclusion&&keys.length===1&&state.peerMetric!=='regions'&&!state.year&&!state.peerRank){
    return {scope:state,result:{answer:t('暂时无法核实同场统计，请查看选手主页的杂项。','Could not verify these statistics. Check the Misc tab on the profile.'),sources,
      miscSnapshot:{wcaId,selection:selectionFor(state)}}};
  }
  if(conclusion)notices.unshift(conclusion);
  return {scope:state,result:{answer:notices.join('\n')||t('查询结果见下表。','See the results below.'),sources,artifacts}};
}
