import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, onFace, panel, ribbon, type Lot, type Point } from './space-shanghai-block';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { pearlCladding } from './space-shanghai-pearl';
import {
  bay, face, glassHi, glassLo, lookout, lozenge, point, ring, sphereRadius, surface, tau, tower, trim,
  upperCeiling, windowBays, type Mat,
} from './space-shanghai-pearl-capsule-kit';

function materials(finish: ReturnType<typeof block>['finish']) {
  return {
    concrete: pearlCladding(finish('Slipform concrete',0xd4c9b5,.05,.68,.001),'core'),
    aluminium: pearlCladding(finish('Silver scales',0xcbcfd2,.39,.38,.001),'panel'),
    ruby: pearlCladding(finish('Burgundy spandrel',0x9c486c,.46,.24,.001),'panel'),
    violet: pearlCladding(finish('Deep ruby band',0x6e3859,.41,.26,.001),'panel'),
    metal: pearlCladding(finish('Truss chords',0xcbd4e1,.55,.37,.001),'core'),
    mullion: finish('Window rails',0xc6d1e2,.51,.29,.28),
    dark: finish('Ventilation gaps',0x344057,.30,.40,.09),
    lamp: finish('Uplights',0xa6cdff,.15,.31,1.44),
    red: finish('Mast socket',0x8f514f,.27,.49,.31),
    clear: regentGlass(finish('Panoramic glazing',0x70869a,.41,.18,.001)),
    cabin: finish('Graphite window lining',0x162637,.24,.41,.17),
    opal: finish('White window reveals',0xd6e4ee,.17,.36,.29),
  };
}
type Metals = ReturnType<typeof materials>;

// Below the capsule the concrete cylinder is visible at the foot. The
// exposed trellis occupies just the upper reach between the service decks.
// Keep the tower's twelve rails, six pairs of crosses and alternating bays.
function support(g: CityGeometry, m: Metals) {
  const foot = new THREE.CylinderGeometry(4.22,5.33,13.52,48,1,true);
  const uv = foot.getAttribute('uv');
  for (let i=0; i<uv.count; i++) uv.setXY(i, uv.getX(i)*29.88, uv.getY(i)*13.52);
  // The base deliberately enters the retained sphere cap. The upper deck
  // and both of the original silver and blue bands below it stay intact.
  g.add(foot,m.concrete,[0,300.96,0]);
  ring(g,m.dark,5.32,294.92,.46,.26,0,24,48);
  for (let i=0; i<24; i++) {
    const down=point(i,6.96,293.83), up=point(i+.46,5.22,294.98);
    g.beam(down,up,.094,m.mullion);
    g.beam(point(i+1,6.96,293.83),up,.094,m.mullion);
    g.beam(point(i+.45,5.20,295.12),point(i+.45,5.39,295.27),.082,m.lamp);
  }
  trim(g,m.metal,[[4.08,307.49],[5.14,307.61],[5.69,307.97],[5.73,308.12],[4.10,308.14]],0,24,48);
  ring(g,m.dark,5.38,307.79,.12,.09,0,24,48);
  surface(g,m.dark,4.145,307.73,335.94,0,24,false,4.145,48);
  for (let i=0; i<32; i++) {
    const b=24*i/32;
    g.beam(point(b,5.27,307.69),point(b+.25,5.96,308.75),.077,m.metal);
    g.beam(point(b+.25,5.96,308.75),point(b+.52,5.27,307.69),.056,m.mullion);
  }
  ring(g,m.metal,5.94,308.76,.075,.089,0,24,32);
  const y0=308.15, y1=334.47, h=(y1-y0)/8;
  for (let j=0; j<12; j++) {
    const b=2*j;
    g.beam(point(b,4.46,y0),point(b,4.46,y1),.207,m.metal);
    g.beam(point(b+.13,4.54,y0),point(b+.13,4.54,y1),.065,m.mullion);
    g.beam(point(b+1,4.21,y0),point(b+1,4.21,y1),.10,m.metal);
    for (let k=0; k<8; k++) {
      const y=y0+k*h, d=k%2 === 0 ? .66 : 1.34;
      // Dogleg bracing stands proud of the service risers. The two
      // diagonals pass on opposite faces of the chord, one outside the other.
      g.beam(point(b,4.49,y),point(b+2,4.49,y+h),.097,m.metal);
      g.beam(point(b+2,4.58,y),point(b,4.58,y+h),.074,m.mullion);
      g.beam(point(b,4.49,y+.42*h),point(b+d,4.66,y+.53*h),.072,m.dark);
      g.beam(point(b+d,4.66,y+.53*h),point(b+2,4.49,y+.42*h),.072,m.dark);
      panel(g,face(b+1,4.42),[.65,.39,.22],[0,y+.21,.025],m.metal);
      if (j%2 === 0) panel(g,face(b+1,4.42),[.40,.083,.043],[0,y+.29,.152],m.lamp);
    }
  }
  for (let k=0; k<=8; k++) {
    const y=y0+k*h;
    ring(g,m.metal,4.39,y,.53,.13,0,24,24);
    if (k!==8) ring(g,m.dark,4.32,y+h*.78,.1,.074,0,24,24);
  }
  trim(g,m.dark,[[4.20,334.32],[4.49,334.54],[4.49,335.43],[4.14,335.68]],0,24,48);
  for (let i=0; i<12; i++) {
    const b=i*2;
    g.beam(point(b,4.56,334.5),point(b,4.56,335.76),.17,m.metal);
  }
}

