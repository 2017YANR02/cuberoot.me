import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, length, localFace, offsetPoint, panel, type Lot, type Plan, type Point } from './space-shanghai-block';
import { Members } from './space-shanghai-tower-members';
import { plantMaterial } from './space-shanghai-planting';
import { bedding } from './space-shanghai-garden';
import { heritageFinish } from './space-bund-heritage-finish';
import { huangpuParkFinish } from './space-bund-huangpu-park-finish';
import { riverFinish } from './space-bund-river-finish';
import { curtain } from './space-shanghai-curtain';
import { QuayLight } from './space-bund-quay-light';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

// Survey frame at the Rainbow Bridge. U follows the waterfront toward
// Gaoyang Road. V is positive toward the river. Heights are relative to -.65.
const bearing = -.447;
const world = localFace(-540,500,bearing);
export const pathY = .21, lawnY = .113;
export const tau = 2*Math.PI;
export const signs = [-1,1] as const;
export const seq = (n:number) => Array.from({length:n},(_,i)=>i);
export const up = ([x,z]:Point,y:number):Vec3 => [x,y,z];
export const oval = (x:number,z:number,a:number,b:number,n=32,turn=0):Plan => {
  const f=localFace(x,z,turn);
  return seq(n).map(i=>{
    const [u,,v]=f(a*Math.cos(i*tau/n),0,b*Math.sin(i*tau/n));
    return [u,v];
  });
};
export const curve = (points:Plan,count:number):Plan =>
  new THREE.SplineCurve(points.map(([x,z])=>new THREE.Vector2(x,z))).getSpacedPoints(count).map(p=>[p.x,p.y]);
export type Paint=THREE.Material;
export type Park=ReturnType<typeof parkland>;

