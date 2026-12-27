'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CONTINENT_CODES, CONTINENT_NAMES } from '@cuberoot/shared/continent';
import { competitionViewQuery } from '@/lib/competition-scope';
import { CompactSelect } from './CompactSelect';
import MoreToggle from './MoreToggle';
import AssistantCompetitionBreakdown from './AssistantCompetitionBreakdown';
import { Check } from '@app-foundation/icons/lucide';
import { averageDetails, type AverageDetails } from '@/lib/assistant-average';
import { isAssistantSourceHref } from '@cuberoot/shared/site-assistant';
import { queryCompetitionCount } from '@/lib/site-assistant-request';
import { tr, useLang } from '@/i18n/tr';
import LiquidGlassChips from './LiquidGlassChips';
import { AssistantDestination } from './AssistantDestinations';
import type { AssistantTurn } from './SiteAssistantDialog';

function complete(turn?: AssistantTurn) {
  return turn && !turn.partial && !turn.replayReport && !turn.result?.clarificationOptions?.length &&
    (!turn.endState || turn.endState==='complete') && !turn.deliveryError && !turn.references?.length
    ? turn.result : undefined;
}

function catalog(turn?: AssistantTurn) {
  const result=complete(turn);
  if (!result || turn?.images?.length || result.sources.length!==1) return;
  const source=result.sources[0];
  const count=source?.statistics?.competitionCount;
  if (!source.read || !isAssistantSourceHref(source.href) || !count || !Number.isSafeInteger(count.total) || count.total<0) return;
  return {...count,href:source.href,date:source.statistics?.dataDate};
}

type Count = NonNullable<ReturnType<typeof catalog>>;

type ChangeCount = (result:NonNullable<AssistantTurn['result']>)=>void;

type CountFilters = {year:number; place:string};

function CountQuery({count,onQuery}:{count:Count;onQuery?:ChangeCount}) {
  const lang=useLang();
  const [pending,setPending]=useState<CountFilters>();
  const [failed,setFailed]=useState<CountFilters>();
  const current=useRef<AbortController|null>(null);
  useEffect(()=>()=>{current.current?.abort();current.current=null;},[]);

  const initial=Number(count.from.slice(0,4));
  if (!competitionViewQuery(count) || count.from!==initial+'-01-01' || count.before!==initial+1+'-01-01') return null;
  const latest=Math.max(initial,new Date().getFullYear()+1);
  const places=[...new Set([count.region,tr({zh:'全球',en:'worldwide'}),...CONTINENT_CODES.map(code=>tr(CONTINENT_NAMES[code]))])];
  const {year,place}=pending ?? {year:initial,place:count.region};

  async function update(next:CountFilters) {
    if(!onQuery || (pending && next.year===pending.year && next.place===pending.place))return;
    current.current?.abort();
    setFailed(undefined);
    // Returning to the displayed result also cancels an in-flight change.
    if(next.year===initial && next.place===count.region){
      current.current=null;
      setPending(undefined);
      return;
    }
    const controller=new AbortController();
    current.current=controller;
    setPending(next);
    try {
      const result=await queryCompetitionCount(next.year,next.place,lang,controller.signal);
      if(!controller.signal.aborted)onQuery(result);
    } catch {
      if(!controller.signal.aborted)setFailed(next);
    } finally {
      if(current.current===controller){
        current.current=null;
        setPending(undefined);
      }
    }
  }

  return <div className="assistant-count-query">
    <CompactSelect<number> disabled={!onQuery} showArrow popupClassName="site-assistant-menu" ariaLabel={tr({zh:'开赛年份',en:'Start year'})}
      label={String(year)} value={year} onChange={year=>void update({year,place})} items={Array.from({length:latest-1980+1},(_,i)=>({value:latest-i,label:String(latest-i)}))}/>
    <CompactSelect<string> disabled={!onQuery} showArrow popupClassName="site-assistant-menu" ariaLabel={tr({zh:'举办地',en:'Host region'})}
      label={place} value={place} onChange={place=>void update({year,place})} items={places.map(value=>({value,label:value}))}/>
    {pending && <small role="status">{tr({zh:'查询中…',en:'Updating…'})}</small>}
    {failed && <>
      <small role="alert">{tr({zh:'查询失败，已保留上次结果。',en:'Update failed. Previous results are still shown.'})}</small>
      <button type="button" className="assistant-query-retry" disabled={!onQuery} onClick={()=>void update(failed)}>
        {tr({zh:`重试 ${failed.year} 年${failed.place}`,en:`Retry ${failed.place} in ${failed.year}`})}
      </button>
    </>}
  </div>;
}

