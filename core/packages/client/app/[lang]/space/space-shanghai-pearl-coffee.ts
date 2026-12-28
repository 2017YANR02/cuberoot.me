import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { studio, both } from './space-bund-regent-interiors-kit';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { block, length, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';

// No. 55 Century Avenue, Oriental Floating Court 2F-4. This is the shop
// between the noodle counter and DQ, under the original steel canopy.
// https://hk.trip.com/restaurant/china/shanghai/detail/starbucks-11157851/
// https://ak-d.tripcdn.com/images/1tx0b12000s0f60um170D_D_454_358_R5.jpg?proc=autoorient
const throat: Point = [-133.514,1439.9395];
const floor = .018, top = 6.83, ceiling = 3.385, back = -12.785;
const pi = Math.PI, right = pi/2;
const portal = 1.811;
type Paint = THREE.Material;

export function pearlCoffee(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Oriental Floating Court coffeehouse',throat,lots,material);
  const ring = site.outline(160165834), a = ring[4], b = ring[5];
  const yaw = Math.atan2(b[1]-a[1],b[0]-a[0]), c = Math.cos(yaw), s = Math.sin(yaw);
  const offset = c*a[1]-s*a[0], pitch = length(a,b)/41;
  const left = c*a[0]+s*a[1]+pitch*5, end = left+pitch*8;
  if (Math.abs(left+3.47405)>.002 || Math.abs(end-8.29206)>.002 || Math.abs(offset+.06528)>.002) {
    throw Error('Floating Court 2F-4 cadastral or mullion grid changed');
  }
  // Keep the room shader's 5.1 m datum in object space and the original
  // 6.10 m deck level in world space. All rotations are baked into vertices.
  site.g.group.position.set(throat[0],1,throat[1]);
  const k = coffeeKit(site,font);
  k.place(-s*offset,5.1,c*offset,yaw,() => {
    facade(k,left,end,pitch);
    interior(k,left,end);
    seats(k);
    counter(k);
    coffeeEquipment(k);
    retail(k);
  });
  const group = site.group();
  bakeInterior(group,k.sources);
  return group;
}

function coffeeKit(site: ReturnType<typeof block>, font: Font) {
  const k = studio(site);
  const coat = (name:string,color:number,role:Parameters<typeof regentFinish>[1]='solid',
    metal=.016,rough=.49,light=.43) => regentFinish(site.finish(name,color,metal,rough,light),role);
  const p = {
    frame: coat('charcoal frames',0x33393a,'metal',.37,.31,.29),
    black: coat('blackened iron',0x1e1e1d,'metal',.29,.36,.28),
    steel: coat('brushed nickel',0xb2b8b6,'metal',.54,.26,.45),
    brass: coat('satin brass',0xc79650,'metal',.42,.34,.53),
    board: coat('tinted spandrel',0x435961,'solid',.26,.24,.16),
    plaster: coat('oatmeal plaster',0xddcdb5,'solid',.01,.72,.4),
    stone: coat('warm basalt',0x99897d,'tile',.03,.6,.36),
    tile: coat('ivory faience',0xf1e8d7,'solid',.08,.25,.52),
    pale: coat('porcelain',0xfbf7ee,'solid',.04,.24,.53),
    maple: coat('honey maple',0xc48a4f,'walnut',.02,.39,.56),
    oak: coat('cognac joinery',0xa16534,'walnut',.04,.46,.48),
    walnut: coat('roasted oak',0x513427,'walnut',.02,.42,.41),
    leather: coat('oil tan leather',0xb27847,'solid',.026,.5,.4),
    green: coat('forest green',0x195843,'solid',.03,.32,.46),
    cushion: coat('bottle green upholstery',0x2a5147,'cloth',.02,.64,.43),
    linen: coat('canvas',0xbca78d,'cloth',.02,.72,.45),
    dark: coat('espresso',0x38211c,'solid',.04,.3,.35),
    crema: coat('caramel',0xd88d37,'solid',.026,.45,.51),
    berry: coat('coffee cherry',0xb54336,'solid',.02,.4,.51),
    leaf: coat('olive tea',0x819263,'solid',.025,.54,.47),
    cool: coat('blue display',0x4c9dba,'solid',.06,.27,.93),
    ivory: coat('backlit print',0xfff2dc,'shade',.02,.45,.81),
    light: k.m.glow, diode: k.m.wick,
  };
  function box(m: Paint,x:number,y:number,z:number,w:number,h:number,d:number,tilt=0,roll=0) {
    const g = new THREE.BoxGeometry(w,h,d);
    if (tilt) g.rotateX(tilt);
    if (roll) g.rotateZ(roll);
    k.add(m,g,x,y,z);
  }
  function print(m:Paint,text:string,x:number,y:number,z:number,w:number,h:number) {
    for (const letter of text) if (!font.data.glyphs[letter]) throw Error('Coffee lettering: '+letter);
    const g = new THREE.ShapeGeometry(font.generateShapes(text,1),3);
    g.computeBoundingBox();
    const size = g.boundingBox!.getSize(new THREE.Vector3());
    g.center().scale(w/size.x,h/size.y,1);
    // CJK, compact labels and planar lettering must survive the 1e-5
    // merge tolerance, including after rotating into the corner storefront.
    const p = g.getAttribute('position'),ix = g.getIndex()!,triangles:number[] = [];
    for (let i=0;i<ix.count;i+=3) {
      const a = ix.getX(i), b = ix.getX(i+1), c = ix.getX(i+2);
      const cross = (p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))
        - (p.getX(c)-p.getX(a))*(p.getY(b)-p.getY(a));
      if (Math.abs(cross)>2.5e-8) triangles.push(a,b,c);
    }
    g.setIndex(triangles);
    k.add(m,g,x,y,z);
  }
  function motif(m:Paint,x:number,y:number,z:number,w:number,h:number,roll=0) {
    const g = new THREE.CircleGeometry(.5,18).scale(w,h,1);
    if (roll) g.rotateZ(roll);
    k.add(m,g,x,y,z);
  }
  return {...k,p,box,print,motif};
}
type Kit = ReturnType<typeof coffeeKit>;

