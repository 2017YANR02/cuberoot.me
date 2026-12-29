import { IcosahedronGeometry } from 'three';
import { block, localFace, type Face, type Lot, type Point } from './space-shanghai-block';
import { bearing, pontoon, street, terrace, third } from './space-shanghai-bund-qin-ferry-kit';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { spanDeck } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';

// MYP / East China Architectural Design, Huishan river walk and its tree-seat lighting.
// https://www.gooood.cn/shanghai-north-bund-riverside-mountain-block-landscape-china-by-office-myp-inc-east-china-architectural-design-research-co-ltd.htm
// Hongkou's 2018 lighting scheme uses points on the quay and two colours of tree wash.
// https://www.shhk.gov.cn/xwzx/002014/20181121/d590bc17-b6c4-4368-a8dd-df4528cad708.html
// Ferry station, hall, covered bridges and pontoon refurbishment:
// https://www.openstreetmap.org/way/1370139917
// https://jtw.sh.gov.cn/jyjabljg/20221220/cff74afba59845e48f5f39498467704d.html
// Building locations follow OSM 1370139917 / 1370140184. The shore follows the
// 949,238.6 to 1259.8,247.7 edge of relation 16334990. Fixture sections,
// light levels, planting highlights and the last ramp gradient are estimates.
const start = 1050.015, join = 1153, end = 1209.929;
const bank = (x: number) => 244.57 + (x - join) * (x < join ? 6.47 / 234.8 : 9.1 / 310.8);
const path = (x: number) => 244.57 + (x - join) * 5.97 / 204;
const level = (x: number) => .705 + (street - .705) * Math.min(1, Math.max(0, (x - join) / 47.2));
const point = (x: number, y: number, z: number): Vec3 => [x - join, y, z - 244.57];
const edge = (x: number, above: number, out = 0) => point(x, level(x) + above, bank(x) + out);
const ferry = localFace(1227.6 - join, 198.66 - 244.57, bearing);
const signs = [-1, 1] as const;

function lighting(lots: Lot, material: MaterialFactory) {
  const { g, finish, group } = block('Huishan east bank to Qinhuangdao Ferry', [join, 244.57], lots, material);
  const batches: Members[] = [];
  const stock = (role: string, colour: number, metallic: number, roughness: number, light: number) => {
    const parts = new Members(g, finish(role, colour, metallic, roughness, light));
    batches.push(parts);
    return parts;
  };
  const stone = stock('granite cap', 0xb0ac9f, .052, .76, .071);
  const iron = stock('marine steel', 0x414c50, .45, .49, .043);
  const rim = stock('brushed bronze', 0xae9069, .484, .37, .15);
  const wood = stock('board seats', 0x896949, .028, .76, .103);
  const pearl = stock('white opal lamps', 0xffedd0, .092, .28, 4.38);
  const warm = stock('handrail lights', 0xffcf89, .09, .34, 2.96);
  const amber = stock('recessed seat lamps', 0xffc47b, .113, .391, 1.47);
  const wash = stock('lit stone returns', 0xdab489, .092, .58, .601);
  const jade = stock('blue green uplight', 0x367668, .014, .918, .78);
  const lime = stock('yellow green uplight', 0x749747, .014, .908, .58);
  const box = (m: Members, at: Vec3, w: number, h: number, d: number) => g.box([w,h,d], at, m.material);
  const complete = () => {
    for (const m of batches) m.flush();
    return group();
  };
  return { g, box, stone, iron, rim, wood, pearl, warm, amber, wash, jade, lime, complete };
}
type Kit = ReturnType<typeof lighting>;

