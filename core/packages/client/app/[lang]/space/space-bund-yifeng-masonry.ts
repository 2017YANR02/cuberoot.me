import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import {
  block, length, localFace, offsetPoint, onFace, panel, ribbon, type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { architecturalGlass } from './space-shanghai-glass';

type Mat = THREE.Material;
export const ground = .21;
export const pair = [-1, 1];
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const offset = (face: Face, x: number, d = 0): Face =>
  (u, y, z = 0) => face(x + u, y, d + z);

// Across an elevation from the street, positive x runs west along East
// Beijing Road. Follow the shallow bend in the surveyed north wall.
export function yifengMasonry(lots: Lot, material: MaterialFactory, font: Font) {
  const way = 177930861;
  const points = lots.get('way/' + way)!.points;
  const east = points[6], west = points[8], span = length(east, west);
  const middle = span / 2;
  const angle = Math.atan2(west[1] - east[1], west[0] - east[0]);
  const { g, outline, finish, group } = block('Yifeng Galleria',
    [(east[0] + west[0]) / 2, (east[1] + west[1]) / 2], lots, material);
  const c = Math.cos(angle), s = Math.sin(angle);
  const ring: Plan = outline(way).map(([x,z]) => [x * c + z * s + middle, z * c - x * s]);
  const [kink, inset] = ring[7];
  const datum = (u: number) => inset * (u <= kink ? u / kink : (span - u) / (span - kink));
  const xz = (u: number, z: number): Point => [u - middle, z];
  const plane = (u: number, z: number, a = 0) => localFace(u - middle, z, a);
  const street: Face = (u, y, out = 0) => [u - middle, y, datum(u) + out];
  // Project each end to the same mitre as its neighbour, including both
  // sides of the shallow bend and the uneven facets of the western drum.
  function mitred(plan: Plan, i: number, squareEnd = false): Face {
    const closed=[plan[plan.length-1],...plan,plan[0],plan[1]];
    const a=closed[i+1], b=closed[i+2], width=length(a,b);
    const left=offsetPoint(closed,i+1,1);
    const right=squareEnd ? offsetPoint([a,b],1,1) : offsetPoint(closed,i+2,1);
    return (x,y,d=0) => {
      const t=x/width+.5;
      const at = (k:number) => (1-t)*(a[k]+d*(left[k]-a[k]))+t*(b[k]+d*(right[k]-b[k]));
      return [at(0)-middle,y,at(1)];
    };
  }
  function assemble() {
    const site = group();
    for (const child of site.children as THREE.Mesh[]) child.geometry.rotateY(-angle);
    return site;
  }

  const brick = heritageFinish(finish('red stock brick', 0xb76b56, .032, .87, .038), 'brick');
  const red = heritageFinish(finish('pressed brick', 0xbf7053, .034, .83, .041), 'brick');
  const reveal = heritageFinish(finish('reveal brick', 0x914b3c, .028, .9, .024), 'brick');
  const joint = finish('raked joints', 0x794536, .038, .87, .023);
  const stone = heritageFinish(finish('rendered string courses', 0xd2c7b2, .027, .79, .064), 'trim');
  const white = heritageFinish(finish('carved keys', 0xe4dac6, .043, .72, .09), 'trim');
  const shadow = heritageFinish(finish('soffits', 0x897a6b, .026, .84, .042), 'trim');
  const granite = heritageFinish(finish('dressed plinth', 0x837f76, .036, .85, .034), 'granite');
  const coping = heritageFinish(finish('stone thresholds', 0xa09c91, .025, .79, .045), 'granite');
  const roof = heritageFinish(finish('terracotta tiles', 0xa5533b, .042, .81, .037), 'slate');
  const dark = finish('black metalwork', 0x29282a, .41, .46, .026);
  const zinc = heritageFinish(finish('weathered downpipes', 0x544a41, .55, .43, .036), 'bronze');
  const bronze = heritageFinish(finish('entrance bronze', 0xa67a51, .31, .42, .065), 'bronze');
  const brass = heritageFinish(finish('gilded lettering', 0xffe1a3, .24, .341, .59), 'bronze');
  const clear = architecturalGlass(finish('shopfront glazing', 0x8da2a4, .043, .184, .001));
  const light = finish('warm lamps', 0xffd295, .035, .37, 2.1);
  const carpet = finish('entrance runners', 0x732936, .025, .91, .092);
  const green = finish('window boxes', 0x526433, .02, .88, .065);
  const pale = finish('new leaves', 0x89954a, .023, .86, .063);
  const windows = [
    heritageFinish(finish('black glass', 0x23313d, .15, .27, .028), 'window'),
    heritageFinish(finish('blue glass', 0x3c4f61, .12, .31, .051), 'window'),
    heritageFinish(finish('sheers', 0x62605a, .16, .35, .47), 'window'),
    heritageFinish(finish('lit glass', 0x61513e, .13, .38, .61), 'window'),
  ];
  const shops = [
    heritageFinish(finish('clear display', 0x364443, .17, .27, .33), 'display'),
    heritageFinish(finish('champagne display', 0x63594a, .14, .35, .57), 'display'),
    heritageFinish(finish('atrium glass', 0x364d60, .22, .26, .21), 'window'),
  ];
  const m = { brick, red, reveal, joint, stone, white, shadow, granite, coping, roof, dark,
    zinc, bronze, brass, clear, light, carpet, pale, green, windows, shops };

  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) =>
    panel(g, f, [w,h,d], [x,y,z], mat);
  const sheet = (f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat) =>
    onFace(g, f, new THREE.PlaneGeometry(w,h).translate(x,y,z), mat);
  function carve(f: Face, profile: Plan, z: number, d: number, mat: Mat) {
    const shape = new THREE.Shape(profile.map(([x,y]) => new THREE.Vector2(x,y)));
    onFace(g, f, new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }).translate(0,0,z), mat);
  }

  // Open sections meet at their mitres without pairs of hidden end caps.
  // A smooth cornice on a curved bay can be sampled along its own radius.
  function mould(f: Face, w: number, y: number, profile: Plan, mat: Mat, steps = 1) {
    const side = (i: number) => profile.map(([z,h]) => f(w * (i / steps - .5), y + h, z));
    for (let i = 0; i < steps; i++) ribbon(g, side(i), side(i + 1), mat);
  }
  function band(f: Face, w: number, y: number, h: number, z: number, mat: Mat, steps = 1) {
    mould(f, w, y, [[-.04,-h/2],[z,-h/2],[z,h/2],[-.04,h/2]], mat, steps);
  }
  function strings(f: Face, w: number, top = true) {
    band(f,w,4.91,.105,.115,shadow);
    mould(f,w,4.97,[[0,-.04],[.131,-.04],[.157,.015],[.208,.047],[.208,.118],[0,.118]],stone);
    band(f,w,5.105,.045,.236,white);
    band(f,w,5.781,.038,.108,shadow);
    band(f,w,5.829,.051,.163,stone);
    band(f,w,8.86,.085,.092,shadow);
    mould(f,w,8.93,[[0,-.05],[.12,-.05],[.16,.047],[.212,.047],[.212,.131],[0,.131]],stone);
    band(f,w,9.087,.06,.231,white);
    if (top) {
      band(f,w,16.94,.128,.12,reveal);
      mould(f,w,17.11,[[0,-.11],[.13,-.11],[.163,-.075],[.204,-.075],[.265,.06],[.265,.11],[0,.11]],red);
      band(f,w,17.258,.086,.312,stone);
      band(f,w,17.36,.114,.343,white);
      band(f,w,18.063,.106,.113,stone);
    }
  }

  // Both the head and its return share the same spring and sampled radius.
  // Elliptic scaling here would make the segmental arches meet the reveals
  // at the wrong angle. A rise equal to the radius gives a semicircular head.
  function arch(r: number, spring: number, rise: number): Plan {
    if (!rise) return [[-r,spring],[r,spring]];
    const radius = (r*r + rise*rise) / (2*rise);
    const a = Math.asin(Math.min(1, r / radius));
    const n = rise >= .5 ? 14 : 6;
    return range(n + 1).map(i => {
      const t = a * (2*i/n - 1);
      return [radius*Math.sin(t), spring + rise - radius*(1-Math.cos(t))];
    });
  }
  function key(f: Face, y: number, scale = 1) {
    const size = (points: Plan): Plan => points.map(([x,h]) => [x*scale, y+h*scale]);
    carve(f, size([[-.084,-.074],[.084,-.074],[.165,.293],[.154,.39],[-.154,.39],[-.165,.293]]),-.033,.224,stone);
    carve(f, size([[-.052,-.044],[.052,-.044],[.107,.318],[-.107,.318]]),.181,.048,white);
    box(f,0,y+.36*scale,.136,.351*scale,.068*scale,.236,white);
  }
  function opening(f: Face, span: number, lo: number, hi: number, bottom: number, spring: number,
    r: number, rise: number, depth: number, glass: Mat, mat = brick, frame = dark, openSill = false) {
    const curve = arch(r,spring,rise);
    const toe = openSill ? lo : bottom;
    const outline: Plan = [[-r,toe], ...curve, [r,toe]];
    if (!openSill) outline.push([-r,bottom]);
    const at = (pts: Plan, z: number) => pts.map(([x,y]) => f(x,y,z));
    const w = span/2 - r;
    for (const sign of pair) sheet(f,sign*(r+w/2),(hi+lo)/2,0,w,hi-lo,mat);
    if (bottom > lo && !openSill) sheet(f,0,(bottom+lo)/2,0,2*r,bottom-lo,mat);
    ribbon(g, curve.map(([x]) => f(x,hi)), at(curve,0), mat);
    ribbon(g, at(outline,0), at(outline,-depth), reveal);
    const inner = outline.map(([x,y]): Point => [x*(1-.07/r), y===toe ? toe+.071 : y-.071]);
    ribbon(g, at(outline,.02-depth), at(inner,.02-depth), frame);
    // The pane is one UV island so a reflection runs up into the fanlight.
    sheet(f,0,(bottom+spring+rise)/2,(glass===clear ? .009 : 0)-depth,2*r,spring+rise-bottom,glass);
  }

  // The central three-sided bays use much narrower side lights than the
  // full-width punched windows along the rest of the historic elevation.
  function sash(f: Face, w: number, level: number, i: number, r = .696, mat = brick) {
    const [lo,hi,base,head] = [
      [5,8.98,5.84,8.29], [8.98,13.08,9.82,12.34], [13.08,18.08,13.91,16.51],
    ][level];
    const rise = level === 2 ? 0 : .176;
    const glass = windows[[0,1,0,2,1,0,3,0,0,2,1][(13*i+7*level)%11]];
    opening(f,w,lo,hi,base,head-rise,r,rise,.255,glass,mat);
    box(f,0,head-.821,-.199,2*r-.066,.068,.084,dark);
    if (r > .54) box(f,0,(head+base-.833)/2,-.202,.046,head-base-.819,.076,dark);
    box(f,0,base-.036,.018,2*r+.194,.085,.266,stone);
    if (level === 2) {
      box(f,0,head+.087,.021,2*r+.282,.178,.288,stone);
      mould(f,2*r+.19,base-.083,[[0,-.344],[.076,-.32],[.136,-.253],[.14,-.166],
        [.1,-.066],[.058,0],[0,0]],red);
    } else {
      const archLine = arch(r,head-rise,rise);
      const headLine = (height: number, z: number) => archLine.map(([x,y]) => f(x*1.07,y+height,z));
      ribbon(g,headLine(.176,.034),headLine(.005,.034),red);
      ribbon(g,headLine(.226,.041),headLine(.175,.041),joint);
      ribbon(g,headLine(.269,.071),headLine(.225,.039),red);
      key(f,head,1.23);
    }
  }

  function upstairs(f: Face, w: number, i: number, r = .696) {
    for (const level of [0,1,2]) sash(f,w,level,i,r);
    for (const sign of pair) {
      const x = sign*(w/2-.151);
      box(f,x,13.017,.042,.271,7.817,.157,red);
      box(f,x,6.972,.043,.263,3.76,.133,red);
      for (const y of [6.429,7.131]) {
        sheet(f,sign*(r+w/2)/2,y,.013,w/2-r,.032,joint);
        sheet(f,x,y,.117,.263,.031,joint);
      }
    }
  }

  function steps(f: Face, w: number, depth: number, runner: boolean) {
    for (let i = 0; i < 3; i++) {
      const z = .168 - i*depth/3;
      const height = .118*(i+1);
      box(f,0,ground-.02+height/2,z-depth/6,w-.025,height+.04,depth/3,coping);
      box(f,0,ground+height-.022,z,w-.022,.042,.032,stone);
      if (runner) {
        box(f,0,ground+height-.052,z+.024,w*.77,.119,.018,carpet);
        sheetOnStep(f,z,ground+height+.009,depth/3,w*.77);
      }
    }
    box(f,0,ground+.289,.086-depth,w-.022,.122,.164,granite);
  }
  function sheetOnStep(f: Face, z: number, y: number, d: number, w: number) {
    ribbon(g,[f(-w/2,y,z),f(-w/2,y,z-d)],[f(w/2,y,z),f(w/2,y,z-d)],carpet);
  }
  function ashlar(f: Face, from: number, to: number, spring: number) {
    const w = to-from, x = (from+to)/2;
    const side = offset(f,x);
    band(side,w,.411,.598,.086,granite);
    mould(side,w,.735,[[0,-.075],[.096,-.075],[.147,-.022],[.147,.052],[.047,.086],[0,.086]],coping);
    band(side,w,1.558,.098,.111,stone);
    for (let n = 0; n < 4; n++) {
      const y = 1.62 + (spring-1.62) * (n+1)/4;
      mould(side,w,y,[[0,-.016],[.011,-.011],[.011,.011],[0,.02]],joint);
      mould(side,w,y,[[0,.012],[.031,.022],[.031,.041],[0,.047]],red);
    }
  }
  function portal(f: Face, w: number, i: number, entry = false, r = .72, rise = r, runner = false) {
    const spring = 3.392, head = spring+rise;
    const bottom = entry ? ground+.354 : .779;
    const depth = entry ? 1.107 : .281;
    opening(f,w,.074,5,bottom,spring,r,rise,depth,clear,red,bronze,entry);
    ashlar(f,-w/2,-r,spring);
    ashlar(f,r,w/2,spring);
    // Horizontal rebates continue in short angled runs between the
    // arches. Two courses meet the springer, the third meets the key.
    const radius = (r*r + rise*rise) / (2*rise);
    for (const s of pair) for (const n of [1,2,3]) {
      const a = Math.asin(Math.min(1,r/radius)) * (1-n/4);
      const y = head-radius*(1-Math.cos(a));
      const end = n===3 ? r*.884 : Math.min(w*.443,r*(1.567-.137*n));
      const to = n===3 ? 4.825 : spring+(4.849-spring)*n/3;
      const points: Plan = [[radius*Math.sin(a),y],[end,to]];
      if (n!==3) points.push([w/2,to]);
      const seam=(dy:number,z:number) => points.map(([u,h])=>f(u*s,h+s*dy,z));
      ribbon(g,seam(.018,.009),seam(-.018,.009),joint);
      ribbon(g,seam(.034,.031),seam(.017,.013),red);
    }
    key(f,head,1.24);
    box(f,0,3.042,.071-depth,2*r-.081,.089,.136,bronze);
    const inner = depth + (entry ? .737 : .632);
    const lining = entry ? shops[runner ? 1 : 0] : shops[i%3 === 0 ? 1 : 0];
    sheet(f,0,(head+bottom)/2,-inner,2*r+.066,head-bottom+.063,lining);
    const jamb=.041;
    for (const s of pair)
      box(f,s*r,(head+bottom)/2,-(depth+inner)/2,jamb,head-bottom,inner-depth,entry ? bronze : dark);
    box(f,0,head,-(depth+inner)/2,2*r-jamb,.057,inner-depth,shadow);
    box(f,0,bottom,-(depth+inner)/2,2*r-jamb,.041,inner-depth,granite);
    if (entry) {
      steps(f,2*r,depth,runner);
      for (const k of pair) {
        box(f,k*.034,1.808,.063-depth,.054,2.452,.097,dark);
        box(f,k*.124,1.7,.204-depth,.034,.706,.041,brass);
        for (const y of [1.4,2]) box(f,k*.124,y,.129-depth,.033,.034,.16,brass);
      }
      const arc = arch(r-.103,spring,rise-.103);
      ribbon(g,arc.map(([x,y])=>f(x,y,.044-depth)),arc.map(([x,y])=>f(x*.971,y-.024,.044-depth)),brass);
      box(f,0,head-.066,-depth*.49,.26,.045,.17,light);
      box(f,0,2.821,-inner+.105,2*r-.04,.043,.117,light);
      for (const s of pair) {
        box(f,s*r*.728,1.659,-inner+.087,.077,2.248,.096,bronze);
        box(f,s*r*.667,2.969,-inner+.168,.118,.05,.174,light);
        box(f,s*r*.836,1.653,-inner+.207,.081,2.204,.159,stone);
        box(f,s*r*.542,.764,-inner+.145,.283,.272,.167,zinc);
      }
    } else {
      band(f,2*r,.417,.595,.067,granite);
      box(f,0,.745,-.142,2*r-.015,.092,.477,coping);
      box(f,0,.917,-.353,2*r-.091,.219,.211,bronze);
      box(f,0,1.034,-.421,2*r-.131,.032,.339,brass);
      if (i%5 !== 1) {
        for (const sign of pair) box(f,sign*(r-.125),1.925,-.381,.031,2.031,.058,brass);
        box(f,0,2.942,-.377,2*r-.217,.042,.054,brass);
      }
      if (i%4 !== 2) {
        const mat = i%3 === 0 ? bronze : dark;
        box(f,0,3.237,-.385,2*r-.108,.271,.101,mat);
        box(f,0,3.074,-.348,2*r-.157,.021,.041,light);
      }
      displayCase(f,i,r);
    }
  }
  function displayCase(f: Face, i: number, r: number) {
    const variant=Math.floor((i+1)/3)%4;
    const plinth=variant===2 ? granite : stone;
    const edge=variant===1 ? bronze : brass;
    const x=(i%3-1)*.102;
    box(f,x,1.203,-.592,r*1.073,.368,.33,plinth);
    box(f,x,1.405,-.593,r*1.107,.038,.369,edge);
    // Small unbranded display stands sit behind a second plane of glass.
    // Keep both the goods and the light strips inside the recessed bay.
    if (variant===0 || variant===2) {
      const a=i%2 ? .14 : -.14;
      box(f,a,1.622,-.613,r*.446,.432,.239,plinth);
      box(f,a,1.85,-.614,r*.466,.031,.252,edge);
      box(f,-a,1.533,-.545,r*.284,.253,.21,bronze);
      sheet(f,-a,1.662,-.435,.174,.084,white);
      const bust = offset(f,a);
      carve(bust,[[-.071,1.862],[.071,1.862],[.162,2.071],[.081,2.125],
        [.069,2.211],[-.069,2.211],[-.081,2.125],[-.162,2.071]],-.704,.171,variant ? dark : carpet);
      for (const s of pair) {
        g.beam(bust(s*.103,2.104,-.525),bust(s*.076,2.031,-.521),.012,brass);
        g.beam(bust(s*.076,2.031,-.521),bust(0,1.967,-.519),.012,brass);
      }
      g.add(new THREE.OctahedronGeometry(.032).scale(1,1.368,.652),light,bust(0,1.961,-.509));
    } else {
      for (const side of pair) box(f,side*.271,2.33,-.624,.013,1.312,.014,edge);
      box(f,0,1.676,-.615,.59,.041,.302,edge);
      carve(f,[[-.201,1.691],[.201,1.691],[.17,1.951],[-.17,1.951]],-.719,.186,variant===1 ? carpet : bronze);
      box(f,0,1.892,-.528,.358,.086,.047,variant===1 ? bronze : dark);
      box(f,0,1.855,-.501,.054,.046,.025,brass);
      const handle = new THREE.TorusGeometry(.109,.012,4,7,Math.PI);
      onFace(g,f,handle.translate(0,1.942,-.591),edge);
    }
    if (i%3===0) {
      box(f,0,2.558,-.801,r*1.231,.053,.17,bronze);
      box(f,0,2.523,-.764,r*1.155,.018,.081,light);
    } else for (const s of pair)
      box(f,s*(r-.16),1.985,-.787,.032,1.856,.068,light);
  }
  return { g, font, m, xz, plane, street, ring, kink, span, datum, mitred, assemble,
    box, sheet, carve, mould, band, strings, opening, sash, upstairs, portal, key, arch };
}

export type Yifeng = ReturnType<typeof yifengMasonry>;