function comparable(now:Count, prior:Count) {
  if (!now.changed || now.href!==prior.href || now.date!==prior.date) return false;
  const sameTime=now.from===prior.from && now.before===prior.before;
  return now.changed==='region' ? sameTime && now.region!==prior.region
    : !sameTime && now.region===prior.region;
}

function compareCounts(turns:AssistantTurn[], index:number) {
  const now=catalog(turns[index]);
  if (!now?.changed) return;
  const field=now.changed;
  const rows=[{label:now[field], total:now.total}];
  // Walk only connected, verified edits. A new full question starts a new
  // comparison even when it uses the same catalog and dates.
  let cursor=now;
  for (let i=index-1; i>=0 && cursor.changed && rows.length<6; i--) {
    const prior=catalog(turns[i]);
    if (!prior || !comparable(cursor,prior)) break;
    if (comparable(now,prior) && !rows.some(row=>row.label===prior[field])) {
      rows.push({label:prior[field],total:prior.total});
    }
    cursor=prior;
  }
  if (rows.length<2) return;
  return {
    byPlace:field==='region',rows,
    maximum:Math.max(1,...rows.map(row=>row.total)),
  };
}

function Comparison({data}:{data:NonNullable<ReturnType<typeof compareCounts>>}) {
  const {rows,maximum}=data;
  const [selection,select]=useState<string>();
  const years=data.byPlace ? [] : rows.map(row=>({...row,year:Number(/^(\d{4})(?:\s*年)?$/.exec(row.label)?.[1])})).sort((a,b)=>a.year-b.year);
  const yearly=years.length>=3 && years.every((row,i)=>row.year && (!i || row.year===years[i-1].year+1));
  const base=rows.slice(1).find(row=>row.label===selection) ?? rows[1];
  const delta=rows[0].total-base.total;
  const previous=/^\d/.test(base.label) ? ' '+base.label : base.label;
  const amount=Math.abs(delta);
  const difference=delta===0 ? tr({zh:`与${previous}场数相同`,en:`Same count as ${base.label}`})
    : delta>0 ? tr({zh:`比${previous}多 ${amount} 场`,en:`${amount} more than ${base.label}`})
    : tr({zh:`比${previous}少 ${amount} 场`,en:`${amount} fewer than ${base.label}`});
  return <figure className="assistant-count-compare">
    <figcaption><span aria-live="polite" aria-atomic="true">{difference}</span>
      {rows.length>2 && <small>{tr(data.byPlace ? {zh:'点选地区对比',en:'Select a region to compare'} : {zh:'点选时间对比',en:'Select a period to compare'})}</small>}
    </figcaption>
    {yearly && <svg className="assistant-count-history" viewBox="0 0 300 60" aria-hidden="true">
      <polyline fill="none" stroke="currentColor" strokeWidth="2" points={years.map((row,i)=>[10+280*i/(years.length-1),42-36*row.total/maximum].join(',')).join(' ')}/>
      {years.map((row,i)=><text key={row.year} x={10+280*i/(years.length-1)} y={57} textAnchor="middle" fill="currentColor" fontSize="9">{row.year}</text>)}
    </svg>}
    {rows.map(({label,total},i)=>{
      const content=<>
        <span>{label}{rows.length>2 && base.label===label && <Check size={14} aria-hidden/>}</span>
        <span className="assistant-count-track" aria-hidden="true"><span style={{width:100*total/maximum+'%'}}/></span>
        <strong>{tr({zh:`${total} 场`,en:String(total)})}</strong>
      </>;
      return i && rows.length>2 ? <button key={label} type="button" className="assistant-count-row"
        aria-pressed={base.label===label} onClick={()=>select(label)}>{content}</button>
        : <div key={label} className="assistant-count-row">{content}</div>;
    })}
  </figure>;
}

