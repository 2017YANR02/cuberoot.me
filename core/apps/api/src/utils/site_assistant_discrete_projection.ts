// Compile a directed order only if the declared domain and every edge
// are accounted for. Never turn a partial order into an arbitrary ranking.
function ordered(rows:string[]){
  const q=rows.at(-1)!;
  const end=/(首位|末位|第一位|最后一位|开头|结尾)/.exec(q)?.[1];
  if(!end && (!/完整|全部|唯一|先后/.test(q) || !/次序|顺序|排列|排序/.test(q)))return;
  const names=/[A-Z](?:[、,，][A-Z]){2,11}/.exec(rows[0])?.[0];
  if(!names)return;
  const nodes=names.split(/[、,，]/);
  if(new Set(nodes).size!==nodes.length)return;
  const remaining=new Set(nodes),edges:string[][]=[];
  const starts:number[]=[];
  const endpoint=/^(?:还|现在|那|此时)?(?:能|可以|能否|能不能|是否能)?(?:确定|判定|定下|判断|看出)?(?:首位|末位|第一位|最后一位|开头|结尾)(?:是谁|能定下来|能确定|能判定|是谁了)?(?:吗|么|呢)?[?？。]?$/;
  for(const [i,input] of rows.entries()){
    let row=input;
    const undo=/^(?:若|如果|先)?(?:撤销|撤回|取消|去掉)(?:关于([A-Z])|上一轮|刚才|上次)(?:的)?(?:新)?(?:条件|限制|约束)[，,]/.exec(row);
    if(undo){
      const mark=starts.pop();
      if(mark===undefined || mark===0 || undo[1] && !edges.slice(mark).every(e=>e.includes(undo[1])))return;
      edges.splice(mark);
      row=row.slice(undo[0].length);
    }
    if(endpoint.test(row))continue;
    if(i===rows.length-1 && end)return;
    if(/不|没|除|撤|改|换|紧|相邻|或|最前|最后|第|同时|并列|否|可能|假设|如果|还是|[<>\d]|解释|过程|为什么/.test(row))return;
    const mark=edges.length;
    const text=i?row:row.replace(names,'');
    const rest=text.replace(/([A-Z])(?:现在|也|又)?(?:排)?在([A-Z])(?:的)?(?:之)?(前|后)(?:面)?/g,
      (_,a:string,b:string,dir:string)=>{edges.push(dir==='前'?[a,b]:[b,a]);return '';});
    if(mark<edges.length)starts.push(mark);
    if(i===rows.length-1 && rest.replace(/[，。？,?\s]/g,'').replace(/^(?:请|求|给出)?(?:完整|全部|唯一|先后)(?:的)?(?:次序|顺序|排列|排序)(?:是(?:什么|怎样)|呢)?$/,''))return;
    if(i<rows.length-1 && rest.split(/[，,。、]/).filter(Boolean).some(c=>
       !/^(?:完整|全部|先后)(?:次序|顺序|排列|排序)(?:是什么|呢)?$/.test(c) &&
       !/^(?:谁|哪).{0,12}(?:之前|之后|前|后)$/.test(c) &&
       !(i===0 && /^(?:[一-龥]{0,16})?(?:标签|元素|项目|队伍|字母|节点|选手|成员|卡片|数字|符号|顺序)[:：]?$/.test(c))))return;
  }
  if(!edges.length || edges.some(([a,b])=>!remaining.has(a)||!remaining.has(b)))return;
  const sequence:string[]=[];
  while(remaining.size){
    const first=[...remaining].filter(b=>!edges.some(([u,v])=>v===b && remaining.has(u)));
    if(!first.length || !end && first.length!==1)return;
    sequence.push(first[0]);remaining.delete(first[0]);
  }
  if(end){
    // Across all linear extensions of a DAG, every source is a possible
    // first node and every sink a possible last node.
    const side=/首|第一|开头/.test(end)?1:0;
    const possible=nodes.filter(x=>!edges.some(edge=>edge[side]===x));
    const answer=possible.length===1?end+'是'+possible[0]+'。':
      end+'无法唯一确定，可能是'+possible.join('或')+'。';
    return {answer,state:{nodes,edges,possible},task:'按剩余约束核对首位或末位的全部候选。'};
  }
  return {answer:sequence.join('、'),state:{nodes,edges,sequence},task:'逐条核对先后约束，确认顺序唯一。'};
}

// Count on an integer time grid, keeping inclusion at the two endpoints
// separate. Out-of-range times and mixed units must go to a full reader.
function periodic(rows:string[]){
  if(rows.length!==1)return;
  const q=rows[0].normalize('NFKC').replace(/\s/g,'');
  if(!/每(?:隔)?\d+分钟/.test(q) || !/几次|多少次/.test(q) ||
     /跨|翌|第二天|暂停|除外|中途|停止|改|只给|过程|列出|小时|秒|解释|为什么|上午|下午|晚上|相差/.test(q))return;
  const parts=[...q.matchAll(/(\d{1,2}):([0-5]\d)(?!\d)/g)];
  const step=Number(/每(?:隔)?(\d+)分钟/.exec(q)?.[1]);
  if(!step || parts.length!==2 || q.match(/\d+/g)?.length!==5 || parts.some(m=>+m[1]>23))return;
  const [start,end]=parts.map(m=>60*Number(m[1])+Number(m[2]));
  const tail=q.slice(parts[1].index!+parts[1][0].length);
  // Require the first timestamp to be the origin of the same
  // recurrence, not an unrelated clock reading or a changed schedule.
  if(!/^.{0,12}每(?:隔)?\d+分钟([一-龥]{1,3})一次,\d{1,2}:\d{2}\1(?:过|了|过一次|了一次)?,\d{1,2}:\d{2}(?:之前|前|为止|\(含\))(?:还会|还要|共|还)?\1(?:多少次|几次),不(?:含|计|算)(?:最初|起初|第一|首次|起点)(?:那次|一次|次)?[?。]?$/.test(q))return;
  const exclude=/不(?:含|计|算)(?:最初|起初|第一|首次|起点)/.test(q);
  const include=/^(?:之)?前/.test(tail)?false:/^(?:含|为止|\(含)/.test(tail)?true:undefined;
  if(end<=start || include===undefined || !exclude || !/每(?:隔)?\d+分钟[一-龥]{0,5}一次/.test(q) ||
    /之后|还剩|负|分别|合计|一共.*和|日期|中断|每隔?半|列举|哪些|是否|推导|下一次/.test(q))return;
  const count=Math.floor((end-start-(include?0:1))/step);
  return {answer:count+'次。',state:{start,end,step,include,exclude,count},task:'按分钟核对步长及两个端点，检验最后一项符合且下一项超界。'};
}

export function discreteProjection(rows:string[]){
  if(!rows.length || rows.length>6 || rows.some(r=>r.length>120 || /[{}]|网址|链接|来源|翻译|英文|分行|公式|代码|不要|只报/.test(r)))return;
  return ordered(rows)??periodic(rows);
}
