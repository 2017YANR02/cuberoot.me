import { DoubleSide } from 'three';
import {
  between, block, front, length, localFace, panel, planPoint, wordmark,
  type Face, type Point,
} from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// North Bund AIA Grand Theatre, 889 East Daming Road. The three public
// levels occupy the low volume south of the separate 180 m office tower.
// https://www.openstreetmap.org/way/1352843192
// https://whlyj.sh.gov.cn/gqfc/20231007/eaaa1433ab974faead05066d76fa93ef.html
// Envelope, planted roof, raised stage house and canted loading end:
// https://www.thepaper.cn/newsDetail_forward_23889428
// https://m.thepaper.cn/baijiahao_23674638
// Southwest entrance and two different layers of night lighting:
// https://wenhui.whb.cn/zhuzhan/hsttupian/20231026/546147.html
// Foyer sections and the continuous vertical shell turning into a soffit:
// https://www.gooood.cn/aia-grand-theatre-interior-design-by-hpp-architects.htm
// Dimensions below are estimates from the 84.72 m frontage and the glass
// grid. The source's blanket 12 m height misses the fly tower entirely.
export const bankM02: ShanghaiSite = {
  key: 'bankM02',
  ways: [1352843192],
  build(lots, material, font) {
    const { g, outline, finish, group } = block('North Bund AIA Grand Theatre', [183.25,-1.65], lots, material);
    const survey = outline(1352843192);
    const theta = Math.atan2(survey[3][1]-survey[4][1],survey[3][0]-survey[4][0]);
    const south = localFace(0,0,theta);
    const point = (u: number, d: number) => planPoint(south,u,d);
    const [nw,ne,e,se,sw] = survey;
    const ground = -1.002 - g.group.position.y;
    const floor = .118, head = 4.045, pitch = 1.951, rake = 16.76, deck = 23.124;
    const both = [-1,1] as const;
    const ink = new Members(g,finish('Graphite curtain wall sections',0x1d3039,.43,.298,.071));
    const body = new Members(g,finish('Petrol blue glass backing',0x375963,.38,.225,.119));
    const clear = new Members(g,architecturalGlass(finish('Structural low iron glass',0x85b7cc,.16,.12,.012)));
    const steel = new Members(g,finish('Silver blade edges and soffits',0xabb9bd,.42,.353,.165));
    const wash = new Members(g,outlineLight(finish('Blue reflected spill',0x368ec4,.048,.46,.81)));
    wash.material.opacity = .358;
    const blue = new Members(g,finish('Ice blue linear luminaires',0x80d5fe,.17,.28,1.58));
    const honey = new Members(g,finish('Warm fluted auditorium shell',0xffbc60,.126,.41,1.43));
    const gold = new Members(g,finish('Champagne acoustic fins',0xc3813c,.34,.416,.617));
    const white = new Members(g,finish('Opal lettering and pearl lights',0xfff1ce,.107,.36,2.16));
    const sedum = new Members(g,finish('Extensive green roof',0x82924f,.033,.81,.055));
    const all = [ink,body,clear,steel,wash,blue,honey,gold,white,sedum];
    const box = (f: Face, m: Members, u: number, y: number, d: number, w: number, h: number, z: number) =>
      panel(g,f,[w,h,z],[u,y,d],m.material);
    const via = (a: Vec3, b: Vec3, t: number): Vec3 => [
      a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t,
    ];

    // The OSM west edge is a single chord. The plaza photographs show
    // a nine-bay Dantu Road return and a distinct five-bay diagonal door.
    const west = point(-54.44,-13.76);
    const rim = [nw,between(nw,ne,.783),ne,e,se,between(se,sw,.256),sw,west];
    const heights = [25.91,36.917,28.92,29.13,29.42,37.14,28.78,26.216];
    const bays = [20,6,5,7,6,18,5,9];
    const edge = (i: number, y: number): Point => {
      const p = rim[i];
      if (i<2 || i>4 || y>=rake) return p;
      const shift = (rake-y)*.492;
      return [p[0]-Math.cos(theta)*shift,p[1]-Math.sin(theta)*shift];
    };
    const base = rim.map((_,i)=>edge(i,floor));
    g.extrude({points:base},ground,floor-ground,steel.material);
    const roof = rim.map((_,i)=>edge(i,deck));
    g.extrude({points:roof},deck-.551,.551,ink.material);

    // The mullions follow the rake of the eastern loading elevation.
    // Each transom terminates at the sloping parapet, never above it.
    for (let i=0;i<rim.length;i++) {
      const j = (i+1)%rim.length;
      const a = heights[i], b = heights[j], count = bays[i];
      const f = front(rim[i],rim[j]);
      const vec = f(0,0,1), origin = f(0,0);
      function pos(t: number, y: number, d = 0): Vec3 {
        const [x,z] = between(edge(i,y),edge(j,y),t);
        return [x+d*(vec[0]-origin[0]),y,z+d*(vec[2]-origin[2])];
      }
      function skin(m: Members, t: number, u: number, low: number, h: number, k: number, d: number) {
        m.quad(pos(t,low,d),pos(t,h,d),pos(u,k,d),pos(u,low,d));
      }
      for (const [lo,hi] of [[floor,rake],[rake,deck-.151]]) {
        skin(clear,0,1,lo,hi,hi,0);
        if (i<5) skin(body,0,1,lo,hi,hi,-.447);
        if (i===5) skin(body,0,.514,lo,hi,hi,-.447);
        if (i===7) skin(body,.775,1,lo,hi,hi,-.447);
      }
      skin(body,0,1,deck-.155,a,b,-.027);
      steel.strut(pos(0,a),pos(1,b),.146,4,.267);
      ink.strut(pos(0,floor),pos(0,rake),.215);
      ink.strut(pos(0,rake),pos(0,a),.215);
      for (let k=1;k<count;k++) {
        const t = k/count;
        const h = a+(b-a)*t;
        ink.strut(pos(t,floor,-.069),pos(t,rake,-.069),.102,4,.193);
        ink.strut(pos(t,rake,-.069),pos(t,h,-.069),.102,4,.193);
        if (k%3===0 && i!==6) {
          ink.strut(pos(t,floor,-.293),pos(t,rake,-.293),.338);
          ink.strut(pos(t,rake,-.293),pos(t,deck,-.293),.338);
        }
      }
      for (let n=0;n<18;n++) {
        const y = head + n*pitch;
        if (y>=Math.max(a,b)-.176) break;
        const from = y>a-.14 ? (y+.14-a)/(b-a) : 0;
        const to = y>b-.14 ? (a-y-.14)/(a-b) : 1;
        if (to<=from) continue;
        ink.strut(pos(from,y,.071),pos(to,y,.071),.281,4,n===0 ? .245 : .143);
        if (i===6 && y<deck) continue;
        const lit = i>=4 || y>deck || i===3;
        const m = lit ? blue : steel;
        const h = lit ? .172 : .071;
        // The narrow ice-white blade sits on the exposed section nose.
        m.strut(pos(from,y,.205),pos(to,y,.205),.07,4,h);
        // A second, night-only wash is wide enough to survive a distant
        // river view, without thickening the metal on the daylight wall.
        if (lit) {
          const start = a<y+.381 ? (y+.381-a)/(b-a) : from;
          const stop = b<y+.381 ? (a-y-.381)/(a-b) : to;
          if (start<stop) skin(wash,start,stop,y-.395,y+.381,y+.381,.029);
        }
      }
    }

    const entry = front(sw,west);
    const doorway = length(sw,west)/5;
    // Lobby glazing reads through the exterior. The staggered returns of
    // the house stop the sky showing through gaps between the galleries.
    const house = [point(-50,-41),point(26,-40),point(27,-4),
      point(-19,-4),point(-22,-12),point(-39,-29),point(-50,-31)];
    g.extrude({points:house},floor-.017,deck-floor-.498,body.material);
    for (const x of [-2,-1,0,1,2]) {
      const u = x*doorway;
      box(entry,ink,u,head-.18,-.63,doorway-.022,.297,1.326);
      for (const s of both) {
        box(entry,steel,u+s*(doorway*.456),2.029,-.168,.137,3.882,.481);
        box(entry,steel,u+s*.073,1.331,-.044,.054,.646,.108);
      }
      box(entry,steel,u,1.986,-.141,.096,3.778,.269);
      box(entry,ink,u,2.878,-.04,doorway-.193,.087,.186);
      box(entry,steel,u,floor+.038,-.153,doorway-.111,.107,.347);
      box(entry,white,u,head-.333,-.789,1.786,.053,.102);
    }
    // Two low banks of exits interrupt the long, otherwise uninterrupted
    // street elevation. Keep them under the first horizontal member.
    for (const x of [-4.98,17.091]) {
      box(south,ink,x,1.992,-.376,7.814,3.751,.175);
      for (let i=-2;i<=2;i++) {
        const u = x+i*1.505;
        box(south,body,u,1.837,-.261,1.391,3.337,.099);
        box(south,steel,u,1.344,-.195,.061,.747,.078);
      }
      for (const u of [-3.811,3.811]) box(south,steel,x+u,2.046,-.195,.138,3.914,.467);
      box(south,steel,x,3.789,-.075,7.894,.187,.607);
      box(south,honey,x,3.683,.013,7.507,.049,.088);
    }
    // White channel letters are held on two rails inside the glass.
    for (const y of [18.18,18.979]) {
      box(entry,ink,0,y,-.164,doorway*3.032,.082,.147);
    }
    wordmark(g,entry,font,'北外滩友邦大剧院',[0,18.586,-.117],10.534,1.152,white.material,
      {depth:.133,weight:0,curveSegments:2,spacing:.065});
    for (const s of both) {
      const column = s*1.5*doorway;
      ink.strut(entry(column,floor,-1.111),entry(column,deck-.451,-1.111),.572,8);
      ink.strut(entry(column,18.328,-1.111),entry(2.49*doorway*s,22.378,-.119),.221);
      ink.strut(entry(column,18.502,-1.111),entry(column,18.502,-.081),.204);
      steel.strut(entry(column-.202,head,-.921),entry(column-.202,deck-.511,-.921),.092);
    }

    // The same pleated surface rises through all three levels and folds
    // back over the audience. Depth follows the local profile normal so
    // that ribs still have a reveal where the wall becomes the ceiling.
    const section: Point[] = [
      [floor-.014,-16.92],[3.384,-16.93],[4.216,-16.691],[4.812,-15.823],
      [5.39,-14.582],[6.406,-13.949],[8.1,-13.638],[11.942,-12.862],
      [14.67,-13.015],[18.868,-13.512],[20.31,-13.247],[21.43,-12.283],
      [22.016,-10.611],[22.206,-7.794],[22.212,-2.527],
    ];
    const fins = 56, span = 31.36;
    function rib(k: number, i: number, relief = 0): Vec3 {
      const u = span*(k/fins-.5);
      const [h,d] = section[i];
      const [h0,d0] = section[Math.max(0,i-1)];
      const [h1,d1] = section[Math.min(section.length-1,i+1)];
      const scale = relief/Math.hypot(h1-h0,d1-d0);
      const bend = .271*Math.sin(h*.491+u*.649)+.162*Math.cos(u*.348-h*.39);
      const rise = .86*(u/15.68)**2;
      const x = u+.327*Math.sin(h*.616+u*.239);
      const turn = Math.max(0,Math.abs(u)-8.427)*1.166;
      const ceiling = i<11 ? 0 : Math.max(0,(d+13.247)/10.72);
      return entry(x,h+scale*(d1-d0),d-scale*(h1-h0)+bend+rise-turn*ceiling);
    }
    for (let k=0;k<fins;k++) {
      for (let i=0;i<section.length-1;i++) {
        const a = rib(k,i), b = rib(k,i+1), c = rib(k+.73,i+1), d = rib(k+.73,i);
        const e = rib(k+.84,i,.322), f = rib(k+.84,i+1,.322);
        honey.quad(d,c,b,a);
        gold.quad(e,f,c,d);
        gold.quad(rib(k+1,i),rib(k+1,i+1),f,e);
      }
      if (k%2===0 && k>4 && k<fins-4) {
        // Pin lights follow the last sweep. Each cone meets its own rib.
        for (const t of [.17,.435,.681,.915]) {
          const p = via(rib(k+.31,13),rib(k+.31,14),t);
          const [x,y,z] = p;
          const apex: Vec3 = [x,y-.126,z];
          const a: Vec3 = [x-.09,y+.028,z-.068], b: Vec3 = [x+.093,y+.028,z-.068];
          const c: Vec3 = [x,y+.028,z+.101];
          white.triangle(a,b,apex);
          white.triangle(b,c,apex);
          white.triangle(c,a,apex);
        }
      }
    }

    // Galleries and paired inclined runs are visible in the two long
    // glazed returns. Their roof-facing ends tuck into the opaque house.
    function gallery(f: Face, start: number, span: number) {
      for (const t of [.069,.44,.923]) {
        const x = start+span*t;
        ink.strut(f(x,floor-.032,-6.872),f(x,deck-.481,-6.872),.552,8);
      }
      for (const level of [7.793,14.972]) {
        const x = start + span/2;
        box(f,steel,x,level-.268,-4.081,span,.538,6.951);
        box(f,steel,x,level+.917,-.845,span,.099,.146);
        clear.quad(f(start+span,level,-.862),f(start+span,level+.967,-.862),
          f(start,level+.967,-.862),f(start,level,-.862));
        for (let i=0;i<5;i++) {
          steel.strut(f(start+i*span/4,level-.036,-.859),f(start+i*span/4,level+.973,-.859),.071);
        }
        honey.strut(f(start,level-.357,-.58),f(start+span,level-.357,-.58),.144,4,.077);
      }
      const to = start+1.412, from = to-11.793;
      for (const d of [-3.641,-5.163]) {
        const low = f(from,floor-.044,d), high = f(to,7.624,d);
        ink.strut(low,high,1.43,4,.634);
        for (const s of both) {
          const z = d+.702*s;
          clear.quad(f(from,1.379,z),f(from,.337,z),f(to,7.815,z),f(to,8.743,z));
          steel.strut(f(from,.281,z),f(to,7.822,z),.162);
          ink.strut(f(from,1.354,z),f(to,8.71,z),.11);
          honey.strut(f(from,.872,z),f(to,8.153,z),.068);
        }
      }
    }
    gallery(south,-22.18,23.313);
    const westWall = front(west,nw);
    const upWest: Face = (x,h,d=0)=>westWall(-x,h,d);
    gallery(upWest,.34,14.815);

    // The high point of the stage roof is offset towards Gongping Road.
    // These two pitches meet above the fly tower. The western half of
    // the theatre carries a much lower planted terrace and plant screen.
    const ridge = (s: number) => 18.94 + 1.431*s;
    function fly(t: number, s: number): Vec3 {
      const x = t<0 ? ridge(s)+t*21.48 : ridge(s)+t*19.52;
      const y = 36.886+.166*s+(t<0 ? t*2.597 : -t*7.432);
      return south(x,y,-42.431+41.578*s);
    }
    for (const t of [-1,0]) {
      steel.quad(fly(t,1),fly(t+1,1),fly(t+1,0),fly(t,0));
      for (const s of [0,1]) {
        const a = fly(t,s), b = fly(t+1,s);
        const baseA: Vec3 = [a[0],deck-.04,a[2]], baseB: Vec3 = [b[0],deck-.04,b[2]];
        const wall = s===1 ? body : ink;
        if (s===1) wall.quad(baseB,b,a,baseA);
        else wall.quad(baseA,a,b,baseB);
      }
      for (let i=1;i<16;i++) {
        const u = t+i/16;
        ink.strut(fly(u,0),fly(u,1),.116,4,.13);
      }
    }
    for (const t of both) {
      const a = fly(t,0), b = fly(t,1);
      const p: Vec3 = [a[0],deck-.05,a[2]], q: Vec3 = [b[0],deck-.05,b[2]];
      if (t<0) ink.quad(q,b,a,p);
      else body.quad(p,a,b,q);
      for (let i=1;i<8;i++) steel.strut(fly(0,i/8),fly(t,i/8),.178,4,.183);
    }
    // Recessed rectangular collector field within the two pitched skins.
    // The perimeter is left bare metal, as in the completion aerial.
    function collector(t: number, s: number): Vec3 {
      const p = fly(t,s);
      p[1]+=.047;
      return p;
    }
    for (const side of both) {
      for (let j=0;j<13;j++) {
        const t = side*j/16;
        for (let i=0;i<13;i++) {
          const s = .102+i*.061;
          const a = t+side*.002, b = t+side*.061;
          const m = (i+j)%4===2 ? ink : body;
          const left = Math.min(a,b), right = Math.max(a,b);
          m.quad(collector(left,s+.058),collector(right,s+.058),collector(right,s),collector(left,s));
        }
      }
    }
    const turf = [point(-56.425,-46.062),point(-3.13,-44.249),point(-1.544,-1.211),
      point(-41.897,-1.219),point(-53.055,-14.076)];
    g.extrude({points:turf},deck-.018,.252,sedum.material);
    const garden = deck+.234;
    const screen = (theta: number, y: number) => south(-21.345-21.1*Math.sin(theta),y,-23.571+17.88*Math.cos(theta));
    for (let i=0;i<48;i++) {
      const a = Math.PI*i/48, b = Math.PI*(i+1)/48;
      ink.strut(screen(a,garden-.044),screen(a,garden+3.314),.138);
      for (const y of [garden+.116,garden+3.279]) ink.strut(screen(a,y),screen(b,y),.116);
      for (let j=0;j<4;j++) {
        const h = garden+.12+j*.793;
        ink.quad(screen(a,h),screen(a,h+.652),screen(b,h+.652),screen(b,h));
      }
    }
    ink.strut(screen(Math.PI,garden-.044),screen(Math.PI,garden+3.314),.138);
    for (const u of [-31.6,-20.608,-9.683]) {
      for (const d of [-32.76,-22.96,-13.16]) {
        box(south,steel,u,garden+.013,d,9.586,.107,9.483);
        box(south,sedum,u,garden+.079,d,9.317,.062,9.226);
      }
    }
    for (const d of [-24.1,-18.53]) {
      box(south,steel,-36.748,garden+1.204,d,4.127,2.52,4.903);
      box(south,ink,-36.748,garden+2.456,d,3.63,.153,4.421);
      for (let i=-3;i<=3;i++) box(south,steel,-36.748,garden+2.547,d+.587*i,3.713,.119,.096);
    }
    box(south,ink,-17.48,garden+.632,-6.17,21.287,1.31,4.143);
    for (let i=-5;i<=5;i++) {
      box(south,body,-17.48+i*1.899,garden+1.359,-6.17,1.834,.187,4.04);
    }
    body.material.side = DoubleSide;
    for (const m of all) m.flush();
    return group();
  },
};
