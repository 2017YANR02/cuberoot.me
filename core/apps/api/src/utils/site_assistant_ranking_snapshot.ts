// Optional public-data source for installations without the WCA database projections.
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import type {AssistantAnswer,AssistantMessage} from '@cuberoot/shared/site-assistant';

const snapshotSchema = z.object({
  version: z.literal(1),
  importedAt: z.string().regex(/^\d{4}-\d{2}-\d{2} /),
  annual: z.array(z.object({
    wca_id: z.string(), name: z.string(), year: z.number().int(), competitions: z.number().int().positive(),
  })).min(1),
  wins: z.record(z.string(), z.record(z.string(), z.number().int().positive())),
  recentThreeFinals: z.object({from:z.string(),competitions:z.record(z.string(),z.tuple([z.string(),z.string(),z.array(z.string())]))}).optional(),
  shortestRomanName: z.object({length:z.number().int().positive(),people:z.array(z.tuple([z.string(),z.string()])).min(1)}).optional(),
  chinaParticipants: z.object({host:z.record(z.string(),z.number().int().nonnegative()),represented:z.record(z.string(),z.number().int().nonnegative())}).optional(),
  names: z.record(z.string(), z.string()),
});
type Snapshot = z.infer<typeof snapshotSchema>;
let cached: {file: string; expires: number; data: Promise<Snapshot>} | undefined;

export function localRankingSnapshot() {
  const file = process.env.SITE_ASSISTANT_RANKING_SNAPSHOT;
  if (!file) return;
  if (cached?.file === file && cached.expires > Date.now()) return cached.data;
  const data = readFile(file, 'utf8').then(text => snapshotSchema.parse(JSON.parse(text)));
  cached = {file, expires: Date.now() + 60_000, data};
  void data.catch(() => { if (cached?.data === data) cached = undefined; });
  return data;
}

export function snapshotWinLeaders(snapshot: Snapshot, from: string, to: string) {
  const totals = new Map<string, number>();
  for (const [day, winners] of Object.entries(snapshot.wins)) {
    if (day < from || day > to) continue;
    for (const [id, count] of Object.entries(winners)) totals.set(id, (totals.get(id) ?? 0) + count);
  }
  const max = Math.max(0, ...totals.values());
  const ids = [...totals.keys()].filter(id => totals.get(id) === max).sort();
  return {importedAt: snapshot.importedAt, rows: ids.slice(0, 20).map(wca_id => ({
    wca_id, name: snapshot.names[wca_id] ?? wca_id, wins: max, tied: ids.length,
  }))};
}

export async function weeklyThreeFinals(question:string,history:AssistantMessage[],today:string):Promise<AssistantAnswer|undefined>{
  const direct=/^(上周|上星期|本周|这周)(?:全球)?(?:三阶)?(?:有谁|谁|有哪些选手)?(?:比赛|决赛)?(?:拿了|获得了|得了)?冠军[？?。]?$/;
  const previous=history.filter(m=>m.role==='user').at(-1)?.content.trim() ?? '';
  const follow=/^(?:他们分别是在哪个比赛夺冠的|全球三阶决赛冠军)[？?。]?$/.test(question.trim());
  const period=direct.exec(follow ? previous : question.trim())?.[1];
  if(!period)return;
  const snapshot=await localRankingSnapshot();
  const directory=snapshot?.recentThreeFinals;
  if(!directory || !snapshot)return;
  const monday=new Date(today+'T00:00:00Z');
  monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7-(period.startsWith('上')?7:0));
  const from=monday.toISOString().slice(0,10);
  monday.setUTCDate(monday.getUTCDate()+6);
  const to=[monday.toISOString().slice(0,10),today,snapshot.importedAt.slice(0,10)].sort()[0];
  if(from<directory.from || from>to)return;
  let finalists=Object.entries(directory.competitions).filter(([, [day]])=>day>=from && day<=to)
    .sort((a,b)=>a[1][0].localeCompare(b[1][0]) || a[0].localeCompare(b[0]))
    .flatMap(([comp,[day,title,ids]])=>ids.map(id=>({comp,day,title,id,name:snapshot.names[id]??id})));
  const previousRows=history.at(-1)?.content.split(/比赛\s*\|\s*冠军\n/)[1];
  if (follow && previousRows && /他们/.test(question)){
    const titles=new Set(previousRows.split('\n').map(line=>line.split('|')[0].trim()).filter(Boolean));
    if(titles.size){
      const selected=finalists.filter(row=>titles.has(row.title));
      if(new Set(selected.map(row=>row.title)).size!==titles.size)return;
      finalists=selected;
    }
  }
  const source={id:'wca:weekly-finals',title:'WCA 已公布的正式成绩',href:'https://www.worldcubeassociation.org/export/results',read:true};
  const answer='先按全球三阶决赛统计。比赛结束日期 '+from+' 至 '+to+'，只含已公布成绩，并列第一均列入。';
  return {answer:answer+(finalists.length?'':'这段时间的导出中尚无符合条件的记录。'),sources:[source],
    artifacts:finalists.length?[{kind:'table',title:'三阶决赛冠军',columns:['比赛','结束日期','冠军'],rows:finalists.map(r=>[r.title,r.day,r.name]),
      cellLinks:finalists.map(r=>['https://www.worldcubeassociation.org/competitions/'+r.comp+'/results/all?event=333',null,'/wca/persons/'+r.id])}]:[],
    clarificationOptions:[{label:'改查其他项目或地区',reply:period+'我想查的项目或地区是 ',compose:true}]};
}

