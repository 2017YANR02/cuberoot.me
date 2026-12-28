import { between, block, front, length, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// Jiyang No. 2 Estate. The top T in the inset of the No. 35 filing has
// six floors and an entry at the east shoulder. Its own number is unclear.
// https://www.openstreetmap.org/way/862247064
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/44/351356.html
// The other T blocks in the district show the single white south dormer,
// two enclosed end balconies, large blank returns and dark red roof valleys.
// https://i.ifeng.com/c/8WMU9AtDG52
// https://news.xinmin.cn/2022/09/24/32236750.html
// https://m.fang.com/xiaoqu/sh/1210756368.html
// Floor spacing follows No. 35. Aperture sizes and fittings are estimates.
const way = 862247064;
const grade = .77, pitch = 2.8, floors = 6;
const ceiling = grade + pitch*floors, eave = ceiling + .575;

// Keep the slight taper of the stem and the unequal ends of the crossbar.
// Dimension each facade from the left jamb as seen from the street.
function facade(a: Point, b: Point) {
  const w = length(a,b), f = front(a,b);
  const pt = (u: number, y: number, d = 0) => f(u-w/2,y,d);
  function pane(m: Members, l: number, r: number, y: number, h: number, d = 0, cell = 0, row = 0, n = 1) {
    m.quad(pt(r,y,d),pt(r,h,d),pt(l,h,d),pt(l,y,d),cell+n,row,cell,row+1);
  }
  function box(m: Members, l: number, r: number, y: number, h: number, back: number, out: number) {
    solid(m,pt,[(l+r)/2,(h+y)/2,(out+back)/2],[r-l,h-y,out-back]);
  }
  function jambs(m: Members, l: number, r: number, y: number, h: number, d: number) {
    m.quad(pt(l,y,d),pt(l,h,d),pt(l,h),pt(l,y));
    m.quad(pt(r,y),pt(r,h),pt(r,h,d),pt(r,y,d));
    m.quad(pt(l,y,d),pt(l,y),pt(r,y),pt(r,y,d));
    m.quad(pt(l,h),pt(l,h,d),pt(r,h,d),pt(r,h));
  }
  return {w,pt,pane,box,jambs};
}
type Elevation = ReturnType<typeof facade>;
type Bay = [left: number, right: number, panes: number, balcony?: boolean];

export const bankY08: ShanghaiSite = {
  key: 'bankY08', ways: [way],
  build(lots,material) {
    const {g,outline,finish,group} = block('Jiyang No. 2 south T block',[-2177,9074],lots,material);
    const plan = outline(way);
    const [nw,ne,earE,neckE,se,sw,neckW,earW] = plan;
    const wall = new Members(g,exteriorFinish(finish('Cream render',0xe4dfd0,.018,.82,.028),'dash'));
    const clay = new Members(g,finish('Russet render',0xa65945,.017,.78,.036));
    const tile = new Members(g,exteriorFinish(finish('Red roof pantiles',0x963d2d,.057,.64,.022),'tile'));
    const edge = new Members(g,finish('Painted eaves',0xf0ede1,.074,.58,.051));
    const frame = new Members(g,finish('Aluminium joinery',0xc7c7bd,.364,.361,.033));
    const iron = new Members(g,finish('Dark bronze screens',0x504b47,.237,.539,.019));
    const glass = new Members(g,curtain(finish('Enclosed balcony panes',0x526374,.278,.237,.004),'apartment'));
    const warm = new Members(g,finish('Warm indoor light',0xffd59c,.044,.535,.574));
    const cool = new Members(g,finish('Cool indoor light',0xcfdee9,.046,.568,.425));
    const north = facade(nw,ne), south = facade(se,sw);
    const east = facade(neckE,se), west = facade(sw,neckW);
    const wingE = facade(earE,neckE), wingW = facade(neckW,earW);
    const endE = facade(ne,earE), endW = facade(earW,nw);

    // Shallow laundry poles are supported by two triangular steel brackets.
    function drying(e: Elevation, l: number, r: number, y: number, reach: number) {
      const {pt} = e;
      for (const u of [l+.06,r-.06]) {
        iron.strut(pt(u,y-.36,-.034),pt(u,y,reach-.12),.034);
        frame.strut(pt(u,y,-.051),pt(u,y,reach),.037);
      }
      for (const d of [reach*.61,reach]) frame.strut(pt(l,y,d),pt(r,y,d),.034);
    }

    // Projecting cages on some lower balconies. The end bars return into
    // the jambs and a narrow shelf at the bottom catches the front rods.
    function guard(e: Elevation, l: number, r: number, y: number, top: number) {
      const {pt,pane} = e;
      const count = Math.ceil((r-l)/.175);
      for (const h of [y+.038,y+.324,top-.046]) {
        iron.chain([pt(l,h),pt(l,h,.364),pt(r,h,.364),pt(r,h)],.038);
      }
      for (let k = 0; k <= count; k++) {
        const x = l+(r-l)*k/count;
        pane(iron,x-.013,x+.013,y+.027,top-.025,.361);
      }
      for (const x of [l,r]) {
        frame.strut(pt(x,y+.032,.183),pt(x,top-.046,.183),.028);
      }
    }

    // A room is cut through the wall to a rear pane. Lids, side reveals,
    // sliding sashes and a second rail in front of the glass stay separate.
    function room(e: Elevation, bay: Bay, i: number, id: number, paint: Members) {
      const [l,r,n,balcony] = bay;
      const {pane,box,pt} = e;
      const floor = grade+i*pitch, base = floor+(balcony ? .907 : 1.021);
      const top = floor+(balcony ? 2.545 : 2.374);
      const h = Math.imul(id*117+i*233,0x45d9f3b);
      const mix = Math.imul(h^(h>>>16),0x45d9f3b)>>>0;
      const d = balcony ? (mix%6 === 0 ? -.53 : -.207) : -.138;
      pane(paint,l,r,floor,base);
      pane(paint,l,r,top,floor+pitch);
      e.jambs(edge,l,r,base,top,d);
      pane(glass,l,r,base,top,d,id*6,i,n);
      const s = (r-l)/n, chosen = Math.floor(mix/17)%n;
      const u = l+chosen*s;
      if (mix%19 < (balcony ? 6 : 4)) {
        const width = s*(.65+.063*(mix%5));
        const lamp = mix%7 < 2 ? cool : warm;
        pane(lamp,u+.054,u+width,base+.1+.06*(mix%4),top-.093,d+.013);
        if (n >= 3 && mix%3 !== 1) {
          const next = chosen === n-1 ? u-s : u+s;
          pane(lamp,next+.062,next+s-.068,base+.416,top-.131,d+.014);
        }
      }
      if (mix%4 !== 0) {
        const curtainWidth = s*(.135+.061*(mix%6));
        const a = mix%2 ? u+s-curtainWidth : u;
        for (let j = 0; j < 3; j++) {
          const x = a+curtainWidth*j/3;
          const front = d+(j%2 ? .032 : .017), back = d+(j%2 ? .017 : .032);
          const cloth = mix%3 ? frame : iron;
          cloth.quad(pt(x,base+.057,front),pt(x+curtainWidth/3,base+.057,back),
            pt(x+curtainWidth/3,top-.051,back),pt(x,top-.051,front));
        }
      }
      const sash = mix%5 === 1 ? iron : frame;
      for (let k = 0; k <= n; k++) {
        const x = l+k*s;
        if (balcony && k > 0 && k < n) {
          box(sash,x-.029,x+.029,base,top,d-.01,d+.071);
        } else {
          pane(sash,Math.max(l,x-.026),Math.min(r,x+.026),base,top,d+.048);
        }
      }
      pane(sash,l,r,top-.068,top,d+.043);
      pane(sash,l,r,base,base+.067,d+.043);
      if (balcony || mix%4 === 0) pane(sash,l,r,top-.386,top-.335,d+.051);
      if (balcony) {
        box(edge,l-.047,r+.047,base-.104,base+.016,-.069,.118);
        box(wall,l-.035,r+.035,top-.032,top+.089,-.049,.066);
        if (i === 1 && (id === 4 || id === 16 || id === 13)) guard(e,l,r,base,top);
        else if (mix%3 === 0 && i > 0) drying(e,l+.17,r-.17,base+.163,.69+.107*(mix%4));
      } else {
        pane(frame,l-.042,r+.042,base-.069,base+.012,.035);
      }
      if (i === 0 || (balcony && d < -.3)) {
        const length = r-l;
        const bars = Math.ceil(length/.25);
        const head = i === 0 ? top-.059 : base+.417;
        for (let k = 1; k < bars; k++) {
          const x = l+k*length/bars;
          pane(iron,x-.016,x+.016,base,head,.062);
        }
        pane(iron,l,r,head-.058,head,.069);
        pane(iron,l,r,base+.096,base+.146,.069);
      }
    }

    function face(e: Elevation, bays: Bay[], seed: number, stop = e.w) {
      const {pane} = e;
      for (let i = 0; i < floors; i++) {
        const paint = i < 2 ? clay : wall;
        const y = grade+i*pitch;
        let x = 0;
        bays.forEach((bay,j) => {
          pane(paint,x,bay[0],y,y+pitch);
          room(e,bay,i,seed+j,paint);
          x = bay[1];
        });
        pane(paint,x,stop,y,y+pitch);
      }
    }

    // Two broad glazed fronts under the dormer and a shorter return on
    // either side of the recessed shoulders. The west end faces the river.
    g.extrude({points:plan},-.62,grade+.62,iron.material);
    face(south,[[.67,4.91,4,true],[5.17,south.w-.67,4,true]],4);
    face(wingW,[[.152,wingW.w-.144,3,true]],10);
    face(wingE,[[.19,wingE.w-.171,3,true]],13);
    face(endW,[[endW.w-1.79,endW.w-.157,2,true]],16);
    face(endE,[[.149,1.91,2,true]],19);
    face(west,[[1.38,2.62,2],[6.37,7.49,2]],23);
    face(east,[[1.19,2.38,2],[4.02,5.08,2]],27,6.01);
    face(north,[[1.02,2.71,2],[4.736,6.342,2],[9.634,11.27,2],[13.25,14.93,2]],33);

    // The stair meets the lane at the eastern inside corner. Its landings
    // interrupt the regular window rows at half-floor height.
    const m = (6.01+east.w)/2;
    east.pane(clay,6.01,m-.84,grade,ceiling);
    east.pane(clay,m+.84,east.w,grade,ceiling);
    const door = grade+2.315;
    east.jambs(edge,m-.84,m+.84,grade+.035,door,-.345);
    east.pane(iron,m-.84,m+.84,grade+.035,door,-.345);
    for (const u of [m-.747,m+.053]) {
      east.pane(glass,u,u+.69,grade+.49,door-.25,-.297,301,0);
      east.box(frame,u+.093,u+.145,grade+.94,grade+1.405,-.317,-.224);
    }
    east.box(iron,m-1.137,m+1.137,door+.137,door+.256,-.041,1.199);
    east.box(edge,m-1.18,m+1.18,door+.239,door+.364,-.055,1.245);
    east.box(warm,m-.44,m+.44,door+.101,door+.138,.28,.427);
    east.box(iron,m-1.08,m+1.08,-.47,grade+.034,-.32,.82);
    east.box(frame,m-1.17,m+1.17,-.47,grade-.126,.81,1.16);
    east.box(iron,m-1.427,m-1.27,grade+1.624,grade+1.912,-.023,.086);
    east.box(warm,m-1.411,m-1.286,grade+1.649,grade+1.894,.082,.15);
    for (const side of [-1,1]) {
      const x = m+side*1.015;
      iron.strut(east.pt(x,door-.422),east.pt(x,door+.14,.924),.044);
      east.box(edge,x-.104,x+.104,grade,door+.184,-.057,.098);
    }
    east.pane(warm,m-.679,m+.679,door-.19,door-.064,-.3);
    for (let j = 0; j <= 10; j++) {
      const x = m-.71+j*.142;
      east.pane(iron,x-.018,x+.018,grade+.51,door-.207,-.268);
    }
    let from = door;
    for (let i = 0; i < 5; i++) {
      const y = grade+(i+1)*pitch+.584;
      east.pane(clay,m-.84,m+.84,from,y);
      east.jambs(edge,m-.84,m+.84,y,y+1.143,-.172);
      east.pane(glass,m-.84,m+.84,y,y+1.143,-.172,303,i,3);
      if (i%3 === 1) east.pane(warm,m-.77,m+.77,y+.311,y+1.05,-.151);
      for (const x of [m-.31,m+.31]) east.pane(frame,x-.037,x+.037,y,y+1.143,-.122);
      east.box(edge,m-.9,m+.9,y-.083,y+.05,-.078,.132);
      from = y+1.143;
    }
    east.pane(clay,m-.84,m+.84,from,ceiling);

    function condenser(e: Elevation, x: number, y: number) {
      const {box,pane,pt} = e;
      box(frame,x-.415,x+.415,y,y+.58,.066,.441);
      pane(iron,x-.358,x+.201,y+.053,y+.525,.454);
      for (let j = 0; j < 6; j++) {
        const h = y+.11+j*.064;
        pane(frame,x-.353,x+.199,h,h+.025,.469);
      }
      for (const u of [x-.31,x+.31]) iron.strut(pt(u,y-.024),pt(u,y-.024,.463),.061);
      iron.strut(pt(x+.382,y+.211,.268),pt(x+.539,y+.344,.031),.063);
      const ring = (j: number, radius: number) =>
        pt(x-.079+radius*Math.cos(j*Math.PI/6),y+.288+radius*Math.sin(j*Math.PI/6),.487);
      for (let j = 0; j < 12; j++) {
        frame.quad(ring(j,.216),ring(j+1,.216),ring(j+1,.193),ring(j,.193));
      }
      pane(frame,x+.268,x+.363,y+.353,y+.401,.452);
    }
    for (let i = 0; i < floors; i++) {
      const y = grade+pitch*i;
      if (i !== 2) condenser(west,3.153,y+.701);
      if (i%2 === 1) condenser(endW,3.16,y+.974);
      if (i !== 0 && i !== 4) condenser(east,3.07,y+.792);
      if (i !== 1) condenser(north,3.438,y+1.069);
      if (i%3) condenser(north,12.371,y+.551);
      if (i === 1 || i === 4) drying(west,6.25,7.61,y+1.137,.776);
    }
    function condensate(e: Elevation, x: number, lo: number, hi: number) {
      const run = x+.539;
      frame.strut(e.pt(run,grade+.097,.046),e.pt(run,grade+pitch*hi+1.435,.046),.051,6);
      for (const i of [lo,hi]) {
        const y = grade+pitch*i+.504;
        e.box(iron,run-.052,run+.052,y,y+.055,.002,.079);
      }
    }
    condensate(west,3.153,0,5);
    condensate(endW,3.16,1,5);
    condensate(east,3.07,0,5);
    condensate(north,3.438,0,5);
    condensate(north,12.371,1,5);
    const drain = (e: Elevation, x: number) => {
      const {pt} = e;
      frame.chain([pt(x,eave-.167,.345),pt(x,eave-.582,.092),
        pt(x,grade+.213,.092),pt(x,grade+.074,.264)],.094,6);
      for (const i of [1,3,5]) {
        const h = grade+pitch*i;
        e.box(iron,x-.077,x+.077,h,h+.056,0,.158);
      }
    };
    drain(endW,.426);
    drain(endE,endE.w-.395);
    drain(west,west.w-.364);
    drain(east,.328);
    drain(north,north.w*.52);
    // Repaired render has shallow horizontal control joints on the
    // nearly blank flanks. A flashing strip ties each bay into its sill.
    for (const side of [endW,endE,west,east,north,south,wingE,wingW]) {
      for (let j = 1; j < floors; j++) {
        const y = grade+pitch*j;
        const end = side === east ? 6.01 : side.w;
        side.pane(frame,0,end,y-.024,y+.019,.024);
      }
      side.box(edge,0,side.w,ceiling+.048,ceiling+.137,-.066,.171);
    }

    // Extend all eight eaves by the same perpendicular distance. Both
    // re-entrant corners meet one Y-shaped ridge in two lined valleys.
    const edges = plan.map((a,i): Point => {
      const b = plan[(i+1)%plan.length], w = length(a,b);
      return [(b[1]-a[1])/w,(a[0]-b[0])/w];
    });
    const rim = plan.map(([x,z],i): Point => {
      const a = edges[(i+edges.length-1)%edges.length], b = edges[i];
      const k = .385/(1+a[0]*b[0]+a[1]*b[1]);
      return [x+(a[0]+b[0])*k,z+(a[1]+b[1])*k];
    });
    g.extrude({points:plan},ceiling,.247,wall.material);
    g.extrude({points:rim},ceiling+.247,eave-ceiling-.247,edge.material);
    const cap = rim.map(([x,z]): Vec3 => [x,eave,z]);
    const [a,b,c,d,e,f,g0,h] = cap;
    const ridge = eave+1.916;
    const p = north.pt(north.w-2.56,ridge,-2.897);
    const r = north.pt(2.65,ridge,-2.897);
    const centre = between(neckW,neckE,.5);
    const t = (centre[0]-p[0])/(r[0]-p[0]);
    const q: Vec3 = [centre[0],ridge,p[2]+(r[2]-p[2])*t];
    const s = south.pt(south.w/2,ridge,-3.321);
    tile.quad(a,p,r,b);
    tile.triangle(b,r,c);
    tile.quad(c,r,q,d);
    tile.quad(d,q,s,e);
    tile.triangle(e,s,f);
    tile.quad(f,s,q,g0);
    tile.quad(g0,q,p,h);
    tile.triangle(h,p,a);
    // Slightly proud collars cover the joints between the curved ridge
    // tiles. Keep the darker valley flashing flush with the roof.
    function ridgeTiles(start: Vec3, end: Vec3) {
      tile.strut(start,end,.147,6);
      const dx = end[0]-start[0], dy = end[1]-start[1], dz = end[2]-start[2];
      const count = Math.ceil(Math.hypot(dx,dy,dz)/.625);
      const at = (t: number): Vec3 => [start[0]+t*dx,start[1]+t*dy,start[2]+t*dz];
      for (let j = 1; j < count; j++) clay.strut(at(j/count),at((j+.136)/count),.171,6);
    }
    for (const [start,end] of [[a,p],[p,h],[b,r],[r,c],[e,s],[s,f],[p,r],[q,s]]) ridgeTiles(start,end);
    iron.chain([d,q,g0],.079);
    tile.chain(cap,.104,6,true);

    // Small gabled vent facing south, set into the hip above the two
    // banks of balcony glazing. The cheek walls die into the tile plane.
    const mid = south.w/2;
    const vent = (x: number, h: number, depth: number) => south.pt(mid+x,eave+h,depth);
    const gable = .949, peak = 1.489;
    south.box(edge,mid-.802,mid+.802,eave+.12,eave+gable,-2.437,-.452);
    edge.triangle(vent(-.802,gable,-.452),vent(.802,gable,-.452),vent(0,peak,-.452));
    south.pane(iron,mid-.32,mid+.32,eave+.597,eave+.889,-.435);
    for (let j = 0; j < 3; j++) {
      const y = eave+.626+.09*j;
      south.pane(frame,mid-.298,mid+.298,y,y+.029,-.414);
    }
    const roofEdge = (x: number, depth: number) => vent(x,x ? gable-.039 : peak+.019,depth);
    for (const k of [-.903,.903]) {
      const ll = Math.min(0,k), rr = Math.max(0,k);
      tile.quad(roofEdge(ll,-.287),roofEdge(rr,-.287),roofEdge(rr,-2.789),roofEdge(ll,-2.789));
      edge.strut(roofEdge(k,-.302),roofEdge(0,-.302),.108);
    }
    for (const member of [wall,clay,tile,edge,frame,iron,glass,warm,cool]) member.flush();
    return group();
  },
};
