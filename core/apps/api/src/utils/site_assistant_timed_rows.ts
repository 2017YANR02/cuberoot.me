// Immutable identity and independent order vectors. A result correction
// invalidates ranks, not the order of the source rows.
export function projectTimedRows(turns:readonly string[]){
  const [source]=turns;
  if(!/名次|第.{1,2}名|第.{1,2}行/.test(source) || !/秒/.test(source))return;
  const data=source.replace(/^(?:[二三四五六七八九十两\d]+人)?(?:各自)?(?:用时|成绩)(?:依次|分别)?[为是：:]?/,'');
  const entries=[...data.matchAll(/(?:^|[,，、:：])([\u4e00-\u9fffA-Za-z]{1,6})(\d+(?:\.\d{1,2})?)(秒)?(?=[,，、。?？]|$)/g)];
  if(entries.length<2 || entries.length>20 || !entries.at(-1)?.[3] ||
    !entries.every(m=>m[3]) && entries.slice(0,-1).some(m=>m[3]) ||
    entries.length!==(data.match(/\d+(?:\.\d+)?(?=秒?[,，、。?？]|$)/g)??[]).length ||
    /倒数|从慢|降序|并列|淘汰|原因|解释|差|过程|同时列|删除|插入|增加|成绩单|为何|分钟|毫秒|DN[FS]/i.test(turns.join('')) ||
    /加罚|罚时|取消|撤销/.test(source))return;
  const original=entries.map(m=>m[1]), display=original.slice();
  const times=new Map(entries.map(m=>[m[1],Number(m[2])]));
  const penalties=new Map<string,number>();
  if(original.some(s=>/^(?:有|其中|比如|依次|分别|选手为|表中|成绩为)/.test(s)) ||
     times.size!==entries.length || [...times.values()].some(t=>t<=0))return;
  const names=original.join('|');
  for(const [i,q] of turns.entries()){
    if(!i)continue;
    if(/新话题|重新开始|恢复|不换|不交换|换回|最初成绩/.test(q))return;
    const edit=new RegExp('('+names+')(?:的)?(?:成绩|用时)?(?:实际|其实|改|改成|应)?(?:为|是|成)([0-9]+(?:[.][0-9]{1,2})?)秒').exec(q);
    const swap=new RegExp('('+names+')(?:和|与|跟)('+names+')(?:交换|互换|对调)(?:显示)?(?:行|顺序|位置)').exec(q);
    const penalty=new RegExp('('+names+')(?:的)?(?:用时|成绩)?(?:被)?(?:加罚|罚时)(?:2|两|二)秒').exec(q);
    const undo=/^(?:撤掉|撤销|取消|去掉)(?:刚才的|上次的)?罚时[，,]/.test(q);
    if([edit,swap,penalty,undo].filter(Boolean).length>1 ||
       (q.match(/秒/g)?.length??0)!==Number(!!edit || !!penalty))return;
    if(penalty){
      if(penalties.has(penalty[1]))return;
      penalties.set(penalty[1],2);
      continue;
    }
    if(undo){
      if(penalties.size!==1)return;
      penalties.clear();
      continue;
    }
    if(/罚|取消|撤销/.test(q) || edit && penalties.has(edit[1]))return;
    if(edit && Number(edit[2])>0)times.set(edit[1],Number(edit[2]));
    else if(swap){
      const a=display.indexOf(swap[1]),b=display.indexOf(swap[2]);
      [display[a],display[b]]=[display[b],display[a]];
    }else if(!/^(?:我问的|换成|若是|那|再|表中|按|原表|第|只看)/.test(q) || /改|更正|换位|对调/.test(q))return;
  }
  for(const [name,extra] of penalties)times.set(name,Number((times.get(name)!+extra).toFixed(2)));
  if(new Set(times.values()).size!==times.size)return;
  const ranks=original.slice().sort((a,b)=>times.get(a)!-times.get(b)!);
  const q=turns.at(-1)!;
  // The same ranking also resolves a winner query after a correction.
  // Do not mistake a request for the winner for a request for their time.
  const winner=/^(?:那么|那么现在|现在|当前|这时|此时)?(?:谁|哪位)(最[快慢])(?:呢|了)?[？?。]?$/.exec(q.split(/[，,。:：]/).filter(Boolean).at(-1)??'');
  if(winner && !/还要|再给|以及|分别|各自|多少|几秒|从快|第.{0,2}行/.test(q))
    return {value:winner[1]==='最快'?ranks[0]:ranks.at(-1)!,state:{original,display,ranks,times:Object.fromEntries(times)}};
  if(/最快|最慢/.test(turns.join('')))return;
  // Only a name projection can be fulfilled by this reducer. Defer
  // questions asking for extra columns, reasons or additional conditions.
  const projection=q.split(/[,，。:：]/).at(-1)?.replace(/[？?。]$/,'')??'';
  const state={original,display,ranks,times:Object.fromEntries(times)};
  if(/从快到慢(?:列|排)(?:出)?(?:姓名|名字)(?:就够了|即可)?$/.test(projection) && !/第|和|以及|再给/.test(q))
    return {value:ranks.join('、'),state};
  const lookup=/^(原表|原始|表中)?第([一二三四五六七八九十]|\d+)行(?:的人)?(?:实际|现在)?(?:排)?第几名$/.exec(projection);
  if(lookup){
    const idx=Number(lookup[2])||'零一二三四五六七八九十'.indexOf(lookup[2]);
    const name=(lookup[1]?.startsWith('原')?original:display)[idx-1];
    if(name)return {value:name+'排第'+(ranks.indexOf(name)+1)+'名。',state};
    return;
  }
  if(!/^(?:现在|这时|谁排|那么|那|请问|谁是|哪一位|按|原表|原始|表中|我问的|换成|若是|只看|再|和|与|、|分别|又|名次|第(?:[一二三四五六七八九十]|[1-9]\d?)(?:名|行)?|是谁|是哪位|呢)+$/.test(projection))return;
  const views=[...projection.matchAll(/(?:名次)?第([一二三四五六七八九十]|\d+)(名|行)?/g)];
  if(views.length!==(q.match(/第/g)?.length??0) || !views.length || views.some(v=>!v[2] && !v[0].startsWith('名次') && !projection.includes('谁排'+v[0])))return;
  const labels=views.map(v=>{
    const pos=Number(v[1])||'零一二三四五六七八九十'.indexOf(v[1]);
    return (v[2]==='行'?/原表|原始/.test(q)?original:display:ranks)[pos-1];
  });
  if(labels.some(v=>!v))return;
  return {value:labels.join('、'),state};
}
