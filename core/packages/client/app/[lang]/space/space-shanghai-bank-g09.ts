import { CatmullRomCurve3, DoubleSide, Mesh, Vector3 } from 'three';
import { block, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// ECADI's roof drainage diagram, aerials and SFAP's trackside photographs.
// https://www.thepaper.cn/newsDetail_forward_27463710
// https://www.chinasmcc.com/scg_js_gsxw/2024-03-01/Detail_235128.htm
// The 90 x 60 m ring and 15 m building height are published. The swept
// sections below are estimates in metres along the north edge of way 1341490851.
type Section = [noseX: number, noseZ: number, backX: number, backZ: number, level: number];
const publicStand: Section[] = [
  [-86.8,68.2,-68.5,68.2,10.6], [-86.7,45.5,-72,47,11.6],
  [-85,27.5,-71.8,33.2,13.4], [-78.8,16.3,-70.8,28.5,14],
  [-70.8,7.8,-68.8,27.5,14.4], [-61.5,4.8,-66,29.3,14.7],
  [-52.5,7.3,-60.5,36.8,14.8], [-44.5,13.8,-52.5,47,15],
  [-32.3,30.3,-41.3,56.8,15], [-24.3,36,-27.5,62.3,15],
  [-15.5,38.5,-10.3,64.3,15], [-6.3,37,8.5,60.3,15],
  [5,30.3,29.3,48.3,15], [20.5,19.5,42,34.8,15],
  [26.5,13,52.3,19.8,15], [30,3.3,56.5,7,15],
  [29.5,-5.3,55.8,-7.3,15], [25,-14.3,51.8,-18.8,15],
  [17.3,-24.3,44.5,-28.5,14.9], [11.5,-36.5,40.8,-34.8,14.8],
  [12,-44.3,41,-41.8,14.6], [17.8,-52,44,-44.5,14.4],
  [28,-56.5,52.5,-45.8,14.2], [52.5,-57.3,69,-45,13.8],
  [80.8,-57.3,91,-40.3,13.5], [106.8,-52.3,106.8,-33.5,13],
];
const vipStand: Section[] = [
  [-70.6,8.2,-71,5.8,13.6], [-60,5.6,-67.5,-7.8,13.8],
  [-51.3,7.6,-62,-21.3,13.9], [-37.3,.5,-51.5,-34.5,14],
  [-23.3,-6.8,-36.3,-46.8,14.1], [-8.5,-17.8,-16.3,-55.3,14.1],
  [1.5,-26.8,.8,-57.3,14], [12,-36.5,12,-56.5,13.8],
  [16,-49.2,21,-54.3,13.6],
];

// Long side of the sand arena is itself skewed relative to the site.
const tilt = 35 * Math.PI / 180, c = Math.cos(tilt), s = Math.sin(tilt);
const track = (x: number, z: number, y: number): Vec3 => [-7 + c*x + s*z, y, 5 - s*x + c*z];
const way = 1341490851;

export const bankG09: ShanghaiSite = {
  key: 'bankG09', ways: [way],
  build(lots, material) {
    const { g, finish, group, outline } = block('Shanghai Juss International Equestrian Center', [-2696,8553], lots, material);
    const line = (name: string, color: number, metal: number, rough: number, light: number) => {
      const m = finish(name, color, metal, rough, light);
      m.side = DoubleSide;
      return new Members(g, m);
    };
    const alloy = line('Silver saddle panels',0xbac4ce,.51,.37,.093);
    const pearl = line('Light roof folds and trusses',0xe5e6e3,.26,.41,.115);
    const dark = line('Steel ribs and seat risers',0x364151,.37,.48,.032);
    const glass = line('Sky boxes and concourse glazing',0x486470,.48,.21,.058);
    const stone = line('Red sandstone gallery',0xc27357,.04,.76,.114);
    const turf = line('Roof gardens',0x7f9648,.01,.82,.019);
    const sand = line('Fibre sand and pale paving',0xe3cfb3,.02,.88,.44);
    const amber = line('Gallery light and occupied bays',0xffcf96,.07,.44,.98);
    const lamp = line('Match lights and roof pixels',0xe0edff,.12,.36,3.4);
    const box = (m: Members, at: Vec3, w: number, h: number, d: number) => g.box([w,h,d],at,m.material);

    // A continuous S-shaped public canopy and the separate, lower lens over
    // the hospitality terrace. Keep the irregular open centre in plan.
    function roof(sections: Section[], vip: boolean) {
      const nose = new CatmullRomCurve3(sections.map(([x,z,,,y]) => new Vector3(x,y,z)));
      const back = new CatmullRomCurve3(sections.map(([,,x,z,y]) => new Vector3(x,y,z)));
      const n = (sections.length-1)*4;
      const at = (i: number, v: number, dy=0): Vec3 => {
        const p = nose.getPoint(i/n).lerp(back.getPoint(i/n),v);
        return [p.x, p.y - (vip ? .85 : 1.52)*v - .48*Math.sin(v*Math.PI) + dy, p.z];
      };
      const bands: [number,number,Members][] = vip
        ? [[0,.52,pearl],[.52,.83,alloy],[.83,1,pearl]]
        : [[0,.36,pearl],[.36,.535,alloy],[.535,.59,pearl],[.59,.603,dark],[.603,1,alloy]];
      for (let i=0; i<n; i++) {
        const sheet = (m: Members, a: number, b: number, h: number, k=h) =>
          m.quad(at(i,a,h),at(i,b,k),at(i+1,b,k),at(i+1,a,h));
        for (const [a,b,m] of bands) sheet(m,a,b,0);
        sheet(alloy,0,0,-.65,0);
        sheet(dark,1,1,0,-.65);
        sheet(dark,1,.5,-.65,-1.13);
        sheet(dark,.5,0,-1.13,-.65);
        // Recessed strips only in the outer skin. Thin point sources follow
        // the seams, becoming more widely spaced towards the two tails.
        for (const v of vip ? [.32,.5,.68,.86] : [.69,.82,.95]) {
          const h = .046, t = i + .5;
          lamp.quad(at(t-.055,v,h),at(t,v+.009,h),at(t+.055,v,h),at(t,v-.009,h));
        }
        // Each tail descends into a folded aluminium wall. The outer sill
        // sits above a narrow glazed entrance ribbon.
        if (!vip && (i<9 || i>=87)) {
          const k = i<9 ? i : n-i, l = i<9 ? k+1 : k-1;
          const foot = (j: number, d: number, h: number): Vec3 => {
            const [x,,z] = at(j,.23);
            return [x,h+d*.37,z];
          };
          const panel = (end: number) => foot(end,0,-.35);
          alloy.quad(at(i,0,-.13),at(i+1,0,-.13),foot(i+1,l,4.1),foot(i,k,4.1));
          glass.quad(foot(i,k,4.1),foot(i+1,l,4.1),panel(i+1),panel(i));
          amber.strut(foot(i,k,3.92),foot(i+1,l,3.92),.13);
          dark.strut(panel(i),foot(i,k,4.1),.29);
        }
        const rig = vip ? i>=6 && i<=25 : i>=24 && i<=75;
        if (!rig || i%2) continue;
        const spine = at(i,.58,-2.12);
        pearl.strut(at(i,0,-.55),spine,.19);
        pearl.strut(spine,at(i,.91,-.69),.22);
        for (const shift of [-.7,.7]) pearl.strut(spine,at(i+shift,.33,-.82),.13);
        // The folding floodlight racks are shown in their raised position.
        if (i%4) continue;
        const base = at(i,.12,-.08), top = at(i,.055,4.35);
        dark.strut(base,top,.29);
        dark.strut(at(i,.26,-.04),top,.17);
        const a = at(i-.49,.055,4.35), b = at(i+.49,.055,4.35);
        alloy.quad(at(i-.21,.12,-.04),at(i+.21,.12,-.04),b,a);
        dark.strut(a,b,.54,4,1.12);
        for (let j=0; j<4; j++) {
          const start = i-.45+j*.23;
          lamp.strut(at(start,.043,4.43),at(start+.176,.043,4.43),.38,4,.73);
        }
      }
      for (const i of [0,n]) {
        for (const [a,b] of bands) alloy.quad(at(i,a),at(i,b),at(i,b,-.65),at(i,a,-.65));
      }
    }
    roof(publicStand,false);
    roof(vipStand,true);

    // Rounded trackside concourse. Sloping, folded sandstone balcony fronts
    // project past the mullions. The inner ring frames the seats and boxes.
    const rim = (i: number, r: number, y: number): Vec3 => {
      const t = Math.PI*i/36, u = Math.cos(t), v = Math.sin(t);
      const k = Math.pow(Math.abs(u)**3.15 + Math.abs(v)**3.15, -1/3.15);
      return track((32+r)*k*u,(20+r)*k*v,y);
    };
    const folds: [number,number,Members][] = [
      [24.1,-.35,stone],[24.1,.52,stone],[23.5,.52,glass],[23.5,3.92,dark],
      [25.3,4.1,stone],[27,4.86,stone],[26.62,5.02,amber],[26.62,5.14,stone],
      [27.2,5.27,stone],[25.8,5.91,sand],[23.5,5.91,glass],[23.5,8.57,dark],
      [26.1,8.72,stone],[26.8,9.44,amber],[26.8,9.53,stone],[25.8,10.21,stone],
      [23.8,10.21,glass],[23.8,12.57,dark],[19,12.57,glass],[19,5.36,dark],[19,.1,dark],
    ];
    const windowSeed = (i: number, j: number) => (i*17 + Math.floor(i/3)*13 + 11*j)%37;
    for (let i=0; i<72; i++) {
      for (let j=1; j<folds.length; j++) {
        const [r,y,m] = folds[j-1], [r2,y2] = folds[j];
        const seed = windowSeed(i,j), threshold = j===3 ? 11 : 6;
        const lit = m===glass && seed < threshold;
        if (!lit) {
          m.quad(rim(i,r,y),rim(i,r2,y2),rim(i+1,r2,y2),rim(i+1,r,y));
          continue;
        }
        // Cut a recess behind each occupied window. A ceiling light belongs
        // in the upper third of the room, leaving the rest of the pane dark.
        const depth = r===19 ? .56 : -.56;
        const lo = Math.min(y,y2), hi = Math.max(y,y2);
        const band = (k: Members, start: number, stop: number, a: number, b: number) =>
          k.quad(rim(i,r+start,a),rim(i,r+stop,b),rim(i+1,r+stop,b),rim(i+1,r+start,a));
        const head = hi - .24 - seed*.08;
        band(glass,depth,depth,lo,head-.34);
        band(amber,depth,depth,head-.34,head);
        band(dark,depth,depth,head,hi);
        band(pearl,0,depth,lo,lo);
        band(dark,0,depth,hi,hi);
        // Adjacent recesses share one jamb, including the wrap at bay zero.
        const jamb = (u: number) => dark.quad(rim(u,r,lo),rim(u,r,hi),rim(u,r+depth,hi),rim(u,r+depth,lo));
        jamb(i);
        if (windowSeed((i+1)%72,j)>=threshold) jamb(i+1);
      }
      dark.strut(rim(i,23.56,.36),rim(i,23.56,12.57),.18);
      if (i%2===0) {
        dark.strut(rim(i,19,5.36),rim(i,19,12.57),.23);
        pearl.strut(rim(i,20,12.5),rim(i,19,13.14),.37);
      }
    }
    const field: Plan = [[-45,-30],[45,-30],[45,30],[-45,30]].map(([u,v]) => {
      const [x,,z] = track(u,v,0);
      return [x,z];
    });
    g.extrude({points:field},-.4,.69,sand.material);
    const apron: Plan = Array.from({length:36},(_,i) => {
      const [x,,z] = rim(i*2,20,0);
      return [x,z];
    });
    g.extrude({points:apron},-.36,.57,dark.material);

    // Stagger the sightlines at the premium tables. Three banks of shorter,
    // more closely spaced seat treads face the other sides of the arena.
    for (let side=0; side<4; side++) {
      const vip = side===0, end = side%2===1, seats = end ? 4 : 6, rows = vip ? 6 : 10;
      const sign = side<2 ? 1 : -1, half = end ? 30 : 45;
      const p = (u: number, v: number, y: number) =>
        end ? track(sign*(45+v),u,y) : track(u,-sign*(30+v),y);
      dark.strut(p(-half,.17,.8),p(half,.17,.8),.38,4,1.06);
      pearl.strut(p(-half,.17,1.34),p(half,.17,1.34),.13);
      const step = vip ? 1.52 : .86, rise = vip ? .79 : .48;
      for (let i=0; i<seats; i++) {
        const a = (i/seats-.5)*(half*2-4), b = a + (half*2-4)/seats;
        for (let j=0; j<rows; j++) {
          const y = 1.31 + j*rise, v = .62 + j*step;
          dark.quad(p(a,v,y-rise),p(a,v,y),p(b,v,y),p(b,v,y-rise));
          alloy.quad(p(a,v,y),p(a,v+step,y),p(b,v+step,y),p(b,v,y));
          const edge = v + step - .16;
          (vip ? pearl : glass).quad(p(a+.58,edge,y),p(a+.58,edge,y+.38),
            p(b-.58,edge,y+.38),p(b-.58,edge,y));
        }
        const last = 1.9+(rows-1)*rise;
        dark.strut(p(a,.65,2.03),p(a,rows*step,last),.09);
        dark.strut(p(a,.65,1.29),p(a,.65,2.03),.085);
        dark.strut(p(a,rows*step,last-.61),p(a,rows*step,last),.085);
      }
    }

    // Both low roof ends grow out of the stepped entrance galleries.
    // Splay the metal end panels and inset a garden behind the roofline.
    function gallery(path: Plan, high: number) {
      const [a,b,d,e] = path;
      const mix = (u: number, v: number, y: number): Vec3 => [
        (a[0]*(1-u)+b[0]*u)*(1-v)+(e[0]*(1-u)+d[0]*u)*v, y,
        (a[1]*(1-u)+b[1]*u)*(1-v)+(e[1]*(1-u)+d[1]*u)*v,
      ];
      const slab = (m: Members, y: number, lo: number, hi: number) =>
        m.quad(mix(0,lo,y),mix(0,hi,y),mix(1,hi,y),mix(1,lo,y));
      g.extrude({points:path},-.38,.81,stone.material);
      slab(dark,high,0,1);
      slab(turf,high+.12,.14,.93);
      // A curved walk crosses the planted roof behind the lifted fascia.
      for (let j=0; j<15; j++) {
        const pathAt = (t: number, v: number) =>
          mix(t/15,.74+v-.16*Math.sin(Math.PI*t/15),high+.15);
        sand.quad(pathAt(j,0),pathAt(j,.066),pathAt(j+1,.066),pathAt(j+1,0));
      }
      const count = Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/3.9);
      for (let i=0; i<count; i++) {
        const u=i/count, w=(i+1)/count;
        for (const side of [.09,.88]) {
          const at = (t: number,y: number,det=0) => mix(t,side+det*(side>.5?1:-1),y);
          glass.quad(at(u,.43),at(u,high),at(w,high),at(w,.43));
          if ((i*7+count)%11<5) {
            const y = i%3===0 ? 3.25 : high-.8;
            amber.quad(at(u,y,.002),at(u,y+.27,.002),at(w,y+.27,.002),at(w,y,.002));
          }
          dark.strut(at(u,.4),at(u,high),.25);
          for (const y of [4.18,high]) {
            stone.quad(at(u,y-.55),at(u,y,.08),at(w,y,.08),at(w,y-.55));
            stone.quad(at(u,y,.08),at(u,y+.86,.03),at(w,y+.86,.03),at(w,y,.08));
          }
        }
      }
      for (const u of [0,1]) {
        glass.quad(mix(u,.09,.43),mix(u,.09,high),mix(u,.88,high),mix(u,.88,.43));
        for (let i=0;i<=8;i++) {
          const v = .09+.79*i/8;
          dark.strut(mix(u,v,.42),mix(u,v,high),.22);
        }
        alloy.strut(mix(u,.09,3.85),mix(u,.88,3.85),.35);
        amber.strut(mix(u,.24,3.61),mix(u,.71,3.61),.11);
      }
      // End doors, threshold and three steps on the exposed garden wing.
      for (let j=0; j<3; j++) {
        const step = (t: number, y: number) => mix(1+.008*j,t,y);
        const h = .43-j*.155;
        sand.quad(step(.26,h),step(.69,h),mix(1+.008*(j+1),.69,h),mix(1+.008*(j+1),.26,h));
        stone.quad(mix(1+.008*(j+1),.26,h),mix(1+.008*(j+1),.69,h),
          mix(1+.008*(j+1),.69,h-.155),mix(1+.008*(j+1),.26,h-.155));
      }
      for (const v of [.33,.46,.59]) {
        alloy.strut(mix(1.001,v,.4),mix(1.001,v,3.73),.13);
        for (const d of [-.009,.009]) amber.strut(mix(1.002,v+d,1.28),mix(1.002,v+d,2.16),.062);
      }
    }
    gallery([[43,-55],[106.8,-51],[106.8,-12],[48,-9]],8.03);
    gallery([[-85,24],[-85,68],[-68,68],[-63,30]],7.26);
    // The low sandstone loop in front of the main gallery is part of the
    // same building. Vary its width along the curve to keep both tips narrow.
    const terrace = (i: number, v: number, y: number) => {
      const r = 28.6 + (2 + 9.8*Math.sin(i*Math.PI/22))*v;
      return rim(11.5+i*.53,r,y);
    };
    const lip: [number,number,Members][] = [
      [0,-.48,stone],[.8,-.48,glass],[.8,3.46,amber],[.8,3.67,stone],
      [.99,4.16,stone],[.91,4.67,glass],[.91,7.22,stone],[1,7.62,stone],
      [.96,7.83,stone],[1.04,8.29,stone],[.93,8.7,stone],[.85,8.82,turf],
      [.18,8.82,stone],[.04,8.68,stone],[0,8.26,glass],[0,4.4,stone],[0,-.48,stone],
    ];
    for (let i=0;i<22;i++) {
      for (let j=1;j<lip.length;j++) {
        const [u,y,m] = lip[j-1], [v,h] = lip[j];
        m.quad(terrace(i,u,y),terrace(i,v,h),terrace(i+1,v,h),terrace(i+1,u,y));
      }
      dark.strut(terrace(i,.8,0),terrace(i,.8,4.13),.2);
      dark.strut(terrace(i,.91,4.67),terrace(i,.91,7.22),.16);
    }
    for (const i of [0,22]) {
      glass.quad(terrace(i,0,0),terrace(i,.79,0),terrace(i,.92,8.7),terrace(i,0,8.7));
    }
    for (const [x,z,h] of [[53,-52,12],[69,-52,11.75],[85,-50,11.6],[101,-48,11.4],
      [-82,30,11.65],[-82,47,10.3],[-82,62,9.78]]) {
      box(dark,[x,h/2,z],.82,h,1.14);
    }
    for (const m of [alloy,pearl,dark,glass,stone,turf,sand,amber,lamp]) m.flush();
    const result = group();
    const [,a,,b] = outline(way);
    const angle = Math.atan2(a[1]-b[1],b[0]-a[0]);
    for (const mesh of result.children) if (mesh instanceof Mesh) mesh.geometry.rotateY(angle);
    return result;
  },
};
