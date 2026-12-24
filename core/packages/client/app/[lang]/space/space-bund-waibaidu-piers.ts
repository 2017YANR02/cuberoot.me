import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import { localFace, onFace, panel, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';

type Metal = THREE.Material;
type Palette = Record<'steel' | 'grey' | 'bolt' | 'pale' | 'dark' | 'granite' | 'plinth' |
  'stripe' | 'enamel' | 'pearl' | 'edge' | 'iron', Metal>;

const pair = [-1,1];
const seq = (length:number) => Array.from({length}, (_,i) => i);

// Retain the captured structural cores behind the facing. Levels are in
// city metres. The datum for the tide marks is the river plane at -0.50.
export function bridgePiers(g:CityGeometry, axes:Face, span:number, m:Palette) {
  const box = (x:number,y:number,z:number,w:number,h:number,d:number,mat:Metal) =>
    panel(g,axes,[w,h,d],[x,y,z],mat);
  const rod = (a:Vec3,b:Vec3,d:number,mat:Metal) => g.beam(axes(...a),axes(...b),d,mat,d,true);
  const round = (p:Vec3,r:number,h:number,mat:Metal,t=r) =>
    g.add(new THREE.CylinderGeometry(t,r,h,16),mat,axes(...p));
  const sideFace = (side:number,x:number,z:number) => {
    const f=localFace(side*x,z,-side*Math.PI/2);
    return ((u,y,v=0) => axes(...f(u,y,v))) as Face;
  };

  // Faceted apron with a soft nose at each end. Below the seating course
  // the central pier widens into two independent low collision guards.
  function shoe(z:number,x:number,width:number,d:number,y:number,h:number,c:number,mat:Metal) {
    const w=width/2, r=d/2;
    const points:[number,number][]=[[-w+c,-r],[w-c,-r],[w,-r+c],[w,r-c],[w-c,r],[-w+c,r],[-w,r-c],[-w,-r+c]];
    g.extrude({points:points.map(([u,v])=>{
      const [px,,pz]=axes(u+x,0,v+z);
      return [px,pz];
    })},y,h,mat);
  }

  for(const z of [-span,0,span]) {
    const r = z ? 2.07 : 2.80;
    shoe(z,0,19.57,2*r+.24,3.822,.169,.27,m.plinth);
    shoe(z,0,19.79,2*r+.39,3.995,.327,.33,m.granite);
    shoe(z,0,19.93,2*r+.49,4.325,.213,.38,m.plinth);
    // The ends of the abutments continue into the approach walls.
    for (const s of pair) {
      if (!z || s*z < 0) {
        box(0,1.59,z+s*(r-.014),19.124,4.547,.102,m.granite);
        for(const k of seq(10)) {
          const h=-.248+k*.427;
          box(0,h,z+s*(r+.042),19.202,.413,.094,k%3===1?m.plinth:m.granite);
          for(const j of seq(12)) box(-9.24+(j+.5*(k%2))*1.57,h,z+s*(r+.091),.014,.412,.014,m.iron);
        }
      }
      const f=sideFace(s,9.49,z);
      for (const k of seq(10)) {
        const h=-.248+k*.427;
        panel(g,f,[2*r+.137,.416,.26],[0,h,.061],k%4===1?m.plinth:m.granite);
      }
      for (const t of pair) {
        panel(g,f,[.373,4.163,.32],[t*(r-.221),1.681,.068],m.plinth);
        panel(g,f,[.423,.271,.337],[t*(r-.221),3.645,.097],m.granite);
      }
      // Shoes under the two distinct ends of the main chords. Roller
      // pins, keeper plates and the shadow below them read from the boat.
      for(const u of [5.805,8.094]) for(const sign of z?[-Math.sign(z)]:pair) {
        const x=s*u, v=z+.679*sign;
        box(x,4.571,v,1.198,.091,1.057,m.iron);
        for(const k of [-1,0,1])
          onFace(g,axes,new THREE.CylinderGeometry(.086,.086,1.088,12).rotateZ(Math.PI/2)
            .translate(x,4.68,v+.269*k),m.bolt);
        box(x,4.81,v,1.17,.117,1.041,m.grey);
        for(const t of pair)box(x+t*.517,4.973,v,.057,.281,.769,m.iron);
      }
    }
  }

  for (const side of pair) {
    const f=sideFace(side,9.74,0);
    for(const s of pair) {
      const z=s*3.662;
      if(side>0) shoe(z,0,22.436,1.719,-1.163,1.189,.53,m.iron);
      if(side>0) shoe(z,0,22.221,1.432,.014,.262,.441,m.plinth);
      for(const j of seq(4)) {
        const x=side*(1.4+j*2.86);
        box(x,.197,z,.286,.326,1.519,m.iron);
        for (const t of pair)round([x,.379,z+t*.494],.07,.063,m.bolt);
      }
      // Fascia drain outlets, anchor caps and a recessed service ladder.
      onFace(g,f,new THREE.CylinderGeometry(.121,.121,.25,12).rotateX(Math.PI/2)
        .translate(s*1.978,3.312,.042),m.iron);
      onFace(g,f,new THREE.TorusGeometry(.119,.027,5,12).translate(s*1.978,3.312,.176),m.bolt);
      const u=s*.281;
      panel(g,f,[.069,4.162,.068],[u,1.921,.282],m.iron);
      for(const j of seq(4))panel(g,f,[.068,.097,.417],[u,.324+j*1.15,.12],m.iron);
    }
    for (const j of seq(13)) panel(g,f,[.568,.041,.041],[0,.138+j*.307,.258],m.bolt);

    // Four small channel markers, alongside the pier rather than in
    // either navigable span. No animated point lights or extra textures.
    for (const t of pair) {
      const x=side*13.076, z=t*3.771;
      round([x,-.405,z],.562,.363,m.iron,.494);
      round([x,-.171,z],.52,.103,m.stripe);
      round([x,-.062,z],.382,.133,m.iron,.247);
      round([x,.849,z],.114,1.736,m.stripe,.083);
      for(const k of seq(3))round([x,.316+k*.528,z],.115,.187,m.iron);
      round([x,1.768,z],.217,.103,m.iron);
      round([x,1.923,z],.124,.202,m.pearl);
      round([x,2.063,z],.186,.061,m.iron);
      for(const v of pair)rod([x+v*.301,-.009,z],[x,.501,z],.031,m.bolt);
    }
    for (const z of [-14.77,-5.852,5.852,14.77]) {
      const sign=sideFace(side,8.887,z);
      panel(g,sign,[1.489,.708,.067],[0,7.038,.042],m.iron);
      panel(g,sign,[1.44,.672,.029],[0,7.038,.09],m.pale);
      panel(g,sign,[1.387,.617,.019],[0,7.038,.117],m.enamel);
      const tick=(u:number,y:number,v:number,h:number)=>
        g.beam(sign(u,y,.134),sign(v,h,.134),.043,m.pale,.039);
      // Mirrored chevrons and their short diagonal tails.
      for(const s of pair) {
        const i=(Math.abs(z)>10?-1:1)*s;
        const a=s*.331+i*.153;
        for(const t of pair) tick(a,7.043,a-i*.205,7.043+t*.162);
        tick(a-i*.006,7.043,s*.331-i*.196,7.043);
        for(const t of pair)panel(g,sign,[.025,.035,.013],[s*.638,7.039+t*.26,.136],m.bolt);
      }
    }
    const face=sideFace(side,9.049,0);
    panel(g,face,[1.951,.88,.126],[0,5.626,.018],m.iron);
    panel(g,face,[1.847,.778,.094],[0,5.626,.098],m.pale);
    panel(g,face,[1.768,.696,.093],[0,5.626,.152],m.dark);
    for(const s of pair) {
      onFace(g,face,new THREE.CylinderGeometry(.13,.13,.15,12).rotateX(Math.PI/2)
        .translate(s*.552,5.624,.228),m.iron);
      onFace(g,face,new THREE.CircleGeometry(.082,12).translate(s*.552,5.624,.307),m.pearl);
    }

    // Anchor lines beneath the deck. The individual X frames stop at
    // the abutments. Leave a gap for the bearing and the signal basket.
    for (const j of seq(16)) {
      const run=span/8, z=-span+j*run;
      for(const t of pair) {
        const a=t>0 ? 2.03 : 5.66, b=t>0 ? 5.66 : 2.03, h=4.98+t*.062;
        g.beam(axes(side*a,h,z+.15),axes(side*b,h,z+run-.15),.105,m.iron,.092);
      }
      box(side*2.008,5.227,z+run/2,.133,1.009,run,m.grey);
      box(side*2.008,4.752,z+run/2,.594,.089,run,m.iron);
      if (j===0 || j===15 || j===7 || j===8) continue;
      for(const t of pair)box(side*8.972,5.364,z+run*.5+t*1.42,.101,.045,1.749,m.edge);
    }
  }
}