// Only offer a worked example for the relevant format. Never infer the
// visitor's own scores or insert an example into a custom calculation.
function exampleFor(turns:AssistantTurn[],index:number) {
  const turn=turns[index];
  const result=complete(turn);
  if (!result || result.averages?.length || /暂时无法核实|无法确认|unable to verify|cannot verify/i.test(result.answer) || !/DNF/i.test(result.answer) || !/DNF/i.test(turn.question) ||
      /\d+[.:]\d+|\d\s*[,，、]\s*(?:\d|DNF)|DNS|三次取平均|\bmo3\b/i.test(turn.question)) return;
  const explicit=/(?:五|5)\s*(?:次|把)|\b(?:ao5|average of (?:5|five))\b/i;
  const short=/^(?:那|如果|换成|what (?:about|if))?\s*(?:一|两|二|1|2|one|two)\s*(?:次|个|把)?\s*DNFs?\s*(?:呢)?[?？。!！]*$/i;
  let origin=index;
  while (origin>0 && index-origin<5 && short.test(turns[origin].question.trim()) && complete(turns[origin-1])) origin--;
  if (!explicit.test(turns[origin].question) || !/DNF/i.test(turns[origin].question)) return;
  if (!/(?:五|5)\s*次.{0,8}平均|\b(?:ao5|average of (?:5|five))\b/i.test(result.answer)) return;
  return /(?:两|二|2|two)\s*(?:次|个|把)?\s*DNF/i.test(turn.question) ? 'two' : 'one';
}

function AverageSteps({details}:{details:AverageDetails}) {
  const {labels,dropped,kept,valid,total}=details;
  const columns=labels.length>5 ? 4 : labels.length;
  const equation=kept.length<=12 ? '('+kept.join(' + ')+') ÷ '+kept.length
    : tr({zh:'计入 '+kept.length+' 把',en:kept.length+' counted attempts'});
  return <>
    <ol style={{gridTemplateColumns:'repeat('+columns+', minmax(0, 1fr))'}}>
      {labels.map((value,i)=><li key={i} data-dropped={dropped.has(i)}>
        <strong>{value}</strong>{' '}
        <span>{tr(dropped.has(i) ? {zh:'去掉',en:'Dropped'} : {zh:'计入',en:'Counted'})}</span>
      </li>)}
    </ol>
    <div className="assistant-ao5-equation" aria-live="polite" aria-atomic="true">
      <span>{valid ? equation : tr({zh:'计入的成绩中有 DNF 或 DNS',en:'A counted attempt is DNF or DNS'})}</span>{' '}
      <strong>{valid ? tr({zh:total+' 秒',en:total+' s'}) : total}</strong>
    </div>
  </>;
}

function AverageChange({before,after}:{before:AverageDetails;after:AverageDetails}){
  if(before.trimmed!==after.trimmed||before.inputs.length!==after.inputs.length)return null;
  const delta=after.averageMs-before.averageMs;
  const seconds=(delta>0?'+':'')+(delta/1000).toFixed(2);
  return <span className="ax-delta" role="status">
    <span>{before.total} → {after.total}</span>{' '}
    {Number.isFinite(delta)&&<strong>{tr({zh:seconds+' 秒',en:seconds+' s'})}</strong>}
  </span>;
}

export function AverageCalculation({details,previous,revision}:{details:AverageDetails;previous?:AverageDetails;revision?:number}) {
  const n=details.labels.length;
  const method=tr(details.trimmed ? {zh:n+' 次去尾平均',en:'Average of '+n} : {zh:n+' 次算术平均',en:'Mean of '+n});
  return <section className="assistant-ao5">
    <div className="assistant-trend-heading"><h4>{revision===undefined ? method :
      tr(revision===0 ? {zh:'修改前',en:'Before'} : {zh:'修改后',en:'After'})}</h4>
      {previous&&<AverageChange before={previous} after={details}/>}
      {details.penalties.map(({index,raw,adjusted})=><small key={index}>
        {tr({zh:'第 '+(index+1)+' 把',en:'Attempt '+(index+1)})} {raw} + 2 = {adjusted} {tr({zh:'秒',en:'s'})}
      </small>)}
    </div>
    <AverageSteps details={details}/>
    {n===5&&details.trimmed&&<TrialAverage key={JSON.stringify([details.inputs,details.penalties])} original={details}/>}
  </section>;
}

