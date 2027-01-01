import { between, localFace } from './space-shanghai-block';
import {
  divideBeds, garageRim, garageRoof, garageSegments, garageYaw, halfDrive, halfSill, halfWall,
  pullIns, rampFaces, rampLevel, rampPoint, rampTrees, rearLane, rearSurfaces, roofDepth, wallLevel,
} from './space-shanghai-huabin-garden-garage-plan';
import { lane, lawn } from './space-shanghai-huabin-garden-paths';
import type { Vec3 } from './space-state';
import { leaf, type Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';
import { pathDistance } from './space-xuhui-survey';

const point=(i:number,d:number,h:number):Vec3=>{
  const [x,z]=rampPoint(i,d);
  return [x,h,z];
};
const paint=(i:number,d:number)=>point(i,d,rampLevel(i)+.007);

function markings(p:Plot) {
  for(let i=0;i<=garageSegments;i++)
    p.quad('yellow',paint(i-1,-.056),paint(i,-.056),paint(i,.056),paint(i-1,.056));
  // Outbound arrow on the larger radius. Follow the chords of the
  // paving so the buried end of the yellow line never rises above it.
  const d=halfDrive/2;
  for(let i=3;i<=5;i++)
    p.quad('mark',paint(i-1,d-.088),paint(i,d-.088),paint(i,d+.088),paint(i-1,d+.088));
  p.tri('mark',paint(2,d-.395),paint(2,d+.395),paint(1,d));
  const [x,z]=rampPoint(0,0);
  p.box('slate',x,rampLevel(0)-.002,z,2*halfDrive,.012,.187,garageYaw);
  const at=localFace(x,z,garageYaw);
  for(let j=-16;j<=16;j++)
    p.box('frame',...at(.168*j,rampLevel(0)+.005,0),.094,.006,.14,garageYaw);
  for(const [a,b,c,d0] of pullIns) {
    const start=between(a,d0,.806),end=between(b,c,.806);
    for(let i=0;i<11;i++)
      p.stick('yellow',between(start,end,(i+.22)/11),between(start,end,(i+.74)/11),lane-.004,.006,.085);
  }
}

// Two continuous retaining walls with alternating kerbstones and a
// dark painted rail. Adjacent wedges share their exact vertical edge.
function retainingWall(p:Plot,side:number) {
  const middle=side*(halfSill+halfWall)/2;
  const rail=(i:number,h:number)=>point(i,middle,wallLevel(i)+h);
  for(let i=1;i<=garageSegments;i++) {
    const band=(key:string,a:number,b:number,top:(index:number)=>number)=>{
      const lo=side>0?a:-b, hi=side>0?b:-a;
      const cap=(j:number,d:number)=>point(j,d,top(j));
      const foot=(j:number,d:number)=>point(j,d,lawn-.03);
      p.quad(key,cap(i-1,lo),cap(i,lo),cap(i,hi),cap(i-1,hi));
      if(Math.abs(lo)!==halfSill || key==='cream')
        p.quad(key,foot(i-1,lo),foot(i,lo),cap(i,lo),cap(i-1,lo));
      if(Math.abs(hi)!==halfSill || key==='cream')
        p.quad(key,foot(i-1,hi),cap(i-1,hi),cap(i,hi),foot(i,hi));
      if(i===1) p.quad(key,foot(0,lo),cap(0,lo),cap(0,hi),foot(0,hi));
    };
    band(i%2?'yellow':'frame',halfDrive,halfSill,j=>rampLevel(j)+.142);
    band('cream',halfSill,halfWall,wallLevel);
    for(const h of [.193,.79]) p.taper('rail',rail(i-1,h),rail(i,h),.053,.053,5);
    const n=side>0?4:2;
    for(let j=0;j<n;j++) {
      const k=i-1+j/n;
      const [x,z]=rampPoint(k,middle), y=wallLevel(k);
      p.pole('rail',x,z,y+(j?.188:-.012),y+.799,j?.024:.052,4);
    }
  }
  const [x,z]=rampPoint(garageSegments,middle);
  p.pole('rail',x,z,garageRim-.008,garageRim+.818,.063,5);
}

function coveredEnd(p:Plot,plants:Plants) {
  const at=localFace(...garageRoof(0,0),garageYaw), w=halfWall*2,y=garageRim;
  const box=(key:string,u:number,h:number,d:number,a:number,b:number,c:number)=>
    p.box(key,...at(u,h,d),a,b,c,garageYaw);
  box('cream',-roofDepth/2,y-.743,0,roofDepth-.48,1.475,w);
  box('recess',-.234,y-.853,0,.037,1.399,halfDrive*2);
  box('slate',-.119,rampLevel(garageSegments)-.062,0,.238,.124,halfDrive*2);
  for(const s of [-1,1])
    box('cream',-.122,y-.74,s*(halfDrive+halfWall)/2,.244,1.48,halfWall-halfDrive);
  box('curb',-roofDepth/2+.01,y-.102,0,roofDepth+.06,.204,w+.052);
  box('island',-roofDepth/2,y+.023,0,roofDepth-.276,.07,w-.263);
  box('frame',.045,y-.189,0,.07,.045,w+.065);
  for(let i=-16;i<=16;i++)
    box('mark',.087,y-.189,i*.198,.018,.038,.103);
  for(let j=0;j<16;j++) {
    const [x,z]=garageRoof(-.54-(roofDepth-1.08)*p.random(),(p.random()-.5)*(w-.91));
    plants.tuft(leaf.blade,x,y+.048,z,.82,.112+.17*p.random(),3,.12);
  }
}

export function garageMouth(p:Plot,plants:Plants) {
  p.surface('cream','concrete',0xe5d7bc,.016,.866,.026);
  p.paint('yellow',0xe8b543,.035,.715,.026);
  p.paint('rail',0x26443d,.36,.47,.024);
  p.paint('recess',0x252527,.016,.932,.003);
  for(const {key,points,level} of rearSurfaces) p.slab(key,points,lawn-.068,level);
  for(const f of rampFaces) p.tri('asphalt',...f);
  markings(p);
  for(const s of [-1,1]) retainingWall(p,s);
  coveredEnd(p,plants);
  for(const {pt:[x,z],h,r} of rampTrees) plants.tree('camphor',x,lawn,z,h,r);
  for(const [a,b,r] of divideBeds) {
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/(r*1.48));
    for(let i=0;i<=n;i++){
      const [x,z]=between(a,b,i/n);
      plants.tuft(leaf.privet,x,lawn,z,r*1.31,.365+.63*r*p.random(),5,.217);
      if(i%3===1)plants.bush(x,lawn,z,.684*r,.554+r*.33);
    }
  }
  // The outside wall runs very close to the second drive. Taper the
  // bushes into a low fringe as its verge narrows.
  for(let j=1;j<garageSegments;j++) {
    const [x,z]=rampPoint(j,halfWall+(j<5?.92:.302));
    const r=Math.min(j<5?.761:.226,(pathDistance(x,z,rearLane)-2.46)*.71);
    if(r>.12) plants.tuft(leaf.privet,x,lawn,z,1.65*r,.426+1.381*r*p.random(),4,.172);
    if(j<5) plants.bush(x,lawn,z,.83*r,1.141+p.random()*.76);
  }
  for(let j=6;j<=19;j+=2) {
    const [x,z]=rampPoint(j,-halfWall-.726);
    plants.bush(x,lawn,z,j<9?.384:.529,.68+p.random()*.88,j%5===3);
  }
}