// The existing Huishan deck ends at 1153. Grade only the missing length
// to the west corner of the ferry forecourt, leaving the landing open.
function quay(k: Kit) {
  const { g, stone, iron, wash } = k;
  const sections = [join, 1166.4, 1192, 1200.2, 1205.511];
  const rear = sections.map((x,i) => edge(x, 0, i === 4 ? -7.357 : -5.7));
  const inner = [12, 10.088, 8.123, 7.842];
  const grade = sections.slice(0,4).map((x,i) => point(x, .034, bank(x) - inner[i]));
  spanDeck(g, stone.material, rear, sections.map(x => edge(x, 0, -.394)), .862);
  spanDeck(g, stone.material, grade, rear.slice(0,4), .397);
  const foot = ([x,,z]: Vec3): Vec3 => [x,-.417,z];
  stone.triangle(grade[3], rear[3], rear[4]);
  stone.triangle(foot(grade[3]), foot(rear[4]), foot(rear[3]));
  stone.quad(grade[3],rear[4],foot(rear[4]),foot(grade[3]));
  const west = rear[4], south = edge(sections[4], 0, -.394);
  const corner = point(end, street, 244.886), east = edge(end, 0, -.394);
  const plan = [west, corner, east, south].map(([x,,z]): Point => [x,z]);
  g.extrude({ points: plan }, street - .828, .828, stone.material);

  const cuts = [join, 1166.4, 1192, 1200.2, end];
  for (let i = 1; i < cuts.length; ++i) {
    const a = cuts[i - 1], b = cuts[i];
    const course = (m: Members, h: number, w: number, d: number) =>
      m.strut(edge(a,h), edge(b,h), w, 4, d);
    course(iron, -.798, .744, 1.482);
    course(stone, -.043, .921, .136);
    wash.strut(edge(a,-.208,.393), edge(b,-.208,.393), .097, 4, .207);
  }
  // Meet the turning guard in the original ferry frame.
  const tip = ferry(-16.299, street, 46.545);
  for (const h of [.16, .426, .74, 1.08]) {
    iron.strut(edge(end,h), [tip[0],tip[1]+h,tip[2]], h > 1 ? .073 : .034);
  }
}

// A flush bronze channel clips to the existing rail. Its narrow daylight
// return, opal underside and illuminated toe are independent surfaces.
function parapet(k: Kit) {
  const { iron, rim, warm, amber, wash, pearl, box } = k;
  const pitch = (join - 918.2) / Math.ceil(Math.hypot(join - 918.2, 6.47) / 2.31);
  const cuts: number[] = [start];
  for (let i = Math.floor((join - start) / pitch); i >= 0; --i) cuts.push(join - i * pitch);
  const count = Math.ceil((end - join) / 2.31);
  for (let i = 1; i <= count; ++i) cuts.push(join + (end - join) * i / count);
  for (let j = 1; j < cuts.length; ++j) {
    const left = cuts[j - 1], right = cuts[j], newRail = left >= join;
    const a = left + .008, b = right - .008;
    if (newRail) {
      iron.strut(edge(right,.019), edge(right,1.076), .062);
      box(iron,edge(right,.073),.108,.101,.102);
      for (const h of [.16, .427, .738]) iron.strut(edge(left,h), edge(right,h), .034);
    }
    // Match the neighbouring lock's 172 mm opal lens at the west joint.
    rim.strut(edge(a,1.0915,.0295), edge(b,1.0915,.0295), .129, 4, .187);
    const lamp = Math.floor((a-start) / 6.57) % 5 === 1 ? amber : warm;
    lamp.strut(edge(a,1.055,.1055), edge(b,1.055,.1055), .077, 4, .172);
    wash.strut(edge(a,.9425,.0435), edge(b,.9425,.0435), .083, 4, .151);
    wash.strut(edge(a+.034,.219,.045), edge(b-.034,.219,.045), .061, 4, .184);
    iron.strut(edge(a+.031,.328,.061), edge(b-.031,.328,.061), .096, 4, .049);
    if (j % 7 !== 0) {
      amber.strut(edge(a+.113,.265,.09), edge(b-.113,.265,.09), .042, 4, .081);
    }
    // The tide marks stay exposed. The new points sit between the old
    // coping strip and the .15 waterline, aimed out towards the channel.
    if (level(b) > .494) {
      const glow = Math.floor((a-start) / 6.57) % 5 < 2 ? amber : warm;
      rim.strut(edge(a+.052,-.193,.496), edge(b-.052,-.193,.496), .204, 4, .248);
      glow.strut(edge(a+.071,-.1875,.595), edge(b-.071,-.1875,.595), .088, 4, .187);
    }
    const x = left + (right-left) * (.42 + .154 * Math.sin(j * 2.14));
    const h = Math.min(level(x) - .255, .31 + .026 * Math.sin(j * 1.21));
    if (h < .25) continue;
    const radius = Math.min((h-.158)/1.32, .078 + .037 * (.5 + .5 * Math.sin(j * 2.39)));
    const pane = j % 5 === 1 ? amber : j % 3 ? pearl : warm;
    const circle = (i: number, scale: number, out: number) => {
      const t = i * Math.PI / 4;
      return point(x + scale*radius*Math.cos(t), h + scale*radius*Math.sin(t), bank(x) + out);
    };
    for (let i = 0; i < 8; i++) {
      const a = circle(i,1,.676), b = circle(i+1,1,.676);
      rim.quad(circle(i,1.32,.401),circle(i+1,1.32,.401),b,a);
      pane.triangle(a,b,point(x,h,bank(x)+.705));
    }
  }
}

