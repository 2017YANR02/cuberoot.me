import { reviewSlotYaw } from '@cuberoot/timer-ui/reconstruct/replay-view';
import { inPracticeSlot, practiceSlot, whiteBottomScramble } from './replay-practice-view';
import type { ReviewLine, ReviewStage, ReviewRow, SolveReview } from './replay-breakdown';

// Keep ranking, the assistant draft, the viewer and the training handoff on
// one actual route. A restricted minimum may change subsequent positions.
export function selectRoute(lines:ReviewLine[]) {
  const [original,...others]=lines;
  const candidates=others.filter(l=>l.alg!==original.alg && !l.losesPair && l.htm<original.htm);
  const edit=others.find(l=>l.kind==='shorter' && l.sameEnd && l.htm<=original.htm);
  if(edit)return edit;
  return candidates.sort((a,b)=>Number(b.sameEnd)-Number(a.sameEnd) ||
    a.htm-b.htm || Number(b.kind==='preferred')-Number(a.kind==='preferred') ||
    Number(b.kind==='recommended')-Number(a.kind==='recommended'))[0] ?? original;
}

export function practicePair(row:ReviewRow,candidate:ReviewLine){
  const slot=practiceSlot(row.slot);
  const yaw=reviewSlotYaw[row.slot??''];
  const setup=yaw?row.setup.slice(0,-yaw.length).trim():row.setup;
  return {setup:whiteBottomScramble(setup),original:inPracticeSlot(row.lines[0].alg,slot),
    reference:inPracticeSlot(candidate.alg,slot),recordedTurns:row.localTurns,referenceTurns:candidate.htm};
}

// Fixed drills only decide whether a particular pair of routes is worth
// comparing again. They never count as independent transfer evidence.
export function respectPractice(review:SolveReview,stages:ReviewStage[]){
  for(const row of review.rows){
    if(row.training!=='routes')continue;
    const goals=stages.find(s=>s.label===row.label)?.transfer?.filter(t=>t.role==='recorded').flatMap(t=>t.goals??[]);
    if(!goals?.length)continue;
    const {setup,original,reference}=practicePair(row,selectRoute(row.lines));
    const pair=JSON.stringify([setup,original,reference]);
    const runs=goals.filter(g=>g.goal==='routes' && g.pair===pair);
    const a=runs.find(g=>g.variant==='recorded'),b=runs.find(g=>g.variant==='reference');
    if(!a||!b||a.attempts!==b.attempts||a.attempts<5||a.correct<3||a.medianMs==null)continue;
    if(b.correct<a.correct || (b.medianMs!=null && b.medianMs>=a.medianMs)){
      row.keepOriginal=true;
      row.training='maintain';
      row.rank=0;
    }
  }
  review.focus=review.rows.reduce((a,b)=>b.rank>a.rank?b:a).label;
}
