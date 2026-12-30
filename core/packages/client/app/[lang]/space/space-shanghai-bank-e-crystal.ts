import {
  between, block, counterclockwise, front, offsetPoint, panel, scaled, sides,
  type Face, type Plan, type Point,
} from './space-shanghai-block';
import { crystalForecourt } from './space-shanghai-crystal-forecourt';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Crystal Plaza, north row. The permits give TOTAL height and storeys.
// 22-01 (T1, T2 and P1), PDF p.88, and 24-01 (T3, T4 and P2), p.102:
// https://static.sse.com.cn/bond/bridge2/disclosure/announcement/c/202606/6fa0b7_20260622_YWN8.pdf
// CBRE pp.1-3: labelled aerial, lobby, typical plan and 12 T1 office floors.
// https://f.tlcollect.com/fr2/420/31851/CRYSTAL_PLAZA_E-FLYER_20200615.pdf
// KPF: 4.5 m floor pitch, rotated fins. SIADR: 22-01, 80 m, 15 storeys.
// https://www.kpf.com/project/crystal-plaza
// https://www.siadr.com/projectdetails/5da8143ae4d1cc032c213eec/
// The north views and the lighting designer's aerial show a high notch at
// the NE corner of T2 but uninterrupted glass there on T1 and T3. The far
// corners, coping levels, plant, setbacks and light output are estimates.
// https://www.wongouyang.com/projects/crystal-plaza/
// https://www.credaward.com/en/project/178552/
// https://litawards.com/winners/winner.php?id=784&mode=hm
type Tower = {
  number: 1 | 2 | 3;
  way: number;
  anchor: Point;
  height: number;
  floors: number;
  podium: number;
  podiumFloors: number;
  bays: [number, number, number, number];
  topNotch: 1 | 3;
  footNotch: 0 | 2;
  entry: number;
  canopy: [width: number, depth: number, shift: number];
};

const pitch = 4.5;
const grade = .21;
const at = ([x, z]: Point, y: number): Vec3 => [x, y, z];

// Orient by geography, not by the map's first node. The four façades
// start at NW, NE, SE and SW respectively, with +Z pointing south.
function northRow(plan: Plan, tower: Tower) {
  const ring = counterclockwise(plan);
  const nw = ring.findIndex(([x,z]) => x < 0 && z < 0);
  const ordered = ring.slice(nw).concat(ring.slice(0, nw));
  if (nw < 0 || ordered.length !== 4 || ordered.some(([x,z], i) =>
    x * (i === 0 || i === 3 ? -1 : 1) <= 0 || z * (i < 2 ? -1 : 1) <= 0)) {
    throw new Error('Review Crystal Plaza footprint and elevations for way/' + tower.way);
  }
  return ordered;
}

