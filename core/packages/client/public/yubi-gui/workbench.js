// Generated from YUBI GUI by Masato Fujiwara (MIT). See vendor/sync-yubi.mjs.
import {clone, normalizeInput, expandAndSimplify, stripLeadingY, validateRoute} from './core.js';
export {actionMatchesToken, continuationState, filterRoutes, shareTable, encodeShareCode, decodeShareCode, shareCodeFrom, validateRoute, formatScore, stepTarget, expandAlg, expandAndSimplify, stripLeadingY} from './core.js';
export * from './route_store.js';
export const examples=["R U R' U' F R U R' U' F'","R U R' U'","U U' U U'"];
const CUBE_FACES=['U','D','F','B','R','L'];
const CUBE_NAME={white:'白',yellow:'黄',red:'赤',orange:'橙',green:'緑',blue:'青'};
const CUBE_OPPOSITE={white:'yellow',yellow:'white',red:'orange',orange:'red',green:'blue',blue:'green'};
/* 標準配色：白の裏が黄、赤の裏が橙、緑の裏が青。U=白・F=緑 のとき R=赤（この1点で鏡像が決まる）。 */
const CUBE_BASE={U:'white',D:'yellow',F:'green',B:'blue',R:'red',L:'orange'};
const rotateX=m=>({U:m.F,F:m.D,D:m.B,B:m.U,R:m.R,L:m.L});
const rotateY=m=>({U:m.U,D:m.D,F:m.R,R:m.B,B:m.L,L:m.F});
const CUBE_SCHEMES=(()=>{
  const key=m=>CUBE_FACES.map(f=>m[f]).join('/'),seen=new Set([key(CUBE_BASE)]),all=[CUBE_BASE];
  for(let i=0;i<all.length;i++)for(const rotate of [rotateX,rotateY]){
    const next=rotate(all[i]),id=key(next);
    if(!seen.has(id)){seen.add(id);all.push(next);}
  }
  return all;
})();
function schemeFor(up,front){return CUBE_SCHEMES.find(m=>m.U===up&&m.F===front)||null;}
function validFronts(up){return Object.keys(CUBE_NAME).filter(v=>v!==up&&v!==CUBE_OPPOSITE[up]);}
const CUBE_BAKED=[['255,39,0','R'],['170,0,0','L'],['255,171,0','U'],['255,255,255','D'],['32,184,2','F'],['6,31,255','B']];
const CUBE_BAKED_SCHEME={R:'orange',L:'red',U:'yellow',D:'white',F:'green',B:'blue'};
const CUBE_PAINT=Object.fromEntries(CUBE_BAKED.map(([bytes,face])=>[CUBE_BAKED_SCHEME[face],bytes.split(',').map(Number)]));
const bakedCache=new WeakMap();
export function paint(stage,layout){let bakedCubeColors=bakedCache.get(stage.cubies);
function currentScheme(){return schemeFor(layout.cubeU,layout.cubeF)||schemeFor(CUBE_BASE.U,CUBE_BASE.F);}
function paintCube(){
  const cubies=stage?.cubies;
  if(!Array.isArray(cubies)||!cubies.length)return;
  try{
    if(!bakedCubeColors)bakedCubeColors=cubies.map(c=>{const a=c.obj?.geometry?.getAttribute?.('color');return a?Uint8Array.from(a.array):null;});
    const scheme=currentScheme(),replacement={};
    const palette=cubies.palette;
    const baked=palette?Object.entries(palette).map(([f,c])=>[c.join(','),f]):CUBE_BAKED;
    const paint=palette?Object.fromEntries(Object.entries(palette).map(([f,c])=>[CUBE_BAKED_SCHEME[f],c])):CUBE_PAINT;
    for(const [source,face] of baked)replacement[source]=paint[scheme[face]]||null;
    for(let k=0;k<cubies.length;k++){
      const attribute=cubies[k].obj?.geometry?.getAttribute?.('color'),base=cubies[k].obj.userData.baseColors||bakedCubeColors[k];
      if(!attribute||!base||attribute.array.length!==base.length)continue;
      const out=attribute.array;
      for(let i=0;i<base.length;i+=3){
        const hit=replacement[base[i]+','+base[i+1]+','+base[i+2]]||null;
        out[i]=hit?hit[0]:base[i];out[i+1]=hit?hit[1]:base[i+1];out[i+2]=hit?hit[2]:base[i+2];
      }
      attribute.needsUpdate=true;
    }
    stage.needsRender=true;
  }catch(error){console.warn('cube colors',error);}
}
paintCube();if(bakedCubeColors)bakedCache.set(stage.cubies,bakedCubeColors);}
const ROTATION=/^[xyz]/;
const WARP_EPS=1e-6;
const moveToken=m=>String(m?.input_move||m?.move||m?.row?.move||'');
function warpRoute(source){
  if(!source||source.time_warped)return source;
  if(!Array.isArray(source.moves)||!source.moves.some(m=>ROTATION.test(moveToken(m)))){return {...source,time_warped:true,continuation_state_version:1};}
  const route=clone(source);
  const plain=route.moves.filter(m=>!ROTATION.test(moveToken(m))).map(m=>(+m.end||0)-(+m.start||0)).filter(d=>d>1e-9).sort((a,b)=>a-b);
  const middle=plain.length?(plain.length%2?plain[(plain.length-1)/2]:(plain[plain.length/2-1]+plain[plain.length/2])/2):0.35;
  const shortest=plain.length?plain[0]:0.2;
  const spans=[];
  for(const m of route.moves.filter(m=>ROTATION.test(moveToken(m))).sort((a,b)=>(+a.start||0)-(+b.start||0))){
    const start=+m.start||0,end=+m.end||start;
    /* 長さ0の回転（x・x'）は写像では扱わない。時刻をずらさず、あとで置き場所だけ決める。 */
    if(end-start<WARP_EPS)continue;
    const want=moveToken(m)[0]==='x'?shortest:middle;
    if(spans.length&&start<spans[spans.length-1].end)continue;
    if(Math.abs((end-start)-want)<1e-9)continue;
    spans.push({start,end,want});
  }
  route.schedule_times={t_end:route.t_end,t_turn_end:route.t_turn_end,t_task_end:route.t_task_end,t_motion_end:route.t_motion_end,playback_start:route.playback_start};
  if(spans.length)applyTimeMap(route,spans);
  placeInstantRotations(route,shortest);
  /* レーンの回復の尻尾は元から t_end より後ろにあり（t_motion_end）、chart と stage は displayEnd() で見ている。
     ここで t_end に混ぜると回転のある経路だけ値が伸びるので、手と持ち替えの終端だけで押し上げる。 */
  route.t_end=Math.max(+route.t_end||0,...route.moves.map(m=>m.end),...(route.regrips||[]).map(r=>r.end));
  route.time_warped=true;route.continuation_state_version=1;
  return route;
}
/* 長さ0の回転に、時間を差し込まずに表示上の幅を与える。
   ・その瞬間をまたいで動いているもの（持ち替えのクリップなど）があれば、その中に前向きに置く。
   ・無ければ、その瞬間で終わる動き（直前のストローク）の末尾に後ろ向きに置く。
   ・どちらも無ければ（実データでは出ていない）そこだけ伸ばす。
   持ち替えの開始・終了は動かさないので、同時刻の持ち替えが潰れることも押し出されることもない。 */
