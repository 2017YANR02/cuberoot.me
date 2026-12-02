import { displayCuberName } from '@cuberoot/shared/cuber-name-display';
import type { AssistantAnswer } from '@cuberoot/shared/site-assistant';
import type { AssistantToolCall, ToolResult } from './site_assistant_tools.js';

type ReconFacet = 'full' | 'steps' | 'scramble' | 'stats';
type Turn = {role:string;content:string};

function reconRequest(question:string, previousRecord:boolean): ReconFacet | undefined {
  const text = question.normalize('NFKC').trim();
  const subject = /(?:三阶|3[x×]3)(?:魔方|速拧)?单次(?:世界[纪记]录|WR)|3[x×]3 single world record/i;
  const hasSubject = subject.test(text.replace(/\s+/g,'')) || subject.test(text);
  if (!hasSubject && !previousRecord) return;
  if (/^(?:reconstruct|break down|show me the reconstruction of) the (?:current )?3[x×]3 single world record[?.!]?$/i.test(text)) return 'full';
  if (previousRecord && /^(?:was (?:that|this) the original scramble|what was the scramble)[?.!]?$/i.test(text)) return 'scramble';
  const rest=text.replace(/\s+/g,'').replace(subject,'');
  // Consume the entire request so that another record, a past date, a
  // comparison or a separately requested calculation still reaches planning.
  const terms=/世界纪录|复盘|分析|拆解|拆给我看|怎么拧(?:出来)?的|完整|解法|还原步骤|步骤|按阶段|转法|逐步|多少步|步数|TPS|方法|打乱|官方|原始|等效|没有的话|还是|现在|当前|目前|最新|现行|这一把|这把|那把|能不能|能帮我|能把|帮我|我想要|我想|给我|给|和|看一下|看|具体|列出来|列出|是|什么|多少|用|请|把|能|有|一下|出来|再|也|的|吗|呢|[,.?!。、]/gi;
  if (rest.replace(terms,'')) return;
  if (/复盘|分析|拆解|拆给我看|怎么拧/.test(rest)) return 'full';
  const facets = [/(?:解法|步骤|转法)/.test(rest) && 'steps', /打乱/.test(rest) && 'scramble', /多少步|步数|TPS|方法/i.test(rest) && 'stats'].filter(Boolean) as ReconFacet[];
  return facets.length>1 ? 'full' : facets[0];
}

export function worldRecordReconRequest(question:string, history:readonly Turn[] = []) {
  let previousRecord=false;
  for (const turn of history) if (turn.role==='user') previousRecord=!!reconRequest(turn.content,previousRecord);
  return reconRequest(question,previousRecord);
}

export const asksForWorldRecordRecon = (question:string) => !!worldRecordReconRequest(question);

type ReconCall = Extract<AssistantToolCall, {tool:'records'|'recons'|'recon'}>;
type Run = (call: ReconCall) => Promise<ToolResult>;

export async function worldRecordRecon(lang:'zh'|'en', run:Run, signal:AbortSignal, facet:ReconFacet = 'full'): Promise<AssistantAnswer> {
  const t = (zh:string,en:string) => lang === 'zh' ? zh : en;
  const records = await run({tool:'records',event:'333',metric:'single',region:'world'});
  const holders = records.recordHolders ?? [];
  if (holders.length !== 1) {
    return {answer:holders.length ? t('有并列纪录，请选一位选手查看这把复盘。','The record is tied. Choose a holder to see their reconstruction.')
      : t('暂未读到可定位的三阶单次世界纪录。','The current 3×3 single could not be identified.'),sources:records.sources,artifacts:records.artifacts};
  }
  const [holder] = holders;
  const time = holder.v / 100;
  const name = displayCuberName(holder.pn,lang==='zh');
  const summary = t(`${name} · 三阶单次 ${time.toFixed(2)} 秒`,`${name} · 3×3 single ${time.toFixed(2)} s`) + ' [['+records.sources[0].id+']]';
  const partial = (reason:string) => ({answer:summary+'\n'+reason,sources:records.sources});
  try {
    const list = await run({tool:'recons',wcaId:holder.p,compId:holder.c,event:'333',value:time,limit:20});
    const matches = (list.evidence as {id:number;official:string;recordType?:string;regionalSingleRecord?:string}[]).filter(row=>row.official==='wca' && (!row.recordType || row.recordType==='reconstruction'));
    const marked = matches.filter(row=>row.regionalSingleRecord === 'WR');
    const candidates = marked.length ? marked : matches;
    if (candidates.length !== 1) return partial(candidates.length
      ? t('同场有多条同成绩复盘，暂不能唯一确定是哪一把。','Several reconstructions match this result at the same competition. The attempt is ambiguous.')
      : t('公开复盘库暂未找到与该选手、比赛和成绩相符的记录。','No public reconstruction matched this competitor, competition and result.'));
    const detail = await run({tool:'recon',id:candidates[0].id});
    const row = detail.evidence as {id:number;personId:string;compWcaId:string;official:string;event:string;value:string;solution?:string;method?:string;stm?:number;tps?:number;wcaScramble?:string;scramble?:string;optimalScramble?:string};
    if (row.id !== candidates[0].id || row.personId !== holder.p || row.compWcaId !== holder.c || row.official !== 'wca' || !['333','3x3'].includes(row.event) || Number(row.value) !== time)
      return partial(t('复盘详情与纪录身份不一致，无法确认这把解法。','The reconstruction details do not match the record attempt.'));
    const facts = [row.method, row.stm && row.stm+' STM', row.tps && row.tps+' TPS'].filter(Boolean).join(' · ');
    const scramble = row.wcaScramble ? t('官方打乱','Official scramble')+(lang==='zh'?'：':': ')+row.wcaScramble
      : row.scramble ? t('收录打乱','Recorded scramble')+(lang==='zh'?'：':': ')+row.scramble
      : row.optimalScramble ? t('等效打乱（原始打乱未收录）','Equivalent scramble (original not available)')+(lang==='zh'?'：':': ')+row.optimalScramble : '';
    const showSteps = facet === 'full' || facet === 'steps';
    const steps = !showSteps || row.solution?.trim() ? '' : t('条目未收录逐步解法。','The entry has no move-by-move solution.');
    return {answer:[summary,(facet==='full' || facet==='stats') && facts,(facet==='full' || facet==='scramble') && (scramble || t('条目未收录打乱。','No scramble is available.')),steps].filter(Boolean).join('\n')+' [['+detail.sources[0].id+']]',sources:[...records.sources,...detail.sources],artifacts:showSteps ? detail.artifacts : []};
  } catch {
    signal.throwIfAborted();
    return partial(t('公开复盘详情暂时读取失败，请稍后重试。','The public reconstruction could not be read. Please retry.'));
  }
}
