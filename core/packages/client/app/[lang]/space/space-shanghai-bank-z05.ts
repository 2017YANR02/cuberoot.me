import { block, front, length, panel, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Jiyang No. 1 Village, the straight southern slab above the Chuanyang River.
// https://www.openstreetmap.org/way/862247318 in residential way 1431116171.
// Pudong Planning and Natural Resources Bureau, June 2026. The site plan
// locates Nos. 21 to 18 from west to east and shows the single-storey
// riverside additions. Use the existing section, not the proposed lift.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235/903bfaf49dfa461a802645f2ffaf0f6e.pdf
// Esri World Imagery 121.479303 E 31.166048 N shows four pairs of dormers.
// https://www.fang.com/xiaoqu/sh-1210764776/ (neighbourhood photos 1, 3, 13)
// https://m.fang.com/zf/sh/1_56145628.html (six floors in this estate)
// Use the two-tone finish from the proposal and estate photos for the
// existing landing windows. Loggia conversions and services are inferred.
const way = 862247318;
const ground = .35, pitch = 2.8, eave = ground + 6*pitch, ridge = 19.4;

export const bankZ05: ShanghaiSite = {
  key: 'bankZ05',
  ways: [way],
  build(lots, material) {
    const { g, finish, group, outline } = block('Jiyang Lane 170 Xiying Road Nos 18 to 21', [-1884,9724], lots, material);
    const plan = outline(way);
    const [nw,,se,sw] = plan;
    const half = length(sw,se)/2, annex = 2.78, depth = length(nw,sw)-annex, unit = half/2;
    const edge = front(se,sw);
    const south: Face = (u,y,v = 0) => edge(u,y,v-annex);
    // The survey's corner rounding is about 5 mm. Keep the walls and hips
    // square to the river edge, and retain the original surveyed plinth.
    const north: Face = (u,y,v = 0) => south(-u,y,-depth-v);
    const west: Face = (u,y,v = 0) => south(-half-v,y,u-depth/2);
    const east: Face = (u,y,v = 0) => south(half+v,y,-u-depth/2);
    const m = {
      plaster: new Members(g,exteriorFinish(finish('Cream stucco',0xe7d6a8,.016,.88,.074),'dash')),
      tile: new Members(g,exteriorFinish(finish('Red pantiles',0x9e4638,.037,.804,.065),'tile')),
      trim: new Members(g,finish('Ivory fascias and frames',0xf3eedc,.122,.581,.092)),
      concrete: new Members(g,finish('Weathered ledges',0xa4967e,.029,.862,.042)),
      oxide: new Members(g,exteriorFinish(finish('Oxide red lower storeys',0xae5749,.023,.875,.069),'dash')),
      dark: new Members(g,finish('Recessed rooms',0x33414b,.08,.622,.041)),
      amber: new Members(g,finish('Warm room light',0xf3b473,.048,.517,.78)),
      milk: new Members(g,finish('Linen room light',0xcbe1e7,.061,.512,.739)),
      glass: new Members(g,architecturalGlass(finish('Sliding sashes',0x849fae,.226,.177,.004))),
    };
    const box = (mat: Members,f: Face,x: number,y: number,z: number,w: number,h: number,d: number) =>
      panel(g,f,[w,h,d],[x,y,z],mat.material);
    const face = (mat: Members,f: Face,l: number,r: number,b: number,t: number,v = 0) =>
      mat.quad(f(r,b,v),f(r,t,v),f(l,t,v),f(l,b,v),0,0,r-l,t-b);
    const riser = (mat: Members,f: Face,x: number,b: number,t: number,from: number,to: number) =>
      mat.quad(f(x,b,from),f(x,t,from),f(x,t,to),f(x,b,to),0,0,Math.abs(to-from),t-b);
    const ledge = (mat: Members,f: Face,l: number,r: number,y: number,from: number,to: number) =>
      mat.quad(f(l,y,from),f(l,y,to),f(r,y,to),f(r,y,from),0,0,r-l,Math.abs(to-from));

    const change = ground+2*pitch;
    function painted(f: Face,l: number,r: number,b: number,t: number,v=0) {
      if (b < change-.001) face(m.oxide,f,l,r,b,Math.min(t,change),v);
      if (t > change+.001) face(m.plaster,f,l,r,Math.max(b,change),t,v);
    }
    function cheek(f: Face,x: number,a: number,b: number) {
      riser(m.oxide,f,x,ground,change,a,b);
      riser(m.plaster,f,x,change,eave,a,b);
    }
    g.extrude({points:plan},-.55,ground+.55,m.concrete.material);
    box(m.dark,south,0,(eave+ground)/2,-depth/2,half*2-2,eave-ground,depth-2.2);

    // A common dwelling key ties some windows together while letting kitchen
    // lights and partly closed blinds vary independently of the living room.
    function windowBay(f: Face,x: number,w: number,y: number,sill: number,head: number,v: number,
      panes: number,key: number,loggia = false) {
      const l = x-w/2, r = x+w/2, b = y+sill, t = y+head;
      const rear = v-(loggia ? 1.14 : .58), glass = v-(loggia ? .07 : .145);
      const code = ((key*271+13)*(key*13+17) % 1951) % 83;
      const light = code < 16 ? m.amber : code < 25 ? m.milk : m.dark;
      const frame = loggia && code%5 === 0 ? m.dark : m.trim;
      painted(f,l,r,y,b,v);
      painted(f,l,r,t,y+pitch,v);
      face(light,f,l,r,b,t,rear);
      riser(m.concrete,f,l,b,t,rear,v);
      riser(m.concrete,f,r,b,t,v,rear);
      ledge(m.concrete,f,l,r,b,rear,v+.08);
      ledge(m.concrete,f,l,r,t,v,rear);
      if (code%4 !== 1 && head-sill > 1) {
        const draw = w*(.12+(code%6)*.055);
        const left = code%2 === 0 ? l : r-draw;
        face(code%7 === 0 ? m.trim : m.dark,f,left,left+draw,b,t,rear+.17);
      }
      face(m.glass,f,l,r,b,t,glass);
      for (let k=1; k<panes; k++) {
        const u = l+w*k/panes;
        face(frame,f,u-.032,u+.032,b,t,glass+.033);
      }
      face(frame,f,l,r,b-.057,b+.025,v+.071);
      if (f===south || f===west || f===east) {
        face(frame,f,l,l+.047,b,t,glass+.031);
        face(frame,f,r-.047,r,b,t,glass+.031);
      }
      if (loggia) {
        face(frame,f,l,r,t-.31,t-.249,glass+.047);
        face(m.trim,f,l,r,y+.02,y+.135,v+.012);
        face(m.concrete,f,l,r,y+.135,y+.183,v+.01);
        if (code%3 === 1) {
          // Two outboard brackets carry a drying bar beyond the enclosure.
          for (const u of [l+.27,r-.27]) m.dark.strut(f(u,b+.11,v),f(u,b+.11,v+1.01),.037);
          m.dark.strut(f(l+.14,b+.124,v+.97),f(r-.14,b+.124,v+.97),.041);
        }
      }
      if (y===ground && w>1 && head-sill>1) {
        const count = Math.ceil(w/.206);
        for(let k=1; k<count; k++) {
          const u = l+w*k/count;
          face(m.dark,f,u-.015,u+.015,b,t,v+.032);
        }
        face(m.dark,f,l,r,b+.45,b+.49,v+.04);
      }
    }

    function condenser(f: Face,x: number,y: number) {
      box(m.trim,f,x,y,.205,.834,.526,.411);
      face(m.dark,f,x-.365,x+.176,y-.202,y+.202,.414);
      for (let n=-2; n<=2; n++) face(m.concrete,f,x-.36,x+.17,y+n*.071-.011,y+n*.071+.011,.424);
      face(m.dark,f,x+.218,x+.358,y+.091,y+.147,.42);
    }

    // The public section gives a 350 mm rise at each lane-side entrance.
    function entrance(x: number,i: number) {
      const b = ground, t = b+2.28, w = .947;
      painted(north,x-1.28,x-w,b,t);
      painted(north,x+w,x+1.28,b,t);
      painted(north,x-1.28,x+1.28,t,b+pitch);
      face(m.dark,north,x-w,x+w,b,t,-.407);
      riser(m.concrete,north,x-w,b,t,-.41,0);
      riser(m.concrete,north,x+w,b,t,0,-.41);
      for (const sign of [-1,1]) {
        const c=x+sign*.464;
        face(i===1 ? m.milk : m.amber,north,c-.352,c+.352,b+.77,t-.25,-.37);
        face(m.glass,north,c-.352,c+.352,b+.77,t-.25,-.353);
        for(const dx of [-.17,0,.17]) face(m.dark,north,c+dx-.019,c+dx+.019,b+.77,t-.25,-.331);
        box(m.trim,north,x+sign*1.096,b+1.15,.08,.22,2.3,.25);
      }
      box(m.concrete,north,x,t+.086,.56,2.734,.172,1.38);
      box(m.trim,north,x,t+.13,1.238,2.759,.162,.1);
      box(m.milk,north,x,t-.031,.485,.685,.087,.266);
      ledge(m.concrete,north,x-w,x+w,t,0,-.41);
      for(let k=0;k<3;k++) {
        const h = .79-k*ground/3;
        box(m.concrete,north,x,b-.79+h/2,.17+k*.34,2.31,h,.34);
      }
      for(const s of [-1,1]) {
        const u=x+s*1.014;
        m.trim.chain([north(u,b+.88,.127),north(u,b+.88,.25),
          north(u,b+.608,.936),north(u,.088,.936)],.049);
      }
    }

    // Each stair serves three flats. The six narrow casements facing the
    // lane come in three pairs, with the stair set east of the unit centre.
    for (let i=0; i<4; i++) {
      const x = (i-1.5)*unit;
      const stair = x-1.345;
      entrance(stair,i);
      for(let k=1;k<6;k++) windowBay(north,stair,2.56,ground+k*pitch,1.62,2.53,0,3,281+i*8+k);
      const rooms = [[-unit/2,-2.625],[-.065,3.47],[3.47,unit/2]];
      for(const [j,[lo,hi]] of rooms.entries()) {
        const c=x+(lo+hi)/2, off=j===2 ? .298 : 0;
        painted(north,x+lo,c-1.294,ground,eave,off);
        painted(north,c-.239,c+.239,ground,eave,off);
        painted(north,c+1.294,x+hi,ground,eave,off);
        if(off) {
          cheek(north,x+lo,off,0);
          cheek(north,x+hi,0,off);
        }
        for(let k=0;k<6;k++) {
          const y=ground+k*pitch;
          for(const s of [-1,1]) {
            const key=100+i*36+j*12+k+(s>0 ? 6 : 0);
            windowBay(north,c+s*.7665,1.055,y,.862,2.436,off,2,key);
          }
          for(const h of [.815,2.459]) face(m.concrete,north,x+lo,x+hi,y+h,y+h+.045,off+.024);
          if (j!==2 && (k*11+i*3+j)%5 < 2) condenser(north,c+.83,y+.425);
        }
      }
      const pipe=stair-1.479;
      m.trim.chain([north(pipe,.143,.239),north(pipe,.275,.085),north(pipe,eave-.52,.085),
        north(pipe,eave-.179,.729)],.104,6);
    }

    // The survey shows a one-storey riverside apron, with the central part
    // of each upper floor set back between the two cantilevered balconies.
    // The sheds below are not a seventh row of apartment windows.
    for(let i=0;i<4;i++) {
      const x=(i-1.5)*unit, out=.941, inner=3.326;
      const canopy = ground+pitch;
      for(const s of [-1,1]) {
        const strip = (a: number,b: number,v=0) =>
          painted(south,x+Math.min(a*s,b*s),x+Math.max(a*s,b*s),canopy,eave,v);
        strip(0,.641);
        strip(2.789,inner);
        strip(inner,3.666,out);
        strip(6.689,unit/2,out);
        const flank=x+s*inner;
        cheek(south,flank,s<0 ? 0 : out,s<0 ? out : 0);
        for(let k=1;k<6;k++) {
          const y=ground+k*pitch, key=12*i+(s>0 ? 6 : 0)+k;
          windowBay(south,x+s*5.1775,3.023,y,1.01,2.61,out,4+(key%3===2 ? 1 : 0),key,true);
          windowBay(south,x+s*1.715,2.148,y,.857,2.47,0,3,key%5===2 ? key : 71+key);
          if ((key*17+3)%13 < 5) condenser(south,x+s*2.183,y+.456);
        }
        m.trim.strut(south(flank-s*.168,canopy,.08),south(flank-s*.168,eave,.08),.106,6);
      }
      // The ground-level party walls vary in position along the river.
      const partitions = [[-2.06,2.59],[-.964,3.465],[-3.322,3.303],[-.403,3.138]][i];
      const joins=[-unit/2,...partitions,unit/2];
      for (let j=0;j<3;j++) {
        const l=x+joins[j], r=x+joins[j+1], u=(l+r)/2;
        const w=Math.min(2.56,r-l-1.24);
        const d=annex-.049;
        painted(south,l,u-w/2,ground,canopy,d);
        painted(south,u+w/2,r,ground,canopy,d);
        windowBay(south,u,w,ground,1.056,2.316,d,3,390+i*3+j);
        box(m.concrete,south,u,canopy-.092,annex/2,r-l-.019,.184,annex+.172);
        box(m.trim,south,u,canopy-.167,annex+.091,r-l-.015,.123,.108);
        box(m.concrete,south,l+.071,ground+1.296,d+.051,.132,2.592,.134);
      }
    }
    // Narrow side casements and a large blank rendered end wall are visible
    // along the river walk, especially when approaching from the west.
    for (const f of [west,east]) {
      const dx = depth/2, u = f===west ? -2.008 : 2.008;
      const outer = f===west ? 1 : -1;
      const side = (d: number) => outer*dx + d*outer;
      const a = side(0), b = side(annex-.049), c = side(.941);
      painted(f,Math.min(a,b),Math.max(a,b),ground,ground+pitch);
      painted(f,Math.min(a,c),Math.max(a,c),ground+pitch,eave);
      painted(f,-dx,u-.61,ground,eave);
      painted(f,u+.61,dx,ground,eave);
      for(let k=0;k<6;k++) {
        const y = ground+pitch*k;
        windowBay(f,u,1.22,y,.91,2.41,0,2,331+k+(f===east ? 8 : 0));
        face(m.concrete,f,-dx,dx,y+.007,y+.044,.007);
      }
      for(const s of [-1,1]) box(m.trim,f,s*(dx-.21),(ground+eave)/2,.029,.392,eave-ground,.071);
      const pipe=u+outer;
      m.trim.chain([f(pipe,.126,.237),f(pipe,.266,.078),f(pipe,eave,.078)],.105,6);
      box(m.trim,f,0,eave-.379,.052,dx*2,.139,.146);
    }

    // A low hipped reroofing with a short white gabled vent on each stair
    // axis. Each dormer's side and valley terminate on the main roof plane.
    const end = half+.325, over = 1.084, hip = 4.94, run = depth/2+over, rise = ridge-eave;
    const slope = (v: number) => eave+(over-v)*rise/run;
    function dormer(f: Face,x: number) {
      const v = -.356, bottom = slope(v), top = 18.564, apex = 19.195;
      const back = over-(top-eave)*run/rise, peak = over-(apex-eave)*run/rise;
      const l=x-1.032, r=x+1.032;
      face(m.trim,f,l,r,bottom,top,v);
      m.trim.triangle(f(r,top,v),f(x,apex,v),f(l,top,v));
      face(m.dark,f,x-.57,x+.57,bottom+.117,top-.07,v+.014);
      for(let k=0;k<6;k++) {
        const y = bottom+.182+k*.121;
        face(m.concrete,f,x-.575,x+.575,y,y+.049,v+.03);
      }
      for(const sign of [-1,1]) {
        const u=x+1.032*sign;
        const a=f(u,bottom,v), b=f(u,top,v), c=f(u,top,back);
        m.trim.triangle(a,sign<0 ? b : c,sign<0 ? c : b);
        const edge=f(u,top,v+.134), far=f(u,top,back), high=f(x,apex,peak), tip=f(x,apex,v+.134);
        if(sign>0) m.tile.quad(edge,far,high,tip);
        else m.tile.quad(tip,high,far,edge);
        m.trim.strut(edge,tip,.125);
      }
      m.trim.strut(f(l,bottom,v+.041),f(r,bottom,v+.041),.1);
    }
    for(const f of [north,south]) {
      m.tile.quad(f(end,eave,over),f(end-hip,ridge,-depth/2),f(hip-end,ridge,-depth/2),f(-end,eave,over));
      for(const s of [-1,1]) m.tile.strut(f(s*end,eave,over),f(s*(end-hip),ridge,-depth/2),.153,6);
      box(m.trim,f,0,eave-.13,(over-.11)/2,2*end,.26,over+.11);
      box(m.concrete,f,0,eave-.03,over,2*end,.114,.138);
      for(let i=0;i<4;i++) dormer(f,(i-1.5)*unit+(f===north ? -1.345 : 1.345));
    }
    for(const f of [west,east]) {
      m.tile.triangle(f(run,eave,.325),f(0,ridge,.325-hip),f(-run,eave,.325));
      box(m.trim,f,0,eave-.13,.154,depth-.22,.26,.342);
    }
    m.tile.strut(south(hip-end,ridge,-depth/2),south(end-hip,ridge,-depth/2),.184,8);
    for (const mat of Object.values(m)) mat.flush();
    return group();
  },
};