export async function publicParticipationAnswer(question:string,history:AssistantMessage[]):Promise<AssistantAnswer|undefined> {
  const edit=/^(?:那|那么)?(?:如果|改为|改成)?按(?:选手)?(国籍|代表地|举办地)(?:统计|算)?呢?[？?。]?$/.exec(question.trim());
  const subject=edit ? history.filter(m=>m.role==='user').at(-1)?.content??'' : question;
  const annual=/^\s*(\d{4})\s*年(?:在)?中国(选手)?(?:有)?多少(?:个)?人参加(?:了|过)?([二三四五六七])阶(?:魔方)?比赛[？?。]?\s*$/.exec(subject);
  const shortest=/^(?:目前)?WCA(?:史上|历史上)?名字最短的(?:选手|人)是(?:谁|哪位)(?:[（(][^）)]{0,60}[）)])?[？?。]?$/i.test(question.trim());
  const lengthQuery=/^有没有([一二三四五六七八九]|[1-9])个(?:字母|字符)(?:段)?的[？?。]?$/.exec(question.trim());
  const lengthFollow=lengthQuery && history.filter(m=>m.role==='user').at(-1)?.content.match(/WCA.*名字最短/i);
  if (!annual && !shortest && !lengthFollow) return;
  const snapshot=await localRankingSnapshot();
  if(!snapshot)return;
  const source={id:'wca:public-export',title:'WCA 官方成绩导出',href:'https://www.worldcubeassociation.org/export/results',read:true};
  const date=snapshot.importedAt.slice(0,10);
  if (annual && snapshot.chinaParticipants) {
    const [,year,person,event]=annual;
    const represented=edit ? edit[1]!=='举办地' : !!person;
    const id=String('零一二三四五六七'.indexOf(event)).repeat(3);
    const count=snapshot.chinaParticipants[represented?'represented':'host'][year+'/'+id];
    if(count===undefined)return;
    const scope=represented?'按选手参赛时代表中国统计，含境内外赛事':'按赛事举办地为中国统计，含各代表地的选手';
    return {answer:year+' 年共有 '+count+' 人参加'+event+'阶比赛。'+scope+'；按开赛年份、正式成绩和 WCA ID 去重。数据导出日期 '+date+'。 [[wca:public-export]]',sources:[source]};
  }
  if(lengthFollow && lengthQuery && snapshot.shortestRomanName){
    const n=Number(lengthQuery[1]) || '零一二三四五六七八九'.indexOf(lengthQuery[1]);
    const {length,people}=snapshot.shortestRomanName;
    if(n<=length)return {answer:'沿用上题，把完整拉丁姓名的字母相加。'+(n<length?'没有 '+n+' 个字母的姓名。':'有 '+people.length+' 人符合。')+'该口径下最短为 '+length+' 个字母，例如 '+people[0][1]+'。 [[wca:public-export]]',sources:[source]};
  }
  if(shortest && snapshot.shortestRomanName){
    const {people,length}=snapshot.shortestRomanName;
    return {answer:'按 '+date+' 导出中选手当前登记的拉丁字母姓名计算，忽略空格、标点和括号内本地名，最短为 '+length+' 个字母，共 '+people.length+' 人并列。例如 '+people.slice(0,3).map(p=>p[1]).join('、')+'。 [[wca:public-export]]',sources:[source]};
  }
}
