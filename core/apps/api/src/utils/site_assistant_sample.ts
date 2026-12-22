import type {QueryScope} from './site_assistant_context.js';

type Sample=Extract<QueryScope,{kind:'sample'}>;
type Measure=Sample['measures'][number];
const labels:Record<Measure,string>={mean:'平均数',median:'中位数',range:'极差',sum:'总和'};
const measure=(word:string):Measure=>
  word==='中位数'?'median':word==='极差'?'range':/合计|总和/.test(word)?'sum':'mean';

// Resolve presentation separately from the operation, so a numeric-only
// answer never replaces the active dataset with its displayed result.
const scalar=/(?:只|仅)(?:需|想)?(?:要|给|报|返回|输出|写|留|发|看)(?:我)?(?:一个|最后的?)?(?:纯)?(?:数字|数值|结果|数)(?!据|列|组)|(?:用|给)(?:一个)?数字(?:即可|就行)/g;
const restore=/^(?:请)?(?:恢复|换回|切回|回到|还原到?|改回|用回|重用|再用)(?:最初|原来|起初|一开始|原始|最开始|没改过|修改前|改动前)的?(?:那一?组|那一?批|这组)?(?:数据|样本|数列|数值|数字|数|那组|一组)/;
function sampleRequest(text:string){
  const compact=text.normalize('NFKC').replace(/\s/g,'').replace(/[。?！!]$/,'');
  return compact
    .replace(/^(?:样本数据|样本|数据)(?:为|是)?(?=\d)/,'')
    .replace(/(?:求|算)平均(?=和|与|及)/,'求平均数')
    .replace(/^(?:回到|恢复)开头那组数字/,'恢复原始数据')
    .replace(/^(\d+)替换为(?=\d)/,'把$1改为')
    .replace(/^第([一二三四五六七八九十])项换成/,'第$1项改成')
    .replace(/,?重算上面两个指标$/,'重算这两项')
    .replace(/(?:只回|只给)(中位数|均值|极差)的数字$/,'$1只给数字')
    .replace(/(?:仍然|还是|继续|仍)?(?:只|仅)(?:给|要|写|报|回)(平均数|均值|总和|极差|中位数)的?(?:数字|数值)$/,'$1只给数字')
    .replace(/^(?:只)?(?:修改|调整|更正)(第[一二两三四五六七八九十\d]{1,2}(?:项|位|个数|个值)),/,'$1')
    .replace(/^(?:就|用|按)?(?:当前|现在)的?(?:数据|样本),/,'')
    .replace(/,?(?:把|将)?(?:上面|刚才|上述)?(?:这|那)?(?:两个指标|两项)(?:一起|都)?(?:重算|照算|更新|重新计算)(?:一下)?$/,'重算这两项')
    .replace(/,?(?:更新|重算|重新计算|再报)(?:上面|刚才|上述)?(?:这|那)?(?:两项|两个指标)$/,'重算这两项')
    .replace(/(?:单独给|只报|只给|仅报)(中位数|平均数|均值|极差|总和)的数字$/,'$1只给数字')
    .replace(/^原来(?:跟|和|与)改完之后的/,'修改前后两组的')
    .replace(/^把((?:最初|原来|起初)那组数(?:据)?)拿回来/,'恢复$1')
    .replace(/(\d)后,再算这两(?:个指标|项)$/,'$1,重算这两项')
    .replace(/,单算/,',只算')
    .replace(/^(?:这次|我想)(?=把|将)/,'')
    .replace(/^撤销(?:刚才|上次)的?(?:修改|改动)/,'恢复原始数据')
    .replace(/(?:最后|改后)那组/,'修改后')
    .replace(/^改前和改后两组(均值|平均数)的绝对差是/,'修改前后两组$1相差')
    .replace(/光给数字/,'只给数字')
    .replace(/继续报这两个指标|重报刚才两项|这两项再来一遍/g,'重算这两项')
    .replace(/跟(?=极差|平均数|中位数|均值|总和|合计)/g,'和')
    .replace(/^(?:请)?(?:计算|求|算|算一下)(?=\d)/,'')
    .replace(/^(?:有|给出|提供)?(?:这|如下一?|以下)?(?:几|一组)?(?:个)?(?:数值|数字|数|成绩|数据)(?:分别)?(?:为|是|:)?(?=\d)/,'')
    .replace(/^(?:把|将)(?=\d+(?:[、,]\d+){2,})/,'')
    .replace(/(\d)的(?=算术平均|中位数|极差|均值|总和|平均数)/,'$1,')
    .replace(/^(?:现在|刚才)(?=把|将)/,'')
    .replace(/^(?:对|用)(?:刚)?改(?:好)?的这组数(?:据)?/,'')
    .replace(/^(只报|只给|仅报)(?:新数据|这组数)的/,'只给数字')
    .replace(/(?:后|以后)(?=重算|再算)/,'')
    .replace(/(?:刚才|上次)(?:那)?两个指标更新(?:一下)?/,'重算')
    .replace(/重报两项/,'重算这两项')
    .replace(/,我想看修改前后(?:的)?(?=均值|平均)/,',修改前后两组')
    .replace(/算术平均(?:数|值)/g,'平均数')
    .replace(/(?:修正|更正|调整|修订|改动|替换)[成为]/g,'改为')
    .replace(/^(?:先|再|继续)(?=(?:把|将)?(?:第|最|\d))/,'')
    .replace(/(?:其他|其余)(?:项|数值|数)?(?:全|都)?(?:照旧|原封不动|不动|不变)/g,'')
    .replace(/^(?:想|现在)?(?=切回|恢复|换回)/,'')
    .replace(/^(?:现在)?(?:只要|只看|只写|只报|仅求|用|按)?(?:修改后|更新后|现有|更正后)的?(?:这组|那组)?(?:数值|数组|数据)的?[,，]?/,'')
    .replace(/(?:求|算|计算)?(?:同样|还是)?(?:求|算)?那两项|更新结果|更新两个指标|重新报这两项|重报(?:刚才)?那两项/g,'重算')
    .replace(/^(?:只写|仅写)(?=中位数|平均数|均值|总和|极差)/,'只给数字')
    .replace(/^数列[:，,]?(?=\d)/,'')
    .replace(/^(?:只给我?|仅报)(?=修改前后)/,'')
    .replace(/^(修改前后)(?=平均|均值)/,'$1两组')
    .replace(/,不要过程$/,'只给数字')
    .replace(/^(?:不动数据|数据不变),?(?:改看|改求|改算)?/,'')
    .replace(/^算术平均值/,'平均值')
    .replace(/^(?:用|按)(?=最开始那批数|最初那组数)/,'恢复')
    .replace(/^(?:请)?(?:算|求|计算)(?:一下)?这组数(?:据)?的([^:]+):([\d、,]+)$/,'$2,$1')
    .replace(/以后重新计算|后重新计算/,'重算')
    .replace(/,不要别的统计量$/,'')
    .replace(/^(?:请)?(?:给你|这里有|现有|有|我有|我手上有|我记下了?)(?:一组|一串)?(?:数据|数列|数字|样本|数值|数)?[,:]?(?=\d)/,'')
    .replace(/^(?:给定|以下|这批|这一组|下面这组|一串)(?:数据|数列|数字|样本|数值|数)?(?:为|是)?[,:]?(?=\d)/,'')
    .replace(/^(?:继续|接着)?(?:用|按)?恢复后的(?=数据|样本|数列)/,'恢复原始')
    .replace(/(?:更正为|调整为|替换成|换作|改作|改记为|改至)/g,'改为')
    .replace(/(?:新版(?=数据|样本|数列)|更新后|改动后|改完后的?|改完的?|改后的|修改后的|更正后的|修改过的|最新的?)(?:那组|这组|数据|一组|数列|数值)?/g,'修改后')
    .replace(/(?:上述|刚才的?|原先的?|先前的?|同样的?)?(?:这|那)?两(?:个)?(?:指标|结果|项|统计量)/g,'这两项')
    .replace(/(合计|总和|极差|均值|中位数|平均数)为(?=多少)/g,'$1')
    .replace(/(?:求和|加起来(?:是)?多少|和是多少$)/g,'总和');
}

