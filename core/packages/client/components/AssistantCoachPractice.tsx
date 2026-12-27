'use client';

import {useEffect,useMemo,useState} from 'react';
import {useT} from '@/hooks/useT';
import type {PracticeBaseline,coachReport,comparePractice} from '@/lib/assistant-coach';
import {recommend,type Drill,type Evidence} from '@/lib/assistant-coach-analysis';
import {trainingDose,practiceResult,history,finishPlan,type Workout} from '@/lib/assistant-coach-plan';
import type {Destination} from '@/lib/assistant-coach-destinations';
import type {CoachEvent,Preferences} from '@/lib/assistant-workspace';
import {coachTimerLink} from '@/lib/assistant-coach-timer';
import AppLink from './AppLink';
import MoreToggle from './MoreToggle';

type Report=NonNullable<ReturnType<typeof coachReport>>;
type Progress=ReturnType<typeof comparePractice>;
type Translator=ReturnType<typeof useT>;
type Target={destination?:Destination; failed?:boolean; readError?:boolean; result?:ReturnType<typeof practiceResult>};
type Props={owner:string;temporary:boolean;session:string;event:CoachEvent;size:number;profile:Preferences;report:Report;
  ready:boolean;plan?:PracticeBaseline;progress:Progress;onPlan:(p?:PracticeBaseline)=>void};
const sec=(ms:number)=>(ms/1000).toFixed(2);
const external={target:'_blank',rel:'noopener noreferrer',prefetch:false} as const;

export function CoachTimer({owner,session,event,solveId,primary,children,onStart}:{
  owner:string;session:string;event:string;solveId?:string;primary?:boolean;children:React.ReactNode;onStart?:()=>void;
}){
  const t=useT();
  const [error,setError]=useState(false);
  return <><AppLink className={primary?'btn-primary':'btn-secondary'} href={'/timer?event='+event} {...external}
    onClick={e=>{
      const href=coachTimerLink(owner,session,event,solveId);
      if(!href){setError(true);if(solveId)e.preventDefault();return;}
      const url=new URL(e.currentTarget.href);
      url.search=new URL(href,url.origin).search;
      e.currentTarget.href=url.toString();
      onStart?.();
    }}>{children}</AppLink>
    {error&&<span role="alert">{t('无法关联分组，请在计时器中核对。','Check the session in the timer. Linking is unavailable.')}</span>}</>;
}

// The same offline cases as the timer. Untimed attempts never enter measured results.
function LocalDrill({item}:{item:Drill}){
  const t=useT();
  const [round,setRound]=useState<{scramble:string;formula:string}>();
  const [error,setError]=useState(false);
  async function next(){
    const type=item.stage;
    if((type!=='pll'&&type!=='oll')||!item.label)return;
    const id=type==='pll'?item.label.slice(4):item.label;
    try{
      const {generateTimerDrillScramble,timerTrainerCases}=await import('@cuberoot/shared/timer/trainer-scramble');
      const drill=generateTimerDrillScramble({type,id});
      const formula=timerTrainerCases(type).find(c=>c.id===id)?.solutionAlg;
      if(drill?.targetCase===id&&formula){setRound({scramble:drill.scramble,formula});setError(false);return;}
    }catch{/* Library retries remain available. */}
    setError(true);
  }
  return <>
    <button type="button" className="btn-primary" onClick={next}>{round?t('下一题','Next case'):t('本机练习','Practise offline')}</button>
    {round&&<div className="coach-local">
      <p>{t('从复原状态打乱。本机练习不计时。','Scramble a solved cube. Offline practice is untimed.')}</p>
      <strong aria-live="polite">{round.scramble}</strong>
      <details><MoreToggle as="summary">{t('查看参考公式','Show algorithm')}</MoreToggle>
        <p>{round.formula}</p>
        <p>{t('完成后按需调整顶层。','Adjust the top layer at the end if needed.')}</p>
      </details>
    </div>}
    {error&&<p role="alert">{t('无法生成这个案例的打乱。','Unable to generate this case.')}</p>}
  </>;
}

