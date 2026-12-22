// A relation keeps row identity apart from the value and the display
// position. All views are derived from the active records on each read.
// This module has no transcript, provider, or persistence dependencies.
export type RecordAction =
  | {kind:'append';key:string;value?:number}
  | {kind:'assign';key:string;value:number}
  | {kind:'distinct';keep:'first'|'last'}
  | {kind:'sort';direction:'asc'|'desc'};

export function projectRecords(actions:readonly RecordAction[]){
  const records:{id:number;key:string;value?:number}[]=[];
  let direction:'asc'|'desc'|undefined;
  let keep:'first'|'last'|undefined;
  for(const action of actions){
    switch(action.kind){
      case 'append':
        if(!action.key || records.length>=128 ||
           action.value!==undefined && !Number.isFinite(action.value))return;
        records.push({id:records.length+1,key:action.key,value:action.value});
        break;
      case 'assign': {
        const match=records.filter(row=>row.key===action.key);
        if(match.length!==1 || !Number.isFinite(action.value))return;
        match[0].value=action.value;
        break;
      }
      case 'sort': direction=action.direction;break;
      case 'distinct': keep=action.keep;break;
    }
  }
  if(!records.length || direction && records.some(row=>row.value===undefined))return;
  const keys=new Map<string,number>();
  if(keep)for(const {key,id} of records)if(keep==='last'||!keys.has(key))keys.set(key,id);
  const visible=records.filter(row=>!keep || keys.get(row.key)===row.id);
  if(direction)visible.sort((a,b)=>(direction==='asc'?1:-1)*(a.value!-b.value!) || a.id-b.id);
  let rank=0;
  const rows=visible.map(({id,key,value},i)=>{
    if(!i || value!==visible[i-1].value)rank=i+1;
    return {id,key,value,position:i+1,rank:direction?rank:undefined};
  });
  return {records,rows};
}

