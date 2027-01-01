import { DoubleSide } from 'three';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { landing } from './space-shanghai-banks31-nanmatou-docks';
import type { Vec3 } from './space-state';
import { eastPortico, westPortico } from './space-shanghai-banks31-jiangnan-expo-portico';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { pierFive, pierThree, sailPitch, wharfHeight, type ExpoPier } from './space-shanghai-banks31-jiangnan-quay-plan';

type Pier=ReturnType<typeof landing>;
const eave=7.419,peak=10.912;

// The four-sided sails hang from the cable grid. Keep a shallow dip
// between the supports and a short, stiffer tip around each fitting.
function umbrella(k:Pier,cloth:Members,x:number,z:number) {
  const {frame,m}=k;
  const corner=(i:number,t:number):Vec3=>{
    const u=(i%4)/4;
    const a=i<4?2*u-1:i<8?1:i<12?1-2*u:-1;
    const b=i<4?-1:i<8?2*u-1:i<12?1:1-2*u;
    const boundary=eave-1.517*u*(1-u);
    const r=sailPitch*.499*t;
    const h=peak+(boundary-peak)*t-2.898*t*(1-t);
    return frame(x+r*a,h,z+r*b);
  };
  for(let i=0;i<16;i++) {
    const j=(i+1)%16;
    const tip=corner(0,0);
    cloth.triangle(tip,corner(j,.284),corner(i,.284));
    for(const [a,b] of [[.284,.594],[.594,1]])
      cloth.quad(corner(i,a),corner(j,a),corner(j,b),corner(i,b));
    if(i%2===0) {
      const wire=(t:number)=>{const [x,y,z]=corner(i,t);return [x,y-.063,z] as Vec3;};
      m.trim.chain([wire(0),wire(.284),wire(.594),wire(1)],i%4===0 ? .069 : .043);
    }
    m.white.strut(corner(i,1),corner(j,1),.078);
  }
  m.white.strut(frame(x,peak-.246,z),frame(x,peak+.317,z),.188,8);
  m.trim.strut(frame(x,eave-.574,z),frame(x,peak+.397,z),.122);
  m.light.strut(frame(x,eave-.624,z),frame(x,eave-.418,z),.422,8);
}

function canopy(k:Pier,plan:ExpoPier) {
  const {m,frame,box}=k;
  const cloth=new Members(k.g,k.finish('Membrane sails',0xede1c9,.077,.751,.165));
  cloth.material.side=DoubleSide;
  const {x,z,supports}=plan;
  const width=4*sailPitch,depth=3*sailPitch;
  k.footing(x,z+depth/2,width+1.737,depth+1.048,wharfHeight);
  for(const column of supports) {
    const {x:u,z:v}=column;
    const p=frame(u,eave,v);
    box(m.floor,u,v,.399,.438,.443,.682);
    m.white.strut(frame(u,.381,v),frame(u,eave+.246,v),.244,8);
    m.trim.strut(frame(u,.692,v),frame(u,.898,v),.279,8);
    for(const s of signs) {
      if(Math.abs(u+s*1.78-x)<width/2)m.trim.strut(frame(u,5.664,v),frame(u+s*1.78,eave-.445,v),.108);
      if(Math.abs(v+s*1.78-z-depth/2)<depth/2)m.trim.strut(frame(u,5.664,v),frame(u,eave-.445,v+s*1.78),.108);
    }
    for(const [a,b] of [[u+sailPitch,v],[u,v+sailPitch]]) {
      if(a>x+width/2+.01||b>z+depth+.01)continue;
      const j=frame(a,eave,b);
      const at=(t:number,y:number)=>frame(u+t*(a-u),eave+y,v+t*(b-v));
      m.white.strut(p,j,.142,4,.173);
      m.trim.strut(at(0,-.436),at(1,-.436),.096);
      for(let i=0;i<8;i++)
        m.trim.strut(at(i/8,i%2?-.434:0),at((i+1)/8,i%2?0:-.434),.062);
    }
  }
  for(let j=0;j<3;j++)for(let i=0;i<4;i++) {
    const a=x+sailPitch*(i-1.5),b=z+sailPitch*(j+.5);
    umbrella(k,cloth,a,b);
    for(const s of signs)m.trim.strut(frame(a-s*sailPitch/2,eave-.441,b-sailPitch/2),
      frame(a+s*sailPitch/2,eave-.441,b+sailPitch/2),.066);
    box(m.trim,a,b,wharfHeight+.008,sailPitch-.034,.106,.014);
    box(m.trim,a,b,wharfHeight+.011,.106,sailPitch-.034,.013);
  }
  cloth.flush();
}

function floats(k:Pier,plan:ExpoPier) {
  const {m,box,pontoon,bridge,frame}=k;
  const run=plan.number===3?13.461:11.163;
  const depth=9.926;
  const rise=.469;
  for(const side of signs) {
    const x=plan.x+side*16.193;
    pontoon(x,-run-depth/2+.128,24.352,depth);
    for(const s of signs) {
      const a=x+s*6.371;
      bridge(a,5.694,-run,rise,m.white);
      for(const t of signs) {
        const b=a+t*2.852;
        const post=(j:number,h:number)=>frame(b,rise+(1.014-rise)*j/9+h,-run*j/9);
        for(let j=0;j<9;j++)
          m.trim.strut(post(j,j%2?1.036:.167),post(j+1,j%2 ? .167 : 1.036),.075);
        m.light.strut(post(1,2.655),post(8,2.655),.046);
        box(m.edge,b,-.306,1.448,.136,.156,2.048);
      }
      k.guard(x+11.652*s,-run-.221,x+11.652*s,-run-depth+1.658,1.014);
      box(m.edge,x+s*10.734,-run-4.941,1.378,.46,.731,.702);
      box(m.white,x+s*10.734,-run-4.941,1.408,.489,.754,.188);
    }
    for(const [a,b] of [[-11.626,-9.351],[-3.374,3.374],[9.351,11.626]])
      k.guard(x+a,-run-.246,x+b,-run-.246,1.014);
  }
}

function terminal(plan:ExpoPier):ShanghaiSite {
  const {key,number,origin,end}=plan;
  return {
    key,ways:[],requires:number===3?[441870728,441878350]:[985832361,496382750],
    build(lots,material,font) {
      const k=landing('Expo Ferry L'+number,lots,material,origin,end,origin,true);
      canopy(k,plan);
      floats(k,plan);
      if(number===3)eastPortico(k,font);
      else westPortico(k,font);
      return k.group();
    },
  };
}

export const expoPier3=terminal(pierThree);
export const expoPier5=terminal(pierFive);
