import type { Face, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { east, north, south, west, type France } from './space-shanghai-expo-france-kit';

// Ferrier's mantilla is detached from the building by about three metres.
// The preserved white finish was remade in formed aluminium in 2021.
// Diamond centres alternate by one half pitch on successive rows. Turning
// the upper courses in over the south roof gives a much deeper roll there.
const heights = [.53, 2.59, 4.65, 6.71, 8.76, 10.8, 12.81, 14.74, 16.57, 18.19, 19.43, 20.21];
const inset   = [  0,    0,    0,    0,    0,   .01,   .05,   .16,   .38,   .77,  1.46,  2.59];
const roll    = [  0,    0,    0,    0,    0,   .09,   .34,   .94,  2.04,   3.7,  5.89,  8.47];
const divisions = 176, topRow = heights.length-1;
const wrap = (u: number) => (u % divisions + divisions) % divisions;
const value = (v: number, series: number[]) => {
  const j = Math.min(Math.floor(v), topRow-1);
  return series[j] + (v-j)*(series[j+1]-series[j]);
};

// The two low skirts over the water end in rakes. Each break occurs at
// a mesh junction, so no member is cut back through the centre of a bay.
function bottomRow(u: number) {
  const k = wrap(u);
  if (k>=58 && k<=78) return Math.max(0,60-k,k-76);
  if (k>=134 && k<=170) return Math.max(0,136-k,k-168);
  return 2;
}

// Forty half pitches across each long side, thirty-six along each return.
// Three full bays round each corner. The two faces have the same stations,
// including where the upward-facing top edge turns into the roof.
function lattice(u: number, v: number, depth: number): Vec3 {
  const i = wrap(u), y = value(v,heights);
  const s = value(v,inset), southRoll = value(v,roll);
  const setback = depth * Math.min(1, (11.5-v)/2.3);
  const a = 35.2-s-setback, n = -32.2+s+setback, b = 32.2-southRoll-setback;
  const r = 5.1-.38*s-setback;
  const arc = (x: number, z: number, angle: number): Point => [x+r*Math.cos(angle), z+r*Math.sin(angle)];
  let xz: Point;
  if (i < 40) xz = [(a-r)*(i/20-1),n];
  else if (i < 46) xz = arc(a-r,n+r,(i-46)*Math.PI/12);
  else if (i < 82) xz = [a,n+r+(i-46)*(b-n-2*r)/36];
  else if (i < 88) xz = arc(a-r,b-r,(i-82)*Math.PI/12);
  else if (i < 128) xz = [(a-r)*(1-(i-88)/20),b];
  else if (i < 134) xz = arc(-a+r,b-r,(i-122)*Math.PI/12);
  else if (i < 170) xz = [-a,b-r-(i-134)*(b-n-2*r)/36];
  else xz = arc(-a+r,n+r,(i-158)*Math.PI/12);
  return [xz[0],y-depth*Math.min(1,Math.max(0,(v-7.8)/3.2)),xz[1]];
}

export function mantle({ m }: France) {
  // A solid frame around each aperture shares its outer edge exactly
  // with the next. There are no crossing, coplanar diagonal box faces.
  for (let v=0; v<=topRow; v++) {
    for (let u=1-v%2; u<divisions; u+=2) {
      const cell: Point[] = [[u-1,v],[u,v+1],[u+1,v],[u,v-1]];
      const edge = cell.filter(([i,j]) => j>=bottomRow(i) && j<=topRow);
      if (edge.length<3) continue;
      const centre = edge.reduce((sum,p)=>sum+p[1],0)/edge.length;
      const aperture: Point[] = edge.map(([i,j]) => [
        u+(i-u)*.887, centre+(j-centre)*(edge.length===3?.813:.887),
      ]);
      const front = edge.map(p=>lattice(...p,0)), back = edge.map(p=>lattice(...p,.31));
      const lip = aperture.map(p=>lattice(...p,0)), reveal = aperture.map(p=>lattice(...p,.31));
      for (let i=0; i<edge.length; i++) {
        const j = (i+1)%edge.length;
        m.white.quad(front[i],front[j],lip[j],lip[i]);
        m.return.quad(back[j],back[i],reveal[i],reveal[j]);
        m.return.quad(lip[i],lip[j],reveal[j],reveal[i]);
        const atRail = ([a,b]:Point) => b===bottomRow(a);
        if ((atRail(edge[i]) && atRail(edge[j])) || (edge[i][1]===topRow && edge[j][1]===topRow)) {
          m.white.quad(front[j],front[i],back[i],back[j]);
        }
      }
    }
  }
  // The rods behind the lace terminate at real exterior wall lines. On
  // the upper south roll they land on the flat roof, not in the gallery.
  for (const [face, width, distance] of [
    [south,58,32.2], [north,58,32.2], [west,52,35.2], [east,52,35.2],
  ] as const) {
    const bays = width===58 ? 20 : 18;
    for (let j=1; j<bays; j+=2) {
      const u = (j-bays/2)*(width===58 ? 3.01 : 3);
      for (const row of [2,6,8]) {
        const h = heights[row], d = distance-(face===south ? roll[row] : inset[row]);
        m.dark.strut(face(u,h,d-.15), face(u,h,distance-3.16), .089);
      }
    }
  }
}

// South and west identification plates stand off the open lattice on
// small dark rails. The two word groups follow the photographed lockup.
export function facadeName(k: France, f: Face, u: number, y: number, d: number, scale = 1) {
  const { m, panel, print } = k;
  function line(t: string, x: number, h: number, w: number, a: number, white=false) {
    panel(m.recess,f,u+x*scale,y+h*scale,d-.055,w*scale+.07,a*scale+.049,.108);
    print(white?m.milk:m.plaster,f,t,u+x*scale,y+h*scale,d+.011,w*scale,a*scale);
  }
  line("Centre d'Art",-2.47,1.08,4.46,.793);
  line('Rodin',-1.58,-.033,2.68,.984);
  line('上海',-1,-1.25,1.52,.748);
  panel(m.frame,f,u,y,d,.099*scale,3.53*scale,.094);
  line('MUSEE',1.74,1.015,2.968,.864,true);
  line('RODIN',1.74,-.034,2.97,.84,true);
  line('PARIS',1.74,-1.104,2.97,.81,true);
  for (const h of [-1.08,1.06]) {
    m.dark.strut(f(u-4.4*scale,y+h*scale,d-.091),f(u+3.16*scale,y+h*scale,d-.091),.092);
    for (const x of [-2,2]) m.dark.strut(f(u+x*scale,y+h*scale,d-.062),f(u+x*scale,y+h*scale,d-2.82),.095);
  }
}

export function outerSkin(k: France) {
  const { m, panel, plate, pane, box } = k;
  // The four opal walls are behind the lace. Interrupt their vertical
  // seams for narrow recessed windows and at the ground-floor shops.
  for (const [f,span,out,base] of [
    [south,64.36,29.16,4.68], [north,64.36,29.16,4.68],
    [west,58.22,32.16,4.68], [east,58.22,32.16,4.68],
  ] as const) {
    const count = f===north || f===south ? 16 : 14;
    const bay = span/count;
    for (let j=0; j<count; j++) {
      const x = (j+.5-count/2)*bay;
      const slots = (j+2)%5===0 || (f===south && j===12);
      const hi = 16.87;
      const highSill = j%3===0 ? 12.64 : 10.01;
      function skin(b: number, t: number) {
        panel(m.screen,f,x,(b+t)/2,out-.069,bay-.02,t-b,.138);
        for (let i=-2;i<3;i++) {
          const u=x+i*bay/5;
          m.sheet.strut(f(u,b,out+.004),f(u,t,out+.004),.023);
        }
      }
      if (slots) {
        skin(base,highSill);
        skin(highSill+1.51,hi);
        panel(m.dark,f,x,highSill+.755,out-.34,bay-.015,1.505,.15);
        pane(m.glass,f,x-bay*.484,x+bay*.484,highSill+.044,highSill+1.462,out-.043);
        for (const h of [highSill,highSill+1.497]) panel(m.frame,f,x,h,out-.077,bay-.009,.082,.53);
        for (const dx of [-.493,0,.493]) panel(m.frame,f,x+dx*bay,highSill+.751,out-.129,.061,1.46,.29);
      } else skin(base,hi);
      // Both open portals have jambs instead of diagonal braces. The
      // north-east stair also needs its own clear return at grade.
      const door = (f===south && j===6) || (f===east && j===10);
      if (door) {
        const u=f===south ? -3.86 : 14.445;
        const half=f===south ? 3.69 : 2.39;
        for (const dx of [-half,half]) {
          panel(m.frame,f,u+dx,2.432,out+.087,.176,4.473,.192);
        }
      } else if (j%2===0) {
        const delta = bay*.537;
        m.frame.strut(f(x-delta,.19,out+.142),f(x+delta,4.667,out+.142),.198);
        m.frame.strut(f(x+delta,4.66,out+.142),f(x+2.91*delta,.194,out+.142),.198);
      }
      if (f===north || f===west || (f===east && (x>19 || x<-10))) {
        panel(m.vent,f,x,2.43,out-.245,bay-.028,4.41,.39);
        panel(m.dark,f,x-bay*.49,2.39,out-.015,.072,4.29,.077);
      }
      if (j%2===1) {
        // Warm exterior grazers tucked into the perimeter beam.
        panel(m.lamp,f,x,4.71,out+.116,.807,.049,.102);
      }
    }
    for (const [h,thickness] of [[4.62,.22],[16.91,.19]]) {
      panel(m.frame,f,0,h,out-.021,span+.081,thickness,.209);
    }
  }
  // Leave the courtyard sky open. A raised strip of plant rooms and
  // screened equipment is on the road side in the post-retrofit aerial.
  plate(m.sheet,-32.14,32.14,18,29.16,16.98,.36);
  plate(m.sheet,-32.14,-16.2,-14.4,18,16.98,.36);
  plate(m.sheet,19.2,32.14,-14.4,18,16.98,.36);
  plate(m.sheet,-32.14,-16.2,-29.16,-14.4,16.98,.36);
  plate(m.sheet,-16.2,32.14,-29.16,-14.4,18.81,.36);
  box(m.sheet,-16.24,17.734,-21.78,.149,1.79,14.751);
  box(m.screen,7.95,17.723,-14.444,48.34,1.81,.104);
  box(m.screen,7.95,17.75,-29.109,48.28,1.825,.091);
  box(m.screen,32.074,17.755,-21.753,.116,1.819,14.714);
  box(m.sheet,-20.147,17.86,-25.318,7.897,1.914,5.902);
  box(m.sheet,2.1,19.177,-25.31,52.41,.74,5.918);
  for (let i=0;i<8;i++) {
    const x=-19.4+i*6.272;
    box(m.frame,x,19.757,-25.93,4.846,.429,2.56);
    for (const t of [-1,1]) {
      k.drum(m.vent,x+t*1.23,20.003,-25.93,.886,.092,.902,12);
      k.drum(m.frame,x+t*1.23,20.067,-25.93,.243,.071,.24,8);
    }
    box(m.vent,x,19.116,-22.323,5.77,.579,.13);
  }
  for (let i=0;i<3;i++) {
    const x=25.28+i*1.25;
    k.drum(m.frame,x,20.021,-26.54,.288,1.062);
    k.drum(m.dark,x,20.557,-26.54,.41,.098);
  }
  for (const [f,l,r,o,h] of [
    [north,-32.06,16.14,29.05,18.81], [north,16.21,32.06,29.05,16.98],
    [east,-29,14.37,32.03,16.98], [east,14.47,29,32.03,18.81],
    [south,-32.06,32.06,29.05,16.98], [west,-29,29,32.03,16.98],
  ] as const) {
    const bays = Math.ceil((r-l)/3.21);
    for (let a=0;a<=bays;a++) {
      const u=l+(r-l)*a/bays;
      m.frame.strut(f(u,h-.095,o),f(u,h+.654,o),.052);
    }
    m.frame.strut(f(l,h+.662,o),f(r,h+.662,o),.066);
  }
  facadeName(k,west,16.7,16.42,35.426);
}
