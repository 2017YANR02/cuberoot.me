import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import {
  front, length, lettering, onFace, planPoint, ribbon, type Face, type Lot, type Plan,
} from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { offset, pair, range, yifengMasonry, type Yifeng } from './space-bund-yifeng-masonry';
import { yifengCorners } from './space-bund-yifeng-corners';
import { yifengGallery } from './space-bund-yifeng-gallery';

// Abraham & Co., 99 East Beijing Road. The conservation photographs show
// three steep gables alternating with three canted bays. The first flight
// of windows abuts Jardine. The last ends at the polygonal corner on
// Yuanmingyuan Road, without a second copy of the eastern hanging oriel.
export function yifengBund(lots: Lot, material: MaterialFactory, font: Font) {
  const site = yifengMasonry(lots, material, font);
  mansard(site);
  elevation(site);
  yifengCorners(site);
  yifengGallery(site);
  return site.assemble();
}

function elevation(site: Yifeng) {
  const { g, font, m, street, span, ring, mitred, strings, box, sheet, carve, band,
    portal, sash, upstairs, opening, arch, key } = site;
  // One bay is about 2.77 m. The stair towers carry pairs of windows
  // above a single wider opening. The long runs have four or five bays.
  const pitch = span / (1 + 2.12 + 2*2.44 + 3*1.95 + 2*4 + 4*5);
  let x = 0;
  function next(n: number) {
    const w = n * pitch;
    const f = offset(street, x + w/2);
    x += w;
    return { f, w };
  }
  for (const i of [6,7]) strings(mitred(ring,i),length(ring[i],ring[i+1]));

  // The base of the projecting turret stands above the first arch only.
  const east = next(1);
  portal(east.f,east.w,0,true,.739);
  sheet(east.f,0,11.54,0,east.w,13.08,m.brick);
  address(east.f,1.162,'31');
  stair(0);
  run(4,1);
  bay(0);
  run(5,5);
  stair(1);
  run(5,10);
  bay(1);
  run(5,15);
  stair(2);
  run(5,20);
  bay(2);
  run(4,25);

  function address(f: Face, u: number, text: string) {
    box(f,u,1.99,.057,.431,.204,.087,m.bronze);
    box(f,u,1.99,.109,.411,.183,.024,m.brass);
    const digits = new THREE.ShapeGeometry(font.generateShapes(text,.14),2);
    digits.center();
    onFace(g,f,digits.translate(u,1.99,.125),m.dark);
  }
  function run(n: number, start: number) {
    const left = x;
    for (const i of range(n)) {
      const { f, w } = next(1);
      const byEntrance = start+i === 14 || start+i === 15;
      portal(f,w,start+i,byEntrance,.718,.718,byEntrance);
      upstairs(f,w,start+i);
      if (i%2 === 0) {
        box(f,0,9.177,.129,.212,.103,.142,m.zinc);
        box(f,0,9.23,.134,.133,.024,.106,m.light);
      }
    }
    const split = left + pitch*n/2;
    const pipe = offset(street,left+pitch*(n===4 || start<15 ? 2 : 3));
    g.add(new THREE.CylinderGeometry(.059,.059,16.77,8),m.zinc,pipe(0,8.686,.242));
    for (const h of [.64,2.88,5.414,8.73,11.49,14.48,16.76])
      box(pipe,0,h,.181,.161,.057,.278,m.zinc);
    for (const i of pair) dormer(offset(street,split+i*n*pitch*.25),i === (start%2 ? -1 : 1),false);
  }
  function stair(i: number) {
    const { f,w } = next(i ? 2.44 : 2.12);
    if (i) portal(f,w,40+i,true,1.39,.98);
    for (const s of pair) {
      const p = offset(f,s*w/4);
      if (!i) portal(p,w/2,31+s);
      upstairs(p,w/2,32+2*i+s);
      const trim = offset(f,s*(w/2-.12));
      box(trim,0,11.024,.101,.206,11.735,.092,m.brick);
      box(trim,0,17.737,.051,.332,.649,.168,m.red);
    }
    gable(f,w,i===0);
  }
  function bay(i: number) {
    const { f,w } = next(1.95);
    portal(f,w,47+i,i===1,.763,.728,i===1);
    const frontW = 1.948;
    const face = offset(f,0,.835);
    const ledge: Plan = [[-w/2,0],[-2.119,0],[-frontW/2,.835],[frontW/2,.835],[2.119,0],[w/2,0]];
    const rim = ledge.map(([u,z]) => planPoint(f,u,z));
    const trim:Plan = rim.map(([u,z]) => [u+span/2,z]);
    const slab = { points:ledge.slice(1,-1).map(([u,z]) => planPoint(f,u*.982,z*.978)) };
    g.extrude(slab,5.208,.243,m.shadow);
    g.extrude(slab,14.13,.198,m.stone);
    for (const edge of range(5)) {
      const a = rim[edge], b = rim[edge+1];
      const side = front(b,a), width = length(a,b);
      if (edge === 0 || edge === 4) {
        sheet(side,0,9.576,0,width,9.152,m.red);
        continue;
      }
      const r = edge === 2 ? .638 : .469;
      const glass = m.windows[edge === 2 && i !== 1 ? 2 : 0];
      sash(side,width,0,35+edge+i,r,m.red);
      opening(side,width,8.98,11.55,9.377,10.917,r,0,.171,glass,m.red);
      opening(side,width,11.55,14.195,11.868,13.993,r,0,.169,glass,m.red);
      box(side,0,13.278,-.118,2*r-.061,.062,.057,m.dark);
      const profile=mitred(trim,edge);
      for (const h of [5.31,8.949,11.441,14.242]) {
        band(profile,width,h,.134,.113,m.stone);
        band(profile,width,h+.082,.052,.133,m.white);
      }
      for (const s of pair) {
        box(profile,s*(width/2-.0675),9.849,.032,.135,8.666,.117,m.red);
        box(side,s*(width/2-.137),11.533,.107,.061,5.023,.122,m.stone);
      }
      if (i !== 1) windowBox(side,width,edge+i);
    }
    sheet(f,0,9.619,-.491,w,9.23,m.reveal);
    sheet(f,0,16.108,0,w,3.912,m.brick);
    band(f,w,16.448,.143,.083,m.red);
    band(f,w,16.629,.061,.056,m.reveal);
    for (const s of pair) box(f,s*(w/2-.09),11.011,.082,.12,11.679,.173,m.red);
    if (i===1) {
      address(f,1.589,'99');
      lettering(g,f,font,labels.bundYifeng,[0,15.55,.057],4.008,.485,m.brass,.072);
      canopy(face);
    }
    dormer(f,true,true);
  }
  function windowBox(f: Face, w: number, phase: number) {
    box(f,0,14.43,.032,w-.126,.178,.21,m.zinc);
    const n = Math.round(w/.212);
    for (let i=0;i<n;i++) {
      const a = .5+.5*Math.cos((phase+3)*i+phase);
      const p = f(w*((i+.5)/n-.5),14.57+.073*a,.155+.08*a);
      g.add(new THREE.IcosahedronGeometry(.153+a*.028,0).scale(1,.79,.82),i%3 ? m.green : m.pale,p);
      if (i%3 === 0) g.add(new THREE.IcosahedronGeometry(.117,0).scale(.7,1.71,.79),
        m.green,f(w*((i+.5)/n-.49),14.373,.238));
    }
  }

  // Three shallow bowed bronze hoods, with braces to the masonry. The
  // hinged leaves and red runners sit in the reveals behind the kerb line.
  function canopy(f: Face) {
    const rise = .226;
    for (const s of [-1,0,1]) {
      const width = s ? 3.41 : 4.337;
      const h = s ? 4.596 : 4.681;
      const arc = arch(width/2,h,rise);
      const hood = offset(f, s*(1.95/2+.5)*pitch,-.835);
      const points = (dy: number, z: number) => arc.map(([u,y])=>hood(u,y+dy,z));
      ribbon(g,points(0,-.094),points(0,1.258),m.shops[2]);
      ribbon(g,points(-.097,1.259),points(-.097,-.016),m.stone);
      ribbon(g,points(.032,1.261),points(-.146,1.261),m.bronze);
      ribbon(g,points(.033,1.269),points(-.014,1.269),m.brass);
      ribbon(g,points(-.123,1.273),points(-.163,1.273),m.stone);
      for (const j of range(5)) {
        const [u,y] = arc[Math.round((arc.length-1)*j/4)];
        box(hood,u,y-.054,.622,.046,.172,1.317,m.bronze);
        if (j%2) box(hood,u,y-.153,.884,.072,.048,.172,m.light);
      }
      // Folded metal valance with a scalloped lower lip. Keep the arch's
      // actual height at each rib, including where the three hoods meet.
      const radius = (width*width/4+rise*rise)/(2*rise);
      const topAt = (u: number) => h+rise-radius+Math.sqrt(radius*radius-u*u);
      const n = s ? 8 : 10;
      for (const j of range(n)) {
        const u = width*((j+.5)/n-.5), y=topAt(u);
        const tip = offset(hood,u);
        carve(tip,[[-.163,y-.119],[-.113,y-.19],[0,y-.238],[.113,y-.19],[.163,y-.119]],
          1.188,.083,m.stone);
        box(tip,0,y-.079,1.283,.037,.097,.052,m.brass);
      }
      for (const end of pair) {
        const x = end*(width/2-.038);
        g.beam(hood(x,4.21,.024),hood(x,h-.093,1.187),.057,m.bronze);
        box(hood,x,h-.219,.055,.091,.499,.113,m.bronze);
        box(hood,x,h-.122,1.262,.097,.243,.122,m.brass);
      }
      if (!s) {
        box(hood,0,5.054,1.318,3.778,.039,.056,m.bronze);
        for (const i of [-2,-1,0,1,2]) {
          const u=.754*i, y=topAt(u);
          box(hood,u,(y+5.149)/2,1.291,.036,5.149-y,.066,m.bronze);
        }
      }
    }
    lettering(g,f,font,labels.bundYifeng,[0,5.257,.488],3.654,.403,m.brass,.054);
  }

  function dormer(f: Face, round: boolean, large: boolean) {
    const w = large ? 2.822 : 2.17;
    // Set the reveals ahead of the lower tile pitch so the roof never
    // covers the lower panes when looking down from the Peninsula.
    const setback = large ? .274 : .221;
    const a = offset(f,0,-setback);
    const y = large ? 20.411 : 19.593;
    const sill = large ? 18.109 : 18.062;
    const h = y-sill;
    // Raked cheeks disappear into the steeper of the two tile pitches.
    for (const s of pair) {
      const cheek = offset(a,s*(w/2-.102));
      box(cheek,0,(y+sill)/2,-1.376,.19,h-.022,2.769,m.red);
      box(cheek,0,(y+sill)/2,.033,.247,h,.127,m.red);
      box(a,s*(w/2-.224),y-.164,.069,.17,.327,.197,m.stone);
      const x=s*(w/2+.001);
      const flashing = (h: number) => a(x,h,setback-.077-(h-17.555)*1.824/2.931);
      g.beam(flashing(sill-.102),flashing(y+.051),.042,m.zinc,.054);
    }
    box(a,0,(y+sill)/2,-.195,w-.243,h-.05,.136,m.windows[large ? 1 : 0]);
    box(a,0,(y+sill)/2,-.006,.165,h,.296,m.red);
    box(a,0,sill+.037,.07,w+.224,.157,.315,m.stone);
    box(a,0,y,-.041,w+.284,.173,.399,m.stone);
    box(a,0,y+.125,-.058,w+.391,.087,.478,m.white);
    const head = y+.161;
    const half = w*.522;
    const outline: Plan = round ? arch(half,head,large ? .651 : .498) :
      [[-half,head],[0,head+.65],[half,head]];
    carve(a,outline,-2.89,2.906,m.red);
    const line = (dy: number,z: number) => outline.map(([u,h]) => a(u,h+dy,z));
    ribbon(g,line(.146,-2.891),line(.146,.04),m.roof);
    ribbon(g,line(.151,.083),line(-.004,.083),m.white);
    ribbon(g,line(.071,.089),line(.036,.089),m.shadow);
    ribbon(g,line(.151,.044),line(.151,.083),m.stone);
  }

  function gable(f: Face, w: number, eastern: boolean) {
    const foot = 17.678, r = 1.272, y = 21.774;
    const face = offset(f,0,.142);
    box(face,0,(y+foot)/2,-1.058,2*r,y-foot,1.42,m.brick);
    // Only the stair next to the hanging oriel has a glazed fanlight.
    // The two broad stair gables have square-headed attic windows.
    opening(face,r*2,foot,y,17.955,eastern ? 19.623 : 19.681,.883,eastern ? .864 : 0,.242,m.windows[1],m.red);
    box(face,0,18.812,-.17,.06,1.659,.088,m.dark);
    box(face,0,18.019,.048,2.12,.125,.223,m.stone);
    if (eastern) {
      box(face,0,19.625,-.071,1.83,.135,.319,m.stone);
      const lintel = arch(.883,19.623,.864);
      ribbon(g,lintel.map(([x,h]) => face(x*1.201,19.623+(h-19.623)*1.2,.032)),
        lintel.map(([x,h]) => face(x,h,.032)),m.stone);
      key(face,20.487,.79);
    } else {
      box(face,0,19.433,-.138,1.725,.429,.161,m.dark);
      box(face,0,19.739,.013,1.97,.126,.241,m.white);
    }
    for (const s of pair) {
      const a = w/2-.103;
      const side: Plan = [[s*r,foot],[s*a,foot],[s*a,18.047],[s*1.495,20.262],
        [s*1.328,20.947],[s*r,21.122]];
      carve(face,side,-.362,.36,m.red);
      const cheek = (z: number) => side.slice(2).map(([u,h])=>face(u,h,z));
      ribbon(g,cheek(s>0 ? -.362 : -4.513),cheek(s>0 ? -4.513 : -.362),m.roof);
      const crown: Plan = [[s*(a+.018),18.032],[s*1.602,20.274],[s*1.388,21.203],
        [s*1.205,21.203],[s*1.374,20.204],[s*(a-.249),18.032]];
      carve(face,crown,-.286,.419,m.stone);
      box(face,s*1.243,21.515,.008,.231,1.051,.286,m.red);
      for (const h of [19.62,20.992,21.93]) box(face,s*1.24,h,.127,.383,.126,.283,m.white);
    }
    box(face,0,21.062,-2.785,2*r-.042,.151,3.661,m.roof);
    const crest = arch(1.216,y,.896);
    carve(face,crest,-.486,.521,m.red);
    ribbon(g,crest.map(([u,h]) => face(u*1.148,y+1.17*(h-y),.212)),
      crest.map(([u,h]) => face(u,h,.212)),m.white);
    ribbon(g,crest.map(([u,h]) => face(u,h,.212)),crest.map(([u,h]) => face(u,h,.009)),m.shadow);
    box(face,0,y-.045,.036,2.79,.139,.343,m.stone);
    const border = (scale: number) => crest.map(([u,h])=>face(u*scale,y+(h-y)*scale,.069));
    ribbon(g,border(.862),border(.798),m.stone);
    key(face,22.582,.594);
    if (eastern) onFace(g,face,new THREE.TorusGeometry(.237,.051,6,16).translate(0,y+.328,.116),m.stone);
    g.add(new THREE.ConeGeometry(.234,.609,8),m.white,face(0,23.032,-.029));
    g.add(new THREE.SphereGeometry(.081,8,5),m.zinc,face(0,23.378,-.029));
    box(face,0,22.742,-.032,.591,.145,.589,m.white);
  }
}

