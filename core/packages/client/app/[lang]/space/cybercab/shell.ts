import * as THREE from 'three';
import { axles,body,type CabKit,type XYZ } from './kit';
import { belt,doorFront,doorRear,doorStations,doorTop,sideX,sill } from './shell-profile';
import { bead,finish,prism,samples,skin } from './shell-surface';
import { fascia } from './shell-fascia';

const nose=-body.length*.5, stern=body.length*.5;
const feet=.164;
const mix=THREE.MathUtils.lerp;
const glassTop=-.175;
const rearBreak=.776;
const sides=[-1,1] as const;
const outward:XYZ=[0,1,0];
const crown=(z:number,t:number,delta=0):XYZ=>{
  const y=doorTop(z), x=sideX(z,y);
  // A continuous crown with a tightly rolled edge and a broad centre.
  const h=.064-.027*THREE.MathUtils.smoothstep(z,1.2,stern)
    -.019*THREE.MathUtils.smoothstep(-z,1.55,-nose);
  return [x*t,y+h*(1-t*t)+delta,z];
};

function upper(k:CabKit,seal:THREE.Material,porcelain:THREE.Material) {
  const glass=k.part('glass'), roof=k.part('roof'), front=k.part('front'), tail=k.part('tail');
  const span=samples(-1,1,k.ride ? 18 : 32);
  const hood=samples(nose,doorFront,26);
  const windshield=[...doorStations.filter(z=>z<glassTop),glassTop];
  const head=[glassTop,...doorStations.filter(z=>z>glassTop),rearBreak];
  const trunk=samples(rearBreak,stern,34);
  const cover=(part:THREE.Group,zs:number[])=>{
    skin(part,k.paint,zs.map(z=>span.map(t=>crown(z,t))),outward);
    skin(part,porcelain,zs.map(z=>span.map(t=>crown(z,t,-.021))),[0,-1,0]);
    for (const end of [0,zs.length-1]) {
      const z=zs[end];
      skin(part,seal,span.map(t=>[crown(z,t),crown(z,t,-.021)]),[0,0,end ? 1 : -1]);
    }
  };
  cover(front,hood);
  cover(roof,head);
  if (!k.ride) cover(tail,trunk);

  // Windscreen ceramic frit, narrow A-pillars and a compression gasket.
  // The cabin omits the clear centre pane to preserve distant visibility.
  const rim=(z:number)=>.93-.029*THREE.MathUtils.smoothstep(z,doorFront,glassTop);
  if (!k.ride) skin(glass,k.glass,windshield.map(z=>span.map(t=>crown(z,t*rim(z)))),outward);
  for (const s of sides) {
    skin(roof,k.paint,windshield.map(z=>[crown(z,s*(rim(z)+.028)),crown(z,s*.979),crown(z,s)]),outward);
    skin(roof,porcelain,windshield.map(z=>[crown(z,s*(rim(z)+.006),-.021),crown(z,s,-.021)]),[0,-1,0]);
    skin(roof,seal,windshield.map(z=>[crown(z,s*rim(z)),crown(z,s*(rim(z)+.028))]),outward);
    skin(roof,seal,windshield.map(z=>[crown(z,s*rim(z)),crown(z,s*(rim(z)+.006),-.021)]),[-s,0,0]);
    bead(roof,seal,windshield.map(z=>crown(z,s*rim(z))),.0038);
    // Pinch weld around the aperture, with a black inner return.
    const rail=(z:number,e:number,dy:number):XYZ=>{
      const [x,y]=crown(z,s);
      return [x-s*e,y+dy,z];
    };
    const stations=[...doorStations, rearBreak];
    skin(roof,seal,stations.map(z=>[rail(z,0,0),rail(z,.006,-.007),rail(z,.036,-.012)]),[s,-1,0]);
    skin(roof,porcelain,stations.map(z=>[rail(z,.036,-.012),rail(z,.044,-.019),rail(z,.044,-.012)]),[-s,0,0]);
    bead(roof,seal,stations.map(z=>rail(z,.009,-.004)),.0056);
    if (k.ride) continue;
    // Embossed haunch lines run out at the deck corners.
    bead(front,seal,hood.map(z=>crown(z,s*(.825+.117*THREE.MathUtils.smoothstep(z,nose,doorFront)),.0005)),.0016);
    bead(tail,seal,trunk.map(z=>crown(z,s*.935,.0004)),.0019);
    bead(tail,k.paint,trunk.map(z=>crown(z,s*.946,.0001)),.0025);
  }
  bead(glass,seal,span.map(t=>crown(doorFront,t)),.0075);
  bead(glass,seal,span.map(t=>crown(glassTop,t)),.0065);
  if (!k.ride) {
    bead(tail,seal,span.map(t=>crown(rearBreak,t)),.0028);
    const lip=samples(stern-.042,stern,5);
    skin(tail,k.paint,lip.map(z=>span.map(t=>crown(z,t,.0005+.011*(1-t*t)*((z-stern+.042)/.042)**2))),outward);
    skin(tail,seal,span.map(t=>[crown(stern,t,.0005+.011*(1-t*t)),crown(stern,t)]),[0,0,1]);
  }
  // Recessed overhead vision housing just behind the upper black mask.
  const sensor=k.part('lights');
  const housing=prism(sensor,seal,[0,1.341,-.193],[.142,.044,.11]);
  housing.rotation.x=-.246;
  if (!k.ride) {
    const lens=finish(0x213c48,.62,.117);
    for (const x of [-.034,0,.034]) {
      const camera=new THREE.Mesh(new THREE.CylinderGeometry(.011,.013,.012,16),lens);
      camera.rotation.x=-Math.PI/2; camera.position.set(x,1.331,-.25);sensor.add(camera);
    }
  }
}

