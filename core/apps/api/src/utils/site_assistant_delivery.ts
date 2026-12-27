import {isAssistantAlgorithms, isAssistantSourceHref, type AssistantAnswer, type AssistantArtifact, type AssistantTable} from '@cuberoot/shared/site-assistant';

const stripCitations=(text:string)=>text.replace(/\[\[[^\]\n]+\]\]/g,'').trim();
const bareNumber=/(?:只|仅)(?:返回|回|写|报|给|发|输出|要)(?:一个)?(?:数字|数值)|\b(?:number only|only (?:the )?(?:new |updated |final )?number)\b/i;

// Only a positive, terminal format request is a hard constraint. Never
// interpret a quoted instruction or the shape of an input as an output rule.
export function strictOutput(question:string){
  const q=question.normalize('NFKC').trim();
  if(/不要|不必|不用|不想|不能|无需|不可|并且|(?:再|并|同时)给|如果|或者|每(?:次|人|组)|分别|两项|两个|[“”"「」\n]|\b(?:not|don't|unless)\b/i.test(q))return;
  if(/(?:^|[,。!?\s])(?:只给|只要|仅给)?数字(?:就行|即可)[。.!?]?$/.test(q) ||
      /(?:只给|只要|仅给)(?:时速|速度|用时|时间|长度|距离|结果|答案)的?数值[。.!?]?$/.test(q))
    return {pattern:/^[+-]?\d+(?:\.\d+)?$/,instruction:'Only one number. No unit, explanation or punctuation.'};
  if(/(?:仅|只)(?:给|写|留|要|返回|输出|报|发)(?:一个)?(?:有符号|带正负号的?|带符号的?)数(?:值|字)?[。.!?]?$/.test(q))
    return {pattern:/^(?:[+-]\d+(?:\.\d+)?|0)$/,instruction:'Only one number with an explicit + or - sign. Zero may be unsigned.'};
  const normalized=q.replace(/,给(最简分数|整数|纯数字|四位年份)(?=就行|即可)/,',只给$1');
  const end=/(?:仅|只)(?:给|写|留|要|返回|输出|报|发)(?:我)?(?:一个)?(整数|最简分数|纯数字|四位年份)(?:就行|即可)?[。.!?]?$/u.exec(normalized);
  if(!end)return;
  switch(end[1]){
    case '整数':return {pattern:/^[+-]?\d+$/,instruction:'Return only one signed or unsigned integer.'};
    case '四位年份':return {pattern:/^\d{4}$/,instruction:'Return the four digits of the year only.'};
    case '最简分数':return {fraction:true,pattern:/^-?\d+\/[1-9]\d*$|^-?\d+$/,instruction:'Give just the reduced fraction in plain a/b format or an integer if exact.'};
    case '纯数字':return {pattern:/^[+-]?\d+(?:\.\d+)?$/,instruction:'Return the number only without units or markdown.'};
  }
}

export function scalar(question:string,answer:string) {
  const output=strictOutput(question);
  if(output?.fraction){
    const parts=/^(-?\d{1,100})\/([1-9]\d{0,99})$/.exec(stripCitations(answer));
    if(parts){
      const numerator=BigInt(parts[1]),denominator=BigInt(parts[2]);
      let a=numerator<0n?-numerator:numerator,b=denominator;
      while(b)[a,b]=[b,a%b];
      return String(numerator/a)+(a===denominator?'':'/'+String(denominator/a));
    }
  }
  if((!bareNumber.test(question) && !output) || /(?:不要|别|不能|不能够|不想|不应|不准|请勿|不可)\s*(?:只|仅)|do not|don't|not only/i.test(question) || /单位|百分号|正负号|%|[+-]号/.test(question.replace(/不要单位/g,'')))return;
  // Strip decorations only from an unambiguous scalar. Never guess which
  // of several numbers is the result, or strip a scope or an uncertainty.
  return /^(?:答案|结果|总计|共|合计|总数|the (?:result|answer))?\s*(?:是|为|is|[:：=])?\s*[*_]*(\+?\d+(?:\.\d+)?|-\d+(?:\.\d+)?)[*_]*\s*(?:秒|把|人|场|次|轮|个|个百分点|seconds?)?[。.]?$/i.exec(stripCitations(answer))?.[1];
}

// Restrict list checks to explicitly counted deliverables, not examples
// in quoted text, time allocations, questions about the data or list edits.
const counts:Record<string,number>={一:1,两:2,二:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
function currentListSize(question:string) {
  const text=question.normalize('NFKC').replace(/“[^”]*”|「[^」]*」|"[^"]*"|`[^`]*`/g,'');
  if(/至少|最多|不超过|大约|左右|每(?:个|项|人)|各(?:给|列)|任选|其中|一段|一句|不分行|表格|不编号|不要编号|不要序号|不用编号|不列点|翻译|(?:不要|不用|别|无需|不必|禁止)\s*(?:再)?(?:给|列|提供|推荐|写)|\b(?:at (?:least|most)|about|up to|each|translate|do not|don't|one paragraph|no numbering)\b/i.test(text))return;
  if(/^(?:请)?(?:保留|解释|修改|选|删|去掉)|\b(?:keep|select|remove|edit) (?:item|the)\b/i.test(text))return;
  if((text.match(/(?:\d+|[一两二三四五六七八九十]+)\s*[个条点项种]/g)?.length??0)>1)return;
  const matches=[...text.matchAll(/(?:(?<!交)给(?:我|出|(?:新生|新手|初学者|同学|学生|家长|读者|孩子)们?)?|列(?:举|出)?|提供|推荐|写(?:出)?|(?<!不)(?:想要|需要)|^来)\s*([两二三四五六七八九十2-9]|10)\s*[个条点项种](?:[^。，；？\n]{0,14}?)(?:建议|办法|方法|练法|理由|方案|例子|注意事项|优点|缺点|步骤)|\b(?:give|list|suggest|provide)\s+(?:me )?(two|three|four|five|six|seven|eight|nine|ten|[2-9]|10)\s+(?:\w+\s+){0,2}(?:tips|suggestions|reasons|examples|ways|steps)\b/gi)];
  if(!matches.length && /(?:条数|数量|项数)(?:保持)?不变|same number of (?:items|tips|steps)/i.test(text))return 'retain';
  if(matches.length!==1)return;
  const count=(matches[0][1]??matches[0][2]).toLowerCase();
  return counts[count]??Number(count);
}

export function requestedListSize(question:string,previous:readonly string[]=[]){
  let count=currentListSize(question);
  // Only cross a turn that explicitly retained the item count.
  for(let i=previous.length-1;count==='retain' && i>=0;i--)count=currentListSize(previous[i]);
  return typeof count==='number'?count:undefined;
}

// The same boundaries must be used both for checking a draft and for
// selecting a previous item. Keep the original spelling for the next turn.
const marker=/^([ \t]*)(?:\*\*)?(?:[(（]?([0-9０-９]{1,2}|[一二三四五六七八九十])(?:[.．](?![0-9０-９])|[)）、])|[-*+][ \t]+)[ \t]*/m;
export function checkedListItems(size:number,answer:string){
  const text=answer.replace(/\[\[[^\]\n]+\]\]/g,'');
  const markers=[...text.matchAll(new RegExp(marker,'gm'))];
  const depth=markers.reduce((min,m)=>Math.min(min,m[1].length),Infinity);
  const items=markers.filter(m=>m[1].length===depth);
  const lines=items.length
    ? items.map((m,i)=>text.slice(m.index+m[0].length,items[i+1]?.index).trim())
    : text.split(/\n/).map(line=>line.trim()).filter(Boolean);
  if(lines.length!==size)return;
  const seen=new Set<string>();
  for(const [i,line] of lines.entries()){
    const ordinal=items[i]?.[2]?.normalize('NFKC');
    if(ordinal && (counts[ordinal]??Number(ordinal))!==i+1)return;
    // Preserve internal punctuation, signs and case-sensitive notation.
    const value=line.normalize('NFKC').replace(/[*_`]/g,'').trim().replace(/[。.!！?？；;，,]+$/,'').replace(/\s+/g,' ');
    if(!/[\p{L}\p{N}]/u.test(value) || seen.has(value))return;
    seen.add(value);
  }
  return lines;
}

export function listIssue(size:number|undefined,answer:string,checkPlainLines=false) {
  // General replies may use prose. Focused writers are asked for one item per line.
  if(size && (checkPlainLines || marker.test(answer)) && !checkedListItems(size,answer))return 'list_incomplete';
}

const safeHref=(url:string|null)=>typeof url==='string' && isAssistantSourceHref(url);
function alignTable(table:AssistantTable,issue:(code:string)=>void) {
  const {columns,rows}=table;
  if(!rows.length)return;
  if(!columns.length || rows.some(row=>row.length!==columns.length)){
    issue('table_width');
    return;
  }
  const clean={...table};
  // Never shift a link, flag or label onto another result when a row is missing.
  if(clean.links && (clean.links.length!==rows.length || !clean.links.every(safeHref))) {
    delete clean.links;
    issue('table_row_links');
  }
  if(clean.cellLinks) {
    if(clean.cellLinks.length!==rows.length || clean.cellLinks.some(row=>row.length!==columns.length)){
      delete clean.cellLinks;
      issue('table_cell_alignment');
    } else clean.cellLinks=clean.cellLinks.map(row=>row.map(link=>{
      if(link===null || safeHref(link))return link;
      issue('table_cell_link');
      return null;
    }));
  }
  if(clean.titleHref && !safeHref(clean.titleHref)){delete clean.titleHref;issue('table_title_link');}
  if(clean.columnKinds && clean.columnKinds.length!==columns.length){delete clean.columnKinds;issue('table_columns');}
  if(clean.personCountries && clean.personCountries.length!==rows.length){delete clean.personCountries;issue('table_regions');}
  return clean;
}

// Compare only tables with the same ordered data. A more complete table
// can replace a sparse one, but never splice identities from separate sources.
function coversTable(full:AssistantTable,partial:AssistantTable) {
  return (!partial.titleHref || full.titleHref===partial.titleHref) &&
    (!partial.links || partial.links.every((link,i)=>link===full.links?.[i])) &&
    (!partial.columnKinds || partial.columnKinds.every((kind,i)=>kind===full.columnKinds?.[i])) &&
    (!partial.personCountries || partial.personCountries.every((country,i)=>!country || country===full.personCountries?.[i])) &&
    (!partial.cellLinks || partial.cellLinks.every((row,i)=>row.every((link,j)=>!link || link===full.cellLinks?.[i]?.[j])));
}

/** Final boundary shared by deterministic routes and model-generated replies.
 * Keep the delivered result and the next turn's context identical. */
// Only remove a redundant title when the two requested items already
// occupy two complete clauses. Never edit a quoted title or lose its topic.
export function noticeRows(request:string,draft:string){
  if(!/(?:两|2)行/.test(request) || !/第(?:二|2)行(?:只|仅)/.test(request) ||
      /标题|题目|抬头|保留原|第一行写|照抄|原样|翻译|逐字/.test(request))return draft;
  const rows=draft.trim().split(/\n+/);
  const title=/^(?:通知|公告|通告|(?:[一-龥]{0,6}?(?:停课|活动|停运|闭馆))通知)[：:]?$/.test(rows[0].trim());
  if(!title||rows.length<2||rows.length>3)return draft;
  const facts=rows.length===3?rows.slice(1):/^([^。！？]+[。！？])\s*([^。！？]+[。！？]?)$/.exec(rows[1])?.slice(1);
  if(!facts)return draft;
  const topic=rows[0].trim().replace(/(?:通知|公告|通告)[：:]?$/,'');
  if(topic && !facts.join('').includes(topic))return facts[0].startsWith(rows[0])?draft:rows[0]+'　'+facts.join('\n');
  return facts.join('\n');
}

export function checkedDelivery(question:string,result:AssistantAnswer,issue:(code:string)=>void):AssistantAnswer {
  const answer=result.clarificationOptions?.length || result.actions?.length || (result.artifacts?.length && !strictOutput(question)) ? undefined : scalar(question,result.answer);
  if(answer!==undefined && (strictOutput(question)?.pattern.test(answer)??true))return {answer,sources:[]};
  const checked={...result};
  // A direct action cannot override an explicit link-only instruction.
  if(checked.navigation==='open' && /(?:别|不要|不用|不必|无需|不想)(?:帮我|替我)?(?:直接|自动)?(?:打开|跳转?|进入)|仅(?:发|给|提供)(?:入口|链接)|\b(?:do not|don't) (?:auto[- ]?)?open\b/i.test(question))
    checked.navigation='link';
  if(!result.actions?.length && !result.clarificationOptions?.length && !result.artifacts?.length)checked.answer=noticeRows(question,result.answer);
  if(result.artifacts?.length){
    const seen=new Set<string>(),artifacts:(AssistantArtifact|undefined)[]=[];
    const tables=new Map<string,Map<number,AssistantTable>>();
    for(const raw of result.artifacts){
      const artifact=raw.kind==='table'?alignTable(raw,issue):raw;
      if(!artifact)continue;
      if(artifact.kind==='algorithms' && !isAssistantAlgorithms(artifact)){issue('invalid_formula_card');continue;}
      if(artifact.kind==='table'){
        const key=JSON.stringify([artifact.title,artifact.columns,artifact.rows]);
        const variants=tables.get(key)??new Map<number,AssistantTable>();
        if([...variants.values()].some(t=>coversTable(t,artifact)))continue;
        let position=artifacts.length;
        for(const [i,t] of variants){
          if(!coversTable(artifact,t))continue;
          position=Math.min(position,i);
          variants.delete(i);
          artifacts[i]=undefined;
        }
        artifacts[position]=artifact;
        variants.set(position,artifact);
        tables.set(key,variants);
        continue;
      }
      const key=JSON.stringify(artifact);
      if(!seen.has(key))artifacts.push(artifact);
      seen.add(key);
    }
    checked.artifacts=artifacts.filter(a=>a!==undefined);
  }
  if(result.actions?.length){
    const seen=new Set<string>();
    checked.actions=result.actions.filter(action=>{
      // Two named replays may intentionally resolve to the same move sequence.
      if(seen.has(action.id))return false;
      seen.add(action.id);
      return true;
    });
  }
  if(checked.navigation && !checked.actions?.length){delete checked.navigation;issue('missing_destination');}
  if(checked.navigation==='open' && checked.actions?.length!==1)checked.navigation='choose';
  return checked;
}

// Internal clock offsets are useful in schedule arithmetic. A final notice
// should contain only the user-facing time, regardless of which writer ran.
export function noticeTimes(answer:string,requests:string[]){
  if(!/零时|零点|午夜/.test(answer))return answer;
  const material=requests.join(' ');
  if(!/启事|提醒|通知|公告|告示/.test(material) || /零时|零点|午夜|换算|照抄|原样|解释|翻译|逐字/.test(material))return answer;
  return answer.replace(/([01]?\d|2[0-3]):([0-5]\d)（(?:零时|零点|午夜)起第(\d{1,4})分钟）/g,
    (raw,h,m,t)=>Number(h)*60+Number(m)===Number(t)?h+':'+m:raw);
}