function facade(k:Kit,left:number,end:number,pitch:number) {
  const {p,box,pane,print} = k;
  const mid = (left+end)/2, span = end-left;
  // The edge mullions, lintel, rain cover, two stainless door posts, original
  // shop name, all adjacent shop windows and the floor are retained by the site.
  for (const [a,b] of [[left,-portal],[portal,end]]) {
    const x = (a+b)/2;
    pane(x,1.36,-.03,b-a,2.72);
    box(p.frame,x,.054,-.018,b-a,.096,.14);
    box(p.brass,x,.159,-.094,b-a,.031,.024);
  }
  pane(mid,(2.72+top)/2,-.03,span,top-2.72);
  for (let i=1;i<8;i++) {
    const x = left+pitch*i, bottom = Math.abs(x)<portal ? 2.72 : 0;
    box(p.frame,x,(bottom+top)/2,-.019,.083,top-bottom,.137);
    box(p.steel,x,(bottom+top)/2,.051,.022,top-bottom,.016);
  }
  box(p.frame,mid,2.72,.008,span,.064,.126);
  box(p.frame,mid,top-.047,-.018,span,.096,.14);
  box(p.board,mid,(ceiling+top)/2,-.145,span,top-ceiling,.097);
  box(p.walnut,mid,ceiling-.125,-.148,span,.254,.14);
  box(p.brass,mid,ceiling-.251,-.219,span,.021,.018);

  // The raised characters on the retained green fascia stand proud of the
  // original continuous silver rail. Enclose that rail with its shallow return.
  box(p.green,0,3.45,.112,5.117,1.013,.081);
  for (const s of both) box(p.brass,0,3.45+s*.511,.118,5.148,.023,.094);

  box(p.frame,0,2.625,-.079,3.667,.207,.466);
  box(p.black,0,2.506,-.169,3.531,.039,.121);
  box(p.steel,0,.012,.008,3.619,.024,.422);
  for (const s of both) {
    box(p.frame,s*1.789,1.284,-.073,.083,2.568,.468);
    for (const [u,w,z] of [[1.326,.836,.016],[1.261,.843,-.124]]) {
      pane(s*u,1.261,z,w,2.423);
      for (const edge of both) box(p.frame,s*u+edge*w/2,1.258,z,.043,2.45,.053);
      for (const y of [.072,2.447]) box(p.frame,s*u,y,z,w,.078,.059);
    }
    box(p.green,s*1.335,1.06,.027,.771,.124,.008);
    print(p.pale,'COFFEE',s*1.335,1.061,.034,.455,.076);
    box(p.brass,s*1.335,1.147,.026,.771,.015,.009);
    box(p.steel,s*1.783,1.235,.163,.064,.193,.036);
    k.motif(p.leaf,s*1.783,1.279,.184,.026,.026);
  }
  box(p.black,0,2.566,.189,.358,.094,.094);
  k.motif(p.cool,0,2.566,.238,.019,.019);
  box(p.black,1.761,1.765,.182,.244,.144,.04);
  print(p.brass,'2F-4',1.761,1.765,.204,.188,.068);
  k.place(0,2.771,-.329,pi,() => {
    box(p.frame,0,0,0,.568,.223,.086);
    box(p.green,0,0,.048,.538,.197,.014);
    print(p.ivory,'出口',-.132,.003,.058,.197,.119);
    print(p.ivory,'EXIT',.118,0,.058,.218,.091);
  });
  box(p.black,0,.024,-.861,2.237,.022,1.294);
  for (let j=0;j<28;j++) box(p.cushion,0,.039,-.256-.044*j,2.162,.012,.027);
}