function archX(z:number,y:number) {
  return mix(Math.min(.869,sideX(z,y)+.004),.869,THREE.MathUtils.smoothstep(y,sill,.623));
}

function arch(k:CabKit,s:number,axle:typeof axles[number],matte:THREE.Material,liner:THREE.Material) {
  const shell=k.part('shell');
  const r=axle.radius+.062, c=axle.radius, center=axle.z;
  const a=samples(0,Math.PI,52);
  const opening=(theta:number,radius:number,x:number,offset=0):XYZ=>{
    const y=c+radius*Math.sin(theta)+offset, z=center-radius*Math.cos(theta);
    return [s*(x<.7 ? x : x-.869+archX(z,y)),y,z];
  };
  const band=(radius:number,x:number):XYZ[]=>[
    opening(0,radius,x,feet-c),...a.map(t=>opening(t,radius,x)),opening(Math.PI,radius,x,feet-c)
  ];
  const ridge=(r0:number,x0:number,r1:number,x1:number,mat:THREE.Material)=>{
    const b=band(r1,x1);
    skin(shell,mat,band(r0,x0).map((p,i)=>[p,b[i]]),[s,0,0]);
  };
  // The opening is real. The end returns continue below the wheel's
  // equator, leaving the halfshaft and the steering knuckle accessible.
  ridge(r,.869,r-.004,.876,k.paint);
  ridge(r-.004,.876,r-.013,.877,matte);
  ridge(r-.013,.877,r-.025,.869,matte);
  ridge(r-.025,.869,r-.026,.849,matte);
  const inner=band(r-.026,.849), backing=band(r-.013,.548);
  skin(shell,liner,inner.map((p,i)=>[p,backing[i]]),[0,-1,0]);
  // Deep inner splash guard with a relief for the upper strut and hub.
  skin(shell,liner,a.map((t,i)=>[backing[i+1],opening(t,.143+.097*Math.sin(t)**6,.548)]),[s,0,0]);
  for (const dir of sides) {
    skin(shell,liner,[feet,c].map(y=>[
      [s*.548,y,center+dir*(r-.013)],[s*.548,y,center+dir*.143]
    ]),[s,0,0]);
  }
  bead(shell,matte,band(r-.004,.876),.001);
  // Paint follows the wheel shoulder and blends into the upper crease.
  skin(shell,k.paint,a.map(theta=>{
    const [,low,z]=opening(theta,r,.869),top=belt(z);
    return samples(0,1,15).map((t):XYZ=>{
      const y=mix(low,top,t);
      const f=THREE.MathUtils.smoothstep(y,low,Math.min(top,low+.131));
      return [s*mix(archX(z,y),sideX(z,y),f),y,z];
    });
  }),[s,0,0]);
}

