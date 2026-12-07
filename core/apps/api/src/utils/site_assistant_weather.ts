import {parseHTML} from 'linkedom';

export type WeatherRequest = {kind:'weather'; place:string; offset:number; rain:boolean; umbrella:boolean; wind:boolean};
type ReadText = (url:string, limit?:number)=>Promise<string>;

export function forecastRequest(question:string):WeatherRequest|undefined {
  if (!/天气|气温|最高温|最低温|刮什么风|风向|下雨|有雨|带伞/.test(question)) return;
  const days=[...new Set(question.match(/大后天|后天|明[天日]|今[天日]/g) ?? [])];
  if (days.length>1 || /昨天|前天|过去|历史|小时|实时|现在|周[一二三四五六日末]|星期|下周|未来|[\d一二三四五六七八九十]+[月日号]|翻译|为什么|预警|湿度|空气|穿什么|相比|比较/.test(question)) return;
  const q=question.replace(/大后天|后天|明[天日]|今[天日]/g,'').trim()
    .replace(/^(?:请问|请|帮我|能帮我|麻烦|想知道|查一下|查下|查查|看看|想去|去|查|一下)+/,'');
  const umbrella=/带伞/.test(q);
  const normalized=q.replace(/(?:用不用|要不要|需不需要|需要|要|用)?带伞/g,'有雨');
  const pair=/^([\p{Script=Han}]{2,18}?)(?:的|[，,、\s])*((?:天气|最低|最高|气温|风向|预计|会下雨|是否有雨|有雨|是晴天).*)$/u.exec(normalized);
  if (!pair || !/^(?:天气|预报|怎么样|如何|是什么|是多少|分别|是|和|及|的|温度|最低|最高|温|气温|范围|各|多少|度|风向|风力|多大|预计|刮什么风|几级|有雨|吗|是否|是晴天|还是|会|下雨|也说一下|白天|几|[，、,。？?\s])+$/.test(pair[2])) return;
  if (/我的|给我|家里|公司|怎么|什么|如果|还是|或者|以及|和|转发|密码|查询|告诉/.test(pair[1])) return;
  const day=days[0]??'今天';
  return {kind:'weather',place:pair[1],offset:day==='大后天'?3:day==='后天'?2:day.startsWith('明')?1:0,
    rain:/雨/.test(q)||umbrella,umbrella,wind:/风/.test(q)};
}

