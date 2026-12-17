import { ShapeUtils, Vector2, Vector3 } from 'three';
import type { HardwarePalette } from './hardwareMold';
import { axes, type Mold, turn, X, Y, Z } from './speedMold';

/** Shared manufacturing details for the two electronic cubes. Coordinates
 * are in the 56-unit render envelope. The board layout is illustrative:
 * the product plates show the outer boards but not a PCB assembly drawing. */
export const EC = {
  pcb: 157, chip: 158, gold: 159, nickel: 160, lens: 161, cell: 162, led: 163,
  red: 164, orange: 165, white: 166, yellow: 167, green: 168, blue: 169,
} as const;
export const boardPalette: HardwarePalette = {
  [EC.pcb]: [0x104c71, 'plastic'], [EC.chip]: [0x172033, 'rubber'],
  [EC.gold]: [0xd8aa50, 'metal'], [EC.nickel]: [0xc1c5d0, 'metal'],
  [EC.lens]: [0xdce6f4, 'clear'], [EC.cell]: [0x9a9da9, 'metal'],
  [EC.led]: [0x87ddff, 'clear'], [EC.red]: [0xd62a23, 'plastic'],
  [EC.orange]: [0xff7318, 'plastic'], [EC.white]: [0xf2f3f1, 'plastic'],
  [EC.yellow]: [0xf9df19, 'plastic'], [EC.green]: [0x2bd34f, 'plastic'],
  [EC.blue]: [0x114fc8, 'plastic'],
};
export const cornerAxis = new Vector3(1, 1, 1).normalize();
export const edgeAxis = new Vector3(1, 0, 1).normalize();
export const crossBlade = new Vector3(1, 0, -1).normalize();
export const facePoles = axes.flatMap(a => [a, a.clone().negate()]);

/** Thin cuboid in a local plane, e.g. a board component, tab or printed mark. */
export function block(m: Mold, id: number, center: Vector3, normal: Vector3, along: Vector3,
                      width: number, height: number, depth: number, light = .68) {
  const vectors = [along, normal.clone().cross(along), normal];
  const sizes = [width / 2, height / 2, depth / 2];
  for (let i = 0; i < 3; i++) {
    const u = (i + 1) % 3, v = (i + 2) % 3;
    for (const s of [-1, 1]) {
      const n = vectors[i].clone().multiplyScalar(s);
      const p = center.clone().addScaledVector(n, sizes[i]);
      const corner = (a: number, b: number) => m.vertex(p.clone().addScaledVector(vectors[u], sizes[u] * a)
        .addScaledVector(vectors[v], sizes[v] * b), n, id, light);
      const a = corner(-1,-1), b = corner(1,-1), c = corner(1,1), d = corner(-1,1);
      m.triangle(a,b,c);
      m.triangle(a,c,d);
    }
  }
}

export const WIRE_SIDES = 8;

// The end turns stay close wound against the washers. Only the free
// middle turns take up the changing gap between them.
export function coilProgress(u: number) {
  return Math.min(1, Math.max(0, (u - .135) / .73));
}

// Reserve a full wire diameter per turn, even at maximum compression.
export function coil(m: Mold, id: number, z0: number, z1: number, radius: number, wire: number, turns: number, topRadius = radius) {
  const count = Math.round(turns * 28);
  const solid = (wire * 2 + .008) * turns;
  let last: number[] = [];
  for (let i = 0; i <= count; i++) {
    const a = i / count * turns * 2 * Math.PI;
    const z = z0 + solid * i / count + (z1 - z0 - solid) * coilProgress(i / count);
    const radial = new Vector3(Math.cos(a), Math.sin(a), 0);
    const p = radial.clone().multiplyScalar(radius + (topRadius - radius) * i / count).setZ(z);
    const row = Array.from({length: WIRE_SIDES}, (_, j) => {
      const t = j * 2 * Math.PI / WIRE_SIDES;
      const n = radial.clone().multiplyScalar(Math.cos(t)).setZ(Math.sin(t));
      return m.vertex(p.clone().addScaledVector(n, wire), n, id, .7);
    });
    if (last.length) m.link(last, row);
    if (i === 0 || i === count) for (let k = 2; k < row.length; k++) m.triangle(row[0], row[k-1], row[k]);
    last = row;
  }
}

