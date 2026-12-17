import { Vector2, Vector3 } from 'three';
import type { HardwareMold, HardwarePalette } from './hardwareMold';
import { block, circle, facePoles, moyuContactSeats, sheet } from './smartCore';
import { axes, type Mold, turn, X, Y, Z } from './speedMold';
import type { WeiLongVersion } from './weiLongVersions';

// The eight electrically addressable diffusers occupy the same diagonal
// sockets as the eight magnets of the unlit V11 AI. Bits are +X,+Y,+Z.
const led = 240;
const P = {
  pc: 248, clear: 249, silver: 250, graphite: 251, pcb: 252, brass: 253, cell: 254,
  red: 255, orange: 256, white: 257, yellow: 258, green: 259, blue: 260,
  ceramic: 261, gasket: 262, seat: 268, contact: 269,
};
export const chargingSurfaces = [P.seat, P.contact];

const palette: HardwarePalette = {
  [P.pc]: [0xe0e6eb, 'clear'], [P.clear]: [0xf5f7fc, 'clear'],
  [P.silver]: [0xc8c9d1, 'metal'], [P.graphite]: [0x282533, 'rubber'],
  [P.pcb]: [0x11364d, 'plastic'], [P.brass]: [0xe3a54e, 'metal'],
  [P.cell]: [0x969ba1, 'metal'], [P.ceramic]: [0xded9ce, 'plastic'],
  [P.red]: [0xde1628, 'plastic'], [P.orange]: [0xfe6809, 'plastic'],
  [P.white]: [0xe2e1df, 'plastic'], [P.yellow]: [0xeafd14, 'plastic'],
  [P.green]: [0x0cd53a, 'plastic'], [P.blue]: [0x0e55cc, 'plastic'],
  [P.gasket]: [0x18161c, 'ink'], [P.seat]: [0xefe7d5, 'plastic'],
  [P.contact]: [0xd6a04f, 'metal'],
};
const litPalette: HardwarePalette = {
  ...palette, [P.pcb]: [0x1b4032, 'plastic'], [P.seat]: [0xf0edda, 'clear'],
  ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [led+i, [0xf1ead9, 'plastic']])),
};

// Modelling units normalised to 56 across. Relative diameters based on the
// exposed white and yellow stalks in ZiiCube WeiLong-11-Ai-08/09/10.
const radius = 9.78, poleR = 1.89, collarR = 2.87;

/** One quadrant between a shaft and a diagonal socket. Its outer contour
 * follows two face boundaries and exactly 120 degrees of the socket bore.
 * The three neighbouring quadrants leave the lens or magnet unobstructed. */
function panel(m: Mold, axis: Vector3, u: Vector3, v: Vector3) {
  const diagonal = axis.clone().add(u).add(v).normalize();
  const a = axis.clone().multiplyScalar(2).sub(u).sub(v).normalize();
  const b = u.clone().sub(v).normalize();
  const end = Math.sqrt(radius*radius - poleR*poleR);
  const arc = Array.from({ length: 9 }, (_, i) => {
    const t = (4-i)*Math.PI/12;
    return diagonal.clone().multiplyScalar(end)
      .addScaledVector(a,poleR*Math.cos(t)).addScaledVector(b,poleR*Math.sin(t));
  });
  const side = (s: Vector3, p: Vector3) => {
    const start = axis.clone().add(s).setLength(radius);
    return Array.from({ length: 5 }, (_, j) => start.clone().lerp(p,j/5).setLength(radius));
  };
  const border = [...side(u,arc[0]), ...arc, ...side(v,arc[8]).reverse()];
  const start = Math.sqrt(radius*radius - collarR*collarR);
  let last: number[] = [];
  for (let i=0; i<=6; i++) {
    const row = border.map((p,j) => {
      const t = j*Math.PI/(2*(border.length-1));
      const n = axis.clone().multiplyScalar(start)
        .addScaledVector(u,collarR*Math.cos(t)).addScaledVector(v,collarR*Math.sin(t))
        .lerp(p,i/6).normalize();
      return m.vertex(n.clone().multiplyScalar(radius),n,P.pc,.89);
    });
    for (let j=1; j<last.length; j++) {
      m.triangle(last[j-1],last[j],row[j]);
      m.triangle(row[j],row[j-1],last[j-1]);
    }
    last = row;
  }
}