function interior(k:Kit,left:number,end:number) {
  const {p,box,disc} = k, w = end-left,mid = (left+end)/2;
  for (const up of [true,false]) {
    const g = new THREE.PlaneGeometry(w-.046,-back-.021,up ? 33 : 19,up ? 36 : 21);
    g.rotateX(up ? -right : right);
    k.add(up ? p.stone : p.plaster,g,mid,up ? floor : ceiling,(back-.021)/2);
  }
  for (const [x,s] of [[left,1],[end,-1]]) {
    box(p.plaster,x+.059*s,ceiling/2,back/2,.115,ceiling,-back);
    box(p.walnut,x+.112*s,.116,back/2,.056,.197,-back);
    box(p.board,x+.048*s,(ceiling+top)/2,back/2,.091,top-ceiling,-back);
  }
  box(p.plaster,mid,ceiling/2,back+.049,w-.172,ceiling,.122);
  box(p.walnut,mid,.131,back+.117,w-.191,.224,.043);
  // A low bulkhead over the millwork and a reveal with warm recessed light.
  box(p.walnut,4.757,3.286,-9.335,6.827,.174,6.636);
  box(p.plaster,4.757,3.175,-9.335,6.44,.094,6.276);
  box(p.light,4.718,3.189,-6.146,6.546,.033,.057);
  box(p.light,1.49,3.183,-9.265,.056,.032,6.056);
  for (const x of [-2.823,.261,3.436,6.758]) {
    for (const z of [-1.606,-4.513,-7.545,-10.873]) {
      if (x>1 && z<-6) continue;
      disc(p.black,x,ceiling-.018,z,.101,.031,.101,1,16);
      disc(p.light,x,ceiling-.036,z,.076,.017,.076,1,16);
    }
  }
  for (const [x,z,size] of [[2.406,-9.554,.906],[3.29,-3.167,.817]]) {
    const y = z<-6 ? 3.126 : ceiling;
    box(p.tile,x,y-.036,z,size,.085,size);
    box(p.frame,x,y-.078,z,size-.087,.018,size-.087);
    box(p.tile,x,y-.101,z,size-.229,.063,size-.229);
    for (let j=-9;j<=9;j++) box(p.steel,x+j*(size-.325)/18,y-.136,z,.012,.011,size-.287);
    for (const s of both) {
      box(p.pale,x,y-.105,z+s*(size/2-.077),size-.17,.016,.057,s*.26);
      box(p.pale,x+s*(size/2-.077),y-.105,z,.057,.016,size-.164,0,-s*.26);
    }
  }
  // Two short lighting tracks skim the joinery and lounge wall.
  for (const [x,z,span] of [[-2.459,-9.714,4.801],[7.018,-3.365,4.212]]) {
    box(p.black,x,ceiling-.034,z,.071,.06,span);
    for (const i of [-1,0,1]) {
      const d = z+i*span*.344;
      box(p.frame,x,ceiling-.147,d,.063,.185,.047);
      const barrel = new THREE.CylinderGeometry(.061,.061,.203,12);
      const side = x<1 ? 1 : -1;
      k.add(p.black,barrel.rotateZ(-side*.523),x,ceiling-.237,d);
      k.add(p.light,new THREE.CircleGeometry(.047,12).rotateX(right).rotateZ(-side*.523),
        x-side*.051,ceiling-.327,d);
    }
  }
  box(p.walnut,3.829,1.606,-11.995,.152,3.212,1.361);
}

function bistroChair(k:Kit,x:number,z:number,yaw:number,outside=false,tall=false) {
  const {p,rod,disc} = k, metal = outside ? p.green : p.black, h = tall ? .757 : .452;
  k.place(x,outside ? 0 : floor,z,yaw,() => {
    for (const i of both) {
      for (const j of both) {
        rod(metal,[i*.151,h-.046,j*.156],[i*.192,.019,j*.193],.034,.035,false);
        k.box(p.black,i*.192,.017,j*.193,.039,.035,.04);
      }
      rod(metal,[i*.169,h-.071,.161],[i*.2,h+.281,.142],.029,.03,false);
      if (tall) {
        rod(p.brass,[i*.171,.253,-.175],[i*.171,.253,.175],.024);
        rod(p.brass,[-.171,.253,i*.175],[.171,.253,i*.175],.024);
      }
    }
    disc(metal,0,h-.026,0,.219,.049,.224,1,16);
    disc(outside ? p.maple : p.leather,0,h+.014,0,.214,.045,.212,.97,16);
    const back = outside ? p.green : p.walnut;
    for (const inner of [true,false]) {
      k.strip(back,10,(t,high) => {
        const a = (inner ? .5-t : t-.5)*2.218, r = inner ? .218 : .242;
        return [r*Math.sin(a),h+(high ? .343 : .16),r*Math.cos(a)+.029];
      });
    }
    for (const upper of [true,false]) {
      k.strip(back,10,(t,inner) => {
        const a = (upper ? t-.5 : .5-t)*2.218, r = inner ? .218 : .242;
        return [r*Math.sin(a),h+(upper ? .343 : .16),r*Math.cos(a)+.029];
      });
    }
    for (const i of both) k.box(back,i*.206,h+.252,.132,.022,.184,.031);
  });
}

function smallTable(k:Kit,x:number,z:number,outside=false) {
  const {p,disc} = k, base=outside ? 0 : floor;
  disc(p.black,x,base+.028,z,.252,.054,.252,.945,16);
  disc(p.black,x,base+.355,z,.041,.636,.041,.84,12);
  disc(p.black,x,base+.663,z,.161,.037,.161,1.133,16);
  disc(p.brass,x,base+.709,z,.342,.059,.342,1,26);
  disc(outside ? p.plaster : p.oak,x,base+.74,z,.337,.02,.337,.995,26);
}

function armchair(k:Kit,x:number,z:number,yaw:number) {
  const {p,box} = k;
  k.place(x,floor,z,yaw,() => {
    for (const i of both) for (const j of both) {
      k.rod(p.walnut,[i*.26,.021,j*.246],[i*.24,.209,j*.227],.043,.045,false);
      box(p.brass,i*.26,.021,j*.246,.046,.042,.049);
    }
    k.box(p.cushion,0,.271,0,.673,.225,.653,.043);
    k.box(p.linen,0,.417,-.033,.546,.139,.543,.054);
    for (const s of both) {
      k.box(p.cushion,s*.306,.478,-.029,.096,.314,.597,.043,-.116);
      k.box(p.walnut,s*.31,.637,-.022,.095,.046,.49,.018,-.116);
    }
    k.box(p.cushion,0,.643,.278,.651,.636,.125,.057,-.182);
    k.box(p.linen,0,.684,.197,.529,.453,.119,.052,-.184);
    for (const s of both) k.ball(p.cushion,s*.131,.738,.13,.02,.019,.012,6);
  });
}

