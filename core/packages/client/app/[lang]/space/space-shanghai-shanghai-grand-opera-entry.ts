import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, front, length, onFace, panel, type Face, type Plan, type Point } from './space-shanghai-block';
import { apron, point, type Opera } from './space-shanghai-shanghai-grand-opera-kit';
import { soffitAt } from './space-shanghai-shanghai-grand-opera-fan';

// The columns follow the curve of the foyer, then return behind the
// cantilevered stair. Coordinates are fitted to Snøhetta's ground plan.
// Do not infill the open sector between this return and the riverside stair.
const west: Plan = [
  [-117,147],[-120.5,142],[-121,131],[-118,117],[-110,96.7],[-101,76.4],[-93,61.1],
  [-83,48.2],[-71,37.5],[-57,28],[-42,21],
];
const court: Plan = [
  [-42,21],[-35,27.5],[-26,33],[-17,35],[-5,35.2],[5.5,33.1],[14.3,27.2],[20,19],
  [24,8.9],[23.7,-1.6],[20.5,-11],[13.1,-18.6],[3.3,-21.2],[-6.2,-21.5],[-11.2,-29.3],
];
const service: Plan = [
  [-11.2,-29.3],[-11.7,-43],[-6.1,-60],[13,-86],[33,-108],[43,-104],[73,-79],
  [110,-47],[121.2,-33],[118.6,-16],[115.1,-14],[115.1,13.9],[112.1,24],
  [103,51],[98,59],[102,75],[103,130],[98,143],[92,147],[16,147],[10,143],
  [-10,143],[-16,147],[-108,148.7],[-117,147],
];

function graniteCourt(k: Opera) {
  const {g,m,plot,quad,top,face,bar}=k;
  g.extrude({points:plot},-1.11,1.11,m.apron);
  // The survey ties the long rear edge to Yongzhan Road. Keep the carriageway
  // and the mapped footway across the road. Only the curb apron is graded.
  const z0=Math.max(...plot.map(([,z])=>z));
  const z1=160.68, z2=162.11;
  const x0=-118, x1=93;
  quad(m.court,point([x0,z0],0),point([x0,z1],apron),point([x1,z1],apron),point([x1,z0],0));
  top(m.court,[x0,z1],[x0,z2],[x1,z2],[x1,z1],apron);
  face(m.cut,[x0,z0],[x0,z1],-1.13,0,-1.13,apron);
  face(m.cut,[x1,z1],[x1,z0],-1.13,apron,-1.13,0);
  face(m.cut,[x1,z2],[x0,z2],-1.13,apron);
  face(m.cut,[x0,z1],[x0,z2],-1.13,apron);
  face(m.cut,[x1,z2],[x1,z1],-1.13,apron);
  bar([x0,z1],[x1,z1],apron+.005,.011,.106,m.seam);
  bar([x0,z2],[x1,z2],apron+.024,.048,.145,m.cut);
  // Removable posts leave a broad step-free route to the curved west glass.
  for (let i=0;i<35;i++) {
    const x=-116+6.04*i;
    if (Math.abs(x)<12 || Math.abs(x+109)<4) continue;
    const p:Point=[x,161.3];
    g.add(new THREE.CylinderGeometry(.091,.104,.66,8),m.silver,point(p,apron+.33));
    g.add(new THREE.CylinderGeometry(.094,.094,.047,8),m.glow,point(p,apron+.578));
  }
  for (const [x,z,l] of [[-90,151.2,17],[-62,151.2,14],[-36,151.2,16],[39,151.2,22],[68,151.2,15]]) {
    g.box([l,.33,1.3],[x,.165,z],m.cut);
    g.box([l-.32,.41,1.05],[x,.512,z],m.plant);
    g.box([l+.22,.096,.49],[x,.38,z+.77],m.teak);
  }
}

