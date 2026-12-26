import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { Plants, leaf } from './space-xuhui-botany';
import { facade, pathLight, slattedSeat, utilityCover } from './space-xuhui-elements';
import { offset, ring } from './space-xuhui-kit';
import { bollard } from './space-xuhui-land';
import type { Plot } from './space-xuhui-plot';
import { between, heading, pathDistance, plaza as y, polar } from './space-xuhui-survey';
import { perimeter } from './space-xuhui-theatre-shell';

// Carry the east-west granite courses through from the former cement works.
// The pier-side pavement follows, but does not fill, the OSM water polygons.
export const quay:Plan=[
  [248.48,80],[256.35,123.35],[258.52,130.22],[264.57,143.85],
  [268.46,160.06],[277.86,162.17],[283.96,172.09],[283.78,185.8],
  [277.08,194.87],[275.1,219.45],[273.68,240.79],
];
const course=([x,z]:Point)=>z+x*.125;
const elevation=([x,z]:Point,h=y):Vec3=>[x,h,z];

function stonework(p:Plot){
  const east:Plan=[[168,85],[227,80],...quay];
  const west:Plan=[[168,85],[168,254]];
  const section=(path:Plan,d:number):Point=>{
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      if(course(b)>=d)return between(a,b,(d-course(a))/(course(b)-course(a)));
    }
    return path[path.length-1];
  };
  // Split the surface at the inlays and the kinks of the seawall. The
  // dark stripes are separate faces so they stay stable at drone height.
  const breaks=new Set([...east,...west].map(course));
  for(let n=140;n<275;n+=3){breaks.add(n);breaks.add(n+.443);}
  const ordered=[...breaks].sort((a,b)=>a-b);
  for(let i=1;i<ordered.length;i++){
    const a=ordered[i-1],b=ordered[i],mid=(a+b)/2;
    if(b-a<.0001||b>course(quay[quay.length-1]))continue;
    const k=mid>=140&&(mid-140)%3<.443?'basalt':'granite-pavers';
    const A=elevation(section(west,a)),B=elevation(section(west,b));
    const C=elevation(section(east,b)),D=elevation(section(east,a));
    if(i===1)p.tri(k,A,B,C);
    else p.quad(k,A,B,C,D);
  }
  const edge:Plan=[...east,...west.slice().reverse()];
  for(let i=1;i<edge.length;i++){
    const a=edge[i-1],b=edge[i];
    p.quad('precast',elevation(a,-1.41),elevation(a),elevation(b),elevation(b,-1.41));
  }
  // Close the sliver behind the pump-house path below its finished grade.
  p.slab('granite-pavers',[[168,76],[224,62.48],[227.2,66.38],[227.2,80.13],[168,85.27]],y-.36,y-.083);
}

const gardenRoof:Plan=[
  [154.8,107.2],[170.9,101.47],[180.93,108.84],[184.61,117.42],
  [182.8,123.6],[170.27,127.94],[160.76,127.83],[154.11,122.01],
];
const inner=(pt:Point,s:number)=>between([169,115],pt,s);
const close=(a:Plan)=>[...a,a[0]];
const inside=(x:number,z:number,path:Plan)=>path.every((a,i)=>{
  const b=path[(i+1)%path.length];
  return (b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])>=0;
});