// The photograph from Jin Mao shows a rectangular grid here. Reserve
// only the portholes for real clear glass. The two larger globes retain
// their original triangular glazing shader, which has a different pattern.
function globe(g: CityGeometry, m: Metals) {
  const profile = (levels: number[]) => levels.map((y): Point => [sphereRadius(y),y]);
  trim(g,m.aluminium,profile([335.30,335.65,336.10,336.62,337.25,338.03,338.61]),-.5,23.5,48);
  trim(g,m.aluminium,profile([345.47,346.12,346.72,347.28,347.82,348.34,348.84,349.28]),-.5,23.5,48);
  const latitudes=[338.61,339.82,340.97,342.18,glassLo,glassHi,345.47];
  latitudes.slice(0,-1).forEach((y,i) => {
    const top=latitudes[i+1];
    for (let b=0; b<24; b++) {
      const pane = i===4 && windowBays.has(b) ? m.clear : (b+i*3)%5===0 || i===1 ? m.violet : m.ruby;
      surface(g,pane,sphereRadius(y),y,top,b-.5,b+.5,false,sphereRadius(top),2);
    }
  });
  for (const y of latitudes) ring(g,m.mullion,sphereRadius(y)+.012,y,.073,.054,-.5,23.5,48);
  const meridian=[335.34,336.55,338.61,339.82,340.97,342.18,glassLo,glassHi,345.47,347.01,348.19,349.28];
  for (let j=0; j<24; j++) {
    for (let i=1; i<meridian.length; i++) {
      const a=meridian[i-1], b=meridian[i];
      g.beam(point(j-.5,sphereRadius(a)+.022,a),point(j-.5,sphereRadius(b)+.022,b),
        .067,i>=3&&i<=8 ? m.mullion : m.metal);
    }
    // Closely spaced clips on the glass retainers. Keep them away from
    // the visible opening through the middle of each bay.
    for (const y of [340.97,glassLo,glassHi]) {
      panel(g,face(j-.5,sphereRadius(y)),[.126,.152,.068],[0,y,.062],m.metal);
    }
  }
}

// The lining belongs with the glass, so even when the exhibit is unloaded
// the sphere has genuine, deep portholes instead of an empty transparent belt.
function apertures(g:CityGeometry,m:Metals) {
  const radius=6.92, plane=radius*Math.cos(bay/2), width=2*radius*Math.sin(bay/2);
  const center=lookout+1.54;
  const mouth=lozenge(1.726,1.358,.502,10);
  m.cabin.side=THREE.DoubleSide;
  for(let b=0; b<24; b++) {
    const f=face(b,plane,true);
    const rectangle=new THREE.Shape([
      new THREE.Vector2(-width/2,lookout-.015), new THREE.Vector2(width/2,lookout-.015),
      new THREE.Vector2(width/2,upperCeiling+.013),new THREE.Vector2(-width/2,upperCeiling+.013),
    ]);
    if (windowBays.has(b)) {
      rectangle.holes.push(new THREE.Path(mouth.map(([x,y])=>new THREE.Vector2(x,center+y))));
      const contour=(q:Point[],depth:number) => [...q,q[0]].map(([x,y])=>f(x,y+center,depth));
      let last=contour(mouth,0);
      for (const [w,h,r,offset,mat] of [
        [1.70,1.332,.489,.021,m.mullion],
        [1.65,1.284,.467,.016,m.opal],
        [1.602,1.219,.441,-.032,m.opal],
        [1.509,.926,.427,-.458,m.opal],
        [1.48,.9,.416,-.486,m.mullion],
        [1.48,.9,.416,-.55,m.cabin],
      ] as const) {
        const next=contour(lozenge(w,h,r,10),offset);
        ribbon(g,next,last,mat);
        last=next;
      }
      // The black frit behind the outer pane hides the return side of
      // the reveal. Its aperture is wider than the throat at this depth.
      const half=(plane+.419)*Math.tan(bay/2);
      const frit=new THREE.Shape([
        new THREE.Vector2(-half,glassLo-.043),new THREE.Vector2(half,glassLo-.043),
        new THREE.Vector2(half,glassHi+.043),new THREE.Vector2(-half,glassHi+.043),
      ]);
      const cut=lozenge(1.558,1.028,.452,10);
      frit.holes.push(new THREE.Path(cut.map(([x,y])=>new THREE.Vector2(x,center+y))));
      onFace(g,f,new THREE.ShapeGeometry(frit).translate(0,0,-.419),m.cabin);
    }
    onFace(g,f,new THREE.ShapeGeometry(rectangle),m.cabin);
    panel(g,f,[width,.146,.024],[0,lookout+.12,.016],m.dark);
  }
  surface(g,m.dark,2.76,lookout-.06,349.64);
  // Bound the unoccupied service spaces behind the upper and lower
  // decks. Both stops lie outside the interior's walking volume.
  for (const level of [338.72,345.57])
    g.add(new THREE.CircleGeometry(7.035,48).rotateX(Math.PI/2),m.cabin,[0,level,0]);
}