// Numerals and the stacked English logotype are legible on the built
// entrance. The common city typeface lacks 歌, so do not substitute a glyph.
function decal({g,m}: Opera, frame: Face, font: Font, text: string, y: number, w: number, h: number) {
  if (![...text].every(ch=>font.data.glyphs[ch])) return;
  // Keep contours, including counters, but collapse samples on the same
  // straight stroke before triangulating the vinyl. Rotating a very thin
  // cap into the street bearing can otherwise collapse it in Float32.
  function contour(path: THREE.Path) {
    const points=path.getPoints(3);
    if (points[0].distanceTo(points[points.length-1])<1e-6) points.pop();
    return points.filter((p,i)=>{
      const a=points[(i+points.length-1)%points.length], b=points[(i+1)%points.length];
      return Math.abs((p.x-a.x)*(b.y-p.y)-(p.y-a.y)*(b.x-p.x))>1e-7;
    });
  }
  const outlines=font.generateShapes(text,1).map(s=>{
    const shape=new THREE.Shape(contour(s));
    shape.holes=s.holes.map(p=>new THREE.Path(contour(p)));
    return shape;
  });
  const print=new THREE.ShapeGeometry(outlines);
  print.computeBoundingBox();
  const size=print.boundingBox!.getSize(new THREE.Vector3());
  print.center().scale(w/size.x,h/size.y,1).translate(0,y,.013);
  onFace(g,frame,print,m.ivory);
}

function door(k: Opera, a: Point, b: Point, number: string, font: Font) {
  const {g,m,bar} = k;
  const frame=front(a,b), w=length(a,b);
  bar(a,b,3.29,.134,.26,m.black,.027);
  for (const side of [-1,1]) {
    panel(g,frame,[.109,3.28,.22],[side*(w/2-.226),1.64,.03],m.black);
    // Two opened leaves against the inner jambs, with visible handle rails.
    const u=side*(w/2-.304), d=(w-.66)*.5;
    panel(g,frame,[.067,3.07,d],[u,1.59,-d*.5],m.glass);
    for (const h of [.123,3.063]) panel(g,frame,[.081,.119,d+.063],[u,h,-d*.5],m.silver);
    panel(g,frame,[.08,3.1,.067],[u,1.573,-d],m.black);
    panel(g,frame,[.054,1.02,.055],[u-side*.089,1.19,-d+.18],m.champagne);
    for (const y of [.74,1.64]) panel(g,frame,[.124,.051,.05],[u-side*.046,y,-d+.18],m.champagne);
  }
  bar(a,b,3.197,.032,.048,m.lamp,.137);
  if (number) decal(k,frame,font,number,4.18,1.06,1.28);
}

function foyerWall(k: Opera, line: Plan, frontSide: boolean, font: Font) {
  const {m,face,bar,g}=k;
  for (let i=0;i<line.length-1;i++) {
    const p=line[i], q=line[i+1];
    const count = Math.max(2,Math.round(length(p,q)/(frontSide?2.83:3.47)));
    for (let j=0;j<count;j++) {
      const a=between(p,q,j/count), b=between(p,q,(j+1)/count);
      const h=soffitAt(a)+.24, end=soffitAt(b)+.24;
      const h0=Math.min(h,end), frame=front(a,b);
      const open=frontSide ? ([3,5,6,7].includes(i) && j===Math.floor(count/2))
        : (i===3||i===7) && j===1;
      if (open) door(k,a,b,frontSide&&i===6?'6':'',font);
      else bar(a,b,.116,.23,.217,m.silver);
      face(m.glass,a,b,open?3.35:.18,h,open?3.35:.18,end);
      // Recessed steel transoms behind a projecting two-part vertical fin.
      const w=frontSide ? .274 : .218;
      const d=frontSide ? .73 : .39;
      const x=length(a,b)*.5;
      panel(g,frame,[w,h,d],[x,h/2,.062],m.fin);
      panel(g,frame,[w*.31,h-.044,.024],[x+.058,h/2,d*.5+.081],m.chalk);
      if (h0>6.5 && frontSide) {
        panel(g,frame,[.03,h-.262,.04],[x-.073,h*.5,d*.5+.08],m.seam);
      }
      for (let y=3.36;y<h0-.22;y+=4.27) {
        if (y<3.4 && open) continue;
        bar(a,b,y,.06,.116,m.black,-.065);
      }
      if (h0>4.56 && j%2===0) bar(a,b,.268,.054,.036,m.glow,-.133);
      if (frontSide && i===8 && j===1) {
        decal(k,frame,font,'SHANGHAI GRAND',1.7,2.41,.212);
        decal(k,frame,font,'OPERA HOUSE',1.41,1.92,.212);
      }
    }
  }
}