// The restored steep lower slopes, shallow crown and inner light well all
// belong to the red-tiled historic roof, clear of the later glass gallery.
function mansard({ g, m, span, ring, xz, kink, plane, datum }: Yifeng) {
  // The west return of the light well runs slightly back towards the
  // east. Allow the tiles a short overhang here, so successive sections
  // are monotone along the opposite roof pitch and cannot double back.
  const cut = Math.min(ring[1][0],ring[2][0])-.112;
  const runs: Plan = [[0,ring[5][1]],ring[4],ring[3],[cut,ring[2][1]],ring[1],
    [kink,-14.853],[span,-15.5],[120.8,-15.31]];
  const section = (i: number) => {
    const [u,back] = runs[i];
    const z = u > span ? -1.54 : datum(u);
    const f = plane(u,z);
    // The west hip drops behind the pair of chimney stacks, leaving both
    // silhouettes clear when seen from the pedestrian end of the street.
    const hip = u > span;
    return [f(0,17.555,-.09),f(0,hip ? 17.812 : 20.486,-1.914),
      f(0,hip ? 18.025 : 21.71,-6.565),f(0,hip ? 17.784 : 20.398,back-z+1.711),
      f(0,17.617,back-z+.12)];
  };
  for (let i=0; i<runs.length-1; i++) {
    const a=section(i),b=section(i+1);
    ribbon(g,a,b,m.roof);
    for (const k of [1,2,3]) g.beam(a[k],b[k],k===2 ? .161 : .09,m.red,.095);
    if (i===runs.length-2) continue;
    // Raised lips on the clay courses break up the long ridge in aerial
    // views. Keep the returns and the short hipped end on the tile shader.
    const lip = (p:typeof a, k:number, n:number) => {
      const [x,y,z]=p[k], [,h,d]=p[k+1];
      const edge = (t:number,dy:number,dz:number):typeof p[0] =>
        [x,y+(h-y)*t+dy,z+(d-z)*t+dz];
      return [edge(n,.008,k ? .001 : .014),edge(n,.029,k ? .005 : .028),
        edge(n+.016,.015,k ? .004 : .014)];
    };
    for (const [k,rows] of [[0,13],[1,17]]) {
      for (let j=1;j<rows;j++) ribbon(g,lip(a,k,j/rows),lip(b,k,j/rows),m.brick);
    }
  }
  for (const i of [0,runs.length-1]) {
    const end = section(i);
    const f = plane(runs[i][0],0,i===0 ? Math.PI/2 : -Math.PI/2);
    const wall = new THREE.Shape(end.map(([,y,z]) => new THREE.Vector2(i===0 ? z : -z,y)));
    onFace(g,f,new THREE.ShapeGeometry(wall),m.brick);
  }
  g.extrude({ points: [[.09,-2.15],[kink,-2.61],[118.93,-2.12],[120.18,-3.67],
    [120.06,-9.154],[121.388,-10.933],[121.09,-15.327],[46.91,-14.224],
    [47.167,-8.989],[36.642,-8.592],[36.042,-14.502],[-.732,-13.04]].map(([u,z])=>xz(u,z)) },
  -.065,17.918,m.reveal);
}
