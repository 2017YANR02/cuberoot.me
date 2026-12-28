import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, onFace, panel, planPoint, type Face, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { heritageFinish } from './space-bund-heritage-finish';

type Material = THREE.Material;
export type Opening = { x: number; y: number; w: number; h: number; cols: number };
export type Bank = ReturnType<typeof bankKit>;
export const hands = [-1, 1] as const;
// The existing clear skin carries the sky reflection. Broaden the stone's
// specular response under the wall washers without whitening the doorway.
export const communicationsMarble = { color: 0x384447, roughness: .36 };

// All facade dimensions are in metres above the present pavement. Across runs
// left to right from the street. Positive out points towards the observer.
export function bankKit(lots: Lot, material: MaterialFactory, font: Font) {
  const lot = lots.get('way/178405872')!;
  const a = lot.points[5], b = lot.points[6];
  const { g, outline, finish, group } = block('Bank of Communications Bund',
    [(a[0]+b[0])/2, (a[1]+b[1])/2], lots, material);
  g.group.position.y = -.44;
  const plan = outline(178405872);
  const side = (i: number) => {
    const p = plan[i], q = plan[(i+1)%plan.length];
    return { face: front(q,p), width: length(p,q) };
  };
  const { face: street, width } = side(5);
  const m = {
    render: heritageFinish(finish('white cement render', 0xe0dad0, .018, .84, .044), 'granite'),
    infill: heritageFinish(finish('recessed spandrels', 0xd2cfc8, .018, .86, .036), 'granite'),
    side: heritageFinish(finish('courtyard cement', 0xc5bfb2, .018, .89, .027), 'granite'),
    lime: heritageFinish(finish('pale relief', 0xebe4d6, .02, .78, .051), 'trim'),
    rebate: heritageFinish(finish('chamfered reveals', 0xb2ab9d, .03, .78, .034), 'granite'),
    shadow: finish('recesses and joints', 0x292727, .04, .85, .018),
    marble: heritageFinish(finish('black marble slabs', communicationsMarble.color, .16, communicationsMarble.roughness, .023), 'granite'),
    steel: heritageFinish(finish('steel casements', 0x202528, .32, .45, .023), 'bronze'),
    zinc: heritageFinish(finish('weathered metal', 0x656259, .39, .49, .027), 'bronze'),
    brass: heritageFinish(finish('patinated brass', 0x926633, .49, .32, .12), 'bronze'),
    gold: heritageFinish(finish('gilt letters and grille', 0xffce6b, .44, .245, .63), 'bronze'),
    panes: [
      heritageFinish(finish('steel blue glass', 0x44535a, .21, .285, .037), 'window'),
      heritageFinish(finish('shade behind glass', 0x1c282f, .18, .33, .017), 'window'),
      heritageFinish(finish('offices at dusk', 0x514e47, .16, .36, .46), 'window'),
    ],
    clear: regentGlass(finish('lobby clear glazing', 0x73838b, .19, .16, .001)),
    opal: finish('opal panels', 0xd9d5be, .04, .45, .24),
    lamp: finish('linear uplights', 0xffe2ac, .045, .35, 2.12),
    paving: heritageFinish(finish('threshold paving', 0x868585, .04, .78, .035), 'paving'),
    roof: heritageFinish(finish('flat roof felt', 0x666663, .032, .86, .025), 'granite'),
    ochre: heritageFinish(finish('terrazzo', 0xd6b786, .04, .54, .32), 'granite'),
    teak: heritageFinish(finish('dark joinery', 0x392b24, .18, .45, .071), 'wood'),
    red: finish('vermilion enamel', 0xb02220, .08, .46, .36),
    green: finish('terrace green', 0x4e7342, .045, .68, .079),
    honey: heritageFinish(finish('illuminated alabaster', 0xffcf7d, .06, .29, 1.21), 'display'),
    enamel: finish('turquoise glass inlay', 0x33a2b2, .17, .32, .68),
  };

  // Specify the bottom and outer face, so sills, jambs and stepped cornices
  // can be referenced to one aperture even on the oblique Hankou Road wall.
  function box(f: Face, x: number, y: number, out: number, w: number, h: number, d: number, mat: Material) {
    panel(g, f, [w,h,d], [x,y+h/2,out-d/2], mat);
  }
  function pane(f: Face, x: number, y: number, out: number, w: number, h: number, mat: Material) {
    onFace(g, f, new THREE.PlaneGeometry(w,h).translate(x,y+h/2,out), mat);
  }
  function slab(f: Face, ring: Plan, y: number, h: number, mat: Material) {
    g.extrude({points: ring.map(([x,z]) => planPoint(f,x,z))},y,h,mat);
  }
  function section(f: Face, profile: Plan, out: number, depth: number, mat: Material) {
    const shape = new THREE.Shape(profile.map(([x,y]) => new THREE.Vector2(x,y)));
    const geometry = new THREE.ExtrudeGeometry(shape, {depth,bevelEnabled:false});
    onFace(g, f, geometry.translate(0,0,out-depth), mat);
  }

  // The window reveals are the four inside surfaces of actual holes. Cut the
  // portal out of the lower edge too, so the small vestibule remains visible.
  function skin(f: Face, w: number, y: number, top: number, openings: Opening[],
    mat: Material, out = 0, portal = false) {
    const shape = new THREE.Shape();
    shape.moveTo(-w/2,y);
    if (portal) {
      shape.lineTo(-2.42,y); shape.lineTo(-2.42,7.79);
      shape.lineTo(2.42,7.79); shape.lineTo(2.42,y);
    }
    shape.lineTo(w/2,y); shape.lineTo(w/2,top); shape.lineTo(-w/2,top); shape.closePath();
    for (const {x,y,w,h} of openings) {
      const hole = new THREE.Path();
      hole.moveTo(x-w/2,y); hole.lineTo(x-w/2,y+h);
      hole.lineTo(x+w/2,y+h); hole.lineTo(x+w/2,y);
      hole.closePath();
      shape.holes.push(hole);
    }
    const geo = new THREE.ExtrudeGeometry(shape, {depth:.25,bevelEnabled:false});
    onFace(g,f,geo.translate(0,0,out-.25),mat);
  }

  // A tall second-floor sash has two small lights above and below the large
  // middle field. The four office tiers have a single high transom.
  function sash(f: Face, opening: Opening, index: number, out = 0, dressed = false) {
    const { x,y,w,h,cols } = opening;
    const tall = h>2.4, narrow = cols===1;
    // The southern three tall windows look into the accessible second-floor return.
    const glass = f===street && tall && x<0 ? m.clear :
      m.panes[index%11===4 ? 2 : (index%4===1 || narrow) ? 1 : 0];
    pane(f,x,y-.009,out-.226,w+.016,h+.018,glass);
    const lintel = narrow ? h*.53 : h*(tall ? .793 : .746);
    for(let i=0;i<=cols;i++) {
      const end = i===0 || i===cols;
      const u = x+w*(i/cols-.5);
      box(f,u,y-.004,out-(end?.115:.105),end?.092:.055,h+.008,.127,m.steel);
      if (dressed && !end) box(f,u-.018,y+.04,out-.097,.01,h-.08,.015,m.zinc);
    }
    for (const v of [0,h,lintel,...(tall?[h*.22]:[])]) {
      box(f,x,y+v-.037,out-.09,w+.014,.074,.115,m.steel);
    }
    if (dressed && !narrow) {
      for (const v of (tall ? [.389,.606] : [.251,.505])) {
        box(f,x,y+h*v,out-.175,w,.014,.021,m.steel);
      }
      for(const s of hands) {
        box(f,x+s*(w*.5-.063),y+.08,out-.08,.014,h-.16,.04,m.steel);
      }
    }
    box(f,x,y-.094,out+.056,w+.068,.106,.294,dressed?m.lime:m.render);
    box(f,x,y-.114,out+.022,w+.026,.022,.102,m.rebate);
  }

  // Low-profile LED bars seen on the restored jamb heads. A dark yoke holds
  // a slightly inclined reflector, with the luminous surface facing upward.
  function washer(f: Face, x: number, y: number, out: number, count = 1) {
    for (let i=0;i<count;i++) {
      const cx = x+(i-(count-1)/2)*.397;
      box(f,cx,y,out-.045,.298,.028,.174,m.zinc);
      for (const s of hands) box(f,cx+s*.125,y+.022,out-.088,.022,.096,.091,m.steel);
      for (const [dy,dz,w,h,d,mat] of [
        [.105,-.132,.371,.074,.172,m.zinc],
        [.133,-.116,.342,.039,.138,m.steel],
        [.152,-.106,.313,.014,.115,m.lamp],
      ] as const) {
        const bar = new THREE.BoxGeometry(w,h,d).rotateX(.42);
        onFace(g,f,bar.translate(cx,y+dy,out+dz),mat);
      }
      for (let k=0;k<4;k++) box(f,cx+(k-1.5)*.067,y+.074,out-.026,.026,.048,.039,m.steel);
    }
  }
  return { g, font, plan, side, street, width, m, box, pane, slab, section, skin, sash, washer, group, finish };
}
