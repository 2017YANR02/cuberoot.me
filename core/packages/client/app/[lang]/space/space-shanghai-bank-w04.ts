import { between, block, length, localFace, type Face, type Lot } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { box, pane, reveal, shifted } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Lane 579 Yaohua Road, north of the two parallel garden rows.
// https://www.openstreetmap.org/way/862246818
// https://m.fang.com/xiaoqu/photo/sh/1210019583.html
// https://m.fang.com/xiaoqu/strategy/sh/1210019583.html
// https://www.wellcee.com/cn/rent-apartment/1688897306620521
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107159/219528
// The dark hipped roof with four cross ridges is visible in World Imagery
// at 121.476508 E, 31.176136 N. Estimate six floors from the local listings
// and court photographs. Individual balcony enclosures and lights vary.
const way = 862246818, ground = .092, pitch = 2.89;
const frontSetback = 2.047, backSetback = 1.628;
const eave = ground + pitch * 6, ridge = eave + 2.48;
const sides = [-1, 1] as const;

function house(lots: Lot, material: MaterialFactory) {
  const [sw, nw, ne, se] = lots.get('way/' + way)!.points;
  const origin = between(between(sw, ne, .5), between(nw, se, .5), .5);
  const { g, finish, group, outline } = block('Yaohua garden north row', origin, lots, material);
  const x = Math.min(length(sw, se), length(nw, ne)) / 2 - .496;
  const depth = Math.min(length(sw, nw), length(se, ne)) / 2;
  const axis = localFace(0, 0, Math.atan2(ne[1] + se[1] - nw[1] - sw[1], ne[0] + se[0] - nw[0] - sw[0]));
  const m = {
    plaster: new Members(g, exteriorFinish(finish('Buff render', 0xe7d8be, .03, .79, .062), 'dash')),
    white: new Members(g, finish('Ivory cast mouldings', 0xf6f3e9, .075, .53, .089)),
    base: new Members(g, finish('Grey plinth and cheeks', 0x969592, .043, .74, .035)),
    tile: new Members(g, exteriorFinish(finish('Dark grey pantiles', 0x625f61, .07, .72, .016), 'tile')),
    frame: new Members(g, finish('Aluminium sashes', 0x69767d, .42, .39, .039)),
    home: new Members(g, curtain(finish('South rooms', 0x476175, .279, .27, .002), 'apartment')),
    light: new Members(g, finish('Honey blinds', 0xe5b87a, .05, .48, .79)),
    linen: new Members(g, finish('Net curtains', 0xbec1b9, .06, .54, .265)),
    green: new Members(g, bedding(finish('Window hedges', 0x4c6c3d, .017, .93, .043))),
  };
  const south = shifted(axis, 0, depth - frontSetback);
  const north: Face = (u, y, d = 0) => axis(-u, y, -depth + backSetback - d);
  g.extrude({points: outline(way)}, -.405, ground + .405, m.base.material);
  return { m, x, depth, axis, south, north, group };
}
type Paint = ReturnType<typeof house>['m'];

// Five consecutive shader cells belong to one room. Give adjoining
// flats distinct addresses on each floor so the curtains vary by home.
function casement(m: Paint, f: Face, x: number, w: number, low: number, high: number,
  d: number, floor: number, id: number, leaves: number) {
  const left = x - w / 2, right = x + w / 2;
  const tint = (floor * 41 + id * 37 + id * floor * 17 + 7) % 103;
  const glass = tint < 16 ? m.light : tint < 24 ? m.linen : m.home;
  const u = 5 * id + 400, v = 13 + floor;
  glass.quad(f(right,low,d),f(right,high,d),f(left,high,d),f(left,low,d),u+5,v,u,v+1);
  if (tint < 16) {
    pane(m.linen, f, right - w * .178, right, low, high, d + .022);
    pane(m.frame, f, left, right - w * .27, low, low + .16 + tint * .021, d + .017);
  }
  for (let i = 1; i < leaves; i++) {
    const a = left + i * w / leaves;
    pane(m.white, f, a - .031, a + .031, low, high, d + .041);
  }
  pane(m.white, f, left, right, high - .334, high - .287, d + .052);
}

function windowBay(m: Paint, f: Face, x: number, span: number, width: number, floor: number, id: number) {
  const y = ground + floor * pitch, bottom = y + .726, top = y + 2.419;
  const a = x - width/2, b = x + width/2;
  const wall = floor ? m.plaster : m.base;
  pane(wall, f, x-span/2, a, y, y+pitch);
  pane(wall, f, b, x+span/2, y, y+pitch);
  pane(wall, f, a, b, y, bottom);
  pane(wall, f, a, b, top, y+pitch);
  reveal(m.white, f, a, b, bottom, top, -.164);
  casement(m, f, x, width, bottom, top, -.162, floor, id, width > 1.85 ? 3 : 2);
  box(m.white, f, x, bottom-.058, .05, width+.21, .128, .234);
}

