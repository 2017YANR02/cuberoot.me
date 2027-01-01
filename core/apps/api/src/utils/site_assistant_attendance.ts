import type {AssistantAnswer} from '@cuberoot/shared/site-assistant';
import {competitionLabel,type calendarReader} from './site_assistant_calendar.js';

// Two completed competitions from the same publication. Never compare a
// registration count, a per-event count or an unverified zero to attendance.
export async function compareAttendance(text:string,calendar:ReturnType<typeof calendarReader>,
  verify?:(evidence:unknown)=>Promise<boolean>):Promise<AssistantAnswer|undefined>{
  if(!/参赛人数|多少人参赛/.test(text))return;
  const ids=text.match(/[A-Za-z0-9_-]+\d{4}\b/g);
  if(ids?.length!==2||ids[0]===ids[1])return;
  const rest=text.replace(/[A-Za-z0-9_-]+\d{4}\b/g,'');
  if(!/对比|比较|相差|哪个|哪场|差几|差多少/.test(rest) ||
    rest.replace(/参赛人数|多少人参赛|比较|对比|比赛|赛事|WCA|哪场|哪个|分别|人数|多少|几人|相差|更多|最少|更少|请|查一下|帮我|一下|人|多|少|各|有|是|的|和|与|跟|一共差|差|[\s，。？?、,!！]/gi,''))return;
  const snapshot=await calendar.get();
  if(!snapshot)return;
  const get=(id:string)=>{
    const row=snapshot.data.past.find(c=>c.id===id);
    if(!row || row.end_date>snapshot.date || !('competitors' in row))return;
    const count=row.competitors,title=competitionLabel(snapshot,id,true);
    if(!title || typeof count!=='number'||!Number.isSafeInteger(count)||count<=0)return;
    return {count,source:{id:'comp:'+id,href:'/wca/comp/'+id,title,read:true}};
  };
  const a=get(ids[0]),b=get(ids[1]);
  if(!a||!b)return;
  const higher=a.count>=b.count?a:b,lower=higher===a?b:a;
  const name=(item:typeof a)=>'[['+item.source.id+']]';
  const answer=a.count===b.count?name(a)+' 和 '+name(b)+' 均有 '+a.count+' 人参赛，相差 0 人。':
    name(higher)+' 有 '+higher.count+' 人参赛，比 '+name(lower)+' 的 '+lower.count+' 人多 '+(higher.count-lower.count)+' 人。';
  if(verify&&!await verify({records:[a,b].map(item=>({id:item.source.id,people:item.count})),answer}))return;
  return {answer,sources:[higher.source,lower.source]};
}