// Keep the existing post centres on the raised walk. Light the two
// side returns and add a second, inland-facing arm over the planting.
function standard(k: Kit, x: number, existing: boolean) {
  const { box, iron, rim, warm, pearl, stone, wash } = k;
  const f = localFace(x - join, path(x) - 244.57, Math.atan2(5.97,204));
  const deck = level(x);
  const p: Face = (u, y, d = 0) => f(u, deck + y, d - 4.93);
  if (!existing) {
    box(stone,p(0,.094),.594,.211,.567);
    iron.strut(p(0,.127),p(0,4.742),.159,8);
    iron.strut(p(0,4.65),p(0,4.98,1.72),.108,4,.168);
    box(iron,p(0,4.906,1.46),.337,.149,.868);
    box(pearl,p(0,4.792,1.46),.275,.099,.734);
    box(warm,p(0,3.69,.075),.174,.946,.121);
  }
  for (const s of signs) {
    const u = s * .151;
    iron.strut(p(u,3.016),p(u,4.369),.139,4,.105);
    warm.strut(p(u,3.109,.069),p(u,4.271,.069),.118,4,.085);
    box(wash,p(u,4.841,1.481),.089,.149,.824);
  }
  for (const y of [3.051,4.314]) box(rim,p(0,y),.451,.104,.232);
  rim.strut(p(0,4.472),p(0,4.673,-1.151),.134,4,.153);
  iron.strut(p(0,4.084),p(0,4.605,-.742),.062);
  box(iron,p(0,4.626,-1.058),.404,.174,.754);
  box(pearl,p(0,4.478,-1.058),.347,.139,.644);
  box(rim,p(0,4.399,-1.058),.368,.045,.706);
  box(pearl,p(0,4.726,1.548),.319,.139,.622);
}

function treeSeats(k: Kit) {
  const { g, box, wood, iron, amber, wash, stone, jade, lime } = k;
  // Use the same tree forks and original branch bearings as huishanEast.
  // These are small lit sprays on the lower faces of existing crowns.
  // No duplicate trunk or full canopy is added.
  const sample = (i: number) => {
    const n = Math.sin(i * 37.71 + 4.32) * 10357.82;
    return n - Math.floor(n);
  };
  for (let i = 0, x = 1073; x < 1149; ++i, x += 6.2 + 3.83 * sample(3*x)) {
    const z = 208 + 4.21*Math.sin(x), h = 4.88 + 4.2*sample(x);
    for (let j = 0; j < 5; ++j) {
      const t = 2.4*j+x, reach = j*.572, r = 1.4+sample(t);
      const cx = x + Math.cos(t)*reach, cz = z + Math.sin(t)*reach, cy = h-.58*j;
      for (let l = 0; l < 3; ++l) {
        const angle = .894*l-.106+.28*Math.sin(x+j);
        const a = .371+.13*sample(t+l*14);
        const tip = point(cx-.725*r*Math.cos(angle),cy-r*(.289+.127*l),cz+.692*r*Math.sin(angle));
        const m = (i+j*2+l)%5 < 3 ? jade : lime;
        const foliage = new IcosahedronGeometry(r*a, 0).scale(1.21,.91,.95).rotateY(t+l);
        g.add(foliage, m.material, tip);
      }
    }
    for (const s of signs) {
      const spot = point(x+s*1.328,.253,z+1.976);
      box(iron,spot,.36,.756,.252);
      box(i%3 ? jade : lime,point(x+s*1.328,.665,z+1.956),.342,.088,.241);
    }
    if (i % 2) continue;
    const seat = (u: number, y: number, r: number) => {
      const t = (u/10-.5)*2.74;
      return point(x+r*Math.sin(t),y,z+r*Math.cos(t));
    };
    for (let b = 0; b < 10; ++b) {
      const span = (m: Members, r: number, y: number, w: number, d: number) =>
        m.strut(seat(b,y,r),seat(b+1,y,r),w,4,d);
      span(stone,2.667,.099,.476,.498);
      span(iron,2.668,.368,.521,.103);
      span(amber,2.937,.274,.081,.134);
      span(wash,2.473,.682,.152,.492);
      for (let j = 0; j < 4; ++j) span(wood,2.506+j*.165,.463,.151,.105);
      for (let j = 0; j < 3; ++j) span(wood,2.569,.614+j*.137,.075,.121);
    }
  }
}