function exercise(d:Drill,t:Translator){
  if(d.focus==='entry')return t('从上一阶段最后两步开始，停在交界处说出下一步，再连起来做。逐渐缩短起手前的等待。','Start two moves before the transition. Name the next move, then join the steps without waiting.');
  if(d.focus==='gap')return t('回看执行时最长的停顿，取前后各两步慢练。连续三次不卡顿后再提速。','Replay the longest pause. Drill two moves on each side slowly and speed up after three clean repetitions.');
  if(d.focus==='auf')return t('随机改变顶层方向，执行前先判断最后的顶层调整。记录多余的 U 层转动。','Vary the top layer. Predict the final adjustment and count unnecessary U turns.');
  if(d.focus==='turns')return t('回看每一步，找出重复调整。对同一局面试两条路线，先比步数再比用时。','Review repeated adjustments. Compare two routes on the same position by turns, then time.');
  if(d.focus==='execution')return t('固定起手握法，分段慢练，检查换手和卡顿。连续三次正确后再提速。','Keep the same grip and drill chunks slowly. Check regrips and catches before speeding up after three clean attempts.');
  switch(d.stage){
    case 'cross':return t('观察时规划完整十字，闭眼完成后核对底层与侧面。熟练后预判第一组。','Plan the entire cross, execute with eyes closed and check side colors. Then track the first pair.');
    case 'f2l':return t('慢拧完成当前组，同时跟踪下一组角棱。前后槽交替练习，记录停下来寻找的次数。','Insert slowly while tracking the next corner and edge. Alternate front and back slots and count pauses.');
    case 'fb':return t('固定左侧，观察时规划第一块。用两种不同顺序完成并比较步数。','Plan the first block on the left. Compare move counts for two solving orders.');
    case 'sb':return t('保留第一块，用右层和中层将第二块拆成两组练习。','Keep the first block intact and build the second in two parts with right and middle turns.');
    case 'cmll':return t('只看顶层角块，先判断情况，再连贯完成，确认两侧块没有被破坏。','Identify the top corners, execute smoothly and check both blocks.');
    case 'lse':return t('分开练习翻棱和最后四棱，再连续复原。记录中层转动时的停顿。','Separate edge orientation from the last four edges. Rejoin them and check pauses on M turns.');
    case 'oll':return t('随机改变顶层方向，先看顶面形状，再用侧面色块确认。慢做一次后从另一方向重试。','Vary the top layer. Identify the top pattern, check the sides and repeat from a different angle.');
    case 'pll':return d.label==='PLL Ub'||d.label==='PLL Ua'
      ?t('先找已对齐的一面，判断三棱循环方向。交替练 Ua 和 Ub，再混入 H、Z，避免靠顺序猜。','Find the solved side and identify the edge cycle. Alternate Ua and Ub, then mix in H and Z.')
      :t('从两个相邻侧面判断色块关系，确认起手方向。慢练换手，再加入最后的顶层调整。','Read two adjacent sides and choose the starting angle. Rehearse regrips, then add the final adjustment.');
  }
}
function fullSolve(p:Preferences,event:CoachEvent,report:Report,t:Translator){
  if(report.focus==='sample')return t('先补足 5 次成功复原，保持相同分组和项目。','Collect five successful solves in this session and event.');
  if(report.focus==='control')return t('优先减少失误。放慢最后几步，核对完成状态再停表，分别记录 DNF、DNS 和 +2。','Prioritize accuracy. Slow down at the end, check the cube before stopping and track DNF, DNS and +2 separately.');
  if(event==='222')return t('观察时规划第一层或第一面。做完后暂停检查剩余情况，再练连续复原。','Plan the first layer or face. Check the remaining case before joining the stages.');
  if(event==='333oh')return t('单手慢拧，固定握法，检查换手和卡顿。只与同一单手项目比较。','Practise one-handed with a consistent grip. Check regrips and compare only with one-handed solves.');
  if(event!=='333')return t('分别练中心、配棱和降阶后的复原。每组标记一次最明显的停顿，最后完整复原。','Rehearse centers, edge pairing and the reduced solve separately. Note the largest pause, then solve in full.');
  if(p.method==='Roux')return t('按第一块、第二块、CMLL 和 LSE 分段慢练，再减少阶段间停顿。','Drill FB, SB, CMLL and LSE slowly, then join the transitions.');
  if(p.method==='LBL')return t('逐层复原，每层完成后检查侧面颜色，最后连续做一组。','Check the side colors after each layer, then repeat without stopping.');
  if(report.focus==='steady')return t('以能持续观察的速度匀速复原，记录卡顿。复测时先看标准差和成功率。','Use a steady pace and note pauses. Check spread and success rate on the retest.');
  if(p.method==='CFOP'&&(report.stats.median??0)<15000)return t('观察时预判十字和第一组，连续完成后再提速。记录第一次停顿的位置。','Plan the cross and first pair together. Track the first pause before speeding up.');
  return t('用正常节奏完整复原，标记第一次停顿。下一组先消除停顿，再比较中位数。','Solve at a normal pace and mark the first pause. Work on continuity, then compare medians.');
}

