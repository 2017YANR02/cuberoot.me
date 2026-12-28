import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  between, block, corners, counterclockwise, length, offsetPoint, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { Members } from './space-shanghai-tower-members';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { heritageFinish } from './space-bund-heritage-finish';
import { QuayLight } from './space-bund-quay-light';
import { regentStone } from './space-bund-regent-stone';
import { riverFinish } from './space-bund-river-finish';
import { offset } from './space-xuhui-kit';
import { Plot } from './space-xuhui-plot';
import { Plants } from './space-xuhui-botany';
import { bearing, local, grade } from './space-shanghai-long-shore-survey';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export const up = ([u,v]: Point,y: number): Vec3 => [u,y,v];
export const mix = (a: number,b: number,t: number) => a+(b-a)*t;
export const angle = (a: Point,b: Point) => Math.atan2(b[1]-a[1],b[0]-a[0]);

export function shoreKit(lots: Lot, material: MaterialFactory, font: Font, structure: boolean) {
  const name = structure ? 'Beipiao Wharf' : 'Long Museum grounds';
  const anchor: Point = structure ? [-3657,7595] : [-3691,7575];
  const site = block(name,anchor,lots,material);
  const {g, finish} = site;
  const light = new QuayLight();
  const trees = new Plot(material,font,0,0,name+' planting');
  trees.surface('bark-ridge','bark',0x645343,.02,.87,.016);
  const plants = new Plants(trees);
  const batch = (m: THREE.Material) => new Members(g,m);
  const lawn = finish('Fine turf',0x7a974e,0,.95,.016);
  lawn.userData.spaceShaderKey = 'xuhui-turf-v1';
  const petals = finish('Flowering cherry',0xfff1ed,.01,.96,.005);
  petals.userData.spaceShaderKey = 'xuhui-tree-v1';
  petals.side = THREE.DoubleSide;
  // Regent finish 1 is for enamelled metal. As in bakeRegentExterior,
  // the fractional part of U carries visibility and V carries light spill.
  const enamel = finish('Orange enamel',structure?0xea5b15:0xf37225,.31,.51,structure?.055:.41);
  if(structure)regentStone(enamel);
  const lamps:{at:Vec3;power:number;range:number}[]=[];
  function bakeFloods(geometry:THREE.BufferGeometry) {
    const {position:p,normal:n,uv}=geometry.attributes;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),ny=n.getY(i);
      let illumination=.068+.078*Math.max(0,ny);
      for(const {at,power,range} of lamps){
        const dz=at[2]-z;
        if(Math.abs(dz)>range)continue;
        const dx=at[0]-x,dy=at[1]-y,r2=dx*dx+dy*dy+dz*dz;
        if(r2>=range*range)continue;
        const incidence=dx*n.getX(i)+dy*ny+dz*n.getZ(i);
        if(incidence<=0)continue;
        const taper=1-r2/(range*range);
        illumination+=power*taper*taper*incidence/Math.pow(1.61+r2,1.5);
      }
      const openness=.949+.046*ny-.077*Math.max(0,1-y/3);
      uv.setXY(i,1+.5*openness,1-1/(1+.633*illumination));
    }
  }
  const m = {
    petal: batch(petals),
    flag: batch(exteriorFinish(finish('Grey granite flags',0xafafac,.065,.7,.089),'terrace')),
    quay: batch(riverFinish(finish('Quayside paving',0xbfb6a7,.04,.84,.057),'esplanade')),
    salt: batch(riverFinish(finish('Tidal granite',0x998e80,.06,.78,.054),'granite')),
    pale: batch(heritageFinish(finish('Fair faced concrete',0xd4d1c8,.03,.77,.117),'granite')),
    coping: batch(finish('Limestone',0xe5dfce,.06,.71,.149)),
    turf: batch(lawn),
    moss: batch(riverFinish(finish('Rough grass',0x687c42,.01,.87,.022),'grass')),
    asphalt: batch(exteriorFinish(finish('Asphalt walk',0x8c8984,.04,.91,.048),'tarmac')),
    track: batch(exteriorFinish(finish('Rubber track',0x84433b,.02,.9,.16),'tarmac')),
    ore: batch(exteriorFinish(finish('Corten',0x89472c,.27,.72,.112),'dash')),
    tie: batch(heritageFinish(finish('Creosoted ties',0x654a3d,.06,.69,.065),'wood')),
    plank: batch(exteriorFinish(finish('Timber boardwalk',0x96715c,.05,.65,.096),'timber')),
    rail: batch(finish('Hand rubbed timber',0x79402e,.06,.48,.16)),
    steel: batch(finish('Brushed steel',0xa5afb1,.6,.31,.144)),
    girder: batch(finish('Blue grey girders',0x535d63,.39,.51,.107)),
    dark: batch(finish('Cast iron',0x303a3e,.48,.46,.066)),
    glass: batch(regentGlass(finish('Clear glazing',0x7396a5,.19,.16,.012))),
    pane: batch(finish('Machinery windows',0x263e4a,.41,.23,.179)),
    ember: batch(enamel),
    ash: batch(finish('Climbing panels',0x909194,.032,.82,.065)),
    coral: batch(finish('Bouldering red',0xd94b33,.062,.72,.157)),
    green: batch(finish('Bouldering teal',0x178e94,.067,.65,.079)),
    oxide: batch(finish('Industrial red lead',0xac4616,.41,.54,.21)),
    yellow: batch(finish('Old safety markings',0xdeaa41,.06,.67,.19)),
    amber: batch(finish('Shielded lighting',0xffba68,.041,.38,2.84)),
    opal: batch(finish('Opal lamps',0xffefce,.04,.37,3.9)),
  };

  function box(b: Members,u: number,y: number,v: number,w: number,h: number,d: number,t=0) {
    const pt=(s:number,x:number) => offset(u,v,t,s*w*.5,x*d*.5);
    const a=pt(-1,-1), c=pt(1,-1), e=pt(1,1), f=pt(-1,1);
    const lo=y-h*.5, hi=y+h*.5;
    b.quad(up(a,lo),up(c,lo),up(e,lo),up(f,lo),0,0,d,w);
    b.quad(up(a,hi),up(f,hi),up(e,hi),up(c,hi),u-w*.5,v-d*.5,u+w*.5,v+d*.5);
    for (const [p,q] of [[a,c],[c,e],[e,f],[f,a]]) {
      b.quad(up(p,lo),up(p,hi),up(q,hi),up(q,lo),0,lo,length(p,q),hi);
    }
  }

  function fill(b: Members, shape: Plan, level: number, bottom?: number) {
    const pts = counterclockwise(corners(shape));
    const ring = pts.map(([x,z]) => new THREE.Vector2(x,z));
    for (const [i,j,k] of THREE.ShapeUtils.triangulateShape(ring,[])) {
      const a=pts[i], q=pts[j], c=pts[k];
      b.triangle(up(a,level),up(c,level),up(q,level),...a,...c,...q);
      if (bottom!==undefined) b.triangle(up(a,bottom),up(q,bottom),up(c,bottom),...a,...q,...c);
    }
    if (bottom!==undefined) pts.forEach((a,i)=>{
      const q=pts[(i+1)%pts.length];
      b.quad(up(a,bottom),up(a,level),up(q,level),up(q,bottom),0,bottom,length(a,q),level);
    });
  }

  function strip(b: Members, axis: Plan, width: number, level: number, shift=0) {
    let start=0;
    for(let i=1;i<axis.length;i++) {
      const end=start+length(axis[i-1],axis[i]);
      const at=(j:number,s:number)=>up(offsetPoint(axis,j,shift+s*width*.5),level);
      b.quad(at(i-1,-1),at(i-1,1),at(i,1),at(i,-1),start,shift-width*.5,end,shift+width*.5);
      start=end;
    }
  }

  function balustrade(a: Point, b: Point, y: number, end=y, timber=true, pitch=1.91) {
    const span=length(a,b), n=Math.ceil(span/pitch);
    const f=(t:number,h:number)=>up(between(a,b,t),mix(y,end,t)+h);
    (timber?m.rail:m.steel).strut(f(0,1.128),f(1,1.128),.086,4,.072);
    m.girder.strut(f(0,.092),f(1,.092),.041);
    if(timber) {
      m.amber.strut(f(0,1.081),f(1,1.081),.021);
      for(let i=0;i<n;i+=3) m.amber.strut(f((i+.22)/n,.129),f((i+.768)/n,.129),.029);
    }
    m.glass.quad(f(0,.109),f(0,1.091),f(1,1.091),f(1,.109),0,.109,span,1.091);
    for(let j=0;j<n;j++){
      const t=(j+.054)/n;
      m.steel.strut(f(t,-.014),f(t,1.116),.052);
    }
  }

  // One-sided treads and risers. The folded soffit follows the slope
  // below the nosings so the ground path can pass underneath a flight.
  function stair(a:Point,b:Point,y:number,top:number,w:number,n:number) {
    const t=angle(a,b), run=length(a,b)/n;
    const p=(i:number,side:number)=>offset(...a,t,i*run,side*w*.5);
    const point=(i:number,side:number,h:number)=>up(p(i,side),h);
    for(let i=0;i<n;i++) {
      const lo=mix(y,top,i/n), hi=mix(y,top,(i+1)/n);
      m.pale.quad(point(i,-1,lo),point(i,1,lo),point(i,1,hi),point(i,-1,hi),0,0,hi-lo,w);
      m.flag.quad(point(i,-1,hi),point(i,1,hi),point(i+1,1,hi),point(i+1,-1,hi),0,0,run,w);
      m.steel.strut(point(i,-1,hi-.014),point(i,1,hi-.014),.031);
    }
    m.girder.quad(point(0,-1,y-.12),point(n,-1,top-.12),point(n,1,top-.12),point(0,1,y-.12));
    for(const side of [-1,1]) {
      m.girder.strut(point(0,side,y+.021),point(n,side,top+.021),.086,4,.38);
      balustrade(p(0,side),p(n,side),y+.08,top+.08,false,1.48);
      const edge=side*(1+.097/w);
      m.amber.strut(point(0,edge,y+.121),point(n,edge,top+.121),.034);
    }
  }

  function bench(a:Point,t:number,w=3.2,y=grade) {
    const f=(d:number,h:number,s:number)=>up(offset(...a,t,d,s),y+h);
    for(const d of [-w*.36,w*.36]) {
      m.pale.strut(f(d,-.077,-.056),f(d,.41,0),.241,4,.43);
      m.dark.strut(f(d,.389,-.326),f(d,.389,.326),.141,4,.086);
    }
    for(let j=-2;j<=2;j++) {
      const [x,z]=offset(...a,t,0,j*.135);
      box(m.plank,x,y+.452,z,w,.082,.12,t);
    }
    light.shade(up(a,y),w*.68,.79,t,.77);
  }

  function assemble() {
    for (const b of Object.values(m)) b.flush(structure&&b===m.ember?bakeFloods:undefined);
    plants.flush();
    const group=site.group();
    for(const batch of trees.finish().children.slice()) group.add(batch);
    if (!structure) light.bake(group,m.quay.material,3.74);
    const [du,dv]=local(...anchor);
    for(const child of group.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      child.geometry.translate(-du,0,-dv).rotateY(-bearing);
      child.geometry.computeBoundingSphere();
      child.geometry.computeBoundingBox();
    }
    return group;
  }
  const outline = structure ? site.outline(793718850).map(([x,z]) => local(x+anchor[0],z+anchor[1])) : [];
  return {g,m,box,fill,strip,balustrade,stair,bench,trees,plants,light,lamps,outline,assemble};
}

export type Shore = ReturnType<typeof shoreKit>;
