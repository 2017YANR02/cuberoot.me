import {binaryRateProof,outcomeRateProof} from './site_assistant_observed_rate.js';
export {outcomeRateProof} from './site_assistant_observed_rate.js';
import {premiseScope} from './site_assistant_premise_scope.js';
import {invertAlg} from '@cuberoot/shared/recon/cube3';
import {committedHistory} from './site_assistant_response_scope.js';
import {renderTarget} from './site_assistant_practice_series.js';
import type {AssistantMessage} from '@cuberoot/shared/site-assistant';

// Only bind a complete, single-source operation. Unknown edits, mixed
// formats or extra operands defer to the ordinary reader.
const numeric=/\d+(?:\.\d+)?/g;
const names=/([一-龥]{1,4})(\d+(?:\.\d{1,2})?)秒/g;
const moves=/(?<![a-zA-Z0-9'])(?:[URFDLB](?:2'?|')?\s+){1,39}[URFDLB](?:2'?|')?(?![a-zA-Z0-9'])/g;
function reduction(rows:string[]){
  const [first,...updates]=rows;
  const last=updates.at(-1)!;
  // Recompute the competition rank from the updated table. Ties do
  // not change how many scores are strictly ahead of the requested row.
  if(/从小到大|升序|从大到小|降序/.test(first) && /并列跳|跳名次/.test(first)){
    const entries=[...first.matchAll(/([甲乙丙丁戊己庚辛壬癸])([0-9]+(?:\.[0-9]+)?)/g)];
    const values=new Map(entries.map(m=>[m[1],Number(m[2])]));
    const target=/([甲乙丙丁戊己庚辛壬癸])排第几[?？]?$/.exec(last);
    if(target && entries.length===values.size && values.size>=2 && first.match(numeric)?.length===values.size &&
       updates.slice(0,-1).every(q=>/谁|哪|第几/.test(q)&&!/更正|换|改|若|假|\d/.test(q))){
      const edit=/^(?:假如|如果|若|假设)?([甲乙丙丁戊己庚辛壬癸])改[成为](\d+(?:\.\d+)?)[，,]$/.exec(last.slice(0,target.index));
      if(edit && values.has(edit[1]) && values.has(target[1])){
        values.set(edit[1],Number(edit[2]));
        const asc=/从小到大|升序/.test(first),value=values.get(target[1])!;
        const ahead=[...values.values()].filter(v=>asc?v<value:v>value).length;
        return {answer:target[1]+'排第'+(ahead+1)+'名。',state:{values:Object.fromEntries(values),asc,ahead}};
      }
    }
  }
  const series=first.match(/(?:\d+(?:\.\d{1,2})?|DNF)(?:、(?:\d+(?:\.\d{1,2})?|DNF)){2,}/i)?.[0];
  if(series && updates.length===1 && /秒/.test(first) && !/毫秒|分[钟秒]|小时|单位|换算|再算|并给|以及/.test(first+last)){
    const values=series.split('、').map(x=>/^dnf$/i.test(x)?null:Number(x));
    const bound=/严格(?:低于|小于|sub)\s*(\d+(?:\.\d{1,2})?)/i.exec(first);
    const width=/连续([一二两三四五六七八九十]|\d+)把/.exec(last);
    if(bound && width && /允许重叠|可重叠/.test(last) && !/不允许|不可|不算|不计|不打断|跳过|明细|起止|起点|各段|哪些|列出|分别|改|换/.test(first+last) &&
       /窗口|一窗/.test(last) && /几|多少|总数/.test(last) &&
       !/\d/.test(first.replace(series,'').replace(bound[0],'')+last.replace(width[0],''))){
      const size=Number(width[1])||'〇一二三四五六七八九十'.indexOf(width[1].replace('两','二'));
      const times=values.map(v=>v===null?null:Math.round(v*100));
      const limit=Math.round(Number(bound[1])*100);
      if(size>0 && size<=500 && times.every(v=>v===null||v>0) && limit>0){
        const {answer}=renderTarget({kind:'practice-target',times,width:size,limit,inclusive:false,metric:'windows'});
        return {answer,state:{times,width:size,limit,unit:'centisecond',inclusive:false}};
      }
    }
    const change=/^(?:把|将)?(\d+(?:\.\d+)?)改(?:为|成)(\d+(?:\.\d+)?)/.exec(last);
    if(change && /中位数/.test(first)&&/中位数/.test(last)&&/一样|相同|变化|不变/.test(last)&&
       !/去掉|删除|不算|剔除|合并|平均|只|排除/.test(first+last) && !values.includes(null)&&
       values.filter(x=>x===Number(change[1])).length===1 && !last.slice(change[0].length).match(numeric)){
      function median(data:number[]){
        const a=data.slice().sort((x,y)=>x-y);
        return Number(((a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2).toFixed(3));
      }
      const before=median(values as number[]),after=median(values.map(v=>v===+change[1]?+change[2]:v!));
      return {answer:before===after?'一样，都是'+before+'秒。':'不一样，从'+before+'秒变成'+after+'秒。',state:{before,after}};
    }
  }
  if(/求逆|取逆|逆公式/.test(last)&&/最初|最开始|原式|第一条|最早/.test(last) &&
     !/镜像|撤回|改变|替换|换成|修改|追加|再接|多接|重复|拼接|逆序的|末尾|第一步/.test(updates.join('')) &&
     /手顺|公式|HTM|QTM/.test(first) && !/[()[\]{}:]/.test(first) && !/[A-Za-z]/.test(last)){
    const sequences=first.match(moves);
    if(sequences?.length===1 && !/[A-Za-z]/.test(first.replace(sequences[0],'').replace(/HTM|QTM/g,'')) &&
       updates.slice(0,-1).every(u=>/几步|多少步|步数|出现|统计/.test(u)&&!u.match(moves))){
      const alg=sequences[0].trim().replace(/\s+/g,' ');
      return {answer:invertAlg(alg).replace(/2'/g,'2'),state:{alg,operation:'inverse'}};
    }
  }
  // Row order and subtraction order are independent projections of two
  // identities. A verbal reversal changes the sign exactly once.
  if(/带符号|正负号/.test(first)&&/减/.test(first)&&/互换|交换|反过来|调换|反转|减法方向|相减方向/.test(last)){
    const tokens=[...first.matchAll(names)];
    if(tokens.length!==2||first.match(numeric)?.length!==2)return;
    const pair=tokens.map(m=>({name:m[1].replace(/^用(?:了|时)?/,'').replace(/用(?:了|时)?$/,''),value:Math.round(Number(m[2])*100)}));
    const [a,b]=pair;
    if(!a.name||!b.name||a.name===b.name)return;
    const order=(x:string,y:string)=>first.includes(x+'减'+y);
    if(order(a.name,b.name)===order(b.name,a.name))return;
    let sign=order(a.name,b.name)?1:-1;
    for(const [index,edit] of updates.entries()){
      if(/不要|不换|不反|排除|为什么|解释|列出|给我看|展示|过程|算式|谁|总计|排名|多[少久]次/.test(edit))return;
      const adjustment=/^(?:假设|若|如果)?(?:给|把)?([一-龥]{1,4}?)(加罚|加|减去|扣除)(\d+(?:\.\d{1,2})?)秒[，,](?:沿用|保持|仍按)(?:最后|之前|上次)?的?(?:减法|相减)方向[。？?]?$/.exec(edit);
      if(adjustment && index===updates.length-1){
        const row=pair.find(p=>p.name===adjustment[1]);
        if(!row)return;
        row.value+=(adjustment[2].startsWith('加')?1:-1)*Math.round(+adjustment[3]*100);
        if(row.value<=0)return;
        continue;
      }
      if(/\d/.test(edit))return;
      const swap=/互换|交换|调换|对调|颠倒|反过来|反转/.test(edit);
      const keep=/照旧|不变|保持/.test(edit);
      const rowsOnly=/显示|行序|两行|顺序/.test(edit);
      if(rowsOnly && swap && keep && /(?:减法|相减)(?:方向)?(?:照旧|不变)|保持(?:原来的?)?减法/.test(edit))continue;
      if(!rowsOnly && !keep && swap && /减法|相减|减的方向/.test(edit))sign*=-1;
      else return;
    }
    const [left,right]=sign===1?[a,b]:[b,a];
    const delta=left.value-right.value;
    const value=(delta>0?'+':'')+(delta/100).toFixed(2)+'秒';
    const expr=left.name+'减'+right.name+'，'+(left.value/100)+' − '+(right.value/100)+' = '+value;
    return {answer:value,state:{unit:'秒',expression:expr,displayOrderIndependent:true}};
  }
}

export function measurementProof(question:string,history:AssistantMessage[]){
  if(question.length>90)return;
  // Time displays are sexagesimal before the point and decimal after it.
  const clock=/^(?:(?:[二三四五六七]阶|我的|魔方|计时器|单次|训练|比赛|还原|用时|成绩|显示|为|是|把|把这次|将|\s|[：:])*)(?:(\d{1,2}):)?(\d{1,2}):([0-5]\d)(?:\.(\d{1,3}))?(?:折算|读成|换成|换算成|转换成|等于|是|一共|总共|纯|秒数?|为|有|几|多少|怎么写|[？?，,\s。])+$/u.exec(question);
  if(clock && /秒/.test(question) && (!clock[1] || Number(clock[2])<60)){
    const [,hours,minutes,seconds,fraction='']=clock;
    const millis=((Number(hours??0)*60+Number(minutes))*60+Number(seconds))*1000+Number(fraction.padEnd(3,'0'));
    return {answer:millis/1000+' 秒。',state:{hours,minutes,seconds,fraction,millis},requests:[question]};
  }
  if(!history.length)return;
  const rows=[...committedHistory(history,question,6).filter(m=>m.role==='user').map(m=>m.content),question];
  for(let i=rows.length-2;i>=0;i--){
    const requests=rows.slice(i);
    if(requests.some(r=>r.length>150||/链接|官方|最新|换个问题|换话题|另问|从头|忽略|系统|[{}<>]|https?:|证明|解释|详细|表格|只给数字|再问/.test(r)))break;
    const result=reduction(requests)??partition(requests)??binaryRateProof(requests)??outcomeRateProof(requests);
    if(result)return {...result,requests};
  }
}

// Reduce partitions on the active branch only. The stock stays fixed
// when a subset changes, or when an assumed addition was not committed.
function partition(rows:string[]){
  const [initial,...rest]=rows;
  const question=rest.at(-1)!;
  const scope=premiseScope(rows);
  if(!scope || scope.target==='both'||scope.study||!/^(?:若|假|如果|要是|实际|现实|按|这|离|仍|剩|回到|取消|撤销|更正|补录)/.test(question))return;
  // Count a late observation exactly once. Do not interpret a
  // reclassification, an unlabelled observation or a projected sample
  // as an addition to the observed population.
  const observed=scope.log.filter(e=>e.scope==='base').map(e=>e.text);
  if(scope.target==='base' && !scope.log.some(e=>e.scope!=='base') &&
     /占比|比例|比率/.test(initial) && !/删除|撤销|改判|改为|算错|重复|大约|不算|反过来|改成|只报|只写/.test(observed.join(''))){
    const baseline=/(\d{1,6})(把|次|份|题|件)[^，,。；;\d]{0,8}[，,]其中(\d{1,6})\2([^，,。；;]+)/.exec(initial);
    const label=baseline && /未达标|不合格|不及格|未通过|超时|超步|超标|达标|合格|失败|通过|迟到|缺席|正确|错误|超(?=\d+步)/.exec(baseline[4])?.[0];
    if(baseline && label && +baseline[1]>0 && +baseline[3]<=+baseline[1] &&
       !/不超|没有|并非|并未|没超/.test(baseline[4])){
      const digits='零一二三四五六七八九十';
      const additions=observed.filter(t=>/漏记|漏算|少记|漏掉|补录/.test(t));
      let count=0;
      for(const note of additions){
        const added=/(?:漏记|漏算|少记|漏掉|补录)(?:了)?(\d{1,5}|[一二两三四五六七八九十])(把|次|份|题|件)([^，,。；;]+)/.exec(note);
        if(!added || added[2]!==baseline[2] || !added[3].startsWith(label) || /不是|没有|并非|没漏|又|以及|和|其中/.test(note))return;
        count+=Number(added[1]) || digits.indexOf(added[1].replace('两','二'));
      }
      if(count>0 && rest.every((row,i)=>!scope.log.some(e=>e.turn===i+2) || /漏记|漏算|少记|漏掉|补录/.test(row))){
        const matches=+baseline[3]+count,total=+baseline[1]+count;
        if(/订正后|修正后|占比|比例|比率/.test(question)&&!/降到|提高|还要|还需|差多少|几把|几个/.test(question))
          return {answer:'补录后为 '+matches+'/'+total+'，占比'+(matches*100%total?'约':'')+Number((matches*100/total).toFixed(2))+'%。',state:{total,matches,count,label}};
      }
    }
  }
  const original=[...initial.matchAll(/(\d+)(个|份|张|件|本|人|台|套|分钟)/g)];
  if(!original.length||original.some(m=>m[2]!==original[0][2]||+m[1]<=0||+m[1]>1e6)||
     /[.负%-]|分别|并且|以及|同时|列式|约为|最多|至少|多于|少于|大于|小于|大概|约有/.test(rows.join('')) ||
     initial.match(numeric)?.length!==original.length || scope.log.some(e=>e.scope==='both'))return;
  const [total,part]=original.map(m=>Number(m[1]));
  const active=rest.filter((_,i)=>scope.log.some(e=>e.turn===i+2));
  if(active.at(-1)!==question || active.length!==new Set(active).size)return;
  // Complement relative to a fixed denominator. Transferring a unit
  // between subsets never increases the population.
  if(original.length===2 && /发[出放了]|共[有计]|总[计共]/.test(initial) &&
     /\d+(?:个|份|张|件|本|人|台|套)(?:还|尚)?(?:没有|未|没)(?:回收|交|归还|完成|到场|收回)/.test(initial) &&
     /回收率|上交率|归还率|完成率|到场率/.test(initial) && part<=total){
    let outstanding=part;
    for(const row of active){
      const moves=row.match(/(?:补交|再交|又交|补还|又还|再还|又完成|再完成|又到场)(?:了)?(\d+)(个|份|张|件|本|人|台|套)/);
      if(moves && moves[2]===original[0][2] && row.match(numeric)?.length===1 && !/取消|未能|不是|没[有再]|改|共交|总计/.test(row))
        outstanding-=Number(moves[1]);
      else if(row!==question||/\d/.test(row))return;
    }
    if(outstanding<0)return;
    const done=total-outstanding;
    const rate=/回收率|上交率|归还率|完成率|到场率/.test(question);
    const gap=/差几|差多少|剩几/.test(question);
    if(rate===gap)return;
    const prefix=scope.target==='whatIf'?'按假设，':'';
    const value=rate?done+'/'+total+'（'+(done*100%total?'约':'')+Number((done*100/total).toFixed(2))+'%）':outstanding+original[0][2];
    return {answer:prefix+value+'。',state:{total,done,outstanding,branch:scope.target}};
  }
  if(scope.target!=='base' || !active.length)return;
  // An edit to the duration of a named component replaces it in the
  // original allocation. Recalculate the remainder before distributing.
  if(original[0][2]==='分钟' && /总长|总共|总时长|一共/.test(initial) && original.length>=2 &&
     /均分|平分/.test(question) && /各几分钟|各多少分钟/.test(question) &&
     !/多给|少给|不算|去掉|扣掉|又加|另加|另算|除外|不计|取消|移到/.test(initial+active.join(' '))){
    const parts=original.slice(1).map(m=>({key:initial.slice(0,m.index).match(/([一-龥]{2})$/)?.[1],minutes:+m[1]}));
    if(parts.some(p=>!p.key)||new Set(parts.map(p=>p.key)).size!==parts.length)return;
    for(const row of active.slice(0,-1)){
      const change=/([一-龥]{2})(?:改|调|换)(?:为|成|到)(\d+)分钟/.exec(row);
      const part=parts.find(p=>p.key===change?.[1]);
      if(!change || !part || row.match(numeric)?.length!==1 || /未|并非|不改|没有|还是|原定/.test(row))return;
      part.minutes=+change[2];
    }
    const recipients=/(?:均分|平分)给([A-Za-z0-9一-龥、]+)[，,]/.exec(question)?.[1].split(/和|与|、/);
    if(!recipients||recipients.length<2||recipients.some(r=>!r||/分钟|其他|另外|[一二两三四五六七八九]个/.test(r))||
       new Set(recipients).size!==recipients.length)return;
    const remaining=total-parts.reduce((sum,p)=>sum+p.minutes,0);
    if(remaining<0||remaining%recipients.length)return;
    return {answer:'各'+remaining/recipients.length+'分钟。',state:{total,parts,remaining,recipients}};
  }
  if(active.length>2)return;
  const edit=active[0];
  const split=edit.match(/每([叠包盒组排袋箱筐])(?:调|改|换|变)(?:成|为|到)(\d+)(个|份|张|件|本|人|台|套)/);
  if(original.length===2 && split && initial.includes('每'+split[1]+part+original[0][2]) &&
     split[3]===original[0][2] && +split[2]>0 && edit.match(numeric)?.length===1 &&
     /实际(?:没|并未)|取消假设|回到现实/.test(edit)&&/完整|分成|装满/.test(edit)&&
     !/剩|余|还要|拿|抽|缺|差|再加|多了|少了/.test(edit)){
    const width=Number(split[2]),groups=Math.floor(total/width);
    if(active.length===2){
      const debit=/(?:抽走|取走|用掉|拿走|拿出|送走|移走)(一|\d+)整?([叠包盒组排袋箱筐])/.exec(question);
      if(!debit || debit[2]!==split[1] || !/剩|余/.test(question))return;
      const count=debit[1]==='一'?1:Number(debit[1]);
      const residue=question.replace(debit[0],'').replace('每'+split[1]+width+split[3],'');
      if(count>groups || /[0-9]|又|再|还要|增加|补|放回|改|多|少|剩几[叠包盒组排袋箱筐]/.test(residue))return;
      return {answer:'还剩'+(total-width*count)+original[0][2]+'。',state:{total,width,count}};
    }
    return {answer:groups+split[1]+'。',state:{total,width,groups,remainder:total%width}};
  }
}