// The corner flats turn the sash in three shallow facets. The remaining
// balconies have straight fronts with a short splayed return at each end.
function gardenBay(m: Paint, f: Face, x: number, span: number, floor: number, id: number, end: boolean) {
  const y = ground + floor*pitch, top = y + pitch;
  const side = span/2, reach = end ? 1.38 : 1.612;
  const a = side - (end ? .772 : .382);
  const open = floor > 0 && (floor * 17 + id * 23) % 13 < 2;
  const wall = floor ? m.plaster : m.base;
  const edges = [[-side, 0], [-side, reach-.468], [-a, reach], [a, reach], [side, reach-.468], [side, 0]];
  for (let i=1; i<edges.length; i++) {
    const [l,d] = edges[i-1], [r,e] = edges[i];
    const p = (h: number) => f(x+l,h,d), q = (h: number) => f(x+r,h,e);
    wall.quad(q(y),q(y+.877),p(y+.877),p(y));
    m.white.quad(q(y+.877),q(y+.994),p(y+.994),p(y+.877));
    m.white.quad(q(top-.143),q(top),p(top),p(top-.143));
    if (i === 3 && !open) casement(m, f, x, 2*a, y+.994, top-.143, reach, floor, id, 4);
    else if (!open) {
      const glass = i===1 || i===5 ? wall : m.home;
      glass.quad(q(y+.994),q(top-.143),p(top-.143),p(y+.994),id*5,13+floor,id*5+1,14+floor);
    }
    if (i <= 4 && (!open || i===2 || i===3)) {
      const w = .067;
      const left = f(x+r-w,y+.994,e+.011), right = f(x+r+w,y+.994,e+.011);
      m.white.quad(right,f(x+r+w,top-.143,e+.011),f(x+r-w,top-.143,e+.011),left);
    }
    // The underside and floor wrap the acute outside corners.
    if (open) m.white.triangle(f(x,y+.104,0),p(y+.104),q(y+.104));
    if (open || floor===5) m.white.triangle(f(x,top-.135,0),q(top-.135),p(top-.135));
  }
  if (open) {
    casement(m, f, x, span, y+.112, top-.113, .006, floor, id, 3);
    box(m.white, f, x, top-.06, .54, span, .129, 1.091);
    for (const s of sides) {
      const sx = x+s*side;
      const back = s<0 ? reach-.467 : 0, front = s<0 ? 0 : reach-.467;
      m.base.quad(f(sx,y+.994,back),f(sx,top-.143,back),f(sx,top-.143,front),f(sx,y+.994,front));
      m.white.quad(f(sx-.074*s,y+.994,front),f(sx-.074*s,top-.143,front),
        f(sx-.074*s,top-.143,back),f(sx-.074*s,y+.994,back));
    }
    m.frame.strut(f(x-a,y+1.12,reach),f(x+a,y+1.12,reach),.055);
  }
  // Shallow stone returns outline the open and infilled south loggias.
  box(m.white, f, x, y+.952, reach+.028, 2*a+.123, .106, .117);
  // Short slotted panels below the glazing on the courtyard elevation.
  for (let i=-2; i<=2; i++) {
    const dx = x+i*.292;
    pane(m.base, f, dx-.064, dx+.064, y+.283, y+.78, reach+.018);
  }
}

function stairs(m: Paint, f: Face, bay: number) {
  const r = 1.78;
  for (const s of sides) {
    const a = s*r;
    m.plaster.quad(f(a,ground,s<0?1.004:0),f(a,eave,s<0?1.004:0),
      f(a,eave,s<0?0:1.004),f(a,ground,s<0?0:1.004));
  }
  const face = shifted(f,0,1.004);
  for (const s of sides) {
    box(m.white, face, s*1.53, (eave+ground)/2, .053, .169, eave-ground, .139);
  }
  for (let i=1;i<6;i++) box(m.white,face,0,ground+i*pitch+.317,.047,1.607,.147,.228);
  for (let i=1; i<6; i++) {
    const y = ground + pitch*i;
    pane(m.plaster, face, -r, r, y, y+.419);
    for (const s of sides) pane(m.plaster,face,s<0?-r:.646,s<0?-.646:r,y+.419,y+pitch);
    casement(m,face,0,1.292,y+.419,y+pitch,.018,i,75+bay,2);
    if ((i+bay)%3===0) pane(m.light,face,-.54,.54,y+2.327,y+2.426,.042);
  }
  pane(m.base, face, -r, r, ground, ground+pitch);
  box(m.frame, face, 0, ground+1.215,.021,1.93,2.43,.158);
  for (const s of sides) pane(m.home,face,s<0?-.861:.061,s<0?-.061:.861,ground+.32,ground+2.29,.113);
  box(m.white,face,0,ground+2.556,.19,3.19,.193,.553);
  box(m.light,face,0,ground+2.447,.283,1.226,.036,.143);
}

