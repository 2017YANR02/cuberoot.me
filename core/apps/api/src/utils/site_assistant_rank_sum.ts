import type { AssistantAnswer, AssistantMessage } from '@cuberoot/shared/site-assistant';
import { displayCuberName } from '@cuberoot/shared/cuber-name-display';
import { withTransaction } from '../db/connection.js';
import { assistantDeadline } from './site_assistant_diagnostics.js';
import { publicReadCache } from './site_assistant_public_queries.js';

type Missing = 'skip' | 'complete' | 'penalty';
type RankSum = { sum?: boolean; metric?: 'single'|'average'; missing?: Missing | 'clarify' };
type Request = RankSum | 'missing-ranking-context';
type Leader = { wca_id:string; name:string; total:number; events_done:number; tied:number };
const normalize = (text:string) => text.normalize('NFKC').toLowerCase().replace(/[\s，,。.!！?？、：“”"]/g,'');
const allEvents = /(?:所有|全部|各个|现役|全|各)(?:wca)?项目|all(?:wca)?events/;
const winner = /第一|榜首|谁最|top1|first|leader/;

function root(text:string): RankSum | undefined {
  if (!allEvents.test(text) || !winner.test(text)) return;
  // Only a worldwide, current leader. Leave geographic and other filters to the planner.
  if (text.replace(/所有|全部|各个|现役|全|各|项目|wca|综合|世界|全球|排名|名次|之和|相加|总和|第一名?|榜首|的|是谁|哪位|选手|请问|当前|现在|按|单次|平均|成绩|who|is|the|first|leader|overall|world|for|all|events|sumofranks|single|average/g,'')) return;
  if (/单次.*平均|平均.*单次|single.*average|average.*single/.test(text)) return;
  return {sum:/相加|之和|总和|sumofranks/.test(text) || undefined,
    metric:/平均|average/.test(text)?'average':/单次|single/.test(text)?'single':undefined};
}

function follow(request:RankSum, text:string, previous:string): RankSum | undefined {
  if (/^(?:就|按|用|把|将)*(?:各项目)?(?:世界)?(?:排名|名次)(?:之和|相加|加起来|总和)$|^sumofranks$/.test(text)) return {...request,sum:true};
  if (/^(?:那|用|看|按|就|只|选|改用|换成)*(?:平均|单次)(?:成绩|排名|名次)?$|^(?:single|average)$/.test(text)) {
    return {...request,metric:/平均|average/.test(text)?'average':'single'};
  }
  if (!request.sum || !request.metric) return;
  let missing: Missing;
  if (/^(?:(?:把|将)?缺项的选手(?:整个人)?排除|只(?:算|看|排|保留)(?:全部项目|全项)(?:都)?有(?:效)?成绩的(?:选手|人)|(?:剔除|排除)缺项(?:的)?选手|(?:缺项|缺成绩|无成绩)的选手不(?:计入|参与|参加)排名(?:内)?|completecompetitorsonly)$/.test(text)) missing='complete';
  else if (/^(?:(?:没有|无|缺少)成绩的项目|缺项|没参加的项目)(?:跳过|不(?:计入|算入|参与)(?:排名|总和|总分)?(?:内)?)$|^(?:跳过|忽略)(?:缺项|缺成绩的项目|没有成绩的项目)(?:保留选手)?$|^skipmissingevents$/.test(text)) missing='skip';
  else if (/^(?:(?:缺项按|按缺项|缺项|按))?(?:罚分|参赛人数(?:加|\+)一|参赛人数(?:加|\+)1)(?:计入|计算)?$|^penalty$/.test(text)) missing='penalty';
  else if (/^(?:就|那就)?(?:不计入|不算入|不纳入|不算)(?:排名|名次|总和|总分)?(?:内|里|中)?$/.test(text)) {
    const prompt=previous.split('Referenced destinations:')[0];
    const people=/(?:缺项|缺少成绩|没有成绩|没有.{0,5}成绩|未完成全部项目)的?(?:选手|人)|排除.{0,6}选手/.test(prompt);
    const events=/(?:缺项|(?:缺少|没有|无).{0,8}成绩的项目|未参加的项目|缺失.{0,3}项目|跳过.{0,4}项目|项目.{0,6}(?:没有|缺少|无).{0,5}(?:平均|单次|成绩))/.test(prompt.replace(/缺项的?选手/g,''));
    if (events===people) return {...request,missing:'clarify'};
    missing=people?'complete':'skip';
  } else return;
  return {...request,missing};
}

/** Replay only adjacent choices following a supported root question. A topic change ends the exchange. */
export function rankSumRequest(question:string,history:AssistantMessage[]):Request|undefined {
  if (!history.length && /^(?:不计入|不算入|不纳入)(?:排名|名次)(?:内|里|中)?$/.test(normalize(question))) return 'missing-ranking-context';
  let state:RankSum|undefined, previous='';
  for (const message of [...history,{role:'user' as const,content:question}]) {
    if (message.role==='assistant') { previous=message.content; continue; }
    const text=normalize(message.content);
    state=root(text) ?? (state && follow(state,text,previous));
    previous='';
  }
  return state;
}

const cache = new Map<string,ReturnType<typeof publicReadCache<Leader[]>>>();
async function leaders(metric:'single'|'average',missing:Missing) {
  // wca_person_ranks orders the 17 active events first. Multi-blind (slot 17)
  // has no average. Retired events follow these slots and must stay out of the sum.
  const count=metric==='average'?16:17;
  const total=missing==='skip' ? Array.from({length:count},(_,i)=>`ranks_world[${i+1}]`).join('+') : 'total_world_rank';
  const key=metric+':'+missing;
  let cached=cache.get(key);
  if (!cached) { cached=publicReadCache<Leader[]>(60_000);cache.set(key,cached); }
  return cached(()=>withTransaction(async run=>{
    await run('SET TRANSACTION READ ONLY');
    await run("SET LOCAL statement_timeout='4s'");
    return run<Leader>(`WITH winners AS (
      SELECT wca_id,events_done,(${total}) AS total FROM wca_person_ranks
      WHERE is_avg=? AND events_done ${missing==='complete'?'= '+count:'> 0'}
      ORDER BY total FETCH FIRST 1 ROW WITH TIES
    )
    SELECT w.wca_id,coalesce(p.name,w.wca_id) AS name,w.total,w.events_done,count(*) OVER()::int AS tied
    FROM winners w LEFT JOIN wca_persons p ON p.wca_id=w.wca_id
    ORDER BY w.wca_id LIMIT 20`,[metric==='average']);
  }));
}

export async function rankSumAnswer(request:Request,lang:'zh'|'en',signal:AbortSignal):Promise<AssistantAnswer> {
  const reply=(zh:string,en:string)=>({answer:{zh,en}[lang],sources:[]});
  const ask=(zh:string,en:string,choices: [string,string,string?][]):AssistantAnswer=>({
    ...reply(zh,en),clarificationOptions:choices.map(([cn,english,value])=>({
      label:lang==='zh'?cn:english,reply:lang==='zh'?cn:value ?? english,
    })),
  });
  if (request==='missing-ranking-context') return ask('你在看哪张排名？想排除的是缺成绩的项目，还是某位选手？','Which ranking are you looking at, and do you want to exclude missing events or a competitor?',[['缺成绩的项目','Missing events'],['某位选手','A competitor']]);
  if (!request.sum) return ask('你想按各项目的世界名次相加来排第一，还是按成绩积分来排？','Should I add world ranks across events, or rank by performance points?',[['按名次相加','Sum of ranks'],['按成绩积分','Performance points']]);
  if (!request.metric) return ask('按各项目世界名次相加。用单次排名，还是平均排名？','I’ll add the world ranks. Should I use singles or averages?',[['单次','Singles','single'],['平均','Averages','average']]);
  if (request.missing==='clarify') return ask('你说的不计入，是跳过这名选手缺成绩的项目、保留选手，还是把缺项的选手整个人排除？','Should I skip missing events and keep the competitor, or exclude the competitor entirely?',[['跳过缺项','Skip missing events'],['排除缺项选手','Exclude competitors with missing events','Complete competitors only']]);
  if (!request.missing) return ask('没有成绩的项目要跳过，还是按该项目参赛人数加一补分？如果只看全项都有成绩的选手，也可以直接说明。','Should missing events be skipped or scored as the number of ranked competitors plus one? You can also request only competitors ranked in every event.',[['跳过缺项','Skip missing events'],['缺项按参赛人数加一','Field size plus one','Penalty'],['排除缺项选手','Exclude competitors with missing events','Complete competitors only']]);
  const {metric,missing}=request;
  let rows:Leader[];
  try { rows=await assistantDeadline(()=>leaders(metric,missing),AbortSignal.any([signal,AbortSignal.timeout(5000)])); }
  catch { signal.throwIfAborted();return reply('暂时读不到各项目的世界排名，无法核实第一名。请稍后按相同条件重查。','The world rankings could not be read. Please retry with the same criteria.'); }
  if (!rows.length) return reply('当前排名数据中没有可核实的符合条件选手。','The current ranking data contains no verified competitor meeting these conditions.');
  const first=rows[0];
  const names=rows.map(r=>displayCuberName(r.name,lang==='zh')).join(lang==='zh'?'、':', ');
  const metricName=metric==='average'?{zh:'平均',en:'average'}:{zh:'单次',en:'single'};
  const rule={skip:{zh:'只加有成绩的项目，缺项跳过；参赛项目少也可能排在前面。',en:'Only ranked events count, so competing in fewer events can help.'},
    complete:{zh:'只比较每个适用项目都有成绩的选手。',en:'Only competitors ranked in every applicable event qualify.'},
    penalty:{zh:'缺项按该项目有排名的人数加一计分。',en:'Each missing event counts as the number ranked in that event plus one.'}}[missing][lang];
  const scope=metric==='average'?{zh:'16 个有平均排名的现役项目',en:'the 16 active events with average ranks'}:{zh:'17 个现役项目',en:'the 17 active events'};
  const result=first.tied===1
    ? {zh:`第一名是 ${names}，世界${metricName.zh}名次之和为 ${first.total}，有成绩的项目共 ${first.events_done} 项。`,en:`${names} ranks first with a world ${metricName.en} rank sum of ${first.total} and ${first.events_done} ranked events.`}
    : {zh:`${first.tied} 人并列第一，名次之和均为 ${first.total}。${first.tied>rows.length?'前 '+rows.length+' 人':'选手'}为 ${names}。`,en:`${first.tied} competitors tie for first at ${first.total}. ${first.tied>rows.length?'First '+rows.length:'Competitors'}: ${names}.`};
  const source={id:'wca:rank-sum-data',title:{zh:'WCA 官方成绩导出',en:'WCA results export'}[lang],href:'https://www.worldcubeassociation.org/export/results',read:true};
  return {answer:result[lang]+' '+{zh:'统计范围为 '+scope.zh+'。',en:'Scope: '+scope.en+'. '}[lang]+rule+' [[wca:rank-sum-data]]',sources:[source]};
}
