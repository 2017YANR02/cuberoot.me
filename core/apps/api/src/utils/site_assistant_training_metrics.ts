// Select by the property being measured. A measure of location cannot
// satisfy a request for another measure of spread, even in fluent prose.
type Measure = {
  name:string;
  dimension:'spread'|'level'|'completion';
  aliases:RegExp;
  description:string;
};
const measures:Measure[]=[
  {name:'极差',dimension:'spread',aliases:/极差|波动范围|最慢与最快之差/,description:'最大值减最小值，容易受极端值影响'},
  {name:'标准差',dimension:'spread',aliases:/(?<!相对)标准差/,description:'反映各次结果围绕均值的离散程度，单位与原始数据相同'},
  {name:'四分位距',dimension:'spread',aliases:/四分位(?:数间|间|差|距)|IQR/i,description:'上四分位数减下四分位数，反映中间一半数据的跨度'},
  {name:'方差',dimension:'spread',aliases:/方差/,description:'反映相对均值的平方偏差，单位是原单位的平方'},
  {name:'中位数',dimension:'level',aliases:/中位数|中值/,description:'衡量典型水平，不能单独反映波动'},
  {name:'平均值',dimension:'level',aliases:/平均值|均值/,description:'衡量整体水平，不能单独反映波动'},
  {name:'完成率',dimension:'completion',aliases:/完成率|成功率/,description:'反映成功比例，不能直接代替耗时的波动'},
];

function countRequested(q:string){
  const counts=[...q.matchAll(/([一二两三四1234])(?:个|项|种|条)/g)];
  if(counts.length!==1)return;
  const n=counts[0][1];
  return ({一:1,二:2,两:2,三:3,四:4} as Record<string,number>)[n]??Number(n);
}

const spread=/波动|稳定(?:性|程度)|离散|分散程度/;
const data=/记录|统计|训练|练习|测量|成绩|用时|数据|计时|样本/;
const unsupported=/计算|算出|排名|查询|查看|我[的这]|实际|推荐书|公式|表格|网站|链接|项目页|每人|分别|举例说明|例子|证明|英文|翻译|剔除|异常值|包含|除了|排除|不要|限定|百分|失败|故障|电压|误差|收益|相对|权重|DN[FS]|https?:|[{}<>]/i;
const selection=/指标|参考|衡量|度量|统计量|看哪|用哪|如何看/;

export function spreadSelection(question:string,prior:readonly string[]){
  const count=countRequested(question);
  if(!count || question.length>88 || !spread.test(question) || !selection.test(question) || /人选|网络|供电|服务器|设备|产品|情绪|安全|至少|最多|以下|以内|以上|仅需|只要|只给|列名|名字|简写|缩写|[0-9]{2,}/.test(question) ||
    !data.test(question) && !(data.test(prior.at(-1)??'') && /上述|前面|刚才|这组|那组|这些/.test(question)) || unsupported.test(question) ||
    /稳压|系统|水平|原因|提升|改善|怎么练|为什么|对比|比较|分别|最快|最慢|[，,。]?再|[？?].{3,}[？?]|[0-9]+[.秒把]/.test(question) ||
    measures.some(metric=>metric.aliases.test(question)) || /[一二两三四1234](?:个|项|种|条)(?:项目|选手|人|样本|记录|成绩|方案|因素|数据|实验|练习|比赛|训练|办法|方法|动作|技巧|建议|注意|原因|步骤|细节)/.test(question))return;
  // Bind the count to the requested output, never to the number of
  // sessions, subjects or observations in the input.
  if(!/[一二两三四1234](?:个|项|种|条)(?:[。？?!！\s，,]*$|(?:常用|可用|具体|简单|合适|可量化|统计|参考|直观|的|衡量|稳定性|波动){0,4}(?:指标|统计量|度量))/.test(question))return;
  const selected=measures.filter(m=>m.dimension==='spread').slice(0,count);
  return {
    names:selected.map(m=>m.name),
    answer:selected.map(m=>m.name+'，'+m.description+'。').join('\n')+
      '\n在项目、样本量和计量口径相同的条件下，数值越小，说明这组数据的波动越小。'
  };
}

// Only bind a complete, uniquely identifiable list. If the prior answer
// accidentally included a different dimension, correct it without silently
// changing the names or answering a different question.
export function compareMeasures(question:string,source:string,reply:string){
  const count=countRequested(question);
  if(!count || count<2 || count!==countRequested(source) || !spread.test(source) ||
     !data.test(source) || !selection.test(source) || question.length>80 || reply.length>650 ||
     !/(?:这|那|上面|刚才|上述)[二两三四234](?:个|项|种|条)/.test(question) ||
     !/比较|对比|横比|直接比|可比/.test(question) ||
     !/(?:不同|跨|换了?)(?:的|一个)?(?:项目|任务)|(?:项目|任务).{0,6}(?:不同|变了|不一样)/.test(question) ||
     unsupported.test(question) || /怎么|如何|哪[个项种]|方法|做法|换算|归一|举例|同时|只[给说]|详细/.test(question))return;
  // A definition may name other measures (e.g. standard deviation
  // mentions the mean). Only the labels identify the selected measures.
  const headings=reply.split('\n').map(line=>line.replace(/^\s*(?:[-*]|\d+[.、)])?\s*/,'').split(/[，：:（(]/)[0]);
  const labels=headings.filter(label=>measures.some(m=>m.name===label));
  const list=labels.length===count?labels.join('、'):reply;
  const items=measures.map(m=>({...m,index:list.search(m.aliases)})).filter(m=>m.index>=0).sort((a,b)=>a.index-b.index);
  if(items.length!==count || !items.some(m=>m.dimension==='spread') || /不是|不算|不能算|不建议|不属于/.test(reply))return;
  const names=items.map(m=>m.name);
  const correction=items.filter(m=>m.dimension!=='spread').map(m=>m.name+m.description+'。').join('');
  return {names,answer:'不能直接用'+names.join('、')+'判断不同项目哪个更稳定。'+correction+
    '即使用时单位相同，项目的典型耗时和难度也可能不同。建议在各项目内用相同样本量、相同统计口径与各自的基线比较。'};
}
