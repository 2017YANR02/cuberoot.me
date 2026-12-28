import {recentMeets} from './site_assistant_public_results.js';
import {verifiedCalendarRows} from './site_assistant_calendar.js';
import { isCancelledComp, mergeCompetitionIndexes } from '@cuberoot/shared/competition-index';
import { localizeCompName, stripCompYear, stripWcaPrefix } from '@cuberoot/shared/comp-localize';
import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import { EVENT_DISPLAY_EN, EVENT_DISPLAY_ZH, WCA_EVENT_ORDER, toWcaEventId } from '@cuberoot/shared/wca-events';
import { parseReadIntent, type AssistantAnswer } from '@cuberoot/shared/site-assistant';
import type { QueryScope } from './site_assistant_context.js';
import type { JsonReader } from './site_assistant_tools.js';
import { roundEventMentions } from './site_assistant_event_scope.js';
import { competitionHostRegion } from './site_assistant_competition_scope.js';

type Selection=Extract<QueryScope,{kind:'podium'}>;
type Meet={id:string;name:string;country:string;start_date:string;end_date:string;events?:string[];cancelled?:boolean;cancelled_at?:string};
const root='https://static.cuberoot.me/stats/';
const competitionId=/\b[A-Za-z][A-Za-z0-9]{1,91}(?:19|20)\d{2}\b/;
const winner=/冠军|夺冠|金牌|第一(?:名|(?=在|是谁))|获胜者|谁赢|领奖台|三甲|冠亚季军|前(?:三|3)(?![0-9十百千万])(?:名|位)?|\b(?:champions?|winners?|won|podium|top three)\b/i;
const latest=/上(?:一)?场|最近(?:结束|完赛|举办)?的?(?:一)?场|最新(?:一场)?|上一次|最近一次|\b(?:latest|last|most recent)\b/i;
const events=/各(?:个)?项目|全部项目|全项目|所有项目|每个项目|all events/i;
const medalists=/领奖台|前(?:三|3)(?![0-9十百千万])|三甲|冠亚季军|podium|top three/i;
const outside=/初赛|半决赛|预赛|女子|男子|新[人手]|年龄|组别|单次冠军|平均冠军|世界纪录|团体|逐把|复盘|历届|多少次|世锦赛|世界锦标赛|world championship|\bworlds\b|\bWC\d{4}\b/i;

function host(q:string){
  const terms=q.match(/[\u3400-\u9fff]+|[A-Za-z]+(?: [A-Za-z]+){0,3}/g)??[];
  const countries=new Set<string>();
  for(const word of terms){
    for(let i=0;i<word.length;i++){
      if(i&&/[a-z]/i.test(word[i-1]))continue;
      for(let j=Math.min(word.length,i+32);j>i+1;j--){
        if(/[a-z]/i.test(word[j]??''))continue;
        const place=competitionHostRegion(word.slice(i,j));
        if(place?.kind==='country'){countries.add(place.id);i=j-1;break;}
      }
    }
  }
  return countries.size===1?[...countries][0]:undefined;
}