function sidesOfBody(k:CabKit,seal:THREE.Material,matte:THREE.Material,liner:THREE.Material) {
  const shell=k.part('shell');
  const haunch=samples(doorRear,stern,38);
  const rows=[0,.04,.16,.32,.48,.61,.68,.73,.78,.83,.88,.92,.96,.986,1];
  for (const s of sides) {
    // Rolled sill, low satin-black aero blade and a recessed weatherstrip.
    const rocker=doorStations.map(z=>{
      const x=sideX(z,sill);
      return [[s*(x-.036),feet,z],[s*(x+.004),.197,z],[s*(x+.015),.222,z],
        [s*(x+.01),.245,z],[s*x,sill,z],[s*(x-.023),sill-.004,z],[s*(x-.112),sill-.004,z]] as XYZ[];
    });
    skin(shell,matte,rocker.map(r=>r.slice(0,4)),[s,0,0]);
    skin(shell,k.paint,rocker.map(r=>r.slice(3)),[s,1,0]);
    bead(shell,seal,rocker.map(r=>r[5]),.006);
    bead(shell,k.alloy,rocker.map(r=>r[2]),.0016);
    for (const z of [doorFront,doorRear]) {
      const heights=rows.map(t=>mix(sill,belt(z),t));
      if (z===doorRear) heights.push(...samples(belt(z),doorTop(z),8).slice(1));
      const p=(y:number,e:number):XYZ=>[s*(sideX(z,y)-e),y,z];
      skin(shell,seal,heights.map(y=>[p(y,0),p(y,.023),p(y,.09)]),[0,0,z<0 ? 1 : -1]);
      bead(shell,seal,heights.map(y=>p(y,.018)),.005);
    }

    const shoulder=(z:number,t:number,offset=0):XYZ=>{
      const y=mix(belt(z),doorTop(z),t);
      return [s*(sideX(z,y)+offset),y,z];
    };
    skin(shell,k.paint,haunch.map(z=>samples(0,1,8).map(t=>shoulder(z,t))),[s,0,0]);
    skin(shell,liner,haunch.map(z=>samples(0,1,5).map(t=>shoulder(z,t,-.023))),[-s,0,0]);
    const sail=samples(doorRear,1.135,20);
    skin(shell,seal,sail.map(z=>{
      const taper=.96*(1-(z-doorRear)/.385);
      return samples(0,1,6).map(t=>shoulder(z,.018+taper*t,.003));
    }),[s,0,0]);
    bead(shell,seal,haunch.map(z=>shoulder(z,0,.002)),.0024);
    if (k.ride) continue;

    for (const axle of axles) {
      arch(k,s,axle,matte,liner);
      const forward=axle.z<0;
      for (const end of sides) {
        const bound=end<0 ? forward ? nose : doorRear : forward ? doorFront : stern;
        const station=axle.z+end*(axle.radius+.062);
        const zs=samples(station,bound,Math.max(3,Math.ceil(Math.abs(station-bound)*40)));
        const sideRows=zs.map(z=>{
          const heights=[feet,.206,.235,.282,...rows.map(t=>mix(sill,belt(z),t))];
          return heights.map((y):XYZ=>{
            const f=THREE.MathUtils.smoothstep(Math.abs(z-station),0,Math.min(.131,Math.abs(bound-station)));
            const h=THREE.MathUtils.smoothstep(y,axle.radius,axle.radius+.131);
            return [s*mix(archX(z,y),sideX(z,y),1-(1-f)*(1-h)),y,z];
          });
        });
        const split=forward || end<0 ? 2 : 6;
        skin(shell,matte,sideRows.map(r=>r.slice(0,split+1)),[s,0,0]);
        skin(shell,k.paint,sideRows.map(r=>r.slice(split)),[s,0,0]);
      }
    }
  }
}