// The western ramp turns into the curved waiting-hall balcony. Keep the
// original ferry structure, navigation beacons, pontoon and vessel intact.
function landing(k: Kit) {
  const { warm, pearl, amber, rim, wash, iron } = k;
  const approach = (t: number, y: number) =>
    ferry(-54.456+t*43.709, street+t*(terrace+.027-street)+y, 11.455-t*.816);
  for (let i = 0; i < 14; ++i) {
    const t = i/14+.001, u = (i+1)/14-.001;
    rim.strut(approach(t,1.112),approach(u,1.112),.171,4,.074);
    warm.strut(approach(t,1.038),approach(u,1.038),.119,4,.104);
    wash.strut(approach(t,-.134),approach(u,-.134),.069,4,.163);
  }
  warm.strut(ferry(-10.723,5.396,10.635),ferry(11.741,5.396,10.635),.082,4,.107);
  // Wash the riverward face of the last waiting-hall beam. Leave the
  // existing downlights, direction signs and the three passages clear.
  for (const [a,b] of [[-5.436,-2.864],[-2.53,2.53],[2.864,5.436]]) {
    wash.strut(ferry(a,3.865,7.016),ferry(b,3.865,7.016),.062,4,.229);
    amber.strut(ferry(a,3.786,7.048),ferry(b,3.786,7.048),.057,4,.089);
  }
  for (const s of signs) {
    amber.strut(ferry(s*2.698,1.258,7.089),ferry(s*2.698,3.811,7.089),.071);
    // Shielded luminaires behind the side and river clerestories.
    for (const v of [-3.598,0,3.598]) {
      const x = s*5.289;
      amber.strut(ferry(x,third+2.078,v-.824),ferry(x,third+2.078,v+.824),.153,4,.215);
    }
    for (const x of [-3.535,0,3.535]) {
      rim.strut(ferry(x-.842,10.532,s*7.317),ferry(x+.842,10.532,s*7.317),.158,4,.084);
      warm.strut(ferry(x-.822,10.406,s*7.323),ferry(x+.822,10.406,s*7.323),.116,4,.194);
    }
    const bend = (i: number, y: number): Vec3 => {
      const t = i*Math.PI/18;
      return ferry(s*(5.539+2.111*Math.sin(t)),y,5.457+2.111*Math.cos(t));
    };
    for (let i = 0; i < 9; ++i) {
      amber.strut(bend(i,third+.765),bend(i+1,third+.765),.071,4,.133);
    }
    const x = s*(5.45+2.522);
    const rail = (t: number, y: number) => ferry(x,street+(pontoon-street)*t+y,15.364+24.278*t);
    for (let i = 0; i < 8; ++i) {
      const a = i/8+.002, b = (i+1)/8-.002;
      iron.strut(rail(a,2.476),rail(b,2.476),.148,4,.102);
      pearl.strut(rail(a,2.387),rail(b,2.387),.109,4,.118);
      amber.strut(rail(a,.985),rail(b,.985),.161,4,.093);
    }
    const side = (z: number, y: number) => ferry(s*10.486,y,z);
    for (const q of signs) {
      warm.strut(side(44.137,4.559),side(44.137+q*4.398,4.115),.095,4,.144);
    }
    for (let i = 0; i < 5; ++i) {
      const z = 40.224+i*1.698;
      amber.strut(side(z,.963),side(z+1.486,.963),.168,4,.109);
    }
  }
}

export const bankN07: ShanghaiSite = {
  key: 'bankN07', ways: [], requires: [1322937147,1370139917,1370140184],
  build(lots, material) {
    const k = lighting(lots, material);
    quay(k);
    parapet(k);
    for (let i = 7; i < 15; ++i) standard(k,949+(i+.5)*13.6,true);
    for (const x of [1159.8,1173.4,1187,1200.6]) standard(k,x,false);
    treeSeats(k);
    landing(k);
    return k.complete();
  },
};
