import {projectRecords} from './site_assistant_relation.js';
// An ordered collection has identities, positions and optionally a measure.
// A projection never mutates order. Replay only fully parsed changes, and
// leave incomplete requests, ties or unknown operations to the caller.
type Row={name:string;seconds?:number};
const ordinal='零一二三四五六七八九';
const position=(n:string)=>(Number(n)||ordinal.indexOf(n))-1;
const ordinalPattern=/第([1-9一二三四五六七八九])(位|行|名|个)?/;
function collection(source:string):Row[]|undefined{
  if(!/排成|顺序|次序|排队|行序|原表|从上到下|用时[（(]秒[)）]|从左[到往]右|从前到后|按行/.test(source))return;
  // Isolate the declaration from the first edit. Keep a single baseline
  // even when a verb follows the list rather than introducing it.
  source=source.replace(/按([一-龥A-Za-z]{1,4}(?:、[一-龥A-Za-z]{1,4}){2,8})排列(?=[，,。]|$)/,'顺序是$1');
  const list=/(?:从左[到往]右|从前到后|排成|顺序|次序|依次|排队)(?:依次|分别)?(?:排成|是|为|如下)?[：:]?([一-龥A-Za-z]{1,4}(?:、[一-龥A-Za-z]{1,4}){2,8})(?=[。？?，,]|$)/.exec(source);
  if(list)return list[1].split('、').map(name=>({name}));
  // Accept a shared seconds header only for a complete named series.
  const shared=/(?:秒数|用时[（(]秒[)）])(?:原表)?(?:如下|为|是)[，,:：]([一-龥A-Za-z]{1,4}\d+(?:\.\d+)?(?:[，,、][一-龥A-Za-z]{1,4}\d+(?:\.\d+)?){2,8})(?=。|$)/.exec(source);
  if(shared)return shared[1].split(/[，,、]/).map(cell=>{
    const [,name,time]=/^([^\d]+)([\d.]+)$/.exec(cell)!;
    return {name,seconds:Number(time)};
  });
  const score=/(?:^|[，,:：]|从上到下(?:是|为)?)([一-龥A-Za-z]{1,4}\d+(?:\.\d+)?秒(?:、[一-龥A-Za-z]{1,4}\d+(?:\.\d+)?秒){2,8})(?=[。？?，,]|$)/.exec(source);
  if(score)return score[1].split('、').map(cell=>{
    const [,name,time]=/^([^\d]+)([\d.]+)秒$/.exec(cell)!;
    return {name,seconds:Number(time)};
  });
}
export function orderState(turns:readonly string[]){
  if(!turns.length || turns.length>10 || turns.some(t=>t.length>135 ||
     /(?:DNF|DNS|罚|撤销|回退|忽略|重新开始|假设|并列|同时|从后往前|解释|原因|为什么|几秒之差|分别|倒序|不算|先后顺序|倒过来|并且|分钟|只给数字)/i.test(t)))return;
  // A declared order is input, even when it is followed immediately
  // by a mutation. Split before resolving any ordinal in that mutation.
  const leading=/^[一-龥]{0,16}按([一-龥A-Za-z]{1,4}(?:、[一-龥A-Za-z]{1,4}?){2,8})的?(?:顺序|次序)(?:播放|播|排列|排好|摆放|出场)?[，,。](.+)$/.exec(turns[0]);
  if(leading && !/倒|逆|不按|没有|取消|不要|如果|假设/.test(turns[0].split('按')[0]))
    return orderState(['顺序是'+leading[1],leading[2],...turns.slice(1)]);
  // A compact declaration must specify both arity and item type.
  const compact=/^(?:把|将)?([一-龥A-Za-z]{3,9})([三四五六七八九3-9])[张件个位枚](?:牌|卡片|作品|物品|卡|人)按(?:这个|此)顺序排[，,](.+)$/.exec(turns[0]);
  if(compact && position(compact[2])+1===compact[1].length)
    return orderState(['顺序是'+[...compact[1]].join('、'),compact[3],...turns.slice(1)]);
  const declared=turns[0].match(/^(?:[一-龥]{0,12})依次(?:是|为|如下)?[：:]?([一-龥A-Za-z]{1,4}(?:、[一-龥A-Za-z]{1,4}){2,8})[，,](.+)$/);
  if(declared && /^(?:把|将)?[一-龥A-Za-z]{1,4}(?:提到|移到|放到|挪到)/.test(declared[2]) && !/从右|从后|倒序|降序/.test(turns[0]))
    return orderState(['顺序是'+declared[1],declared[2],...turns.slice(1)]);
  const rows=collection(turns[0]);
  if(rows?.some(row=>row.seconds!==undefined) && turns.some(t=>/倒数/.test(t)))return;
  if(!rows || new Set(rows.map(r=>r.name)).size!==rows.length)return;
  const baseline=rows.map(r=>r.name);
  const find=(name:string)=>rows.findIndex(r=>r.name===name);
  const actions:string[]=[];
  let referent:string|undefined;
  let query='';
  for(const [i,turn] of turns.entries()){
    query=turn.replace(/[?？。！]$/,'');
    if(rows.every(row=>row.seconds!==undefined)){
      if(/降序|慢到快|从慢|从大到小|越大越好|得分|分数/.test(query))return;
      query=query.replace(/^(?:我问|按(?:原来|最初)的行序[，,])(?=原表|第)/,'').replace(/^(?:那|按)?(?:没排序之?前|排序之?前|原表)(?:的)?(?=第.行[^，,、和]*$)/,'')
        .replace(/第([一二三四五六七八九1-9])快的?是?谁$/,'第$1名是谁')
        .replace(/([，,。])(?:新榜|现在的榜单)(?=第)/,'$1');
      if(referent && /^(?:把|将)?[他她]的(?:时间|用时)/.test(query))
        query=query.replace(/[他她]的(?:时间|用时)/,referent+'的用时');
      query=query.replace(/第([一二三四五六七八九1-9])行现在是谁$/,'第$1行是谁');
      // Resolve references against the last completed projection. A read
      // in a compound turn must observe the post-edit state exactly once.
    }
    // A declaration and an edit can share a turn. Only strip a complete
    // declared list. Resolve ordinal operands before applying the mutation.
    if(rows.every(r=>r.seconds===undefined)){
      const declaration=baseline.join('、');
      query=query.replace(/^(?:接着|然后|再)?(?:对调|调换|交换|互换)(首尾|头尾|两端)$/,'首尾交换，报新顺序')
        .replace(/^(?:把|将)?([一-龥A-Za-z]{1,4}?)(?:移|挪|调|放)到?第[一1]位?[，,](?:给|写|列出?|报)(?:出)?新(?:顺序|次序)$/,'$1移到最前，报新顺序')
        .replace(/^(?:此刻|现在|当前)?(倒数)?第([一二三四五六七八九1-9])[个张项件首](?:节目|项目|作品|物品|卡片|元素)(?:是哪一?个|是什么|是谁)$/,'$1第$2个');
      if(referent && /^(?:移除|删除|去掉)刚才(?:点到|选中|提到|查到)的(?:节目|作品|项目|卡片|元素)[，,](?:列出?|写|报)(?:剩下|当前|新)的?顺序$/.test(query))
        query=referent+'退出，报新顺序';
      // Canonicalize both orientations before resolving references.
      const read=/^(?:此时|现在|当前)?(从右边?数|倒数|从左边?数)?第([一二三四五六七八九1-9])[张项个位件首本枚](?:叫什么|是谁|是什么)?(?:[，,](?:单字回答|别说别的|只报名字|只要名称))?$/.exec(query);
      if(read){
        const at=position(read[2]);
        const entry=rows[read[1] && !read[1].includes('左')?rows.length-1-at:at];
        if(!entry || query.includes('单字') && entry.name.length!==1)return;
        query='第'+(find(entry.name)+1)+'位是谁';
      }
      if(referent)query=query.replace(/^(?:把|将)刚才(?:的|这个|那个|这一张|那张)(?:曲目|项目|作品|卡片|牌)?(?=移到|放到|挪到)/,referent);
      const swapping=/^(?:交换|对调)(?:当前|眼下|现在的?)?(倒数)?第([一二三四五六七八九1-9])[张个位件首项](?:和|与)(倒数)?第([一二三四五六七八九1-9])[张个位件首项]$/.exec(query);
      if(swapping){
        const pos=(rev:string,num:string)=>rev?rows.length-position(num):position(num)+1;
        query='第'+pos(swapping[1],swapping[2])+'和第'+pos(swapping[3],swapping[4])+'互换';
      }
      query=query.replace(/^(?:抽掉|拿走|去掉|移除)([一-龥A-Za-z]{1,4})后剩下怎么排$/,'$1退出，报新顺序')
        .replace(/^(?:把|将)?([一-龥A-Za-z]{1,4})(?:拿到|移到|放到|挪到)(?:开头|第一位|最前)(?:[，,]其他的?保持相对顺序)?$/,'$1移到最前，报新顺序')
        .replace(/^(?:把|将)?(?:最新|现在|当前)(?:的)?顺序的(头尾|首尾)(?:互换|对调|交换)[，,]列出来$/,'$1交换，报新顺序')
        .replace(/[，,]写新次序$/,'，报新顺序');
      if(!i && query.includes(declaration)){
        const tail=query.split(declaration);
        if(/按$/.test(tail[0]))tail[1]=tail[1]?.replace(/^排列(?=[，,。])/,'');
        if(tail.length===2 && /^[，,。](?:把|将|第|首尾|头尾|最)/.test(tail[1]) &&
           /移动|移到|调到|放到|交换|对调|互换/.test(tail[1]) && !/移动|交换|撤回|不要/.test(tail[0])){
          return orderState(['顺序是'+declaration,tail[1].slice(1),...turns.slice(1)]);
        }
      }
      query=query.replace(/^(?:此时|当前|现在)?第([1-9一二三四五六七八九])[项个张件本幅](?:是哪个|是什么|是谁)$/,'第$1位是谁')
        .replace(/([,，])(?:重排|列新顺序|列出新次序)$/,'$1报新顺序');
      // Normalize both operands against the same pre-edit order.
      if(/^(?:在)?(?:新|当前|现在的)?顺序(?:里|中|上)?(?:交换|对调|互换)中间[两二2][项个位人张件本](?:[，,]请?(?:列全|列出顺序|报顺序))?$/.test(query)){
        if(rows.length%2!==0)return;
        const mid=rows.length/2;
        query=rows[mid-1].name+'和'+rows[mid].name+'互换，报新顺序';
      }
      // Resolve both current ordinals before either row is mutated.
      const slots=/^(?:把|将)?(?:现在|当前|目前)?(?:排在?)?(第[一二三四五六七八九1-9]|最后一?|最前一?)[个位项件张]?的?(?:和|与)(?:排在?)?(第[一二三四五六七八九1-9]|最后一?|最前一?)[个位项件张]?的?(?:位置)?(?:互换|交换|对调)(?:[，,](?:列出来|列全|报新顺序))?$/.exec(query);
      if(slots){
        const slot=(s:string)=>s.startsWith('最后')?rows.length:s.startsWith('最前')?1:position(s.slice(1))+1;
        query='顺序里第'+slot(slots[1])+'和第'+slot(slots[2])+'互换';
      }
      query=query.replace(/^(?:现在|当前|此时)?哪一?[个位项件张本幅]排在?第([一二三四五六七八九1-9])(?:位)?(?:[，,]只(?:要|报|给)名[称字])?$/,'第$1位是谁');
      const pair=/^(?:在)?(?:新|当前|现在的)?顺序(?:里|中|上)?(?:把|将)?第([一二三四五六七八九1-9])(?:位|个)?(?:和|与)第([一二三四五六七八九1-9])(?:位|个)?(?:互换|交换|对调)(?:[，,](?:报|列|发|给出)(?:完整|新|完整的)?(?:顺序|队列|名单|全))?$/.exec(query);
      if(pair){
        const a=rows[position(pair[1])],b=rows[position(pair[2])];
        if(!a||!b||a===b)return;
        query=a.name+'和'+b.name+'互换，报新顺序';
      }
      if(/^(?:原先|最初|原来)排头的?(?:现在|目前)?(?:是|排)?第几[个位]?$/.test(query))
        query=baseline[0]+'排第几位';
      query=query.replace(/^(?:把|将)?第([一二三四五六七八九1-9])位(?:调|移|挪|放)到第[一1]位[，,](?:列队|列出顺序|列全|报顺序)$/,'把第$1个移到最前，报新顺序');
      const action=/^((?:把|将)?)(头一?|第一|最后一?|第[一二三四五六七八九1-9])([个件张本幅项])((?:移到|放到|挪到)(?:最前|最后|末尾|最左|最右))([，,].*)$/.exec(query);
      if(action){
        const n=action[2].startsWith('头')?0:action[2].startsWith('最后')?rows.length-1:position(action[2].slice(1));
        if(!rows[n])return;
        query=rows[n].name+action[4].replace('放到','移到')+action[5];
      }
    }
    if(!i){
      if(/更正|移到|离队|互换|调换|改成|移至|交换/.test(query))return;
      query=query.split(/[，,。]/).at(-1)!;
      const first=orderQuery(query,rows);
      referent=first && rows.some(row=>row.name===first)?first:undefined;
      continue;
    }
    const both=/^(?:按|看|按着)?(?:没排序前|排序前|原始顺序|原表)(?:的)?第([一二三四五六七八九1-9])行(?:又)?是?谁[，,、和](?:用时|成绩)?(?:多少|几)秒$/.exec(query);
    if(both && !actions.length){
      const row=rows[position(both[1])];
      if(row?.seconds===undefined)return;
      referent=row.name;
      if(i===turns.length-1)return {value:row.name+'，'+row.seconds+' 秒。',state:{baseline,actions,rows,query}};
      continue;
    }
    const clauses=query.split(/[，,。；;]/);
    if(clauses.length>3)return;
    query=clauses.pop()!;
    if(/^(?:其他|其余)(?:[一-龥]{0,2}保持相对顺序|相对(?:顺序|次序)不变)$/.test(clauses.at(-1)??''))clauses.pop();
    if(/^按(?:刚改|现在|当前)的(?:顺序|次序)$/.test(clauses.at(-1)??''))clauses.pop();
    if(clauses.length>1)return;
    if(!clauses.length){
      const result=orderQuery(query,rows);
      if(!result)return;
      referent=rows.some(row=>row.name===result)?result:undefined;
      continue;
    }
    const change=clauses[0].replace(/^(?:如果|现在|把|将)+/,'');
    const remove=/^([一-龥A-Za-z]{1,4})(?:离队|退出|出队)$/.exec(change);
    const move=/^([一-龥A-Za-z]{1,4})(?:移到|移至|挪到|挪至|回到|排到|调到)(最左边?|最右边?|最前|队首|队头|队尾|最后|末尾)$/.exec(change.replace(/^让/,''));
    const swap=/^([一-龥A-Za-z]{1,4})(?:与|和)([一-龥A-Za-z]{1,4})(?:的行|的位置)?(?:互换|交换|对调)$/.exec(change);
    const edit=/^(第[1-9一二三四五六七八九][行位]|[一-龥A-Za-z]{1,4}?)(?:的用时|用时)?(?:订正为|更正为|改为|改成|变为)(\d+(?:\.\d+)?)秒$/.exec(change);
    const insert=/^([一-龥A-Za-z]{1,4})(?:提到|移到|放到|挪到)([一-龥A-Za-z]{1,4}?)(?:之)?(前|后)$/.exec(change);
    if(insert && !move && rows.every(row=>row.seconds===undefined)){
      const from=find(insert[1]);
      if(from<0 || find(insert[2])<0 || insert[1]===insert[2])return;
      const [entry]=rows.splice(from,1);
      rows.splice(find(insert[2])+(insert[3]==='后'?1:0),0,entry);
    }else if(remove || move){
      const id=find((remove??move)![1]);
      if(id<0)return;
      const [entry]=rows.splice(id,1);
      if(move){
        if(/前|首|头|左/.test(move[2]))rows.unshift(entry);
        else rows.push(entry);
      }
    }else if(/^(首尾|头尾|两端|最左(?:和|与)最右|最前(?:和|与)最后)(?:互换|交换|对调)$/.test(change) && rows.length>=2){
      const last=rows.length-1;
      [rows[0],rows[last]]=[rows[last],rows[0]];
    }else if(swap){
      const a=find(swap[1]),b=find(swap[2]);
      if(a<0||b<0||a===b)return;
      [rows[a],rows[b]]=[rows[b],rows[a]];
    }else if(edit){
      const ix=ordinalPattern.exec(edit[1]);
      const row=rows[ix?position(ix[1]):find(edit[1])];
      if(row?.seconds===undefined || !Number.isFinite(Number(edit[2])))return;
      row.seconds=Number(edit[2]);
    }else return;
    actions.push(change);
    const updated=orderQuery(query,rows);
    if(!updated)return;
    referent=updated && rows.some(row=>row.name===updated)?updated:undefined;
  }
  const value=orderQuery(query,rows);
  if(value)return {value,state:{baseline,actions,rows,query}};
}