function hangingLamp(k:Kit,x:number,z:number,y:number,start=3.128) {
  const {p,disc} = k;
  disc(p.black,x,start-.023,z,.065,.047,.065,1,14);
  disc(p.black,x,(start+y+.326)*.5,z,.008,start-y-.326,.008,1,7);
  disc(p.brass,x,y+.348,z,.037,.07,.037,1,12);
  // Black cylindrical pendants with a gold inner baffle and an opal lens.
  k.turn(p.black,x,y,z,[[.112,0],[.112,.317],[.107,.326],[.029,.326]],1,24);
  k.turn(p.brass,x,y,z,[[.112,0],[.102,0],[.102,.053]],1,24);
  disc(p.light,x,y+.046,z,.102,.016,.102,1,20);
}
function seats(k:Kit) {
  const {p,box} = k;
  // Stay within the original eave and leave a path on either side of the
  // canopy column just off the door centre. Do not add another deck.
  for (const x of [3.371,6.943]) {
    smallTable(k,x,1.119,true);
    for (const s of both) bistroChair(k,x+s*.644,1.132,-s*right-s*.1,true);
  }
  porcelainCup(k,3.413,.751,1.143,.671,true);
  // Continuous counter beside the glass. The small forward return protects
  // the mugs without interrupting the view out across the public concourse.
  box(p.walnut,5.013,.99,-.474,5.774,.086,.582);
  k.box(p.maple,5.013,1.038,-.474,5.797,.077,.592,.018);
  box(p.brass,5.013,1.094,-.204,5.719,.037,.037);
  for (const x of [2.39,5.182,7.662]) {
    box(p.frame,x,.062,-.493,.415,.089,.382);
    box(p.frame,x,.505,-.493,.086,.899,.089);
    box(p.black,x,.92,-.493,.085,.085,.507);
  }
  box(p.brass,5.012,.269,-.513,5.297,.037,.058);
  for (const x of [2.66,3.824,4.998,6.191,7.36]) bistroChair(k,x,-1.113,pi,false,true);
  porcelainCup(k,4.889,1.077,-.512,.953,true);
  takeaway(k,2.721,1.077,-.443);
  folio(k,6.203,1.077,-.501,-.173);
  for (const x of [3.29,5.119,6.91]) hangingLamp(k,x,-.519,2.065,ceiling);
  // Leather banquette on the right, near the order pickup.
  box(p.walnut,7.687,.233,-4.032,.833,.431,3.956);
  box(p.black,7.666,.084,-4.031,.848,.131,3.998);
  for (let i=0;i<6;i++) {
    const z = -2.392-i*.653;
    k.box(p.leather,7.654,.463,z,.75,.148,.646,.042);
    k.box(p.leather,7.953,.923,z,.181,.969,.646,0,-.139);
    for (const d of both) k.ball(p.walnut,7.846,.993,z+d*.136,.022,.027,.027,6);
  }
  box(p.walnut,8.036,1.418,-4.028,.214,.092,3.953);
  for (const [j,z] of [-2.647,-4.031,-5.416].entries()) {
    smallTable(k,6.808,z);
    bistroChair(k,6.149,z,right+(j===1 ? -.114 : .063));
    if (j===1) porcelainCup(k,6.716,.769,z,.804);
    if (j===2) takeaway(k,6.836,.769,z-.044);
  }
  // Two pairs of low-backed lounge chairs by the timber screen.
  for (const [j,z] of [-2.018,-4.511].entries()) {
    armchair(k,-2.788,z,right-.1);
    armchair(k,-1.322,z,-right+.1);
    smallTable(k,-2.058,z);
    if (j===1) {
      porcelainCup(k,-2.103,.769,z+.108,.445,true);
      porcelainCup(k,-1.972,.769,z-.112,pi+.039);
    } else folio(k,-2.043,.769,z,.246);
  }
  // Adjustable brass reading lights over the two seating groups.
  for (const z of [-2.092,-4.537]) {
    box(p.brass,-3.312,1.89,z,.087,.252,.124);
    k.rod(p.brass,[-3.318,1.945,z],[-2.91,2.052,z],.025);
    k.rod(p.brass,[-2.91,2.052,z],[-2.91,1.915,z],.031);
    k.disc(p.linen,-2.91,1.786,z,.171,.279,.171,.709,20);
    k.disc(p.light,-2.91,1.643,z,.148,.013,.148,1,16);
  }
}

// A porcelain cup is open at the top. Two contour strips on the coffee
// surface form the petals of the poured milk, without alpha textures.
function porcelainCup(k:Kit,x:number,y:number,z:number,yaw:number,foam=false) {
  const {p,disc,turn,rod} = k;
  k.place(x,y,z,yaw,() => {
    turn(p.pale,0,0,0,[[.035,.003],[.084,.005],[.09,.011],[.088,.017],[.042,.011],[.008,.01]],1,16);
    disc(p.pale,0,.01,0,.037,.014,.037,1,12);
    turn(p.tile,0,.01,0,[[.031,.001],[.044,.016],[.051,.044],[.054,.083],[.049,.083],[.047,.06]],1,18);
    disc(p.crema,0,.087,0,.048,.004,.048,1,18);
    disc(p.dark,0,.089,0,.045,.002,.045,1,18);
    k.tube(p.tile,[[.047,.079,0],[.069,.076,0],[.073,.061,0],[.068,.043,0],[.044,.039,0]],.0058,8);
    if (foam) for (const side of both) {
      k.strip(p.pale,10,(t,inner) => {
        const v = side === 1 ? 1-t : t;
        const u = (inner ? .0006 : .0014) + (inner ? .007 : .026)*Math.sin(pi*v);
        return [side*u+.004,.09098,(v-.5)*.067];
      });
    }
    rod(p.steel,[-.035,.018,.054],[.065,.023,.066],.004,.002,false);
    k.ball(p.steel,-.039,.018,.052,.015,.003,.009,6);
  });
}
function takeaway(k:Kit,x:number,y:number,z:number) {
  const {p,disc} = k;
  disc(p.pale,x,y+.068,z,.03,.136,.03,1.376,14);
  disc(p.green,x,y+.071,z,.0359,.065,.0359,1.125,14);
  disc(p.black,x,y+.136,z,.044,.009,.044,.976,14);
  disc(p.black,x,y+.145,z,.037,.012,.037,.964,14);
  k.box(p.brass,x,y+.066,z+.039,.018,.022,.004,0,.872);
}
function folio(k:Kit,x:number,y:number,z:number,yaw:number) {
  const {p,box} = k;
  k.place(x,y,z,yaw,() => {
    box(p.walnut,0,.013,0,.286,.025,.208);
    box(p.plaster,.005,.024,0,.267,.018,.191);
    box(p.green,.003,.036,0,.281,.006,.205);
    box(p.brass,.088,.04,0,.014,.003,.206);
    box(p.brass,-.043,.04,.042,.055,.003,.013);
    box(p.frame,.175,.009,0,.012,.017,.151);
    box(p.brass,.175,.009,-.062,.014,.019,.025);
  });
}