// The same ordered inputs drive the calculation, the reasoning check and the
// next edit. Never reconstruct an operand from a model-generated example.
export function sampleTurn(question:string,prior?:Sample){
  if(/解释|为什么|为何|影响|原因|举例/.test(question) || question.length>240 || /\d\s+\d|[\r\n]/.test(question))return;
  let q=sampleRequest(question);
  const counted=/^有([三四五六七八九十]|\d+)个观测值((?:\d+[、,]){2,19}\d+),/.exec(q);
  if(counted){
    const count=Number(counted[1])||'零一二三四五六七八九十'.indexOf(counted[1]);
    if(counted[2].split(/[、,]/).length!==count)return;
    q=q.replace(counted[0],counted[2]+',');
  }
  if(prior)q=q.replace(/^(?:把|将)?最后一项/,'第'+prior.values.length+'项')
    .replace(/,这回只算|,只问/,',求')
    .replace(/变成|增至/,'改成')
    .replace(/(第[一二两三四五六七八九十\d]+)个数据/,'$1项')
    .replace(/^(?:把|将)?末项(?=换|改)/,'最后一项')
    .replace(/(?:这|那)?两个量|两项指标|两个指标都要|刚才的两项/g,'这两项')
    .replace(/这两项都要/,'这两项')
    .replace(/^(?:求|算)?这组数据的((?:中位数|平均数|极差|总和|均值)(?:和|与|、)(?:中位数|平均数|极差|总和|均值))是多少[?？]((?:\d+[、,]){2,19}\d+)$/,'$2,求$1');
  const described=/^(?:我)?(?:记了|记下|记录了|收集了)?((?:\d{1,6}[、,]){2,19}\d{1,6})(?:这|,共|,一共)([三四五六七八九十]|\d{1,2})个(?:数|数值|数据)(?:,|的(?=总和|平均数|极差|中位数|均值))/.exec(q);
  if(described){
    const count=Number(described[2])||'零一二三四五六七八九十'.indexOf(described[2]);
    if(described[1].split(/[、,]/).length!==count)return;
    q=described[1]+','+q.slice(described[0].length);
  }
  const list=/(?:^|[:,])((?:\d{1,6}[、,]){2,19}\d{1,6})(?=,|$)/.exec(
    q.replace(/^(?:请)?(?:这组|一组)?(?:数据|数字|数值|样本)?(?:改用|换成|为|是|用)?[:：]?(?=\d)/,''));
  let original=prior?.original,values=prior?.values.slice(),edited=false;
  if(list){
    values=list[1].split(/[、,]/).map(Number);
    original=values.slice();
    q=q.replace(list[1],'').replace(/^(?:请)?(?:这组|一组|有一?组)?(?:数据|数字|数值|样本|数)?(?:改用|换成|为|是|用)?[:,]/,'');
  }
  if(!original || !values)return;
  const before=values.slice();
  // Restoring a sample changes the next state. A comparison in the same
  // request still needs both operands, including the just-replaced one.
  const reverting=!!prior && !list && restore.test(q);
  if(!list){
    // Resolve relative positions against the stored unsorted sample.
    q=q.replace(/^(?:把|将)?最后一(?:个数值?|项)(?=改|换|替换)/,'第'+values.length+'项');
    const assertion=/^(第([一二两三四五六七八九十]|\d+)项)由(\d+)(?=改|换)/.exec(q);
    if(assertion){
      const index=(Number(assertion[2])||'零一二三四五六七八九十'.indexOf(assertion[2].replace('两','二')))-1;
      if(values[index]!==Number(assertion[3]))return;
      q=assertion[1]+q.slice(assertion[0].length);
    }
    const replacement=/^(?:请)?(?:把|将)?(最前面的?|最后面的?)?(第[一二两三四五六七八九十\d]{1,2}(?:个数值|个数|个值|个|项|位)|\d{1,6})(?:改成|换成|改为|替换为|换为|改到)(\d{1,6})(?!\d)/.exec(q);
    if(replacement){
      const [all,position,target,next]=replacement;
      let index=values.indexOf(Number(target));
      if(position){
        index=position.includes('前')?0:values.length-1;
        if(values[index]!==Number(target))return;
      }else if(target.startsWith('第')){
        const n=target.slice(1).replace(/个(?:数值|数|值)?|项|位/,'');
        index=(/^\d+$/.test(n)?Number(n):'零一二三四五六七八九十'.indexOf(n.replace('两','二')))-1;
      }else if(values.lastIndexOf(Number(target))!==index)return;
      if(index<0 || index>=values.length)return;
      values[index]=Number(next);
      edited=true;
      q=q.slice(all.length);
    }else if(restore.test(q)){
      values=original.slice();
      edited=true;
      q=q.replace(restore,'');
    }
  }
  // A field may sit between the output constraint and its unit.
  q=q.replace(/^(?:只|仅)(?:给|报|输出)((?:修改后|新数据|这组)?的?(?:平均数|均值|中位数|极差|总和|合计))(?:数值|数字)$/,'$1只给数字');
  const bare=!!q.match(scalar);
  q=q.replace(scalar,'');
  const compare=/^(?:(?:新旧|前后|修改前后)两组|原来和现在|现在和原来)的?(?:平均数|平均值|均值)(?:之差是|相差|差了?)(?:几|多少)(?=[?,]|$)/;
  if(reverting)q=q.replace(/^,/,'');
  const diff=!list && (!edited || reverting) && compare.test(q);
  const fields=q.match(/平均数|平均值|均值|中位数|极差|合计|总和/g)??[];
  const measures=fields.length?fields.map(measure):list?[]:prior!.measures;
  if(!measures.length || measures.length>4 || new Set(measures).size!==measures.length ||
    (bare && measures.length!==1) || (!fields.length && !edited && !bare))return;
  // Consume the entire request, so partial calculations cannot pre-empt a
  // second question, a precision requirement or a request for sources.
  if(/这两项|两个指标/.test(q) && measures.length!==2)return;
  const remaining=q.replace(compare,'')
    .replace(/平均数|平均值|均值|中位数|极差|合计|总和/g,'')
    .replace(/以及|就好|即可|就行|重新求|再算一遍|算一遍|重新来一遍|再算下|算一下|再求|看一下|各自|各为|各(?=多少)|现在|还是|各(?=是多少)|只想看|修改后(?:那组数)?|这组(?=的)|只求|最新那组|同一批数|这两项|两个指标|新数据|改报|给数字即可|只报|再报两个数|算算|重新计算|重新算|再算一次|重新报|原样重算|重算|重报|照旧|不变|其他|其余|分别|帮我|帮忙|麻烦|请列|计算|算出|求出|同样|只要|都算出来|写数字|是多少|多少|改问|换成|改成|改算|只算|改求|改为|这组数据|这组数|[、,?请求算的和与及再呢给报出]/g,'');
  if(remaining || /再报两个数/.test(q) && measures.length!==2 || /相差/.test(q) && !diff)return;
  const scope:Sample={kind:'sample',values,original,measures};
  return renderSample(scope,before,bare,diff,reverting,fields);
}