// Same maker's CN111939552B figs 1–3 and CN111939551B figs 2–4 show
// the segmented encoder, rotor and flex layout. The V11 board population,
// battery dimensions and conductor paths inside the case are estimates.
function encoder(m: Mold, n: Vector3, u: Vector3, v: Vector3) {
  turn(m,n,P.pcb,[[5.29,0],[5.29,4.98],[5.37,5.06],[5.78,5.06],[5.78,0]],32);
  const radial = (t: number) => u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t));
  for (let j=0; j<6; j++) {
    const angle = j*Math.PI/3;
    // Six arcuate copper lands, separated by insulating gaps.
    let last: number[] = [];
    for (let k=0; k<=5; k++) {
      const d = radial(angle+(k-2.5)*.165);
      const row = [2.16,3.69].map(r => m.vertex(n.clone().multiplyScalar(5.8).addScaledVector(d,r),n,P.brass,.85));
      if (last.length) m.link(last,row,[false,true]);
      last = row;
    }
    const d = radial(angle), t = n.clone().cross(d);
    const pad = n.clone().multiplyScalar(6.02).addScaledVector(d,4.45);
    block(m,j%2 ? P.graphite : P.ceramic,pad,n,t,1.26,.68,.49);
    for (const s of [-1,1]) block(m,P.silver,pad.clone().addScaledVector(t,s*.61),n,t,.22,.71,.53);
    const solder = radial(angle+Math.PI/6);
    const tangent = n.clone().cross(solder);
    for (let pad=0; pad<4; pad++) {
      const p = n.clone().multiplyScalar(5.84).addScaledVector(solder,4.52).addScaledVector(tangent,(pad-1.5)*.34);
      block(m,P.silver,p,n,solder,.55,.19,.14,.79);
    }
    if (j%2 === 0) block(m,P.brass,n.clone().multiplyScalar(5.94).addScaledVector(d,2.23),n,d,2.61,.39,.21);
  }
  // Gold wiper yoke with two round fixing holes, visible in the V11 AI
  // launch cutaway at 13.35 s. The dark board is visible through the slots.
  const outline = [new Vector2(-2.91,-1.8),new Vector2(2.91,-1.8),
    new Vector2(2.91,-.76),new Vector2(2.16,-.5),new Vector2(-2.16,-.5),new Vector2(-2.91,-.76)];
  const holes = [-1,1].map(s => circle(new Vector2(s*2.29,-1.16),.35,12));
  sheet(m,P.brass,outline,holes,p => n.clone().multiplyScalar(6.056).addScaledVector(u,p.x).addScaledVector(v,p.y),n,.83);
  turn(m,n,P.graphite,[[5.82,.8],[5.82,1.79],[6.35,1.79],[6.35,.8]],24);
}