// An angular service pavilion, planted above and edged with red mineral
// surfacing. Its stepped cut-back and vents face out towards the plaza.
function pavilion(p:Plot,plants:Plants){
  p.surface('clinker','pavers',0x833d33,.077,.823,.016);
  const height=y+4.16;
  const skirt:Plan=[[145.64,111.33],[149.69,100.09],[166.75,94.31],[173.32,94.29],
    [188.77,109.54],[184.33,132.07],[162.78,134.54],[154.18,130.86],[153.03,121.84]];
  p.slab('clinker',skirt,y-.19,y+.062);
  p.line('zinc',skirt,y+.079,.063,.053,true);
  p.slab('precast',gardenRoof,y-.13,height-.088);
  p.slab('ink',gardenRoof.map(v=>inner(v,1.005)),height-.183,height-.027);
  p.slab('granite-pavers',gardenRoof.map(v=>inner(v,1.008)),height-.024,height+.182);
  p.slab('verge',gardenRoof.map(v=>inner(v,.968)),height+.169,height+.248);
  for(let i=0;i<gardenRoof.length;i++){
    const a=gardenRoof[i],b=gardenRoof[(i+1)%gardenRoof.length];
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const {box}=facade(p,...b,heading(b,a));
    box('lip',L/2,y+.224,.047,L,.305,.098);
    box('seam',L/2,height-.344,.042,L,.068,.089);
    if(i===7||i===6){
      const w=L-.833;
      box('liner',L/2,y+1.705,.102,w,3.36,.182);
      box('pane',L/2,y+1.664,.209,w-.135,3.19,.058);
      box('light',L/2,y+3.401,.256,w-.195,.051,.167);
      for(let j=1;j<6;j++)box('steel',L/2+w*(j/6-.5),y+1.68,.276,.062,3.239,.084);
      for(const side of [-1,1])box('silver',L/2+side*.192,y+1.353,.351,.045,.956,.115);
    }else if(i===0||i===4){
      box('liner',L/2,y+1.91,.073,L-.784,2.88,.143);
      for(let j=0;j<19;j++)box('steel',L/2,y+.542+j*.15,.183,L-.868,.085,.117);
      for(let j=1;j<5;j++)box('graphite',L*j/5,y+1.913,.266,.076,2.875,.092);
    }else{
      for(let j=1;j<Math.ceil(L/1.22);j++)box('lip',j*1.22,y+2.013,.009,.013,3.864,.018);
    }
  }
  const boundary=close(gardenRoof);
  for(let i=0;i<2200;i++){
    const x=154+31*p.random(),z=101.3+27*p.random();
    if(!inside(x,z,gardenRoof)||pathDistance(x,z,boundary)<.782)continue;
    const h=.22+.079*Math.sin(.4*x+.72*z)+p.random()*.105;
    plants.tuft(i%19===3?leaf.gold:i%11===2?leaf.panicle:leaf.privet,
      x,height+.242,z,.664+p.random()*.243,h,2,.157);
  }
  for(const [x,z,h] of [[149,106,5.9],[151.65,102.22,6.33],[175.26,130.38,5.73],[181.19,128.87,6.44]]){
    p.slab('soil',ring(x,z,.948,19),y+.053,y+.09);
    plants.tree('lime',x,y+.09,z,h,1.736,true);
  }
}

function treeAt(p:Plot,plants:Plants,[x,z]:Point,hero=false){
  const r=.716+p.random()*.369;
  p.slab('soil',ring(x,z,r,17),y+.073,y+.153);
  p.band('ink',x,z,r+.038,y+.134,.037,.067,16);
  const h=6.23+p.random()*2.19;
  plants.tree('plane',x,y+.151,z,h,h*(.23+p.random()*.086),true,hero);
  for(let j=0;j<15;j++){
    const [u,v]=polar(x,z,r*(.823+p.random()*.465),j*2.4);
    plants.tuft(leaf.blade,u,y+.139,v,.294,.16+p.random()*.11,2);
  }
}

function border(p:Plot,plants:Plants,points:Plan,outer:Plan,centres:Plan){
  const rim=[...points,...outer.slice().reverse()];
  p.slab('slate',rim,y-.091,y+.105);
  p.slab('verge',rim,y+.097,y+.142);
  p.line('zinc',rim,y+.149,.051,.043,true);
  for(const t of centres)treeAt(p,plants,t);
  for(let i=1;i<points.length;i++){
    const L=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
    for(let j=0;j<L*13;j++){
      const s=p.random();
      const a=between(points[i-1],points[i],s),b=between(outer[i-1],outer[i],s);
      const [x,z]=between(a,b,.07+p.random()*.85);
      if(centres.some(([u,v])=>Math.hypot(x-u,z-v)<.708))continue;
      const h=.159+.18*p.random();
      plants.tuft(j%17===1?leaf.gold:j%9===1?leaf.panicle:leaf.blade,x,y+.137,z,.352,h,2);
    }
  }
}

