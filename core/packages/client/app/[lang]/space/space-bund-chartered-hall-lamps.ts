import * as THREE from 'three';
import { series, soffit, tau, type HallKit } from './space-bund-chartered-hall-kit';
import type { Vec3 } from './space-state';

// The restored entrance has two tall, open Venetian glass assemblies, each
// with three rings of upward-facing cups and curled stems between the arms.
export function redPendant(k:HallKit,z:number) {
  const {g,m,round,turned,tube,light}=k;
  const axis = (a:number,r:number,y:number):Vec3 => [Math.sin(a)*r,y,z+Math.cos(a)*r];
  round(0,soffit-.031,z,.106,.064,m.metal,.156);
  round(0,5.948,z,.015,.36,m.brass,.015,8);
  for(let i=0;i<4;i++) {
    const link=new THREE.TorusGeometry(.031,.005,4,8).scale(1,1.64,1);
    g.add(link.rotateY(i%2*Math.PI/2),m.metal,[0,5.829+.072*i,z]);
  }
  turned(0,0,z,[
    [.008,2.766],[.063,2.854],[.065,2.913],[.046,2.948],[.147,2.994],
    [.182,3.066],[.061,3.114],[.032,3.197],[.032,5.403],[.096,5.47],
    [.057,5.553],[.16,5.799],[.129,5.792],[.02,5.631],
  ],m.ruby,16);
  const rings = [[16,.794,3.068,.137],[10,.639,3.823,.156],[6,.473,4.576,.128]];
  for(const [level,[count,r,y,rise]] of rings.entries()) {
    if(level) turned(0,y,z,[
      [.026,-.29],[.097,-.205],[.053,-.129],[.137,-.066],[.164,-.004],
      [.078,.039],[.046,.147],[.035,.211],
    ],m.ruby,12);
    for(let i=0;i<count;i++) {
      const a=tau*(i+.41*level)/count;
      const p=(h:number,v:number)=>axis(a,r*h,y+v);
      tube([p(.088,0),p(.34,.024),p(.684,-.106),p(.896,-.079),p(1,rise)],.014,m.ruby,8);
      const [x,cy,d]=p(1,rise);
      turned(x,cy,d,[
        [.012,-.039],[.059,-.012],[.094,.042],[.099,.072],[.086,.068],[.019,.012],
      ],m.ruby,8);
      g.add(new THREE.CylinderGeometry(.016,.017,.096,6,1,true),m.metal,[x,cy+.066,d]);
      const flame=new THREE.SphereGeometry(1,5,3).scale(.031,.069,.031);
      g.add(flame,m.flame,[x,cy+.164,d]);
      // Each scroll turns back under its stem. Vary the silhouette in
      // alternating planes so the profile stays legible from the floor.
      const start=y+(i%2?.047:.023), size=i%2?.864:1;
      const scroll=series(12).map(j=>{
        const t=j/11,ang=.39+tau*t*1.135,rad=.146*(1-.86*t);
        return axis(a+.135,r*.427+size*rad*Math.sin(ang),start+size*(.284+rad*Math.cos(ang)));
      });
      tube([axis(a+.135,.041,start),axis(a+.135,.121,start+.351*size),...scroll],
        .0078,m.ruby,16,3);
      if(!(i%2)) {
        const top=series(10).map(j=>{
          const t=j/9,ang=t*tau*1.13,rad=.129*(1-.79*t);
          return axis(a-.076,.245+rad*Math.sin(ang),y+.598+rad*Math.cos(ang));
        });
        tube([axis(a-.076,.04,y),axis(a-.076,.108,y+.578),...top],.009,m.ruby,13,3);
      }
    }
    for(let i=0;i<4;i++)light(...axis(i*tau/4,r*.76,y+rise+.187),.175);
  }
  for(let i=0;i<8;i++) {
    const a=i*tau/8;
    const spiral=series(12).map(j=>{
      const t=j/11,theta=t*tau*1.19,rad=.114*(1-.85*t);
      return axis(a,.149+rad*Math.sin(theta),5.336+rad*Math.cos(theta));
    });
    tube([axis(a,.041,4.924),axis(a,.092,5.314),...spiral],.0084,m.ruby,14,3);
  }
}

// The cafe lamps differ from the red glass in both construction and scale.
// Fabric shades sit on ivory arms beneath a bead chain and brass canopy.
export function cafePendant(k:HallKit,z:number) {
  const { g,m,disc,round,turned,tube,light }=k;
  round(0,6.114,z,.115,.132,m.brass,.16);
  round(0,5.526,z,.014,1.085,m.brass,.014,7);
  for(let i=0;i<8;i++) {
    const link=new THREE.TorusGeometry(.026,.005,3,7).scale(1,1.75,1);
    g.add(link.rotateY(i%2*Math.PI/2),m.metal,[0,5.426+.077*i,z]);
  }
  turned(0,0,z,[
    [.014,3.035],[.091,3.146],[.068,3.218],[.179,3.291],[.126,3.395],
    [.049,3.474],[.036,4.865],[.108,4.969],[.044,5.04],[.014,5.067],
  ],m.metal,12);
  for(const [level,[count,r,y]] of [[12,.946,3.37],[9,.701,3.66],[6,.459,3.95],[4,.253,4.214]].entries()) {
    for(const i of series(count)) {
      const a=tau*(i+.34*level)/count;
      const x=r*Math.sin(a), d=r*Math.cos(a);
      tube([[0,y,z],[.34*x,y-.041,z+.34*d],[.81*x,y-.116,z+.81*d],[x,y+.118,z+d]],
        .021,m.lime,5,3);
      const cy=y+.138;
      disc(x,cy,z+d,.144,m.flame,false,8);
      g.add(new THREE.CylinderGeometry(.086,.144,.203,8,1,true),m.silk,[x,cy+.1015,z+d]);
      disc(x,cy+.203,z+d,.086,m.silk,true,8);
    }
    for(let i=0;i<3;i++)light(r*Math.sin(tau*i/3),y+.156,z+r*Math.cos(tau*i/3),.17);
  }
}