function arm(m: Mold, n: Vector3, i: number, guided: boolean) {
  const u = new Vector3(n.y,n.z,n.x), v = n.clone().cross(u);
  const colour = P.red+i;
  const plastic = colour === P.white ? P.clear : colour;
  encoder(m,n,u,v);
  turn(m,n,P.pc,[[6.07,3.81],[6.32,3.96],[6.89,3.96],[7.26,3.65],
    [7.35,3.39],[7.35,1.86]],36);
  turn(m,n,colour,[[6.21,3.94],[6.34,4.03],[6.81,4.03],[6.93,3.94]],36);
  turn(m,n,colour,[[7.54,3.32],[7.66,3.65],[8.29,3.65],[8.68,3.27],
    [8.68,2.84],[8.41,2.84],[8.19,3.21],[7.54,3.32]],36);
  for (const side of [u,v]) for (const sign of [-1,1]) {
    const d = side.clone().multiplyScalar(sign);
    const p = n.clone().multiplyScalar(7.37).addScaledVector(d,3.61);
    block(m,colour,p,d,n,2.02,.62,.32);
    block(m,P.graphite,p.clone().addScaledVector(n,.75),d,n,.22,.32,.36);
  }
  turn(m,n,P.pc,[[8.27,3.12],[8.92,3.11],[9.36,collarR],[9.46,2.73],[9.46,2.08],[8.48,2.08]],36);
  turn(m,n,guided ? P.clear : plastic,[[8.37,1.12],[8.37,1.94],[9.51,1.94],[9.63,2.08],
    [9.9,2.08],[10.02,1.93],[10.02,1.13]],32,undefined,.82);
  // Faceted drive, a relieved neck and opposing latch ears on the tip.
  // The square-on view of MY8336 in plate 06 distinguishes these from the
  // transparent retaining washer, which stays at the spherical housing.
  turn(m,n,plastic,[[6.24,0],[6.24,1.94],[8.36,1.94],[8.48,1.12],[11.95,1.12],
    [12.22,1.19],[20.42,1.19],[20.71,.81],[22.08,.81],[22.16,.86],[24.99,.86],
    [25.18,.79],[25.25,.67],[25.25,0]],8,undefined,.8);
  for (const sign of [-1,1]) {
    const d = u.clone().multiplyScalar(sign);
    const base = n.clone().multiplyScalar(23.38).addScaledVector(d,.92);
    block(m,plastic,base,d,n,2.41,.74,.41,.8);
    block(m,plastic,base.clone().addScaledVector(n,1.14).addScaledVector(d,-.1),d,n,.52,.74,.32,.82);
  }
  if (!guided && colour === P.white) {
    // Narrow black registration ring and its tongue pointing to green.
    turn(m,Y,P.gasket,[[9.48,2.17],[9.48,2.86],[9.55,2.86],[9.55,2.17]],48);
    let last: number[] = [];
    for (let k=0; k<=8; k++) {
      const t = .29+k*.041;
      const d = new Vector3(0,Math.cos(t),Math.sin(t));
      const row = [-.33,.33].map(x => m.vertex(d.clone().multiplyScalar(9.83).setX(x),d,P.gasket,1));
      if (last.length) m.link(last,row,[false,true]);
      last = row;
    }
    const flex = new Vector3(0,.805,.593).normalize();
    block(m,P.brass,flex.clone().multiplyScalar(9.61),flex,X,.72,1.18,.19);
  }
  for (const s of [-1,1]) for (const t of [-1,1])
    panel(m,n,u.clone().multiplyScalar(s),v.clone().multiplyScalar(t));
}

// The three transparent braces visible in WeiLong-11-Ai-08 point into
// the gaps between the shafts. Each flares out towards the equator.
function brace(m: Mold, n: Vector3, d: Vector3) {
  const t = n.clone().cross(d);
  const at = (a: number) => n.clone().multiplyScalar(Math.cos(a)).addScaledVector(d,Math.sin(a));
  const direction = at(.375), tangent = t.clone().cross(direction);
  block(m,P.pc,direction.clone().multiplyScalar(9.19),direction,tangent,3.93,1.34,.71);
  for (const side of [-1,1]) {
    let last: number[] = [];
    for (let j=0; j<=4; j++) {
      const normal = at(.175+j*.099);
      const row = [[.27,9.38],[.27,9.61],[.42,9.61],[.42,9.38]].map(([w,r],k) => {
        const p = normal.clone().multiplyScalar(r).addScaledVector(t,side*(w+j*.072));
        const s = normal.clone().multiplyScalar(k===1 || k===2 ? 1 : -1);
        return m.vertex(p,s.addScaledVector(t,k<2 ? -side : side).normalize(),P.silver,.63);
      });
      if (last.length) m.link(last,row);
      last = row;
    }
  }
  const end = at(.566);
  block(m,P.silver,end.clone().multiplyScalar(9.48),end,t,1.38,.19,.29);
}