function placeInstantRotations(route,target){
  const kinds=['stroke','regrip','recovery','carry','manual'];
  const motion=[...(route.regrips||[]),
    ...route.moves.filter(m=>!ROTATION.test(moveToken(m))&&(+m.end||0)-(+m.start||0)>WARP_EPS),
    ...Object.values(route.lanes||{}).filter(Array.isArray).flat().filter(e=>kinds.includes(e.kind))]
    .filter(e=>Number.isFinite(e.start)&&Number.isFinite(e.end));
  for(const m of route.moves){
    if(!ROTATION.test(moveToken(m)))continue;
    const at=+m.start||0;
    if((+m.end||at)-at>=WARP_EPS)continue;
    const across=motion.filter(e=>e.start<=at+1e-9&&e.end>at+1e-9);
    const before=motion.filter(e=>e.end>=at-1e-9&&e.start<at-1e-9);
    if(across.length){m.start=at;m.end=Math.min(at+target,Math.max(...across.map(e=>e.end)));}
    else if(before.length){
      /* 直前の持ち替えより前へは出さない。holdsAt() が持ち替えの前後関係を start で見ているため。 */
      const floor=Math.max(Math.min(...before.map(e=>e.start)),...(route.regrips||[]).filter(r=>r.end<=at+1e-9).map(r=>r.end),-Infinity);
      m.end=at;m.start=Math.max(at-target,floor);
    }
    else{m.start=at;m.end=at+target;}
    if(m.end-m.start<1e-9)m.end=m.start+target;
  }
}
/* 単調な区分線形写像。B は非減少、T も非減少。B[0] より前は素通し、最後の区切りより後ろは平行移動。 */
function timeMapper(B,T){
  const tail=T[T.length-1]-B[B.length-1];
  return t=>{
    if(!Number.isFinite(t))return t;
    if(t<=B[0])return t;
    for(let i=1;i<B.length;i++)if(t<=B[i])return B[i]>B[i-1]?T[i-1]+(t-B[i-1])/(B[i]-B[i-1])*(T[i]-T[i-1]):T[i];
    return t+tail;
  };
}
function applyTimeMap(route,spans){
  const B=[],T=[];let shift=0;
  for(const span of spans){
    B.push(span.start);T.push(span.start+shift);
    shift+=span.want-(span.end-span.start);
    B.push(span.end);T.push(span.end+shift);
  }
  remapRoute(route,timeMapper(B,T));
}
function remapRoute(route,map){
  for(const field of ['t_end','t_turn_end','t_task_end','t_motion_end','playback_start','origin'])if(Number.isFinite(route[field]))route[field]=map(route[field]);
  // end_state is the physical continuation contract, never a display clock.
  const shiftEvent=event=>{
    const start=map(+event.start||0),end=map(Math.max(+event.end||0,+event.start||0));
    if(Number.isFinite(event.wait))event.wait=Math.max(0,start-map((+event.start||0)-event.wait));
    if(event.resource_wait&&typeof event.resource_wait==='object')
      for(const key of Object.keys(event.resource_wait))event.resource_wait[key]=Math.max(0,start-map((+event.start||0)-(+event.resource_wait[key]||0)));
    if(event.ready_times&&typeof event.ready_times==='object')
      for(const key of Object.keys(event.ready_times))if(Number.isFinite(event.ready_times[key]))event.ready_times[key]=map(event.ready_times[key]);
    for(const segment of event.cube_segments||[]){
      const s=map(+segment.start||0),e=map(Math.max(+segment.end||0,+segment.start||0));
      segment.start=s;segment.end=e;
      if(Number.isFinite(segment.offset))segment.offset=s-start;
      if(Number.isFinite(segment.finish))segment.finish=e-start;
    }
    event.start=start;event.end=end;
  };
  for(const m of route.moves)shiftEvent(m);
  for(const r of route.regrips||[])shiftEvent(r);
  for(const events of Object.values(route.lanes||{}))if(Array.isArray(events))for(const e of events)shiftEvent(e);
}
const PACE_SHARE_MIN=0.35;
const median=list=>{const v=[...list].sort((a,b)=>a-b);if(!v.length)return 0;return v.length%2?v[(v.length-1)/2]:(v[v.length/2-1]+v[v.length/2])/2;};
/* 時刻フィールドを決まった順に並べる。控えを経路の複製ではなく数値の列にして、保存を太らせない。 */
function timeSlots(route){
  const slots=[],num=(obj,key)=>{if(obj&&Number.isFinite(obj[key]))slots.push([obj,key]);};
  for(const field of ['t_end','t_turn_end','t_task_end','t_motion_end','playback_start','origin'])num(route,field);
  num(route.end_state,'t');
  const event=e=>{
    num(e,'start');num(e,'end');num(e,'wait');
    if(e.resource_wait&&typeof e.resource_wait==='object')for(const key of Object.keys(e.resource_wait).sort())num(e.resource_wait,key);
    if(e.ready_times&&typeof e.ready_times==='object')for(const key of Object.keys(e.ready_times).sort())num(e.ready_times,key);
    for(const segment of e.cube_segments||[]){num(segment,'start');num(segment,'end');num(segment,'offset');num(segment,'finish');}
  };
  for(const m of route.moves||[])event(m);
  for(const r of route.regrips||[])event(r);
  for(const key of Object.keys(route.lanes||{}).sort())for(const e of route.lanes[key]||[])event(e);
  return slots;
}
function uniformRoute(source){
  if(!source||!Array.isArray(source.moves)||!source.moves.length)return source;
  const slots=selectionIntervals(source);
  if(slots.length<2)return source;
  const plain=source.moves.filter(m=>!ROTATION.test(moveToken(m))).map(m=>(+m.end||0)-(+m.start||0)).filter(d=>d>1e-9);
  const D=plain.length?median(plain):0.5;
  if(!(D>1e-9))return source;
  const starts=slots.map(s=>+s.start||0);
  const spans=[];for(let i=0;i+1<starts.length;i++)if(starts[i+1]>starts[i])spans.push(starts[i+1]-starts[i]);
  /* 最後のスロットには次の手が無いので、スロット幅の中央値ぶんを与える（末尾の回復もこの中に入る）。 */
  const typical=spans.length?median(spans):D;
  const ends=starts.slice(1).concat([Math.max(+slots[slots.length-1].own||0,starts[starts.length-1]+typical)]);
  const share=Math.max(PACE_SHARE_MIN,Math.min(1,typical>1e-9?D/typical:1));
  const route=clone(source);
  const real=timeSlots(route).map(([obj,key])=>obj[key]);
  const B=[],T=[];
  const push=(b,t)=>{if(B.length&&b<=B[B.length-1]+1e-12){T[T.length-1]=Math.max(T[T.length-1],t);return;}B.push(b);T.push(t);};
  let u=starts[0];
  for(let k=0;k<starts.length;k++){
    const own=Math.min(Math.max(+slots[k].own||starts[k],starts[k]),ends[k]);
    push(starts[k],u);push(own,u+D*share);push(ends[k],u+D);
    u+=D;
  }
  remapRoute(route,timeMapper(B,T));
  route.t_end=Math.max(+route.t_end||0,...route.moves.map(m=>m.end),...(route.regrips||[]).map(r=>r.end));
  route.pace='even';
  route.schedule_times={...(route.schedule_times||{}),real};
  return route;
}
/* 実時間へ戻す。控えた数値を同じ順に書き戻すので、往復しても値は1ビットも変わらない。 */
function restoreRealTimes(route){
  const real=route?.schedule_times?.real;
  if(!Array.isArray(real))return route;
  const slots=timeSlots(route);
  if(slots.length!==real.length)return route;
  slots.forEach(([obj,key],i)=>{obj[key]=real[i];});
  delete route.schedule_times.real;delete route.pace;
  return route;
}
function selectionIntervals(source){
  const route=source;
  const events=[...route.moves.map((m,index)=>({start:m.start,own:m.end,index})),...(route.regrips||[]).map((r,rg)=>({start:r.start,own:r.end,index:Math.max(0,r.after_pos??0),rg}))].sort((a,b)=>a.start-b.start);
  let cursor=-Infinity;
  return events.map((e,i)=>{
    const start=Math.max(e.start,cursor),next=events[i+1]?.start??route.t_end;
    const end=Math.max(start,next>start+1e-9?next:(e.own??start));
    cursor=end;
    return {...e,start,end};
  });
}
function mapper(starts,extent,W,even){
  if(!even)return t=>t/Math.max(1e-4,extent)*W;
  const n=Math.max(1,starts.length),unit=W/n,B=[0],T=[0];
  starts.forEach((s,i)=>{B.push(s);T.push(i*unit+unit*0.12);});
  B.push(extent);T.push(W);
  for(let i=1;i<B.length;i++)if(B[i]<=B[i-1])B[i]=B[i-1]+1e-6;
  return t=>{if(t<=B[0])return T[0];for(let i=1;i<B.length;i++)if(t<=B[i])return T[i-1]+(t-B[i-1])/(B[i]-B[i-1])*(T[i]-T[i-1]);return T[T.length-1];};
}
function movedRegripPins(pins,oldBoundary,boundary,rg,count){
  // Replace only regrip fields at the two edited boundaries. Action pins may
  // share the same object and must survive; other boundaries remain fixed.
  const out=pins.map(pin=>{
    const p=clone(pin);
    for(const at of [oldBoundary,boundary]){
      if(p.pos===at){delete p.regrip_before;delete p.no_regrip_before;}
      if(p.pos===at-1)delete p.regrip_after;
    }
    return p;
  }).filter(p=>Object.keys(p).some(key=>key!=='pos'));
  const need={hand:rg.hand,to_hold:rg.hold_to??rg.hold_after};
  out.push(boundary===count?{pos:count-1,regrip_after:need}:{pos:boundary,regrip_before:need});
  return out;
}
const CAPTURE_WIDTH=640, CAPTURE_RATIO=4/3, CAPTURE_FRAME=1.15, CAPTURE_MARGIN=1.0;
function fitDistance(radius,fov,aspect,margin=CAPTURE_MARGIN){
  if(!(radius>0)||!(fov>0)||!(aspect>0))return 0;
  const halfV=fov/2,halfH=Math.atan(Math.tan(halfV)*aspect),half=Math.min(halfV,halfH);
  return radius*margin/Math.sin(half);
}
/* キューブの外接球の半径。キュービーの中心は ±pitch、箱の一辺は 0.955*pitch なので
   軸ごとの半分の伸びは 1.5*pitch（半キュービーぶんを少し多めに見る）。 */
