import * as THREE from 'three';
import { body,type CabKit,type XYZ } from './kit';
import { belt,sideX } from './shell-profile';
import { bead,finish,prism,samples,skin } from './shell-surface';

// No grille at belt height. A continuous signature optic is set into the
// leading edge, with the driving optics recessed under its outer shoulders.
type Finish=THREE.Material;
const sides=[-1,1] as const;

function round(parent:THREE.Group,paint:Finish,at:XYZ,w:number,h:number,r:number,dir:number) {
  const x=w*.5, y=h*.5;
  const outline=new THREE.Shape();
  outline.moveTo(r-x,-y);
  outline.lineTo(x-r,-y);outline.quadraticCurveTo(x,-y,x,r-y);
  outline.lineTo(x,y-r);outline.quadraticCurveTo(x,y,x-r,y);
  outline.lineTo(r-x,y);outline.quadraticCurveTo(-x,y,-x,y-r);
  outline.lineTo(-x,r-y);outline.quadraticCurveTo(-x,-y,r-x,-y);
  const plate=new THREE.Mesh(new THREE.ShapeGeometry(outline,5),paint);
  plate.position.set(...at);plate.rotation.y=dir<0 ? Math.PI : 0;
  parent.add(plate);
}

function optic(parent:THREE.Group,material:Finish,x:number,y:number,z:number,
  radius:number,sign:number,depth=.003) {
  const lens=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius*1.07,depth,18),material);
  lens.rotation.x=sign*Math.PI*.5;
  lens.position.set(x,y,z);
  parent.add(lens);
}