/** Triangulate a face containing real through holes or recessed seats. */
export function sheet(m: Mold, id: number, outline: Vector2[], holes: Vector2[][],
                      point: (p: Vector2) => Vector3, normal: Vector3, shade = .6) {
  const vertices = [...outline, ...holes.flat()].map(p => m.vertex(point(p), normal, id, shade));
  for (const [a,b,c] of ShapeUtils.triangulateShape(outline, holes))
    m.triangle(vertices[a], vertices[b], vertices[c]);
}

export function circle(center: Vector2, radius: number, segments = 24) {
  return Array.from({length: segments}, (_, j) => {
    const a = j * 2 * Math.PI / segments;
    return center.clone().add(new Vector2(Math.cos(a),Math.sin(a)).multiplyScalar(radius));
  });
}

export function padPlane(w: number, plane: number, lo: number, hi: number, edge: boolean) {
  const u = axes[(w+1)%3], v = axes[(w+2)%3];
  const normal = axes[w].clone().multiplyScalar(edge ? Math.sign(plane) : -1);
  const outline = [new Vector2(lo,lo), new Vector2(hi,lo), new Vector2(hi,hi), new Vector2(lo,hi)];
  const point = (p: Vector2) => axes[w].clone().multiplyScalar(plane).addScaledVector(u,p.x).addScaledVector(v,p.y);
  return { u, v, normal, outline, point };
}

// Continuous rounded loft, used for the bifurcated edge and arched rails.
export function loft(m: Mold, id: number, rings: Vector3[][], light = .61) {
  let prev: number[] = [];
  rings.forEach((points, i) => {
    const above = rings[i+1] ?? points, below = rings[i-1] ?? points;
    const row = points.map((p,j) => {
      const tangent = points[(j+1)%points.length].clone().sub(points[(j+points.length-1)%points.length]);
      const slope = above[j].clone().sub(p).normalize().add(p.clone().sub(below[j]).normalize());
      return m.vertex(p, tangent.cross(slope).normalize(), id, light);
    });
    if (prev.length) m.link(prev,row);
    prev = row;
  });
}