// Compare complete names, not a city substring. A yearless reference can
// match several editions, in which case the viewer selects the edition.
const key=(s:string)=>stripWcaPrefix(s.normalize('NFKC')).replace(/[\s「」“”《》"'?？!！。，,]+/g,'').toLowerCase();
function namedMeet(q:string,labels:string[]){
  // Writing and hypothetical claims can contain a plausible meet title
  // and a placement, but neither identifies an actual results lookup.
  if(/(?:写|称|说|报道|宣传|声称)(?:作|成|为|是|自己|他|她|我们)|能[写称说]|如果|仅凭|能证明|可推断/.test(q))return;
  if(/比赛结果|正式比赛|次数|生涯|合计|统计|历史|选手|上榜|几次|各场|排名|哪几场/.test(q))return;
  if(!/(?:公开赛|邀请赛|锦标赛|联赛|[\u3400-\u9fff]{3}赛|\b(?:open|championships?|cup)\b)/i.test(q))return;
  const years=q.match(/(?:19|20)\d{2}/g)??[];
  if(years.length>1)return;
  let title=q.replace(/(?:19|20)\d{2}年?/g,'');
  for(const label of labels)title=title.replace(label,'');
  title=title.replace(/^(?:请问|查一下|帮我查|请查|谁是|谁赢了|看看|who won\s*(?:at|in)?\s*(?:the)?\s*)/i,'')
    .replace(/(?:的|决赛|冠军|前三名?|第一名|领奖台|是谁|是哪些人|成绩|是多少|呢|[?？。!！]|\s|\b(?:winner|podium|champion)\b)+$/i,'');
  // A demonstrative has no independent key. Only the bounded edit
  // parser below may bind it, and only to an actual prior selection.
  if(/^(?:(?:同一?|[这该本])场|这次|该)(?:比赛|赛事)$/.test(parseReadIntent(title).body))return;
  if(/^(?:在)?(?:同一?|[这该本])(?:场|届|次)(?:比赛|赛事)/.test(title))return;
  const name=key(title);
  if(name.length<4||name.length>95)return;
  return {name,year:years[0]};
}

type PodiumIntent=Pick<Selection,'event'|'limit'> & (
  | {id:string;country?:never;named?:never}
  | {country:string;id?:never;named?:never}
  | {named:NonNullable<ReturnType<typeof namedMeet>>;id?:never;country?:never}
);

export function podiumIntent(input:string,prior?:QueryScope):PodiumIntent|undefined{
  const q=input.normalize('NFKC').trim();
  if(q.length>180||outside.test(q)||/不要|不用|别查|排除|除了|不看|翻译|假如|假设|不算|不是|除外|\b(?:exclude|except|without|ignore|not)\b/i.test(q))return;
  // A rolling aggregate has no single host or edition, even when the
  // words immediately before the date look like a competition name.
  if(/(?:最近|过去|近|上)\s*(?:[一二两三四五六七八九十百]+|\d+)\s*个?\s*(?:月|年|天|周|星期|季度)|(?:夺冠|冠军|获胜|金牌)(?:数|次数|最多|最少)|\b(?:most wins|most titles|(?:past|last) \d+ (?:months?|years?|days?|weeks?))\b/i.test(q))return;
  // A binding must be unique. Do not silently choose one comparison operand.
  const ids=q.match(new RegExp(competitionId,'gi'))??[];
  if(new Set(ids).size>1)return;
  const id=ids[0];
  const previous=prior?.kind==='podium'?prior:undefined;
  if(!previous&&!winner.test(q))return;
  const mentions=roundEventMentions(q);
  if(mentions.some(m=>!m.event))return;
  const eventIds=mentions.flatMap(m=>m.event?[m.event]:[]);
  const selection=events.test(q)?'all' as const:eventIds[0];
  if(eventIds.length>1||/训练|公式|推荐|报名|参赛|地点|路线|我的|我想去|练习|选手资料|明年|下场|下一场/.test(q))return;
  const top=medalists.test(q)?3: winner.test(q)?1:undefined;
  if(top && id && !/\b(?:sub|ao|mo|fmc)\d+\b/i.test(id))return {id,event:selection,limit:top} as const;
  if(top && latest.test(q)&&/比赛|赛事|competition|\bmeet\b/i.test(q)){
    const country=/全球|worldwide/i.test(q)?'*':host(q);
    if(!country||/今年|去年|\d+年|\d+月|\d+日|[省市区]|选手|国家队/.test(q))return;
    return {country,event:selection,limit:top} as const;
  }
  const named=top&&!id&&!latest.test(q)?namedMeet(q,mentions.map(m=>m.label)):undefined;
  // A loosely matched title is only a fallback. A round name can
  // contain the same suffix as a competition name. Prefer an edit that
  // consumes every token, but never drop an unmatched explicit title.
  const target=top && named ? {named,event:selection,limit:top} as const : undefined;
  if(!previous||q.length>45||latest.test(q))return target;
  if(!id){
    // A valid edit must consume the entire clause as a typed event,
    // requested placement and read modifiers, in either word order.
    // Never remove an unrecognized owner, venue, condition or event.
    let body=q.normalize('NFKC').trim().replace(/^(?:我)?(?:说|指)的是/,'');
    for(const {label} of mentions)body=body.replace(label,' ');
    if(selection==='all')body=body.replace(events,' ');
    if(top)body=body.replace(winner,' ').replace(/谁是(?=\s|$)/,' ');
    body=body.replace(/\b(?:what about|show|and|the|results?)\b/gi,' ').trim();
    // A projection and a meet reference can precede or follow each
    // other. Bind only closed read clauses, never consume a new name.
    const anchor=/^(?:在)?(?:(?:同一?|[这该本那]一?)(?:场|次|届|站)|同个(?=比赛|赛事))(?:比赛|赛事)?(?:中|里)?|^(?:在)?(?:该|本|同一|这)(?:赛事|比赛)(?:中|里)?|^保留(?:场次|赛事|比赛)/;
    const projection=/^(?:姓名|人名|名字|问|各自|成绩单|成绩|选手|三个人|一个人|[和及]|分别|都?有哪些人?|是哪几(?:位|人|个)|都有谁|是谁|谁|多少|如何|单[看查]|接下来|只|报|给|[列查报看](?:一下|出来?|下)?)/;
    const edit=/^(?:同样|(?:说|指)的是|要是(?=看|查)|这里|该比赛|这次比赛|这次|项目|留|回到|接着|决赛|还是|带上|发来|(?:切换?|换|改|转|扩)(?:回|到|成|为|看|查)?|[也再还]|[请把的]|[想要]|给我|单独|排|来|[列报]出|[看查]下|归谁(?:了)?|谁(?:拿了|获得|夺得)|都有谁|有哪些人|是谁|成绩|上|[呀吧呢吗]|[,。?!\s])/;
    while(body){
      // A projection can also start with an edit verb or a read action.
      // Take the longest complete role; never discard an unmatched suffix.
      const read=anchor.test(body)?body:parseReadIntent(body).body;
      const next=[read,...[anchor,projection,edit].map(role=>body.replace(role,'').trim())]
        .reduce((a,b)=>a.length<=b.length?a:b);
      if(next===body)return target;
      body=next;
    }
  }
  if(!selection&&!id&&!top)return;
  return {id:id??previous.id,event:selection??previous.event,limit:top??previous.limit} as const;
}

export async function podiumAnswer(q:string,prior:QueryScope|undefined,today:string,lang:'zh'|'en',read:JsonReader,signal:AbortSignal):
 Promise<{result:AssistantAnswer;scope?:Selection}|undefined>{
  const intent=podiumIntent(q,prior);
  if(intent)return executePodium(intent,today,lang,read,signal);
}

export async function executePodium(intent:NonNullable<ReturnType<typeof podiumIntent>>,today:string,lang:'zh'|'en',read:JsonReader,signal:AbortSignal,labelFor?:(id:string)=>Promise<{title?:string;events?:string[]}|undefined>):
 Promise<{result:AssistantAnswer;scope?:Selection}|undefined>{
  const t=(zh:string,en:string)=>lang==='zh'?zh:en;
  let id=intent.id;
  let name=id,listed:string[]|undefined;
  const {limit,event}=intent;
  if(intent.country || intent.named){
    try{
      const calendars=Promise.all([read(root+'all_past_comps.json'),read(root+'all_upcoming_comps.json')])
        .catch(async error=>{
          signal.throwIfAborted();
          if(!intent.country)throw error;
          return [await recentMeets(today,intent.country,read),[]] as const;
        });
      const [[past,upcoming],names]=await Promise.all([calendars,
        lang==='zh'||intent.named?read(root+'comp_names_zh.json').catch(()=>({})):undefined]);
      const verified=verifiedCalendarRows(past,upcoming);
      const rows:readonly Meet[]=verified??mergeCompetitionIndexes<Meet>(past,upcoming);
      const matches=rows.filter(m=>(!intent.country || intent.country==='*' || m.country===intent.country)&&!m.cancelled&&!m.cancelled_at&&!isCancelledComp(m)&&
        (verified||isValidIsoDate(m.end_date)&&isValidIsoDate(m.start_date)&&m.start_date<=m.end_date)&&(intent.named?m.start_date<=today:m.end_date<today)&&
        (!intent.named || (!intent.named.year||m.start_date.startsWith(intent.named.year))&&
          [m.name,names?.[m.name]].some(n=>typeof n==='string'&&key(stripCompYear(stripWcaPrefix(n),m.start_date))===intent.named.name))&&
        /^[a-zA-Z][A-Za-z0-9]{1,95}$/.test(m.id)).sort((a,b)=>b.end_date.localeCompare(a.end_date));
      if(!matches.length&&intent.named)return;
      if(!matches.length)return {result:{answer:t('赛程中没有匹配的已结束比赛，请提供赛事名。','No completed competition matched. Please specify the meet.'),sources:[]}};
      const label=(m:Meet,dated=false)=>localizeCompName(m.id,m.name,lang==='zh'&&m.country==='CN',{date:dated?m.start_date:null,resolveNameZh:n=>names?.[n]??n});
      const same=intent.named?matches:matches.filter(m=>m.end_date===matches[0].end_date);
      if(same.length>1)return {result:{answer:intent.named?t('请选择比赛年份。','Which edition?'):t('有多场比赛同日结束，你指哪一场？','Several meets ended on the same day. Which one?'),sources:[],
        clarificationOptions:same.slice(0,5).map(m=>({label:intent.named?m.start_date+' '+label(m,true):label(m),reply:m.id+' '+(event==='all'?t('全部项目','all events'):event?(lang==='zh'?EVENT_DISPLAY_ZH:EVENT_DISPLAY_EN)[event]:'')+' '+(limit===1?t('冠军','winner'):t('领奖台','podium'))}))}};
      id=matches[0].id;
      name=label(matches[0]);
      listed=matches[0].events;
    }catch{
      signal.throwIfAborted();
      return {result:{answer:t('赛程暂时无法核实，请提供比赛编号。','Schedule unavailable. Please provide the competition ID.'),sources:[]}};
    }
  }
  if(!id)return;
  const scope:Selection={kind:'podium',id,limit,event};
  const metadata=name===id?await labelFor?.(id):undefined;
  const title=metadata?.title??name??id;
  const ids=new Set((listed??metadata?.events??[]).map(toWcaEventId));
  const available=WCA_EVENT_ORDER.filter(key=>ids.has(key));
  const choices=available.length?available.slice(0,2):['333','222'];
  const sources=[{id:'competition:'+id,title,href:'/wca/comp/'+id,read:false}];
  if(!event)return {scope,result:{answer:t(title+'，你想看哪个项目？','Which event at '+title+'?'),sources,
    clarificationOptions:[...choices,'all'].map(key=>{
      const label=key==='all'?t('全部项目','All events'):(lang==='zh'?EVENT_DISPLAY_ZH:EVENT_DISPLAY_EN)[key];
      return {label,reply:label};
    })}};
  if(event!=='all'&&!WCA_EVENT_ORDER.includes(event))return;
  return {scope,result:{answer:t('查看'+title+'的决赛成绩。','View final results for '+title+'.'),sources,
    podium:{id,event,limit,title}}};
}