function TrialAverage({original}:{original:AverageDetails}){
  const initial=()=>original.inputs.map((value,index)=>{
    const adjusted=original.penalties.find(p=>p.index===index);
    return {raw:adjusted?.raw??(value.startsWith('DN')?'':value),status:adjusted?'+2':value.startsWith('DN')?value:'ok'};
  });
  const [editing,edit]=useState(false);
  const [rows,set]=useState(initial);
  const inputs=rows.map(({raw,status})=>{
    if(status==='DNS'||status==='DNF')return status;
    if(!/^\d{1,5}(?:\.\d{1,3})?$/.test(raw)||Number(raw)<=0)return '';
    return status==='+2'?String((Math.round(Number(raw)*1000)+2000)/1000):raw;
  });
  const result=editing?averageDetails({inputs,trimmed:true}):undefined;
  return <details className="ax-trial" onToggle={e=>edit(e.currentTarget.open)}>
    <MoreToggle as="summary">{tr({zh:'修改成绩试算',en:'Try different times'})}</MoreToggle>
    {editing&&<>
      <p>{tr({zh:'仅在这里试算，不更改原回答或计时记录。',en:'Local preview only. Your answer and timer records stay unchanged.'})}</p>
      <div className="ax-trial-grid">
      {rows.map(({raw,status},i)=>{
        const label=tr({zh:'第 '+(i+1)+' 把',en:'Attempt '+(i+1)});
        return <div className="ax-attempt" key={i}>
          <label>{label}<input className="ax-input" inputMode="decimal" value={raw} maxLength={9} disabled={status.startsWith('DN')}
            aria-label={label+tr({zh:'原始秒数',en:' raw seconds'})} placeholder={tr({zh:'秒',en:'Seconds'})}
            onChange={e=>set(rows.map((r,j)=>i===j?{...r,raw:e.target.value}:r))}/></label>
          <select className="ax-select" aria-label={label+tr({zh:'判罚',en:' penalty'})} value={status}
            onChange={e=>set(rows.map((r,j)=>i===j?{...r,status:e.target.value}:r))}>
            <option value="ok">{tr({zh:'无罚时',en:'OK'})}</option><option>+2</option><option>DNF</option><option>DNS</option>
          </select>
        </div>;
      })}
      </div>
      {result?<><AverageChange before={original} after={result}/><AverageSteps details={result}/></>:<p role="status">{tr({zh:'请输入有效秒数，最多三位小数。',en:'Enter valid seconds with up to three decimal places.'})}</p>}
      <button className="btn-secondary" type="button" onClick={()=>set(initial())}>{tr({zh:'恢复原始成绩',en:'Reset attempts'})}</button>
    </>}
  </details>;
}

function AverageExample({initial,showRule}:{initial:'one'|'two';showRule:boolean}) {
  const [choice,setChoice]=useState(initial);
  const inputs=['9.20','8.80','9.60',choice==='one' ? '9.40' : 'DNF','DNF'];
  return <section className="assistant-ao5">
    <div className="assistant-trend-heading">
      <h4>{tr({zh:'五次去尾平均示例',en:'Average of 5 example'})}</h4>
      <LiquidGlassChips ariaLabel={tr({zh:'切换 DNF 次数',en:'Number of DNFs'})}
        value={choice} onChange={setChoice} items={[
          {value:'one',label:tr({zh:'一次 DNF',en:'One DNF'})},
          {value:'two',label:tr({zh:'两次 DNF',en:'Two DNFs'})},
        ]}/>
    </div>
    <AverageSteps details={averageDetails({inputs,trimmed:true})!}/>
    {showRule && <AssistantDestination kind="source" layout="citation" item={{
      id:'ao5:9f9',href:'/regulation/full#9f9',title:tr({zh:'算例依据 WCA 规则 9f9',en:'Example based on WCA Regulation 9f9'}),
    }}/>}
  </section>;
}

export default function AssistantReplyDetails({turns,index,children,onQuery}:{
  onQuery?:ChangeCount;
  turns:AssistantTurn[]; index:number; children:ReactNode;
}) {
  const turn=turns[index];
  const count=catalog(turn);
  const data=compareCounts(turns,index);
  const example=exampleFor(turns,index);
  return <>
    {children}
    {data && <Comparison key={turn.requestId ?? turn.question} data={data}/>}
    {count?.host && <CountQuery key={'filters:'+(turn.requestId ?? turn.messageId ?? turn.question)} count={count} onQuery={onQuery}/>}
    {count && (count.byHost || count.byEvent) && <AssistantCompetitionBreakdown byHost={count.byHost} byEvent={count.byEvent} eventCoverage={count.eventCoverage} total={count.total}/>}
    {example && <AverageExample key={(turn.requestId ?? turn.question)+example} initial={example}
      showRule={!turn.result?.sources.some(s=>s.read && /(?:\/regulations\/?|\/regulation\/full)#9f(?:9)?$/.test(s.href))}/>}
  </>;
}