function sensorBoard(m: Mold, axis: Vector3, moyu: boolean, index: number) {
  const u = new Vector3(axis.y, axis.z, axis.x), v = axis.clone().cross(u);
  const point = (x: number, y: number, z: number) => axis.clone().multiplyScalar(z).addScaledVector(u,x).addScaledVector(v,y);
  const radius = moyu ? 5.17 : 3.58;
  turn(m,axis,EC.pcb,[[5.57,0],[5.57,radius-.12],[5.67,radius],[5.99,radius],[6.04,radius-.08],[6.04,0]],32);
  // A pair of encoder tracks around the central bearing on MoYu; a Hall
  // package under the alternating pole rotor on the contactless XMD.
  if (moyu) {
    for (const r of [2.74, 3.2]) {
      turn(m,axis,EC.gold,[[6.05,r-.1],[6.05,r+.1]],36);
      for (let j = 0; j < 8; j++) {
        const a = Math.PI/4 * j + (r < 3 ? .18 : 0);
        const t = u.clone().multiplyScalar(-Math.sin(a)).addScaledVector(v,Math.cos(a));
        block(m,EC.gold,point(Math.cos(a)*r,Math.sin(a)*r,6.08),axis,t,.49,.32,.08);
      }
    }
  } else {
    block(m,EC.chip,point(0,0,6.32),axis,u,3,3,.54);
    block(m,EC.pcb,point(0,0,6.615),axis,u,2.41,2.41,.07);
    for (const side of [-1,1]) for (let i=-3; i<=3; i++) {
      block(m,EC.gold,point(i*.37,side*1.82,6.15),axis,u,.17,.73,.19);
      block(m,EC.gold,point(side*1.82,i*.37,6.15),axis,u,.73,.17,.19);
    }
    turn(m,axis,EC.nickel,[[6.84,0],[6.84,1.81],[7.41,1.81],[7.41,0]],24);
  }
  const parts = moyu ? 12 : 4;
  for (let j = 0; j < parts; j++) {
    const a = Math.PI * 2*j/parts + (moyu ? 0 : Math.PI/4);
    const d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
    const p = axis.clone().multiplyScalar(6.26).addScaledVector(d, radius-.77);
    const tangent = axis.clone().cross(d);
    // The tiny MLCCs have tin endcaps and exposed solder lands.
    block(m,j % 3 === 0 ? EC.chip : EC.white,p,axis,tangent,1.13,.59,.4);
    for (const sign of [-1,1])
      block(m,EC.nickel,p.clone().addScaledVector(tangent,.53*sign),axis,tangent,.17,.62,.44);
    if (!moyu) {
      block(m,EC.gold,p.clone().addScaledVector(d,-.42).addScaledVector(axis,-.18),axis,d,.8,.075,.055);
      // Short polished rails tie each four-point sensor bracket to the
      // clear case, with the cell visible in the space between brackets.
      const bracket = point(Math.cos(a)*3.39,Math.sin(a)*3.39,6.85);
      block(m,EC.nickel,bracket,axis,d,.81,.98,1.46);
      turn(m,axis,EC.gold,[[.72,.47],[.81,.47],[.89,.36],[.89,0]],12,bracket);
    }
  }
  // Four bonded flex links go around the cell to the two polar boards.
  if (index === 2 || index === 3) return;
  for (const sign of [-1,1]) {
    const center = axis.clone().addScaledVector(Y,sign).multiplyScalar(4.6);
    const n = center.clone().normalize();
    block(m,EC.gold,center,n,n.clone().cross(Y).normalize(),1.92,3.4,.12);
  }
}

// Six curved PC panels meet at the cube-sphere boundaries. Each one has a
// true arm opening. The electronics are built first so the clear skin can be
// layered last in the same render batch.
function shell(m: Mold, axis: Vector3, radius: number, throat: number) {
  const u = new Vector3(axis.y,axis.z,axis.x), v = axis.clone().cross(u);
  let prev: number[] = [];
  for (let i=0; i<=10; i++) {
    const row = Array.from({length: 48}, (_,j) => {
      const a = j*Math.PI/24, x = Math.cos(a), y = Math.sin(a);
      const t = .24 + i/10 * (1/Math.max(Math.abs(x),Math.abs(y)) - .24);
      const n = axis.clone().addScaledVector(u,x*t).addScaledVector(v,y*t).normalize();
      const point = n.clone().multiplyScalar(radius);
      if (point.dot(axis)>throat) point.addScaledVector(axis,throat-point.dot(axis));
      return m.vertex(point, n, EC.lens,.81);
    });
    if (prev.length) m.link(prev,row);
    prev = row;
  }
  turn(m,axis,EC.lens,[[throat-.75,2.94],[throat-.1,2.78],[throat+.04,2.61],
    [throat+.04,2.27],[throat-.17,2.13],[throat-.62,2.13]],36);
}

/** Electronics common to the six faces; no core-to-edge repulsion. MoYu
 * has eight corner sockets. Tornado AI puts magnets in the feet instead. */
