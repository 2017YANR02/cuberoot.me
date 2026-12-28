import { BEST_TYPE_EVENTS, FUN_EVENTS, FUN_STATS, type AssistantAnswer, type FunBoard } from '@cuberoot/shared/site-assistant';
import { EVENT_DISPLAY_EN, EVENT_DISPLAY_ZH } from '@cuberoot/shared/wca-events';
import type { QueryScope } from './site_assistant_context.js';
import { roundEventMentions } from './site_assistant_event_scope.js';

const regions = [
  ['world',/全球|世界|world(?:wide)?/i,'世界','World'],
  ['CN',/中国(?:大陆)?|\bchina\b/i,'中国','China'],
  ['US',/美国|\busa?\b/i,'美国','USA'],
  ['JP',/日本|\bjapan\b/i,'日本','Japan'],
  ['asia',/亚洲|\basia\b/i,'亚洲','Asia'],
  ['europe',/欧洲|\beurope\b/i,'欧洲','Europe'],
] as const;

// Match a published board and consume *all* modifiers. Unknown qualifiers must
// not silently turn an athlete, country or period question into a global list.
export function funBoardRequest(question:string,prior?:QueryScope,now=new Date().getFullYear()):FunBoard|undefined{
  let s=question.normalize('NFKC').toLowerCase().trim();
  const previous=prior?.kind==='fun-board'?prior.board:undefined;
  const named=FUN_STATS.find(b=>[b.zh,b.en.toLowerCase()].some(title=>s.includes(title)));
  if(named)s=s.replace(named.zh,'').replace(named.en.toLowerCase(),'');
  const medals=!named&&/(?:累计)?奖牌榜|medal (?:table|standings)/.test(s);
  if(medals)s=s.replace(/(?:累计)?奖牌榜|medal (?:table|standings)/,'');
  const mentions=roundEventMentions(s);
  if(mentions.length>1||mentions.some(m=>!m.event||!FUN_EVENTS.includes(m.event)))return;
  const event=mentions[0]?.event;
  if(mentions.length)s=s.replace(mentions[0].label,'');
  const prev=named||medals?undefined:previous;
  const id=named?.id??(medals?(event?'medals-event':'medals-all'):prev?.id);
  if(!id)return;
  const stat=FUN_STATS.find(b=>b.id===id);
  if(!stat||event&&stat.eventMode!=='select')return;
  const region=regions.find(([,re])=>re.test(s));
  if(region)s=s.replace(region[1],'');
  const top=s.match(/(?:前|top)\s*(\d{1,3})\s*(?:名|位|条)?/);
  if(top)s=s.replace(top[0],'');
  const limit=top?Number(top[1]):prev?.limit;
  if(limit!==undefined&&(limit<1||limit>100))return;
  const period=stat.needsYear?s.match(/(?:19|20)\d{2}年?|今年|去年/):null;
  const sort=stat.needsYear?s.match(/尝试次数|参赛轮次|成功复原|attempts|rounds|solves/):null;
  const metric=stat.typeToggle?s.match(/单次|平均|single|average/):null;
  if(period)s=s.replace(period[0],'');
  if(sort)s=s.replace(sort[0],'');
  if(metric)s=s.replace(metric[0],'');
  if(prev&&!metric&&!sort&&!period&&!event&&!region&&!top)return;
  if(s.replace(/(?:趣味统计|wca|请|帮我|查一下|看看|查看|查询|给我|列出|显示|改为|换成|改成|只看|的|那|呢|按|排序|\b(?:show|the|me|for|in|please|by)\b|[ ,?!.。])/gi,''))return;
  const selected=event??prev?.event??(stat.eventMode==='select'&&!stat.needsYear?'333':'');
  return {id,region:region?.[0]??prev?.region??'world',event:selected,page:1,limit,
    typeAvg:stat.typeToggle?(metric?/平均|average/.test(metric[0]):prev?.typeAvg??!BEST_TYPE_EVENTS.has(selected)):false,
    sort:sort?/轮次|rounds/.test(sort[0])?'rounds':/尝试|attempt/.test(sort[0])?'attempt':'solve':prev?.sort??'solve',
    year:period?period[0]==='今年'?now:period[0]==='去年'?now-1:parseInt(period[0]):prev?.year??0};
}

export function funBoardAnswer(board:FunBoard,lang:'zh'|'en'):{
  result:AssistantAnswer;scope:QueryScope;
}{
  const stat=FUN_STATS.find(b=>b.id===board.id)!;
  const zh=lang==='zh';
  const region=regions.find(r=>r[0]===board.region)!;
  const qs=new URLSearchParams({stat:board.id,region:board.region});
  if(board.event)qs.set('event',board.event);
  if(stat.needsYear){qs.set('sort',board.sort);if(board.year)qs.set('year',String(board.year));}
  if(stat.typeToggle)qs.set('metric',board.typeAvg?'average':'single');
  const title=[region[zh?2:3],board.year||'',(zh?EVENT_DISPLAY_ZH:EVENT_DISPLAY_EN)[board.event],
    stat.typeToggle?(board.typeAvg?(zh?'平均':'Average'):(zh?'单次':'Single')):'',zh?stat.zh:stat.en,
    board.limit?(zh?'前'+board.limit+'名':'Top '+board.limit):''].filter(Boolean).join(' ');
  return {scope:{kind:'fun-board',board},result:{answer:title,funBoard:board,
    sources:[{id:'fun:'+stat.id,title:zh?'原榜单':'Source board',href:'/wca/fun-stats?'+qs,read:false}]}};
}
