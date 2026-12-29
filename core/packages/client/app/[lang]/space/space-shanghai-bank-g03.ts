import { between, block, front, localFace, offsetPoint, panel, sides, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The 11-storey river petal of Junkang Financial Plaza. G02 owns the OSM
// multipolygon. This is its second outer ring in the local Huangpu survey,
// relative to [-3107,8947]. The other four rings have the same relation ID.
// https://www.openstreetmap.org/relation/14895239
// https://www.gooood.cn/shanghai-junkang-finacial-plaza-by-cctn-architectural-design.htm
// https://m.fx361.com/news/2021/0415/20110165.html
const ninth: Plan = [
  [-8.7,-20.7], [7.1,-20.4], [19.2,-1.2], [13.9,12.8], [12.7,15.6], [9.3,17.7],
  [5.5,18.4], [3.7,18.4], [-17.7,9.4], [-16.7,-15.7], [-15.2,-19], [-12.7,-20.1],
];
// CCTN's first, third and ninth floor plans. Pin the courtyard and both
// bridge faces while the projecting river corner opens towards the west.
const third: Plan = [
  ...ninth.slice(0,4), [11.5,14.8], [8,15.7], [4.9,15.2], [1.1,13.9],
  [-11.5,3.7], [-14.9,-11.1], [-14.1,-16.4], [-12.1,-19.2],
];
const retail: Plan = [
  ...ninth.slice(0,4), [10.1,6.2], [5.1,10], [11.5,20], [10,23], [-2.4,29.8],
  [-20.7,-2.2], [-13.6,-6.6], [-14.5,-11.8], [-13,-17.3],
];

function leaf(t: number): Plan {
  const p = third.map((a,i) => between(a,ninth[i],t));
  return p.flatMap((a,i) => (i >= 4 && i <= 6) || i >= 10 ?
    [between(a,p[i-1],.24), between(a,p[(i+1)%p.length],.24)] : [a]);
}

function rim(p: Plan, out: number) {
  const loop = [p[p.length-1], ...p, p[0]];
  return p.map((_,i) => offsetPoint(loop,i+1,-out));
}

function join(m: Members, p: Plan, y: number, q: Plan, h: number) {
  const up = ([x,z]: Plan[number], level: number): Vec3 => [x,level,z];
  p.forEach((a,i) => {
    const j = (i+1)%p.length;
    m.quad(up(a,y),up(q[i],h),up(q[j],h),up(p[j],y));
  });
}

function strip(m: Members, f: Face, a: number, b: number, bottom: number, top: number, depth: number) {
  m.quad(f(a,bottom,depth),f(b,bottom,depth),f(b,top,depth),f(a,top,depth));
}

export const bankG03: ShanghaiSite = {
  key: 'bankG03', ways: [], requires: ['relation/14895239'],
  build(lots, material) {
    const { g, finish, group } = block('Junkang A river petal', [-3107,8947], lots, material);
    g.group.position.y = -.44;
    const batch = (...args: Parameters<typeof finish>) => new Members(g,finish(...args));
    const glass = batch('Low iron glass',0x476675,.48,.2,.14);
    const shadow = batch('Spandrel and recess',0x213542,.35,.35,.075);
    const sky = batch('Cool blinds',0x86a2ae,.32,.28,.55);
    const champagne = batch('Champagne shades',0xd6c5a9,.52,.32,.16);
    const metal = batch('Vertical pipes',0xa59b8d,.63,.29,.13);
    const room = batch('Office backing',0xb7b2a8,.15,.38,.95);
    const lamp = batch('Recessed lights',0xffdfae,.17,.32,1.85);
    const ivory = batch('Courtyard ribs',0xe6e4dd,.32,.39,.22);
    const planting = batch('Roof planting',0x66784d,.02,.86,.045);

    // The consultant gives alternating 2200 and 800 mm panes. Fit the
    // residual widths to each tangent, including the tight curved returns.
    // https://www.forcitis.com/case/office-hotel/201.html
    function facade(plan: Plan, floor: number) {
      const y = floor*4.5;
      sides(plan,(a,b,edge,w) => {
        const f = front(a,b);
        const n = Math.max(1,Math.round(w/3)), pitch = w/n;
        strip(shadow,f,-w/2,w/2,y+3.59,y+4.19,0);
        strip(metal,f,-w/2,w/2,y+.06,y+.25,0);
        for (let j=0;j<n;j++) {
          const l = j*pitch-w/2, r = l+pitch, split = l+pitch*2.2/3;
          const bay = Math.floor((j+(floor+edge)%3)/3);
          const zone = (bay*13+edge*11+floor*7+(floor*edge)%5)%19;
          const lit = zone < (floor < 2 ? 9 : 6) && pitch > 1.8;
          const pane = lit ? (zone%2 ? sky : room) : zone < 16 ? glass : shadow;
          const depth = lit ? -.29 : 0;
          if (pitch > 1.8) {
            strip(pane,f,l,split,y+.25,y+3.59,depth);
            strip(zone%3 ? glass : sky,f,split,r,y+.25,y+3.59,0);
            strip(metal,f,split-.035,split+.035,y+.21,y+3.64,.034);
          } else {
            strip(pane,f,l,r,y+.25,y+3.59,0);
          }
          if (lit) {
            for (const u of [l,split]) {
              const near = u === l ? 0 : depth, far = u === l ? depth : 0;
              shadow.quad(f(u,y+.25,near),f(u,y+.25,far),f(u,y+3.59,far),f(u,y+3.59,near));
            }
            for (const h of [y+.25,y+3.59]) {
              const start = h < y+1 ? 0 : depth, end = h < y+1 ? depth : 0;
              metal.quad(f(l,h,start),f(split,h,start),f(split,h,end),f(l,h,end));
            }
            const blind = (j*5+edge+floor*2)%7;
            strip(lamp,f,l+.24,split-.19,y+3.22+blind*.02,y+3.29+blind*.02,-.24);
            if (blind > 1) strip(glass,f,l,split,y+.25,y+.48+blind*.15,-.09);
            if (blind === 3 || blind === 5) {
              strip(metal,f,l,split,y+2.72,y+3.59,-.06);
              strip(shadow,f,l+.37,split-.27,y+1.13,y+1.52,-.18);
            }
          }
          // Folded profile of a slim projecting tube, with the rear face
          // against the glazing. One belongs to each pair of panes.
          for (const s of [-1,1]) {
            const u = s<0 ? l-.054 : l, v = s<0 ? l : l+.054;
            const d = s<0 ? .025 : .146, e = s<0 ? .146 : .025;
            metal.quad(f(u,y+.09,d),f(v,y+.09,e),f(v,y+4.21,e),f(u,y+4.21,d));
          }
        }
      });
    }

    // Ground and irrigated roof of the two-storey retail wing.
    g.extrude({points:rim(retail,.79)},-.66,.62,champagne.material);
    g.extrude({points:rim(retail,.28)},-.06,.17,metal.material);
    const approach = front(retail[1],retail[2]);
    for (let i=0;i<2;i++) {
      facade(retail,i);
      g.extrude({points:rim(retail,.44)},4.5*(i+1)-.31,.43,champagne.material);
    }
    const garden: Plan = [[-19.9,-1.94],[-14.7,-4.85],[1.2,22.9],[-3.7,26.1]];
    g.extrude({points:garden},9.11,.18,planting.material);
    const shop = front(retail[8],retail[9]);
    for (let j=-8;j<=8;j++) {
      panel(g,shop,[.065,1.13,.065],[j*2.17,9.67,.05],metal.material);
    }
    panel(g,shop,[34.9,.083,.096],[0,10.22,.05],champagne.material);
    panel(g,shop,[34.9,.24,.18],[0,9.22,.05],metal.material);
    panel(g,shop,[7.95,.4,1.84],[-4,3.63,.86],champagne.material);
    panel(g,shop,[7.4,.08,1.29],[-4,3.4,.84],lamp.material);
    panel(g,shop,[8.3,.47,2.1],[-4,-.09,1.43],metal.material);
    for (let i=-2;i<=2;i++) {
      panel(g,shop,[.1,3.48,.43],[-4+i*1.6,1.83,.22],champagne.material);
      if (i<2) panel(g,shop,[1.5,3.32,.08],[-3.2+i*1.6,1.8,.22],Math.abs(i+.5)<1 ? sky.material : glass.material);
    }
    for (const s of [-1,1]) panel(g,shop,[.045,1.03,.12],[-4+s*.21,1.43,.31],champagne.material);
    // Courtyard entry, framed glazed doors and illuminated soffit.
    panel(g,approach,[9.1,.34,2.9],[0,4,1.35],metal.material);
    panel(g,approach,[8.6,.075,2.2],[0,3.8,1.41],lamp.material);
    panel(g,approach,[9.4,.45,3.3],[0,-.09,1.52],metal.material);
    for (const s of [-1,1]) {
      panel(g,approach,[.34,3.9,.34],[4.22*s,1.94,2.54],champagne.material);
      panel(g,approach,[2.45,3.38,.25],[s*1.25,1.82,.21],shadow.material);
      panel(g,approach,[2.29,3.16,.06],[s*1.25,1.84,.36],sky.material);
      panel(g,approach,[.045,.95,.09],[s*.24,1.54,.43],champagne.material);
    }
    panel(g,approach,[5.03,.15,.6],[0,3.43,.23],champagne.material);

    const opening = [0,.055,.19,.4,.69,.89,1,1,1];
    const levels = opening.map(leaf);
    g.extrude({points:levels[0]},8.81,.28,metal.material);
    levels.forEach((p,i) => {
      const y = (i+3)*4.5;
      facade(p,i+2);
      const next = levels[i+1] ?? p, lip = rim(next,.67);
      // Deep overhang on the river corner. All soffits reach the glazing
      // below, so the six step changes do not leave open undersides.
      join(metal,p,y-.31,lip,y-.27);
      // The lamp and trim abut instead of sharing a coplanar face.
      join(lamp,lip,y-.27,lip,y-.206);
      join(champagne,lip,y-.206,lip,y-.015);
      join(metal,lip,y-.015,next,y+.06);
    });
    const roof = levels[8];
    g.extrude({points:roof},49.42,.09,metal.material);
    const ledge = rim(roof,.04);
    join(champagne,ledge,49.5,ledge,49.9);
    const inside = rim(roof,-.35);
    join(champagne,ledge,49.9,inside,49.9);
    join(metal,inside,49.9,inside,49.5);
    const crown = rim(roof,-.38);
    join(champagne,crown,51.95,crown,52.4);
    const rail = rim(roof,-.79);
    join(champagne,crown,52.4,rail,52.4);
    join(metal,rail,52.4,rail,51.95);
    join(metal,rail,51.95,crown,51.95);
    sides(crown,(a,b,_,span) => {
      const count = Math.max(1,Math.ceil(span/6.3));
      for (let j=0;j<count;j++) {
        const [x,z] = between(a,b,j/count);
        metal.strut([x,49.5,z],[x,52.4,z],.165);
      }
    });
    // Set the lift overrun and plant along the axis of the core on plan.
    const axis = localFace(1.1,-2.9,1.03);
    panel(g,axis,[14.8,4.72,6.9],[0,51.86,0],ivory.material);
    panel(g,axis,[15.1,.17,7.16],[0,54.265,0],metal.material);
    for (const s of [-1,1]) {
      for (let j=0;j<5;j++) panel(g,axis,[9.8,.21,.13],[0,52+j*.35,s*3.49],shadow.material);
      for (const u of [-5,-1.5,2.1,5.6]) {
        panel(g,axis,[2.85,1.36,2.36],[u,50.19,s*5.4],champagne.material);
        panel(g,axis,[2.52,.09,1.99],[u,50.9,s*5.4],shadow.material);
        for (let i=-1;i<=1;i++) panel(g,axis,[2.6,.09,.09],[u,50.97,s*5.4+i*.57],metal.material);
      }
    }

    // The concave west cheek of the skywalk is visible from the river.
    // Both ends tuck 0.4 m into the fixed walls of A and its north neighbour.
    const bridge: Plan = [[-3.05,-26.28],[7.85,-26.28],[6.55,-20.06],[-4.35,-20.06]];
    for (let i=1;i<5;i++) {
      const t = i/5;
      bridge.push([-4.35+t*1.3+.68*Math.sin(t*Math.PI),-20.06-t*6.22]);
    }
    for (const [low,high] of [[0,9],[27,45]]) {
      g.extrude({points:rim(bridge,.065)},low-.49,.64,champagne.material);
      g.extrude({points:rim(bridge,.065)},high-.42,.82,champagne.material);
      g.extrude({points:rim(bridge,-.32)},high+.4,.083,planting.material);
      sides(bridge,(a,b,i,w) => {
        if (i === 0 || i === 2) return;
        const f = front(a,b);
        const bays = Math.max(1,Math.round(w/1.34));
        for (let k=0;k<bays;k++) {
          const l = w*k/bays-w/2, r = l+w/bays;
          strip(metal,f,l-.04,l+.04,low+.14,high-.36,.035);
          for (let y=low;y<high;y+=4.5) {
            strip((i+k+y)%3 ? glass : sky,f,l,r,y+.12,y+4.12,0);
            strip(shadow,f,l,r,y+4.12,y+4.62,0);
            strip(lamp,f,l+.21,r-.19,y+3.63,y+3.71,.013);
          }
        }
      });
    }

    // The shared ground mesh is uncut. A recessed dark grille stands in
    // for the basement floor below the fountain-like white perimeter ribs.
    // https://www.archdaily.com/zh/971856/shang-hai-jun-kang-jin-rong-yan-chang-cctn-design
    const circle = (r: number): Plan => Array.from({length:56},(_,i) =>
      [40+r*Math.cos(i*Math.PI/28),-21+r*Math.sin(i*Math.PI/28)]);
    g.extrude({points:circle(12.9)},-.48,.57,metal.material);
    g.extrude({points:circle(11.08)},.071,.057,shadow.material);
    join(champagne,circle(11.29),.09,circle(11.29),.51);
    join(ivory,circle(11.29),.51,circle(10.82),.51);
    join(metal,circle(10.82),.51,circle(10.82),.123);
    // A narrow light traces the circular centre visible in the aerial
    // night views. Keep the grating above the darker inner well.
    join(lamp,circle(4.23),.156,circle(4.11),.156);
    for (let i=-27;i<=27;i++) {
      const d = i*.396, h = Math.sqrt(10.83**2-d*d);
      strip(metal,localFace(40,-21+d,0),-h,h,.128,.208,0);
      metal.quad([40-h,.208,-21+d],[40+h,.208,-21+d],[40+h,.208,-21+d-.07],[40-h,.208,-21+d-.07]);
    }
    for (let i=0;i<56;i++) {
      const t = Math.PI*i/28;
      const point = (r: number,y: number): Vec3 => [40+r*Math.cos(t),y,-21+r*Math.sin(t)];
      const reach = 1.68+.39*Math.cos(5*t);
      const arc = Array.from({length:6},(_,j) => {
        const a = j*Math.PI*.124;
        return point(11.04-reach*(1-Math.cos(a)),.47+1.86*Math.sin(a));
      });
      ivory.chain(arc,.134,4);
    }
    // Tapered paving connects the shifted centre of the well to the
    // lobby doors. It dies just under the rim without cutting the ground.
    function path(u: number,t: number,h: number) {
      return approach(u-5.71*t,h,3.08+13.65*t);
    }
    const route = [path(-4.6,0,0),path(4.6,0,0),path(4.6,1,0),path(-4.6,1,0)];
    g.extrude({points:route.map(([x,,z])=>[x,z])},-.32,.365,shadow.material);
    for (let i=0;i<11;i++) {
      const a = i/11, b = (i+.976)/11;
      for (const u of [-4.6,-2.3,0,2.3]) {
        const v = u+2.28;
        const stone = (i+Math.round(u/2.3))%5 === 0 ? champagne : metal;
        stone.quad(path(u,a,.068),path(u,b,.068),path(v,b,.068),path(v,a,.068));
      }
      if (i%2 === 0) for (const u of [-4.4,4.31]) {
        lamp.quad(path(u,a,.073),path(u,b,.073),path(u+.09,b,.073),path(u+.09,a,.073));
      }
    }
    for (const m of [glass,shadow,sky,champagne,metal,room,lamp,ivory,planting]) m.flush();
    return group();
  },
};
