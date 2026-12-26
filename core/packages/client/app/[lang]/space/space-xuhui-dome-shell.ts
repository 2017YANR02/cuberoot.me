import type { Point } from './space-shanghai-block';
import type { Plot } from './space-xuhui-plot';
import { facade, type Facade } from './space-xuhui-elements';
import { deg, mix, plaza as floor, polar3 } from './space-xuhui-survey';

// Way 321093879 fixes the plan and bearing. One of the OSM vertices is the
// doorway, not a nineteenth facet. SHL's roof plan has 18 equal fans, with
// the surviving conveyor entering the third fan east of the south joint.
export const centre:Point = [89.65,202.55];
export const sides = 18;
export const pitch = 20 * deg;
export const fanAngle = (i:number) => (6.78 + i * 20) * deg;
export const slopeWidth = Math.tan(pitch/2);
export const skirt = 44.68;

// Apothem and rise in metres. Three pitches, intermediate seam caps,
// a louvred perimeter slot and a 29.2 m high ventilator. The intermediate
// levels are estimated from the published plan and elevation photographs.
const breaks:Point[] = [
  [44.96,7.085], [43.67,8.085], [42.54,8.968], [37.02,13.251],
  [31.49,17.542], [23.86,21.151], [16.88,24.44], [8.56,26.211], [2.946,27.42],
];

function shellFan(p:Plot,f:Facade) {
  for(let i=1;i<breaks.length;i++){
    const [outer,low]=breaks[i-1], [inner,high]=breaks[i];
    const uv=(u:number,v:number):Point=>{
      const r=mix(outer,inner,v);
      return [(2*u-1)*r*slopeWidth,r];
    };
    p.patch(i===2?'slot':'polycarbonate',1,1,(u,v)=>{
      const [x,r]=uv(u,v);
      return f.at(x,floor+mix(low,high,v),r);
    },uv);
    // Each common standing seam belongs to the clockwise edge only.
    const m=inner*slopeWidth, n=outer*slopeWidth;
    const a=floor+low,b=floor+high;
    f.beam('zinc',[n,a+.083,outer],[m,b+.083,inner],.286,4,.173);
    f.beam('silver',[n,a+.192,outer],[m,b+.192,inner],.371,4,.059);
    for(const s of [-1,1]){
      f.beam('shadow-alloy',[n+s*.139,a+.229,outer],[m+s*.139,b+.229,inner],.022,4,.021);
    }
    if(i<breaks.length-1) {
      f.box('zinc',0,b+.059,inner,2*m-.151,.175,.18);
      f.box('silver',0,b+.141,inner+.02,2*m-.206,.068,.207);
      f.box('rib-glow',0,b+.018,inner+.09,2*m-.233,.041,.046);
    }
  }
  // Air intake between the edge panel and the first fold.
  for(let j=0;j<5;j++){
    const r=43.806-j*.225;
    f.box('steel',0,floor+8.163+j*.17,r,2*r*slopeWidth-.224,.055,.259);
  }
  for(let k=-5;k<=5;k++){
    const u=k*1.342;
    f.beam('shadow-alloy',[u,floor+8.094,43.846],[u,floor+8.956,42.74],.081);
    f.beam('bronze',[u+.039,floor+8.071,43.977],[u+.039,floor+8.952,42.86],.037);
  }
  f.box('shadow-alloy',0,floor+6.804,44.53,15.716,.55,.78);
  f.box('zinc',0,floor+6.938,44.919,15.843,.326,.09);
  for(const u of [-5.94,-1.98,1.98,5.94]){
    f.box('silver',u,floor+6.908,44.975,3.939,.281,.049);
    f.box('rib-glow',u,floor+6.738,44.902,3.85,.028,.131);
  }
}

function cupola(p:Plot){
  const [x,z]=centre;
  const level=floor+27.42;
  const start=fanAngle(0)-pitch/2;
  const ring=(k:string,r:number,y:number,w:number,h:number)=>{
    p.band(k,x,z,r,level+y,w,h,sides,start,start+2*Math.PI);
  };
  ring('silver',3.17,.041,.43,.183);
  ring('slot',2.903,.766,.22,1.461);
  for(let i=0;i<6;i++) ring('steel',2.996,.218+i*.199,.217,.065);
  for(let i=0;i<sides;i++){
    const a=start+i*pitch, b=a+pitch;
    p.radial('silver',x,z,2.995,a,level+.827,.178,1.311,.144);
    p.tri('chalk',[x,level+1.78,z],polar3(x,z,3.187,a,level+1.509),polar3(x,z,3.187,b,level+1.509));
    p.beam('zinc',polar3(x,z,3.176,a,level+1.523),polar3(x,z,.281,a,level+1.774),.049);
  }
  ring('silver',3.189,1.464,.298,.131);
  p.pole('zinc',x,z,level+1.68,level+2.68,.062);
  p.oval('signal',x,level+2.684,z,.074,.098,.074);
}

export function domeShell(p:Plot){
  p.surface('polycarbonate','opal',0xcdc8ce,.224,.419,.013);
  p.paint('slot',0x313238,.401,.605,.017);
  p.paint('rim',0x9fbeb6,.3,.301,.043);
  p.paint('rib-glow',0xffc897,.391,.338,3.64);
  p.paint('shadow-alloy',0x565962,.416,.48,.009);
  p.paint('bronze',0xbe9872,.62,.284,.112);
  for(let i=0;i<sides;i++) shellFan(p,facade(p,...centre,-fanAngle(i)));
  cupola(p);
}
