import {canonicalCountryNamesByIso2} from '@cuberoot/shared/country-flag';
import {z} from 'zod';

type Field = readonly [id: string, zh: string, en: string, phrase: RegExp];
const rfcFields: Field[] = [
  ['obsoleted_by','被哪些文档取代','Obsoleted by',/被.{0,8}(?:取代|替代|废止)|由.{0,5}取代|obsoleted.by/i],
  ['obsoletes','取代的文档','Obsoletes',/废止|取代|替代|obsoletes/i],
  ['updated_by','后续更新文档','Updated by',/后续更新文档|后来更新|被.{0,6}更新|updated.by/i],
  ['updates','更新的文档','Updates',/更新|updates/i],
  ['title','题名','Title',/标题|题名|文档名|title/i],
  ['authors','署名作者','Authors',/(?:署名)?作者(?:署名|栏)?|authors?/i],
  ['pub_date','发布年月','Published',/发布年月|出版年月|什么时候发布|哪年哪月|出版时间|发布日期|发布时间/i],
  ['page_count','页数','Pages',/几页|多少页|页数/i],
  ['status','当前状态','Current status',/标准状态|当前状态|状态/i],
  ['doi','DOI','DOI',/\bDOI\b/i],
  ['format','格式','Formats',/文档格式|格式/i],
];
const paperFields: Field[] = [
  ['title','题名','Title',/标题|题名|题目/i], ['journal','期刊','Journal',/哪本期刊|期刊全称|期刊名|期刊|刊名/i],
  ['first','第一作者','First author',/排第一的作者|第一作者|首位作者/i],
  ['year','出版年份','Publication year',/出版年份|哪年出版|出版年|年份/i],
  ['volume','卷号','Volume',/卷号/i], ['issue','期号','Issue',/期号/i], ['page','页码','Pages',/页码/i],
  ['publisher','出版机构','Publisher',/出版机构|出版商/i], ['type','文献类型','Work type',/文献类型/i],
];
const prizeFields: Field[] = [
  ['count','获奖者人数或机构数','Number of recipients',/几位|几名|多少名|几人/i],
  ['shares','获奖者及奖金份额','Recipients and prize shares',/份额|占比|各占多少|各占几分之几/i],
  ['winners','获奖者','Recipients',/得主|获奖人|获奖者|哪个组织|给了谁|哪些人|个人和组织|是谁得的|由谁分享|姓名|名字/i],
  ['date','公布日期','Announcement date',/公布日期|正式公布日期|具体哪一天|哪一天|哪天|几号/i],
  ['amount','当年奖金总额','Original prize amount',/奖金总额|奖金金额|奖金是多少|整项奖金|总奖金/i],
];
const categories = [
  ['phy','物理学','Physics'], ['che','化学','Chemistry'], ['med','生理学或医学|医学','Physiology or Medicine'],
  ['lit','文学','Literature'], ['pea','和平','Peace'], ['eco','经济学','Economic Sciences'],
] as const;
const indicators: ReadonlyArray<readonly [string,RegExp,string,string,string,string]> = [
  ['SP.URB.TOTL.IN.ZS',/(?:城镇|城市)人口(?:占总人口的百分比|占比)/,'城镇人口占比','Urban population share','%','%'],
  ['SP.RUR.TOTL.ZS',/(?:农村|乡村)人口(?:占总人口的百分比|占比)/,'农村人口占比','Rural population share','%','%'],
  ['SP.URB.TOTL',/(?:城镇|城市)人口(?:总数|数)?/,'城镇人口','Urban population','人','people'],
  ['SP.RUR.TOTL',/(?:农村|乡村)人口(?:总数|数)?/,'农村人口','Rural population','人','people'],
  ['SP.POP.GROW',/人口年?增长率/,'人口年增长率','Annual population growth','%','%'],
  ['EN.POP.DNST',/人口密度/,'人口密度','Population density','人/平方公里陆地','people/km² of land'],
  ['SP.DYN.LE00.IN',/出生时预期寿命/,'出生时预期寿命','Life expectancy at birth','年','years'],
  ['SP.DYN.TFRT.IN',/总和生育率/,'总和生育率','Total fertility rate','个孩子/妇女','births per woman'],
  ['AG.LND.FRST.ZS',/森林面积占陆地面积|森林覆盖率/,'森林面积占陆地面积比例','Forest area share','%','%'],
  ['AG.LND.TOTL.K2',/陆地面积/,'陆地面积','Land area','平方公里','km²'],
  ['SP.POP.TOTL',/总人口|人口总数|多少人口/,'总人口','Total population','人','people'],
];
const countryLabels = new Intl.DisplayNames('zh-CN',{type:'region'});
const countries = Object.keys(canonicalCountryNamesByIso2()).map(iso => ({
  iso:iso.toUpperCase(), label:countryLabels.of(iso.toUpperCase())!,
})).sort((a,b)=>b.label.length-a.label.length);

