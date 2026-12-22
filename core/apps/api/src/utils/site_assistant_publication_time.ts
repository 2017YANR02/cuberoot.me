import {isValidIsoDate} from '@cuberoot/shared/iso-date';

// A dated notice is evidence of an announcement, not itself a regulation.
// Only explicit commencement phrases support an effective date. Keep unrelated
// dates (e.g. a consultation deadline) out of the applicability decision.
export function effectiveDates(content:string, today:string) {
  const dates=new Map<string,string>();
  function add(date:string,index:number){
    // A notice can announce several unrelated changes on different dates.
    const start=content.slice(0,index).split(/[。！？!?\n]|\.\s/).at(-1)??'';
    const end=content.slice(index).split(/[。！？!?\n]|\.\s/,1)[0];
    dates.set(date,(start.slice(-120)+end.slice(0,160)).trim());
  }
  for(const m of content.matchAll(/(?:自|从|于)?\s*(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日\s*(?:起|开始生效|正式生效|生效|施行)/g)){
    add(m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0'),m.index);
  }
  for(const m of content.matchAll(/\b(?:from|on or after|effective(?: as of)?|take effect on|starting(?: on)?)\s+((?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/gi)){
    const [month,day]=m[1].split(/\s+/);
    const n=new Date(month+' 1, 2000 UTC').getUTCMonth()+1;
    add(m[2]+'-'+String(n).padStart(2,'0')+'-'+day.padStart(2,'0'),m.index);
  }
  return [...dates].filter(([d])=>isValidIsoDate(d)).map(([date,context])=>({date,context,relativeToToday:date>today?'future':date===today?'today':'past'}));
}

export function asksAboutOfficialChange(question:string){
  return /(?:WCA|官方项目|正式项目|official events?)/i.test(question) &&
    /加入|新增|移除|取消|纳入|变更|什么时候|何时|生效|成为|算不算|是不是|是.{0,5}项目吗|(?:已经|现在|目前|明年|今年).{0,12}(?:官方|正式)项目|\b(?:when|now|currently|added|removed|effective|become|will|already)\b/i.test(question) &&
    /项目|规则|生效|\b(?:events?|regulations?|rules?)\b/i.test(question);
}

// Do not let an older announcement about a different event outrank the
// requested one just because both contain "WCA official event".
export function rankNotices<T extends {href:string;content:string;sourceUpdated?:string}>(hits:T[],query:string){
  const words=query.match(/\b[A-Z][A-Z0-9-]{1,12}\b/gi)??[];
  const terms=new Set(words.map(w=>w.toLowerCase()).filter(w=>!/^(?:wca|the|for|and|event[s]?|official|will|when|become|was|has|are|now|already|from|this|what|added|removed|is|an|to|of|in)$/.test(w)));
  const grams=new Set(query.match(/[\p{Script=Han}]{3,}/gu)?.flatMap(run=>
    Array.from({length:run.length-2},(_,i)=>run.slice(i,i+3))));
  const ranked=hits.map(hit=>{
    const text=hit.content.toLowerCase();
    const tokens=new Set(text.match(/\b[a-z][a-z0-9-]{1,12}\b/g));
    const weight=[...terms].filter(w=>tokens.has(w)).length*5+[...grams].filter(g=>text.includes(g)).length;
    return {hit,weight:weight+Number(hit.href.startsWith('/regulation/post/'))};
  });
  return ranked.sort((a,b)=>b.weight-a.weight ||
    (b.hit.sourceUpdated??'').localeCompare(a.hit.sourceUpdated??'')).map(entry=>entry.hit);
}