export function fascia(k:CabKit,seal:Finish,matte:Finish) {
  const lamps=k.part('lights');
  const chrome=finish(0xc7c7bf,.85,.184);
  const smoke=finish(0x151d24,.39,.105);
  const sapphire=finish(0x1c3344,.68,.092);
  const white=finish(0xe4f7ff,.13,.187,0xb3dfff);
  const cool=finish(0xb3cbd6,.57,.189,0x607f8c);
  const garnet=finish(0x871524,.24,.171,0x56000a);
  const red=finish(0xff2332,.07,.155,0xff0710);
  const amber=finish(0xfd9915,.08,.207,0xc55b05);
  const shadow=finish(0x090c10,.093,.82);
  const louvre=finish(0x21262c,.376,.384);

  // Side repeater and rear-looking camera pods on the fixed wings.
  for (const s of sides) {
    const pod=(t:number,u:number):XYZ=>{
      const z=-1.122+t*.134,y=.733+u*(.008+.018*t);
      const rise=.002+.012*Math.sin(t*1.89)*(1-u*u);
      return [s*(sideX(z,y)+rise),y,z];
    };
    const profile=samples(-1,1,9);
    skin(lamps,smoke,samples(0,1,12).map(t=>profile.map(u=>pod(t,u))),[s,0,0]);
    skin(lamps,seal,profile.map(u=>{
      const [x,y,z]=pod(1,u);return [[x,y,z],[x-s*.024,y,z]];
    }),[0,0,1]);
    bead(lamps,amber,samples(.09,.86,12).map(t=>pod(t,-.75)),.0017);
    const [x,y,z]=pod(1,0);
    optic(lamps,chrome,x-s*.01,y,z+.001,.009,1);
    optic(lamps,sapphire,x-s*.01,y,z+.003,.0072,1);
    optic(lamps,shadow,x-s*.01,y,z+.004,.0042,1);
  }

  for (const sign of sides) {
    const front=sign<0;
    const part=k.part(front ? 'front' : 'tail');
    const z=sign*body.length/2;
    const out:XYZ=[0,0,sign];
    const top=belt(z);
    const span=samples(-1,1,36);
    // Each station terminates exactly at the adjoining side skin.
    type Section = [height:number,recess:number,camber?:number];
    const point=(t:number,[y,d,h=0]:Section):XYZ=>
      [sideX(z,y)*t,y+h*(1-t*t),z-sign*d*(1-t**8)];
    const panel=(mat:Finish,...lines:Section[])=>{
      skin(part,mat,lines.map(line=>span.map(t=>point(t,line))),out);
    };
    if (front) {
      panel(matte,[.164,.043],[.18,.006],[.202,.003],[.237,.014]);
      panel(shadow,[.237,.014],[.246,.025],[.302,.024],[.33,.017]);
      panel(matte,[.33,.017],[.351,.012],[.358,.006]);
      panel(k.paint,[.358,.006],[.379,.001],[.422,0],[.489,.004],[.53,.013],[.553,.022,.01]);
      panel(seal,[.553,.022,.01],[.563,.024,.01],[.599,.016,.023],[.606,.008,.031]);
      panel(k.paint,[.606,.008,.031],[top,0,.045]);
    } else {
      panel(matte,[.164,.087],[.219,.026],[.237,.018],[.273,.004],[.301,0],[.418,0],[.438,.006]);
      panel(k.paint,[.438,.006],[.453,.003],[.487,.003],[.56,.014],[.61,.026],[.699,.038],
        [.762,.042],[.839,.033],[.871,.028,.009]);
      panel(seal,[.871,.028,.009],[.89,.026,.014],[.934,.015,.022],[.942,.008,.028]);
      panel(k.paint,[.942,.008,.028],[top,0,.037]);
    }

    const w=front ? .661 : .698;
    const line=(t:number,dy:number,forward:number):XYZ=>{
      const h=front ? .58+.018*(1-t*t) : .911+.016*(1-t*t);
      return [w*t,h+dy,z-sign*((front ? .014 : .015)*(1-t**8)-forward)];
    };
    const strip=(mat:Finish,lo:number,hi:number,advance:number,ts=span)=>{
      skin(lamps,mat,ts.map(t=>[line(t,lo,advance),line(t,hi,advance)]),out);
    };
    strip(smoke,-.018,.018,0);
    strip(front ? cool : garnet,-.011,.01,.0012);
    strip(front ? white : red,-.002,.007,.0022);
    bead(lamps,chrome,span.map(t=>line(t,.017,.0005)),.00125);
    for (const s of sides) {
      // Build up projector wells, reflectors and individual outer-end lenses.
      const zone=samples(s*.706,s*.982,13);
      strip(smoke,-.025,-.003,.0023,zone);
      strip(front ? cool : garnet,-.021,-.007,.003,zone);
      for (let i=0;i<6;i++) {
        const t=s*(.728+.045*i);
        strip(front ? white : red,-.018,-.009,.0042,[t-.016,t+.016]);
      }
      strip(front ? amber : red,-.019,.004,.003,samples(.982*s,s,3));
      const field=(t:number,u:number):XYZ=>{
        const localZ=z-sign*t;
        const level=belt(localZ)-.052-.013*u;
        return [s*(sideX(localZ,level)+.003),level,localZ];
      };
      // Short wraparound marker follows the projected corner, not a plane.
      skin(lamps,smoke,samples(.002,.191,14).map(t=>[field(t,-.18),field(t,1.18)]),[s,0,0]);
      skin(lamps,front ? amber : garnet,samples(.016,.175,12).map(t=>[0,.74].map((u):XYZ=>{
        const [x,y,Z]=field(t,u); return [x+s*.0012,y,Z];
      })),[s,0,0]);
    }

    // A tiny surround and two glass depths keep the camera legible close up.
    const lensY=front ? .529 : .833;
    const lensZ=z-sign*(front ? .013 : .033);
    round(lamps,seal,[0,lensY,lensZ+sign*.002],.063,.034,.012,sign);
    optic(lamps,smoke,0,lensY,lensZ+sign*.004,.014,sign);
    optic(lamps,sapphire,0,lensY,lensZ+sign*.007,.0098,sign);
    optic(lamps,shadow,0,lensY,lensZ+sign*.009,.0051,sign);
    optic(lamps,chrome,-.004,lensY+.003,lensZ+sign*.011,.0018,sign,.0008);

    if (front) {
      // Dark cooling slot with shaded vanes and aero curtains at either end.
      for (let i=0;i<5;i++) {
        const vane=prism(part,louvre,[0,.25+i*.0156,z+.016],[.96,.005,.008]);
        vane.rotation.x=-.26;
      }
      for (const x of [-.442,-.251,0,.251,.442]) prism(part,seal,[x,.282,z+.014],[.009,.079,.008]);
      for (const s of sides) {
        const contour:XYZ[]=[[s*.477,.245,z+.008],[s*.51,.326,z+.006],[s*.57,.35,z+.003],[s*.67,.391,z+.002]];
        bead(part,matte,contour,.005);
        const port:XYZ[]=[[s*.527,.25,z+.009],[s*.563,.32,z+.008],[s*.653,.36,z+.008]];
        skin(part,shadow,port.map(([x,y,Z])=>[[x,y,Z],[s*.669,y,Z]]),out);
        for (const x of [.576,.604,.632]) prism(part,louvre,[s*x,.286,z+.006],[.006,.073,.007]);
      }
    } else {
      // Registration recess and mounting hardware. The lower left sealed
      // cover comes away with the fascia, exposing the charging assembly.
      round(part,matte,[0,.678,z-.026],.344,.193,.016,sign);
      round(part,seal,[0,.678,z-.025],.328,.178,.009,sign);
      for (const x of [-.089,.089]) for (const y of [.614,.742]) {
        optic(part,k.alloy,x,y,z-.022,.0052,1);
        optic(part,seal,x,y,z-.02,.0026,1);
      }
      round(part,shadow,[-.49,.355,z+.0008],.172,.119,.017,sign);
      round(part,matte,[-.49,.355,z+.0015],.168,.115,.016,sign);
      for (const s of sides) {
        round(lamps,seal,[s*.584,.464,z-.001],.176,.025,.009,sign);
        round(lamps,garnet,[s*.584,.464,z+.002],.162,.015,.005,sign);
        round(lamps,smoke,[s*.187,.791,z-.029],.083,.021,.008,sign);
        round(lamps,cool,[s*.187,.791,z-.027],.069,.008,.003,sign);
      }
      const blade=(x:number):XYZ[]=>[[x,.172,z-.179],[x,.168,z-.063],[x,.235,z-.013]];
      for (const x of [-.416,-.212,0,.212,.416]) {
        skin(part,louvre,blade(x).map(([X,y,Z])=>[[X,y,Z],[X,y+.052,Z-.028]]),[1,0,0]);
        bead(part,matte,blade(x),.0042);
      }
    }
  }
  return red;
}