// Clip the diagonal ivory-tile grid to an exact rectangle. The existing
// mortar backing shows through the 4 mm recesses between adjacent tiles.
function diamonds(k:Kit,x:number,y:number,z:number,w:number,h:number) {
  const points:number[] = [], edge=.187, inset=.003;
  const clip = (polygon:Plan,axis:0|1,sign:1|-1,bound:number) => {
    const kept: Plan = [];
    for (let i=0;i<polygon.length;i++) {
      const a=polygon[i],b=polygon[(i+1)%polygon.length];
      const d = a[axis]*sign-bound, e = b[axis]*sign-bound;
      if (d<=0) kept.push(a);
      if ((d<0&&e>0)||(d>0&&e<0)) {
        const f = d/(d-e);
        kept.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])]);
      }
    }
    return kept;
  };
  for (let row=-1;row<h/edge+1;row++) for (let i=-1;i<w/(edge*2)+1;i++) {
    const u = -.5*w+(i*2+(row&1))*edge+.072, v = -.5*h+row*edge+.032, r = edge-inset;
    let poly:Plan = [[u-r,v],[u,v-r],[u+r,v],[u,v+r]];
    for (const sign of both) {
      poly = clip(poly,0,sign,w/2);
      poly = clip(poly,1,sign,h/2);
    }
    for (let j=2;j<poly.length;j++) for (const p of [poly[0],poly[j-1],poly[j]]) points.push(p[0],p[1],0);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(points.length/3*2),2));
  g.computeVertexNormals();
  k.add(k.p.tile,g,x,y,z);
}

function counter(k:Kit) {
  const {p,box,slab} = k;
  // Stepped back wall and the doorway to the enclosed staff bay.
  box(p.walnut,5.995,1.557,-10.424,4.359,3.111,.211);
  box(p.walnut,3.874,1.558,-11.531,.166,3.118,2.379);
  box(p.dark,5.987,2.113,-10.294,4.308,2.057,.058);
  diamonds(k,5.987,1.747,-10.258,4.315,1.36);
  box(p.frame,2.967,1.213,-12.648,1.394,2.404,.075);
  box(p.oak,2.971,1.163,-12.605,1.295,2.272,.041);
  box(p.black,3.446,1.086,-12.562,.044,.276,.044);
  box(p.pale,3.388,1.121,-12.527,.161,.022,.031);
  // The honey-coloured wrap uses one rounded corner for both lengths.
  const cap:Plan = [[1.57,-11.968],[2.603,-11.968],[2.603,-7.88],[8.035,-7.88],
    [8.035,-6.829],[1.687,-6.829],[1.628,-6.845],[1.586,-6.888],[1.57,-6.945]];
  slab(p.oak,cap,.966,.098);
  slab(p.maple,cap,1.062,.037);
  box(p.walnut,4.861,.532,-7.419,6.123,.901,.777);
  box(p.walnut,2.161,.531,-9.86,.732,.901,4.051);
  box(p.black,4.861,.083,-7.458,6.075,.132,.69);
  box(p.black,2.187,.082,-9.86,.648,.132,4.049);
  for (let i=0;i<10;i++) {
    const x=2.108+i*.612;
    box(i<4 ? p.oak : p.maple,x,.556,-7.016,.606,.803,.051);
    box(p.walnut,x,.786,-6.987,.598,.01,.018);
    if (i<4||i===9) continue;
    box(p.frame,x,.897,-6.914,.049,.162,.172);
    k.rod(p.black,[x,.819,-6.981],[x,.966,-6.862],.043,.041,false);
  }
  for (let j=0;j<8;j++) {
    const z = -7.378-j*.594;
    box(p.oak,1.768,.548,z,.063,.778,.583);
    box(p.walnut,1.731,.791,z,.01,.012,.581);
  }
  box(p.brass,1.724,.551,-7.025,.058,.824,.053);
  box(p.brass,4.834,.153,-6.979,6.066,.028,.023);
  box(p.diode,4.836,.953,-6.913,6.003,.015,.029);
  box(p.diode,1.699,.953,-9.414,.023,.015,4.603);
  // Under-bar refrigerators, recessed vent plinth and stainless work top.
  box(p.black,5.955,.541,-9.858,4.248,1.046,.737);
  box(p.steel,5.955,1.064,-9.824,4.272,.079,.853);
  for (let j=0;j<6;j++) {
    const x=4.243+j*.681;
    box(p.frame,x,.577,-9.463,.651,.848,.061);
    box(p.steel,x,.904,-9.419,.411,.028,.035);
    for (let n=0;n<4;n++) box(p.black,x,.23+n*.044,-9.429,.526,.018,.026);
  }
  // Open wall shelves with coffee pouches and stacks of cups.
  box(p.walnut,5.984,2.735,-10.275,4.346,.937,.149);
  for (const y of [2.356,2.741,3.096]) {
    box(p.oak,5.984,y,-10.095,4.338,.058,.385);
    box(p.light,5.998,y-.033,-9.934,4.264,.016,.021);
  }
  for (const x of [3.85,5.264,6.746,8.109]) box(p.oak,x,2.736,-10.079,.068,.789,.394);
  for (let j=0;j<8;j++) {
    const x=4.033+j*.513;
    pouch(k,x,2.77,-10.022,j);
    if (j%2===1) pouch(k,x+.171,2.77,-10.026,j+2);
    for (let m=0;m<2;m++) {
      k.disc(m ? p.tile : p.green,x+.129*m,2.487,-10.034,.052,.17,.052,1.042,10);
      k.disc(p.brass,x+.129*m,2.583,-10.034,.055,.024,.055,1,10);
    }
  }
  // A pendant row over the tills, two stools at the short tasting ledge.
  for (const z of [-7.436,-8.951,-10.585]) hangingLamp(k,1.993,z,2.244);
  for (const x of [5.008,6.035]) bistroChair(k,x,-6.42,0,false,true);
  for (let j=0;j<3;j++) poster(k,4.437+j*.914,2.393,-9.384,j);
}
function pouch(k:Kit,x:number,y:number,z:number,i:number) {
  const {p,box} = k;
  const m = [p.plaster,p.dark,p.green,p.berry][i%4];
  k.place(x,y,z,0,() => {
    box(m,0,.104,0,.147,.207,.085);
    box(m,0,.222,.021,.146,.051,.037,-.62);
    box(p.brass,0,.244,.008,.144,.019,.016);
    box(p.tile,0,.123,.046,.093,.096,.009);
    k.motif([p.green,p.crema,p.berry][i%3],0,.138,.053,.05,.05);
    box(p.walnut,0,.092,.053,.065,.007,.005);
  });
}