function socket(m: Mold, i: number, guided: boolean) {
  const n = new Vector3(i&4 ? 1 : -1,i&2 ? 1 : -1,i&1 ? 1 : -1).normalize();
  turn(m,n,P.pc,[[6.31,1.56],[6.31,2.05],[7.15,2.19],[8.53,2.12],[9.6,poleR],
    [9.77,1.78],[9.8,1.32],[9.62,1.21],[7.34,1.21]],24);
  for (const dir of axes) {
    const d = dir.clone().multiplyScalar(Math.sign(n.dot(dir))).addScaledVector(n,-Math.sqrt(1/3)).normalize();
    if (!guided) {
      brace(m,n,d.negate());
      continue;
    }
    const t = n.clone().cross(d);
    const normal = n.clone().multiplyScalar(8.72).addScaledVector(d,3.25).normalize();
    const along = t.clone().cross(normal);
    const rib = normal.clone().multiplyScalar(9.08);
    block(m,P.pc,rib,normal,along,3.17,1.32,.81);
    for (const side of [-1,1]) {
      block(m,P.silver,rib.clone().addScaledVector(t,side*.48),normal,along,3.01,.14,.32);
    }
    block(m,P.silver,rib.clone().addScaledVector(along,1.37),normal,t,1.23,.24,.36);
  }
  if (guided) {
    const t = n.clone().cross(Y).normalize();
    const up = n.clone().cross(t);
    block(m,P.pcb,n.clone().multiplyScalar(8.86),n,t,2.84,1.98,.62);
    block(m,P.ceramic,n.clone().multiplyScalar(9.34),n,t,2.71,1.89,.34);
    for (const s of [-1,1]) {
      const edge = n.clone().multiplyScalar(9.53).addScaledVector(t,s*1.1);
      for (const h of [-.51,0,.51]) {
        const pad = edge.clone().addScaledVector(up,h);
        block(m,P.silver,pad,n,t,.37,.32,.08);
        block(m,P.graphite,pad.addScaledVector(n,.065),n,t,.25,.27,.09);
      }
    }
    turn(m,n,P.graphite,[[9.52,.79],[9.64,.79],[9.64,.63],[9.52,.63]],24);
    turn(m,n,led+i,[[9.5,0],[9.5,.63],[9.72,.63],[9.85,.49],[9.91,0]],24,undefined,1);
    turn(m,n,P.clear,[[9.5,.89],[9.68,.88],[9.89,.72],[10.03,.43],[10.05,0]],24);
  } else {
    turn(m,n,P.graphite,[[7.38,0],[7.38,1.52],[9.83,1.52],[9.91,1.43],[9.91,1.19],[9.82,1.19]],24);
    turn(m,n,P.silver,[[9.61,0],[9.61,1.19],[9.95,1.19],[10.05,1.09],[10.05,0]],24,undefined,.82);
  }
}

function seam(m: Mold) {
  // The split line ends at the shaft openings on the equator.
  const stop = Math.asin(collarR/radius);
  for (let i=0; i<4; i++) {
    let last: number[] = [];
    for (let j=0; j<=14; j++) {
      const t = i*Math.PI/2+stop+j/14*(Math.PI/2-2*stop);
      const d = new Vector3(Math.cos(t),0,Math.sin(t));
      const row = [-.16,-.09,.09,.16].map(y => {
        const p = d.clone().multiplyScalar(Math.abs(y) > .1 ? 9.73 : 9.88).setY(y);
        return m.vertex(p,d.clone().setY(7*y).normalize(),P.clear,.9);
      });
      if (last.length) m.link(last,row,[false,false,false,true]);
      last = row;
    }
  }
}

export function weiLongSmart(variant: WeiLongVersion): Pick<HardwareMold, 'core'|'chargingSeat'|'palette'> {
  return {
    palette: variant.guided ? litPalette : palette,
    chargingSeat(m) { moyuContactSeats(m,P.seat,P.contact); },
    core(m) {
      turn(m,Y,P.cell,[[-4.68,0],[-4.68,4.43],[-4.43,4.78],[3.31,4.78],[3.59,4.51],[3.59,0]],32);
      turn(m,Y,P.graphite,[[-3.97,4.77],[-3.9,4.85],[-3.52,4.85],[-3.42,4.77]],32);
      block(m,P.pcb,new Vector3(0,3.84,0),Y,X,8.46,8.46,.43);
      block(m,P.graphite,new Vector3(0,4.52,0),Y,X,4.8,4.8,.93);
      for (const s of [-1,1]) for (const d of [X,Z]) {
        const n = d.clone().multiplyScalar(s);
        const link = n.clone().add(Y).normalize();
        block(m,P.brass,link.clone().multiplyScalar(6.34),link,link.clone().cross(Y).normalize(),1.63,2.45,.16);
      }
      facePoles.forEach((n,i) => arm(m,n,i,variant.guided));
      for (let i=0; i<8; i++) socket(m,i,variant.guided);
      seam(m);
    },
  };
}