function cubeRadius(view){
  const pitch=view?.pitch;
  if(!Array.isArray(pitch)||pitch.length<3)return 0;
  const half=pitch.map(v=>Math.abs(+v||0)*1.5);
  return Math.hypot(half[0],half[1],half[2]);
}
/* 画角合わせに使う半径。手の頂点まで測ると、前腕や手首が伸びている瞬間に半径がふくらんで
   画がだいぶ引きになる。キューブの外接球だけを基準にして CAPTURE_FRAME 倍する。 */
function captureRadius(view){
  return cubeRadius(view)*CAPTURE_FRAME;
}
const RECON_TOKEN=/^([URFDLBurfdlbMESxyz])(2'|'2|2|'|3)?$/;
function parseSolution(text){
  const lines=[];
  String(text||'').split(/\r?\n/).forEach((raw,n)=>{
    const m=/^(.*?)(?:\/\/|#)(.*)$/.exec(raw);
    const source=(m?m[1]:raw).trim().replace(/\s+/g,' '),comment=(m?m[2]:'').trim();
    if(!source)return;
    let moves;try{moves=expandAndSimplify(source);}catch(e){throw Error(`${n+1}行目：${e.message}`);}
    if(!moves.length)return;
    const alg=moves.join(' ');
    lines.push({alg,comment:comment||(alg!==normalizeInput(source)?source:''),source});
  });
  return lines;
}
function parseScramble(text){
  let tokens;
  try{tokens=expandAndSimplify(String(text||'').replace(/\/\/.*$/gm,'').replace(/#.*$/gm,''));}
  catch(e){throw Error(`スクランブル：${e.message}`);}
  const bad=tokens.find(t=>!RECON_TOKEN.test(t));
  if(bad)throw Error(`スクランブルに読めない記号があります：${bad}`);
  return tokens.map(t=>t.replace(/'2$/,"2'").replace(/^(.)3$/,"$1'"));
}
function parseTime(text){
  const t=String(text||'').trim();if(!t)return null;
  const m=/^(?:(\d+):)?(\d+(?:\.\d+)?)$/.exec(t);if(!m)throw Error('タイムは 12.34 または 1:02.34 の形で入れてください。');
  const sec=(+m[1]||0)*60+ +m[2];if(!(sec>0))throw Error('タイムは0より大きい値にしてください。');
  return sec;
}
/* 行ごとの生の経路（エンジン出力そのまま）を1本にする。時刻は行ごとに続いているのでそのまま並べ、
   move の i・path_index・regrip の after_pos だけ全体の番号に直す。lanes は前の行の残り（回復など）が
   次の行にも入っているので id で重複を落とす。 */
function combineSegments(segments,scramble){
  const first=segments[0].route,last=segments[segments.length-1].route;
  const out={...clone(first),moves:[],path:[],regrips:[],lanes:{},pose_bindings:{},clip_hashes:{},limitations:[],segments:[],recon:true,scramble_setup:[...scramble]};
  const seen=new Set();let moveOffset=0,pathOffset=0;
  segments.forEach((sg,k)=>{
    const r=sg.route;
    out.segments.push({index:k,alg:sg.alg,comment:sg.comment,move_start:moveOffset,move_count:r.moves.length,path_start:pathOffset,path_count:r.path.length});
    for(const m of r.moves)out.moves.push({...clone(m),i:moveOffset+m.i,path_index:pathOffset+m.path_index});
    for(const [rgIndex,rg] of (r.regrips||[]).entries())out.regrips.push({...clone(rg),path_index:pathOffset+rg.path_index,segment_index:k,source_regrip_index:rgIndex,after_pos:moveOffset+(rg.after_pos??-1)});
    out.path.push(...r.path);
    for(const [key,events] of Object.entries(r.lanes||{})){
      out.lanes[key]??=[];
      for(const e of events){const id=e.id||JSON.stringify([key,e.kind,e.start,e.end]);if(seen.has(id))continue;seen.add(id);out.lanes[key].push(clone(e));}
    }
    Object.assign(out.pose_bindings,r.pose_bindings||{});
    if(Array.isArray(r.clip_hashes)){if(!Array.isArray(out.clip_hashes))out.clip_hashes=[];out.clip_hashes.push(...r.clip_hashes);}else Object.assign(out.clip_hashes,r.clip_hashes||{});
    out.limitations.push(...(r.limitations||[]));
    moveOffset+=r.moves.length;pathOffset+=r.path.length;
  });
  for(const key of Object.keys(out.lanes))out.lanes[key].sort((a,b)=>a.start-b.start);
  for(const field of ['t_end','t_turn_end','t_task_end','t_motion_end'])out[field]=Math.max(...segments.map(sg=>+sg.route[field]||0));
  out.end_state=clone(last.end_state);
  for(const field of ['cost','preference_score','physical_cost','awk','bursts'])if(segments.every(sg=>Number.isFinite(sg.route[field])))out[field]=segments.reduce((a,sg)=>a+sg.route[field],0);
  out.alg=segments.map(sg=>sg.alg).join(' ');
  out.id='recon:'+segments.map(sg=>sg.route.id).join('|');
  return out;
}
const NUMBERED=['f2l','oll','pll'];
/* 名前・IDの先頭にある種類名（F2L の 2 など）は番号ではないので落としてから最初の整数を読む。 */
const withoutFamily=value=>String(value??'').replace(/^\s*(?:f2l|oll|pll)[\s:_-]*/i,'');
export function caseNumber(task) {
  const hit=withoutFamily(task?.name).match(/\d+/)||withoutFamily(task?.id).match(/\d+/);
  return hit?Number(hit[0]):Number.POSITIVE_INFINITY;
}
export function orderTasks(tasks) {
  const groups=new Map();
  for(const t of tasks){const key=t.family??'';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(t);}
  const out=[];
  for(const [family,list] of groups){
    if(NUMBERED.includes(family))list.sort((a,b)=>caseNumber(a)-caseNumber(b)||String(a.name??'').localeCompare(String(b.name??''),'ja'));
    out.push(...list);
  }
  return out;
}
/* 登録ケースの F2L・OLL・PLL は、盤面合わせの先頭 y を落として見せる（3style には触らない）。 */
const STRIP_Y_FAMILIES=['f2l','oll','pll'];
export function withoutLeadingY(task) {
  if(!task||!STRIP_Y_FAMILIES.includes(task.family))return task;
  const alg=stripLeadingY(task.alg);
  return alg===task.alg?task:{...task,alg};
}
export function filterTasks(tasks, family='', query='', status='all') {
  const words=query.trim().toUpperCase().split(/\s+/).filter(Boolean);
  return orderTasks(tasks.filter(t=>(status==='all'||(status==='mapped'?t.done:!t.done))&&(!family||t.family===family||(family==='ll'&&['oll','pll','parity'].includes(t.family))||(family==='bld'&&['edge','corner','parity'].includes(t.family)))&&words.every(w=>(t.name+' '+t.id+' '+t.alg).toUpperCase().includes(w))));
}
export function filterActions(rows,{hand='',move='',hold='',query=''}={}){
 const q=query.trim().toLowerCase();return rows.filter(r=>(!hand||r.hand===hand)&&(!move||r.move===move)&&(!hold||(r.hold_before===hold||r.hold_before==='*'))&&(!q||[r.key,r.action_id,r.variant,r.move].join(' ').toLowerCase().includes(q)));
}
export function eventStyle(e){return e.kind==='recovery'?'recovery':e.kind==='regrip'?'regrip':e.role||'preserve';}
export function importRows(data){
 const rows=Array.isArray(data)?data:[data];
 if(!rows.length)throw Error('書き出したJSON（route を含むオブジェクトまたはその配列）が必要です');
 // Validate the whole batch before generating identities or persisting anything.
 for(const row of rows){
  if(!row||typeof row!=='object'||Array.isArray(row))throw Error('書き出したJSON（route を含むオブジェクトまたはその配列）が必要です');
  validateRoute(row.route);
 }
 return rows.map(row=>({id:crypto.randomUUID(),name:String(row.name||row.alg||'読み込んだ指使い'),alg:String(row.alg||row.route.alg||''),at:typeof row.at==='string'?row.at:new Date().toISOString(),route:row.route}));
}
export {captureRadius, fitDistance, mapper, schemeFor, validFronts, warpRoute, uniformRoute, restoreRealTimes, selectionIntervals, movedRegripPins, parseSolution, parseScramble, parseTime, combineSegments};