const strip=(s:string)=>s.replace(/[省市区县]$/,'');
async function stationIds(place:string,read:ReadText) {
  const parts=place.split(/[省市]/).filter(Boolean);
  const name=strip(parts.at(-1)??place);
  const wanted=place.replace(/[省市区县]/g,'');
  // The public directory and its district index also work when the suggestion API returns an empty callback.
  const {document}=parseHTML(await read('https://www.weather.com.cn/forecast/',500_000));
  for(const link of document.querySelectorAll('a[title][href]')){
    const city=link.getAttribute('title')?.trim();
    const id=/^https?:\/\/www\.weather\.com\.cn\/weather(?:1d)?\/(\d{9})\.shtml(?:#search)?$/.exec(link.getAttribute('href')??'')?.[1];
    if(!id || !city || !wanted.includes(city))continue;
    const suffix=wanted.slice(wanted.indexOf(city)+city.length);
    if(!suffix)return [id];
    const prefix=id.slice(0,7);
    const towns=JSON.parse(await read('https://www.weather.com.cn/data/city3jdata/station/'+prefix+'.html',64_000));
    for(const [code,town] of Object.entries(towns)){
      if(/^\d{2}$/.test(code) && typeof town==='string' && strip(town)===suffix)return [prefix+code];
    }
    break;
  }
  // Search only geographic name fragments. Confirm the full administrative location on the forecast page.
  for (const term of [...new Set([name,...(name.length>=4?[name.slice(-2),name.slice(-3)]:[])])]) {
    const raw=await read('https://toy1.weather.com.cn/search?cityname='+encodeURIComponent(term)+'&callback=success_jsonpCallback',512_000);
    const json=/^\s*success_jsonpCallback\((.*)\);?\s*$/s.exec(raw)?.[1];
    if (!json) continue;
    const matches=JSON.parse(json);
    if (!Array.isArray(matches)) continue;
    const ids:string[]=matches.flatMap(row=>{
      const fields=typeof row?.ref==='string'?row.ref.split('~'):[];
      return /^\d{9}$/.test(fields[0]) && strip(fields[2]??'')===term?[fields[0]]:[];
    });
    if (ids.length) return [...new Set(ids)];
  }
  return [];
}

export async function readForecast(req:WeatherRequest,read:ReadText,now:Date,lang:'zh'|'en') {
  const target=new Date(now.getTime()+8*3600_000+req.offset*86400_000).toISOString().slice(0,10);
  const ids=await stationIds(req.place,read);
  if (!ids.length || ids.length>4) return;
  const matches=await Promise.all(ids.map(async id=>{
    const href='https://www.weather.com.cn/weather/'+id+'.shtml';
    const {document}=parseHTML(await read(href,600_000));
    const crumbs=[...document.querySelectorAll('.crumbs a,.crumbs span')].map(el=>el.textContent?.trim()??'').filter(s=>s && !['全国','>','城区'].includes(s));
    const wanted=req.place.replace(/[省市区县]/g,'');
    if (!crumbs.length || !crumbs.some((_,i)=>crumbs.slice(i).map(strip).join('')===wanted)) return;
    const stamp=document.querySelector('#fc_24h_internal_update_time')?.getAttribute('value');
    if (!stamp || !/^\d{10}$/.test(stamp)) return;
    const date=stamp.slice(0,4)+'-'+stamp.slice(4,6)+'-'+stamp.slice(6,8);
    const stampTime=Date.parse(date+'T'+stamp.slice(8,10)+':00:00+08:00');
    if(!Number.isFinite(stampTime) || stampTime>now.getTime()+3600_000)return;
    const offset=(Date.parse(target)-Date.parse(date))/86400_000;
    if (!Number.isInteger(offset) || offset<req.offset || offset>req.offset+1) return;
    const row=document.querySelectorAll('.c7d ul.t > li')[offset];
    if (!row || Number(/^(\d+)日/.exec(row.querySelector('h1')?.textContent?.trim()??'')?.[1])!==Number(target.slice(-2))) return;
    const desc=row.querySelector('.wea')?.textContent?.trim();
    const number=(selector:string)=>/^(-?\d+)(?:℃)?$/.exec(row.querySelector(selector)?.textContent?.trim()??'')?.[1];
    const high=number('.tem span'),low=number('.tem i');
    const directions=[...new Set([...row.querySelectorAll('.win span[title]')].map(el=>el.getAttribute('title')).filter(Boolean))];
    const force=row.querySelector('.win i')?.textContent?.trim();
    if (!desc || !low || (req.wind && (!directions.length || !force))) return;
    const rain=req.rain?(lang==='zh'?(/[雨]/.test(desc)?'，预报有雨':'，预报未列降雨'):(/雨/.test(desc)?', rain forecast':', no rain listed')):'';
    const temp=lang==='zh'?(high?'最高 '+high+'℃':'日间最高温未列出')+'，最低 '+low+'℃':(high?'high '+high+'°C':'daytime high unavailable')+', low '+low+'°C';
    const umbrella=req.umbrella?(lang==='zh'?(/[雨雪]/.test(desc)?'，建议带伞':'，按这份预报可不带雨伞'):(/[雨雪]/.test(desc)?', take an umbrella':', no umbrella indicated by this forecast')):'';
    const wind=req.wind?'，'+directions.join(' / ')+' '+force:'';
    return {answer:req.place+'（'+target+'）'+desc+rain+'，'+temp+wind+umbrella+'。',href,title:'中国天气网 · '+crumbs.join(' / ')};
  }));
  const verified=matches.filter(v=>v!==undefined);
  return verified.length===1?verified[0]:undefined;
}