function poster(k:Kit,x:number,y:number,z:number,i:number) {
  const {p,box,print,motif} = k;
  k.place(x,y,z,0,() => {
    for (const s of both) box(p.black,s*.314,.578,0,.014,.338,.013);
    box(p.black,0,0,0,.893,.997,.092);
    box(p.ivory,0,0,.049,.844,.941,.021);
    print(p.dark,['TEA','LATTE','BREW'][i],0,.354,.064,.404,.073);
    box(p.brass,0,.273,.065,.486,.011,.005);
    // Original illustrations in the three lightboxes.
    if (i===0) {
      motif(p.leaf,.124,.108,.068,.131,.276,.524);
      motif(p.green,-.093,.17,.069,.234,.083,-.424);
      motif(p.walnut,0,-.158,.072,.501,.101);
      motif(p.crema,0,-.022,.074,.421,.223);
      motif(p.tile,0,.037,.077,.444,.172);
      motif(p.berry,0,.038,.079,.357,.104);
    } else if (i===1) {
      motif(p.plaster,.168,-.028,.069,.192,.194);
      motif(p.ivory,.168,-.028,.071,.121,.115);
      box(p.oak,0,-.023,.074,.288,.329,.004);
      motif(p.oak,0,-.185,.076,.293,.084);
      motif(p.dark,0,.133,.077,.299,.118);
      motif(p.pale,0,.15,.078,.242,.078);
      box(p.green,0,-.051,.078,.291,.113,.006);
      motif(p.tile,.013,-.05,.083,.064,.064);
    } else {
      motif(p.dark,0,-.095,.069,.422,.264);
      box(p.dark,0,.016,.071,.211,.176,.004);
      box(p.tile,0,.13,.073,.457,.088,.004);
      box(p.walnut,0,.067,.076,.352,.029,.004);
      motif(p.crema,0,.17,.08,.456,.083);
    }
    for (const j of [0,1]) box(p.walnut,0,-.335-j*.048,.073,.438-j*.159,.018,.006);
  });
}

function espresso(k:Kit,x:number,z:number,yaw:number) {
  const {p,box,disc} = k;
  k.place(x,1.099,z,yaw,() => {
    k.box(p.frame,0,.047,0,.776,.087,.488,.022);
    box(p.steel,0,.101,.092,.714,.049,.262);
    for (let j=-8;j<=8;j++) box(p.black,j*.039,.126,.111,.013,.006,.186);
    box(p.black,0,.268,-.157,.754,.408,.166);
    k.box(p.steel,0,.435,-.011,.854,.207,.466,.029);
    box(p.black,0,.414,.218,.794,.119,.027);
    for (const s of both) {
      box(p.frame,s*.377,.253,-.048,.064,.386,.236);
      disc(p.frame,s*.166,.307,.101,.071,.093,.071,1.226,12);
      disc(p.steel,s*.166,.264,.101,.056,.023,.056,1,12);
      k.rod(p.black,[s*.17,.275,.139],[s*.232,.253,.283],.026);
      k.rod(p.steel,[s*.17,.251,.121],[s*.17,.226,.121],.013);
      k.tube(p.steel,[[s*.334,.357,.157],[s*.331,.295,.216],[s*.329,.214,.206],[s*.304,.157,.164]],.009,7);
      box(p.cool,s*.16,.416,.236,.166,.063,.012);
      for (let j=-1;j<=1;j++) box(p.pale,s*.16+j*.038,.415,.245,.019,.017,.005);
      disc(p.frame,s*.215,.548,-.036,.117,.039,.117,1,14);
      disc(p.dark,s*.215,.673,-.036,.093,.212,.093,1.213,14);
      disc(p.black,s*.215,.793,-.036,.12,.036,.12,1,14);
      for (let i=0;i<5;i++) k.ball(p.oak,s*.215+.091*Math.sin(i*2.4),.63+i*.025,
        -.032+.091*Math.cos(i*2.4),.014,.009,.012,6,.413,i);
    }
    disc(p.tile,-.167,.17,.107,.036,.082,.036,1.2,12);
    disc(p.dark,-.167,.209,.107,.04,.008,.04,1,12);
    k.motif(p.brass,0,.416,.236,.068,.068);
  });
}

