import { DoubleSide, ExtrudeGeometry, Mesh } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, removeCollinearCaps, type Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-cssc-kit';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Centre d'Art Rodin. The outdoor escalator rises behind the south screen,
// above the pool sign. The landing heights are taken from the gallery model.
// Pitch, tread count and clearances are fitted to its existing steel ties.
// https://dzb.whb.cn/imgPath/2024-09-30/60930.pdf
// https://dimg04.c-ctrip.com/images/0106r12000qpwwy0y2015_C_900_504.jpg
// https://dimg04.c-ctrip.com/images/0EQ3412000j4xmgy813DB_W_640_10000.jpg
const parcel = 'relation/19063615';
const pair = [-1,1] as const;
const run = 22.14, low = .237, high = 14.43, tread = .41;
const lower = -1.92, crossing = run+1.14, upper = run+2.21;
const grade = (high-low)/run;
type Finish = { dark: Members; silver: Members; glass: Members };
type SignFinish = Finish & { smoked: Members; opal: Members };

// Longitudinal station zero is the first moving tread. The carrier toes in
// slightly below the rolled eave. The upper transfer is level and parallel
// to the opal wall. Keep all the V columns and support rods in expoFrance.
const level = (u: number) => low+grade*Math.min(run,Math.max(0,u));
const bed = (u: number) => level(u)-.027-.71*Math.min(1,Math.max(0,u/1.18));
function at(u: number,h: number,d: number): Vec3 {
  const toe = 1.015/run;
  return [18.2-u-toe*d,h,30.82-toe*Math.min(run,u)+d];
}

function steps({dark,silver}: Finish) {
  const count = 68;
  for (let i=0; i<count; i++) {
    const a = i*run/count, b = (i+1)*run/count;
    const y = level(a), h = level(b);
    const panel = (m: Members,u: number,lo: number,v: number,hi: number) =>
      m.quad(at(u,lo,-tread),at(u,lo,tread),at(v,hi,tread),at(v,hi,-tread));
    panel(silver,a,y,a+.035,y);
    panel(dark,a+.035,y,b,y);
    panel(silver,b,y,b,h);
    for (const side of pair) {
      const d = side*tread;
      dark.quad(at(a,y,d),at(b,y,d),at(b,h+.062,d),at(a,y+.062,d));
    }
  }
}

function carrier({dark,silver}: Finish) {
  for (const [a,b] of [[lower,0],[0,1.18],[1.18,run],[run,crossing],[crossing,upper]]) {
    const ledge = a===lower || a>=run;
    if (ledge) {
      const y = level(a);
      silver.quad(at(a,y,-tread),at(a,y,tread),at(b,y,tread),at(b,y,-tread));
    }
    if (a!==lower) {
      dark.quad(at(a,bed(a),-.462),at(b,bed(b),-.462),at(b,bed(b),.462),at(a,bed(a),.462));
    }
    for (const s of pair) {
      const lip = a===crossing && s<0 ? 0 : .062;
      const rim = (u: number) => at(u,level(u)*.54+bed(u)*.46,s*.594);
      const top = (u: number) => at(u,level(u)+lip,s*.594);
      const inside = (u: number) => at(u,level(u)+lip,s*tread);
      silver.quad(at(a,bed(a),s*.462),at(b,bed(b),s*.462),rim(b),rim(a));
      dark.quad(rim(a),rim(b),top(b),top(a));
      silver.quad(top(a),top(b),inside(b),inside(a));
      if (ledge && lip) dark.quad(inside(a),inside(b),at(b,level(b),s*tread),at(a,level(a),s*tread));
    }
  }
  for (const u of [lower,upper]) {
    const h = level(u), y = bed(u), mid = .54*h+.46*y;
    silver.quad(at(u,y,-.462),at(u,y,.462),at(u,mid,.594),at(u,mid,-.594));
    dark.quad(at(u,mid,-.594),at(u,mid,.594),at(u,h,.594),at(u,h,-.594));
    for (const s of pair) {
      const v = u===upper && s<0 ? crossing : u;
      silver.quad(at(v,h,s*tread),at(v,h+.062,s*tread),at(v,h+.062,s*.594),at(v,h,s*.594));
    }
  }
}

function corbels({silver,dark}: Finish) {
  // Seat the high end on the skin between the window heads and the
  // folded vertical joints. The intermediate shoes follow the soffit pitch.
  for (const u of [9.48,15.8,run+.8,run+1.72]) {
    const point = (side: number,corner: number) => {
      const v = u+.087*side;
      if (corner===2) return at(v,bed(v),.41);
      const d = 29.16-at(v,0,0)[2];
      return at(v,bed(v)-(corner===0 ? .68 : 0),d);
    };
    for (const s of pair) silver.triangle(point(s,0),point(s,1),point(s,2));
    dark.quad(point(-1,0),point(1,0),point(1,2),point(-1,2));
    silver.quad(point(-1,1),point(1,1),at(u+.087,bed(u+.087),-.462),at(u-.087,bed(u-.087),-.462));
  }
}

