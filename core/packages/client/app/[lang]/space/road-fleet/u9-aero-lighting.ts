import * as THREE from 'three';
import { finish, samples, skin } from '../cybercab/shell-surface';
import type { RoadKit, VehiclePose, XYZ } from './kit';
import { mould, sides, type Point } from './u9-aero-surface';
import { arch, mix, noseZ, tailLip, tailZ } from './u9-shell-profile';

// Each die has a separate face and a light-return bevel. Build them into a
// single indexed geometry per circuit, including on the unbatched model.
function circuit(parent:THREE.Group,mat:THREE.Material,deep:boolean) {
  const p:number[]=[], uv:number[]=[], index:number[]=[];
  function die(a:XYZ,b:XYZ,c:XYZ,d:XYZ) {
    const base=p.length/3;
    const vertices=[a,b,c,d];
    for (const v of vertices) p.push(...v);
    uv.push(0,0,1,0,1,1,0,1);
    const reverse=((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*a[2]<0;
    const quad=(i:number,j:number,k:number,l:number)=>{
      if (reverse) index.push(i,l,k,i,k,j);
      else index.push(i,j,k,i,k,l);
    };
    quad(base,base+1,base+2,base+3);
    if (!deep) return;
    // Flare the return around the die in its own sloping plane. Including
    // the local Z slope keeps the two shoulders even on wraparound lamps.
    const cx=(a[0]+b[0]+c[0]+d[0])*.25, cy=(a[1]+b[1]+c[1]+d[1])*.25;
    const cz=(a[2]+b[2]+c[2]+d[2])*.25;
    for (let i=0;i<4;i++) {
      const [x,y,z]=vertices[i], j=(i+1)%4;
      p.push(x+.09*(x-cx),y+.09*(y-cy),z+.09*(z-cz)-Math.sign(z)*.0022);
      uv.push(i===1||i===2?1:0,i>=2?1:0);
      quad(base+j,base+i,base+i+4,base+j+4);
    }
  }
  function close() {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(index);
    g.computeVertexNormals();
    parent.add(new THREE.Mesh(g,mat));
  }
  return {die,close};
}

const parked=(p:VehiclePose)=>p.parked||p.gear==='P';

// The body-coloured blade reaches into the C-shaped lens. The uncovered
// centre is part of the fascia, not a second rectangular black lamp housing.
// https://carnewschina.com/wp-content/uploads/2025/11/e59bbee78987-213-edited.png
const trace:[Point,Point][]=[
  [[.373,.39],[.379,.372]], [[.473,.439],[.473,.389]],
  [[.594,.499],[.573,.41]], [[.711,.562],[.668,.443]],
  [[.812,.608],[.753,.476]], [[.873,.63],[.798,.492]],
  [[.898,.622],[.818,.486]], [[.914,.573],[.826,.462]],
  [[.92,.492],[.812,.429]], [[.915,.403],[.781,.395]],
  [[.892,.35],[.734,.359]], [[.835,.319],[.677,.324]],
  [[.751,.288],[.624,.3]], [[.628,.249],[.553,.271]],
  [[.492,.221],[.495,.241]],
];

function headlights(k:RoadKit,smoke:THREE.Material) {
  const part=k.part('headlights'), n=k.ride?36:98;
  const porcelain=finish(0x84939e,.38,.16,0xe7f7ff);
  const prism=finish(0x40505e,.57,.19,0xd6ecff);
  const ceramic=finish(0x6e7a82,.59,.14,0xd9eeff);
  const emit=finish(0x132339,.42,.085,0xe4f7ff);
  const reflector=finish(0x657683,.74,.086);
  const cover=new THREE.MeshPhysicalMaterial({color:0x6b9ac0,roughness:.066,metalness:.15,
    transparent:true,depthWrite:false,opacity:.124,clearcoat:1,clearcoatRoughness:.05});
  const pixels=circuit(part,prism,!k.ride), rays=circuit(part,ceramic,!k.ride);
  const curves=[0,1].map(i=>new THREE.CatmullRomCurve3(
    trace.map(pair=>new THREE.Vector3(...pair[i],0)),false,'catmullrom',.4));
  const pipeWidth=(u:number)=>{
    const edge=curves[0].getPoint(u).distanceTo(curves[1].getPoint(u));
    return (.006+.007*Math.min(1,u*13,(1-u)*10))/edge;
  };
  for (const s of sides) {
    const at=(x:number,y:number,d:number):XYZ=>[s*x,y,noseZ(x,y)-d];
    const path=(u:number,v:number,d:number):XYZ=>{
      const a=curves[0].getPoint(u), b=curves[1].getPoint(u);
      return at(mix(a.x,b.x,v),mix(a.y,b.y,v),d);
    };
    mould(part,smoke,n,k.ride?3:9,(u,v,w)=>path(u,v,mix(-.003,.012,w)));
    // Continuous light pipe, tapering to a point at both inboard ends.
    mould(part,porcelain,n,1,(u,v,w)=>{
      const t=mix(.003,.997,u);
      return path(t,.039+pipeWidth(t)*v,.011+.0045*w);
    });
    for (const [start,end,count] of [[.36,.62,9],[.626,.947,13]]) {
      for (let i=0;i<count;i++) {
        const t=mix(start,end,(i+.5)/count), width=(end-start)/count*.31;
        const v=Math.max(.28+.05*Math.cos(i*.52),
          .137+Math.max(pipeWidth(t-width),pipeWidth(t+width)));
        const j=.012*Math.cos(Math.PI*t);
        rays.die(path(t-width,v,.0148),path(t+width,v,.0148),
          path(t+j+width*.61,.81,.0148),path(t+j-width*.61,.81,.0148));
      }
    }
    // The fine matrix follows the upper lens. Keep all cells inside the
    // smoked carrier so none of them float over the painted blade.
    const rows=k.ride?1:2, cols=k.ride?14:27;
    for (let i=0;i<cols;i++) {
      const u=.075+.244*(i+.5)/cols, du=.061/cols;
      for (let j=0;j<rows;j++) {
        const v=.84+.074*j;
        pixels.die(path(u-du,v-.024,.0135),path(u+du,v-.024,.0135),
          path(u+du,v+.024,.0135),path(u-du,v+.024,.0135));
      }
    }
    // Individually seated projector lenses under the upper shoulder.
    for (const x of [.584,.65,.716,.782]) {
      const y=.449+.457*(x-.584);
      const ring=(rx:number,ry:number,d:number,start=0,end=2*Math.PI)=>
        samples(start,end,k.ride?8:28).map(t=>{
        const a=rx*Math.cos(t);
        return at(x+a,y+ry*Math.sin(t)+a*.44,d);
      });
      skin(part,k.black,[ring(.034,.025,.007),ring(.03,.022,.017),ring(.026,.017,.018)],[0,0,-1]);
      if (!k.ride) {
        skin(part,k.alloy,[ring(.027,.017,.0184),ring(.025,.015,.0196)],[0,0,-1]);
        skin(part,reflector,[ring(.025,.015,.0196),ring(.023,.014,.015),
          ring(.019,.012,.013),ring(.017,.0105,.017)],[0,0,-1]);
        // Light catches the polished upper lip above the recessed pupil.
        skin(part,k.alloy,[ring(.024,.014,.0197,.3,2.46),
          ring(.023,.0127,.0196,.3,2.46)],[0,0,-1]);
        skin(part,smoke,[ring(.017,.0105,.017),ring(.016,.01,.0182)],[0,0,-1]);
      }
      // The socket follows the swept fascia, while the convex optical
      // centre faces down the road. Both banks aim along the vehicle's -Z.
      const axis=noseZ(x,y);
      const pupil=(r:number,d:number)=>samples(0,2*Math.PI,k.ride?8:28).map((t):XYZ=>
        [s*(x+r*Math.cos(t)),y+r*Math.sin(t),axis-d]);
      skin(part,emit,[ring(k.ride?.026:.016,k.ride?.017:.01,.0182),
        ring(.012,.008,.0205),pupil(.005,.0225),pupil(.0001,.023)],[0,0,-1]);
    }
    if (!k.ride) {
      // Return the clear lens to the carrier around its perimeter. Give
      // the inboard projector enough depth under the tapering shoulder.
      const across=[0,...samples(.024,.976,8),1];
      const along=[0,...samples(.002,.998,n-2),1];
      skin(part,cover,along.map(u=>across.map(v=>{
        const edge=u===0||u===1||v===0||v===1;
        return path(u,v,edge?.012:.017+.012*arch(v)*Math.sqrt(arch(u)));
      })),[0,0,-1]);
      for (const radius of [.015,.961]) {
        skin(part,k.alloy,samples(.01,.99,n).map(t=>[
          path(t,radius,.0128),path(t,radius+.014,.0128),
        ]),[0,0,-1]);
      }
    }
  }
  pixels.close(); rays.close();
  k.animate(part,p=>{
    const day=!parked(p);
    porcelain.emissiveIntensity=p.lights?2.6:day?.85:0;
    ceramic.emissiveIntensity=p.lights?1.58:day?.64:0;
    prism.emissiveIntensity=p.lights?.72:day?.36:0;
    emit.emissiveIntensity=p.lights?3.8:0;
  });
}

function taillights(k:RoadKit,smoke:THREE.Material) {
  const part=k.part('tailLights'), n=k.ride?36:122;
  const garnet=finish(0x630815,.38,.121,0x86020b);
  const ruby=finish(0xb90918,.32,.125,0xff0712);
  const stop=finish(0x9d0f14,.21,.14,0xff0b06);
  const clear=finish(0xb6c0cc,.42,.13,0xd8f5ff);
  const dies=circuit(part,ruby,!k.ride), brakes=circuit(part,stop,!k.ride);
  const at=(x:number,v:number,d:number):XYZ=>{
    const r=x/.94;
    const y=.7+.014*r*r+.022*r**6+(.056-.043*r**8)*v;
    return [x,y,tailZ(x,y)+d+.009*Math.max(0,1-v*v)];
  };
  const span=(u:number,r:number)=>r*Math.sin((2*u-1)*1.45)/Math.sin(1.45);
  // Creased carbon carriers wrap below the lip of the rear clamshell.
  // Separate upper and lower returns leave a visible shadow around the lens.
  for (const side of sides) {
    const edge=(u:number,v:number,d:number):XYZ=>{
      const x=span(u,.942-.007*v);
      const y=at(x,side,0)[1];
      const limit=side>0?tailLip(x)-.013:.611+.013*x*x+.082*x**10;
      const h=mix(limit,y,v);
      return [x,h,tailZ(x,h)+d+.012*v+.008*arch(v)];
    };
    mould(part,k.carbon,n,k.ride?1:4,(u,v,w)=>edge(u,v,mix(-.005,.0025,w)));
    if (!k.ride) skin(part,k.rubber,samples(0,1,n).map(u=>[
      edge(u,0,.0031),edge(u,.075,.0037),
    ]),[0,0,1]);
  }
  mould(part,smoke,n,k.ride?2:6,(u,v,w)=>at(span(u,.935),2*v-1,mix(-.003,.008,w)));
  mould(part,garnet,n,k.ride?2:6,(u,v,w)=>at(span(u,.925),1.5*v-.68,.008+.004*w));
  mould(part,ruby,n,1,(u,v,w)=>at(span(u,.92),.54+.16*v,.012+.002*w));
  // A small reversing camera sits in the bridge between the two lamp banks.
  mould(part,smoke,4,3,(u,v,w)=>at((2*u-1)*(.058+.017*v),-.81+1.33*v,.011+.009*w));
  const bezel=(r:number,z:number)=>samples(0,Math.PI*2,k.ride?10:28).map((a):XYZ=>
    [r*Math.cos(a),.69+r*Math.sin(a),z]);
  skin(part,k.black,[bezel(.018,2.426),bezel(.014,2.431),bezel(.01,2.43)],[0,0,1]);
  skin(part,smoke,[bezel(.01,2.43),bezel(.0001,2.433)],[0,0,1]);
  // Dense raked blades span the rear. A lower circuit carries the stop signal
  // and separate short clear lenses are only illuminated in reverse.
  const count=k.ride?37:83, pitch=.844/count;
  for (const s of sides) {
    for (let i=0;i<count;i++) {
      const x=s*(.073+(i+.5)*pitch), r=s*pitch*.32;
      const shift=s*.006*Math.sin(i/count*Math.PI);
      const low=-.04-.5*Math.sin((i+.4)/count*Math.PI*.84);
      dies.die(at(x-r,low,.016),at(x+r,low,.016),at(x+r+shift,.462,.016),at(x-r+shift,.462,.016));
      if (i>count*.33) {
        brakes.die(at(x-r,-.634,.0145),at(x+r,-.634,.0145),at(x+r,low-.06,.0145),at(x-r,low-.06,.0145));
      }
    }
    mould(part,clear,k.ride?3:8,1,(u,v,w)=>at(s*(.16+.114*u),-.608+.106*v,.012+.002*w));
  }
  dies.close(); brakes.close();
  k.animate(part,p=>{
    const day=!parked(p);
    ruby.emissiveIntensity=k.signals.stop?3.6:p.lights?1.35:day?.43:0;
    garnet.emissiveIntensity=k.signals.stop?1.75:p.lights?.67:day?.14:0;
    stop.emissiveIntensity=k.signals.stop?4.2:0;
    clear.emissiveIntensity=k.signals.reverse?2.6:0;
  });
}

export function lamps(k:RoadKit) {
  const smoke=finish(0x0c1520,.46,.137);
  headlights(k,smoke);
  taillights(k,smoke);
}