function title(d:Drill,t:Translator){
  return d.label??(d.pair?t('F2L 第 '+d.pair+' 组','F2L pair '+d.pair):d.stage==='cross'?t('十字','Cross'):d.stage.toUpperCase());
}
function focusName(d:Drill,t:Translator){
  return {entry:t('起手前','Before starting'),execution:t('执行','Execution'),gap:t('最长转动间隔','Longest interval'),
    auf:t('末尾 U 层调整','Final U turns'),turns:t('步数','Turns'),total:t('阶段用时','Stage time')}[d.focus];
}
function useAnalysis(report:Report,size:number,method:Preferences['method']){
  const [deep,setDeep]=useState<{report:Report;method:string;data:Evidence}>();
  const rows=useMemo(()=>report.attempts.slice(-size-100),[report,size]);
  const needed=method!=='LBL'&&rows.some(s=>s.moves?.length&&['333','333oh'].includes(s.event));
  useEffect(()=>{
    if(!needed)return;
    const controller=new AbortController();
    const done=(data:Evidence)=>{if(!controller.signal.aborted)setDeep({report,method,data});};
    void import('@/lib/assistant-coach-recordings').then(m=>m.recordings(rows,method,controller.signal))
      .then(done).catch(()=>done(new Map(rows.filter(s=>s.moves?.length).map(s=>[s.id,[]]))));
    return ()=>controller.abort();
  },[needed,report,rows,method]);
  const data=deep?.report===report&&deep.method===method?deep.data:undefined;
  const result=useMemo(()=>recommend(rows,size,method,data),[rows,size,method,data]);
  return {...result,busy:needed&&!data};
}

function useTargets(items:Drill[],owner:string,plan?:PracticeBaseline){
  const [data,setData]=useState<{items:Drill[];owner:string;plan?:PracticeBaseline;targets:Target[]}>();
  const [version,reload]=useState(0);
  useEffect(()=>{
    let live=true;
    const refresh=()=>reload(n=>n+1);
    function changed(e:StorageEvent){if(e.key?.startsWith('trainer:3x3/'))refresh();}
    const targets:Target[]=[];
    items.forEach(async(d,index)=>{
      if(!d.label&&!d.fingerprint)return;
      const target:Target={};
      try{
        const {destination}=await import('@/lib/assistant-coach-destinations');
        // Keep a slow library from blocking local plans and retests.
        let timeout:number|undefined;
        try{
          target.destination=await Promise.race([destination(d),new Promise<never>((_,reject)=>{
            timeout=window.setTimeout(()=>reject(new Error('Library timeout')),3000);
          })]);
        }finally{window.clearTimeout(timeout);}
      }catch{target.failed=true;}
      if(!live)return;
      // A later network failure must not erase drills already timed on this device.
      const link=plan?.workout?.links?.[index]??target.destination;
      if(link&&plan?.workout){
        try{
          const {readPracticeSolves}=await import('@/lib/trainer-store');
          target.result=practiceResult(readPracticeSolves(link.set),owner,plan.workout.id+'_'+index,link.key,plan.start,plan.workout);
        }catch{target.readError=true;}
      }
      targets[index]=target;
      if(live)setData({items,owner,plan,targets:[...targets]});
    });
    window.addEventListener('storage',changed);
    window.addEventListener('focus',refresh);
    return ()=>{live=false;window.removeEventListener('storage',changed);window.removeEventListener('focus',refresh);};
  },[items,owner,plan,version]);
  return {targets:data?.items===items&&data.owner===owner&&data.plan===plan?data.targets:[],retry:()=>reload(v=>v+1)};
}