export function parkland(lots:Lot,material:MaterialFactory,font:Font,part:'west'|'east'|'ropes') {
  const profiles={
    west:[0,'North Bund Maritime Park'],east:[343,'North Bund Terminal Gardens'],ropes:[0,'North Bund Magic Jungle'],
  } as const;
  const [shift,name]=profiles[part];
  const tower=part==='ropes';
  const [x,,z]=tower?world(60.39,0,36.36):world(shift,0);
  const site=block(name,[x,z],lots,material);
  const {g,finish}=site;
  const m={
    lawn:riverFinish(finish('fine fescue',0x779547,.016,.91,.056),'grass'),
    ink:riverFinish(finish('charcoal setts',0x6b6e6e,.049,.78,.062),'pavement'),
    walk:riverFinish(finish('garden path',0xc6c3b8,.02,.77,.057),'esplanade'),
    slab:heritageFinish(finish('flamed granite',0xb8b6ac,.037,.76,.09),'paving'),
    track:riverFinish(finish('red asphalt',0xc85245,.013,.894,.11),'road'),
    bark:finish('branches',0x5a4537,.018,.8,.027),
    leaf:plantMaterial(finish('summer canopy',0xe2ecb9,.011,.879,.016)),
    shade:huangpuParkFinish(finish('evergreen',0x436033,.013,.91,.038),'shrub'),
    lime:huangpuParkFinish(finish('golden privet',0x87a232,.011,.92,.045),'shrub'),
    sun:huangpuParkFinish(finish('daisies',0xfabe29,.02,.803,.137),'flowers'),
    rose:bedding(finish('azaleas',0xc8577c,.018,.83,.143)),
    dark:finish('graphite',0x30383c,.48,.363,.091),
    alloy:finish('brushed alloy',0xc2c8c8,.51,.326,.189),
    white:finish('porcelain enamel',0xe6e4dc,.14,.327,.183),
    silver:curtain(finish('mirror stainless steel',0xd7dee1,.895,.083,.031),'crease'),
    pane:curtain(finish('blue roof panels',0x2a637b,.47,.146,.071),'crease'),
    glass:architecturalGlass(finish('clear glazing',0x82aebb,.31,.137,.054)),
    oak:heritageFinish(finish('bench timber',0xae6f43,.047,.62,.123),'wood'),
    lamp:finish('warm LED',0xffdeb0,.03,.44,2.76),
    blue:finish('blue light guide',0x89dfff,.03,.361,2.58),
  };
  m.pane.side=THREE.DoubleSide;
  m.alloy.side=THREE.DoubleSide;
  const light=new QuayLight();
  const sheets=new Map<Paint,Members>();
  function batch(mat:Paint) {
    let b=sheets.get(mat);
    if(!b){b=new Members(g,mat);sheets.set(mat,b);}
    return b;
  }
  function surface(points:Plan,y:number,mat:Paint,holes?:Plan[]) {
    g.add(new THREE.ShapeGeometry(shanghaiShape({points,holes})).rotateX(-Math.PI/2),mat,[0,y,0]);
  }
  function slab(points:Plan,y:number,d:number,mat:Paint,holes?:Plan[]) {
    g.extrude({points,holes},y-d,d,mat);
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,mat:Paint,a=0) {
    panel(g,localFace(x,z,a),[w,h,d],[0,y,0],mat);
  }
  function post(x:number,y:number,z:number,r:number,h:number,mat:Paint,upper=r,n=8) {
    g.add(new THREE.CylinderGeometry(upper,r,h,n),mat,[x,y+h*.5,z]);
  }
  // Accumulate verge offsets before emitting triangles, so adjoining stone
  // bands and their dark kerbs meet on the same mitre even on the bends.
  function strip(points:Plan,left:number,right:number,y:number,mat:Paint) {
    const edge=(i:number,d:number)=>up(offsetPoint(points,i,d),y);
    let a=edge(0,left),b=edge(0,right),u=0;
    for(let i=1;i<points.length;i++) {
      const c=edge(i,right),d=edge(i,left),v=u+length(points[i-1],points[i]);
      batch(mat).quad(a,b,c,d,u,left,v,right);
      a=d;b=c;u=v;
    }
  }
  const roads:{center:Plan;width:number}[]=[];
  function path(points:Plan,width:number,y=pathY,mat=m.walk,kerb=.12) {
    const w=width/2;
    roads.push({center:points,width:w+kerb});
    strip(points,-w,w,y,mat);
    if(kerb>0) {
      const edge=mat===m.ink?m.slab:m.ink;
      strip(points,-w-kerb,-w,y,edge);
      strip(points,w,w+kerb,y,edge);
    }
    for(const sign of signs) {
      const rim=points.map((_,i)=>offsetPoint(points,i,(w+kerb)*sign));
      if(sign>0)rim.reverse();
      for(let i=1;i<rim.length;i++) {
        const a=rim[i-1], b=rim[i];
        batch(m.ink).quad(up(a,.024),up(a,y),up(b,y),up(b,.024));
      }
    }
  }
  function beacon(x:number,z:number,h=2.91,y=lawnY) {
    box(x,y+h*.5,z,.115,h,.137,m.dark);
    box(x,y+h-.18,z,.176,.425,.189,m.lamp);
    box(x,y+h+.076,z,.196,.111,.213,m.dark);
    box(x,y-.013,z,.32,.156,.32,m.ink);
    light.lamp([x,y,z],h*1.91,.652);
  }
  function bench(x:number,z:number,a:number,w=2.22,y=lawnY) {
    const f=localFace(x,z,a);
    for(const s of signs) {
      panel(g,f,[.105,.438,.472],[s*(w/2-.156),y+.188,0],m.dark);
      panel(g,f,[.139,.069,.51],[s*(w/2-.156),y+.392,0],m.alloy);
    }
    for(let i=-2;i<=2;i++)panel(g,f,[w,.066,.092],[0,y+.451,i*.107],m.oak);
    light.shade([x,y,z],w*.73,.683,a);
  }
  function assemble() {
    for(const b of sheets.values()) b.flush();
    const group=site.group();
    light.bake(group,m.walk,5);
    for(const mesh of group.children as THREE.Mesh[]) {
      // Use just the centre of a single pane for curved, seamless skins.
      // The reflection follows each vertex normal without a window grid.
      if(mesh.material===m.silver||mesh.material===m.pane) {
        const uv=mesh.geometry.attributes.uv;
        for(let i=0;i<uv.count;i++)
          uv.setXY(i,.254+.473*uv.getX(i),.215+.568*uv.getY(i));
      }
      mesh.geometry.translate(-shift,0,0).rotateY(-bearing+(tower?.087:0));
      mesh.geometry.computeBoundingSphere();
    }
    return group;
  }
  return {g,m,font,finish,light,batch,path,roads,strip,box,slab,surface,post,beacon,bench,assemble};
}