function orderQuery(query:string,rows:Row[]){
  // Use the same immutable identity-to-value map for both rank
  // projections and aggregate reads. Only accept an explicit simple span.
  if(/^(?:现在|这回|此时|当前|新榜)?(?:第一名?|最快的?)(?:和|跟|与|到)(?:最后一?名?|最慢的?)(?:耗时|用时|时间)?相?差(?:几|多少)秒$/.test(query) &&
      rows.length>=2 && rows.every(r=>r.seconds!==undefined)){
    const ms=rows.map(r=>Math.round(r.seconds!*1000));
    if(ms.some((v,i)=>!Number.isSafeInteger(v) || v<=0 || v/1000!==rows[i].seconds))return;
    const ordered=ms.slice().sort((a,b)=>a-b);
    const range=ordered.at(-1)!-ordered[0];
    if(range+Math.min(...ms)===Math.max(...ms))return range/1000+'秒';
  }
  if(!rows.length || /还是最初|原始|最早|和|与|[，,；;]|不变|第.+第|几秒.*谁|谁.*几秒/.test(query))return;
  if(/^(?:请|再)?(?:列一下(?:全队|队伍|顺序)?|列出来|报新顺序|列出新顺序)$/.test(query) && rows.every(r=>r.seconds===undefined))
    return rows.map(r=>r.name).join('、');
  const neighbor=/^([一-龥A-Za-z]{1,4}?)(左|右)边?(?:紧挨着|相邻的|紧邻的)(?:是)?谁$/.exec(query);
  if(neighbor && rows.every(r=>r.seconds===undefined)){
    const index=rows.findIndex(r=>r.name===neighbor[1]);
    if(index>=0)return rows[index+(neighbor[2]==='左'?-1:1)]?.name;
    return;
  }
  const lookup=/^([一-龥A-Za-z]{1,4}?)(?:卡|牌)?(?:现在|目前)?排第几([个位张行])$/.exec(query);
  if(lookup && rows.every(r=>r.seconds===undefined)){
    const i=rows.findIndex(r=>r.name===lookup[1]);
    if(i>=0)return '第'+(i+1)+lookup[2];
  }
  if(/^(?:按|读出|列出)?(?:现在|当前)?(?:的)?(?:顺序|次序|行序)(?:是|呢|念一遍|列出来|读出来)?$/.test(query))
    return rows.map(r=>r.name).join('、');
  // Do not mistake a request for an attribute or a relative difference for
  // a projection of the row itself. Match the entire requested projection.
  const projection=query.replace(/^(?:请问|现在|当前|那么|那|按速度|速度|按用时)+/,'');
  if(!/^(?:谁(?:的用时)?最快|谁(?:排在|排|是)?第[1-9一二三四五六七八九](?:位|名|个|行)?(?:最快)?|第[1-9一二三四五六七八九](?:位|名|个|行)?(?:最快的?)?(?:是谁|谁|(?:的)?(?:用时|时间|成绩)?(?:是|为)?(?:多少秒?|几秒)))$/.test(projection))return;
  const match=ordinalPattern.exec(query);
  if(!match && !/^谁(?:的用时)?最快$/.test(query))return;
  const rank=/最快|速度|第.[名]/.test(query);
  if(rank && (rows.some(r=>!r.seconds)||new Set(rows.map(r=>r.seconds)).size!==rows.length))return;
  const view=rank?[...rows].sort((a,b)=>a.seconds!-b.seconds!):rows;
  const row=view[match?position(match[1]):0];
  if(!row)return;
  if(/谁/.test(query) && !/多少|用时多少|时间多少|成绩|和|几秒/.test(query))return row.name;
  if(row.seconds && /多少|几秒/.test(query) && !/谁|相差|差多少|几秒钟后/.test(query))return row.seconds+'秒';
}