export function renderSample(scope:Sample,before=scope.values,bare=false,diff=false,reverting=false,fields:string[]=[]){
  const {values,original,measures}=scope;
  const sorted=values.slice().sort((a,b)=>a-b);
  const n=sorted.length;
  const sum=(v:number[])=>v.reduce((s,x)=>s+x,0);
  const total=sum(diff && reverting?before:values);
  const numbers:Record<Measure,number>={
    mean:(diff?Math.abs(total-sum(original)):total)/n,
    median:(sorted[Math.floor(n/2)]+sorted[Math.floor((n-1)/2)])/2,
    range:sorted[n-1]-sorted[0],sum:total,
  };
  if(measures.includes('mean') && (diff?Math.abs(total-sum(original)):total)*100%n)return;
  const answer=bare?String(numbers[measures[0]]):
    (measures.includes('median')?'排序后为 '+sorted.join('、')+'。':'')+
    measures.map((m,i)=>(diff?'新旧平均数相差':(fields[i]??labels[m])+'为')+' '+
      (m==='mean' && !diff?total+' ÷ '+n+' = ':'')+numbers[m]).join('，')+'。';
  return {answer,scope,before};
}

// Recover a user-supplied vector across changes of writer (e.g. explanation
// to exact read). Versions keep the input order. A view, including a sort or
// a comparison, never renumbers observations. Reject unconsumed operations,
// non-unique keys, mixed units and requests with other deliverables.
export function projectSample(rows:readonly string[]){
  if(rows.length<2 || rows.length>8 || rows.some(s=>s.length>120))return;
  const texts=rows.map(row=>row.normalize('NFKC').replace(/\s/g,'').replace(/[。?!]$/,''));
  // A general discussion may precede the first actual data declaration.
  // Do not cross another dataset, an edit, or a precision/format request.
  const start=texts.findIndex(s=>/\d[、,]\d/.test(s));
  if(start<0 || texts.slice(0,start).some(s=>!/(?:解释|说明|区别|举例|是什么)/.test(s) ||
    /\d|只|保留|精度|改|单位|不要|必须|英文|格式|位小数|按|[{}<>]/.test(s)))return;
  texts.splice(0,start);
  // A dataset embedded in a read of previously named measures still
  // establishes the operand order. Do not swallow trailing mutations.
  if(start && /中位数|均值|平均数|众数|极差/.test(rows[start-1])){
    const declaration=/^(?:代入|放到|换成|用|以)?((?:\d{1,6}[、,]){2,19}\d{1,6})(?:这组|这批)(?:数据|数)?(?:里|中)?[,]?(?:分别|各自|都)?(?:是多少|是啥|是什么|呢)?$/.exec(texts[0]);
    if(declaration)texts[0]=declaration[1];
  }
  const ordinal=(s:string)=>Number(s)||'零一二三四五六七八九十'.indexOf(s.replace('两','二'));
  const source=/^(?:假设|给定|已知|有)?(?:这|一组)?(?:([三四五六七八九十]|\d{1,2})[轮次项个])?(?:数据|样本|观察值|数值|数|产量|记录|得分)?(?:分别)?(?:为|是|:)?((?:\d{1,6}[、,]){2,19}\d{1,6})(件|个|分|秒|次|克|米|元|页)?(?:,(.*))?$/.exec(texts[0]);
  if(!source)return;
  const values=source[2].split(/[、,]/).map(Number),unit=source[3]??'';
  if(source[1] && ordinal(source[1])!==values.length)return;
  const versions=[values.slice()];
  const metric=/平均数|平均值|均值|平均|中位数|极差|总和|合计|求和|最[大小]值/g;
  for(let i=0;i<texts.length;i++){
    let text=i===0?source[4]??'':texts[i];
    if(i>0){
      const edit=/^(?:保留(?:更正|修改),?)?(?:把|将)?第([一二两三四五六七八九十]|\d{1,2})(?:项|次|轮|个数|个值)(?:的?(?:数据|数值|记录|重数))?(?:(?:改成|换成|改为|更正为)(\d{1,6})|删除|删掉|去掉)/.exec(text);
      const swap=/^(?:把|将|用)(\d{1,6})(替掉|代替|替换成|改成|改为)(\d{1,6})/.exec(text);
      const append=/^(?:再|另外|又)?(?:追加|补入|添加|添入|放进|加入|放入|增加)(?:去|来)?(?:一?个(?:值|数)?)?(\d{1,6})(?=,|后|$)/.exec(text);
      if(edit || swap || append){
        if(append){
          if(unit || values.length>=20)return;
          values.push(+append[1]);
        }else if(edit){
          const index=ordinal(edit[1])-1;
          if(index<0 || index>=values.length)return;
          if(edit[2])values[index]=+edit[2];
          else values.splice(index,1);
        }else if(swap){
          const [old,next]=/替掉|代替/.test(swap[2])?[+swap[3],+swap[1]]:[+swap[1],+swap[3]];
          const index=values.indexOf(old);
          if(index<0 || values.lastIndexOf(old)!==index)return;
          values[index]=next;
        }
        if(values.length<2)return;
        versions.push(values.slice());
        text=text.slice((edit??swap??append)![0].length).replace(/^后?,?/,'');
      }
    }
    const count=/这([一二两三四五六七八九十]|\d+)[项轮次个]/.exec(text);
    if(count && ordinal(count[1])!==values.length)return;
    if(count)text=text.replace(count[0],'');
    const fields=text.match(metric)??[];
    const onlyNumber=/只给数字|只报数字|仅给数字/.test(text);
    const tail=text.replace(metric,'').replace(/(?:只|仅)(?:给|报|保留|输出|写|要)|变化后|修改后|更正后|当前|现在|重新|这组|这些|[每各][轮次]|[的,和与及求算再]|是多少|多少|数字|一下/g,'');
    if(i<texts.length-1){
      // Permit questions about the result, never an unknown second edit.
      const readOnly=tail.replace(/(?:哪[一几]?个|谁|哪个指标|[两三四]个值|各自?|分别|多大|有何|怎么|变化了?|变了?|[大小]|[了呢])/g,'');
      if(readOnly && !/^(?:有几个|哪些|有多少个|是哪些)?众数(?:是啥|是什么|有哪些)?$/.test(readOnly))return;
      continue;
    }
    if(!/^(?:新)?(?:呢)?$/.test(tail) || fields.length!==1 || versions.length<2)return;
    const sorted=values.slice().sort((a,b)=>a-b);
    const n=values.length,mid=Math.floor(n/2),sum=values.reduce((s,v)=>s+v,0);
    const field=fields[0];
    if(/平均|均值/.test(field) && (sum*100)%n!==0)return;
    const result=field==='最大值'?sorted[n-1]:field==='最小值'?sorted[0]:field==='极差'?sorted[n-1]-sorted[0]:
      field==='中位数'?(sorted[mid]+sorted[Math.floor((n-1)/2)])/2:
      /平均|均值/.test(field)?sum/n:sum;
    return {answer:onlyNumber?String(result):result+unit+'。',state:{versions,field,unit},
      task:'按输入顺序复核各版本。最后一个版本是当前数据，只核算本轮所问的一项。'};
  }
}
