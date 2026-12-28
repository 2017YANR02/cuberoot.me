import * as THREE from 'three';
import { pair, range } from './space-bund-rock-museum-kit';
import type { Face, Point } from './space-shanghai-block';
import { deck, face, type Library } from './space-shanghai-rock-museum-explore-kit';

function openDoors(k: Library) {
  const {m,box,sheet}=k;
  for (const s of pair) {
    // Sill and jambs belong to the host building. Only the hinged pair
    // replaces the fixed central glazing in the former café.
    const f=face(s*.595,26.249,s*1.528,deck);
    const u=-s*.292;
    sheet(f,u,1.285,0,.553,2.472,m.glass);
    for(const side of pair) {
      box(f,u+side*.283,1.284,0,.035,2.547,.051,m.black);
      box(f,u,1.284+side*1.249,0,.543,.047,.054,m.black);
    }
    for(const y of [.373,2.127]) box(f,0,y,0,.064,.097,.074,m.metal);
    for(const y of [.891,1.218]) box(f,-.503*s,y,0,.023,.023,.163,m.shadow);
    for(const hand of pair) k.cyl(f(-.503*s,1.054,.081*hand),.012,.351,m.tube,.012,7);
  }
}

// A folded metal ribbon is followed around the seat and back. Each open
// slot shows the paving and casts a separate shadow on the terrace.
function slats(k: Library, f: Face, n: number, width: number, profile: Point[]) {
  const {m,quad}=k, pitch=width/n;
  const underside=profile.map(([z,y],i):Point=>{
    const [a,b]=profile[Math.max(0,i-1)], [c,d]=profile[Math.min(profile.length-1,i+1)];
    const t=.011/Math.hypot(c-a,d-b);
    return [z+(d-b)*t,y-(c-a)*t];
  });
  for(const i of range(n)) {
    const x=(i+.5)*pitch-width*.5;
    const cross=(j:number)=>{
      const [z,y]=profile[j], [u,v]=underside[j];
      return [f(x-pitch*.391,y,z),f(x+pitch*.391,y,z),f(x-pitch*.391,v,u),f(x+pitch*.391,v,u)];
    };
    let [a,b,c,d]=cross(0);
    quad(m.steel,c,a,b,d);
    for(let j=1;j<profile.length;j++) {
      const [e,h,u,v]=cross(j);
      quad(m.steel,a,e,h,b); quad(m.steel,c,d,v,u);
      quad(m.steel,a,c,u,e); quad(m.steel,b,h,v,d);
      [a,b,c,d]=[e,h,u,v];
    }
    quad(m.steel,a,c,d,b);
  }
}

function chair(k: Library, x:number, d:number, rotation:number, bench=false) {
  const {g,m}=k;
  const f=face(x,d,rotation,deck);
  const w=bench?1.453:.437;
  const start:Point[]=[[-.228,.389],[-.223,.414],[-.209,.434],[-.181,.442],[.147,.442]];
  const back:Point[]=bench?[[.185,.436],[.208,.411],[.209,.386]]:
    [[.171,.447],[.193,.466],[.207,.494],[.262,.788],[.269,.803],[.288,.814]];
  slats(k,f,bench?28:8,w,[...start,...back]);
  for(const s of pair) {
    g.beam(f(-w/2-.019,.397,.188*s),f(w/2+.019,.397,.188*s),.031,m.steel,.031,true);
    const u=s*(w/2+.016);
    g.beam(f(u,.399,-.199),f(u,.399,.194),.032,m.steel,.032,true);
    for(const hand of pair) {
      g.beam(f(u,.397,.188*hand),f(u,.009,.227*hand),.032,m.steel,.032,true);
      k.cyl(f(u,.008,.227*hand),.017,.016,m.seat,.016,6);
    }
    if (!bench) g.beam(f(u,.395,.188),f(u,.815,.283),.029,m.steel,.029,true);
  }
  if(!bench) g.beam(f(-w/2-.014,.815,.283),f(w/2+.014,.815,.283),.032,m.steel,.032,true);
}

function batteryLight(k: Library, x: number, d: number) {
  const {m,g,cyl}=k;
  const y=deck+.745;
  cyl([x,y+.065,-d],.05,.13,m.steel,.045,14);
  cyl([x,y+.141,-d],.044,.022,m.shadow,.04,14);
  cyl([x,y+.161,-d],.092,.023,m.light,.091,18);
  const shade=new THREE.SphereGeometry(.092,18,6,0,2*Math.PI,0,Math.PI*.5);
  shade.scale(1,.78,1);
  g.add(shade,m.light,[x,y+.171,-d]);
  cyl([x,y+.241,-d],.026,.009,m.steel,.021,12);
}

export function terrace(k: Library) {
  const {m,g,box}=k, d=28.46;
  openDoors(k);
  // Perimeter seating and long table follow the terrace drawing. The
  // low opaque inner rail follows the built photograph, not the planters.
  for(const i of range(4)) {
    const f=face((i-1.5)*1.628,d,0,deck);
    slats(k,f,30,1.609,[[-.447,.675],[-.443,.701],[-.427,.727],[-.395,.745],
      [.394,.745],[.422,.735],[.443,.712],[.447,.678]]);
    for(const s of pair) {
      g.beam(f(-.805,.685,s*.414),f(.805,.685,s*.414),.039,m.steel,.039,true);
      g.beam(f(s*.713,.681,-.412),f(s*.713,.681,.412),.041,m.steel,.041,true);
      for(const q of pair)
        g.beam(f(s*.716,.681,q*.381),f(s*.749,.008,q*.413),.039,m.steel,.039,true);
    }
  }
  for(const s of pair) {
    chair(k,3.612*s,d,-s*Math.PI/2);
    chair(k,2.289*s,d-.856,-.018*s,true);
    chair(k,2.169*s,d+.821,Math.PI-.031*s,true);
    chair(k,.823*s,d+.836,Math.PI+.086*s);
    chair(k,1.041*s,d-.817,-.126*s);
  }
  batteryLight(k,.416,d-.036);
  const rail=face(0,31.137,0,deck);
  for(const i of range(11))
    box(rail,(i-5)*1.035,.377,0,1.028,.731,.039,m.steel);
  for(const y of [.752,.907,1.061,1.193])
    box(rail,0,y,.002,11.432,y>.99?.036:.023,.043,m.seat);
  for(const i of range(6)) box(rail,(i-2.5)*2.071,.977,-.014,.031,.452,.029,m.seat);
}
