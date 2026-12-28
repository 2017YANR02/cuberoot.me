import * as T from 'three';
import type { Spa } from './space-shanghai-mandarin-spa-kit';
import { blade } from './space-shanghai-mandarin-spa-ritual';

// The shallow segmented bay looks into a private planted light well.
// Keep the whole courtyard below the existing ground-level plaza.
const station = (i: number): [number,number] => [3.015+9.085*i/8, 9.959+.312*((i-4)/4)**2];

function windowRun(k: Spa) {
  const { m, box }=k;
  for (let i=0; i<8; ++i) {
    const a=station(i),b=station(i+1);
    k.span(a,b,width => {
      k.pane(0,1.74,0,width,2.913);
      box(m.stone,0,.144,.082,width+.003,.288,.363);
      box(m.bronze,0,.291,.084,width+.004,.027,.378);
      box(m.bronze,0,3.141,.054,width+.003,.137,.212);
      box(m.stoneware,0,2.931,.068,width-.013,.336,.041);
      box(m.bronze,0,2.767,.069,width-.011,.023,.049);
      box(m.stoneware,0,.348,0,width,.076,.078);
      if (i>2 && i%2===1) k.candle(.15,.3045,.166,.053);
    });
  }
  for (let i=0; i<=8; ++i) {
    const [x,z]=station(i);
    box(m.bronze,x,1.724,z,.079,2.913,.112);
    box(m.nickel,x,1.754,z+.058,.035,2.841,.008);
  }
}

function bamboo(k: Spa) {
  // The same indexed stalks, leaves and stones are used in every export.
  const rnd=(n:number) => {
    const r=Math.sin(n*29.91+.613)*2483.24;
    return r-Math.floor(r);
  };
  const { m, box }=k;
  for (let i=0; i<57; ++i) {
    const x=3.352+i*.149+.23*rnd(i+78), z=8.192+.711*rnd(i+135);
    const h=3.345+.316*rnd(i+87);
    const dx=(rnd(i)-.5)*.411,dz=(rnd(i+981)-.5)*.34;
    const r=.014+.017*rnd(201+i);
    const mat=i%3?m.leaf:m.bud;
    const d=Math.hypot(dx,h,dz);
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx,h,dz).normalize());
    k.tone(.89+.24*rnd(33+i),()=> {
      k.add(mat,new T.CylinderGeometry(r*.599,r,d,6,1,true).applyQuaternion(q),x+dx/2,.148+h/2,z+dz/2);
      for (let j=1; j<4; ++j) {
        const f=.057+j*.215+.056*rnd(i+17);
        const u=x+dx*f, y=.148+h*f, v=z+dz*f, sign=(i+j)%2?1:-1;
        const xx=u+sign*(.139+.098*rnd(i+j+42)),zz=v+.11;
        if (xx<3.14 || xx>12.01) continue;
        const collar=r*(1.181-f*.411);
        k.add(m.bud,new T.CylinderGeometry(.942*collar,collar,.019,5,1,true).applyQuaternion(q),u,y,v);
        k.rod(mat,[u,y,v],[xx,y+.215,zz],.01,.013,false);
        for (let b=0; b<5; ++b) {
          const a=.18+(i*3+b*1.147+j*.46);
          blade(k,(b+j)%3?m.leaf:m.bud,xx,y+.215,zz,a,
            -.208+.251*rnd(i+j+19*b),Math.min(.35+.102*Math.cos(i+b),xx-3.052,12.079-xx),.036+.015*rnd(i+b),.177);
        }
      }
    });
  }
  for (let i=0; i<37; ++i) {
    const x=3.238+.235*i;
    k.tone(.66+.63*rnd(i+78),() => {
      k.ball(m.stoneware,x,.148,9.065+.179*rnd(i),.147+.117*rnd(i+110),
        .094+.158*rnd(43+i),.163+.171*rnd(i+26),7,.331*Math.sin(i),.49*Math.cos(i));
    });
  }
  // Recessed garden uplights illuminate trunks behind the bowed glass.
  for (let i=0; i<5; ++i) {
    const x=3.991+i*1.716;
    k.disc(m.dark,x,.062,9.589,.101,.042);
    k.disc(m.glow,x,.088,9.589,.072,.018);
    k.sources.push({x,y:1.11,z:9.179,power:.42});
  }
  box(m.stoneware,7.565,.022,8.561,9.016,.267,1.272);
  box(m.stoneware,7.564,1.98,8.043,9.082,4.024,.04);
  box(m.stoneware,7.564,3.968,9.249,9.086,.091,2.803);
  // A translucent-looking roof diffuser shades the soffit under the plaza.
  // No real lamp or opening is cut in the upper ground.
  k.tone(.9,()=>box(m.frost,7.56,3.871,8.823,8.894,.067,1.556));
  for (let i=0;i<8;++i) box(m.bronze,3.713+i*1.091,3.809,8.906,.059,.073,1.735);
  for (const x of [3.017,12.121]) box(m.stoneware,x,1.976,9.021,.116,4.044,2.445);
  k.patch(m.stoneware,16,4,(u,v)=>[
    3.025+9.069*u,.049,8.09+v*(1.869+.312*(u*2-1)**2),
  ],true);
  for (let i=0; i<2; ++i) {
    const r=.16+i*.065;
    k.ring(m.glass,5.2,.056,9.516,r,.003,r*.62,false,17);
  }
}

export function garden(k: Spa) {
  windowRun(k);
  bamboo(k);
  const { m, box }=k;
  // Upper return behind the curved blind prevents a diagonal ceiling gap.
  box(m.plaster,7.529,3.533,10.058,9.076,.686,.684);
}