export function smartCore(m: Mold, family: 'moyu' | 'xmd' | 'aolong-v5' | 'super-weilong', withMagnets = true) {
  const moyu = family !== 'xmd';
  const radius = moyu ? 9.78 : 9.8;
  // Cell, dielectric band, control module, radio and LED.
  turn(m,Y,EC.cell,[[-3.97,0],[-3.97,4.73],[-3.7,4.95],[3.67,4.95],[3.95,4.65],[3.95,0]],32);
  turn(m,Y,EC.chip,[[-3.59,4.94],[-3.36,5.01],[-3.2,5.01],[-3.02,4.94]],32);
  block(m,EC.pcb,new Vector3(0,4.23,0),Y,X,8.88,8.7,.4);
  block(m,EC.chip,new Vector3(0,4.84,0),Y,X,4.3,4.3,.79);
  block(m,EC.nickel,new Vector3(3.2,4.79,0),Y,X,1.22,2.78,.71);
  for (let i=0; i<4; i++) {
    const d = new Vector3(i<2?1:-1,0,i%2?1:-1).normalize();
    block(m,EC.led,d.clone().multiplyScalar(7.6),d,Y,1.43,1.6,.48);
    block(m,EC.nickel,d.clone().multiplyScalar(7.16),d,Y,1.59,1.83,.42);
  }
  facePoles.forEach((axis,i) => {
    sensorBoard(m,axis,moyu,i);
    const id = EC.red + i;
    const seat = radius - .66;
    turn(m,axis,EC.chip,[[6.7,1.8],[6.7,2.41],[7.09,2.66],[seat,2.66],[seat+.24,2.48]],28);
    turn(m,axis,EC.nickel,[[seat-.5,2.27],[seat-.2,2.65],[seat-.02,2.57],[seat-.02,2.04]],32);
    turn(m,axis,id,[[seat-.18,2.02],[seat+.21,2.33],[radius+.02,2.3],[radius+.21,2.17],
      [radius+.21,1.72],[radius+.1,1.62],[radius-.18,1.62]],32);
    // A keyed end, short retaining groove and reinforcing splines.
    // ZiiCube Super WeiLong V2 AI 09 shows the entire blue and yellow
    // spindles. The equivalent Super AoLong AI 12 has a clear spindle.
    const stem = moyu && family !== 'super-weilong' ? EC.lens : id;
    turn(m,axis,stem,[[7.38,0],[7.38,1.72],[9.64,1.72],[10.01,1.48],[22.6,1.48],
      [22.71,1.31],[23.12,1.31],[23.28,1.15],[24.45,1.15],[24.55,1.33],[25.03,1.33],
      [25.18,1.1],[25.18,0]],24);
    const u = new Vector3(axis.y,axis.z,axis.x);
    for (const sign of [-1,1]) {
      const n = u.clone().multiplyScalar(sign);
      block(m,stem,axis.clone().multiplyScalar(15.59).addScaledVector(n,1.46),n,axis,8.99,.56,.23);
    }
    if (moyu) {
      // The collar and the short key share the colour of the face.
      turn(m,axis,id,[[8.52,2.29],[8.57,2.69],[9.26,2.72],[9.39,2.62],[9.41,2.31]],28);
      if (family === 'aolong-v5') {
        // The coloured key projects beyond the keeper. Leave room below
        // the snap-on lid at 26.74, including the lip of the charging face.
        turn(m,axis,id,[[23.11,.85],[24.76,.85],[24.98,1.23],[25.16,1.31],[26.21,1.31],
          [26.37,1.16],[26.39,.57],[26.31,.47],[25.91,.47],[25.86,.38],[25.86,0]],24);
      } else turn(m,axis,id,[[23.11,.88],[25.09,.88],[25.24,.75],[25.24,0]],16);
      turn(m,axis,EC.nickel,[[7.78,.74],[23.16,.74],[23.16,0]],16);
      turn(m,axis,EC.chip,[[6.37,3.89],[6.87,3.72],[7.02,3.53],[7.07,2.82]],24);
      turn(m,axis,EC.gold,[[6.95,3.31],[7.09,3.26],[7.09,3.09],[7.06,3.03]],28);
    } else {
      turn(m,axis,EC.white,[[6.48,3.34],[6.81,3.76],[7.56,3.53],[7.82,3.32],[7.82,2.62]],36);
      turn(m,axis,EC.nickel,[[8.82,2.52],[9.11,2.91],[9.29,2.92],[9.39,2.78],[9.41,2.24]],32);
      turn(m,axis,EC.nickel,[[7.82,1.12],[23.04,1.12],[23.11,.97],[23.11,0]],16);
      // Split tabs on the opposite pair of keys.
      const v = axis.clone().cross(u);
      for (const sign of [-1,1]) {
        const d = v.clone().multiplyScalar(sign);
        block(m,stem,axis.clone().multiplyScalar(17.83).addScaledVector(d,1.45),d,axis,7.38,.88,.26);
      }
    }
  });
  if (moyu && withMagnets) for (const x of [-1,1]) for (const y of [-1,1]) for (const z of [-1,1]) {
    const n = new Vector3(x,y,z).normalize();
    turn(m,n,EC.chip,[[7.12,2.54],[7.51,2.91],[8.77,2.53],[9.65,1.97]],8);
    turn(m,n,EC.chip,[[6.7,1.32],[7.48,1.99],[9.42,1.96],[9.91,1.76],[9.94,1.39],[9.46,1.39]],24);
    turn(m,n,EC.nickel,[[9.39,1.38],[9.93,1.38],[10.05,1.27],[10.05,0]],28);
  }
  if (!moyu) {
    // Amber cell sleeve and the two halves of the diagonal frame
    // distinguish the Qiyi transparent hub from the MoYu black spider.
    turn(m,Y,EC.cell,[[-3.05,4.93],[-2.96,5.28],[2.92,5.28],[3.05,4.93]],36);
    const hoop = new Vector3(1,1,0).normalize();
    turn(m,hoop,EC.lens,[[-.35,radius-.96],[-.26,radius-.24],[.26,radius-.24],[.35,radius-.96]],52);
    for (const sign of [-1,1]) {
      const n = new Vector3(1,-1,1).normalize().multiplyScalar(sign);
      turn(m,n,EC.nickel,[[6.79,.98],[8.67,.98],[8.76,.89],[8.76,.68],[8.63,.57],[7.58,.57]],24);
      turn(m,n,EC.gold,[[8.18,.53],[8.49,.53],[8.57,.44],[8.57,0]],16);
      block(m,EC.chip,n.clone().multiplyScalar(8.581),n,hoop,.7,.15,.04);
    }
  }
  // QiYi plate 23 gives 20.5 mm across the sphere. Retain that outside
  // diameter and trim only the six shaft openings for the centre bearings.
  const outside = moyu ? radius : 20.5*28/55.5;
  for (const axis of facePoles) shell(m,axis,outside,radius);
  turn(m,moyu ? Y : cornerAxis,EC.lens,[[-.14,outside-.04],[-.07,outside+.075],[.07,outside+.075],[.14,outside-.04]],64);
}