// A short in-memory table may be queried repeatedly, independent of an
// external ranking. Parse every clause or delegate the entire read. Never
// interpret a partial parse as permission to skip a lookup.
export function recordProjection(turns:readonly string[]){
  if(!turns.length || turns.length>9 || turns.some(s=>s.length>165 || /https?:|官网|官方|WCA|查[询找]|来源|规则|解释|原因|为什么|[<>\x60{}]/i.test(s)))return;
  if(!turns[0].includes('、'))return;
  const input=turns.map(t=>t.replace(/\s/g,'').replace(/[。？?！!]$/,''));
  const [head,...later]=input;
  const table=/^(?:(?:[一二三四五六七八九十0-9]+人(?:的)?|各自|以下)?(?:用时|耗时|时间|成绩)[，：:,])?([一-龥A-Za-z]{1,6}\d{1,6}(?:\.\d{1,3})?秒(?:、[一-龥A-Za-z]{1,6}\d{1,6}(?:\.\d{1,3})?秒){1,11})[，,。](.+)$/.exec(head);
  const series=/^(?:(?:原始|原|初始|工单|订单|输入|数据|样本|商品|批次|任务|项目|用户|报名)?(?:清单|序列|编号|列表|记录))(?:是|为|[：:])([a-zA-Z0-9_-]{1,16}(?:、[a-zA-Z0-9_-]{1,16}){1,23})[，,。](.+)$/.exec(head);
  const declaration=table??series;
  if(!declaration)return;
  const actions:RecordAction[]=[];
  for(const token of declaration[1].split('、')){
    const m=table && /^([^0-9]+)(\d+(?:\.\d+)?)秒$/.exec(token);
    if(m && actions.some(a=>a.kind==='append' && a.key===m[1]))return;
    actions.push({kind:'append',key:m?m[1]:token,value:m?Number(m[2]):undefined});
  }
  let answer='';
  let readout:'ranking'|'row'|'rank'|'distinct'|'count'='ranking';
  for(const [i,text] of [declaration[2],...later].entries()){
    answer='';
    const parts=text.split(/[，,。；;]/);
    for(const [j,part] of parts.entries()){
      if(!part || answer)return;
      const last=j===parts.length-1;
      if(table){
        if(!i && !j){
          const ranking=part.replace(/^(?:请|帮我)?(?:按照|按)?(?:标准)?竞赛(?:排名|名次|排序)(?:方式|法)?/,'');
          if(ranking===part || ranking && !/^(?:列出?|给出|报出?|显示|输出|写出)(?:[姓名字选手名次排和及与、]+)$/.test(ranking))return;
          actions.push({kind:'sort',direction:'asc'});
          const view=projectRecords(actions)!;
          answer=view.rows.map(row=>'第'+row.rank+'名 '+row.key).join('，');
          continue;
        }
        const edit=/^(?:要是|如果|假设|把|将)?([一-龥A-Za-z]{1,6}?)(?:被|的用时)?(?:更正|改|修改|调整)(?:为|成)(\d{1,6}(?:\.\d{1,3})?)秒$/.exec(part);
        if(edit && !last){actions.push({kind:'assign',key:edit[1],value:Number(edit[2])});continue;}
        if(!last && /^(?:假设|仍然?|继续)?按(?:原始|输入|录入)先后稳(?:排|定排序)$/.test(part))continue;
        const read=/^(?:这[次回]|现在|目前|这个榜|榜上)?(有)?第([一二三四五六七八九]|[1-9]\d?)(名|行)(?:的)?(?:人吗|吗|是谁|是哪位|是哪个)$/.exec(part);
        if(!read || !last || !actions.some(a=>a.kind==='sort'))return;
        const view=projectRecords(actions);
        if(!view)return;
        const n=Number(read[2])||'零一二三四五六七八九'.indexOf(read[2]);
        readout=read[3]==='名'?'rank':'row';
        const match=view.rows.filter(row=>(read[3]==='名'?row.rank:row.position)===n);
        answer=match.length?match.map(row=>row.key).join('、'):'没有第'+read[2]+read[3]+'。';
      }else{
        const add=/^(?:给|在)?(?:原|当前|新)?(?:清单|列表|序列|记录)?(?:末尾|最后)?(?:补|加|追加)(?:上|入)?(?:一个)?([a-zA-Z0-9_-]{1,16})$/.exec(part);
        if(add && !last){actions.push({kind:'append',key:add[1]});continue;}
        const take=/^(?:改为|换成|继续|仍然?)?(?:按|保留)(第一|首|最后一|末)(?:次)(?:出现)?(?:的)?(?:顺序)?(?:去重)?(?:呢)?$/.exec(part);
        if(take && last && (i || part.includes('去重'))){
          readout='distinct';
          actions.push({kind:'distinct',keep:/^(?:第一|首)$/.test(take[1])?'first':'last'});
          answer=projectRecords(actions)?.rows.map(row=>row.key).join('、')??'';
          continue;
        }
        const count=/^(?:新|当前)?(?:清单|列表|序列|记录)(?:中|里)([a-zA-Z0-9_-]{1,16})(?:总共|一共)?出现(?:了)?(?:几|多少)(?:次|回)$/.exec(part);
        if(!count || !last)return;
        const view=projectRecords(actions);
        if(!view)return;
        readout='count';
        answer=String(view.records.filter(row=>row.key===count[1]).length);
      }
    }
    if(!answer)return;
  }
  // Present only the independent inputs to the checker. Interleaving
  // source rows with multiple derived views invites double counting.
  const view=projectRecords(actions);
  if(!view)return;
  const state={readout,base:view.records.map(({key,value})=>value===undefined?key:[key,value])};
  const task=readout==='count'
    ?'按用户操作核对 base 原始列表，每次追加只计一次，展示去重不改变底表。只核验所问键的出现次数。'
    :readout==='distinct'
    ?'按用户操作核对 base 原始列表，以最后指定的去重规则检查显示顺序。'
    :'按用户输入核对 base 更新后的行。并列采用竞赛排名，行号按稳定排序。核验最后一问指定的字段。';
  return {answer,state,task};
}