function roof({m,x,depth,axis:f,north,south}: ReturnType<typeof house>) {
  const d = depth-.163, edge = x+.319, run = edge-4.71;
  const low = eave+.197;
  // A continuous underside closes the eaves between the porch roofs.
  box(m.white,f,0,eave-.001,0,edge*2,.398,2*d);
  for (const s of sides) {
    const wall = s<0 ? north : south;
    box(m.white,wall,0,eave-.089,s<0?.669:.853,2*edge-.042,.298,s<0?1.634:2.082);
    const a = f(-s*edge,low,s*d), b = f(s*edge,low,s*d);
    m.tile.quad(b,f(s*run,ridge,0),f(-s*run,ridge,0),a);
    m.tile.triangle(f(s*edge,low,s*d),f(s*edge,low,-s*d),f(s*run,ridge,0));
    for (const t of sides) m.tile.strut(f(s*edge,low,t*d),f(s*run,ridge,0),.134,6);
    box(m.white,f,s*x,eave-.113,0,.599,.235,d*2-.032);
  }
  m.tile.strut(f(-run,ridge,0),f(run,ridge,0),.18,8);
  for (let i=0; i<4; i++) {
    const u = x*(i-1.5)/2;
    const nf = shifted(north,-u,1);
    const peak = eave+1.634, wing = 2.596;
    m.plaster.triangle(nf(-wing,eave, .33),nf(wing,eave,.33),nf(0,peak,.33));
    for (let j=-2; j<=2; j++) {
      const dx = j*.28;
      pane(m.frame,nf,dx-.063,dx+.063,eave+.447,eave+1.011-.099*Math.abs(j),.346);
    }
    for (const s of sides) {
      const a = nf(s*wing,eave+.086,.431), b = nf(0,peak+.121,.431);
      const c = nf(0,peak+.121,-4.39), d = nf(s*wing,eave+.086,-4.39);
      if (s<0) m.tile.quad(a,b,c,d);
      else m.tile.quad(d,c,b,a);
      m.white.strut(a,b,.175);
      if (s>0) m.tile.strut(b,c,.108,5);
      // Stub vents on the ridge line of the four stair sections.
      box(m.base,f,u+s*2.46,ridge+.037,-.71,.47,.944,.471);
      box(m.white,f,u+s*2.46,ridge+.492,-.71,.621,.108,.617);
    }
  }
}

export const bankW04: ShanghaiSite = {
  key: 'bankW04', ways: [way],
  build(lots,material) {
    const site = house(lots,material);
    const {m,x,north,south,depth,axis} = site;
    const bay = x/2, half = bay/2, unit = (bay-3.56)/2;
    const sideDepth = depth*2-frontSetback-backSetback;
    for (const side of sides) {
      const face = side<0 ? north : south;
      box(m.white,face,0,ground+pitch,.042,2*x,.135,.125);
    }
    for (let i=0; i<4; i++) {
      const centre = (i-1.5)*bay;
      stairs(m,shifted(north,-centre),i);
      for (const s of sides) {
        const id = i*2+(s>0?1:0), west = id===0, east = id===7;
        const width = west||east ? 3.61 : 4.08;
        const offset = width/2+.284;
        for (let row=0; row<6; row++) {
          const y = ground + row*pitch;
          const balcony = centre+s*offset;
          pane(row ? m.plaster : m.base, south, centre+Math.min(0,s*.284), centre+Math.max(0,s*.284),y,y+pitch);
          gardenBay(m,south,balcony,width,row,id,west||east);
          if (row>0 && (id*7+row*3)%5<2) {
            const unitX = balcony+s*(width/2-.069);
            box(m.white,south,unitX,y+.423,1.186,.648,.532,.575);
            pane(m.frame,south,unitX-.236,unitX+.236,y+.233,y+.605,1.483);
            box(m.white,south,unitX,y+.113,1.223,.803,.101,.717);
          }
          const w = half-width-.284;
          windowBay(m,south,centre+s*(half-w/2),w,2.34,row,12+id);
          windowBay(m,north,-centre+s*(1.78+unit/2),unit,1.86,row,32+id);
        }
        // The apartment gardens stop before the outermost balcony cheek.
        const strip = half-width-.612, cx = centre+s*(half-strip/2-.123);
        box(m.base,south,cx,ground+.138,1.127,strip,.304,1.213);
        box(m.green,south,cx,ground+.467,1.127,strip-.125,.37,1.077);
        for (let j=0;j<3;j++) {
          const h = .257+.106*Math.sin(id*4+j*1.845);
          box(m.green,south,cx+(j-1)*strip*.312,ground+.563+h*.5,1.102,strip*.322,h,.872);
        }
        const line = -centre+s*3.656;
        for (let row=0; row<6; row++) {
          const y = ground + row*pitch+.972;
          if ((row*3+i+(s>0?1:0))%5===2) continue;
          box(m.white,north,line,y,.232,.922,.58,.477);
          pane(m.frame,north,line-.382,line+.382,y-.207,y+.203,.481);
        }
      }
    }
    for (const s of sides) {
      const end: Face = (u,y,d=0) => axis(s*(x+d),y,(backSetback-frontSetback)/2-s*u);
      for (let i=0; i<6; i++) windowBay(m,end,0,sideDepth,1.243,i,s<0?51:52);
      box(m.base,end,sideDepth*.417,(eave+ground)/2,.054,.119,eave-ground,.124);
      for (let i=1; i<6; i++) {
        const y = ground+i*pitch;
        box(m.white,end,0,y,.024,sideDepth,i===1?.135:.043,.086);
      }
    }
    roof(site);
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