/** The ports belong to the yellow face, not to the other five centres.
 * The tiny contact depth and carrier behind each hole are inferred from
 * the side-by-side views of the charging base and perforated cover. */
export function contactSeats(m: Mold, offset: number, socket: number, contact: number) {
  for (const sx of [-1,1]) for (const sy of [-1,1]) {
    const o = new Vector3(sx*offset,sy*offset,0);
    const lower = 19.31, r = .85;
    turn(m,Z,socket,[[lower,.51],[lower,r-.14],[lower+.13,r],[26.19,r],[26.31,r-.09],
      [26.31,.69],[26.21,.59],[25.48,.59],[25.48,0]],24,o,.56);
    turn(m,Z,contact,[[25.5,.54],[25.71,.54],[25.79,.47],[25.79,0]],24,o,.52);
  }
}

// Four sleeves occupy the corners of the yellow cup, outside the swept
// radius of the 16 teeth. The narrow end follows the taper of its wall.
export const moyuPorts = { all: false, offset: 5.86, radius: .82 } as const;
export function moyuContactSeats(m: Mold, socket: number, contact: number) {
  const { offset } = moyuPorts;
  for (const x of [-offset,offset]) for (const y of [-offset,offset]) {
    const origin = new Vector3(x,y,0);
    turn(m,Z,socket,[[19.34,0],[19.34,.30],[22.23,.53],[24.64,.72],[26.18,.72],
      [26.28,.65],[26.28,.56],[26.18,.49],[25.43,.49],[25.43,0]],24,origin);
    turn(m,Z,contact,[[19.35,0],[19.35,.22],[24.87,.22],[25.23,.44],[25.65,.44],
      [25.73,.38],[25.76,.25],[25.76,0]],20,origin,.58);
  }
}
