import type {PracticeBaseline as TimerBaseline} from '@cuberoot/shared/timer/coach';
import type {Workout} from './assistant-coach-plan';

export {coachWindow,coachReport,comparePractice} from '@cuberoot/shared/timer/coach';
export type PracticeBaseline=TimerBaseline & {workout?:Workout};

export async function coachDatabase(){
  const [{localTimerSnapshot},{parseTimerDatabaseJson}]=await Promise.all([
    import('./local-timer-snapshot'),import('@cuberoot/shared/timer/persistence')]);
  const raw=await localTimerSnapshot();
  if(!raw)return null;
  const db=parseTimerDatabaseJson(raw,{nowMs:0,sessionId:'default'});
  if(!db)throw Error('Unreadable timer snapshot');
  return db;
}
