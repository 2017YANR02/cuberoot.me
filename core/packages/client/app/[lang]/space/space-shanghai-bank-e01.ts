import { canopyFinish } from './space-bund-esplanade-lights-finish';
import type { Lot, Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { magnoliaArchLight, magnoliaLipLight, magnoliaPavingLight } from './space-shanghai-expo26-lighting';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { magnoliaLake } from './space-shanghai-magnolia-lake';
import { blend, ground, plus, rise, sportsVenue, type V } from './space-shanghai-oriental-sports-kit';

// Shanghai Oriental Sports Center, natatorium. sbp specifies a 210 x 120 x 22 m
// envelope and a 95 m arch span. The 2024 venue guide and gmp plan 2249_01
// show thirteen parallel arches and the offset causeways on the long sides.
// The OSM outline locates the island, its fallback height is not a roof level.
const pitch = 210 / 13;
const end = 6 * pitch;
const sides = [-1, 1] as const;
const crown = (z: number) => ground + 22 - 12.7 * (z / 60) ** 2;
const head = (z: number) => ground + 17.28 - 7.08 * (z / 42) ** 2;
const islandWidth = 216.7, islandDepth = 124;

function axes(lots: Lot) {
  const [a, b, c] = lots.get('way/447994710')!.points;
  const angle = -Math.atan2(b[1] - a[1], b[0] - a[0]);
  const centre: Point = [(a[0]+c[0])/2, (a[1]+c[1])/2];
  return { centre, angle };
}

function section(x: number, z: number): V[] {
  const t = Math.abs(z/60), w = 1.94 + (pitch/2 - 2.03) * t ** 3.05;
  const y = crown(z);
  return [
    [x-pitch/2, y-.63, z], [x-w, y-.105, z], [x, y, z],
    [x+w, y-.105, z], [x+pitch/2, y-.63, z],
  ];
}

function support(x: number, s: number) {
  const roof = section(x, s*60);
  const lip = (j: number, t: number): V => {
    const foot = x + (j-2)*.53;
    return [foot+(roof[j][0]-foot)*t**1.78, ground+(roof[j][1]-ground)*t,
      s*(47.5+12.5*t**2.56)];
  };
  const ridge = (t: number): V => [x, ground+10.2*t, s*(45.4-3.4*t)];
  return { roof, lip, ridge };
}

function middle(a: V,b: V,d: number): V {
  const p=blend(a,b,.44);
  return [p[0]+.43*d, p[1], p[2]];
}

export const bankE01: ShanghaiSite = {
  key: 'bankE01',
  ways: [447994710],
  build(lots, material, font) {
    const { centre, angle } = axes(lots);
    const k = sportsVenue('Oriental Sports Center Magnolia Span',centre,angle,lots,material,font);
    const { surface, box, quad, band, stick, tri } = k;
    const white = magnoliaLipLight(surface('Pearl aluminium arches', 0xf5f6f4, .21, .38, .17));
    const fold = magnoliaArchLight(canopyFinish(surface('Uplit arch returns', 0xcdd5da, .17, .43, .15), 'fan'));
    const valley = exteriorFinish(surface('Zipped roof pans', 0x9aa7b1, .43, .45, .112), 'aluminium');
    const sky = surface('Triangular roof lights', 0x3e6879, .31, .24, .24);
    const glass = curtain(surface('Pool hall glazed screens', 0x387084, .24, .28, .013), 'entrance');
    const steel = surface('Frit screen rails', 0xb4c8cb, .48, .31, .16);
    const joint = surface('Recessed glazing bars', 0x33474d, .45, .38, .076);
    const paving = magnoliaPavingLight(exteriorFinish(surface('Island paving', 0xbfbcb3, .07, .69, .087), 'promenade'));
    const lamp = surface('Arcade diffusers', 0xffebcc, .07, .37, 1.34);
    // Match the neighbouring sports plaza at -0.44 m, extending the
    // island's toe 30 mm below the city's -1 m ground plane.
    const toe = -1.03 - k.g.group.position.y;
    box(paving, [0, (ground+toe)/2, 0], islandWidth, ground-toe, islandDepth);

    // Loft each white arch independently. The silver infill narrows into
    // triangular glazed ends, sharing its two arrises with the adjacent ribs.
    for (let i = -6; i <= 6; i++) {
      const x = i * pitch;
      for (let j = -10; j < 10; j++) {
        const p = section(x, j*6), q = section(x, (j+1)*6);
        const pan = j < -7 || j >= 7 ? sky : valley;
        for (let u = 0; u < 4; u++) {
          quad(u === 0 || u === 3 ? pan : white, p[u], q[u], q[u+1], p[u+1]);
        }
        for (const u of [1, 3]) {
          band(steel, p[u], q[u], [0, .108, 0]);
          band(white, rise(p[u], .108), rise(q[u], .108), [u === 1 ? .087 : -.087, 0, 0]);
        }
        // Divisions of the aluminium cladding seen from the east plaza.
        if (j !== -10) for (const u of [1, 2]) {
          const mark = (v: V) => rise(v, .016);
          quad(steel, p[u], mark(blend(p[u],q[u],.006)),
            mark(blend(p[u+1],q[u+1],.006)), p[u+1]);
        }
      }

      for (const s of sides) {
        // Hollow, splayed feet under the ends of each arch. The rear
        // crease joins the soffit that runs back to the glazing.
        const { roof, lip, ridge } = support(x,s);
        for (let j = 0; j < 7; j++) {
          const lo = j/7, hi = (j+1)/7;
          for (const d of sides) {
            const edge = 2+d;
            const p = lip(edge,lo), q = lip(edge,hi), r = lip(2,hi), t = lip(2,lo);
            quad(white, p, q, r, t);
            const seam = (a: V, b: V) => rise(blend(a,b,.012),.008);
            if (j > 0) quad(steel, p, seam(p,q), seam(t,r), t);
            const inner = ridge(lo), high = ridge(hi);
            const m = middle(p,inner,d), n = middle(q,high,d);
            const wash = (a: V,b: V,c: V,e: V,u: number,v: number) =>
              quad(fold,a,b,c,e,[[u,.35+lo],[u,.35+hi],[v,.35+hi],[v,.35+lo]]);
            wash(p,q,n,m,-.36,0);
            wash(m,n,high,inner,0,.36);
            if (j === 6) tri(steel,q,n,high);
          }
        }
        for (const d of sides) {
          const atEnd = i*d === 6;
          const peak: V = [atEnd ? x : x+d*pitch/2, head(42), s*42];
          const u = 2+d;
          tri(steel, roof[2], roof[u], ridge(1));
          if (!atEnd) tri(fold, roof[u], ridge(1), peak, [0,1.6], [-.38,1.2], [.38,1.2]);
          tri(steel, roof[u], roof[2+2*d], peak);
          box(joint,[x+1.62*d,ground+.033,s*46.27],.48,.066,.92);
          box(lamp,[x+1.62*d,ground+.073,s*46.27],.37,.017,.79);
        }
      }
    }

    // Glazed end walls tuck behind a broad curved reveal. Divide the
    // screen at 3 m centres so its upper nodes coincide with the fascia.
    for (const s of sides) {
      const arch = (z: number): V => [s*end, head(z), z];
      const outer = (z: number): V => [s*105, crown(z)-.63, z];
      for (let j = -10; j < 10; j++) {
        const z = 6*j, w = z+6;
        const inner = (r: number): V => [s*end, head(Math.min(42,Math.abs(r))), Math.max(-42,Math.min(r,42))];
        const p = outer(z), q = outer(w);
        if (z < -42 || w > 42) {
          tri(white,p,q,inner(z));
        } else {
          const a = arch(z), b = arch(w);
          quad(white,p,q,b,a);
          stick(joint, a,b,.12,.14,false);
          stick(steel, rise(p,.013),rise(a,.013),.045,.059,false);
          for (let h = 1; h < 7; h++) {
            const t = h/7;
            const p0 = rise(blend(p,a,t),-.02), p1 = rise(blend(q,b,t),-.02);
            band(steel,p0,p1,[0,.046,0]);
          }
        }
      }
      for (let j = -14; j < 14; j++) {
        const z = j*3, w = z+3;
        const top = (n: number) => blend(arch(6*Math.floor(n/6)),arch(6*Math.floor(n/6)+6),n/6-Math.floor(n/6));
        const a = top(z), b = top(w);
        quad(glass,[a[0],ground,z],[b[0],ground,w],b,a,
          [[j,0],[j+1,0],[j+1,(b[1]-ground)/3],[j,(a[1]-ground)/3]]);
        stick(joint,[s*(end+.037),ground,z],[s*(end+.037),a[1],z],.094,.131);
      }
      // Continuous silver transoms are cut off at the actual curved head.
      for (let j = 1; j <= 14; j++) {
        const h = 1.2*j;
        let span = 42;
        if (h > 10.2) {
          const z = 6 * Math.floor(7*Math.sqrt((17.28-h)/7.08));
          span = z + 6*(head(z)-ground-h)/(head(z)-head(z+6));
        }
        box(steel,[s*(end+.117),ground+h,0],.14,.079,span*2);
      }
      // The front photograph shows two widely spaced pairs of glass doors.
      for (const side of sides) {
        const z = side*18;
        for (const delta of [-2.03,2.03]) box(white,[s*(end+.18),ground+1.23,z+delta],.35,2.46,.156);
        box(white,[s*(end+.22),ground+2.464,z],.44,.128,4.22);
        box(lamp,[s*(end+.35),ground+2.394,z],.11,.032,3.85);
        for (const d of sides) {
          const u = z+.186*d;
          box(steel,[s*(end+.293),ground+1.12,u],.049,.648,.056);
          for (const h of [.838,1.406]) box(steel,[s*(end+.14),ground+h,u],.29,.044,.04);
        }
      }
      // Landward and lakeside arcades share the same glass datum as
      // the east screen. Two entrances align with the bridges on the plan.
      const span = 2*end;
      quad(glass,[-end,ground,s*42],[end,ground,s*42],[end,head(42),s*42],[-end,head(42),s*42],
        [[0,0],[72,0],[72,3],[0,3]]);
      for (let i = -36; i <= 36; i++) {
        box(joint,[i*pitch/6,ground+5.1,s*42.047],.116,10.2,.143);
      }
      for (let i = 1; i <= 8; i++) box(steel,[0,ground+i*1.2,s*42.11],span,.083,.132);
      const gate = s < 0 ? pitch : -3*pitch;
      for (const side of sides) {
        const x = gate + side*pitch/2;
        box(steel,[x,ground+3.05,s*42.622],8.85,.216,1.282);
        box(lamp,[x,ground+2.929,s*43.076],8.31,.037,.119);
        for (const u of [-4,-2,0,2,4]) box(steel,[x+u,ground+1.49,s*42.176],.124,2.98,.384);
      }
    }
    return k.complete();
  },
};

export const magnoliaLakeDetails: ShanghaiSite = {
  key: 'orientalSportsMagnoliaLake',
  ways: [],
  requires: [447994710,447994705],
  build(lots, material, font) {
    const { centre, angle } = axes(lots);
    const origin: Point = [Math.fround(centre[0]),Math.fround(centre[1])];
    const k=sportsVenue('Magnolia island approach',origin,angle,lots,material,font);
    const paving=magnoliaPavingLight(exteriorFinish(k.surface('granite apron',0xbfbcb3,.07,.69,.087),'promenade'));
    const coping=k.surface('honed stone',0xbab8ad,.05,.68,.104);
    const steel=k.surface('satin handrails',0xaab5b9,.57,.32,.205);
    const slot=magnoliaPavingLight(exteriorFinish(k.surface('drain covers',0xadafa6,.42,.53,.24),'promenade'),'grate');
    const tread=magnoliaPavingLight(exteriorFinish(k.surface('washed treads',0xd1c5ac,.11,.67,.12),'promenade'),'step');
    const light=k.surface('recessed edge diffusers',0xffb264,.06,.37,1.11);
    magnoliaLake(k,{paving,coping,steel,light,slot,tread},islandWidth/2,islandDepth/2);
    return k.complete();
  },
};

// Marcus Bredt's close view of the flared feet and the lit roof from
// across the lake. Use the original loft, including its triangle diagonal,
// as the fixing surface. Joint and frame widths are visual estimates.
// https://www.gooood.cn/shanghai-oriental-sports-center-gmp.htm
export const magnoliaArchDetails: ShanghaiSite = {
  key: 'orientalSportsMagnoliaArches',
  ways: [],
  requires: [447994710],
  build(lots, material, font) {
    const { centre, angle }=axes(lots);
    const origin: Point=[Math.fround(centre[0]),Math.fround(centre[1])];
    const k=sportsVenue('Magnolia arch details',origin,angle,lots,material,font);
    const silver=k.surface('folded light trims',0xaab9c1,.56,.39,.18);
    const stone=k.surface('splayed plinths',0xe1e2dc,.16,.56,.26);
    const light=k.surface('roof light liners',0xb2c5ca,.24,.31,1.04);

    for (let i=-6;i<=6;i++) {
      const x=i*pitch;
      for (const s of sides) {
        const { lip, ridge }=support(x,s);
        const pad=(a: V): V=>[x+(a[0]-x)*1.32,ground,s*46.45+(a[2]-s*46.45)*1.32];
        const cut=(a: V,b: V): V=>{
          const p=blend(a,b,.184/(b[1]-ground));
          // Half a millimetre for the two independently quantised meshes.
          return [x+(p[0]-x)*1.0007,p[1],s*46.45+(p[2]-s*46.45)*1.0007];
        };
        function face(a: V,b: V,c: V,d: V) {
          // The top of the shoe follows both triangles of each panel.
          const l=pad(a), r=pad(d), seam=cut(d,b);
          k.tri(stone,l,r,seam);
          k.tri(stone,l,seam,cut(a,b));
          k.tri(stone,r,cut(d,c),seam);
        }
        for (const d of sides) {
          const a=lip(2+d,0), b=lip(2+d,1/7), rear=ridge(0), high=ridge(1/7);
          const p=middle(a,rear,d), q=middle(b,high,d);
          face(a,b,lip(2,1/7),lip(2,0));
          face(a,b,q,p);
          face(p,q,high,rear);

          // Sloping surrounds meet the existing housings flush at 66 mm.
          const fixture=(u: number,h: number,v: number): V=>[x+1.62*d+u,ground+h,s*46.27+v];
          const ring=(w: number,h: number,v: number)=>[
            fixture(-w,h,-v),fixture(w,h,-v),fixture(w,h,v),fixture(-w,h,v),
          ];
          const outer=ring(.346,0,.567), inner=ring(.24,.066,.46);
          for (let j=0;j<4;j++) {
            const next=(j+1)%4;
            k.quad(silver,outer[j],inner[j],inner[next],outer[next]);
          }
          for (const v of [-.202,0,.202]) {
            k.band(silver,fixture(-.179,.0815,v),fixture(.179,.0815,v),[0,.013,.018]);
          }
        }
      }

      if (i===6) break;
      // The twelve roof valleys taper to the narrow points between
      // adjacent arches. The glazing beads terminate at each rail.
      const gutter=(z: number)=>{
        const side=section(x,z), mid=side[4];
        const width=Math.abs(z)>=54 ? .009 : .058;
        const edge=(d: number)=>plus(mid,[d*width,.115,0]);
        return { mid, edge, sides:[side[3],section(x+pitch,z)[1]] };
      };
      for (let j=-10;j<10;j++) {
        const a=gutter(6*j), b=gutter(6*(j+1));
        for (const d of sides) k.quad(silver,a.mid,b.mid,b.edge(d),a.edge(d));
        k.quad(silver,a.edge(-1),b.edge(-1),b.edge(1),a.edge(1));
        if (j>=-7 && j<7) continue;
        for (let n=0;n<2;n++) {
          const p=a.sides[n], q=b.sides[n];
          k.quad(light,rise(blend(p,a.mid,.003),.083),rise(blend(q,b.mid,.003),.083),
            rise(blend(q,b.mid,.088),.072),rise(blend(p,a.mid,.088),.072));
          const e=j<0 ? b : a;
          const r=blend(e.sides[n],e.mid,.088);
          k.quad(silver,e.mid,e.edge(sides[n]),rise(r,.072),r);
        }
      }
    }
    return k.complete();
  },
};
