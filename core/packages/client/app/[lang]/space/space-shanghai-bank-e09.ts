import { CircleGeometry, RingGeometry } from 'three';
import { block, localFace, onFace, panel, planPoint, wordmark, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// The OSM name points to a different development on Qirong Road. This
// footprint is on the NW corner of Haiyang West and Yangsi West, beside
// the EACQUA apartments. Plot 29-03, office No. 1, 149.9 m above grade.
// https://www.shgbc.org/Attach/Attaches/201804/201804251011485784.pdf#page=152
// https://static.sse.com.cn/stock/disclosure/announcement/c/202305/600663_20230523_EUH5.pdf#page=18
// As-built views 0406, 1313, 4283 and 4389, including the north sign:
// https://www.credaward.com/project/325093/
const way = 862246962;
const grade = .21;
const hall = 11.2;
const roof = 142.6;
const crown = 149.9;
// The BIM summary and completion photos differ in their storey count.
// Count the visible rows above the double-height entrance in view 0406.
const rowsAboveHall = 29;
const pitch = (roof - hall) / rowsAboveHall;
const signs = [-1, 1] as const;

export const bankE09: ShanghaiSite = {
  key: 'bankE09',
  ways: [way],
  build(lots, material, font) {
    const anchor: Point = [-2277, 11171];
    const { g, outline, finish, group } = block('Qiantan Times Plaza Office', anchor, lots, material);
    // Axis parallel to the surveyed south curb. The OSM chamfers describe
    // the ground outline. The upper glass corners are square, set back
    // from the four separate projecting screens.
    const bearing = Math.atan2(-13.3, 73.1);
    const survey = localFace(0, 0, -bearing);
    const base = outline(way).map(([x,z]) => planPoint(survey, x, z));
    const xs = base.map(p => p[0]), zs = base.map(p => p[1]);
    const half = (Math.max(...xs) - Math.min(...xs) + Math.max(...zs) - Math.min(...zs)) / 4;
    const edge = half - 2.65, bay = (edge - 4.25) / 10;
    const face = (side: number): Face => {
      const f = localFace(0, 0, bearing + side * Math.PI / 2);
      return (x,y,z=0) => f(x, y + grade, z);
    };
    const south = face(0), north = face(2);
    const office = new Members(g, curtain(finish('Smoke insulated glazing', 0x344c62, .31, .24, .001), 'bluecap'));
    const clear = new Members(g, architecturalGlass(finish('Lobby glass', 0xaabec7, .16, .18)));
    const ribs = new Members(g, exteriorFinish(finish('Fluted fins', 0x85909b, .42, .36, .047), 'louvre'));
    const satin = new Members(g, exteriorFinish(finish('Brushed screen edges', 0xb1b8bd, .55, .34, .067), 'aluminium'));
    const dark = new Members(g, finish('Graphite returns', 0x242e3b, .48, .34, .033));
    const paving = new Members(g, exteriorFinish(finish('Honed stone', 0xb3aea8, .08, .62, .079), 'court'));
    const lamps = new Members(g, finish('Warm diffusers', 0xffecd1, .04, .38, 1.04));
    const leaves = new Members(g, finish('Low hedges', 0x486241, .02, .88, .041));
    const red = finish('North channel emblem', 0xe92335, .12, .35, 1.18);
    const box = (f: Face, m: Members, x: number, y: number, d: number, w: number, h: number, depth: number) =>
      panel(g, f, [w,h,depth], [x,y,d], m.material);
    const slab = (m: Members, pts: Plan, y: number, h: number) =>
      g.extrude({points: pts.map(([x,z]) => planPoint(south,x,z))}, y + grade, h, m.material);
    // One unit in the office shader is one pane or storey. Change the UV
    // origin for each elevation so the light patterns do not mirror.
    function pane(f: Face, m: Members, left: number, right: number, bottom: number, top: number,
      d: number, start = 0, end = 1, first = 0, last = 1) {
      m.quad(f(right,bottom,d), f(right,top,d), f(left,top,d), f(left,bottom,d), start,first,end,last);
    }

    for (let side = 0; side < 4; side++) {
      const f = face(side), alongRoad = side % 2 === 0;
      const cap = alongRoad ? crown : roof - 1.32 * pitch;
      const u = side * 37;
      // Both elevations have 20 bays between the fluted fins,
      // with a pair of full-height louvre screens framing each elevation.
      pane(f, office, -half, half, hall, roof, half, u-half/bay, u+half/bay, 3, 3+rowsAboveHall);
      for (let i = -10; i <= 10; i++) {
        const x = i * bay;
        const bottom = side === 2 && Math.abs(i) < 10 ? 5.6 : hall;
        box(f, dark, x, (bottom+cap)/2, half+.19, .45, cap-bottom, .41);
        pane(f, ribs, x-.235,x+.235,bottom,cap,half+.405);
      }
      for (const s of signs) {
        const x = s * (edge + 10*bay) / 2;
        const w = edge - 10*bay - .42;
        const low = side === 2 ? .16 : hall;
        box(f, dark, x, (low+cap)/2, half+.11, w, cap-low, .26);
        pane(f, ribs, x-w/2,x+w/2,low,cap,half+.265);
        box(f, satin, s*edge, (low+cap)/2, half+.27, .38, cap-low, .58);
        // Projecting blade noses cast shadows on the screened portions.
        // The material carries the finer perforations between these rows.
        const rows = Math.round((cap-low)/.56);
        for (let i = 0; i < rows; i++) {
          const y = low + (i+.5) * (cap-low) / rows;
          satin.quad(f(x+w/2,y-.043,half+.46),f(x+w/2,y+.043,half+.28),
            f(x-w/2,y+.043,half+.28),f(x-w/2,y-.043,half+.46));
        }
        // Horizontal returns are visible in the unbroken corner glazing.
        for (let i = 0; i < rowsAboveHall; i++) {
          const a = s > 0 ? edge : -half, b = s > 0 ? half : -edge;
          const y = hall + i*pitch;
          pane(f,dark,a,b,y,y+.15,half+.035);
          pane(f,satin,a,b,y+pitch/2,y+pitch/2+.057,half+.03);
        }
      }
      for (let i = 0; i < rowsAboveHall; i++) {
        const y = hall + i*pitch;
        pane(f, dark, -10*bay,10*bay,y,y+(i===13 ? 2.13 : .43),half+.024);
        if (i % 3 === 1) box(f, satin, 0,y+.4,half+.10,20*bay,.073,.21);
      }

      // The two striped north/south combs stand proud of a lower plant
      // deck. East and west terminate in wider horizontal glass screens.
      pane(f, office, -edge,edge,roof,crown,half,u-9,u+9,32.02,32.096);
      pane(f, ribs, edge,-edge,roof,crown,half-.13);
      box(f, dark, 0,crown-.09,half-.06,edge*2,.18,.25);
      if (alongRoad) {
        for (let j = 1; j <= 3; j++) {
          box(f,dark,0,roof+j*(crown-roof)/4,half+.03,2*edge,.093,.11);
        }
      } else {
        for (let i = 0; i < 11; i++) {
          box(f, dark, 0,cap+(crown-cap)*i/11,half+.046,edge*2,.077,.115);
        }
        for (let i = -8; i <= 8; i++) {
          box(f, dark, i*edge/8,(cap+crown)/2,half+.05,.072,crown-cap,.12);
        }
      }
      box(f, dark, 0,roof+.28,half-.16,2*half,.56,.32);
    }

    // The tenant lettering appears on the park elevation only.
    for (const s of signs) box(north,dark,0,crown-3.54+s*1.23,half+.52,22.1,.15,.33);
    wordmark(g,north,font,'MUFG',[4.02,crown-3.54,half+.68],14.65,3.83,lamps.material,
      {weight:0,depth:.21,curveSegments:2});
    for (const s of signs) {
      onFace(g,north,new RingGeometry(2,2.62,36).translate(-7.66+.91*s,crown-3.54,half+.69+.015*s),red);
    }
    onFace(g,north,new CircleGeometry(.97,28).translate(-7.66,crown-3.54,half+.72),red);

    // Equipment below the notched crown. Keep a maintenance aisle clear
    // between the core, paired air handling units and the perimeter rail.
    box(south,paving,0,roof-.17,0,2*half,.34,2*half);
    box(south,ribs,0,roof+2.22,-2,15,4.44,19);
    box(south,satin,0,roof+4.54,-2,15.46,.2,19.46);
    for (const s of signs) {
      for (let j = -1; j <= 1; j++) {
        const x = s*13.6, z = 8.1*j;
        box(south,dark,x,roof+.2,z,5.8,.4,6.9);
        box(south,ribs,x,roof+1.56,z,5.38,2.32,6.44);
        for (const t of signs) {
          const centre = south(x,roof+2.74,z+t*1.53);
          g.add(new CircleGeometry(1.25,12).rotateX(-Math.PI/2),dark.material,centre);
          g.add(new RingGeometry(1.25,1.36,12).rotateX(-Math.PI/2),satin.material,centre);
        }
      }
    }

    // North porte-cochere. The back wall, ceiling, reception and two
    // banks of entry doors sit behind a genuinely clear two-storey wall.
    const plaza: Plan = [[-32,-38],[22,-38],[29,-31],[29,35],[22,43],[-24,43],[-32,35]];
    const bottom = -1.03 - g.group.position.y - grade;
    // Step the perimeter down to the Y=-1 street. The centre of the
    // north approach is a ramp, so the canopy has a continuous route in.
    const rise = (g.group.position.y + grade + 1) / 4;
    for (let j = 0; j <= 3; j++) {
      const k = j*.49;
      const lip: Plan = plaza.map(([x,z]) => [x+k*Math.sign(x),z+k*Math.sign(z)]);
      const low = j === 3 ? bottom : -(j+1)*rise;
      slab(paving,lip,low,-j*rise-low);
    }
    const run = 4*rise*12;
    paving.quad(north(8,-4*rise,38+run),north(8,0,38),north(-8,0,38),north(-8,-4*rise,38+run));
    paving.triangle(north(-8,0,38),north(-8,-4*rise,38),north(-8,-4*rise,38+run));
    paving.triangle(north(8,0,38),north(8,-4*rise,38+run),north(8,-4*rise,38));
    paving.quad(north(10.3,0,half+1.92),north(10.3,.16,half),north(-10.3,.16,half),north(-10.3,0,half+1.92));
    slab(dark,base,0,.08);
    box(south,paving,0,.105,0,2*half,.11,2*half);
    box(south,dark,0,hall-.14,0,2*half,.28,2*half);
    box(south,ribs,0,hall/2,0,23.5,hall,19);
    for (let j = -7; j <= 7; j++) {
      box(north,dark,j*1.5,hall/2,9.57,.095,hall,.17);
    }
    for (let side = 0; side < 4; side++) {
      const f = face(side);
      const entry = side === 2;
      pane(f, clear, -half, half, entry ? 4.13 : .16, hall-.28, half);
      if (entry) {
        for (const s of signs) {
          pane(f,clear,s<0 ? -half : 10.2,s<0 ? -10.2 : half,.16,4.13,half);
          const x = 5.25*s;
          // Recessed transparent vestibule returns and sliding door tracks.
          for (const t of signs) {
            const jamb = x+t*4.95;
            clear.quad(f(jamb,.16,half),f(jamb,4.13,half),f(jamb,4.13,half-1.14),f(jamb,.16,half-1.14));
            box(f,satin,jamb,2.15,half-.56,.14,4,1.2);
          }
          pane(f,clear,x-4.95,x+4.95,.16,4.13,half-1.14);
          box(f,satin,x,4.05,half-.56,10.06,.28,1.22);
          for (let j=-3;j<=3;j++) box(f,satin,x+j*1.22,2.07,half-1.12,.062,3.82,.094);
          box(f,dark,12.29*s,1.52,half+.48,1.05,3,.62);
          box(f,lamps,12.29*s,2.07,half+.804,.89,1.4,.04);
        }
        box(f,dark,0,2.14,half-.54,.52,4.02,1.11);
        box(f,dark,0,7.57,half+.04,20*bay,.13,.18);
        box(f,dark,0,5.46,half+3.1,25.65,.28,6.5);
        for (let j=-6;j<=6;j++) {
          box(f,satin,j*2,5.32,half+3.1,.208,.14,6.5);
          box(f,lamps,j*2,5.23,half+3.1,.079,.048,6.32);
        }
      }
      for (let j=-14;j<=14;j++) {
        if (entry && Math.abs(j)<10) continue;
        box(f,dark,j*bay,hall/2,half-.04,.114,hall,.2);
      }
      for (const s of signs) {
        box(f,ribs,16.6*s,hall/2,half-2.03,2.02,hall,2.12);
      }
      for (let j=0;j<5;j++) {
        box(f,lamps,(j-2)*4.7,hall-.38,15,4.55,.15,10);
        box(f,satin,(j-2)*4.7+2.34,hall-.46,15,.1,.16,10);
      }
    }
    box(north,paving,0,.72,12.1,8.5,1.12,1.08);
    box(north,lamps,0,1.31,12.1,8.71,.075,1.18);
    for (const s of signs) for (let i = 0; i < 4; i++) {
      box(north,satin,s*(6.3+1.08*i),.68,12,.32,1.04,1.76);
    }

    // Attached low wing along Haiyang West Road. Its horizontal rails
    // contrast with the tall ribs. Leave the open drop-off to its west
    // and the EACQUA block outside this tower's scope.
    const span = 25.4, depth = 15.2, leg = half + depth/2;
    box(south,dark,-1,5.83,leg,span,11.66,depth);
    box(south,paving,-1,11.8,leg,span,.28,depth);
    for (let i = 0; i < 3; i++) {
      const f = face([0,1,3][i]);
      const x = i===0 ? -1 : i===1 ? leg : -leg;
      const w = i===0 ? span : depth;
      const d = i===0 ? half+depth : span/2+(i===1?1:-1);
      pane(f,office,x-w/2,x+w/2,.15,11.5,d+.025,60+i*20,60+i*20+Math.round(w/1.5),0,2);
      for (let j = 0; j < 8; j++) box(f,satin,x,3.97+j*1.115,d+.25,w+.52,.12,.6);
      for (let j = -3; j <= 3; j++) box(f,dark,x+j*w/7,5.83,d+.12,.11,11.66,.24);
      box(f,dark,x,12.32,d-.15,w,.76,.3);
    }
    for (let j = -1; j <= 1; j++) {
      box(south,ribs,-1+j*5,12.64,leg+1,3.5,1.4,3.8);
      box(south,satin,-1+j*5,13.41,leg+1,3.64,.14,3.94);
    }
    for (const s of signs) {
      box(north,paving,17.8*s,.34,half+3.1,7.5,.68,2.65);
      box(north,leaves,17.8*s,.89,half+3.1,7.16,.53,2.38);
      box(south,paving,17.9*s,.29,leg+2,6.9,.58,13);
      box(south,leaves,17.9*s,.76,leg+2,6.52,.42,12.7);
      // Separate the hedge beds with short paved cross paths.
      const f = face(s > 0 ? 3 : 1);
      for (let j = -2; j <= 2; j++) {
        const x = j * 8.9;
        box(f,paving,x,.16,27.18,7.48,.32,2.8);
        box(f,leaves,x,.57,27.18,7.10,.53,2.52);
        box(f,dark,x+3.42,.63,25.56,.18,1.26,.19);
        box(f,lamps,x+3.42,1,25.45,.112,.37,.04);
        box(f,satin,x-2.65,.38,25.75,1.83,.14,.64);
      }
    }
    for (const batch of [office,clear,ribs,satin,dark,paving,lamps,leaves]) batch.flush();
    return group();
  },
};
