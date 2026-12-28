import * as THREE from 'three';
import { block, front, onFace, panel, planPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// In the survey frame +x goes to the right as seen from the Bund and +d
// runs into the building. A Face's last argument is OUT, i.e. minus d.
// Heights in the hall start at the old landing, 3.185 m over the pavement.
export const level = 3.185;
export const half = 5.42;
export const pitch = 4.18;
export const bays = 9;
export const depth = pitch*bays;
export const axisX = -6.87;
export const axisD = 19.25;
export const yaw = Math.atan(.12);
export const both = [-1,1] as const;
export const at = (f:Face,x:number,y:number,d:number) => f(x,y,-d);
export const lanePlan = (x:number,d:number): Point => [
  axisX+x*Math.cos(yaw)-d*Math.sin(yaw), axisD+x*Math.sin(yaw)+d*Math.cos(yaw),
];
export function frame(f:Face,x:number,d:number,angle=0):Face {
  const c=Math.cos(angle), s=Math.sin(angle);
  return (u,y,t=0)=>f(x+u*c+t*s,y,-d-u*s+t*c);
}
export function along(f:Face,a:Point,b:Point) {
  const u=b[0]-a[0], v=b[1]-a[1];
  return { face:frame(f,(a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(v,u)), width:Math.hypot(u,v) };
}
export type Hall = ReturnType<typeof hallKit>;
type Mat = THREE.Material;

export function hallKit(lots:Lot, material:MaterialFactory) {
  const points=lots.get('way/178405872')!.points;
  const {g,outline,finish,group}=block('Bund 14 Marble Hall',
    [(points[5][0]+points[6][0])/2,(points[5][1]+points[6][1])/2],lots,material);
  // Exact same reference as bankKit, including its pavement override.
  g.group.position.y=-.44;
  const plan=outline(178405872);
  const stairs=front(plan[6],plan[5]);
  const foyer: Face=(x,y,t=0)=>stairs(x,y+level,t);
  const hall=frame(foyer,axisX,axisD,yaw);
  const paint=(name:string,colour:number,role:PeaceInteriorRole,metal=.042,rough=.55)=>
    peaceInteriorFinish(finish(name,colour,metal,rough,.001),role);
  const m={
    amber:paint('honey marble',0xe4b576,'marble',.058,.27),
    sand:paint('light terrazzo',0xecc995,'marble',.045,.26),
    clay:paint('russet tiles',0xa55136,'marble',.062,.265),
    gold:paint('ochre tiles',0xd9984e,'marble',.063,.29),
    green:paint('serpentine inlay',0x343a34,'marble',.118,.238),
    black:paint('dark plinth',0x242125,'marble',.128,.223),
    walnut:paint('stained joinery',0x542e22,'walnut',.116,.307),
    bronze:paint('aged bronze',0x754735,'brass',.52,.305),
    brass:paint('burnished edges',0xd8a256,'brass',.62,.241),
    alloy:paint('anodized frames',0xc9bcaa,'brass',.56,.267),
    lime:paint('ivory plaster',0xf4e6cf,'plaster',.022,.78),
    bevel:paint('shaded returns',0xc0a684,'plaster',.025,.72),
    recess:paint('joints',0x312520,'plaster',.029,.85),
    acid:paint('etched panels',0xa5b496,'paper',.12,.306),
    glass:regentGlass(finish('clear glass',0xbacbc8,.104,.149,.001)),
    opal:paint('opal centres',0xfff8e7,'opal',.036,.353),
    warm:paint('opal margins',0xffdfaf,'opal',.028,.42),
    greenleaf:paint('palm fronds',0x4c6838,'paper',.01,.68),
    greenbud:paint('young fronds',0x78954b,'paper',.01,.64),
    fiber:paint('palm sheaths',0x715435,'walnut',.02,.86),
  };
  m.greenleaf.side=m.greenbud.side=THREE.DoubleSide;

  // All dimensions are specified from the bottom, with x/d on centre.
  const box=(f:Face,x:number,y:number,d:number,w:number,h:number,l:number,mat:Mat)=>
    panel(g,f,[w,h,l],[x,y+h/2,-d],mat);
  const slab=(f:Face,ring:Plan,y:number,h:number,mat:Mat)=>{
    g.extrude({points:ring.map(([x,d])=>planPoint(f,x,-d))},f(0,y)[1],h,mat);
  };
  const round=(f:Face,x:number,y:number,d:number,r:number,h:number,mat:Mat,top=r,n=16)=>{
    onFace(g,f,new THREE.CylinderGeometry(top,r,h,n).translate(x,y+h/2,-d),mat);
  };
  const run=(p:Vec3[],r:number,mat:Mat,segments:number,sides=6)=>{
    const curve=new THREE.CatmullRomCurve3(p.map(v=>new THREE.Vector3(...v)));
    g.add(new THREE.TubeGeometry(curve,segments,r,sides,false),mat);
  };

  // Tile faces, leaflets and pierced screens have no hidden box backs.
  // Accumulate them here so each finish only contributes one mesh.
  const flat=new Map<Mat,number[]>();
  function quad(a:Vec3,b:Vec3,c:Vec3,d:Vec3,mat:Mat) {
    let xyz=flat.get(mat);
    if(!xyz) { xyz=[]; flat.set(mat,xyz); }
    xyz.push(...a,...b,...c,...a,...c,...d);
  }
  const sheet=(f:Face,x:number,y:number,d:number,w:number,h:number,mat:Mat)=>{
    quad(at(f,x-w/2,y,d),at(f,x+w/2,y,d),at(f,x+w/2,y+h,d),at(f,x-w/2,y+h,d),mat);
  };
  const tile=(f:Face,x:number,y:number,d:number,w:number,l:number,mat:Mat,down=false)=>{
    const a=x-w/2,b=x+w/2,c=d-l/2,e=d+l/2;
    const p=at(f,a,y,c),q=at(f,b,y,c),r=at(f,b,y,e),s=at(f,a,y,e);
    if(down) quad(p,s,r,q,mat); else quad(p,q,r,s,mat);
  };
  const done=()=>{
    for(const [mat,xyz] of flat) {
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(xyz.length/3*2),2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    flat.clear();
    const result=group();
    // Interior finish UVs encode openness and warm spill. Use the column
    // grid and coffer pitch, without baking the whole city or adding lights.
    const [ux,,uz]=stairs(1,0);
    const co=Math.cos(yaw), si=Math.sin(yaw);
    for(const mesh of result.children as THREE.Mesh<THREE.BufferGeometry, Mat>[]) {
      const {position:p,normal:n,uv}=mesh.geometry.attributes;
      for(let i=0;i<p.count;i++) {
        const rx=p.getX(i),rz=p.getZ(i),y=p.getY(i)-level;
        const u=ux*rx+uz*rz, d=uz*rx-ux*rz;
        if(mesh.material===m.glass) { uv.setXY(i,u+d,y); continue; }
        const x=(u-axisX)*co+(d-axisD)*si, z=(d-axisD)*co-(u-axisX)*si;
        const long=z>-.06;
        const wall=long ? half-Math.abs(x) : Math.min(Math.abs(u+10.72),Math.abs(u-3.79));
        const pier=long ? Math.hypot(Math.abs(x)-2.07,z-pitch*Math.round(z/pitch))-.33 : 4;
        const edge=Math.max(0,Math.min(wall,pier));
        const contact=(.16+.22*Math.exp(-edge*3.5))*Math.exp(-Math.abs(y)*3);
        const beam=long ? Math.abs(z-pitch*.5*Math.round(z/(pitch*.5))) : .72;
        const up=Math.max(0,n.getY(i));
        const sky=Math.min(1,Math.max(0,1-d/9))*(u< -4 ? 1 : .25);
        const opening=.86+.1*sky+.072*up-.19*Math.exp(-2.1*edge)-contact;
        const spill=(.036+.086*up+.11*Math.max(0,Math.min(1,y-3.08))*beam)*Math.min(1,.56+edge);
        uv.setXY(i,Math.max(.26,Math.min(1,opening)),Math.min(.29,spill));
      }
    }
    return result;
  };
  return { g,m,stairs,foyer,hall,box,round,slab,run,quad,tile,sheet,done };
}
