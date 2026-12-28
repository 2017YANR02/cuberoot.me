// Both sides of a transfer must balance. Only user-supplied operations
// change stock. A request for probability or a subtotal is a read.
export function inventoryProjection(lines:readonly string[]){
  const seed=/^盒(?:子)?(?:里|中|内)有(\d{1,5})(个|枚|颗)([黑白红黄蓝绿橙紫灰粉])色(棋子|小球|小方块|齿轮|拼片|磁块|珠子|积木)和(\d{1,5})\2([黑白红黄蓝绿橙紫灰粉])色\4,(.+)$/.exec(lines[0]??'');
  if(!seed||seed[3]===seed[6]||!+seed[1]||!+seed[5])return;
  const [,a,unit,left,item,b,right,initial]=seed;
  const start=new Map([[left,+a],[right,+b]]);
  const snapshots=[new Map(start)];
  let result;
  for(const raw of [initial,...lines.slice(1)]){
    const parts=raw.replace(/[?。!]$/,'').split(',');
    const query=parts.pop()!;
    for(const part of parts){
      if(/^(?:等概率|随机)(?:抽取|取|拿出?)一[个枚颗]$/.test(part)&&raw===initial)continue;
      if(/^(?:撤销|取消)(?:上一步|上次操作|刚才的操作)$/.test(part)){
        if(snapshots.length===1)return;
        snapshots.pop();continue;
      }
      const move=/^(?:现在|又|再)?(?:从(?:盒内|盒里|桌上))?(取出|拿走|拿出|放回)(\d{1,5})(个|枚|颗)(.)色(.+?)(?:放在桌上)?$/.exec(part);
      if(!move||move[3]!==unit||move[5]!==item||!start.has(move[4])||!+move[2])return;
      const back=move[1]==='放回';
      if(back?/从盒|放在桌上/.test(part):part.includes('从桌上'))return;
      const next=new Map(snapshots.at(-1)!);
      const value=next.get(move[4])!+(back?1:-1)*Number(move[2]);
      if(value<0||value>start.get(move[4])!)return;
      next.set(move[4],value);
      snapshots.push(next);
    }
    const current=snapshots.at(-1)!;
    const total=current.get(left)!+current.get(right)!;
    const target=query.replace(/^(?:那么现在|现在|取出以后|拿走之后|此刻|此时|这时|最后|目前)/,'');
    const probability=/^(?:取到|抽到)(.)色(.*?)的概率(?:为|是)?百分之(?:几|多少)$/.exec(target);
    const count=/^盒(?:子)?(?:内|里|中)(?:两种颜色的|两色|剩余的|所有|剩下的)?(.*?)(?:合起来|总共|合计|一共|还|共)?有(?:几|多少)(个|枚|颗)(.*)$/.exec(target);
    let value:number,output=unit;
    if(probability&&total&&current.has(probability[1])&&(!probability[2]||probability[2]===item)){
      const n=current.get(probability[1])!;
      if(n*10000%total)return;
      value=n*100/total;output='%';
    }else if(count&&count[2]===unit&&!(count[1]&&count[3])){
      const label=count[1]||count[3];
      if(!label||label===item)value=total;
      else if(current.has(label[0])&&label===label[0]+'色'+item)value=current.get(label[0])!;
      else return;
    }else return;
    result={state:{view:'inventory',unit:output,item,total,[left]:current.get(left)!,[right]:current.get(right)!},
      value:String(value)+(output==='%'?'':' ')+output+'。'};
  }
  return result;
}