function transfer({dark,silver,glass}: Finish) {
  // Return the outside balustrade across the top, leaving the opening
  // on the building side. The existing gallery owns the floor behind it.
  const p = (u: number,y: number,d: number) => at(u,high+y,d);
  const a = crossing+.035, b = upper-.052;
  const post = (u: number,d: number,y: number) => silver.strut(p(u,y,d),p(u,.958,d),.042);
  post(a,.505,.062);
  post(b,.505,.062);
  post(b,-.367,0);
  glass.quad(p(a+.023,.1,.505),p(b-.023,.1,.505),p(b-.023,.957,.505),p(a+.023,.957,.505));
  glass.quad(p(b,.1,.48),p(b,.1,-.343),p(b,.957,-.343),p(b,.957,.48));
  dark.strut(p(a-.021,.99,.505),p(b+.032,.99,.505),.064);
  // The apron is slightly skewed. Cut the return against the flat inside
  // of the straight rail, leaving the existing vertical wall seams clear.
  for (const side of pair) {
    const y = .99+side*.032, u = b+side*.032;
    dark.quad(p(u,.958,.473),p(u,1.022,.473),p(u,1.022,-.397),p(u,.958,-.397));
    dark.quad(p(b-.032,y,.473),p(b+.032,y,.473),p(b+.032,y,-.397),p(b-.032,y,-.397));
  }
  silver.quad(p(crossing,0,-.594),p(upper,0,-.594),p(upper,0,-.629),p(crossing,0,-.629));
}

function balustrades({dark,glass,silver}: Finish) {
  const lo = -.71, hi = run+.71;
  for (const s of pair) {
    const side = (u: number,h: number,d=0) => at(u,level(u)+h,s*(.505+d));
    for (const [a,b] of [[lo,0],[0,run],[run,hi]]) {
      const strip = (m: Members,y: number,d: number,h: number,z: number) =>
        m.quad(side(a,y,d),side(b,y,d),side(b,h,z),side(a,h,z));
      strip(glass,.062,0,.824,0);
      for (const d of [-.043,.043]) strip(dark,.824,d,.894,d);
      for (const y of [.824,.894]) strip(dark,y,-.043,y,.043);
    }
    // Turn the handrail through two semicircular newels. The transparent
    // end panels meet the inner radius and share the straight pane edge.
    for (const end of pair) {
      const u = end<0 ? lo : hi;
      const p = (n: number,r: number,d=0) => {
        const theta = n*Math.PI/8;
        return side(u+end*r*Math.sin(theta),.509+r*Math.cos(theta),d);
      };
      for (let i=0; i<8; i++) {
        for (const d of [-.043,.043]) dark.quad(p(i,.315,d),p(i,.385,d),p(i+1,.385,d),p(i+1,.315,d));
        for (const r of [.315,.385]) dark.quad(p(i,r,-.043),p(i,r,.043),p(i+1,r,.043),p(i+1,r,-.043));
        glass.triangle(side(u,.509),p(i,.315),p(i+1,.315));
      }
      silver.quad(side(u,.062,-.043),side(u,.062,.043),p(8,.315,.043),p(8,.315,-.043));
    }
  }
}