type Locator = {source:'rfc';id:string} | {source:'doi';id:string} | {source:'nobel';category:typeof categories[number];year:string;fullName:boolean}
  | {source:'bank';country:typeof countries[number];year:string;indicator:typeof indicators[number]};
export type CatalogRequest = {kind:'catalog'; locator:Locator; fields:Field[]; articleLink?:boolean};

// Consume the subject, field names and ordinary lookup language. Unconsumed
// constraints or a second identifier belong to the general-purpose planner.
const lookupWords = [
  '帮忙 麻烦 想要 请问 请 帮我 给我 能帮我 一下 我想知道 想知道 我在整理 早期 参考文献 引用 文献卡 补齐',
  '补 核对 核查 核实 查阅 查查 查 确定 确认 查到 列出 列全 列 写出 给出 告诉我 资料',
  '公开 原文 原始 正式 官方 索引 记录 显示 统计 登记 收录 字段 条目 数据 完整 当前 如今',
  '当年 颁发 明确 后来 发布 出版 发表 刊登 宣布 公布 颁给 奖金 瑞典克朗 文档 文件 论文 文章',
  '旧 分别 各自 每个人 每位 名字 全名 叫什么 怎么写 怎么填 怎样填写 该填 哪家 哪份 哪些 哪个 什么',
  '多少 哪 谁 怎么 怎样 人数 名单 共享 分享 空的也说一下 以 来源 口径 百分比 每平方公里陆地 平方公里 单位',
  '总数 人口 编号 英文 并 以及 还是 和 与 又 及 再 它 时 按 用 为准',
  '为 报 会 要 能 可 有 在 到 登 填 给 拿到 发 这 的 吗',
  '呢 几 年 人 还 也 各 由 了 是 想 一共 总共 共 属于 我 从',
  '书目 下载 对应 相关 该 把',
].join(' ').split(' ').sort((a,b)=>b.length-a.length);
const filler = new RegExp('[\\s，、,。；;？?！!：:“”「」《》（）()]+|' + lookupWords.join('|'),'g');
function selected(text:string, fields:Field[]) {
  const found:Field[]=[];
  for(const field of fields){
    const re=new RegExp(field[3].source,'gi');
    if(re.test(text)){found.push(field);text=text.replace(re,' ');}
  }
  if(!found.length || text.replace(filler,'').trim())return;
  return found;
}

export function catalogRequest(question:string):CatalogRequest|undefined {
  const rfc=question.match(/\bRFC[ -]?(\d{1,5})\b/i);
  if(rfc){
    const subject=question.replace(rfc[0],'').replace(/(?:给我|给)(?=\s*(?:RFC\s*Editor\s*)?(?:原文)?(?:链接|网址|地址))/gi,'')
      .replace(/(?:RFC\s*Editor\s*)?(?:原文)?(?:链接|网址|地址)/gi,'')
      .replace(/哪个数据格式的标准|(?:规定|定义)了什么数据格式/g,'标题');
    const fields=selected(subject.replace(/\b(?:RFC|TCP)\b/gi,''),rfcFields);
    if(fields)return {kind:'catalog',locator:{source:'rfc',id:rfc[1]},fields, ...(/链接|网址|地址/.test(question) ? {articleLink:true} : {})};
    return;
  }
  const doi=question.match(/\b10\.\d{4,9}\/[a-z0-9._;():/-]*[a-z0-9]/i);
  if(doi){
    const fields=selected(question.replace(doi[0],'').replace(/\b(?:DOI|Crossref)\b/gi,''),paperFields);
    if(fields)return {kind:'catalog',locator:{source:'doi',id:doi[0]},fields};
    return;
  }
  const year=question.match(/\b(?:18|19|20)\d\d\s*年/);
  if(!year)return;
  const y=year[0].slice(0,4);
  const rest=question.replace(year[0],'');
  if(question.includes('诺贝尔')){
    for(const category of categories){
      const subject=new RegExp('诺贝尔(?:'+category[1]+')奖');
      if(!subject.test(rest))continue;
      const fields=selected(rest.replace(subject,''),prizeFields);
      if(fields)return {kind:'catalog',locator:{source:'nobel',category,year:y,fullName:question.includes('全名')},fields};
    }
  }
  if(/世界银行|世行/.test(rest)){
    const country=countries.find(c=>rest.includes(c.label));
    if(!country)return;
    for(const indicator of indicators){
      if(!indicator[1].test(rest))continue;
      if(!rest.replace(/世界银行|世行/g,'').replace(country.label,'').replace(indicator[1],'').replace(filler,'').trim())
        return {kind:'catalog',locator:{source:'bank',country,year:y,indicator},fields:[]};
      return;
    }
  }
}

