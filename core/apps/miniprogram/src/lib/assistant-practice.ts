import { tr } from './i18n';

// A drill belongs to one displayed formula, including the current alternative.
// Keep these self-assessments out of both the conversation and the timer store.
export type Recall = { key:string; attempts:boolean[]; shown:boolean };
export function assessRecall(previous:Recall, key:string, correct:boolean):Recall {
  if(previous.key!==key || !previous.shown || previous.attempts.length>=6)return previous;
  return {...previous,shown:false,attempts:[...previous.attempts,correct]};
}
export function recallFeedback(attempts:boolean[]){
  const score=(set:boolean[])=>set.filter(Boolean).length;
  const initial=score(attempts.slice(0,3));
  if(attempts.length===6){
    const final=score(attempts.slice(3));
    const next=final===3?tr({zh:'下一步与易混案例随机混练。',en:'Mix in similar cases next.'}):
      tr({zh:'找出第一次停顿的位置，拆开前后两段慢练后再连起来。',en:'Slow down on both sides of the first pause, then join the moves.'});
    return tr({zh:`初练 ${initial}/3，复测 ${final}/3。${next}`,en:`First set ${initial}/3, retest ${final}/3. ${next}`});
  }
  if(attempts.length<3)return tr({zh:`初练 ${attempts.length+1}/3。先观察图形，独立回忆并执行手顺，再核对。`,en:`Attempt ${attempts.length+1}/3. Inspect the case, recall the moves and execute before checking.`});
  return tr({zh:`初练 ${initial}/3。复测 ${attempts.length-2}/3。换个角度观察，再独立完成。`,en:`First set ${initial}/3. Retest ${attempts.length-2}/3. Inspect from another angle and try unaided.`});
}