// The second lockup is on the south elevation, directly above the pool.
// The baked west lockup and low freestanding channel letters stay in place.
// https://imagecloud.thepaper.cn/thepaper/image/323/925/748.jpg
// https://dimg04.c-ctrip.com/images/0100a12000qpwwoh53E8C_W_750_0.jpg?proc=autoorient
function southSign(font: Font, {dark,silver,smoked,opal}: SignFinish) {
  const mid = 14.74, top = mid+1.23, bottom = mid-1.26;
  const face: Face = (x,y,d=0) => [x,y,31.688-.43*(y-mid)+d];
  const label = (text: string,x: number,y: number,w: number,h: number,back: number) => {
    const shell = new ExtrudeGeometry(font.generateShapes(text,1), {
      depth:.146, curveSegments:text==='Rodin' ? 2 : 1, bevelEnabled:false,
    });
    removeCollinearCaps(shell);
    shell.computeBoundingBox();
    const {min,max} = shell.boundingBox!;
    const p = shell.getAttribute('position'), n = shell.getAttribute('normal');
    const front = back>0 ? opal : smoked;
    const index = (i: number) => shell.index ? shell.index.getX(i) : i;
    const point = (i: number) => face(x+w*((p.getX(i)-min.x)/(max.x-min.x)-.5),
      y+h*((p.getY(i)-min.y)/(max.y-min.y)-.5),back+p.getZ(i));
    for (let i=0; i<(shell.index?.count ?? p.count); i+=3) {
      const a = index(i), b = index(i+1), c = index(i+2);
      // The right-hand letters bear directly on the existing backplate.
      // Drop buried caps and nearly collinear points in the bundled font.
      if (back>0 && n.getZ(a)<-.99) continue;
      const A = point(a), B = point(b), C = point(c);
      if (Math.abs(n.getZ(a))>.99 &&
        Math.abs((B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]))<.0000006) continue;
      (n.getZ(a)>.99 ? front : dark).triangle(A,B,C);
    }
    shell.dispose();
  };
  label("Centre d'Art",12.055,top,5.27,.852,-.12);
  label('Rodin',13.013,mid,3.351,1.03,-.12);
  label('上海',13.771,bottom,1.836,.854,-.12);
  box(silver,face,14.923,mid,-.044,.107,3.763,.152);
  box(dark,face,16.995,mid,-.055,3.646,3.615,.13);
  label('MUSEE',16.995,top,3.431,.969,.01);
  label('RODIN',16.995,mid,3.431,1.014,.01);
  label('PARIS',16.995,bottom,3.431,.964,.01);
  // Attach to rows 6, 7 and 8. The outside radius changes at every row,
  // so each arm begins at its own measured aluminium junction.
  for (const [y,l,h,depth,inset,first,last] of [
    [bottom-.324,12.845,12.81,31.86,.05,.5,.6],
    [mid-.334,11.276,14.74,31.26,.16,.45,.55],
    [top-.236,9.392,16.57,30.16,.38,.4,.6],
  ]) {
    // Fold each cleat to a ridge. Allow a 2 mm bedding strip between it
    // and the flat backs of the letters and the framed right-hand plate.
    const end = 18.77;
    const bar = (x: number,s: number) => face(x,y+s*.018,s ? -.168 : -.122);
    for (const s of pair) {
      silver.quad(bar(l,s),bar(l,0),bar(end,0),bar(end,s));
      const x = s>0 ? end : l;
      dark.triangle(bar(x,-1),bar(x,1),bar(x,0));
    }
    dark.quad(bar(l,-1),bar(l,1),bar(end,1),bar(end,-1));
    for (const fraction of [first,last]) {
      const x = (30.1-.62*inset)*fraction;
      const foot = (s: number): Vec3 => [x+s*.057,h,depth];
      const seat = (s: number,t: number) => face(x+s*.057,y+t*.015,-.168);
      for (const s of pair) {
        dark.quad(foot(-1),foot(1),seat(1,s),seat(-1,s));
        dark.triangle(foot(s),seat(s,-1),seat(s,1));
      }
    }
  }
}

export const expoFranceDetails: ShanghaiSite = {
  key: 'expoFranceDetails', ways: [], requires: [parcel],
  build(lots,material,font) {
    const {g,finish,group} = block('Rodin south elevation',[Math.fround(-2337.45),7432.5],lots,material);
    const [p,q] = lots.get(parcel)!.points;
    const yaw = -Math.atan2(q[1]-p[1],q[0]-p[0]);
    const parts = {
      dark: new Members(g,finish('Rubber and graphite',0x303d44,.28,.53,.091)),
      silver: new Members(g,finish('Rolled stainless steel',0xa6b1b5,.55,.33,.199)),
      glass: new Members(g,regentGlass(finish('Balustrade glass',0x97bdc4,.16,.137,.021))),
      opal: new Members(g,finish('Opal lettering',0xc9d8dc,.13,.332,1.236)),
      // Both signs share the existing illumination program. Its linear
      // light is multiplied by albedo, so the smoke face peaks at .68.
      smoked: new Members(g,finish('Smoked lettering',0x535354,.16,.39,7.65)),
    };
    steps(parts);
    carrier(parts);
    corbels(parts);
    transfer(parts);
    balustrades(parts);
    southSign(font,parts);
    for (const part of Object.values(parts)) {
      part.material.side = DoubleSide;
      part.flush(geo => geo.rotateY(yaw));
    }
    const result = group();
    for (const mesh of result.children) {
      if (mesh instanceof Mesh && (mesh.material===parts.opal.material || mesh.material===parts.smoked.material)) {
        mesh.castShadow = false;
      }
    }
    return result;
  },
};