const prizeSchema = z.array(z.object({
  awardYear:z.string(),category:z.object({en:z.string()}),dateAwarded:z.string().optional(),prizeAmount:z.number().optional(),
  laureates:z.array(z.object({
    knownName:z.object({en:z.string()}).optional(),fullName:z.object({en:z.string()}).optional(),
    orgName:z.object({en:z.string()}).optional(),portion:z.string().optional(),
  })).optional(),
})).length(1);
const workSchema = z.object({status:z.literal('ok'),message:z.object({
  DOI:z.string(),title:z.array(z.string()).optional(),'container-title':z.array(z.string()).optional(),
  author:z.array(z.object({given:z.string().optional(),family:z.string().optional(),name:z.string().optional()})).optional(),
  published:z.object({'date-parts':z.array(z.array(z.number()))}).optional(),
  volume:z.string().optional(),issue:z.string().optional(),page:z.string().optional(),publisher:z.string().optional(),type:z.string().optional(),
})});
type Values = Record<string,unknown>;
type ReadText = (href:string, limit:number, attemptMs?:number)=>Promise<string>;
export async function readCatalog(req:CatalogRequest,read:ReadText,lang:'zh'|'en'){
  const loc=req.locator, zh=lang==='zh';
  let href:string,title:string, values:Values;
  if(loc.source==='bank'){
    const {country,year,indicator}=loc;
    href='https://api.worldbank.org/v2/country/'+country.iso+'/indicator/'+indicator[0]+'?format=json&per_page=100';
    // The same WDI series can answer another year without a second request.
    const data=JSON.parse(await read(href,120_000)), rows=data?.[1];
    if(String(data?.[0]?.sourceid)!=='2' || !Array.isArray(rows))return;
    const matches=rows.filter(row=>row?.country?.id===country.iso && row.date===year && row.indicator?.id===indicator[0]);
    const row=matches[0];
    if(matches.length!==1 || !Number.isFinite(row.value))return;
    title='World Bank · '+row.indicator.value;
    return {href,title,answer:(zh?country.label:row.country.value)+' '+year+' · '+indicator[zh?2:3]+' '+row.value+' '+indicator[zh?4:5]};
  }
  if(loc.source==='rfc'){
    title='RFC '+loc.id;
    href='https://www.rfc-editor.org/rfc/rfc'+loc.id+'.json';
    const datatrackerHasFields=req.fields.every(([field])=>field==='title' || field==='page_count');
    try {
      values=JSON.parse(await read(href,80_000,datatrackerHasFields ? 3000 : undefined));
      if(values?.doc_id!=='RFC'+loc.id)return;
    } catch(error) {
      if(!datatrackerHasFields)throw error;
      href='https://datatracker.ietf.org/api/v1/doc/document/rfc'+loc.id+'/?format=json';
      const record=JSON.parse(await read(href,80_000));
      if(record?.name!=='rfc'+loc.id || String(record.rfc_number)!==loc.id)return;
      values={title:record.title,page_count:record.pages};
    }
  }else if(loc.source==='doi'){
    title='Crossref · '+loc.id;
    href='https://api.crossref.org/works/'+encodeURIComponent(loc.id);
    const record=workSchema.parse(JSON.parse(await read(href,2_000_000))).message;
    if(record.DOI.toLowerCase()!==loc.id.toLowerCase())return;
    const author=record.author?.[0];
    values={...record,title:record.title?.[0],journal:record['container-title']?.[0],year:record.published?.['date-parts'][0]?.[0],
      first:author?.name || [author?.given,author?.family].filter(Boolean).join(' ')};
  }else{
    const {category,year}=loc;
    href='https://api.nobelprize.org/2.1/nobelPrize/'+category[0]+'/'+year;
    const [record]=prizeSchema.parse(JSON.parse(await read(href,120_000)));
    if(record.awardYear!==year || record.category.en!==category[2])return;
    title='Nobel Prize · '+year+' · '+category[2];
    const winners=record.laureates;
    const names=winners?.map(p=>(loc.fullName?p.fullName?.en:undefined) ?? p.knownName?.en ?? p.orgName?.en ?? p.fullName?.en);
    values={winners:names,count:winners?.length,date:record.dateAwarded,amount:record.prizeAmount===undefined?undefined:record.prizeAmount+(zh?' 瑞典克朗':' SEK'),
      shares:winners?.map((p,i)=>names?.[i] && p.portion ? names[i]+' ('+p.portion+')':undefined)};
  }
  const lines:string[]=[];
  for(const [id,cn,en] of req.fields){
    if(id==='winners' && req.fields.some(field=>field[0]==='shares'))continue;
    const v=values[id];
    if(Array.isArray(v) && v.every(item=>typeof item==='string' && item.trim())){
      lines.push((zh?cn:en)+' · '+(v.join(zh?'、':', ') || (zh?'无':'None')));
    }else if(typeof v==='string' && v.trim() || typeof v==='number' && Number.isFinite(v)){
      lines.push((zh?cn:en)+' · '+v);
    }else return;
  }
  return {answer:title+'\n'+lines.join('\n'),title,href};
}
