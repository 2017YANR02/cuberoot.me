import { block, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import { outlineLight } from './space-shanghai-outline-light';
import { arenaHalf, arenaTop } from './space-shanghai-swfc-deck-plan';
import { hatch, mouth } from './space-shanghai-swfc-transfer-plan';
import { galleryJoint, pierceSlab } from './space-shanghai-swfc-transfer-voids';
import roof from './space-shanghai-swfc-roof.json';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import {
  parkWindows, swfcCut as cut, swfcDepth as depth, swfcDiagonal as diagonal,
  swfcRadius as radius, swfcYaw,
} from './space-shanghai-swfc-suite-windows';

// U follows the diagonal sky bridge. The curved faces are cylindrical
// cuts on a 57.95 m square, tangent at +51.335. Z is the negative V axis.
const jamb=(h:number)=>23.86+(h-436.2)*6.31/42.3;
const bridgeDepth=(h:number)=>h<474 ? 4.6+(474-h)*.125 : 4.6-(h-474)*.7/4.5;
const levels=Array.from(new Set([0,15,26,35.74,51.335,423.6,427.95,434.1,436.2,438.65,439,
  443.9,471.6,474,474.18,477.8,478.5,490.6,492,...roof.courses])).sort((a,b)=>a-b);

// The GLB keeps the reviewed 100F interior in the original parent. Supply
// the matching transparent spans only for the procedural scene.
export function financialCenter(material:MaterialFactory, includeHall=true) {
  const {g,finish,group}=block('Shanghai World Financial Center',[371,1871],new Map(),material);
  const pane=new Members(g,curtain(finish('Unitized blue curtain',0x7693a6,.39,.224,.001),'swfc'));
  const lookout=new Members(g,curtain(finish('Sky arena windows',0x293f58,.47,.183,.001),'foyer'));
  const trim=new Members(g,finish('Aluminium grid',0xa4afb4,.55,.325));
  const shadow=new Members(g,finish('Recessed reveals',0x263641,.42,.417));
  const panel=new Members(g,finish('Satin silver corner plates',0xc5cccf,.52,.29));
  const fin=new Members(g,finish('Brushed stainless',0x647885,.58,.26));
  const blue=new Members(g,outlineLight(finish('Indigo edge lights',0x1e68ff,.23,.33,5.8)));
  const lights=new Members(g,finish('Warm white soffit luminaires',0xffe9c8,.21,.35,2.68));
  const clear=new Members(g,architecturalGlass(finish('Observatory glazing',0x9dbbca,.3,.15,.001)));
  const windows = Object.values(parkWindows);
  const aperture=(h:number)=>h>=436.2 && h<478.5;
  // One strip on the long face between two possibly sloping limits.
  function span(m:Members,side:number,a:number,b:number,x0:number,x1:number,
      x2=x0,x3=x1,z:(h:number)=>number=depth) {
    const p:Vec3=[x0,a,z(a)*side],q:Vec3=[x2,b,z(b)*side];
    const r:Vec3=[x3,b,z(b)*side],t:Vec3=[x1,a,z(a)*side];
    if(x3-x2>.0001) {
      if(side<0)m.triangle(p,q,r,x0,a,x2,b,x3,b);
      else m.triangle(r,q,p,x3,b,x2,b,x0,a);
    }
    if(x1-x0>.0001) {
      if(side<0)m.triangle(p,r,t,x0,a,x3,b,x1,a);
      else m.triangle(t,r,p,x1,a,x3,b,x0,a);
    }
  }
  function sweep(h:number):Vec3[] {
    const c=cut(h),d=depth(h),e=36.883+.317*Math.max(0,h-490.6)/1.4;
    return [[c,h,-d],[38.994,h,-1.983],[e,h,-1.983],[e,h,1.983],[38.994,h,1.983],[c,h,d],
      [-c,h,d],[-38.994,h,1.983],[-e,h,1.983],[-e,h,-1.983],[-38.994,h,-1.983],[-c,h,-d]];
  }
  for(let i=1;i<levels.length;i++) {
    const a=levels[i-1], b=levels[i], lo=sweep(a),hi=sweep(b);
    const voided=aperture(a),arena=a>=423.6&&a<427.95;
    for(const k of [0,1,2,3,4,6,7,8,9,10]) {
      const main=k===0||k===4||k===6||k===10;
      const face=main?pane:k===2||k===8?panel:fin;
      // Below the lift lobby the west wall and its doors belong to the
      // granite podium. A recessed core sits behind the two tall lobbies.
      if(!main||a>=35.74) {
        face.quad(lo[k],hi[k],hi[k+1],lo[k+1],lo[k][0]*Math.SQRT2,a,lo[k+1][0]*Math.SQRT2,b);
      }
      if(!main&&roof.courses.includes(a)) shadow.strut(lo[k],lo[k+1],.032);
    }
    for(const side of [-1,1]) {
      if(voided||arena) {
        const w=arena?21.6:jamb(a), v=arena?21.6:jamb(b);
        span(pane,side,a,b,-cut(a),-w,-cut(b),-v);
        span(pane,side,a,b,w,cut(a),v,cut(b));
        if(arena) {
          // The 94F double-height hall supplies the transparent central bays.
          span(lookout,side,a,b,-w,-arenaHalf);
          span(lookout,side,a,b,arenaHalf,w);
        }
      } else if(a>=427.95 && b<=arenaTop) {
        span(pane,side,a,b,-cut(a),-arenaHalf,-cut(b),-arenaHalf);
        span(pane,side,a,b,arenaHalf,cut(a),arenaHalf,cut(b));
      } else {
        // The Park Hyatt rooms supply their own transparent infill. Split only
        // the NW pane at existing grid lines, keeping U/H UVs on both returns.
        const room = windows.find(w => w.side === side &&
          w.courses.some((h, i) => h === a && w.courses[i + 1] === b));
        if (room) {
          span(pane,side,a,b,-cut(a),room.left,-cut(b),room.left);
          span(pane,side,a,b,room.right,cut(a),room.right,cut(b));
        } else span(pane,side,a,b,-cut(a),cut(a),-cut(b),cut(b));
      }
      if(voided) {
        const x=side*jamb(a), y=side*jamb(b);
        // The two jambs flank both bridges. Keep the gap between them open.
        shadow.quad([x,a,side*depth(a)],[y,b,side*depth(b)],[y,b,-side*depth(b)],[x,a,-side*depth(a)]);
        for(const s of [-1,1]) {
          panel.strut([x,a,s*depth(a)],[y,b,s*depth(b)],.32);
          blue.strut([x-side*.104,a,s*(depth(a)+.15)],[y-side*.104,b,s*(depth(b)+.15)],.219);
        }
        if(a>=471.6) {
          if(a<474.18 || a>=477.8)span(fin,side,a,b,-27.5,27.5,-27.5,27.5,bridgeDepth);
          else {
            span(fin,side,a,b,-27.5,-25,-27.5,-25,bridgeDepth);
            span(fin,side,a,b,25,27.5,25,27.5,bridgeDepth);
            if(includeHall)span(clear,side,a,b,-25,25,-25,25,bridgeDepth);
          }
          for(const s of [-1,1]){
            const start=s*27.5, end=s*jamb(a), next=s*jamb(b);
            const ll:Vec3=[start,a,side*bridgeDepth(a)],lh:Vec3=[start,b,side*bridgeDepth(b)];
            const rh:Vec3=[next,b,side*depth(b)],rl:Vec3=[end,a,side*depth(a)];
            if(side*s<0) fin.quad(ll,lh,rh,rl);
            else fin.quad(rl,rh,lh,ll);
          }
        }
      }
      for(const s of [-1,1]) {
        const lower:Vec3=[s*cut(a),a,side*depth(a)], upper:Vec3=[s*cut(b),b,side*depth(b)];
        if(cut(b)>.001||s>0) {
          panel.strut(lower,upper,.295);
          blue.strut([lower[0],a,lower[2]+side*.14],[upper[0],b,upper[2]+side*.14],.137);
        }
      }
      if(roof.courses.includes(a)) {
        const from=voided?jamb(a):arena?21.6:0;
        if(cut(a)>from+.01)for (const s of [-1,1])
          trim.strut([from*s,a,depth(a)*side],[cut(a)*s,a,depth(a)*side],.075,4,.089);
      }
    }
    if(a>=35.74&&roof.courses.includes(a))for(const k of [0,4,6,10])trim.strut(lo[k],lo[k+1],.077,4,.095);
  }

  // Each mullion in the flat facade stops exactly at the diagonal cut.
  // On the curved surface fixed U posts begin at the inverse profile.
  const stop=(u:number)=>51.335+Math.sqrt(u*(2*radius-u));
  for(const s of [-1,1])for(const side of [-1,1]){
    for(let i=-21;i<=23;i++){
      const x=(diagonal-i*1.2*Math.SQRT2)/2;
      const min=35.74;
      trim.strut([s*x,min,side*(diagonal-x)],[s*x,Math.min(stop(x),492),side*(diagonal-x)],.055,4,.085);
    }
    const x=s*38.994,z=side*1.983;
    panel.strut([x,.12,z],[x,491.88,z],.237);
    blue.strut([x+s*.125,.09,z],[x+s*.125,491.91,z],.176);
    for(let j=1;j<=4;j++){
      const w=side*(j-.5)*.5;
      fin.strut([s*36.917,0,w],[s*36.917,490.6,w],.12,4,.052);
    }
    for(let i=s<0?1:0;i<=32;i++){
      const x=i*1.2, u=x*s;
      const slices=[...levels,stop(x),436.2+(x-23.86)*42.3/6.31].filter(h=>h>=51.335&&h<=492).sort((a,b)=>a-b);
      for(let j=1;j<slices.length;j++){
        const a=slices[j-1],b=slices[j],h=(a+b)/2;
        if(b-a<.001||x>cut(h)||aperture(h)&&x<jamb(h)||h>=423.6&&h<427.95&&x<21.6)continue;
        trim.strut([u,a,side*depth(a)],[u,b,side*depth(b)],.053,4,.085);
      }
    }
  }
  for(const y of roof.services) {
    const path=sweep(y);
    for(const k of [0,4,5,6,10,11]){
      const a=path[k],b=path[(k+1)%12];
      shadow.strut(a,b,.221,4,.29);
      for(const dy of [-.117,.117])fin.strut([a[0],y+dy,a[2]],[b[0],y+dy,b[2]],.046,4,.32);
    }
  }
  for(const s of [-1,1]){
    for(let i=-9;i<=9;i++) panel.strut([i*2.4,423.6,depth(423.6)*s],[i*2.4,427.95,depth(427.95)*s],.126);
    for(const h of [423.6,427.95,436.2,478.5]) {
      const w=h<436?21.6:jamb(h);
      panel.strut([-w,h,depth(h)*s],[w,h,depth(h)*s],.24);
      if(h>=436)blue.strut([-w,h,(depth(h)+.176)*s],[w,h,(depth(h)+.176)*s],.19);
    }
  }
  // Service roof below the glazed 97F gallery. The two perimeter returns
  // stand proud of the deck and leave a slot below the bridge soffit.
  pierceSlab(g,shadow,[48,.22,23.32],434.09,hatch);
  for(const s of [-1,1]){
    g.box([47.85,2,.21],[0,435.2,11.495*s],shadow.material);
    g.box([47.85,.18,.32],[0,436.12,11.495*s],panel.material);
  }
  pierceSlab(g,fin,[50.8,.35,13.6],438.825,mouth);
  // Flush joints, rails and low-level lighting keep the full width
  // walkable. Only the transverse frames carry the shallow glass ridge.
  for(let i=-20;i<=20;i++) galleryJoint(shadow,true,i*1.2);
  for(let i=-5;i<=5;i++) galleryJoint(shadow,false,i*1.2);
  for(const s of [-1,1]){
    const z=s*6.8;
    lights.strut([-24.2,439.026,5.12*s],[24.2,439.026,5.12*s],.08);
    trim.strut([-24.3,439.48,4.91*s],[24.3,439.48,4.91*s],.039,8);
    for(const x of [-18,-12,-6,0,6,12,18]){
      lights.strut([x-1.53,442.48,s*6.2],[x+1.53,442.48,s*6.2],.099);
    }
    for(let n=-2;n<=2;n++){
      const d=n*2.32;
      g.box([.135,3.47,2.287],[s*24.04,440.74,d],n===0?lookout.material:fin.material);
      g.box([.143,.13,2.31],[s*23.976,442.52,d],panel.material);
      if(!n){
        for(const j of [-1,0,1]) panel.strut([s*23.951,439,d+j*1.13],[s*23.951,442.43,d+j*1.13],.078);
        lights.strut([s*23.928,442.41,d-.89],[s*23.928,442.41,d+.89],.085);
      }
    }
    g.box([.19,.83,11.62],[s*24.04,443.01,0],fin.material);
    clear.quad([-25.4,439,z],[-25.4,443.3,z],[25.4,443.3,z],[25.4,439,z]);
    clear.quad([-25.4,443.3,z],[-25.4,443.9,0],[25.4,443.9,0],[25.4,443.3,z]);
    panel.strut([-25.4,442.75,s*6.2],[25.4,442.75,s*6.2],.5,16);
    for(const v of [0.5,2.7,4.8,6.8]){
      const h=443.9-v*.6/6.8;
      trim.strut([-25.4,h,v*s],[25.4,h,v*s],.073);
    }
    for(let i=-10;i<=10;i++){
      const x=i*2.4;
      const p:Vec3=[x,439,z],q:Vec3=[x,443.3,z],r:Vec3=[x,443.9,0];
      fin.chain([p,q,r],.1,4,false,.23);
      for(const delta of [-.12,.12]){
        panel.strut([x,q[1]+delta,z],[x,r[1]+delta,0],.201,4,.043);
        panel.strut([x,439,z+delta],[x,443.32,z+delta],.201,4,.043);
      }
      trim.strut([x,443.59,s*3.55],[x,443.71,s*3.55],.153);
      trim.strut([x,439,s*4.91],[x,440.12,s*4.91],.059);
    }
    shadow.strut([-25.3,443.712,s*3.55],[25.3,443.712,s*3.55],.103);
    panel.strut([-24.64,440.12,s*4.91],[24.64,440.12,s*4.91],.073,8);
    for(const h of [439.16,443.3])panel.strut([-25,h,z],[25,h,z],.141);
    for(const h of [471.6,474.18,477.8,478.5]){
      const z=s*bridgeDepth(h);
      panel.strut([-27.5,h,z],[27.5,h,z],.109);
      fin.strut([-27.5,h-.152,z],[27.5,h-.152,z],.067);
    }
    shadow.quad([27.5*s,471.6,4.9*s],[27.5*s,471.6,-4.9*s],[s*jamb(471.6),471.6,-s*depth(471.6)],
      [s*jamb(471.6),471.6,s*depth(471.6)]);
    for(const y of [472.16,472.78,473.4]){
      const w=bridgeDepth(y)*s;
      trim.strut([-27.5,y,w],[27.5,y,w],.07);
    }
  }
  g.box([60.27,.16,7.8],[0,478.58,0],shadow.material);
  if(includeHall){
    for(const [a,b] of [[-4.6,-2.4],[-1.6,-.4],[.4,1.6],[2.4,4.6]]){
      g.box([55,.12,b-a],[0,473.94,(a+b)/2],fin.material);
      g.box([55,.07,b-a],[0,471.635,(a+b)/2],panel.material);
    }
    for(const z of [-2,0,2]){
      clear.quad([-27.5,474,z-.4],[-27.5,474,z+.4],[27.5,474,z+.4],[27.5,474,z-.4]);
      for(let i=-22;i<=22;i++)trim.strut([i*1.25,473.98,z-.4],[i*1.25,473.98,z+.4],.043);
    }
    for(const s of [-1,1]){
      g.box([.23,3.92,8.9],[s*25.19,475.91,0],shadow.material);
      panel.strut([-25,475.06,3.93*s],[25,475.06,3.93*s],.083,12);
      for(let x=-25;x<=25;x+=1.25){
        fin.strut([x,474,s*4.6],[x,477.81,s*bridgeDepth(477.81)],.086);
        trim.strut([x,474,s*3.95],[x,475.08,s*3.95],.038);
      }
    }
    g.box([50.3,.15,8.08],[0,477.96,0],fin.material);
    for(let x=-24;x<=24;x+=2.4)panel.strut([x,477.83,-4],[x,477.83,4],.103);
  }
  // Only the edges close at +492. The inspection trench runs under the
  // braces, one level below the two lips of the roof.
  for(const q of roof.slabs){
    const m=q.finish.includes('silver')?panel:q.finish.includes('steel')?trim:shadow;
    g.extrude({points:q.xz as Plan},q.y[0],q.y[1]-q.y[0],m.material);
  }
  for(const [a,b] of roof.ribs)trim.strut(a as Vec3,b as Vec3,.14,4,.16);
  for(const [a,b] of roof.braces)fin.strut(a as Vec3,b as Vec3,.11,8);
  for(const [x,y,z] of roof.mounts){
    const points:Plan=Array.from({length:32},(_,i)=>[x+1.01*Math.cos(i*Math.PI/16),z+1.01*Math.sin(i*Math.PI/16)]);
    g.extrude({points},y,.65,panel.material);
  }
  for(const m of [pane,lookout,trim,shadow,panel,fin,blue,clear,lights])m.flush();
  const root=group();
  root.rotation.y=swfcYaw;
  return root;
}
