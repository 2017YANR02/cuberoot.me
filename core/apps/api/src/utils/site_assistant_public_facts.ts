import {startAssistantPhase} from './site_assistant_monitor.js';
import {createHash} from 'node:crypto';
import type {AssistantAnswer} from '@cuberoot/shared/site-assistant';
import {forecastRequest,readForecast,type WeatherRequest} from './site_assistant_weather.js';

import {catalogRequest,readCatalog,type CatalogRequest} from './site_assistant_reference_catalog.js';

type RegistryRequest={kind:'npm'|'pypi'; name:string;license:boolean;runtime:boolean};
type HolidayRequest={kind:'holidays';area:string;year:number;month:number};
type Request=WeatherRequest|RegistryRequest|HolidayRequest|CatalogRequest;
type Fact={answer:string;title:string;href:string};

export function publicFactRequest(question:string):Request|undefined {
  if (process.env.SITE_ASSISTANT_WEB_ENABLED==='0' || question.length>220 || /[\n@][^\s]*@|https?:|密码|令牌|不要联网|不(?:用|要)查|without (?:the )?internet/i.test(question)) return;
  const registry=/\bnpm\b/i.test(question)?'npm':/\bpypi\b/i.test(question)?'pypi':undefined;
  if (registry) {
    if (!/版本|版号|latest|最新版|许可证|license|version/i.test(question) || /历史|之前|上一|漏洞|更新了|举例|安装命令|区别|比较|推荐|是否支持|能否|能不能|\d+\.\d+/.test(question)) return;
    const tokens=question.match(/(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*/gi)??[];
    const names=tokens.filter(t=>!/^(?:npm|pypi|python|node|node\.js|latest|license|version)$/i.test(t));
    if(names.length!==1 || names[0].length>150 || registry==='pypi' && names[0].includes('/')) return;
    const rest=question.replace(names[0],'').replace(/(?:麻烦|请问|请|帮我|能否|想知道|查查)/g,'').replace(/npm|pypi|latest|license|python|node(?:\.js)?/gi,'');
    if(!/^(?:上|从|的|现在|是|哪一版|当前|版|版本|标签|号|目前|查一下|查下|查|包|帮我|确认|最新|发布|和|许可证|分别|什么|多少|去|核对|顺便|告诉我|它|想装|在|要求|范围|以及|对|有|吗|[，、,。？?\s])+$/u.test(rest)) return;
    return {kind:registry,name:names[0].toLowerCase(),license:/licen[cs]e|许可证/i.test(question),runtime:registry==='pypi'?/要求|范围|requires.python/i.test(question):/node/i.test(question)};
  }
  if (/银行假日|bank holidays?/i.test(question)) {
    const areas=[['苏格兰|scotland','scotland'],['英格兰和威尔士|england and wales','england-and-wales'],['北爱尔兰|northern ireland','northern-ireland']].filter(([pattern])=>new RegExp(pattern,'i').test(question));
    const dates=[...question.matchAll(/\b(20\d{2})\s*年\s*(1[0-2]|0?[1-9])\s*月/g)];
    if(!/日期|几天|哪几|哪些|列表|列出|list|dates/i.test(question) || /只给|只要|仅给|再算|合计|有几个|还有多少|下一个|最后一个|航班|机票|商店|地铁|多少天|请假/.test(question))return;
    if(areas.length!==1 || dates.length!==1 || /工资|补休|学校|工作日|比较|为什么|[月到至]\s*\d+\s*[月日号]|周[一二三四五六日]/.test(question)) return;
    return {kind:'holidays',area:areas[0][1],year:Number(dates[0][1]),month:Number(dates[0][2])};
  }
  return forecastRequest(question) ?? catalogRequest(question);
}

// Only constructed provider URLs reach this reader. Never follow redirects or send account credentials.
const smallResponses=new WeakMap<typeof fetch,Map<string,{text:string;until:number}>>();
// Crossref's public pool advertises one concurrent request. Transfer the slot
// to the oldest live waiter. Cache hits never enter the queue.
let crossrefBusy=false;
const crossrefWaiters=new Set<()=>void>();
async function acquireCrossref(signal:AbortSignal) {
  signal.throwIfAborted();
  if(!crossrefBusy){crossrefBusy=true;return;}
  await new Promise<void>((resolve,reject)=>{
    const enter=()=>{signal.removeEventListener('abort',cancel);resolve();};
    const cancel=()=>{crossrefWaiters.delete(enter);reject(signal.reason);};
    crossrefWaiters.add(enter);
    signal.addEventListener('abort',cancel,{once:true});
  });
}
function releaseCrossref() {
  const next=crossrefWaiters.values().next().value;
  if(next){crossrefWaiters.delete(next);next();}
  else crossrefBusy=false;
}
function originalReader(fetcher:typeof fetch,signal:AbortSignal) {
  const cache=smallResponses.get(fetcher) ?? new Map<string,{text:string;until:number}>();
  smallResponses.set(fetcher,cache);
  return async(url:string,limit=1_000_000,attemptMs?:number)=>{
    signal.throwIfAborted();
    const hit=cache.get(url);
    if(hit && hit.until>Date.now())return hit.text;
    const serial=new URL(url).hostname==='api.crossref.org';
    const end=startAssistantPhase('source');
    if(serial)await acquireCrossref(signal).catch(error=>{end?.();throw error;});
    try {
      const queuedHit=serial && cache.get(url);
      if(queuedHit && queuedHit.until>Date.now())return queuedHit.text;
      return await load(url,limit,attemptMs ? AbortSignal.any([signal,AbortSignal.timeout(attemptMs)]) : signal);
    }finally{end?.();if(serial)releaseCrossref();}
  };
  async function load(url:string,limit:number,signal:AbortSignal) {
    const response=await fetcher(url,{signal,credentials:'omit',redirect:'error'});
    if(!response.ok || !response.body){await response.body?.cancel();throw new Error('source unavailable');}
    const stream=response.body.getReader(),decoder=new TextDecoder();let size=0,text='';
    try {
      for(;;){
        const {done,value}=await stream.read();if(done)break;
        size+=value.length;if(size>limit){await stream.cancel();throw new Error('source too large');}
        text+=decoder.decode(value,{stream:true});
      }
      text+=decoder.decode();
    }finally{stream.releaseLock();}
    if(size<=200_000){if(cache.size>=32)cache.delete(cache.keys().next().value!);cache.set(url,{text,until:Date.now()+60_000});}
    return text;
  }
}
type Read=ReturnType<typeof originalReader>;

async function registryFact(req:RegistryRequest,read:Read,lang:'zh'|'en'):Promise<Fact|undefined>{
  const npm=req.kind==='npm',name=encodeURIComponent(req.name);
  const href=npm?'https://registry.npmjs.org/'+name+'/latest':'https://pypi.org/pypi/'+name+'/json';
  const json=JSON.parse(await read(href,npm?512_000:12_000_000));
  const info=npm?json:json.info;
  const normalize=(s:string)=>npm?s.toLowerCase():s.toLowerCase().replace(/[-_.]+/g,'-');
  if(typeof info?.name!=='string' || normalize(info.name)!==normalize(req.name) || typeof info.version!=='string' || !/^[a-z0-9][a-z0-9.+!_-]{0,100}$/i.test(info.version))return;
  const fields=[info.name+' '+info.version];
  if(req.license){
    const license=npm?info.license:info.license_expression;
    if(typeof license!=='string'|| !license.trim() || license.length>160)return;
    fields.push((lang==='zh'?'许可证 ':'License ')+license);
  }
  if(req.runtime){
    const range=npm?info.engines?.node:info.requires_python;
    if(typeof range!=='string'||!range.trim()||range.length>160)return;
    fields.push((npm?'Node.js ':'Python ')+range);
  }
  return {answer:fields.join(' '),title:(npm?'npm':'PyPI')+' '+info.name,href};
}

async function holidayFact(req:HolidayRequest,read:Read,lang:'zh'|'en'):Promise<Fact|undefined> {
  const href='https://www.gov.uk/bank-holidays.json';
  const entries=JSON.parse(await read(href))[req.area];
  if(entries?.division!==req.area || !Array.isArray(entries.events))return;
  const events=entries.events as {date:string;title:string}[];
  if(!events.every(e=>typeof e?.title==='string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date)) ||
    !events.some(e=>e.date.startsWith(req.year+'-')))return;
  const month=req.year+'-'+String(req.month).padStart(2,'0');
  const items=events.filter(e=>e.date.startsWith(month+'-')).map(e=>e.date+' '+e.title);
  const label:Record<string,string>={'northern-ireland':'北爱尔兰','england-and-wales':'英格兰和威尔士',scotland:'苏格兰'};
  return {answer:(lang==='zh'?label[req.area]:req.area)+' '+month+'\n'+(items.join('\n') || (lang==='zh'?'该月没有银行假日。':'No bank holidays this month.')),title:'GOV.UK Bank holidays',href};
}

export async function answerPublicFact(req:Request,lang:'zh'|'en',fetcher:typeof fetch,signal:AbortSignal,now=new Date()):Promise<AssistantAnswer|undefined>{
  const timeout=req.kind==='catalog' && (req.locator.source==='bank' || req.locator.source==='doi') ? 15_000 : 6500;
  const deadline=AbortSignal.any([signal,AbortSignal.timeout(timeout)]);
  const read=originalReader(fetcher,deadline);
  try{
    const fact=req.kind==='catalog'?await readCatalog(req,read,lang):req.kind==='weather'?await readForecast(req,read,now,lang):req.kind==='holidays'?await holidayFact(req,read,lang):await registryFact(req,read,lang);
    if(fact){
      const id='public-fact:'+createHash('sha256').update(fact.href).digest('hex').slice(0,20);
      if(req.kind==='catalog' && req.locator.source==='rfc' && req.articleLink) {
        const article={id:'rfc:'+req.locator.id,title:'RFC '+req.locator.id,href:'https://www.rfc-editor.org/rfc/rfc'+req.locator.id,read:false};
        return {answer:fact.answer+' [['+article.id+']]',sources:[article,{id,title:fact.title,href:fact.href,read:true}]};
      }
      return {answer:fact.answer+' [['+id+']]',sources:[{id,title:fact.title,href:fact.href,read:true}]};
    }
  }catch{signal.throwIfAborted();}
  if(req.kind==='catalog'){
    const provider={bank:'World Bank',nobel:'Nobel Prize',doi:'Crossref',rfc:'RFC Editor'}[req.locator.source];
    return {answer:lang==='zh'?'本次未能从 '+provider+' 核实所问条目的全部字段。':'I could not verify every requested field with '+provider+'.',sources:[]};
  }
  // A missing field or unresolved place can still be answered by the regular search planner.
}
