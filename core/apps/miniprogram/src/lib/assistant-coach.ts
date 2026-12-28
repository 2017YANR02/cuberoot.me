import {coachEvents,coachReport,comparePractice,type PracticeBaseline} from '@cuberoot/shared/timer/coach';
import {decodeTimerStoreData} from '@cuberoot/shared/timer/persistence';
import {eventInfo} from '@cuberoot/shared/timer/types';
import {tr} from './i18n';
import {NATIVE_TIMER_STORE_KEY} from './timer-store';

// switchTab unloads the chat. Keep just one owner-scoped baseline in process memory.
let pending:(PracticeBaseline & {owner:string})|undefined;
export function forgetOtherPlan(owner:string){
  if(pending?.owner!==owner)pending=undefined;
}
export function endRetest(){pending=undefined;}
function seconds(ms:number|null) {
  if(ms===null)return '—';
  if(!Number.isFinite(ms))return 'DNF';
  return (ms/1000).toFixed(2)+tr({zh:' 秒',en:' s'});
}
export function localPractice(read:(key:string)=>unknown,owner:string,start=false){
  forgetOtherPlan(owner);
  const empty=(text:string)=>({text,canStart:false,pending:!!pending});
  let store;
  try{store=decodeTimerStoreData(read(NATIVE_TIMER_STORE_KEY));}catch{
    return empty(tr({zh:'无法读取本机成绩，请稍后重试。',en:'Unable to read local results. Try again later.'}));
  }
  const event=coachEvents.find(id=>id===store?.settings.event);
  if(!store||!event)return empty(tr({zh:'请先在计时器中选择二至七阶或三阶单手，完成计时后再刷新。',en:'Time some 2x2–7x7 or 3x3 one-handed solves, then refresh.'}));
  const {database}=store,session=database.activeSessionId;
  if(pending&&(pending.session!==session||pending.event!==event)){
    return empty(tr({zh:'请切回建立复测时的分组和项目，或结束原复测。',en:'Switch back to the original session and event or end the retest.'}));
  }
  const solves=database.dataBySession[session]?.[event]??[];
  const report=coachReport(solves,event,0,12);
  if(!report)return empty(tr({zh:'当前分组和项目暂无成绩。',en:'No results for the current session and event.'}));
  const {stats,previous,focus}=report;
  const info=eventInfo(event);
  const heading=[database.sessions.find(s=>s.id===session)?.name,tr({zh:info.nameZh,en:info.nameEn})].join(' ');
  const summary=(s:typeof stats)=>tr({
    zh:`成功 ${s.n}/${s.total}，中位数 ${seconds(s.median)}，Ao5 ${seconds(s.ao5)}，标准差 ${seconds(s.spread)}`,
    en:`${s.n}/${s.total} completed, median ${seconds(s.median)}, Ao5 ${seconds(s.ao5)}, SD ${seconds(s.spread)}`,
  });
  const lines=[heading,summary(stats)];
  if(previous)lines.push(tr({zh:'上组 ',en:'Previous set '})+summary(previous));
  const item=stats.cases[0];
  lines.push(focus==='sample'?tr({zh:'成功次数不足 5 次，先补充样本。',en:'Record at least five successful solves first.'}):
    focus==='control'?tr({zh:'先慢速完成 5 把，逐次检查起停和最后一步。',en:'Try five slow solves. Check the timer and final move each time.'}):
    focus==='stage'&&item?tr({zh:`${item.stage.toUpperCase()} ${item.id}，${item.count} 次，平均 ${seconds(item.avg)}。先认形，再慢拧 3 次，最后接回整把。`,
      en:`${item.stage.toUpperCase()} ${item.id}, ${item.count} samples, mean ${seconds(item.avg)}. Recognize it, drill slowly three times, then do a full solve.`}):
    focus==='steady'?tr({zh:'用均匀节奏完成 5 把，记录停顿，再比较波动。',en:'Do five steady solves, note pauses and compare variation.'}):
    tr({zh:'完成 5 把整练，复盘最慢的一把。',en:'Do five full solves and review the slowest.'}));
  const ready=stats.total===12&&stats.n>=5;
  if(start&&ready&&!pending){
    pending={owner,session,event,count:12,start:Date.now(),ids:new Set(solves.map(s=>s.id)),before:stats};
  }
  if(pending){
    const result=comparePractice(pending,session,event,solves,0);
    if(result){
      const {after,delta}=result;
      lines.push(tr({zh:`复测 ${after.total}/12`,en:`Retest ${after.total}/12`}));
      if(delta!==null)lines.push(tr({zh:'中位数变化 ',en:'Median change '})+(delta>0?'+':'')+seconds(delta));
      else if(after.total===12)lines.push(tr({zh:'成功样本不足，暂不比较。',en:'Too few successes to compare.'}));
    }
  }
  return {text:lines.join('\n'),canStart:ready&&!pending,pending:!!pending};
}
