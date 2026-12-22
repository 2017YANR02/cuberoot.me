// Pure projections over a supplied one-dimensional dataset. Preserve the
// source order separately from sorted views. An edit must identify exactly
// one original row. Ambiguous labels, ties and unused edits stay with the
// general solver rather than silently selecting a different row.
type Entry={name:string;value:number};
const numeral='零一二三四五六七八九十';
const instant=/^(?:[01]?\d|2[0-3]):[0-5]\d$/;
function amount(s:string){
  if(instant.test(s)){
    const [h,m]=s.split(':').map(Number);
    return 60*h+m;
  }
  if(/^\d{1,9}$/.test(s))return Number(s);
}

export function seriesProjection(turns:string[]){
  if(!turns.length || turns.length>10 || turns.some(q=>q.length>180 ||
      /[负%％]|-\d|跨天|次日|昨天|删除|去掉|新增|加上|恢复|撤销|追加|不算|除外|忽略|倒序|并列|过程|理由|算式|分别|同时|依次给|翻译|另一个|换个话题|举例|不要|英文|四舍五入/.test(q)))return;
  const input=turns.map(q=>q.normalize('NFKC').replace(/\s/g,''));
  const first=input[0];
  const rows:Entry[]=[];
  const series=/(?:^|数据|数列|序列|为|是|:)(\d{1,9}(?:[、,]\d{1,9}){2,})(?=[,。;])/.exec(first);
  // Require a delimiter before the first label unless the entire
  // request starts with the rows. Avoid including the lead-in in a label.
  const source=first.replace(/^(?:[^、0-9]{1,40})(?:为|是|:)(?=[一-龥A-Za-z]{1,8}\d)/,'');
  const clockRows=/(?:^|为|是|:|,)([一-龥A-Za-z]{1,8}\d{1,2}:\d{2}(?:[、,][一-龥A-Za-z]{1,8}\d{1,2}:\d{2}){1,})(?=[,。;])/.exec(source);
  const durations=/(?:^|,)([一-龥A-Za-z]{1,8}\d{1,6}秒(?:[、,][一-龥A-Za-z]{1,8}\d{1,6}秒){1,})(?=[,。;])/.exec(source);
  if(durations && (!/用时|耗时|越少越好|从快到慢/.test(first) || /越大|越多|从慢到快/.test(first)))return;
  const named=clockRows??durations;
  if(!!named===!!series)return;
  const block=(series??named)!;
  const base=named?source:first;
  if(/\d/.test(base.slice(0,block.index)) || /\d/.test(base.slice(block.index+block[0].length)))return;
  for(const item of block[1].split(/[、,]/)){
    const digits=item.match(/\d.*$/)![0];
    const value=amount(digits.replace(/秒$/,''));
    if(value===undefined)return;
    rows.push({name:item.slice(0,-digits.length),value});
  }
  if(named && new Set(rows.map(row=>row.name)).size!==rows.length)return;
  let query=base.slice(block.index+block[0].length).replace(/^[,。;]/,'');
  for(const q of input.slice(1)){
    if(/(?:保持|不变|如果|假设|除了|换成|移除|作废|对调|调换|增加|减少|减去|加上|剔除|排除|改名|缺失|缺考|缺席|加倍)/.test(q))return;
    query=q;
    const view=q.replace(/^(?:更正|订正|修正|修改|调整)后/,'');
    if(!/\d|订正|更正|修正|改|变更|调整|应为|重设/.test(view)){
      // Only read-only projections may intervene between an edit and
      // another query. Never cross a topic change or unsupported update.
      if(!/中位数|极差|平均数|排序|重排|先后|第[一二三四五六七八九十]|首尾|最高|最低|最早|最晚|最快|最慢|到达|排名/.test(q))return;
      continue;
    }
    const edit=/^(?:把|将)?([一-龥A-Za-z]{1,8}?|\d{1,9})(?:的)?(?:数据|记录|数值|时间)?(?:应为|更正为|更正成|订正为|修正为|改为|改成|调整为)(\d{1,2}:\d\d|\d{1,9})(秒)?[,。;](.*)$/.exec(q);
    if(!edit || !!clockRows!==instant.test(edit[2]) || !!edit[3] && !durations)return;
    const next=amount(edit[2]);
    const matches=rows.filter(r=>named?r.name===edit[1]:String(r.value)===edit[1]);
    if(matches.length!==1 || next===undefined)return;
    matches[0].value=next;
    query=edit[4];
  }
  if(!query || /\d|为什么|分析|吗|能否|如何|还有|以及|和.*(?:极差|中位数|平均)/.test(query))return;
  const sorted=[...rows].sort((a,b)=>a.value-b.value);
  const span=sorted.at(-1)!.value-sorted[0].value;
  const state={rows,query};
  if(series){
    if(/^(?:更正后|修正后|订正后|现在|这组|新的|当前|这时|求|算|的)*(极差|中位数)(?:变为|是|为|多少|几|呢|[?。])*$/.test(query)){
      const mid=Math.floor(rows.length/2);
      const value=query.includes('极差')?span:(sorted[mid].value+sorted[rows.length-1-mid].value)/2;
      return {state,answer:String(value)};
    }
    return;
  }
  const position=/^(?:原表|原来|输入|原始)(?:的)?第([一二三四五六七八九十])(?:个|位|行)(?:写的|是)?谁[?。]?$/.exec(query);
  if(position){
    const row=rows[numeral.indexOf(position[1])-1];
    if(row)return {state,answer:row.name};
  }
  if(new Set(rows.map(r=>r.value)).size!==rows.length)return;
  if(durations){
    const rank=/^(?:排名)?第([一二三四五六七八九十])(?:名)?(?:是谁|呢)[?。]?$/.exec(query);
    const row=rank && sorted[numeral.indexOf(rank[1])-1];
    if(row)return {state,answer:row.name};
    if(/^(?:按(?:更新后)?的?用时,)?最快(?:比最慢快|领先最慢)(?:多少|几秒)[?。]?$/.test(query))return {state,answer:span+'秒'};
    return;
  }
  if(!/到达|到站|抵达|抵达时间|出发|从早到晚/.test(first))return;
  const ord=/^第([一二三四五六七八九十])(?:个|位)?(?:到达|到|抵达|到站|出发)(?:的是|的|是)?谁[?。]?$/.exec(query)
    ?? /^谁第([一二三四五六七八九十])(?:个|位)?(?:到达|到|抵达|到站|出发)[?。]?$/.exec(query);
  if(ord){
    const row=sorted[numeral.indexOf(ord[1])-1];
    if(row)return {state,answer:row.name};
  }
  if(/^(?:请|再|重新|按|到达|到站|出发|时间|先后|顺序|从早到晚|重排|排序|排|一下)+[?。]?$/.test(query) && /排/.test(query))
    return {state,answer:sorted.map(r=>r.name).join('、')};
  if(/^(?:现在|这时|这次|更新后|的)*(?:最早和最晚|第一和最后|首尾)(?:相差|差|间隔)(?:是)?(?:几分钟|多少(?:分钟)?)[?。]?$/.test(query))
    return {state,answer:span+'分钟'};
}
