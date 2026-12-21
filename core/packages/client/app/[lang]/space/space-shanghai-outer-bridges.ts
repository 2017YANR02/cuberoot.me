import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

type Pair = [number,number];
export type Crossing = {
  id:'yangpu'|'xupu'; name:string; x:number; z:number; angle:number; lanes:number;
  length:number; span:number; width:number; deck:number;
  towerProfile:[number,number,number,number][]; crossbars:[number,number,number,number][];
  supportU:number[];
  stay:{ each:number; pylonY:Pair; pylonSideM:number; deckSideM:number; runInM:Pair; runOutM:Pair };
};

// Local Z follows the measured bridge axis. Keep the pylon stations and
// suspension fans independent of the length of the mapped road polygons.
export function outerBridge(b:Crossing, material:MaterialFactory) {
  const g=new CityGeometry(), y=b.deck, half=b.width/2, red=b.id==='yangpu';
  const pier=material(0xb5b2a7,.12,.75,.042), steel=material(0x858887,.35,.53,.042);
  const white=material(0xd5d4ce,.15,.58,.19), lane=material(0xe2dabe,.09,.71);
  const light=material(red?0xffb669:0xb9dafe,.2,.37,1.75);
  const towers=new Members(g,material(red?0x9e3529:0xc8d1d1,.16,.56,red?.51:.26));
  const wires=new Members(g,white), edge=new Members(g,light), rail=new Members(g,steel);
  const pavement=material(0x53575a,.01,.91);
  g.box([b.width,.67,b.length],[0,y-.335,0],pavement);
  const line=red?11.5:15.2;
  g.box([.59,.92,b.length],[0,y+.43,0],pier);
  for(const side of [-1,1]){
    const off=side*(line+(half-line)*.5);
    g.box([half-line,.23,b.length],[off,y+.085,0],pier);
    g.box([.3,.99,b.length],[side*line,y+.46,0],pier);
    g.box([.14,.045,b.length],[side*(line-.41),y+.026,0],lane);
    for(let l=1;l<b.lanes/2;l++) for(let u=4-b.length/2;u<b.length/2;u+=15)
      g.box([.15,.035,5],[side*(.36+(line-.74)*l/(b.lanes/2)),y+.024,u],lane);
    for(const h of [.75,1.23]) g.box([.11,.12,b.length],[side*(half-.16),y+h,0],steel);
    for(let u=1-b.length/2;u<b.length/2;u+=4)
      rail.strut([side*(half-.16),y+.16,u],[side*(half-.16),y+1.23,u],.1);
    g.box([.19,.23,b.length],[side*(half-.055),y-.56,0],light);
    g.box([.98,2.58,b.length],[side*(half-2.75),y-1.59,0],steel);
    g.box([1.53,.32,b.length],[side*(half-2.75),y-2.88,0],pier);
    for(const u of b.supportU) {
      g.box([4.3,y-3.17,4.65],[side*(half-5),(y-5.17)/2,u],pier);
      g.box([6,2,6],[side*(half-5),0,u],pier);
      if(side===1)g.box([b.width-2.5,2.24,5.1],[0,y-3.99,u],pier);
    }
  }
  for(let u=-b.length/2+3;u<b.length/2;u+=9)
    g.box([b.width-5.4,1.65,.43],[0,y-1.38,u],steel);
  for(const sign of [-1,1]){
    const u=sign*b.span/2;
    for(const [h,w,d,z] of b.crossbars)g.box([w,d,z],[0,h,u],towers.material);
    const toe=b.towerProfile[0][0];
    g.box([toe*2+13,4.6,19.7],[0,.81,u],pier);
    for(const side of [-1,1]){
      const path=b.towerProfile.map(([x,h,w,d])=>[
        [side*x-w/2,h,u-d/2],[side*x-w/2,h,u+d/2],
        [side*x+w/2,h,u+d/2],[side*x+w/2,h,u-d/2],
      ] as Vec3[]);
      for(let i=1;i<path.length;i++){
        const a=path[i-1],c=path[i];
        for(let j=0;j<4;j++)towers.quad(a[j],a[(j+1)%4],c[(j+1)%4],c[j]);
      }
      const top=path[path.length-1];
      towers.quad(top[0],top[1],top[2],top[3]);
      for(const k of side===1?[2,3]:[0,1])edge.chain(path.map(p=>p[k]),.24);
      const f=b.stay;
      const at=([lo,hi]:Pair,t:number)=>lo+(hi-lo)*t;
      for(const direction of [-1,1])for(let i=0;i<f.each;i++){
        const t=i/(f.each-1), run=at(direction<0?f.runInM:f.runOutM,t);
        const cable:Vec3=[side*f.pylonSideM,at(f.pylonY,t),u+sign*direction*2.68];
        const foot:Vec3=[side*f.deckSideM,y+.67,u+sign*direction*run];
        wires.strut(cable,foot,.214+.073*t,6);
        g.box([.71,1.02,1.57],foot,steel);
      }
    }
  }
  for(const m of [towers,wires,edge,rail])m.flush();
  const root=g.finish();
  root.name=b.name;
  root.position.set(b.x,0,b.z);
  root.children.forEach((mesh,i)=>{
    mesh.name=b.id+' structure '+(i+1);
    mesh.rotateY(b.angle);
  });
  return root;
}