function crystal(tower: Tower): ShanghaiSite {
  const { number, way, anchor, height, podium, floors, podiumFloors, topNotch, footNotch } = tower;
  const offices = floors - podiumFloors;
  const deck = podium + offices * pitch;
  const ridge = height - .52, eave = deck + 1.07;
  const notchFoot = podium + 2 * pitch;
  const fold = (q: number) => podium + q * (ridge - podium);
  const fraction = (y: number) => (y - podium) / (ridge - podium);
  const cap = (q: number) => eave + q * (ridge - eave);
  return {
    key: 'bankE1' + number, ways: [way],
    build(lots, material) {
      const { g, outline, finish, group } = block('Crystal Plaza T' + number, anchor, lots, material);
      const plan = northRow(outline(way), tower);
      const loop = [plan[3], ...plan, plan[0]];
      const inset = (i: number, d: number) => offsetPoint(loop, i + 1, d);
      const skin = new Members(g, architecturalGlass(finish('Low iron outer glass', 0x98b6cb, .3, .19)));
      const back = new Members(g, curtain(finish('Office lining', 0x304c61, .33, .24, .011), 'bluecap'));
      const lit = new Members(g, curtain(finish('Occupied office bays', 0x446579, .23, .29, .54), 'bluecap'));
      const shop = new Members(g, curtain(finish('Recessed retail glazing', 0x435b68, .2, .23, .015), 'entrance'));
      const blade = new Members(g, exteriorFinish(finish('Aluminium wings', 0xc1cbd2, .53, .28, .045), 'aluminium'));
      const reveal = new Members(g, finish('Folded returns', 0x627587, .51, .31, .026));
      const frame = new Members(g, finish('Spandrels and joints', 0x192c3d, .39, .31, .016));
      const louvre = new Members(g, exteriorFinish(finish('Plant louvres', 0x364855, .38, .42, .019), 'louvre'));
      const stone = new Members(g, exteriorFinish(finish('Honed entrance stone', 0xc7c7c1, .09, .51, .09), 'cladding'));
      const shade = new Members(g, finish('Window shades', 0x748591, .07, .6, .115));
      const cool = new Members(g, finish('Office coves', 0xbdd6eb, .11, .35, .81));
      const wash = new Members(g, finish('Notch wash', 0xe4edf5, .15, .37, 1.43));
      const lamp = new Members(g, finish('Canopy downlights', 0xffebcc, .09, .31, 1.37));

      // The glazing and lining meet their own mitres independently. The
      // window reveal is deep enough to read at an oblique street angle.
      sides(plan, (a, b, i, width) => {
        const j = (i + 1) % 4, f = front(a,b), count = tower.bays[i];
        const rising = i % 2 === 0;
        const low = rising ? i : j, high = rising ? j : i;
        const clipped = low === footNotch, crownCut = high === topNotch;
        const u = (q: number) => (rising ? .5 - q : q - .5) * width;
        const p = (q: number, y: number, depth = 0) => depth > 0
          ? at(between(inset(low,depth),inset(high,depth),q),y) : f(u(q),y,-depth);
        const start = number * 151 + 37 * i;
        const uv = (q: number, y: number): Point => [start + count * q, 19 * number + (y - podium) / pitch];
        const sheet = (m: Members, bottom: number, top: number, d: number,
          l: number, r: number, leftTop = l, rightTop = r) => {
          // The sloping ends retain their own UVs. One pane is one unit
          // even across the transition to the cut corner.
          const [q0,q1,q2,q3] = rising ? [l,leftTop,rightTop,r] : [r,rightTop,leftTop,l];
          const v0 = p(q0,bottom,d), v1 = p(q1,top,d), v2 = p(q2,top,d), v3 = p(q3,bottom,d);
          m.triangle(v0,v1,v2,...uv(q0,bottom),...uv(q1,top),...uv(q2,top));
          m.triangle(v0,v2,v3,...uv(q0,bottom),...uv(q2,top),...uv(q3,bottom));
        };
        for (let row = 0; row < offices; row++) {
          const floor = podium + row * pitch, sill = floor + .62, head = sill + 3;
          const cut = (y: number) => clipped && row < 2 ? fraction(y) : 0;
          const band = (m: Members, y: number, h: number, d: number) =>
            sheet(m,y,h,d,cut(y),1,cut(h),1);
          band(skin, floor, floor + pitch, 0);
          band(frame, floor, sill, .14);
          band(frame, head, floor + pitch, .14);
          // Recessed heads, sills and joint shadows. Cap the first two
          // floors against the return glazing where the corner is cut.
          for (const y of [sill,head]) {
            const l = cut(y), r = 1;
            const edge = [p(l,y,.14),p(r,y,.14),p(r,y,.8),p(l,y,.8)] as const;
            if ((y === head) === rising) reveal.quad(...edge);
            else reveal.quad(edge[3],edge[2],edge[1],edge[0]);
          }
          if (cut(head)) {
            const a0 = p(cut(sill),sill), a1 = p(cut(head),head);
            const b0 = p(cut(sill),sill,.8), b1 = p(cut(head),head,.8);
            if (rising) frame.quad(a0,b0,b1,a1);
            else frame.quad(a1,b1,b0,a0);
          }
          frame.strut(p(cut(floor),floor,-.027),p(1,floor,-.027),.078,4,.11);
          // Group neighbouring panes by suite. Offset both the UV seed
          // and the bay pattern to avoid mirroring light across elevations.
          const key = number * 41 + row * 23 + i * 13;
          for (let k = 0; k < count;) {
            // Keep the wedge under a cut in the first suite even if
            // the sloping jamb crosses a bay division above the sill.
            const end = Math.min(count,Math.max(Math.ceil(cut(head)*count)+1,k + 4 + (key + k * 7) % 5));
            const left = k ? k / count : cut(sill), leftTop = k ? left : cut(head);
            const right = end / count;
            const value = Math.abs(Math.sin(9.17 * key + k * 17.33) * 1571.73) % 1;
            const occupied = value < (.44 + .2 * Math.cos(row * 4.3 + number));
            sheet(occupied ? lit : back, sill,head,.8,left,right,leftTop,right);
            const from = leftTop + .004;
            if (right - from > .014) {
              if (occupied) sheet(cool,head-.255,head-.07,.47,from,right-.004);
              if (value > .71 || (value > .23 && value < .31)) {
                sheet(shade,head-.31-1.42*value,head-.03,.33,from,right-.004);
              }
            }
            k = end;
          }
        }

        // The diagonal separates slender blue returns from broad silver
        // faces, turned across the same metal wing. Stop each fin at its
        // own intersection with the cut instead of drawing over the void.
        function wing(x: number, y: number, top: number, wide: boolean) {
          if (top - y < .02) return;
          const half = wide ? .184 : .057;
          const d = wide ? .412 : .202;
          const turn = (rising ? 1 : -1) * (wide ? .102 : -.046);
          const l = x + turn - half, r = x + turn + half;
          reveal.quad(f(x-.043,y),f(l,y,d),f(l,top,d),f(x-.043,top));
          reveal.quad(f(r,y,d),f(x+.043,y),f(x+.043,top),f(r,top,d));
          const face = wide ? blade : reveal;
          face.quad(f(l,y,d),f(r,y,d),f(r,top,d),f(l,top,d));
        }
        for (let n = 1; n < count; n++) {
          const q = n / count, axis = u(q), split = fold(q);
          const upper = crownCut ? Math.min(deck,split) : split;
          const lower = clipped && split < notchFoot ? notchFoot : split;
          wing(axis,podium,upper,false);
          wing(axis,lower,cap(q),true);
          if (n % 4 === 0 && upper > podium + pitch) {
            frame.strut(p(q,podium,.34),p(q,upper,.34),.086,4,.61);
          }
        }
        // A continuous dark joint with a separate bright aluminium edge.
        // The facing pieces stop short of each other at real panel joints.
        frame.strut(p(0,podium,-.187),p(1,ridge,-.187),.51,4,.543);
        for (let k = 0; k < offices + 2; k++) {
          const q = (k + .004) / (offices + 2), t = (k + .996) / (offices + 2);
          blade.strut(p(q,fold(q),-.47),p(t,fold(t),-.47),.117,4,.368);
        }
        const peak = p(1,ridge);
        const end = p(crownCut ? fraction(deck) : 1,deck);
        if (rising) louvre.quad(p(0,deck),p(0,eave),peak,end);
        else louvre.quad(end,peak,p(0,eave),p(0,deck));
        // Every corner belongs to its outgoing edge only.
        const cornerBottom = i === footNotch ? notchFoot : podium;
        const cornerTop = i === topNotch ? deck : i % 2 ? ridge : eave;
        reveal.strut(at(a,cornerBottom),at(a,cornerTop),.214);
        const y0 = i % 2 ? ridge : eave, y1 = j % 2 ? ridge : eave;
        blade.quad(at(a,y0),at(a,y0+.52),at(b,y1+.52),at(b,y1));
        blade.quad(at(a,y0+.52),at(inset(i,.67),y0+.52),at(inset(j,.67),y1+.52),at(b,y1+.52));
        frame.quad(at(inset(i,.67),y0+.52),at(inset(i,.67),y0-.22),
          at(inset(j,.67),y1-.22),at(inset(j,.67),y1+.52));
      });

      // Close only the two notches. The upper return recedes to its
      // foot and is lit from below. The lower one is a sloping glazed
      // plane under an exposed triangular soffit, not a decal on glass.
      function notch(i: number, high: boolean) {
        const y = high ? deck : notchFoot;
        const cut = high ? 1 - fraction(deck) : fraction(notchFoot);
        const a = between(plan[i],plan[(i+3)%4],cut);
        const b = between(plan[i],plan[(i+1)%4],cut);
        const edge = (t: number) => at(between(a,b,t),y);
        const tip = at(plan[i],high ? ridge : podium);
        if (high) {
          wash.triangle(edge(0),tip,edge(1));
          for (let k = 0; k < 7; k++) {
            const [x,,z] = edge((k+.5)/7);
            g.box([.32,.14,.28],[x,deck+.074,z],cool.material);
          }
        } else {
          wash.triangle(edge(0),at(plan[i],y),edge(1));
          const mid = (t: number) => at(between(plan[i],between(a,b,t),.5),podium+pitch);
          back.triangle(tip,edge(0),edge(1),0,0,-3,2,3,2);
          reveal.strut(mid(0),mid(1),.087);
          for (let k = 1; k < 6; k++) reveal.strut(tip,edge(k/6),.077);
        }
        blade.strut(edge(0),edge(1),.138);
      }
      notch(topNotch,true);
      notch(footNotch,false);

      // A service deck and screened mechanical enclosures sit beneath
      // the continuous diagonal ridge. Both sets of shading bars meet
      // the ridge at the same station and stay below the permitted tip.
      g.extrude({ points: scaled(plan,.987) },deck-.33,.33,frame.material);
      const roof = plan.map((_,i) => inset(i,.49));
      const cross = number === 1 ? 0 : 2, far = (cross + 2) % 4;
      const ribCount = number === 1 ? 35 : number === 2 ? 32 : 31;
      const crest = (q: number) => at(between(roof[3],roof[1],q),ridge+.18);
      blade.strut(crest(0),crest(1),.65,4,.31);
      for (let k = 1; k < ribCount; k++) {
        const q = k/ribCount;
        const start = at(between(roof[3],roof[cross],q),cap(1-q)+.12);
        const end = at(between(roof[far],roof[1],q),cap(q)+.12);
        blade.chain([start,crest(q),end],.226,4,false,.343);
      }
      const roofFace = front(roof[tower.entry],roof[(tower.entry+1)%4]);
      const [cx,,cz] = roofFace(0,0), [ex,,ez] = roofFace(1,0);
      const plant: Face = (x,y,z=0) => [x*(ex-cx)-z*(ez-cz),y,x*(ez-cz)+z*(ex-cx)];
      for (const side of [-1,1]) {
        const x = 4.32*side;
        panel(g,plant,[7.42,1.79,14.6],[x,deck+.895,0],louvre.material);
        panel(g,plant,[7.65,.16,14.83],[x,deck+1.87,0],reveal.material);
        for (let n = 0; n < 9; n++) {
          panel(g,plant,[7.3,.17,.83],[x,deck+2.03,1.55*(n-4)],frame.material);
        }
        for (let k = 0; k < 8; k++) {
          panel(g,plant,[.19,.077,14.46],[side*8.07,deck+.24+k*.193,0],reveal.material);
        }
      }

      // CREDAWARD ground plan 03: T1 opens west to Yaolong Road. The
      // entries of T2 and T3 face each other across Jiangyao Road.
      // https://www.credaward.com/project/245142/
      // Keep the apron and the clipped retail faces within each tower
      // lot. Do not span the shared blocks or replace T5's garden wing.
      const setback = .97;
      const base = plan.map((_,i) => inset(i,setback));
      const lining = plan.map((_,i) => inset(i,2.04));
      // The plaza mesh lies 0.3485 m below the building datum. Extend
      // the footing beneath it while keeping the finished floor at grade.
      g.extrude({ points: plan },-.41,grade+.41,stone.material);
      g.extrude({ points: plan },podium-.62,.62,frame.material);
      sides(base,(a,b,i,width) => {
        const j = (i+1)%4, f = front(a,b), entrance = i === tower.entry;
        const count = 2*Math.round(width/4.16);
        const [span,projection,shift] = tower.canopy;
        const cap = podium-.62, step = (cap-grade)/podiumFloors;
        const lower = entrance ? Math.min(14.3,cap) : grade;
        const surface = (m: Members, w: number, h: number, d: number, u: number, y: number, z: number) =>
          panel(g,f,[w,h,d],[u,y,z],m.material);
        const rear = (m: Members, y0: number, y1: number, rows: number) =>
          m.quad(at(lining[i],y0),at(lining[i],y1),at(lining[j],y1),at(lining[j],y0),
            number*107+i*31,0,number*107+i*31+count,rows);
        if (entrance) rear(stone,grade,lower,1);
        if (lower < cap) rear(shop,lower,cap,entrance ? 1 : podiumFloors);
        skin.quad(at(a,grade),at(a,cap),at(b,cap),at(b,grade));
        for (let k = 0; k < count; k++) {
          const x = width*(.5-k/count);
          const pier = k % 4 === 0;
          const frontDoor = entrance && Math.abs(x-shift) < 5.53;
          const bottom = frontDoor ? 4.11 : grade;
          surface(pier ? blade : reveal,pier ? .156 : .074,cap-bottom,
            pier ? .355 : .148,x,(cap+bottom)/2,.037);
          if (entrance && pier && !frontDoor) {
            surface(stone,.57,lower-grade,.73,x,(lower+grade)/2,-.59);
          }
          if (!entrance && k % 3 !== 1) {
            const h = step*.73;
            surface(blade,.136,h,.32,x,cap-h/2,.237);
          }
        }
        for (let n = 1; n < podiumFloors; n++) {
          const y = grade + n*step;
          surface(entrance ? reveal : blade,width,entrance ? .096 : .241,.199,0,y,.085);
          if (!entrance) surface(frame,width,.54,.32,0,y-.176,-.67);
        }
        surface(blade,width,.267,.58,0,cap-.128,.168);
        if (entrance) {
          for (const sign of [-1,1]) {
            const edge = sign*width/2, jamb = shift+sign*4.87;
            surface(frame,Math.abs(edge-jamb),.237,.298,(edge+jamb)/2,grade+.119,.021);
          }
        } else surface(frame,width,.237,.298,0,grade+.119,.021);
        if (!entrance) return;
        // Narrow downlights and shadow joints on a suspended metal
        // canopy. The door leaves and handles are exterior detail only.
        surface(blade,span,.345,projection,shift,4.342,projection/2-.05);
        surface(reveal,span-.19,.097,projection-.16,shift,4.123,projection/2-.05);
        for (let n = -6; n <= 6; n++) {
          const x = shift + n*(span-.83)/12;
          surface(frame,.032,.051,projection-.21,x,4.053,projection/2-.054);
          if (n < 6) {
            for (const t of [.31,.83]) {
              surface(lamp,.158,.063,.158,x+(span-.83)/24,4.045,t*projection);
            }
          }
        }
        for (const sign of [-1,1]) {
          const support = shift + sign*span*.384;
          reveal.strut(f(support,4.46,projection-.55),f(support,8.64,.09),.106,8);
          surface(blade,.26,.46,.36,support,8.64,.149);
          const door = shift + sign*3.34;
          for (const leaf of [-1,1]) {
            const x = door + leaf*.743;
            surface(reveal,.089,3.83,.16,x+leaf*.743,grade+1.915,.225);
            surface(blade,.053,1.023,.071,door+leaf*.147,1.583,.421);
            for (const y of [1.103,2.057]) {
              surface(blade,.056,.052,.28,door+leaf*.147,y,.27);
            }
          }
          surface(frame,.067,3.83,.137,door,grade+1.915,.185);
          surface(blade,3.05,.122,.26,door,4.034,.212);
        }
        for (const y of [4.03,lower-.63]) {
          surface(cool,width-.73,.127,.182,0,y,-.78);
        }
      });
      for (const batch of [skin,back,lit,shop,blade,reveal,frame,louvre,stone,shade,cool,wash,lamp]) batch.flush();
      const entry = front(base[tower.entry],base[(tower.entry+1)%4]);
      crystalForecourt({g,finish},tower,plan,entry,setback,grade);
      return group();
    },
  };
}

export const bankE11 = crystal({
  number: 1, way: 862246964, anchor: [-2640.95,10928.24],
  height: 80, floors: 15, podium: 16.8, podiumFloors: 3,
  bays: [25,30,32,34], topNotch: 3, footNotch: 2, entry: 3, canopy: [20.7,5.19,-1.2],
});
export const bankE12 = crystal({
  number: 2, way: 862246966, anchor: [-2567.25,10943.14],
  height: 80, floors: 15, podium: 16.8, podiumFloors: 3,
  bays: [32,31,30,24], topNotch: 1, footNotch: 0, entry: 1, canopy: [18.6,4.93,.85],
});
export const bankE13 = crystal({
  number: 3, way: 862246965, anchor: [-2485.22,10963.73],
  height: 75.8, floors: 14, podium: 23.93, podiumFloors: 4,
  bays: [34,27,30,27], topNotch: 3, footNotch: 2, entry: 3, canopy: [16.4,4.78,.31],
});
