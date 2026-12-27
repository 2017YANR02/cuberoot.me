import {meetingOccurrences,type MeetingPlan} from '@cuberoot/shared/meeting';

export function meetingAgenda(plans:MeetingPlan[],now:number,past:boolean,offset=0){
  const range=past?-offset-1:offset;
  const windowStart=now+range*30*86_400_000;
  const windowEnd=now+(range+1)*30*86_400_000;
  const entries=plans.flatMap(plan=>meetingOccurrences(plan,windowStart,windowEnd))
    .filter(entry=>past?entry.end<=windowEnd:!offset||entry.start>=windowStart)
    .sort((a,b)=>past?b.start-a.start:a.start-b.start);
  return {windowStart,windowEnd,entries};
}
export const meetingClock=(value:number)=>new Date(value).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