// The retained 20-sided drum begins at local 356, r=2.12. Preserve both
// its vertex phase and the axes of the eight incoming stainless rails.
function mastSocket(g: CityGeometry, m: Metals) {
  trim(g,m.dark,[[3.42,349.10],[3.47,349.33],[3.31,349.76],[2.17,349.88]],0,24,48);
  trim(g,m.metal,[[3.2,349.56],[4.36,349.56],[5.39,349.89],[5.42,350.12],[2.07,350.12]],0,24,48);
  ring(g,m.mullion,5.36,350.15,.15,.091,0,24,48);
  ring(g,m.dark,4.29,349.53,.24,.12,0,24,48);
  for (let j=0; j<36; j++) {
    const b=j*24/36;
    g.beam(point(b,4.63,349.71),point(b+.18,5.6,350.99),.066,m.metal);
    g.beam(point(b-.26,3.42,349.62),point(b,4.77,349.77),.15,m.dark);
    if (j%3===0) panel(g,face(b,4.94),[.24,.12,.23],[0,350.2,0],m.lamp);
  }
  ring(g,m.mullion,5.59,351,.061,.086,0,24,36);
  g.add(new THREE.CylinderGeometry(2.12,2.24,6,20,1,true),m.red,[0,353,0]);
  for (let i=0; i<8; i++) {
    const a=i*tau/8, x=Math.cos(a), z=Math.sin(a);
    g.beam([2.25*x,350.12,2.25*z],[2.13*x,355.996,2.13*z],.15,m.mullion);
    const b=(Math.PI-.145-a)/bay;
    panel(g,face(b,2.29),[.41,1.87,.25],[0,355.03,0],m.metal);
    panel(g,face(b,2.29),[.18,1.55,.074],[0,355.03,.146],m.mullion);
  }
}

/** Service cylinder, corrected top pearl and the foot of the original steel mast.
 * Sphere centre and size: https://www.cngsda.net/dhsz/46458.jhtml
 * Anchor, silhouette and the two matching seams are documented in the tower log.
 */
export function pearlCapsuleMast(lots: Lot, material: MaterialFactory, _font: Font) {
  const site=block('Pearl crown extension',tower,lots,material);
  const m=materials(site.finish);
  support(site.g,m);
  globe(site.g,m);
  apertures(site.g,m);
  mastSocket(site.g,m);
  const group=site.group();
  // The cladding program expects normalized bands, while the wider
  // architectural ribbon utility supplies metre UVs. Unroll the azimuth
  // across each triangle so the seam has the same pitch as every other bay.
  for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
    if (![m.aluminium,m.ruby,m.violet,m.metal].includes(mesh.material)) continue;
    const {position:p,uv} = mesh.geometry.attributes;
    for (let i=0; i<p.count; i+=3) {
      const start=Math.atan2(p.getZ(i),p.getX(i));
      for (let j=i; j<i+3; j++) {
        const phase=Math.atan2(p.getZ(j),p.getX(j))-start;
        const theta=start+phase-tau*Math.round(phase/tau);
        if (mesh.material===m.metal) uv.setXY(j,theta*4.456,p.getY(j)-308.15);
        else uv.setXY(j,(theta+.145+bay/2)/(108*bay),(p.getY(j)-338.61)/(24*1.18));
      }
    }
  }
  return group;
}