function pumps(k:Kit,x:number,z:number) {
  const {p,box,disc} = k;
  k.place(x,1.099,z,0,() => {
    box(p.frame,0,.023,0,.567,.046,.185);
    for (let j=0;j<4;j++) {
      const u = (j-1.5)*.133;
      const m = [p.crema,p.dark,p.berry,p.oak][j];
      k.turn(m,u,.046,0,[[.051,0],[.052,.186],[.045,.211],[.021,.234],[.021,.263]],1,12);
      disc(p.pale,u,.174,0,.0528,.127,.0528,1,12);
      k.motif(m,u,.188,.054,.056,.067);
      box(p.black,u,.147,.054,.046,.008,.003);
      disc(p.black,u,.316,0,.026,.03,.026,1,12);
      disc(p.tile,u,.359,0,.009,.069,.009,1,8);
      box(p.tile,u,.396,.042,.029,.021,.108);
      box(p.tile,u,.383,.091,.026,.023,.019);
    }
  });
}

function pourOver(k:Kit,x:number,z:number) {
  const {p,box,disc} = k;
  k.place(x,1.099,z,0,() => {
    box(p.walnut,0,.024,0,.788,.048,.335);
    for (const side of both) {
      const u = side*.184;
      box(p.steel,u,.062,.019,.239,.027,.211);
      box(p.black,u,.079,.087,.163,.015,.055);
      box(p.cool,u,.088,.087,.092,.005,.039);
      // Low, slightly tapered server, handle and a ceramic fluted dripper.
      k.turn(p.dark,u,.079,-.021,[[.071,0],[.073,.047],[.061,.104],[.042,.139],[.044,.148]],1,16);
      disc(p.brass,u,.232,-.021,.054,.014,.054,1,12);
      k.tube(p.frame,[[u+.044,.211,-.021],[u+.094,.221,-.021],[u+.104,.164,-.021],[u+.068,.121,-.021]],.009,7);
      disc(p.brass,u,.306,-.021,.099,.021,.099,1,16);
      disc(p.tile,u,.387,-.021,.033,.139,.033,3.175,20);
      disc(p.dark,u,.459,-.021,.088,.008,.088,1,20);
      for (let j=0;j<9;j++) {
        const a=j*pi*2/9;
        k.rod(p.pale,[u+.035*Math.cos(a),.324,-.021+.035*Math.sin(a)],
          [u+.099*Math.cos(a),.441,-.021+.099*Math.sin(a)],.009,.01,false);
      }
      box(p.brass,u,.302,-.101,.041,.031,.106);
    }
    for (const side of both) box(p.brass,.318*side,.179,-.124,.029,.269,.04);
    box(p.brass,0,.3,-.125,.67,.032,.046);
  });
}

function kettle(k:Kit,x:number,z:number) {
  const {p,disc} = k;
  k.place(x,1.099,z,-.253,() => {
    disc(p.frame,0,.017,0,.111,.034,.111,1,18);
    k.turn(p.steel,0,.034,0,[[.093,0],[.101,.038],[.09,.129],[.072,.169],[.072,.191]],1,20);
    disc(p.frame,0,.227,0,.074,.016,.074,.872,18);
    disc(p.walnut,0,.247,0,.021,.031,.021,1,12);
    k.tube(p.steel,[[-.089,.089,0],[-.146,.112,0],[-.189,.232,0],[-.242,.227,0]],.012,12);
    k.tube(p.walnut,[[.071,.202,0],[.142,.212,0],[.154,.17,0],[.146,.082,0],[.093,.077,0]],.016,12);
  });
}

function croissant(k:Kit,x:number,y:number,z:number,roll:number) {
  // A bent, tapered laminated roll. Change the radius at each ridge.
  k.place(x,y,z,roll,() => {
    const g = new THREE.PlaneGeometry(1,1,14,8),v = g.getAttribute('position');
    for (let i=0;i<v.count;i++) {
      const t = v.getX(i)+.5,a = (t-.5)*2.564,b = v.getY(i)*pi*2;
      const radius = .008+.028*Math.sin(pi*t)*(i%15%2 ? 1 : .861);
      const h = .089+radius*Math.cos(b);
      v.setXYZ(i,h*Math.sin(a),.028+radius*Math.sin(b),h*Math.cos(a)-.047);
    }
    g.computeVertexNormals();k.add(k.p.crema,g);
    for (const side of both) k.ball(k.p.oak,.085*side,.029,-.022,.011,.01,.009,6);
  });
}