// The park and loading elevations have opaque folded fins, not a second
// transparent lobby. The tall uninterrupted opening is the Open Stage wall.
function rearWall(k: Opera, font: Font) {
  const {g,m,face,bar}=k;
  for (let i=0;i<service.length-1;i++) {
    const p=service[i], q=service[i+1];
    const n=Math.ceil(length(p,q)/(i>=16?4.45:4.06));
    for(let j=0;j<n;j++) {
      const a=between(p,q,j/n), b=between(p,q,(j+1)/n);
      const h=soffitAt(a)+.235, end=soffitAt(b)+.235, middle=between(a,b,.535);
      const rise=Math.min(h,end);
      if (i===12 || i===13 || i===14) {
        const slot=i===12 && (j===1 || j===3 || j===5);
        const f=front(a,b), w=length(a,b);
        if (slot) door(k,a,b,j===3?'3':'',font);
        else bar(a,b,.153,.305,.168,m.silver);
        face(m.glass,a,b,slot?3.35:.224,h,slot?3.35:.224,end);
        panel(g,f,[.68,h,.83],[w/2,h*.5,.143],m.fin);
        for (let y=4.8;y<rise-.26;y+=4.62) bar(a,b,y,.068,.154,m.silver);
      } else if (i===10 || i===20) {
        face(m.obscure,a,b,0,h,0,end);
        bar(a,b,.19,.38,.18,m.seam);
        const f=front(a,b);
        panel(g,f,[.075,h,.13],[length(a,b)/2,h/2,.034],m.black);
        if (i===20) for(let y=1.1;y<rise-.39;y+=1.1) bar(a,b,y,.035,.09,m.seam);
      } else {
        const frame=front(a,b);
        const [x,,z]=frame(.17,0,.92);
        const tip:Point=[x,z], mid=soffitAt(middle)+.215;
        face(m.fin,a,tip,0,h,0,mid);
        face(m.obscure,tip,b,0,mid,0,end);
        const width=length(tip,b);
        const upper=front(tip,b);
        panel(g,upper,[.102,mid,.2],[width*.5,mid/2,.006],m.chalk);
        bar(tip,b,.25,.50,.1,m.cut);
        for(let y=3.52;y<rise-.3;y+=4.1) bar(tip,b,y,.142,.12,m.silver);
      }
    }
  }
}

function flowers({g,m}: Opera) {
  // The staggered dark planters in front of the concave glazing stop
  // outside both door clearances. Low polygon clusters keep this one batch.
  for (const [i,j] of [[0,1],[1,4],[2,3],[4,4],[5,3],[6,3]]) {
    const a=court[i], b=court[i+1], f=front(a,b);
    for(let n=0;n<j;n++) {
      const u=(n-(j-1)*.5)*1.61;
      const [x,,z]=f(u,0,1.68);
      g.add(new THREE.CylinderGeometry(.371,.303,.754,9),m.black,[x,.377,z]);
      g.add(new THREE.CylinderGeometry(.383,.383,.036,9),m.silver,[x,.741,z]);
      g.add(new THREE.IcosahedronGeometry(.46,0).scale(1,.65,.95),m.plant,[x,.923,z]);
      for(let l=0;l<3;l++) {
        g.add(new THREE.OctahedronGeometry(.166,0),m.bloom,[x+.214*Math.cos(n+2*l),1.11+.041*l,z+.206*Math.sin(n+2*l)]);
      }
    }
  }
}

export const foyerPlan: Plan = [
  ...west.slice(3,-1),...court.slice(0,-1),[-7,-24],[9,-35],[55,-11],[55,15],
  ...service.slice(12,17),[102,83],[68,86],[-93,86],[-117,113],
];

export function entrance(k: Opera, font: Font) {
  graniteCourt(k);
  foyerWall(k,west,true,font);
  foyerWall(k,court,false,font);
  rearWall(k,font);
  flowers(k);
}
