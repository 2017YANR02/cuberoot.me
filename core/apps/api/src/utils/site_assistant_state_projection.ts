import {scopedUndo} from './site_assistant_operand_lineage.js';

// Only a fully decoded prefix may be executed. Keep the state and its
// requested view separate: asking about availability does not consume it.
type Capacity={limit:number;occupied:number;pending?:number};
type Movement={kind:'propose'|'add'|'release';amount:number};
function transition(state:Capacity,move:Movement){
  const {kind,amount}=move;
  if(!Number.isSafeInteger(amount)||amount<=0)return;
  if(kind==='propose')return state.pending===undefined?{...state,pending:amount}:undefined;
  if(kind==='add' && state.pending!==undefined && state.pending!==amount)return;
  const occupied=state.occupied+(kind==='add'?amount:-amount);
  if(occupied<0 || occupied>state.limit)return;
  return kind==='add'?{limit:state.limit,occupied}:{...state,occupied};
}

export function capacityProjection(rows:string[]){
  if(rows.length<2 || rows.length>7 || rows.some(r=>r.length>108))return;
  const restore=scopedUndo(rows);
  if(restore && !/停用|封闭|关闭|减少|禁用/.test(rows.at(-2)!))return;
  const input=restore?.conditions??rows;
  const normalize=(s:string)=>s.normalize('NFKC').replace(/[。?\s]/g,'').replace(/[;、]/g,',');
  const head=normalize(input[0]).match(/^(?:[一-龥]{0,10})?(?:共有|共|有|总容量为)(\d{1,7})个?(格口|格|车位|位置|座位|席位|名额|柜子),已(?:经)?(?:占用|占|用掉|使用)(\d{1,7})(?:个|格|位|席|个格口)?(?:,(.+))?$/);
  if(!head || /每|分别|各|只有|还有|剩|另外|不|假如|如果|半|双/.test(head[0].split(/\d/)[0]))return;
  let state:Capacity={limit:+head[1],occupied:+head[3]};
  if(state.occupied>state.limit)return;
  const turns=[head[4]??'',...input.slice(1).map(normalize)];
  if(restore)turns.push(normalize(restore.question));
  const events:Movement[]=[];
  // A question about introducing a group is prospective. Only a later
  // assertion that it was introduced may apply that same group to stock.
  for(const [i,q] of turns.entries()){
    const before=events.length;
    let view='';
    for(const [j,c] of q.split(',').entries()){
      if(!c)continue;
      const read=c.match(/(?:还差|差|还缺|还剩|还空|会空|空|剩下|已用|已占|占用|使用|利用)(?:了)?(?:几|多少)(?:个|格|位|席|个格口|个座位|个车位|个名额)?$/);
      if(read){
        if(view || j!==q.split(',').length-1)return;
        view=read[0];
      }
      const part=(read?c.slice(0,read.index):c).replace(/^只(?:说|报|给出)$/,'');
      if(!part)continue;
      const exit=part.match(/^(?:原来|其中|又|先)?(?:有)?(\d+)(?:件|人|辆|个|位)(?:被)?(?:取走|离开|退出|退场|离场|驶离)(?:后)?$/) ??
        part.match(/^(?:又|先)?(?:取出|取走|离开|退出|退场|移出)(\d+)(?:件|人|辆|个|位)(?:后)?$/);
      const enter=part.match(/^(?:再|又|然后)?(?:追加|加入|放入|放|进入|进来|新增|入场|停入)(那|这|原来那)?(\d+)(件|人|辆|个|位)(?:每\3一(?:格|位|席))?$/);
      if(!exit && !enter || enter?.[1] && state.pending===undefined)return;
      const amount=Number(exit?.[1]??enter?.[2]);
      const kind=exit?'release':read && /差|缺/.test(view)?'propose':'add';
      const move:Movement={kind,amount};
      const next=transition(state,move);
      if(!next)return;
      events.push(move);
      state=next;
    }
    if(i>0 && !view && events.length===before)return;
    if(i===turns.length-1){
      if(!view || state.pending!==undefined || /差|缺/.test(view))return;
      const used=/用|已占/.test(view);
      const value=used?state.occupied:state.limit-state.occupied;
      const unit=head[2];
      return {answer:value+(unit==='格'?'格':'个'+unit),state:{...state,events,view},
        task:'独立核对已发生的流入与流出。计划不重复计入，撤销的变动不生效。按查询口径取占用量或剩余量。'};
    }
  }
}