function pastry(k:Kit) {
  const {p,box,disc} = k;
  k.place(2.064,1.099,-10.486,right,() => {
    box(p.black,0,.058,0,2.241,.116,.714);
    box(p.walnut,0,.793,0,2.215,.077,.722);
    for (const s of both) {
      box(p.frame,s*1.078,.445,.324,.029,.696,.036);
      box(p.frame,s*1.078,.445,-.315,.031,.699,.04);
      k.place(s*1.079,.436,0,s*right,() => k.pane(0,0,0,.657,.664));
    }
    k.pane(0,.437,.331,2.158,.641);
    for (let j=0;j<3;j++) {
      const y=.133+j*.218;
      box(p.steel,0,y,0,2.149,.023,.617);
      box(p.diode,0,y-.02,.267,2.097,.013,.033);
      for (let i=0;i<6;i++) {
        const u = (i-2.5)*.343;
        for (const s of both) {
          const z = s*.13;
          disc(p.tile,u,y+.023,z,.115,.02,.104,1.03,10);
          if (j===0 && i<3 || j===2 && i===5) {
            croissant(k,u,y+.04,z,.141*s);
          } else if ((i+j)%2===0) {
            box(p.oak,u,y+.047,z,.136,.029,.132);
            box(p.plaster,u,y+.089,z,.127,.059,.126);
            box(p.dark,u,y+.123,z,.131,.014,.124);
            k.ball(p.berry,u+.021,y+.144,z-.014,.022,.019,.02,6);
          } else {
            disc(p.walnut,u,y+.061,z,.047,.065,.047,1.22,10);
            k.ball(j===1 ? p.dark : p.crema,u,y+.096,z,.063,.045,.062,8);
          }
        }
        box(p.pale,u,y+.034,.271,.14,.065,.018,-.215);
        box(p.green,u,y+.042,.284,.093,.009,.005,-.215);
        box(p.walnut,u,y+.026,.283,.054,.008,.005,-.215);
      }
    }
  });
}
function coffeeEquipment(k:Kit) {
  const {p,box,disc} = k;
  espresso(k,2.092,-7.643,right);
  espresso(k,4.475,-9.829,0);
  pumps(k,6.675,-7.714);
  pumps(k,5.461,-9.683);
  kettle(k,4.874,-7.461);
  pourOver(k,4.193,-7.447);
  pastry(k);
  // Shallow clear worktop guard and stacked syrup and tumbler supplies.
  for (const x of [3.75,6.394]) box(p.brass,x,1.256,-7.133,.019,.31,.024);
  k.pane(5.072,1.286,-7.136,2.656,.233);
  box(p.brass,5.072,1.41,-7.134,2.663,.013,.019);
  porcelainCup(k,5.213,1.099,-6.989,.156,true);
  porcelainCup(k,5.844,1.099,-6.993,pi+.23,true);
  takeaway(k,7.011,1.099,-7.164);
  takeaway(k,7.305,1.099,-7.187);
  for (let j=0;j<3;j++) {
    const x = 3.128+j*.141;
    disc(p.black,x,1.192,-7.565,.064,.187,.064,1,12);
    disc(p.tile,x,1.351,-7.565,.048,.268,.048,1.093,12);
    for (let n=0;n<6;n++) disc(p.steel,x,1.368+n*.025,-7.565,.061,.007,.061,1,12);
  }
  for (let j=0;j<4;j++) {
    const x = 6.106+j*.501;
    box(p.black,x,1.138,-9.703,.438,.069,.376);
    box(p.steel,x,1.353,-9.823,.031,.412,.077);
    disc(p.dark,x,1.625,-9.749,.142,.357,.142,.891,14);
    disc(p.steel,x,1.812,-9.749,.142,.04,.142,1,14);
    box(p.brass,x,1.485,-9.598,.027,.062,.102);
    box(p.tile,x,1.637,-9.603,.154,.118,.015);
    k.motif(j===1 ? p.berry : p.green,x,1.641,-9.593,.056,.057);
  }
  // The angled cup dispensers beside the till are recessed into a rail.
  k.place(1.903,1.099,-8.652,right,() => {
    box(p.walnut,0,.067,-.092,1.091,.131,.288);
    for (let i=0;i<3;i++) {
      const x = -.398+i*.151;
      const tube = new THREE.CylinderGeometry(.062,.059,.338,12).rotateX(-.669);
      k.add(p.frame,tube,x,.212,-.083);
      const rim = new THREE.CylinderGeometry(.063,.06,.011,12).rotateX(-.669);
      k.add(p.steel,rim,x,.347,-.19);
    }
    box(p.black,.197,.036,.092,.355,.065,.264);
    box(p.frame,.196,.141,.071,.056,.158,.085);
    box(p.black,.192,.26,.066,.314,.23,.047,-.364);
    box(p.cool,.192,.263,.093,.28,.195,.022,-.364);
    box(p.pale,.192,.288,.103,.184,.034,.019,-.364);
    box(p.black,.412,.102,.106,.098,.176,.207,-.394);
    box(p.green,.412,.16,.19,.065,.076,.027,-.394);
    box(p.green,-.243,.136,.189,.208,.271,.042,-.122);
    box(p.tile,-.243,.139,.213,.175,.231,.013,-.122);
    k.motif(p.green,-.243,.166,.226,.088,.088);
    box(p.brass,-.243,.088,.226,.115,.021,.006);
  });
}

// Wall display behind the side queue. Keep the approach to the service door clear.
function retail(k: Kit) {
  const { p, box } = k;
  box(p.walnut, -.39, 1.22, -12.609, 2.212, 2.406, .1);
  for (const x of [-1.477, .697]) box(p.brass, x, 1.22, -12.443, .036, 2.406, .311);
  for (let i = 0; i < 4; ++i) {
    const y = .509 + .456 * i;
    box(p.oak, -.39, y, -12.416, 2.174, .035, .329);
    box(p.light, -.39, y - .023, -12.301, 2.084, .009, .009);
    for (let j = 0; j < 9; ++j) pouch(k, -1.349 + j * .234, y + .018, -12.373, i + Math.floor(j / 3));
  }
}