function trees(p:Plot,plants:Plants){
  const wing=perimeter()[1];
  const bend=(d:number)=>Array.from({length:17},(_,i)=>wing.point(.368+i*1.446,d));
  border(p,plants,bend(.083),bend(4.684),[2.1,6.91,11.72,16.53,21.34].map(u=>wing.point(u,2.378)));
  // Trees and benches form an intermittent ribbon outside the balcony.
  const a:Point=[209.7,247.26],b:Point=[240.1,243.46],angle=heading(a,b);
  const row=(d:number)=>[a,b].map(t=>offset(...t,angle,0,d));
  border(p,plants,row(-1.89),row(1.89),[.115,.311,.511,.708,.897].map(t=>between(a,b,t)));
  for(let j=0;j<5;j++){
    const [x,z]=offset(...between(a,b,(j+.52)/5),angle,0,2.298);
    slattedSeat(p,x,y,z,2.623,angle,j%2===0);
  }
  // The pavement continues across the Dome parcel. Keep the centre of
  // the lobby approach clear between the two rows of clipped young trees.
  const lobby=perimeter()[2];
  for(const d of [11.8,17.85])for(let j=0;j<8;j++){
    const u=11.47+j*3.437;
    if(j===3||j===4)continue;
    const [x,z]=lobby.point(u,d);
    p.slab('soil',ring(x,z,.92,18),y-.19,y+.029);
    p.band('ink',x,z,.932,y+.045,.051,.046,18);
    plants.tree(j%3?'plane':'lime',x,y+.032,z,5.36+p.random()*.92,1.39+p.random()*.524,true);
    for(let i=0;i<12;i++){
      const [px,pz]=polar(x,z,.641+.17*p.random(),i*2.4);
      plants.tuft(leaf.blade,px,y+.037,pz,.237,.219,2);
    }
    if(j%2===0)slattedSeat(p,x-1.741,y,z,2.449,lobby.angle(u));
  }
  const inland:Plan=[[211.36,82.74],[214.28,90.45],[220.62,106.45],[222.93,112.07],[225.66,115.66],[228.57,117.16]];
  const seaward:Plan=[[231.12,82.9],[233.1,90.22],[236.95,106.75],[238.12,111.87],[237.39,115.96],[232.77,117.74]];
  const orchard:Plan=[];
  for(let i=0;i<5;i++)for(let j=0;j<3;j++){
    const spread=1-i*.078;
    const z=86.183+i*6.645+p.random()*1.183;
    const x=214.031+i*2.719+j*6.441*spread+p.random()*.911;
    orchard.push([x,z]);
  }
  border(p,plants,inland,seaward,orchard);
  for(let j=0;j<89;j++){
    const i=Math.floor(p.random()*3)+1,s=p.random();
    const a=between(inland[i-1],inland[i],s),b=between(seaward[i-1],seaward[i],s);
    const [x,z]=between(a,b,.082+.82*p.random());
    if(orchard.some(([u,v])=>Math.hypot(x-u,z-v)<1.253))continue;
    plants.bush(x,y+.127,z,.421+p.random()*.41,.436+p.random()*.229,j%3===1);
  }
}

export function playhousePlaza(p:Plot){
  const plants=new Plants(p);
  p.surface('basalt','pavers',0x959591,.135,.654,.021);
  p.paint('soil',0x73614c,0,.93,.015);
  stonework(p);
  pavilion(p,plants);
  trees(p,plants);
  for(const [x,z] of [[191.8,100.2],[241.6,119.3],[245.9,138.5],[244.1,233.54],
     [204.8,249.98],[197.45,250.91],[175.3,236.82],[158,98.7]]){
    pathLight(p,x,y,z,5.86,-.123);
  }
  for(const [x,z] of [[232.61,123.41],[196.46,116.07],[196.32,245.81],[180.53,240.17]]){
    utilityCover(p,x,y,z);
  }
  for(let j=0;j<9;j++) {
    const x=190.85+j*2.117;
    bollard(p,x,y,78.8-(x-190.85)*.122,-.122,.657);
  }
  plants.flush();
}

