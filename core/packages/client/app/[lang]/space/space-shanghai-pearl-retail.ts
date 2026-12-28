import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { studio, both } from './space-bund-regent-interiors-kit';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { block, length, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';

// Oriental Floating Court 2F-1, 55 Century Avenue. Keep the station's steel
// canopy, sign, jambs, walkway, roof and floor slab. The restaurant occupies
// the first storefront between the splayed west end and the next tenant.
// https://www.mcdonalds.com.cn/page/20250723-McDonaldLand
// https://tw.trip.com/restaurant/china/shanghai/detail/mcdonald-s-11158755/
const sill = 6.75, top = 13.58 - sill, interiorDatum = 5.1;
const door = 1.24635, halfDoor = 2.849;
const wallEnd = 14.19, rear = -16.56, ceiling = 4.16;
const halfTurn = Math.PI, quarter = halfTurn / 2;
type Paint = THREE.Material;

// The long west windows are not collinear. The outer grid bends twice by
// the terrace, so derive all three sill segments from the existing OSM way.
export function pearlRetail(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Oriental Floating Court restaurant', [-157, 1430.9], lots, material);
  const ring = site.outline(160165834), a = ring[3], b = ring[4];
  const heading = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const c = Math.cos(heading), s = Math.sin(heading);
  const line = ring.slice(0, 5).map(([x,z]): Point => [x*c + z*s, z*c - x*s]);
  if (Math.abs(length(a, b) - 28.67543) > .002 ||
      length(line[0], [-10.112,-23.757]) > .003 || length(line[3], [-14.3377,0]) > .003) {
    throw new Error('Oriental Floating Court shopfront and station grid differ');
  }
  // The shared interior lighting program works in a 4.38 m retail band.
  // Translate the band, leaving the finished floor at the existing L2 deck.
  site.g.group.position.y += sill - interiorDatum;
  const k = fittings(site, font);
  k.place(0, interiorDatum, 0, heading, () => {
    shopfront(k, line);
    envelope(k, line);
    diningRoom(k, line);
    counter(k);
    entrance(k);
  });
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}

function fittings(site: ReturnType<typeof block>, font: Font) {
  const k = studio(site);
  const coat = (name: string, color: number, role: Parameters<typeof regentFinish>[1] = 'solid',
    light = .42, rough = .51, metal = .02) =>
    regentFinish(site.finish(name, color, metal, rough, light), role);
  const p = {
    frame: coat('anodised mullions', 0x34383b, 'metal', .22, .35, .46),
    spandrel: coat('insulated backing', 0x486068, 'solid', .11, .24, .33),
    steel: coat('satin steel', 0xb0b4b4, 'metal', .42, .28, .53),
    ink: coat('charcoal laminate', 0x242323, 'solid', .3, .39),
    floor: coat('warm grey porcelain', 0xb9a99e, 'tile', .46, .42),
    wood: coat('oak veneer', 0xd7b182, 'walnut', .48, .41),
    coffee: coat('dark stained oak', 0x785038, 'walnut', .38, .49),
    ceiling: coat('acoustic panels', 0x817166, 'solid', .3, .76),
    biscuit: coat('baked crust', 0xd77c32, 'solid', .53),
    ivory: coat('warm white', 0xf6efdf, 'solid', .49, .5),
    red: coat('vermilion enamel', 0xe02e25, 'solid', .53, .31),
    gold: coat('golden yellow', 0xffbc14, 'solid', .74, .33),
    green: coat('leaf green', 0x7f9e3d, 'solid', .42, .66),
    blue: coat('blue display', 0x429ebf, 'solid', .92, .34),
    sage: coat('green upholstery', 0x315949, 'cloth', .41, .65),
    cushion: coat('charcoal upholstery', 0x514b47, 'cloth', .4, .64),
    cream: coat('milk white light', 0xfff5db, 'shade', .83, .44),
    glow: k.m.wick,
    arch: coat('lit gold fascia', 0xffbd16, 'shade', .91, .33),
    pool: k.m.glow,
  };
  // Small trim pieces need only one quad per face. Keep larger surfaces
  // subdivided independently for the interior AO and indirect light pass.
  function box(m: Paint, x: number, y: number, z: number, w: number, h: number, d: number,
    tilt = 0, roll = 0) {
    const geo = new THREE.BoxGeometry(w,h,d);
    if (tilt) geo.rotateX(tilt);
    if (roll) geo.rotateZ(roll);
    k.add(m,geo,x,y,z);
  }
  function caption(text: string, m: Paint, x: number, y: number, z: number, w: number, h: number) {
    // Flat lettering on menus, decals and sandwich boards. No textures.
    if ([...text].some(c => !font.data.glyphs[c])) throw new Error('Missing sign glyph in ' + text);
    const geo = new THREE.ShapeGeometry(font.generateShapes(text, 1), 3);
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center().scale(w / size.x, h / size.y, 1);
    // Flat glyphs carry fixed +Z normals even on collinear cap samples.
    // Suppress the microscopic slivers before rotating the sign into place.
    const v = geo.getAttribute('position'), ix = geo.getIndex()!, keep: number[] = [];
    for (let i = 0; i < ix.count; i += 3) {
      const a = ix.getX(i), b = ix.getX(i+1), c = ix.getX(i+2);
      const area = (v.getX(b)-v.getX(a))*(v.getY(c)-v.getY(a))
        - (v.getX(c)-v.getX(a))*(v.getY(b)-v.getY(a));
      if (Math.abs(area) > 1e-8) keep.push(a,b,c);
    }
    geo.setIndex(keep);
    k.add(m,geo,x,y,z);
  }
  function dot(m: Paint, x: number, y: number, z: number, rx: number, ry = rx) {
    k.add(m, new THREE.CircleGeometry(rx, 16).scale(1, ry/rx, 1), x,y,z);
  }
  return { ...k, p, box, caption, dot };
}
type Kit = ReturnType<typeof fittings>;

// A single extruded ribbon is enough for the paired arches in the western
// picture window. The sightline to the tower passes between the legs.
function arches(k: Kit, x: number, y: number, z: number, width: number, height: number, depth: number) {
  const a = new THREE.Shape();
  a.moveTo(-.5,0);
  a.bezierCurveTo(-.48,1.115,-.176,1.312,0,.588);
  a.bezierCurveTo(.176,1.312,.48,1.115,.5,0);
  a.lineTo(.422,0);
  a.bezierCurveTo(.382,1.066,.114,1.171,.056,.06);
  a.lineTo(-.056,.06);
  a.bezierCurveTo(-.114,1.171,-.382,1.066,-.422,0);
  a.closePath();
  const geo = new THREE.ExtrudeGeometry(a, { depth, bevelEnabled:false, curveSegments:12 });
  k.add(width > .6 ? k.p.arch : k.p.gold, geo.scale(width,height,1), x,y,z - depth/2);
}

function shopfront(k: Kit, line: Plan) {
  const { box, p, pane, span } = k;
  for (const [edge, n] of [5,1,4,20].entries()) {
    span(line[edge], line[edge+1], w => {
      const front = edge === 3;
      const side = (lo: number, hi: number) => {
        const x = (lo+hi)/2;
        pane(x,1.36,-.023,hi-lo,2.72);
        box(p.frame,x,.054,-.018,hi-lo,.096,.14);
        box(p.steel,x,.128,-.103,hi-lo,.058,.049);
      };
      if (front) {
        side(-w/2,door-halfDoor);
        side(door+halfDoor,w/2);
      } else side(-w/2,w/2);
      pane(0,(2.72+top)/2,-.023,w,top-2.72);
      // The end posts at the first and last station belong to the two
      // adjacent old facades after removing the old opaque glazing.
      for (let j = edge === 0 ? 1 : 0; j < n; j++) {
        const u = (j/n-.5)*w;
        const low = front && Math.abs(u-door) < halfDoor ? 2.72 : 0;
        box(p.frame,u,(low+top)/2,-.019,.083,top-low,.137);
        box(p.steel,u,(low+top)/2,.052,.026,top-low,.014);
      }
      for (const h of [2.72,top-.047]) {
        box(p.frame,0,h,-.018,w,h > 3 ? .096 : .064,.14);
      }
      box(p.spandrel,0,(ceiling+top)/2,-.15,w,top-ceiling,.108);
      box(p.frame,0,ceiling-.04,-.106,w,.102,.093);
      if (edge === 2) {
        arches(k,-2.34,.143,-.205,4.21,3.87,.174);
        for (const u of [-4.286,-2.34,-.394]) box(p.frame,u,.128,-.199,.32,.228,.224);
      }
    });
  }

  // Keep the two original stainless perimeter jambs and their lintel.
  // Recessed sliding leaves sit behind their fixed sidelights, fully open.
  k.place(door,0,0,0,() => {
    box(p.frame,0,2.664,-.12,5.695,.254,.581);
    box(p.ink,0,2.538,-.149,5.534,.032,.181);
    box(p.steel,0,.014,.008,5.697,.028,.368);
    for (const s of both) {
      box(p.frame,s*2.785,1.326,-.13,.123,2.652,.562);
      for (const [offset,width,d] of [[2.04,1.388,.014],[1.895,1.38,-.138]]) {
        pane(s*offset,1.287,d,width,2.456);
        for (const sign of both) {
          box(p.frame,s*offset + sign*width/2,1.287,d,.053,2.491,.065);
        }
        for (const h of [.064,2.502]) box(p.frame,s*offset,h,d,width,.085,.069);
      }
      box(p.ivory,s*2.04,1.048,.022,1.296,.106,.009);
      box(p.gold,s*2.04,1.132,.021,1.296,.027,.01);
      k.caption("McDonald's",p.ink,s*2.04,1.049,.028,.64,.074);
      box(p.steel,s*2.823,1.24,.149,.066,.176,.041);
      k.dot(p.green,s*2.823,1.28,.172,.016);
      for (const h of [2.695,2.752]) box(p.steel,s*1.727,h,.179,1.768,.02,.041);
    }
    // Motion detector, two recessed lights and the illuminated escape sign.
    box(p.ink,0,2.622,.215,.32,.083,.095);
    k.dot(p.blue,0,2.624,.264,.018);
    for (const s of both) box(p.cream,s*1.8,2.533,.052,.26,.016,.118);
    k.place(0,2.907,-.372,halfTurn,() => {
      box(p.frame,0,0,0,.706,.281,.096);
      box(p.sage,0,0,.051,.658,.242,.018);
      k.caption('出口',p.cream,-.171,0,.067,.23,.128);
      k.caption('EXIT',p.cream,.13,.001,.067,.277,.11);
    });
    box(p.ink,0,.025,-.989,3.834,.029,1.558);
    for (let j=0; j<29; j++) box(p.cushion,0,.041,-.27-j*.051,3.728,.008,.024);
  });

  // The original white letters project to 191 mm from the glass line.
  // Return the red enamel over the rail at 135 mm, behind the letters.
  box(p.red,door,3.45,.113,7.633,1.012,.079);
  for (const s of both) box(p.steel,door,3.45+s*.511,.117,7.654,.024,.087);
  // Raised white English letters sit on a separate dark band.
  box(p.ink,-7.984,3.331,.093,7.449,.836,.126);
  box(p.steel,-7.984,3.739,.169,7.491,.036,.029);
  k.caption("McDonald's",p.cream,-7.616,3.334,.16,5.59,.536);
  arches(k,-11.018,3.039,.204,.742,.612,.112);
}

function envelope(k: Kit, line: Plan) {
  const { p, box, add, span } = k;
  const west = (z: number) => {
    const i = z < line[1][1] ? 0 : z < line[2][1] ? 1 : 2;
    const [x,a] = line[i], [y,b] = line[i+1];
    return x + (y-x)*(z-a)/(b-a);
  };
  // Tiled finish only, 18 mm above the retained structural slab. Both
  // surfaces share the exact two bends in the western curtain wall.
  const cuts = [rear,line[1][1],line[2][1],-.032];
  for (let j=1; j<cuts.length; ++j) {
    const a = cuts[j-1], b = cuts[j];
    for (const up of [true,false]) {
      const pitch = up ? .51 : .82;
      const surface = new THREE.PlaneGeometry(1,1, Math.ceil(28.6 / pitch), Math.ceil((b-a)/pitch));
      surface.rotateX(up ? -quarter : quarter);
      const v = surface.getAttribute('position');
      for (let i=0; i<v.count; ++i) {
        const z = a + (.5+v.getZ(i))*(b-a), x = west(z)+.042;
        v.setXYZ(i,x+(.5+v.getX(i))*(wallEnd-x),up ? .018 : ceiling,z);
      }
      add(up ? p.floor : p.ceiling,surface);
    }
  }
  const back = west(rear);
  box(p.ivory,(wallEnd+back)/2,ceiling/2,rear-.057,wallEnd-back,ceiling,.134);
  box(p.ivory,wallEnd+.021,ceiling/2,rear/2,.097,ceiling,-rear);
  box(p.spandrel,wallEnd+.02,(top+ceiling)/2,rear/2,.101,top-ceiling,-rear);
  box(p.ink,wallEnd-.04,.11,rear/2,.069,.194,-rear);
  box(p.ink,(wallEnd+back)/2,.11,rear+.029,wallEnd-back,.194,.068);
  // A closed service return masks the back-of-house portion. No fictitious
  // public corridor through the plant bay or into the neighbouring shop.
  span(line[0],[back,rear],w => box(p.spandrel,0,ceiling/2,-.132,w,ceiling,.081));

  for (const x of [-4.09,8.59]) {
    box(p.ivory,x,ceiling/2,-6.41,.516,ceiling,.49);
    box(p.steel,x,.111,-6.41,.568,.192,.548);
    for (const s of both) box(p.frame,x+s*.242,2.16,-6.155,.026,4,.026);
    box(p.ink,x,1.623,-6.14,.372,.556,.068);
    box(p.cream,x,1.623,-6.1,.316,.494,.018);
    arches(k,x,1.57,-6.078,.249,.226,.021);
    box(p.red,x,1.492,-6.084,.236,.082,.042);
  }

  // Coffee-coloured acoustic tiles, bright suspension grid, flush discs
  // and paired linear return grilles visible over the service line.
  for (let j=0;j<=13;j++) {
    const z = -.18-j*1.24, x = west(z)+.09;
    box(p.steel,(wallEnd+x)/2,ceiling-.013,z,wallEnd-x,.024,.025);
  }
  for (let j=-10; j<=12; j++) {
    const x = j*1.13;
    box(p.steel,x,ceiling-.018,(rear-.1)/2,.019,.027,-rear-.1);
  }
  for (const j of [0,2,5,7,9,11]) for (let i=-9;i<12;i+=2) {
    const x = (i+.5)*1.13, z = -.8-1.24*j;
    if (z < -10.77 && x > -4 || z > -6.3 && z < -2.5 && Math.abs(x)>2.75) continue;
    k.disc(p.ink,x,ceiling-.032,z,.147,.027,.147,1,12);
    k.disc(p.pool,x,ceiling-.051,z,.109,.021,.109,1,12);
  }
  for (const i of [-9,0,4,9]) for (const z of [-2.64,-8.878]) {
    const x = (i+.5)*1.13;
    box(p.steel,x,4.096,z,.355,.067,2.44);
    box(p.ink,x,4.058,z,.284,.021,2.387);
    for (let j=-3;j<=3;j++) box(p.steel,x+j*.039,4.043,z,.014,.021,2.379);
  }
  // The perforated feature above the high tables has two continuous tracks.
  for (const x of [-6.341,7.82]) {
    box(p.coffee,x,3.952,-3.968,6.392,.267,3.484);
    for (let n=-19; n<=19; ++n) box(p.wood,x+n*.16,3.806,-3.968,.129,.048,3.455);
    for (const s of both) {
      const z = -3.968+s*1.395;
      box(p.ink,x,3.74,z,6.158,.091,.076);
      for (let j=-2;j<=2;j++) {
        const u = x+j*1.294;
        k.disc(p.ink,u,3.607,z,.066,.196,.066,1,10);
        k.disc(p.pool,u,3.504,z,.053,.012,.053,1,10);
      }
    }
  }

  // West booths terminate against a lightly ribbed wall and a painted
  // stripe. The service side uses the high contrast fluting in the photos.
  for (let i=0;i<30;i++) {
    const x = -10.99+i*.228;
    box(i%2 ? p.wood : p.coffee,x,2.104,rear+.048,.195,3.998,.077);
  }
  for (let i=0;i<12;i++) {
    box(p.ink,14.133,2.209,-.638-i*.803,.046,3.813,.331);
  }
  for (const z of [-2.23,-5.442,-8.654]) {
    k.place(14.053,2.43,z,quarter,() => {
      box(p.frame,0,0,0,1.508,1.893,.1);
      box(p.wood,0,0,.057,1.459,1.844,.043);
      box(p.ivory,0,0,.082,1.367,1.751,.019);
      k.dot(p.gold,0,.08,.096,.532);
      if (z > -3) icon(k,0,.08,.105,.98,'burger');
      else if (z > -7) icon(k,0,.08,.105,1.14,'drink');
      else icon(k,0,.08,.105,1.05,'chips');
    });
  }
}

// Red tube frames, curved lower rails and a single bent plywood back.
// The high stools and low dining chairs share the section, not the height.
function chair(k: Kit, x: number, z: number, heading: number, high = false, black = false) {
  const {p,box} = k;
  k.place(x,.018,z,heading,() => {
    const h = high ? .731 : .453, frame = black ? p.frame : p.red;
    for (const s of both) {
      const u = s*.203;
      k.tube(frame,[
        [u,.013,.196],[u,.028,.137],[u,.028,-.145],[u,.063,-.211],
        [u,h-.036,-.20],[u,h,.16],[u,h+.235,.211],[u,h+.301,.236],
      ],.014,13);
      box(p.ink,u,.015,.187,.037,.03,.046);
    }
    box(frame,0,h-.037,-.154,.412,.032,.031);
    if (high) box(frame,0,.254,-.224,.428,.029,.03);
    const seat = black ? p.coffee : p.ink;
    box(seat,0,h,0,.421,.054,.411);
    k.strip(seat,6,(t,upper) => [(.5-t)*.43,h+(upper ? .336 : .201),.236-.059*(2*t-1)**2]);
    k.strip(seat,6,(t,upper) => [(t-.5)*.43,h+(upper ? .336 : .201),.259-.059*(2*t-1)**2]);
    for (const y of [.201,.336]) {
      k.strip(seat,6,(t,outer) => [(y>.3 ? t-.5 : .5-t)*.43,h+y,(outer ? .236 : .259)-.059*(2*t-1)**2]);
    }
    for (const s of both) box(seat,.214*s,h+.268,.189,.012,.136,.024);
  });
}

function table(k: Kit, x: number, z: number, w: number, d: number, high = false) {
  const { p, box } = k;
  const h = high ? 1.067 : .774;
  box(high ? p.ink : p.wood,x,h-.035,z,w,.07,d);
  box(p.coffee,x,h-.075,z,w-.054,.034,d-.068);
  for (const offset of (w>2 ? [-w*.344,w*.344] : [0])) {
    const u = x+offset;
    box(p.ink,u,.038,z,.493,.04,.484);
    box(p.frame,u,h*.5-.003,z,.117,h-.1,.117);
    box(p.ink,u,h-.125,z,.399,.079,.398);
  }
  if (high) {
    k.box(p.coffee,x,h+.005,z,w-.05,.012,d-.039,.005);
    box(p.frame,x,.3,z,w*.694,.051,.068);
    box(p.frame,x,h+.018,z,.72,.028,.164);
    for (let j=-1;j<=1;j++) {
      box(p.ink,x+j*.197,h+.032,z,.122,.013,.106);
      for (const s of both) box(p.steel,x+j*.197+s*.018,h+.04,z,.012,.008,.038);
    }
  }
}

function pendant(k: Kit, x: number, z: number, y = 2.386) {
  const { p, disc } = k;
  disc(p.frame,x,ceiling-.048,z,.095,.081,.095,1,10);
  k.box(p.ink,x,(ceiling+y+.224)*.5,z,.017,ceiling-y-.224,.017);
  disc(p.ink,x,y+.25,z,.051,.118,.051,1,10);
  k.turn(p.ceiling,x,y,z,[[.325,0],[.323,.06],[.298,.126],[.229,.191],[.11,.232],[.025,.238]],1,16);
  disc(p.pool,x,y+.009,z,.309,.026,.309,1,16);
}

function diningRoom(k: Kit, line: Plan) {
  const {p,box} = k;
  // The gap between the third and fourth western tables is a second
  // vantage point. The brass arches frame the tower from the second table.
  k.span(line[2],line[3], w => {
    for (const [j,u] of [-3.791,-1.28,1.553,3.789].entries()) {
      table(k,u,-.885,.815,1.106);
      for (const s of both) for (const d of [-.586,-1.179]) {
        chair(k,u+s*.674,d,-s*quarter,false,true);
      }
      if (j===1 || j===3) meal(k,u,.774,-.738,j===1);
    }
    box(p.steel,0,.306,-.136,w-.223,.067,.059);
  });
  k.span(line[0],line[1], w => {
    for (const offset of [1.294,3.789]) {
      const u = w/2-offset;
      table(k,u,-.923,.824,1.191);
      for (const s of both) for (const d of [-.62,-1.25]) chair(k,u+s*.67,d,-s*quarter,false,true);
    }
  });
  for (const x of [-11.302,-8.733,-6.187,-3.68,6.405,8.831,11.241]) {
    table(k,x,-.967,.757,.802);
    for (const s of both) chair(k,x+s*.64,-.967,-s*quarter);
  }
  for (const x of [-6.341,7.82]) {
    table(k,x,-3.968,4.684,1.17,true);
    for (const s of both) for (let i=-2;i<=2;i++) chair(k,x+i*.892,-3.968+s*.862,s===1?0:halfTurn,true);
    // Alternating lengths pick out the long vertical light tubes over
    // the shared high tables. The track remains above their suspension.
    box(p.ink,x,3.714,-3.968,4.598,.133,.368);
    for (let i=-4;i<=4;i++) {
      const u = x+i*.481, z = -3.968+(i%2 === 0 ? .111 : -.111);
      const h = 2.148+.087*((i+5)%3);
      box(p.frame,u,(3.712+h)/2,z,.019,3.712-h,.019);
      k.disc(p.frame,u,h+1.017,z,.061,.129,.061,1,12);
      k.disc(p.glow,u,h+.477,z,.054,.968,.054,1,12);
    }
    if (x<0) meal(k,x+.902,1.079,-3.808,true);
  }

  // Long fixed seats on the east wall, contrasting with the individual
  // two-sided booths further into the room.
  box(p.ink,13.681,.238,-6.351,.774,.443,10.301);
  for (let j=0;j<15;j++) {
    const z = -1.559-j*.685;
    box(p.sage,13.623,.476,z,.696,.121,.672);
    box(p.sage,13.879,.949,z,.163,.908,.669,0,-.096);
  }
  for (const z of [-2.251,-4.824,-7.409,-10.019]) {
    table(k,12.603,z,.829,1.499);
    for (const s of both) chair(k,11.931,z+s*.36,quarter);
    pendant(k,12.637,z);
  }
  for (const [j,z] of [-8.601,-11.866,-15.034].entries()) {
    const x = j===2 ? -7.623 : -7.465;
    table(k,x,z,2.067,.934);
    for (const s of both) {
      const u = z+s*.874;
      box(p.coffee,x,.244,u,2.318,.432,.702);
      box(p.ink,x,.102,u,2.275,.172,.638);
      for (const side of both) {
        const m = j===1 ? p.sage : p.cushion;
        box(m,x+side*.574,.489,u-.037*s,1.138,.147,.642);
        box(m,x+side*.574,.994,u+s*.281,1.138,.931,.174,-s*.092);
      }
      box(p.wood,x,1.455,u+s*.333,2.319,.069,.226);
    }
    pendant(k,x,z,2.283);
    if (j===0) meal(k,x-.426,.774,z,true);
  }
}

// Compact, original menu pictograms in the display plane. Each colour is
// the same batch used by the counter, seating or tableware.
type Dish = 'burger' | 'drink' | 'chips';
function icon(k: Kit, x: number, y: number, z: number, size: number, kind: Dish) {
  const {p,box,dot} = k;
  const rect = (m: Paint, u: number, v: number, w: number, h: number, layer: number, roll = 0) =>
    box(m,x+u*size,y+v*size,z+layer*.0026,w*size,h*size,.002,0,roll);
  const ellipse = (m: Paint, u: number, v: number, w: number, h: number, layer: number) =>
    dot(m,x+u*size,y+v*size,z+layer*.0026,w*size/2,h*size/2);
  if (kind === 'drink') {
    rect(p.ink,.043,.256,.033,.268,1,-.13);
    rect(p.red,0,-.05,.316,.509,2);
    rect(p.cream,0,.198,.376,.057,3);
    ellipse(p.ivory,0,-.31,.317,.066,3);
    for (const s of both) rect(p.gold,s*.063,-.061,.057,.214,3,.14*s);
    rect(p.cream,0,-.073,.022,.119,4);
  } else if (kind === 'chips') {
    for (let i=-3;i<=3;i++) rect(p.gold,i*.061,.124,.049,.411+.036*(i%3),i+4,-.067*i);
    rect(p.red,0,-.117,.463,.298,8);
    ellipse(p.red,0,-.236,.462,.143,9);
    ellipse(p.cream,0,-.122,.196,.068,10);
  } else {
    ellipse(p.biscuit,0,.116,.689,.342,1);
    ellipse(p.biscuit,0,-.155,.646,.203,1);
    rect(p.green,0,.047,.694,.069,2);
    rect(p.red,0,-.011,.61,.054,3);
    rect(p.gold,0,-.058,.594,.082,4,-.082);
    rect(p.coffee,0,-.117,.658,.099,5);
    for (const i of [-2,-1,0,1,2]) ellipse(p.ivory,i*.084,.17+(i%2)*.035,.038,.022,5);
  }
}

function paperCup(k: Kit, x: number, y: number, z: number, large = false) {
  const {p,disc} = k;
  const h = large ? .157 : .115;
  disc(p.ivory,x,y+h/2,z,.032,h,.032,1.284,12);
  disc(large?p.red:p.coffee,x,y+h*.564,z,.0368,h*.46,.0368,1.094,12);
  disc(p.ivory,x,y+h+.004,z,.044,.012,.044,.964,12);
  disc(p.ivory,x,y+h+.012,z,.033,.007,.033,1,12);
  if (large) k.rod(p.red,[x,y+h,z],[x+.018,y+h+.083,z-.009],.006);
}

function meal(k: Kit, x: number, y: number, z: number, fries: boolean) {
  const {p,box} = k;
  k.place(x,y,z,.122,() => {
    box(p.ink,0,.009,0,.414,.018,.305);
    for (const s of both) {
      box(p.frame,s*.203,.018,0,.009,.018,.301);
      box(p.frame,0,.018,s*.148,.397,.018,.009);
    }
    box(p.ivory,0,.019,0,.38,.003,.268);
    box(p.red,-.134,.022,0,.064,.003,.252);
    paperCup(k,.124,.021,-.068,true);
    if (!fries) {
      box(p.wood,-.055,.055,.014,.164,.07,.134);
      box(p.ivory,-.055,.089,.014,.131,.007,.154);
      box(p.red,-.055,.095,.014,.071,.009,.157);
      return;
    }
    // Plated sandwich with sesame crown and a thin overhanging cheese slice.
    k.place(-.062,.023,.048,-.19,() => {
      k.disc(p.biscuit,0,.009,0,.054,.018,.054,1.05,14);
      k.disc(p.coffee,0,.025,0,.059,.018,.059,.94,14);
      box(p.gold,0,.035,0,.106,.005,.113);
      k.disc(p.green,0,.04,0,.061,.008,.061,1.05,13);
      k.disc(p.red,0,.047,0,.052,.009,.052,1,12);
      const crown = new THREE.SphereGeometry(1,14,5,0,halfTurn*2,0,quarter);
      k.add(p.biscuit,crown.scale(.06,.037,.06),0,.05,0);
      for (let j=0;j<12;j++) {
        const a = j*2.397, r = .011+.0029*j;
        const h = .05+.037*Math.sqrt(1-(r/.06)**2);
        box(p.ivory,r*Math.cos(a),h,r*Math.sin(a),.0057,.0018,.003,.32*Math.sin(a),-.23*Math.cos(a));
      }
    });
    box(p.red,.115,.051,.071,.091,.064,.057,-.089);
    for (let j=0;j<9;j++) {
      box(p.gold,.085+.008*j,.094+(j%3)*.008,.071+(j%2 ? .011 : -.013),
        .007,.053,.008,.22*Math.sin(j*1.99),.37*Math.cos(j*.782));
    }
  });
}

function machine(k: Kit, x: number, z: number) {
  const {p,box,caption} = k;
  k.place(x,.018,z,0,() => {
    box(p.steel,0,.024,0,.647,.048,.484);
    box(p.frame,0,.474,0,.284,.901,.132);
    const body = new THREE.Shape();
    body.moveTo(-.251,.606);
    body.lineTo(.251,.606);
    body.quadraticCurveTo(.327,.606,.327,.682);
    body.lineTo(.327,1.921);
    body.quadraticCurveTo(.327,2.019,.23,2.019);
    body.lineTo(-.23,2.019);
    body.quadraticCurveTo(-.327,2.019,-.327,1.921);
    body.lineTo(-.327,.682);
    body.quadraticCurveTo(-.327,.606,-.251,.606);
    k.add(p.ivory,new THREE.ExtrudeGeometry(body,{depth:.194,curveSegments:4,bevelEnabled:false}),0,0,-.097);
    box(p.ink,0,1.445,.099,.555,.966,.034);
    box(p.cream,0,1.445,.117,.493,.901,.012);
    box(p.red,0,1.796,.126,.492,.19,.005);
    caption('ORDER',p.cream,0,1.795,.132,.336,.071);
    for (const [i,food] of (['burger','drink','chips'] as const).entries()) {
      const h = 1.584-i*.186;
      icon(k,-.095,h,.131,.21,food);
      box(p.ink,.114,h+.029,.129,.149,.014,.005);
      box(p.ceiling,.09,h-.009,.129,.104,.016,.005);
      box(p.gold,.132,h-.05,.129,.08,.021,.005);
    }
    box(p.green,0,1.059,.127,.39,.068,.005);
    box(p.ink,-.097,.797,.106,.237,.044,.026);
    box(p.ivory,-.097,.764,.128,.156,.068,.004,-.54);
    box(p.frame,.155,.793,.146,.136,.208,.11,.156);
    box(p.blue,.155,.834,.208,.087,.067,.009,.156);
    for (let j=-1;j<=1;j++) box(p.cream,.155+j*.027,.757,.201,.019,.022,.008,.156);
    for (let j=-2;j<=2;j++) box(p.steel,j*.059,1.391,-.1,.028,.461,.007);
  });
}

function entrance(k: Kit) {
  const {p,box} = k;
  // Keep one continuous line from the old bridge centreline to the till.
  for (const x of [-1.202,3.712]) machine(k,x,-2.284);
  for (const x of [-1.89,4.398]) machine(k,x,-3.149);
  for (const x of [3.363,5.437]) {
    for (const z of [-7.261,-9.97]) {
      k.disc(p.frame,x,.052,z,.173,.067,.173,.86,14);
      k.disc(p.ink,x,.49,z,.029,.823,.029,1,9);
      k.disc(p.frame,x,.934,z,.047,.11,.047,1,10);
    }
    box(p.red,x,.934,-8.616,.014,.064,2.684);
  }
  // The tall waste station sits away from the ordering lanes.
  k.place(12.89,0,-12.276,0,() => {
    box(p.frame,0,.648,0,2.142,1.267,.831);
    for (const s of both) {
      box(p.wood,.525*s,.391,.417,1.024,.741,.033);
      box(p.ink,.525*s,.943,.417,.871,.308,.038);
      box(p.steel,.525*s,.882,.443,.816,.179,.028,.083);
      box(p.ivory,.525*s,1.176,.438,.713,.059,.019);
      box(p.steel,.525*s,.21,.449,.119,.033,.026);
    }
    box(p.wood,0,1.289,.002,2.24,.059,.914);
    for (let i=0;i<4;i++) box(p.ink,.463,1.33+i*.018,0,.399,.015,.306);
  });
  for (const [x,z] of [[-9.264,-6.337],[10.646,-11.766]]) {
    k.disc(p.cushion,x,.306,z,.299,.571,.299,1.19,18);
    k.disc(p.frame,x,.577,z,.369,.052,.369,1,18);
    k.disc(p.coffee,x,.593,z,.333,.033,.333,1,18);
    k.rod(p.coffee,[x,.58,z],[x-.072,2.212,z+.031],.067);
    for (let i=0;i<10;++i) {
      const a = i*2.399, h = 1.146+i*.112;
      const u = x+.46*Math.cos(a), v = z+.46*Math.sin(a);
      k.rod(p.coffee,[x-.041,h,z],[u,h+.37,v],.023);
      for (let j=0;j<5;j++) {
        const f = a+.983*j;
        const tx = u+.169*Math.cos(f), ty = h+.33+.062*j, tz = v+.169*Math.sin(f);
        k.rod(p.coffee,[u,h+.37,v],[tx,ty,tz],.009,.009,false);
        k.ball(j%3 === 0 ? p.sage : p.green,tx,ty,tz,.126,.048,.104,6,.41,.43*Math.cos(f));
      }
    }
  }
}

function counter(k: Kit) {
  const { p, box, caption, disc } = k;
  // The service spine faces the bridge doors. All back-of-counter detail
  // is confined to the visible pass, with a solid wall around the galley.
  box(p.coffee,-3.828,2.086,-13.876,.27,4.132,5.354);
  box(p.steel,-3.66,1.058,-13.876,.066,2.064,5.212);
  box(p.ceiling,3.221,3.854,-13.71,14.104,.578,5.595);
  box(p.ink,3.221,3.438,-11.114,14.117,.546,.494);
  box(p.wood,3.221,3.609,-10.846,14.178,.101,.07);
  box(p.pool,3.221,3.173,-10.856,14.118,.036,.064);
  for (const [x,w,name] of [[-2.086,1.705,'McCafe'],[1.159,1.219,'ORDER'],[7.598,1.323,'PICK UP']] as const) {
    caption(name,p.cream,x,3.394,-10.85,w,.239);
  }
  box(p.cream,-1.322,3.526,-10.848,.079,.021,.007,0,.648);
  box(p.ivory,3.208,.537,-11.76,13.783,1.038,.986);
  box(p.ink,3.208,.122,-11.213,13.801,.203,.147);
  box(p.wood,3.208,1.073,-11.701,13.922,.095,1.273);
  box(p.steel,3.208,1.008,-11.145,13.861,.053,.068);
  for (let j=0;j<15;j++) {
    const x = -3.222+j*.919;
    const m = j<3?p.coffee:j<9?p.gold:p.ivory;
    box(m,x,.628,-11.222,.904,.741,.126);
    if (j<3) for (let n=-4;n<=4;n++) box(p.wood,x+n*.099,.637,-11.143,.039,.711,.036);
    if (j===4 || j===7) icon(k,x,.612,-11.149,.58,j===4?'burger':'chips');
    if (j>9) box(p.red,x,.317,-11.143,.76,.053,.032);
  }

  // Tapered menu supports, black slim bezels and individual food symbols.
  for (let j=0;j<7;j++) {
    const x = -.086+j*1.546;
    for (const s of both) box(p.frame,x+.496*s,3.177,-11.661,.041,.795,.071);
    k.place(x,2.601,-11.679,0,() => {
      box(p.ink,0,0,0,1.517,.867,.115);
      box([p.ink,p.red,p.blue,p.ink,p.ink,p.red,p.blue][j],0,0,.061,1.459,.801,.014);
      if (j===0 || j===4) {
        caption(j===0?'MENU':'DRINKS',p.cream,0,.292,.078,.756,.088);
        for (let i=0;i<5;i++) {
          const h = .149-.108*i;
          box(p.ivory,-.185+.071*(i%2),h,.073,.82+.142*(i%2),.032,.006);
          box(p.gold,.494,h,.073,.186,.032,.006);
        }
      } else {
        icon(k,-.202,.025,.078,j===2 ? .89 : 1.049,j===2?'chips':j===6?'drink':'burger');
        icon(k,.398,-.007,.078,.684,j%2?'drink':'burger');
        if (j===3) caption('新品',p.gold,-.512,.296,.088,.284,.119);
        box(p.cream,0,-.326,.077,1.183,.037,.009);
      }
    });
  }

  // Three tills with tilted card readers and a contactless payment marker.
  for (const x of [-1.098,1.093,3.144]) {
    box(p.ink,x,1.163,-11.631,.486,.071,.316);
    box(p.frame,x,1.321,-11.645,.111,.282,.104);
    box(p.ink,x,1.479,-11.643,.49,.361,.096,.178);
    box(p.blue,x,1.476,-11.59,.409,.264,.02,.178);
    box(p.cream,x,1.485,-11.574,.197,.045,.019,.178);
    box(p.ink,x+.329,1.234,-11.416,.122,.214,.173,-.518);
    box(p.green,x+.329,1.296,-11.352,.085,.103,.025,-.518);
    box(p.red,x-.556,1.303,-11.236,.324,.356,.042,-.115);
    box(p.ivory,x-.556,1.314,-11.201,.284,.314,.046,-.115);
    icon(k,x-.556,1.303,-11.152,.315,'burger');
  }

  // Pastry display with two shallow shelves behind clear glazing.
  k.place(-2.78,1.12,-11.617,0,() => {
    box(p.ink,0,.059,0,1.381,.118,.786);
    box(p.steel,0,.799,0,1.395,.082,.795);
    for (const s of both) {
      box(p.steel,s*.652,.429,0,.041,.67,.767);
      box(p.frame,s*.631,.435,.367,.042,.674,.035);
      box(p.frame,s*.631,.435,-.367,.042,.674,.035);
    }
    k.pane(0,.424,.374,1.264,.71);
    for (const y of [.146,.451]) {
      box(p.wood,0,y,0,1.279,.035,.629);
      box(p.pool,0,y+.017,.329,1.197,.024,.028);
      for (let i=-2;i<=2;i++) for (const s of both) {
        const x = .224*i, z = .145*s;
        disc(p.ivory,x,y+.027,z,.093,.017,.093,.988,10);
        disc(i%2?p.coffee:p.biscuit,x,y+.079,z,.071,.094,.071,1.035,10);
        disc(y>.3?p.ivory:p.coffee,x,y+.131,z,.067,.018,.067,.895,10);
      }
    }
  });

  // Coffee grinders, paper cup rails and pass-through warming cabinets.
  box(p.frame,3.165,1.623,-15.936,13.643,3.201,1.073);
  box(p.steel,3.165,1.133,-15.571,13.631,.121,1.252);
  for (let j=0;j<5;j++) {
    const x = -.061+j*2.164;
    box(p.ink,x,1.884,-15.286,1.886,1.302,.338);
    for (const h of [1.339,1.907,2.469]) {
      box(p.steel,x,h,-15.111,1.891,.082,.719);
      box(p.glow,x,h-.051,-14.89,1.769,.029,.081);
      if (h>2.4) continue;
      for (let i=0;i<4;i++) {
        box((i+j)%2 ? p.wood : p.biscuit,x+(i-1.5)*.404,h+.143,-14.97,.354,.201,.321);
        box(p.ivory,x+(i-1.5)*.404,h+.224,-14.801,.285,.029,.022);
      }
    }
  }
  for (const x of [-3.048,-2.304,-1.6]) {
    box(p.steel,x,1.531,-15.126,.574,.841,.566);
    box(p.ink,x,1.461,-14.843,.461,.447,.02);
    box(p.frame,x,1.931,-15.086,.598,.237,.674);
    disc(p.coffee,x,2.236,-15.123,.131,.427,.131,1.399,12);
    disc(p.ink,x,2.462,-15.123,.192,.048,.192,1,12);
    paperCup(k,x,1.197,-14.805);
  }
  for (let j=0;j<4;j++) {
    const x = 5.899+j*.121;
    disc(p.ink,x,1.242,-11.811,.052,.237,.052,1,12);
    disc(p.ivory,x,1.434,-11.811,.042,.232,.042,1.125,12);
    for (let i=0;i<6;i++) disc(p.steel,x,1.396+i*.025,-11.811,.049,.006,.049,1,10);
  }
  for (const [j,x] of [7.477,8.997].entries()) meal(k,x,1.121,-11.508,j===1);
  // Keep the rear corner of the public area physically closed.
  box(p.coffee,10.081,2.073,-13.875,.163,4.134,5.298);
  box(p.coffee,12.073,2.074,-12.963,4.094,4.141,.167);
  box(p.frame,11.212,1.305,-12.853,1.389,2.577,.133);
  box(p.wood,11.212,1.254,-12.766,1.245,2.446,.081);
  box(p.steel,10.751,1.226,-12.702,.057,.562,.052);
}
