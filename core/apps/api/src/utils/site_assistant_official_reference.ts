import type {AssistantAnswer, AssistantMessage} from '@cuberoot/shared/site-assistant';
import {formatWcaResult} from '@cuberoot/shared/wca-format-result';

const root = 'https://www.worldcubeassociation.org';
const personId = /\b\d{4}[A-Z]{4}\d{2}\b/gi;
type Reader = (url:string) => Promise<any>;

function reference(answer:string, title:string, href:string, read:boolean):AssistantAnswer {
  const id='official:'+href.slice(root.length);
  return {answer:answer+' [['+id+']]', sources:[{id,title,href,read}]};
}

export async function officialRankComparison(q:string,read:Reader):Promise<AssistantAnswer|undefined> {
  // The WCA country_rank is for the region the competitor represents.
  // It cannot answer a counterfactual placement in another country's list.
  const ranks=/^(?:请查|查下|查一下)?(?:选手)?(\d{4}[A-Z]{4}\d{2})(?:的)?(二阶|三阶|四阶|五阶|六阶|七阶)(单次|平均)(?:的)?([\p{Script=Han}]{1,10})排名(?:和|与|、)世界排名(?:[，,](?:请)?(?:分清两个范围|分别列出|分开说))?[？?。]?$/iu.exec(q.trim());
  if(!ranks)return;
  const [,raw,event,metric,region]=ranks, id=raw.toUpperCase();
  const data=await read(root+'/api/v0/persons/'+id);
  const iso=data?.person?.country_iso2;
  if(data?.person?.wca_id!==id || typeof iso!=='string' || !/^[A-Z]{2}$/.test(iso))return;
  const country=new Intl.DisplayNames('zh-CN',{type:'region'}).of(iso);
  if(!country || region!==country && region!=='国内' && region!=='本国')return;
  const eventId=String('零一二三四五六七'.indexOf(event[0])).repeat(3);
  const pb=data.personal_records?.[eventId]?.[metric==='单次'?'single':'average'];
  if(!Number.isSafeInteger(pb?.country_rank) || pb.country_rank<1 || !Number.isSafeInteger(pb.world_rank) || pb.world_rank<1)return;
  return reference(data.person.name+' 的'+event+metric+'在'+country+'排第 '+pb.country_rank+'，世界排第 '+pb.world_rank+'。',data.person.name,root+'/persons/'+id,true);
}

// Only single-purpose lookups qualify. Leave requested comparisons, rankings,
// other scopes and requested actions to their respective tools.
export async function officialReference(q:string, history:AssistantMessage[], read:Reader):Promise<AssistantAnswer|undefined> {
  if(q.length<=180 && q.includes('排名'))return officialRankComparison(q,read);
  if (q.length>180 || /不要|不用|翻译|区别|比较|推荐|解释|分析|去年|今年|另外|分别列|及其|顺便/.test(q)) return;
  if (/WCA.*(?:官方|英文).*规则|WCA.*规则.*(?:官网|原文)/i.test(q) && /入口|链接/.test(q) && !/第|条款|判|罚/.test(q))
    return reference('WCA 英文竞赛规则','WCA Regulations',root+'/regulations/',false);
  const historical=/^([A-Za-z][A-Za-z .'-]{1,60}?)\s*在\s*([A-Za-z][A-Za-z0-9 .'-]{1,80}?)\s+(\d{4})\s*(?:刷新|创造|打破)的?(?:三阶|3[x×]3)(单次|平均)世界纪[录錄](?:是多少|是什么)[？?。]?$/.exec(q.trim());
  if(historical) {
    const [,person,competition,year,metric]=historical;
    const data=await read('https://static.cuberoot.me/stats/records/history/world.json');
    const key=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
    const found=Array.isArray(data?.rows) && data.rows.filter((r:any)=>r.e==='333' && r.t===(metric==='单次'?'s':'a') && r.d?.startsWith(year+'-') &&
      key(r.pn??'')===key(person) && (key(r.c??'')===key(competition+year) || key(r.cn??'')===key(competition)));
    if(found?.length===1 && found[0].v>0) {
      const row=found[0];
      return reference(person.trim()+'在 '+competition.trim()+' '+year+' 创下的三阶'+metric+'世界纪录是 '+formatWcaResult(row.v,'333',metric==='单次'?'single':'average')+' 秒。',row.cn??row.c,root+'/competitions/'+row.c+'/results/all?event=333',true);
    }
  }
  const ids=[...new Set(q.match(personId)??[])];
  const profile=ids.length===1 && /WCA.{0,8}(?:主页|官网|官方.*页面)/i.test(q) && !/成绩|单次|平均|参赛|比赛|队伍|国籍|国家|生日|纪录|记录|几|多少/.test(q);
  const comp=/\b([A-Za-z][A-Za-z0-9]*[A-Za-z](?:19|20)\d{2})\b/.exec(q)?.[1];
  if(comp && !/在哪|几|多少|报名|何时|什么时候|日期|项目|地点|城市|选手|成绩/.test(q) && /WCA.{0,6}官方赛事(?:页面|链接|网址)/i.test(q)) {
    const data=await read(root+'/api/v0/competitions/'+comp);
    if(data?.id===comp && typeof data.name==='string')return reference(data.name,data.name,root+'/competitions/'+comp,true);
  }
  const best=/^(?:只看|查下|查查)?(?:刚才|上面|刚刚)?(?:这位|那位|他|她)(?:选手)?的?三阶[，, ]*(?:最好|最佳)单次和(?:最好|最佳)?平均(?:各|分别)?(?:是)?多少(?:秒)?[。？?]?$/.test(q);
  if(!profile && !best)return;
  const previous=history.filter(m=>m.role==='user').at(-1)?.content??'';
  const candidates=profile?ids:[...new Set(previous.match(personId)??[])];
  if(candidates.length!==1)return;
  const id=candidates[0].toUpperCase(), data=await read(root+'/api/v0/persons/'+id);
  if(data?.person?.wca_id!==id || typeof data.person.name!=='string')return;
  const name=data.person.name;
  const pb=data.personal_records?.['333'];
  if(best && !(pb?.single?.best>0 && pb?.average?.best>0))return;
  const answer=best ? name+' 的三阶最好单次为 '+formatWcaResult(pb.single.best,'333','single')+' 秒，最好平均为 '+formatWcaResult(pb.average.best,'333','average')+' 秒。' : name;
  return reference(answer,name,root+'/persons/'+id,true);
}