// A rank is a read-only projection. A cell edit targets a stable identity
// resolved against the requested view before the edit, never a sorted copy.
export function measuredOrder(turns:readonly string[]){
  if(!turns.length || turns.length>8 || turns.some(q=>q.length>130 || /并列|倒数|同时|不算|如果|假如|为什么|解释|只给|分别|最初值|撤销|回退|忽略|之前的|[{}<>]/.test(q)))return;
  const start=turns[0].replace(/\s/g,'');
  const list=/^(?:原表|表格|展示|显示|行序|顺序|原始|从上到下|数据|列表|表中).{0,10}?(?:是|为|[:：])?([甲乙丙丁戊己庚辛壬癸A-Za-z]\d{1,7}(?:分|次|个|件|票)(?:[、，,][甲乙丙丁戊己庚辛壬癸A-Za-z]\d{1,7}(?:分|次|个|件|票)){2,8})[，,。](.*)$/.exec(start);
  if(!list || /\d|减|加|不|换/.test(start.slice(0,start.indexOf(list[1]))))return;
  const unit=list[1].slice(-1);
  const initial=list[1].split(/[、，,]/);
  if(initial.some(c=>!c.endsWith(unit)))return;
  const values=new Map(initial.map(c=>[c[0],Number(c.slice(1,-1))]));
  if(values.size!==initial.length)return;
  const original=[...values.keys()],display=original.slice();
  const direction=/从多到少|从高到低|从大到小|降序/.test(list[2])?-1:
    /从少到多|从低到高|从小到大|升序/.test(list[2])?1:0;
  if(!direction)return;
  const get=(key:string)=>values.get(key)!;
  const rank=()=>projectRecords([
    ...display.map(key=>({kind:'append' as const,key,value:get(key)})),
    {kind:'sort',direction:direction===1?'asc':'desc'},
  ])!.rows.map(row=>row.key);
  const identifiers='['+original.join('')+']';
  const swap=new RegExp('^('+identifiers+')[和与、]?('+identifiers+')(?:这?两)?行(?:互换|交换|对调|调换)$');
  const minus=new RegExp('^('+identifiers+')(?:减去?|[-−])('+identifiers+')(?:的?(?:有符号)?(?:差值?|结果))?$');
  let operands:string[]|undefined,answer='';
  for(const [i,turn] of turns.entries()){
    answer='';
    let moved=false;
    const clauses=(i?turn:list[2]).replace(/\s|[？?！。]$/g,'').split(/[，,。；;]/);
    for(const part of clauses){
      if(answer)return;
      const q=part.replace(/^(?:请|把|将|报|问|给出|告诉我|请问|现在)+/,'');
      if(!i && /^按(?:次数|数量|件数|个数|票数|得分|分数)?(?:从多到少|从高到低|从大到小|降序|从少到多|从低到高|从小到大|升序)(?:排列|排|排序)?$/.test(q))continue;
      if(i && /^(?:更正一下|按刚才改过的数|按新数据|按更正后的数据)$/.test(q))continue;
      const edit=/^(?:(原表|原来|展示|显示|当前|榜单)的?)?第([一二三四五六七八九1-9])(行|位|名)(?:(减去?|加上?|改为|改成)(\d{1,7})(次|分|票|个|件)?|(不变))$/.exec(q);
      if(i && edit){
        const [,view,n,kind,op,amount,label,keep]=edit;
        if(label && label!==unit || kind==='位' && !view || view && kind==='名' && view!=='榜单')return;
        const name=(kind==='名'||view==='榜单'?rank():view==='原表'||view==='原来'?original:display)[position(n)];
        if(!name)return;
        if(keep)continue;
        const next=op.startsWith('减')?get(name)-Number(amount):op.startsWith('加')?get(name)+Number(amount):Number(amount);
        if(next<0)return;
        values.set(name,next);
        continue;
      }
      const exchange=swap.exec(q);
      if(i && exchange && exchange[1]!==exchange[2]){
        const a=display.indexOf(exchange[1]),b=display.indexOf(exchange[2]);
        [display[a],display[b]]=[display[b],display[a]];
        moved=true;
        continue;
      }
      const query=/^(?:谁(?:排在?|是)?)?(第([1-9一二三四五六七八九])名?|头名|榜首)(?:现在)?(?:是谁|是哪位)?$/.exec(q);
      if(query){
        const name=rank()[query[2]?position(query[2]):0];
        if(!name || new Set(values.values()).size!==values.size)return;
        answer=name+'，'+get(name)+unit+'。';
        continue;
      }
      const diff=minus.exec(q);
      if(diff)operands=diff.slice(1);
      else if(operands && /^(?:仍|还|依旧)(?:是|用|按)?(?:刚才的|同一个|原来的)(?:减法|算式|差值)$/.test(q))continue;
      else if(operands && /^(?:把)?(?:减法|方向|相减顺序)?反过来(?:算|减)?$/.test(q))operands=operands.slice().reverse();
      else if(!operands || !moved || !/^(?:数值|差值|结果)(?:会变吗|变不变|是否改变)$/.test(q))return;
      if(!operands)return;
      const [a,b]=operands;
      const delta=get(a)-get(b);
      answer=(!diff && moved?'行序改变不影响按名字相减的结果。':'')+a+' − '+b+' = '+(delta>0?'+':'')+delta+unit+'。';
    }
    if(!answer)return;
  }
  return {answer,state:{original,display,unit,values:Object.fromEntries(values),ranking:rank(),operands}};
}