// The carrier stays on the quarters when the hatch is separated. The
// shaped tub clears the rear suspension towers and the inboard wheel boxes.
function storage(k:CabKit,seal:THREE.Material,matte:THREE.Material,liner:THREE.Material) {
  const shell=k.part('shell'),tail=k.part('tail');
  const rails=samples(.783,2.135,24);
  const section=(z:number):XYZ[]=>{
    const wheel=THREE.MathUtils.smoothstep(z,.785,1.13)*(1-THREE.MathUtils.smoothstep(z,1.64,1.947));
    const floor=.473+.014*wheel;
    const width=.579-.163*wheel;
    const row:XYZ[]=[[0,floor,z],[width-.025,floor,z],[width,floor+.022,z],
      [width,.654+.139*wheel,z],[width+.022,.675+.138*wheel,z],
      [.622,.705+.17*wheel,z],[.655,.78+.14*wheel,z]];
    return [...row.slice(1).reverse().map(([x,y,Z]):XYZ=>[-x,y,Z]),...row];
  };
  skin(shell,liner,rails.map(section),outward);
  for (const z of [.783,2.135]) {
    skin(shell,liner,section(z).map(([x,y])=>[[x,y,z],[x,doorTop(z)-.057,z]]),[0,0,z<1 ? 1 : -1]);
  }
  for (let i=-6;i<=6;i++) {
    bead(shell,matte,rails.slice(1,-1).map(z=>[i*.061,section(z)[6][1],z]),.0038);
  }
  prism(shell,matte,[0,.48,2.028],[.176,.012,.056]);
  prism(shell,seal,[0,.487,2.027],[.139,.004,.038]);
  prism(shell,k.alloy,[0,.491,2.027],[.118,.008,.013]);
  const lamp=finish(0xe2dfd6,.07,.51,0x8a774f);
  for (const s of sides) {
    const start=(z:number):XYZ=>[s*.655,section(z).at(-1)![1],z];
    skin(shell,liner,rails.map(z=>[start(z),crown(z,.952*s,-.042)]),[-s,0,0]);
    bead(shell,seal,rails.map(z=>crown(z,.955*s,-.036)),.0091);
    bead(tail,matte,rails.map(z=>crown(z,.838*s,-.027)),.0112);
    const hinge=prism(shell,matte,[s*.451,1.176,.826],[.057,.018,.137]);
    hinge.rotation.x=.2;
    const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.013,.013,.078,12),k.alloy);
    barrel.position.set(s*.451,1.187,.847);barrel.rotation.z=Math.PI/2;shell.add(barrel);
    prism(shell,seal,[s*.407,.943,.788],[.129,.046,.012]);
    prism(shell,lamp,[s*.407,.943,.797],[.104,.024,.007]);
    for (const z of [1.13,1.774]) {
      const x=section(z)[7][0]-.045,y=section(z)[6][1];
      bead(shell,k.alloy,samples(0,Math.PI,14).map(t=>[s*x,y+.024*Math.sin(t),z+.025*Math.cos(t)]),.0035);
      prism(shell,seal,[s*x,y+.004,z],[.023,.009,.069]);
    }
  }
  prism(tail,matte,[0,.953,2.105],[.124,.046,.076]);
  prism(tail,k.alloy,[0,.934,2.115],[.068,.025,.028]);
}

export function buildShell(k:CabKit) {
  const seal=finish(0x111417,.22,.295);
  const liner=finish(0x26282a,.04,.82);
  const matte=finish(0x303336,.28,.52);
  const porcelain=finish(0x938f85,.035,.772);
  upper(k,seal,porcelain);
  sidesOfBody(k,seal,matte,liner);
  if (!k.ride) {
    fascia(k,seal,matte);
    storage(k,seal,matte,liner);
  }
}
