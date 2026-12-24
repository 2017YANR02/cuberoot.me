import * as THREE from 'three';
import { block, localFace, onFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import { plantMaterial } from './space-shanghai-planting';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { hallAngle, hallCentre, receptionFinish, type HallFinish } from './space-bund-reception-finish';

// u follows the wharf eastward, v faces the Huangpu. The reference corner
// comes from the adjacent preserved red warehouse rather than true north.
const quay=localFace(-1026.15,823.5,hallAngle);
const [x,,z]=quay(hallCentre,0);
export const axis:Face=(u,y,v=0)=>{
  const [px,,pz]=quay(u,y,v);
  return [px-x,y,pz-z];
};
export const level=4.39;
export const pair=[-1,1];
export const seq=(length:number)=>Array.from({length},(_,i)=>i);
export const tau=2*Math.PI;
export const halls=[
  {u:67.5, v:-17.65, width:70.1, depth:44.3, primary:true},
  {u:139.65, v:-19.82, width:61.54, depth:42.8, primary:false},
  {u:205.32, v:-19.96, width:55.08, depth:42.68, primary:false},
] as const;
export type Hall=typeof halls[number];

export const plane=(u:number,v:number,angle=0):Face=>{
  const f=localFace(u,v,angle);
  return (x,h,d=0)=>axis(...f(x,h,d));
};
export function faceOf(b:Hall,i:number) {
  const odd=i%2!==0;
  const left=i===3?-1:i===1?1:0;
  const front=i===2?-1:i===0?1:0;
  return {
    f:plane(b.u+left*b.width/2,b.v+front*b.depth/2,-i*Math.PI/2),
    width:odd?b.depth:b.width,
    longitudinal:!odd, river:i===0, east:i===1, street:i===2, west:i===3,
  };
}
export type Front=ReturnType<typeof faceOf>;
type Mat=THREE.Material;

export function studio(lots:Lot,material:MaterialFactory) {
  const {g,group,finish}=block('The Grand Halls',[x,z],lots,material);
  g.group.position.y=0;
  const paint=(role:HallFinish,name:string,color:number,metal:number,rough:number,light:number)=>
    receptionFinish(finish(name,color,metal,rough,light),role);
  const m={
    limestone:paint('stone','Jinshan granite',0xd1c6b5,.035,.753,.061),
    sill:paint('stone','dressed edges',0xeadccc,.045,.675,.087),
    red:paint('brick','red brick piers',0xb46a4f,.022,.84,.029),
    clay:paint('brick','bond courses',0xc47c62,.032,.81,.037),
    arch:paint('voussoir','arched brick lintels',0xbc7053,.023,.815,.061),
    grey:paint('brick','grey brick infill',0x939293,.026,.872,.035),
    face:paint('pier','polished red granite',0xb97c69,.05,.618,.051),
    roof:paint('roof','zinc mansards',0x676f7b,.279,.521,.027),
    ridge:paint('roof','folded seams',0x333944,.371,.457,.049),
    shadow:finish('recesses',0x29242a,.13,.751,.045),
    bronze:finish('aged bronze',0x74513a,.562,.461,.161),
    rim:finish('satin brass',0xb49063,.55,.393,.308),
    steel:finish('brushed steel',0xc0c6c9,.42,.321,.187),
    iron:finish('sash bars',0x383639,.44,.454,.057),
    clear:regentGlass(finish('foyer doors',0x92afb2,.251,.157,.013)),
    glass:paint('glass','bronze glazing',0x334653,.368,.252,.012),
    sky:paint('glass','silk interlayers',0x89a4af,.214,.251,.028),
    cold:paint('glass','link glazing',0x405665,.321,.211,.011),
    light:finish('trim lights',0xffca83,.119,.41,2.87),
    milk:finish('etched lantern glass',0xffe9c4,.081,.465,1.787),
    paving:paint('court','terrace paving',0xb9ab99,.022,.823,.064),
    plinth:paint('stone','platform basalt',0x6c6461,.071,.768,.037),
    turf:paint('leaf','garden turf',0x63803b,.021,.88,.029),
    hedge:paint('leaf','boxwood',0x455c2a,.017,.919,.039),
    shoots:paint('leaf','spring shoots',0x7e9647,.012,.9,.068),
    flower:paint('leaf','flower border',0xb84e56,.011,.84,.059),
    branch:plantMaterial(finish('camphor leaves',0x657542,.014,.836,.007)),
    bark:finish('branches',0x534336,.031,.853,.035),
    gallery:paint('wall','interior travertine',0xcbbb9f,.026,.645,.29),
    lacquer:paint('lacquer','polished marble',0x504041,.282,.173,.033),
    ink:paint('ink','estuary screen',0x92b1ad,.107,.355,.012),
    coffee:finish('walnut reveals',0x714d35,.096,.487,.218),
    porcelain:paint('opal','opal chandeliers',0xffedcd,.021,.402,.198),
  };

  const box=(f:Face,u:number,y:number,v:number,w:number,h:number,d:number,mat:Mat)=>
    panel(g,f,[w,h,d],[u,y,v],mat);
  const cube=(u:number,y:number,v:number,w:number,h:number,d:number,mat:Mat)=>box(axis,u,y,v,w,h,d,mat);
  const beam=(a:Vec3,b:Vec3,w:number,mat:Mat,d=w)=>g.beam(a,b,w,mat,d);
  const column=(p:Vec3,r:number,h:number,mat:Mat,t=r,sides=12)=>
    g.add(new THREE.CylinderGeometry(t,r,h,sides),mat,p);
  const slab=(ring:Plan,bottom:number,top:number,mat:Mat)=>g.extrude({points:ring.map(([u,v])=>{
    const [a,,b]=axis(u,0,v);
    return [a,b];
  })},bottom,top-bottom,mat);

  // Most fittings on the three facades are shallow. Omit invisible backs
  // recessed into stone. Separate facets retain true sharp edges on export.
  const sheets=new Map<Mat,number[]>();
  const quad=(a:Vec3,b:Vec3,c:Vec3,d:Vec3,mat:Mat)=>{
    let verts=sheets.get(mat);
    if (!verts) { verts=[]; sheets.set(mat,verts); }
    verts.push(...a,...b,...c,...c,...d,...a);
  };
  const strip=(f:Face,u:number,y:number,v:number,w:number,h:number,mat:Mat)=>{
    const a=u-w/2,b=u+w/2,low=y-h/2,high=y+h/2;
    quad(f(a,low,v),f(b,low,v),f(b,high,v),f(a,high,v),mat);
  };
  const relief=(f:Face,u:number,y:number,v:number,w:number,h:number,d:number,mat:Mat)=>{
    const a=u-w/2,b=u+w/2,low=y-h/2,high=y+h/2,back=v-d;
    const A=f(a,low,v),B=f(b,low,v),C=f(b,high,v),D=f(a,high,v);
    const E=f(a,low,back),F=f(b,low,back),G=f(b,high,back),H=f(a,high,back);
    quad(A,B,C,D,mat);
    quad(E,F,B,A,mat); quad(B,F,G,C,mat); quad(C,G,H,D,mat); quad(D,H,E,A,mat);
  };
  const over=(f:Face,u:number,y:number,v:number,w:number,d:number,mat:Mat)=>
    quad(f(u-w/2,y,v+d/2),f(u+w/2,y,v+d/2),f(u+w/2,y,v-d/2),f(u-w/2,y,v-d/2),mat);
  const rail=(f:Face,u:number,y:number,v:number,w:number,h:number,mat:Mat,n:number)=>{
    for (const dy of [0,h]) box(f,u,y+dy,v,w,.056,.079,mat);
    for (let i=0;i<=n;i++) box(f,u+(i/n-.5)*(w-.041),y+h/2,v,.032,h,.041,mat);
  };
  // Rounded bevel and a shadow groove around the long warehouse corners.
  function rounded(b:Hall,lo:number,hi:number,inset:number,rad:number,mat:Mat) {
    const ring:Point[]=[];
    for(const k of seq(4)) {
      const a=k*Math.PI/2;
      const u=b.u+(k===0||k===3?1:-1)*(b.width/2-inset-rad);
      const v=b.v+(k<2?1:-1)*(b.depth/2-inset-rad);
      for(const j of seq(9)) {
        const t=a+j*Math.PI/16;
        ring.push([u+rad*Math.cos(t),v+rad*Math.sin(t)]);
      }
    }
    slab(ring,lo,hi,mat);
  }
  function gable(f:Face,u:number,y:number,v:number,w:number,h:number,d:number,mat:Mat) {
    const path=new THREE.Shape([new THREE.Vector2(-w/2,0),new THREE.Vector2(w/2,0),new THREE.Vector2(0,h)]);
    onFace(g,f,new THREE.ExtrudeGeometry(path,{bevelEnabled:false,depth:d}).translate(u,y,v-d),mat);
  }

  function finishSite() {
    for(const [mat,values] of sheets) {
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(values,3));
      const uv=new Float32Array(values.length/3*2);
      for(let i=0;i<values.length;i+=3) {
        uv[2*i/3]=values[i]+values[i+2]*.17;
        uv[2*i/3+1]=values[i+1]+values[i+2]*.83;
      }
      geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
      geometry.computeVertexNormals();
      g.add(geometry,mat);
    }
    return group();
  }

  return {g,m,box,cube,beam,column,slab,quad,strip,relief,over,rail,rounded,gable,finishSite};
}
export type Studio=ReturnType<typeof studio>;