export default function AssistantCoachPractice({owner,temporary,session,event,size,profile,report,ready,plan,progress,onPlan}:Props){
  const t=useT();
  const active=progress?plan:undefined;
  const w=active?.workout;
  const [minutes,setMinutes]=useState(15);
  const [days,setDays]=useState(7);
  const [saveError,setSaveError]=useState(false);
  const [custom,setCustom]=useState(false);
  const method=w?.method??profile.method;
  const {picks,ranked,busy}=useAnalysis(report,size,method);
  const recent=useMemo(()=>temporary?[]:history(owner,30).filter(r=>r.event===event&&r.session===session),
    [owner,event,session,temporary,plan]);
  const receipts=recent.filter(r=>r.at>=Date.now()-days*86400000);
  const items=useMemo(()=>{
    if(w)return w.items;
    if(report.focus==='sample'||report.focus==='control'||busy)return [];
    // Rotate a successfully trained case down when recent results confirm the gain.
    const confirmed=(d:Drill)=>recent.some(r=>r.method===method&&r.delta!=null&&r.delta<0&&!r.misses&&
      r.tasks.some(task=>task.key===d.key&&task.delta!=null&&task.delta<0));
    return [...picks].sort((a,b)=>Number(confirmed(a))-Number(confirmed(b))).slice(0,minutes<=5?1:minutes<30?2:3);
  },[w,report,picks,minutes,busy,recent,method]);
  const {targets,retry}=useTargets(items,owner,active);
  const pending=items.some((d,i)=>(d.label||d.fingerprint)&&!targets[i]);
  const finished=!!progress&&progress.after.total===size;
  const dose=(i:number)=>trainingDose(w?.minutes??minutes,i,active?.before.median??report.stats.median??(profile.typicalSeconds??10)*1000);
  const timer={owner,event,session};
  function create(retest=false){
    const now=Date.now();
    onPlan({event,session,count:size,start:now,before:report.stats,ids:new Set(report.attempts.map(s=>s.id)),
      workout:{owner,temporary,method,id:crypto.randomUUID(),minutes,goal:profile.goal,
        items,links:items.map((_,i)=>{
          const dest=targets[i]?.destination;
          return dest?{set:dest.set,key:dest.key}:null;
        }),skipped:[],done:[],retestAt:retest||!items.length?now:undefined}});
  }
  function update(patch:Partial<Workout>){
    if(active&&w)onPlan({...active,workout:{...w,...patch}});
  }
  function togglePause(){
    if(!w)return;
    const now=Date.now();
    const pauses=w.pauses??[];
    update({paused:!w.paused,pauses:w.paused?pauses.map(p=>p.to==null?{...p,to:now}:p):[...pauses,{from:now}]});
  }
  function toggle(field:'skipped'|'done',key:string){
    if(!w)return;
    update({[field]:w[field].includes(key)?w[field].filter(name=>name!==key):[...w[field],key]});
  }
  function finish(){
    if(!w||!progress)return;
    if(!temporary&&!finishPlan(owner,{id:w.id,session,event,method,at:Date.now(),delta:progress.delta,misses:progress.after.misses,
      tasks:items.map((d,i)=>({key:d.key,count:targets[i]?.result?.count??0,elapsed:targets[i]?.result?.elapsed??0,
        delta:targets[i]?.result?.delta}))})){setSaveError(true);return;}
    onPlan();
  }
  const current=report.stats,previous=report.previous;
  const trend=current.median!=null&&previous?.median!=null&&current.n>=5&&previous.n>=5?
    Math.round(current.median/10)-Math.round(previous.median/10):null;
  return <>
    {finished&&progress&&w&&<>
      {w.goal>0&&<p>{t('快于目标 ','Below target ')}{w.goal} s　{active?.before.targetHits}/{size} → {progress.after.targetHits}/{size}</p>}
      {targets.some(x=>x?.result?.count)&&<p>{t('专项成功 ','Successful drills ')}{targets.reduce((n,x)=>n+(x?.result?.correct??0),0)}/{targets.reduce((n,x)=>n+(x?.result?.count??0),0)}</p>}
      {targets.some(x=>(x?.result?.delta??0)<0)&&progress.delta!=null&&progress.delta>=0&&<p>{t('专项计时有改善，完整复原暂未改善。下一组练习前后步骤衔接。','Drill times improved but full solves did not. Practise transitions next.')}</p>}
      <div className="ax-options">
        <button type="button" className="btn-primary" disabled={!ready||pending||targets.some(x=>x?.readError)} onClick={finish}>{temporary?t('完成计划','Finish'):t('保存结果并完成','Save results and finish')}</button>
        {!temporary&&<button className="ax-discard" type="button" onClick={()=>onPlan()}>{t('不保存并结束','Discard results')}</button>}
      </div>
      {saveError&&<p role="alert">{t('本机保存失败，计划已保留。','Unable to save. Plan kept open.')}</p>}
    </>}
    <div className="ax-heading">
      <h3>{w?t('本次训练','Current plan'):t('今日训练','Today’s practice')}</h3>
      {w?<span>{w.minutes} {t('分钟','min')}</span>:<label className="coach-duration">
        <select className="ax-select" aria-label={t('训练时长','Practice time')} value={custom?'custom':minutes} onChange={e=>{
          setCustom(e.target.value==='custom');if(e.target.value!=='custom')setMinutes(+e.target.value);
        }}>{[5,15,30,60].map(n=><option key={n} value={n}>{n} {t('分钟','min')}</option>)}
          <option value="custom">{t('自定义','Custom')}</option></select>
        {custom&&<input className="ax-input" type="number" min={1} max={120} aria-label={t('分钟','Minutes')} value={minutes||''} onChange={e=>setMinutes(Math.min(120,Math.max(0,Math.floor(+e.target.value))))}/>}
      </label>}
    </div>
    {!w&&trend!=null&&<p>{trend===0?t('两组中位数相同。','The two medians are equal.'):
      t('本组中位数比上组'+(trend<0?'快':'慢')+' '+sec(Math.abs(trend)*10)+' 秒。','The median is '+sec(Math.abs(trend)*10)+' s '+(trend<0?'faster.':'slower.'))}
      {current.spread!=null&&previous?.spread!=null&&current.spread<previous.spread&&t('成绩波动减小。',' Times varied less.')}</p>}
    {busy&&!w&&<p role="status">{t('正在本机核对阶段和转动记录…','Checking recorded moves locally…')}</p>}
    {!w&&!busy&&!items.length&&<p>{fullSolve(profile,event,report,t)} {t('仅根据有效记录推荐，不从总用时推断薄弱步骤。','Total time alone cannot identify a weak step.')}</p>}
    {!busy&&!!ranked.length&&<details>
      <MoreToggle as="summary">{t('查看阶段数据和推荐依据','Stage data and selection criteria')}</MoreToggle>
      <table className="ax-measures"><thead><tr><th>{t('步骤','Stage')}</th><th>{t('次数','Count')}</th><th>{t('中位数','Median')}</th><th>{t('历史中位数','Prior median')}</th></tr></thead>
        <tbody>{ranked.map(d=><tr key={d.key}><th scope="row">{title(d,t)}</th><td>{d.count}</td><td>{sec(d.median)} s</td><td>{d.reference?sec(d.reference)+' s':'—'}</td></tr>)}</tbody></table>
      <p>{t('只比较同分组、同项目的成功复原。历史取本组之前最多 100 把，同项至少 6 次。优先看相对差距、对整把的影响、频率、波动和趋势。起手前包含观察及调整。','Successful solves in this session and event only. The preceding 100 attempts need six matching observations. Ranking uses relative gap, impact per solve, frequency, variability and trend. Entry includes inspection and adjustments.')}</p>
    </details>}
    {items.map((d,index)=>{
      const target=targets[index],dest=target?.destination,result=target?.result;
      const label=title(d,t),n=dose(index);
      const skipped=w?.skipped.includes(d.key),done=w?.done.includes(d.key);
      const paused=!!w?.paused||skipped||!!w?.retestAt||done;
      const href=dest?'/alg/3x3/'+dest.set+'/run?cases='+dest.id+'&mode=train&reps='+n+(w&&!paused?'&coach='+w.id+'_'+index:''):'';
      const units=d.focus==='turns'?(v:number)=>String(v):(v:number)=>sec(v)+' s';
      return <details className="coach-task" key={(w?.id??'draft')+d.key} open={!finished&&index===0&&!skipped&&!done}>
        <MoreToggle as="summary"><strong>{label}</strong><span>{skipped?t('已跳过','Skipped'):done?t('已完成','Done'):
          (w&&result?result.count+'/':'')+n+t(' 次',' reps')}</span></MoreToggle>
        <div className="coach-task-body">
          <div className="coach-measures">
            <span>{t('平均用时','Mean')}<b>{sec(d.mean)} s</b></span>
            <span>{t('样本','Samples')}<b>{d.count}</b></span>
            <span>{t('判断依据','Evidence')}<b>{d.count<6?t('待验证','Check'):!d.reference?t('待积累','No baseline'):
              d.count<15?t('初步','Early'):t('多次记录','Repeated')}</b></span>
          </div>
          <p>{d.reference?t('中位数 '+sec(d.median)+' 秒，历史 '+d.baselineCount+' 次为 '+sec(d.reference)+' 秒。','Median '+sec(d.median)+' s versus '+sec(d.reference)+' s across '+d.baselineCount+' prior observations.'):
            t('同项历史样本不足，先验证表现。','Collect more matching samples before drawing a conclusion.')}
            {d.signal!=null&&d.prior!=null&&<strong> {focusName(d,t)} {units(d.prior)} → {units(d.signal)}</strong>}</p>
          {d.spread>=d.median*.15&&<p>{t('这一步用时波动较大，中位绝对偏差为 '+sec(d.spread)+' 秒。先练稳定性。','This step varies widely. Median absolute deviation is '+sec(d.spread)+' s. Work on consistency first.')}</p>}
          <p className="coach-method">{exercise(d,t)}</p>
          <p>{d.label?t('先从不同角度辨认 '+Math.ceil(n/3)+' 次，再做 '+n+' 次专项计时，目标至少 '+Math.ceil(n*.9)+' 次成功。','Identify from different angles '+Math.ceil(n/3)+' times. Time '+n+' attempts and aim for '+Math.ceil(n*.9)+' successes.'):
            t('慢练 '+n+' 次，每次核对完成状态。','Do '+n+' slow repetitions and check each result.')}
            {dest?.mix&&t('最后混合练习 '+Math.ceil(n/3)+' 次。',' Finish with '+Math.ceil(n/3)+' mixed cases.')}</p>
          {d.pair&&d.slot&&<p>{t('示例来自其中一把的 '+d.slot+' 槽，其他复原可能不同。','Example from one solve in slot '+d.slot+'. Other solves may differ.')}</p>}
          {target?.readError&&<p role="alert">{t('未能读取专项计时，请重试。','Could not read timed practice. Retry.')} <button type="button" className="btn-secondary" onClick={retry}>{t('重试','Retry')}</button></p>}
          {result&&result.count>0&&<><progress value={Math.min(result.count,n)} max={n} aria-label={label}/>
            <p>{t('专项成功 ','Successful drills ')}{result.correct}/{result.count}
              {result.delta!=null&&t('，同条件最近 5 次成功中位数相对最初 5 次变化 '+(result.delta>0?'+':'')+sec(result.delta)+' 秒。',', median change from first to last five successes under the same conditions '+sec(result.delta)+' s.')}
              {result.correct<result.count*.9&&t(' 先降速纠错。',' Slow down and correct mistakes first.')}</p></>}
          {!paused&&<div className="ax-options">
            {dest?<><AppLink className="btn-primary" href={href} {...external}>{t('练习 ','Practise ')}{label}</AppLink>
              <AppLink className="btn-secondary" href={'/alg/3x3/'+dest.set+'/run?cases='+dest.id+'&mode=memo&draw=train'} {...external}>{t('识别练习','Recall')}</AppLink>
              {dest.mix&&<AppLink className="btn-secondary" href={'/alg/3x3/pll/run?cases='+dest.mix.join(',')+'&mode=train'} {...external}>{t('混合练习','Mixed practice')}</AppLink>}
              <AppLink className="btn-secondary" href={dest.href} {...external}>{t('公式与指法','Algorithms')}</AppLink>
            </>:d.label||d.fingerprint?(!target?<span role="status">{t('正在匹配公式…','Matching case…')}</span>:
              <><p>{target.failed?t('公式库暂时不可用。','Library unavailable.'):t('没有唯一匹配的案例。','No unique case match.')}</p>
                <button type="button" className="btn-secondary" onClick={retry}>{t('重试','Retry')}</button>
                {target.failed&&d.label&&<LocalDrill item={d}/>}</>):
              <AppLink className="btn-primary" href={['fb','sb','lse'].includes(d.stage)?'/alg/roux':'/alg/3x3/'+d.stage} {...external}>{t('开始练习','Practise')}</AppLink>}
            {d.solveId&&<CoachTimer {...timer} solveId={d.solveId}>{t('查看相关复盘','Replay solve')}</CoachTimer>}
          </div>}
          {w&&!w.retestAt&&!w.paused&&<div className="ax-options">
            {!skipped&&<button type="button" className="btn-secondary" onClick={()=>toggle('done',d.key)}>{done?t('继续练习','Continue'):t('标记完成','Mark complete')}</button>}
            {!done&&<button type="button" className="btn-secondary" onClick={()=>toggle('skipped',d.key)}>{skipped?t('恢复练习','Restore'):t('跳过','Skip')}</button>}
          </div>}
        </div>
      </details>;
    })}
    {!plan&&<>
      <p>{temporary?t('临时对话只在本页保留计划。','Temporary plans last for this page only.'):t('建立计划后，进度保存在本机，专项计时与完整复测分开统计。','Plans are saved on this device. Drills and full retests are tracked separately.')}</p>
      {report.stats.total<size&&<p role="status">{t('请缩小最近次数或补足记录。','Choose a smaller window or collect more attempts.')}</p>}
      <div className="ax-options">
        <button className="btn-primary" type="button" disabled={!ready||busy||pending||!minutes||report.stats.total<size} onClick={()=>create()}>
          {items.length?t('建立今日训练计划','Plan today’s practice'):t('建立复测计划','Plan retest')}</button>
        {!!items.length&&<button type="button" className="btn-secondary" disabled={!ready||!minutes||report.stats.total<size} onClick={()=>create(true)}>{t('直接复测','Retest only')}</button>}
        <CoachTimer {...timer}>{t('打开计时器','Open timer')}</CoachTimer>
      </div>
    </>}
    {w&&!w.retestAt&&<div className="ax-options">
      <button className="btn-secondary" type="button" onClick={togglePause}>{w.paused?t('继续计划','Resume'):t('暂停计划','Pause')}</button>
      {!w.paused&&<CoachTimer {...timer} primary onStart={()=>update({retestAt:Date.now()})}>{t('开始复测 ','Start retest ')}{size}{t(' 把',' solves')}</CoachTimer>}
    </div>}
    {!temporary&&<details><MoreToggle as="summary">{t('训练记录','Training history')}</MoreToggle>
      <div className="ax-options">{[7,30].map(n=><button key={n} type="button" className="btn-secondary" aria-pressed={days===n} onClick={()=>setDays(n)}>{n}{t(' 天',' days')}</button>)}</div>
      <p>{t('完成计划 ','Plans completed ')}{receipts.length}　{t('专项计时 ','Timed practice ')}{Math.round(receipts.flatMap(r=>r.tasks).reduce((a,r)=>a+r.elapsed,0)/1000)} s</p>
      {receipts.map(r=><p key={r.id}>{new Date(r.at).toLocaleDateString(t('zh-CN','en-US'))}　{t('复测变化 ','Median change ')}{r.delta==null?'—':sec(r.delta)+' s'}
        {r.tasks.map(a=><span key={a.key}>　{a.key} {a.count}{t(' 次',' reps')} {a.delta!=null&&sec(a.delta)+' s'}</span>)}</p>)}
    </details>}
  </>;
}
