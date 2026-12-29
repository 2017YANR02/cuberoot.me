import {
  Bone,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  Uint8BufferAttribute,
  Vector3,
  type Object3D,
} from 'three';
import { cuts, lookFor, type WorkerLook } from './appearance.ts';
import { companyDesks } from './company-geometry.ts';
import { createPet } from './company-pets.ts';

function closestChair(x: number, z: number) {
  let closest = companyDesks[0]!,
    distance = Infinity;
  for (const desk of companyDesks) {
    const d = (desk.chair.x - x) ** 2 + (desk.chair.y - z) ** 2;
    if (d < distance) {
      closest = desk;
      distance = d;
    }
  }
  return closest;
}

// The compact X5 model batches the chairs with unrelated furniture by finish.
// Only change the individual transforms, never the shared primitive geometries.
function arrangeCompactChairs(root: Object3D) {
  if (root.userData.spaceArchitecture !== 'x5-406' || root.userData.pulledOut) return;
  const matrix = new Matrix4();
  for (const mesh of root.children) {
    if (!(mesh instanceof InstancedMesh)) continue;
    let moved = false;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      const { elements: m } = matrix;
      const y = m[13]!;
      if (y < 0 || y > 0.97) continue;
      const { chair, facing, seat } = closestChair(m[12]!, m[14]!);
      const dx = m[12]! - chair.x,
        dz = m[14]! - chair.y;
      // All part centres lie within 315 mm of the piston. Above the armrests
      // only the backrest belongs to the chair (213+ mm behind the piston).
      if (dx * dx + dz * dz > 0.33 ** 2 || (y > 0.66 && dx * facing.x + dz * facing.y > -0.19)) continue;
      matrix.setPosition(seat.x + dx, y, seat.y + dz);
      mesh.setMatrixAt(i, matrix);
      moved = true;
    }
    if (moved) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
    }
  }
  root.userData.pulledOut = true;
}

/**
 * The 406 export has its chairs pushed under the desks. Each material is one mesh
 * spanning all eight chairs, with vertices already in company world coordinates.
 * Reposition each chair as a rigid piece before the room is placed or batched.
 */
export function arrangeChairs(root: Object3D): void {
  let chairs: Object3D | undefined;
  root.traverse((node) => {
    if (node.userData.spaceId === 'root/x5/chairs') chairs = node;
  });
  if (!chairs) return arrangeCompactChairs(root);
  if (chairs.userData.pulledOut) return;
  chairs.userData.pulledOut = true;
  chairs.traverse((mesh) => {
    if (!(mesh instanceof Mesh)) return;
    const geometry: BufferGeometry = mesh.geometry;
    const p = geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      const closest = closestChair(x, z);
      p.setXYZ(i, x + closest.seat.x - closest.chair.x, p.getY(i), z + closest.seat.y - closest.chair.y);
    }
    p.needsUpdate = true;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  });
}

const tau = Math.PI * 2;
const ink = '#262338',
  cream = '#fff3d8',
  gold = '#ffc663';
const sides = [-1, 1] as const;
type Point = [x: number, y: number, z: number];
type Section = [height: number, halfWidth: number, halfDepth: number, z?: number, x?: number];
type Joint = [x: number, y: number, z: number, radius: number];

// Modelling units are millimetres. The bind pose is centred over the chair piston
// and faces -Z. All fabric, skin and accessories share a single indexed draw.
const pelvis = 0,
  chest = 1,
  head = 2,
  lids = 3,
  left = 4,
  right = 5,
  rotor = 6;
class Tailor {
  bone = pelvis;
  scale = 1;
  origin: Point = [0, 0, 0];
  private points: number[] = [];
  private colors: number[] = [];
  private faces: number[] = [];
  private joints: number[] = [];
  private weights: number[] = [];
  private dye = new Color();

  private vertex([x, y, z]: Point, shade = 1) {
    const {
      origin: [ox, oy, oz],
      scale, dye,
    } = this;
    this.points.push((x * scale + ox) * 0.001, (y * scale + oy) * 0.001, (z * scale + oz) * 0.001);
    this.colors.push(dye.r * shade, dye.g * shade, dye.b * shade);
    this.joints.push(this.bone, 0, 0, 0);
    this.weights.push(1, 0, 0, 0);
  }

  // A flat, outward-facing convex patch, e.g. one sticker or a fabric panel.
  panel(paint: string, points: Point[]) {
    this.dye.set(paint);
    const start = this.points.length / 3;
    points.forEach((p, i) => {
      this.vertex(p);
      if (i >= 2) this.faces.push(start, start + i - 1, start + i);
    });
  }

  private strips(paint: string, count: number, rings: number, sample: (r: number, a: number) => Point) {
    this.dye.set(paint);
    for (let r = 0; r < rings; r++) {
      const start = this.points.length / 3;
      const shade = 0.81 + 0.19 * Math.min(1, (r / (rings - 1)) * 2.6);
      for (let j = 0; j < count; j++) {
        this.vertex(sample(r, (j * tau) / count), shade);
        if (r) {
          const a = start + j,
            b = start + ((j + 1) % count);
          this.faces.push(a - count, a, b, a - count, b, b - count);
        }
      }
    }
  }

  // Smoothly joined cross sections. Smaller exponents give squarer shoe and coat profiles.
  loft(paint: string, sections: Section[], count = 16, power = 1) {
    const shape = (v: number) => Math.sign(v) * Math.abs(v) ** power;
    this.strips(paint, count, sections.length, (r, a) => {
      const [y, rx, rz, z = 0, x = 0] = sections[r]!;
      return [x + rx * shape(Math.cos(a)), y, z + rz * shape(Math.sin(a))];
    });
  }

  oval(paint: string, [x, y, z]: Point, [rx, ry, rz]: Point, tilt = 0, n = 10, yaw = 0) {
    const sin = Math.sin(tilt),
      cos = Math.cos(tilt),
      h = Math.cos(yaw), k = Math.sin(yaw),
      rows = Math.max(4, Math.round(n * 0.6));
    this.strips(paint, n, rows + 1, (r, a) => {
      const b = (r * Math.PI) / rows - Math.PI / 2;
      const u = rx * Math.cos(a) * Math.cos(b),
        v = ry * Math.sin(b);
      const dx = cos * u - sin * v, dz = rz * Math.sin(a) * Math.cos(b);
      return [x + h * dx - k * dz, y + sin * u + cos * v, z + h * dz + k * dx];
    });
  }

  // Rotate each cross-section along the strand without flipping at a vertical tangent.
  cord(paint: string, path: Joint[], count = 7) {
    const q = new Quaternion();
    const cross = new Vector3(1, 0, 0),
      axis = new Vector3(0, 1, 0),
      side = new Vector3();
    this.strips(paint, count, path.length, (r, a) => {
      if (a === 0) {
        const before = path[Math.max(0, r - 1)]!,
          after = path[Math.min(path.length - 1, r + 1)]!;
        const tangent = new Vector3(after[0] - before[0], after[1] - before[1], after[2] - before[2]).normalize();
        cross.applyQuaternion(q.setFromUnitVectors(axis, tangent));
        axis.copy(tangent);
        side.crossVectors(cross, axis);
      }
      const [x, y, z, radius] = path[r]!;
      const u = radius * Math.cos(a),
        v = radius * Math.sin(a);
      return [x + cross.x * u + side.x * v, y + cross.y * u + side.y * v, z + cross.z * u + side.z * v];
    });
  }

  geometry() {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(this.points, 3));
    geo.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    geo.setAttribute('skinIndex', new Uint8BufferAttribute(this.joints, 4));
    geo.setAttribute('skinWeight', new Float32BufferAttribute(this.weights, 4));
    geo.setIndex(this.faces);
    geo.computeVertexNormals();
    return geo;
  }
}

function legs(t: Tailor, style: WorkerLook) {
  const denim = ['#394565', '#474451', '#6c5146', '#324950'][style.index % 4]!;
  t.oval(denim, [0, 554, 45], [158, 96, 126], 0, 16);
  for (const s of sides) {
    const x = 108 * s,
      z = -342 + s * 19;
    // Thigh, bent knee and narrowing shin. The 406 seat is 465 mm high.
    t.cord(
      denim,
      [
        [78 * s, 554, 95, 39],
        [76 * s, 553, 18, 93],
        [84 * s, 552, -113, 83],
        [x, 538, z + 57, 73],
        [x, 521, z + 10, 71],
        [x, 465, z, 64],
        [x, 349, z + 3, 62],
        [x, 156, z + 33, 44],
        [x, 128, z + 33, 46],
        [x, 121, z + 33, 36],
      ],
      12
    );
    t.oval(ink, [x, 111, z + 33], [35, 52, 38]);
    t.loft(
      cream,
      [
        [8, 0, 0, z - 19, x],
        [8, 50, 105, z - 19, x],
        [13, 55, 112, z - 19, x],
        [34, 54, 111, z - 19, x],
        [39, 45, 95, z - 19, x],
      ],
      12,
      0.74
    );
    t.loft(
      style.cloth,
      [
        [33, 54, 108, z - 19, x],
        [57, 52, 105, z - 18, x],
        [79, 49, 91, z - 7, x],
        [97, 46, 60, z + 28, x],
        [102, 34, 44, z + 30, x],
      ],
      12,
      0.74
    );
    for (const d of [0, 17, 34])
      t.cord(
        cream,
        [
          [x - 26, 75 + d * 0.4, z - 64 + d, 2.6],
          [x, 81 + d * 0.4, z - 64 + d, 3.5],
          [x + 26, 75 + d * 0.4, z - 64 + d, 2.6],
        ],
        5
      );
  }
}

function hand(t: Tailor, style: WorkerLook, s: number, elbow: Point, writing = false) {
  const { cloth, skin, colors, index } = style;
  const [ex, ey, ez] = elbow;
  const wrist = 113 * s,
    palm = 99 * s,
    key = -387 + 9 * s;
  t.bone = s < 0 ? left : right;
  t.cord(
    cloth,
    [
      [ex, ey, ez + 39, 16],
      [ex, ey, ez + 17, 49],
      [ex, ey, ez - 26, 56],
      [165 * s, 787, -133, 47],
      [135 * s, 801, -227, 40],
      [wrist, 798, -268, 34],
    ],
    12
  );
  t.cord(
    colors.cloth[1],
    [
      [128 * s, 801, -237, 42],
      [wrist, 797, -272, 37],
      [wrist, 797, -277, 36],
      [wrist, 797, -278, 22],
    ],
    12
  );
  t.cord(
    skin,
    [
      [wrist, 797, -263, 27],
      [wrist, 794, -295, 26],
      [palm, 795, key + 58, 30],
    ],
    10
  );
  t.oval(skin, [palm, 792, key + 55], [45, 22, 47], s * 0.1, 12);
  if (writing) {
    // The index finger folds over the pencil while the middle finger supports it.
    t.cord(skin, [
      [76, 788, -309, 15],
      [52, 788, -336, 14],
      [42, 795, -364, 12],
      [43, 792, -377, 10],
      [47, 787, -386, 2],
    ]);
    t.cord(skin, [
      [76, 799, -330, 11],
      [76, 813, -350, 11],
      [69, 812, -372, 10],
      [65, 806, -381, 8],
      [61, 799, -381, 1],
    ]);
    t.cord(skin, [
      [92, 790, -338, 11],
      [83, 777, -374, 10],
      [73, 768, -385, 9],
      [64, 770, -388, 7],
      [57, 775, -388, 1],
    ]);
    pencil(t);
  } else {
    t.cord(skin, [
      [palm - s * 22, 788, key + 62, 15],
      [palm - s * 45, 782, key + 44, 13],
      [palm - s * 56, 773, key + 32, 9],
      [palm - s * 59, 771, key + 27, 0],
    ]);
  }
  for (let i = writing ? 2 : 0; i < 4; i++) {
    const x = palm + s * (i * 19 - 28),
      tip = key + [0, -6, -1, 10][i]!;
    t.cord(
      skin,
      [
        [x, 794, key + 44, 10],
        [x, 791, tip + 20, 10],
        [x, 779, tip, 9],
        [x, 769, tip - 4, 7],
        [x, 764, tip - 4, 0],
      ],
      7
    );
  }
  if ((index % 2 ? -1 : 1) === s) {
    t.cord(
      ink,
      [
        [wrist, 795, -279, 30],
        [wrist, 795, -297, 30],
        [wrist, 795, -298, 23],
      ],
      10
    );
    t.oval(ink, [wrist, 823, -288], [19, 8, 19]);
    t.oval(style.accent, [wrist, 830, -288], [14, 3, 14]);
  }
}

// The near east desk has a paper notebook and a stack of books instead of a
// keyboard. This pencil is bound to the right hand, resting on the yellow pad.
function pencil(t: Tailor) {
  t.bone = right;
  t.cord(ink, [
    [44, 751, -462, 0],
    [45, 754, -456, 2],
  ]);
  t.cord(cream, [
    [45, 754, -456, 2],
    [48, 763, -440, 7],
  ]);
  t.cord(
    '#f9a73e',
    [
      [48, 763, -440, 7],
      [74, 834, -309, 7],
    ],
    6
  );
  t.cord(gold, [
    [74, 834, -309, 8],
    [75, 840, -301, 8],
  ]);
  t.cord('#e46452', [
    [75, 840, -301, 7],
    [77, 846, -292, 7],
    [77, 848, -289, 0],
  ]);
}

function coat(t: Tailor, style: WorkerLook, y: number, arms: Point[]) {
  const { cloth, colors, bodyScale: w, hoodie, accent } = style;
  const trim = colors.cloth[1];
  t.bone = chest;
  t.loft(
    cloth,
    [
      [549, 0, 0, 35],
      [560, 128 * w, 97, 37],
      [606, 151 * w, 118, 38],
      [630, 146 * w, 116, 37],
      [658, 157 * w, 120, 36],
      [725, 145 * w, 108, 32],
      [y - 110, 155 * w, 109, 20],
      [y - 19, 167 * w, 106, 4],
      [y + 22, 153 * w, 94],
      [y + 45, 103 * w, 80],
      [y + 52, 67, 64],
      [y + 56, 0, 0],
    ],
    20,
    0.84
  );
  t.loft(
    trim,
    [
      [597, 149 * w, 118, 38],
      [605, 153 * w, 120, 38],
      [616, 151 * w, 119, 38],
      [621, 142 * w, 112, 38],
    ],
    20,
    0.84
  );
  t.oval(style.skin, [0, y + 60, -8], [58, 76, 56], 0, 14);
  if (hoodie) {
    t.oval(trim, [0, y - 15, 90], [140 * w, 96, 62], 0, 18);
    t.oval(cloth, [0, y - 14, 109], [126 * w, 80, 59], 0, 18);
    t.cord(trim, [
      [-88 * w, y + 16, 149, 3],
      [-28 * w, y - 39, 165, 4],
      [0, y - 59, 159, 5],
      [46 * w, y - 8, 166, 3],
    ]);
  } else {
    t.cord(trim, [
      [0, y - 159, -89, 3],
      [0, y - 70, -101, 4],
      [0, y + 12, -102, 4],
    ]);
    if (style.style !== 'captain' && style.style !== 'chef') {
      const placket = ['director', 'lotus', 'straw'].includes(style.style) ? -110 : -105;
      for (const d of [29, 61, 93]) t.oval(cream, [0, y - d, placket + d * 0.09], [6, 6, 4], 0, 7);
    }
  }
  arms.forEach(([ex, ey, ez], i) => {
    const s = sides[i]!;
    const sx = 154 * s * w;
    const sleeve = sx * 1.06;
    t.loft(
      cloth,
      [
        [ey - 41, 0, 0, ez, ex],
        [ey - 29, 44, 45, ez, ex],
        [ey, 55, 56, ez, ex],
        [ey + 45, 58, 58, ez + 13, ex],
        [y - 82, 62, 65, -4, sleeve],
        [y - 61, 65, 67, 0, sleeve],
        [y - 24, 66, 69, 1, sx],
        [y + 2, 63, 63, 2, 0.96 * sx],
        [y + 24, 52, 50, 2, 0.91 * sx],
        [y + 37, 28, 29, 1, 0.87 * sx],
        [y + 41, 0, 0, 1, 0.83 * sx],
      ],
      16
    );
    t.loft(
      trim,
      [
        [y - 83, 61, 64, -4, sleeve],
        [y - 81, 65, 68, -4, sleeve],
        [y - 62, 68, 70, 0, sleeve],
        [y - 60, 64, 65, 0, sleeve],
      ],
      16
    );
    if (hoodie) {
      t.cord(trim, [
        [s * 107 * w, y + 9, 88, 39],
        [s * 104 * w, y + 29, 17, 44],
        [s * 83, y + 30, -55, 37],
        [s * 31, y + 1, -98, 22],
        [0, y, -104, 15],
      ]);
      t.cord(cream, [
        [s * 42, y + 12, -110, 4],
        [s * 49, y - 29, -110, 4],
        [s * 40, y - 106 - i * 18, -94, 4],
      ]);
      t.oval(accent, [s * 40, y - 106 - i * 18, -94], [6, 10, 6]);
    } else {
      t.cord(colors.cloth[2], [
        [s * 63, y + 39, 41, 19],
        [s * 77, y + 33, -36, 24],
        [s * 62, y + 13, -81, 27],
        [s * 39, y - 31, -102, 3],
      ]);
    }
    if (i === 0 && style.style !== 'chef' && style.style !== 'antlers') {
      const badge = sx * 0.56;
      t.oval(trim, [badge, y - 74, -95], [26, 26, 11]);
      t.oval(accent, [badge, y - 74, -101], [22, 22, 8]);
      t.cord(cream, [
        [badge + 8, y - 75, -111, 3],
        [badge + 1, y - 81, -111, 3],
        [badge - 10, y - 68, -111, 3],
      ]);
    }
  });
  if (style.style === 'chef') {
    const apron = '#a43a2b', strap = '#743028';
    t.loft(apron, [
      [630, 125 * w, 0, -84], [637, 136 * w, 13, -82], [730, 132 * w, 12, -81],
      [y - 70, 103 * w, 11, -102], [y - 29, 96 * w, 10, -106], [y - 26, 91 * w, 0, -105],
    ], 16, .39);
    t.loft(strap, [[693, 157 * w, 122, 34], [720, 152 * w, 116, 32]], 20, .81);
    for (const s of sides) {
      t.cord(strap, [
        [s * 70, y - 50, -108, 13], [s * 93, y + 26, -80, 14], [s * 108, y + 46, 0, 15],
        [s * 88, y + 24, 78, 14], [-s * 3, y - 71, 124, 14], [-s * 98, 699, 132, 12],
      ]);
      t.oval(gold, [73 * s, y - 44, -119], [9, 9, 5]);
    }
    // A small porcelain cup embroidered on the apron.
    t.loft(cream, [[y - 126, 0, 0, -109], [y - 122, 24, 5, -108],
      [y - 94, 36, 5, -111], [y - 90, 33, 0, -110]], 14);
    t.cord(cream, [[-27, y - 97, -112, 4], [-44, y - 98, -112, 4],
      [-45, y - 111, -111, 4], [-21, y - 118, -109, 4]]);
    t.oval(cream, [0, y - 130, -108], [44, 4, 4]);
  } else if (style.style === 'captain') {
    for (const s of sides) {
      const x = 143 * w * s;
      t.oval(gold, [x, y + 33, 0], [63, 13, 38], -.11 * s);
      t.oval(trim, [x, y + 40, 0], [52, 10, 32], -.11 * s);
      for (const d of [69, 80]) t.loft(gold, [[y - d - 2, 69, 71, -2, 164 * w * s],
        [y - d + 4, 69, 71, -2, 164 * w * s]], 16);
      for (const d of [56, 97, 137]) t.oval(gold, [s * 40, y - d, -104 + d * .10], [7, 7, 5]);
    }
  } else if (style.style === 'antlers') {
    const mint = style.colors.accent;
    t.loft(mint[1], [[y - 26, 75, 72], [y - 10, 138, 144, 8], [y + 35, 120, 111]], 20);
    t.loft(accent, [[y - 6, 117, 118], [y + 9, 148, 147, 8], [y + 40, 122, 124, 4],
      [y + 48, 71, 72]], 24);
    t.oval(accent, [-103, y + 1, -111], [48, 36, 39], -.27, 14);
    t.cord(mint[1], [[-106, y + 4, -95, 33], [-131, y - 15, -119, 28],
      [-165, y - 67, -127, 24], [-176, y - 91, -130, 23]]);
    t.cord(accent, [[-104, y + 5, -106, 33], [-95, y - 43, -127, 28],
      [-107, y - 81, -129, 30], [-96, y - 128, -127, 30]]);
    t.oval(mint[2], [-99, y - 106, -128], [30, 6, 31], -.14);
    for (let i = -2; i <= 2; i++) t.cord(mint[2], [
      [-96 + i * 10, y - 121, -128, 5], [-92 + i * 10, y - 150, -131, 1],
    ]);
  }
}

function rim(t: Tailor, color: string, x: number, y: number, z: number, r: number, width: number) {
  t.cord(
    color,
    Array.from({ length: 17 }, (_, i) => {
      const a = (i * tau) / 16;
      return [x + r * Math.cos(a), y + r * 0.88 * Math.sin(a), z + x * Math.cos(a) * 0.095, width];
    })
  );
}

function face(t: Tailor, style: WorkerLook) {
  const { skin, colors, glasses } = style;
  t.bone = head;
  t.loft(
    skin,
    [
      [-137, 0, 0, -34],
      [-134, 49, 43, -33],
      [-118, 83, 75, -26],
      [-91, 111, 101, -13],
      [-58, 127, 119, -4],
      [-11, 137, 128],
      [38, 134, 124, 2],
      [83, 121, 110, 7],
      [116, 87, 82, 8],
      [141, 45, 43, 8],
      [149, 0, 0, 8],
    ],
    24,
    0.92
  );
  t.oval(skin, [0, -44, -123], [15, 13, 13]);
  t.oval(colors.skin[2], [-3, -41, -134], [7, 4, 3]);
  if ((style.index >>> 1) % 3 === 0) {
    t.loft('#693333', [
      [-93, 0, 0, -115],
      [-89, 15, 4, -115],
      [-79, 26, 5, -118],
      [-70, 29, 4, -119],
      [-68, 0, 0, -118],
    ]);
    t.loft(cream, [
      [-87, 0, 0, -120],
      [-81, 15, 4, -120],
      [-73, 23, 5, -120],
      [-72, 0, 0, -118],
    ]);
  } else {
    t.cord('#783d36', [
      [-24, -70, -119, 1],
      [-13, -77, -118, 3],
      [0, -80, -118, 3.5],
      [13, -77, -118, 3],
      [24, -70, -119, 1],
    ]);
  }
  for (const s of sides) {
    const x = s * 53;
    t.oval(skin, [s * 134, -28, 1], [23, 35, 25], s * 0.08, 12);
    t.oval(colors.skin[1], [s * 143, -28, -18], [10, 20, 7]);
    t.cord(ink, [
      [s * 27, 17, -128, 2],
      [s * 44, 24, -122, 6],
      [s * 66, 25, -112, 5],
      [s * 83, 19, -103, 1],
    ]);
    t.oval('#dc836d', [s * 79, -58, -97], [18, 8, 9], s * 0.12);
    t.bone = lids;
    if ((style.index >>> 2) % 5 === 2) {
      t.cord(ink, [
        [x - 21 * s, -24, -129, 3],
        [x - 10 * s, -13, -125, 6],
        [x, -10, -121, 7],
        [x + 10 * s, -13, -117, 6],
        [x + 20 * s, -23, -110, 3],
      ]);
    } else {
      t.oval(ink, [x, -16, -119], [13, 21, 10], 0, 14);
      t.oval('#603f36', [x, -23, -126], [9, 10, 4]);
      t.oval('#fffefa', [x - 4, -8, -128], [4.8, 5, 3], 0, 8);
      t.oval(cream, [x + 4, -26, -129], [2, 2, 1], 0, 6);
    }
    t.bone = head;
    if (glasses) {
      rim(t, ink, x, -15, -143, 43, 5);
      t.cord(ink, [
        [s * 95, -12, -137, 4],
        [s * 134, 3, -58, 5],
        [s * 137, 1, 15, 5],
      ]);
      t.oval(gold, [s * 96, -12, -140], [5, 5, 4]);
    }
  }
  if (glasses)
    t.cord(ink, [
      [-11, -6, -147, 4],
      [0, 0, -147, 4],
      [11, -6, -147, 4],
    ]);
}

// A cropped cap follows the skull, with longer panels behind the ears.
function haircut(t: Tailor, style: WorkerLook) {
  const { hair, style: cut, colors, accent } = style;
  const bob = cuts[cut] === 'bob';
  const covered = [
    'beanie',
    'cap',
    'visor',
    'aviator',
    'goggles',
    'bucket',
    'cowboy',
    'wizard',
    'crown',
    'beret',
    'chef',
    'captain',
    'propeller',
    'director',
    'straw',
  ].includes(cut);
  if (covered) {
    t.loft(
      hair,
      [
        [-104, 0, 0, 69],
        [-87, 87, 51, 62],
        [-60, 111, 73, 53],
        [-16, 136, 100, 40],
        [25, 143, 111, 31],
        [60, 139, 108, 29],
        [100, 119, 94, 26],
        [129, 84, 58, 24],
        [153, 0, 0, 21],
      ],
      24
    );
  } else {
    t.oval(hair, [0, 27, 49], [142, 133, 114], 0, 22);
  }
  t.loft(
    hair,
    [
      [30, 127, 117, 3],
      [39, 140, 128, 1],
      [56, 143, 129, 5],
      [89, 132, 124, 6],
      [126, 103, 102, 7],
      [152, 65, 70, 9],
      [166, 0, 0, 8],
    ],
    22
  );
  for (const s of sides) {
    t.oval(hair, [124 * s, 35, 0], [23, 53, 56], -s * 0.14, 12);
    if (bob) {
      t.oval(hair, [s * 99, -9, 65], [58, 129, covered ? 53 : 78], s * 0.12, 14);
      t.cord(
        hair,
        [
          [114 * s, 91, 13, 30],
          [135 * s, 39, -21, 32],
          [133 * s, -33, -44, 29],
          [149 * s, -103, -43, 26],
          [167 * s, -122, -28, 3],
        ],
        12
      );
    }
  }
  if (cut === 'curls' || cut === 'afro') {
    const full = cut === 'afro' ? 1.19 : 1;
    for (let i = 0; i < 24; i++) {
      const a = i < 14 ? (tau * i) / 14 : (tau * (i - 14)) / 10;
      const r = (i < 14 ? 116 : 75) * full;
      const y = i < 14 ? 56 + Math.min(0, Math.sin(a) - 0.1) * -22 : 128;
      const size = (42 + Math.cos(i * 1.73) * 6) * full;
      t.oval(
        i % 4 === 1 ? colors.hair[1] : hair,
        [Math.cos(a) * r, y * full, 9 + Math.sin(a) * r],
        [size, size * 1.11, size],
        0,
        10
      );
    }
    for (let i = 0; i < 7; i++) {
      const a = (Math.PI * (i + 0.5)) / 7;
      t.oval(hair, [124 * full * Math.cos(a), 8, 27 + 115 * full * Math.sin(a)], [39, 47, 36], 0, 9);
    }
    t.oval(hair, [0, 136 * full, 10], [70, 48 * full, 72]);
  } else if (cut === 'mohawk') {
    for (let j = -3; j <= 4; j++) {
      const a = j * 0.39;
      t.cord(colors.hair[1], [
        [0, 39 + 90 * Math.cos(a), 92 * Math.sin(a), 43],
        [0, 45 + 134 * Math.cos(a), 147 * Math.sin(a), 37],
        [0, 62 + 174 * Math.cos(a), 191 * Math.sin(a) + 18, 1],
      ]);
    }
  } else if (covered) {
    t.cord(
      hair,
      [
        [-50, 63, -75, 24],
        [-72, 42, -96, 17],
        [-99, 8, -83, 2],
      ],
      12
    );
    t.cord(
      hair,
      [
        [38, 59, -93, 22],
        [71, 41, -101, 19],
        [112, 6, -73, 2],
      ],
      12
    );
  } else {
    const part = cut === 'sweep' ? -1 : 1;
    t.cord(
      hair,
      [
        [part * 66, 89, -46, 36],
        [part * 22, 101, -80, 51],
        [-part * 24, 77, -108, 42],
        [-part * 74, 51, -99, 30],
        [-part * 114, 22, -82, 2],
      ],
      14
    );
    t.cord(
      hair,
      [
        [part * 33, 119, -58, 31],
        [part * 70, 83, -83, 42],
        [part * 111, 37, -68, 29],
        [part * 129, -3, -70, 1],
      ],
      12
    );
    t.cord(colors.hair[2], [
      [part * 10, 107, -121, 1],
      [-part * 24, 88, -150, 4],
      [-part * 55, 68, -139, 4],
      [-part * 91, 44, -118, 1],
    ]);
  }
  if (cut === 'bun') {
    t.oval(hair, [0, 139, 114], [80, 73, 81], 0, 16);
    t.cord(ink, [
      [-101, 97, 130, 2],
      [86, 181, 128, 6],
    ]);
    t.oval(accent, [92, 184, 128], [21, 21, 21]);
    t.oval(gold, [104, 190, 118], [9, 9, 9]);
  }
  if (cut === 'twinBuns')
    for (const s of sides) {
      t.oval(accent, [125 * s, 86, 44], [51, 52, 49]);
      t.oval(hair, [155 * s, 116, 62], [64, 64, 62], 0, 16);
    }
  if (cut === 'visor') {
    for (let i = 0; i < 10; i++) {
      const a = (tau * i) / 10;
      t.oval(hair, [88 * Math.cos(a), 123, 88 * Math.sin(a)], [42, 44, 42]);
    }
  }
  if (cut === 'braid') {
    for (let i = 0; i < 9; i++)
      t.oval(
        hair,
        [(i % 2 ? 13 : -13) + i * 9, 61 - 26 * i, 136 + i * 4],
        [26 - i, 34, 29 - i],
        i % 2 ? 0.59 : -0.59,
        10
      );
    t.oval(accent, [77, -164, 167], [27, 15, 26]);
    t.oval(hair, [87, -187, 172], [23, 33, 24], 0.33);
  }
  if (cut === 'ponytail') {
    t.oval(accent, [0, 111, 119], [58, 46, 48]);
    t.cord(
      hair,
      [
        [0, 118, 129, 28],
        [17, 142, 158, 44],
        [48, 92, 187, 49],
        [61, 25, 194, 44],
        [96, -49, 173, 34],
        [128, -87, 156, 8],
      ],
      14
    );
  }
}

function toque(t: Tailor) {
  const linen = '#fff9ec';
  t.loft(cream, [[47, 136, 131], [54, 153, 146], [123, 149, 147], [163, 161, 156],
    [191, 142, 146], [226, 103, 118], [227, 0, 0]], 24);
  for (let i = 0; i < 20; i++) {
    const a = i * tau / 20, x = Math.cos(a), z = Math.sin(a);
    t.cord('#ddcba8', [[151 * x, 68, 145 * z, 1], [150 * x, 110, 146 * z, 2],
      [154 * x, 146, 150 * z, 3]]);
  }
  t.loft(linen, [[48, 147, 140], [51, 157, 151], [83, 157, 152], [89, 145, 143]], 24);
  t.loft('#c34330', [[54, 158, 152], [60, 158, 153]], 24);
  for (const s of sides) t.oval(linen, [s * 101, 190, 4], [95, 80, 141], -s * .2, 18);
  t.oval(linen, [0, 216, -8], [104, 91, 157], 0, 20);
  t.oval('#743028', [0, 78, -152], [16, 23, 7], -.35);
  t.cord(gold, [[-7, 63, -158, 1], [-2, 74, -159, 2], [6, 83, -159, 2], [5, 92, -157, 1]]);
}

function captain(t: Tailor) {
  const navy = '#1f2e47', ivory = '#fffcf1';
  t.loft(ivory, [[84, 141, 139], [100, 162, 155], [137, 178, 169], [154, 169, 158],
    [179, 128, 121, -5], [192, 51, 56, -14], [194, 0, 0]], 26);
  t.loft(navy, [[46, 141, 136], [54, 153, 148], [99, 157, 153], [105, 149, 146]], 24);
  t.oval(navy, [0, 51, -131], [144, 15, 95], 0, 20);
  t.oval(gold, [0, 54, -133], [143, 13, 96], 0, 20);
  t.oval(ink, [0, 59, -130], [142, 13, 96], 0, 20);
  t.loft(gold, [[87, 157, 153], [96, 159, 154]], 24);
  // The overhead plan has a second embroidered roundel on the crown.
  t.oval(navy, [0, 189, 15], [58, 9, 58], 0, 20);
  t.cord(gold, Array.from({ length: 13 }, (_, i) => [
    11 * Math.cos(i * tau / 12), 198, -9 + 11 * Math.sin(i * tau / 12), 4,
  ]));
  t.cord(gold, [[0, 198, 2, 4], [0, 197, 47, 4]]);
  t.cord(gold, [[-19, 198, 14, 4], [19, 198, 14, 4]]);
  t.cord(gold, [[-30, 196, 28, 4], [-18, 197, 42, 4], [0, 197, 47, 4],
    [18, 197, 42, 4], [30, 196, 28, 4]]);
  t.oval(navy, [0, 122, -164], [45, 43, 13], 0, 16);
  rim(t, gold, 0, 140, -178, 9, 3.5);
  t.cord(gold, [[0, 133, -178, 4], [0, 94, -178, 4]]);
  t.cord(gold, [[-18, 122, -178, 3], [18, 122, -178, 3]]);
  for (const s of sides) {
    t.cord(gold, [[0, 93, -178, 4], [s * 16, 98, -178, 4], [s * 26, 112, -178, 3]]);
    t.oval(gold, [s * 25, 109, -178], [6, 6, 5]);
    t.oval(gold, [s * 147, 78, -49], [12, 15, 11]);
  }
}

const shaftY = 239;
function propeller(t: Tailor) {
  const cloth = ['#2488e4', '#ffc32e', '#e94542'];
  const shell = [[58, 154], [98, 146], [132, 122], [163, 87], [180, 46], [186, 0]] as const;
  // Six curved cloth panels meet under the pin. Only the blades rotate.
  for (let j = 0; j < 24; j++) {
    const a = j * tau / 24, b = (j + 1) * tau / 24;
    const color = cloth[Math.floor(j / 4) % 3]!;
    for (let i = 1; i < shell.length; i++) {
      const [h, r] = shell[i - 1]!, [y, w] = shell[i]!;
      t.panel(color, [[r * Math.cos(a), h, r * Math.sin(a)], [w * Math.cos(a), y, w * Math.sin(a)],
        [w * Math.cos(b), y, w * Math.sin(b)], [r * Math.cos(b), h, r * Math.sin(b)]]);
    }
    if (j % 4 === 0) t.cord(cream, shell.map(([h, r]) => [r * Math.cos(a), h, r * Math.sin(a), 2.3]), 5);
  }
  t.loft('#284877', [[42, 140, 134], [48, 158, 154], [66, 157, 154], [73, 147, 145]], 24);
  t.oval('#ffc32e', [0, 187, 0], [26, 15, 26]);
  t.cord(ink, [[0, 190, 0, 9], [0, shaftY, 0, 9]]);
  t.bone = rotor;
  cloth.forEach((color, i) => {
    const a = i * tau / 3;
    t.oval(color, [69 * Math.cos(a), shaftY + 5, 69 * Math.sin(a)], [76, 12, 34], .08, 14, a);
  });
  t.oval(gold, [0, shaftY, 0], [24, 23, 24], 0, 14);
  t.oval(cream, [0, shaftY + 20, 0], [11, 6, 11]);
  t.bone = head;
}

function antlers(t: Tailor) {
  const cocoa = '#653525';
  for (const s of sides) {
    t.oval('#a45434', [156 * s, 98, -5], [69, 37, 33], .5 * s, 14);
    t.oval('#ffb284', [165 * s, 102, -28], [45, 22, 13], .51 * s, 12);
    t.cord(cocoa, [[s * 68, 102, 12, 23], [s * 85, 157, 12, 19], [s * 119, 199, 13, 17],
      [s * 135, 235, 11, 14], [s * 130, 271, 2, 11]], 10);
    t.oval('#bd8053', [s * 130, 271, 2], [11, 12, 11]);
    t.cord(cocoa, [[s * 100, 179, 12, 15], [s * 72, 217, 3, 13], [s * 67, 239, -4, 10]], 10);
    t.oval('#bd8053', [s * 67, 239, -4], [10, 10, 10]);
    t.cord(cocoa, [[s * 128, 218, 10, 14], [s * 167, 225, 14, 12], [s * 185, 248, 16, 9]], 10);
    t.oval('#bd8053', [s * 185, 248, 16], [9, 10, 9]);
    for (const i of [-1, 0, 1]) t.oval(cream, [s * (78 + 12 * i), -54 + 6 * Math.abs(i), -109 + 9 * i], [3, 3, 3], 0, 6);
  }
}

function director(t: Tailor) {
  const black = '#1d2130', slate = '#393b49', chalk = '#e7eee8';
  t.loft(slate, [[50, 145, 136], [60, 162, 151], [121, 156, 150],
    [157, 129, 131], [179, 91, 94], [188, 0, 0]], 24, .83);
  t.loft(black, [[45, 145, 140], [52, 161, 152], [69, 164, 154], [74, 156, 150]], 24, .83);
  t.oval(black, [0, 53, -137], [147, 15, 83], .044, 20);
  t.oval('#687284', [0, 62, -143], [141, 8, 79], .044, 20);
  t.oval(black, [0, 65, -143], [140, 8, 78], .044, 20);
  // Both the front crest and the embroidered patch on the rear use the
  // same hinged clapper, with opposite winding on the far side.
  for (const side of sides) {
    t.loft(black, [[81, 77, 9, side * 144], [91, 78, 14, side * 139],
      [132, 78, 23, side * 130], [136, 76, 26, side * 127]], 12, .25);
    const patch = (color: string, x: number, y: number, w: number, h: number, skew = 0, slope = 0, layer = 0) => {
      const at = (u: number, v: number): Point =>
        [-(x + u * w + v * skew) * side, y + v * h + u * slope, side * (154 + layer)];
      t.panel(color, [at(0, 0), at(0, 1), at(1, 1), at(1, 0)]);
    };
    patch(black, -78, 81, 156, 55);
    patch(black, -78, 138, 156, 22, 0, 18);
    for (let i = 0; i < 4; i++) {
      const x = -74 + i * 37;
      patch(chalk, x, 117, 17, 18, 14, 0, 2);
      patch(chalk, x + 13, 140 + i * 4.25, 17, 19, -13, 2, 2);
    }
    patch('#92a0b6', -76, 111, 152, 4, 0, 0, 2);
    patch(chalk, -53, 94, 42, 5, 0, 0, 2);
    patch(chalk, 9, 94, 49, 5, 0, 0, 2);
    t.oval(gold, [68 * side, 139, 158 * side], [6, 6, 6]);
  }
  // A sharpened red pencil sits above the ear with its eraser towards the back.
  t.cord('#e53c30', [[147, -5, -69, 10], [156, 48, 5, 11], [183, 132, 115, 10]], 10);
  t.cord(cream, [[147, -5, -69, 10.3], [143, -18, -89, 3.4]], 10);
  t.cord(ink, [[143, -18, -89, 3.4], [142, -23, -95, .6]]);
  t.cord(gold, [[182, 123, 103, 11.4], [184, 135, 119, 11.4]], 10);
  t.oval('#ff7868', [184, 138, 123], [10, 12, 12]);
}

function lotus(t: Tailor, style: WorkerLook) {
  const [rose, plum, blush] = style.colors.accent;
  const x = -64;
  for (const s of sides) {
    t.oval('#268561', [x + s * 76, 143, -20], [84, 24, 44], s * .27, 14);
    t.cord('#9ada77', [[x + 24 * s, 131, -59, 1], [x + 88 * s, 147, -63, 4],
      [x + 145 * s, 166, -39, 1]]);
  }
  // Tilt each petal away from the pistil. A second row grows in the gaps.
  for (let ring = 0; ring < 2; ring++) {
    for (let i = 0; i < 7; i++) {
      const a = (i + ring * .5) * tau / 7;
      const r = ring ? 38 : 67;
      const scale: Point = ring ? [64, 23, 31] : [72, 20, 39];
      t.oval(ring ? blush : i % 2 ? plum : rose, [x + Math.cos(a) * r, ring ? 206 : 178, -24 + Math.sin(a) * r],
        scale, ring ? .94 : .49, 12, a);
    }
  }
  t.loft(rose, [[178, 18, 18, -23, x], [219, 40, 30, -23, x], [249, 32, 24, -23, x],
    [272, 16, 12, -23, x], [286, 0, 0, -23, x]], 12);
  t.oval(gold, [x, 157, -118], [24, 23, 22], 0, 14);
  t.oval(cream, [x + 7, 168, -136], [7, 6, 5]);
}

function strawHat(t: Tailor, style: WorkerLook) {
  const [blue, navy, sky] = style.colors.accent;
  const straw = '#efbc60', weave = '#b47138', sun = '#ffdf8d';
  t.loft(straw, [[66, 131, 136], [44, 211, 198], [46, 230, 214], [55, 233, 216],
    [68, 207, 196], [85, 155, 151], [151, 127, 126], [177, 105, 104], [185, 75, 74], [188, 0, 0]], 32);
  t.loft(weave, [[46, 231, 215], [53, 234, 218], [56, 230, 214]], 32);
  for (const [y, r, depth] of [[67, 211, 200], [77, 182, 175], [140, 133, 132], [155, 126, 125]] as const) {
    t.loft('#cb8e45', [[y - 2, r + 1, depth + 1], [y + 2, r, depth]], 32);
  }
  for (let j = 0; j < 24; j++) {
    const a = j * tau / 24;
    t.cord(sun, [[218 * Math.cos(a), 64, 207 * Math.sin(a), 2.4],
      [190 * Math.cos(a + .04), 75, 184 * Math.sin(a + .04), 2.8]], 5);
  }
  t.loft(navy, [[80, 158, 155], [89, 159, 153], [127, 143, 142], [132, 134, 133]], 28);
  t.loft(blue, [[86, 163, 157], [98, 157, 155], [127, 144, 143]], 28);
  // A coiled straw crown and long contrasting ribbons read from the aisle.
  t.cord(weave, Array.from({ length: 58 }, (_, i) => {
    const a = i * tau / 16, r = 4 + 1.6 * i;
    return [r * Math.cos(a), 190 - .001 * r * r, r * Math.sin(a), 2.3];
  }), 5);
  for (const s of sides) {
    t.oval(blue, [-154 + s * 34, 112, -60 - s * 36], [59, 32, 21], s * .24, 14, -.77);
    t.oval(sky, [-166 + s * 28, 117, -73 - s * 34], [27, 8, 8], s * .24, 10, -.77);
  }
  t.oval(navy, [-163, 112, -66], [24, 27, 26]);
  t.loft(blue, [[-74, 1, 1, 148, -191], [-51, 20, 9, 148, -191], [-27, 27, 12, 145, -182],
    [10, 23, 10, 135, -183], [60, 15, 23, 111, -205], [88, 17, 30, 65, -191],
    [98, 14, 30, 0, -159], [111, 14, 29, -59, -157]], 12, .55);
}

function cubeClip(t: Tailor) {
  const pivot = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -.36)
    .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), .73));
  for (const h of [92, 120]) t.cord(gold, [[32, h - 8, -145, 4], [-37, h, -141, 6], [-97, h + 9, -87, 5]]);
  // Local right, up and outward axes for each of the six faces of the 2x2.
  const faces: [string, Point, Point, Point][] = [
    ['#f04e47', [-1, 0, 0], [0, 1, 0], [0, 0, -1]],
    ['#ff882c', [1, 0, 0], [0, 1, 0], [0, 0, 1]],
    ['#248bed', [0, 0, -1], [0, 1, 0], [1, 0, 0]],
    ['#1aba70', [0, 0, 1], [0, 1, 0], [-1, 0, 0]],
    ['#ffd146', [1, 0, 0], [0, 0, -1], [0, 1, 0]],
    ['#fffdf4', [1, 0, 0], [0, 0, 1], [0, -1, 0]],
  ];
  const sticker = [[-20, -25], [20, -25], [25, -20], [25, 20],
    [20, 25], [-20, 25], [-25, 20], [-25, -20]] as const;
  for (const [paint, u, v, n] of faces) {
    const east = new Vector3(...u), north = new Vector3(...v), normal = new Vector3(...n);
    const at = (r: number, h: number, d: number): Point => {
      const p = east.clone().multiplyScalar(r).addScaledVector(north, h)
        .addScaledVector(normal, d).applyQuaternion(pivot);
      return [p.x - 90, p.y + 176, p.z - 36];
    };
    t.panel(ink, [at(-60, -60, 60), at(60, -60, 60), at(60, 60, 60), at(-60, 60, 60)]);
    for (const i of sides) for (const j of sides) {
      const x = i * 29, y = j * 29;
      t.panel(paint, sticker.map(([a, b]) => at(x + a, y + b, 61)));
    }
  }
}

function headwear(t: Tailor, style: WorkerLook) {
  const { accent, style: cut, colors } = style;
  const rimColor = colors.accent[1];
  if (cut === 'chef') return toque(t);
  if (cut === 'captain') return captain(t);
  if (cut === 'propeller') return propeller(t);
  if (cut === 'antlers') return antlers(t);
  if (cut === 'director') return director(t);
  if (cut === 'lotus') return lotus(t, style);
  if (cut === 'straw') return strawHat(t, style);
  if (cut === 'cube') return cubeClip(t);
  if (cut === 'headphones' || cut === 'catphones') {
    const band: Joint[] = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i * Math.PI) / 16;
      band.push([165 * Math.cos(a), 177 * Math.sin(a), 0, 14]);
    }
    t.cord(ink, band, 10);
    for (const s of sides) {
      t.oval(ink, [s * 156, -15, 0], [34, 61, 51], 0, 16);
      t.oval(accent, [s * 178, -15, 0], [23, 52, 45], 0, 16);
      t.oval(rimColor, [s * 198, -15, 0], [5, 31, 27]);
      if (cut === 'catphones') {
        t.cord(ink, [
          [s * 91, 134, 0, 49],
          [s * 126, 172, 0, 35],
          [s * 143, 219, 0, 4],
        ]);
        t.cord(accent, [
          [s * 101, 149, -31, 24],
          [s * 122, 173, -27, 17],
          [s * 142, 212, -11, 1],
        ]);
      }
    }
    t.cord(ink, [
      [157, -40, -13, 5],
      [146, -61, -88, 5],
      [111, -76, -129, 5],
      [76, -79, -135, 5],
    ]);
    t.oval(ink, [72, -80, -135], [16, 11, 11]);
  }
  if (cut === 'beanie') {
    t.loft(
      accent,
      [
        [62, 153, 149],
        [111, 146, 146],
        [157, 117, 117],
        [187, 70, 79],
        [193, 0, 0],
      ],
      18
    );
    for (let i = 0; i < 14; i++) {
      const a = (tau * i) / 14,
        c = Math.cos(a),
        s = Math.sin(a);
      t.cord(rimColor, [
        [151 * c, 87, 150 * s, 2],
        [147 * c, 108, 147 * s, 3.5],
        [118 * c, 155, 119 * s, 3],
        [71 * c, 185, 79 * s, 1],
      ]);
    }
    t.loft(
      accent,
      [
        [36, 142, 133],
        [42, 159, 152],
        [89, 160, 151],
        [97, 149, 145],
      ],
      20
    );
    t.oval(cream, [77, 68, -133], [22, 15, 10]);
    t.oval(accent, [0, 211, 0], [42, 37, 42]);
  }
  if (cut === 'cap' || cut === 'visor') {
    t.loft(
      accent,
      [
        [44, 144, 139],
        [52, 155, 147],
        [88, 148, 144],
        ...(cut === 'cap'
          ? ([
              [139, 122, 121],
              [163, 73, 76],
              [177, 0, 0],
            ] as Section[])
          : ([[92, 137, 127]] as Section[])),
      ],
      20
    );
    t.oval(rimColor, [0, 42, -121], [146, 14, 105], 0, 18);
    t.oval(accent, [0, 47, -126], [144, 14, 104], 0, 18);
    t.oval(cream, [0, cut === 'cap' ? 99 : 70, -143], [23, cut === 'cap' ? 25 : 14, 9]);
    if (cut === 'cap') t.oval(rimColor, [0, 174, 0], [18, 9, 18]);
  }
  if (cut === 'beret') {
    t.oval(rimColor, [0, 84, 0], [152, 46, 137], 0.16, 16);
    t.oval(accent, [-24, 124, 2], [176, 68, 163], 0.23, 20);
    t.oval(rimColor, [-36, 192, 3], [13, 19, 12], 0.23);
    t.oval(gold, [82, 114, -123], [20, 16, 12]);
  }
  if (cut === 'sprout') {
    t.cord(rimColor, [
      [0, 141, 0, 7],
      [3, 191, 0, 7],
      [-6, 216, 7, 5],
    ]);
    t.oval(accent, [-45, 220, 0], [55, 22, 29], -0.48, 14);
    t.oval(colors.accent[2], [37, 231, 3], [51, 24, 28], 0.65, 14);
  }
  if (cut === 'rabbit')
    for (const s of sides) {
      t.oval(accent, [92 * s, 206, 0], [36, 119, 28], -s * 0.21, 16);
      t.oval('#fa96ad', [94 * s, 217, -15], [22, 86, 16], -s * 0.21, 14);
    }
  if (cut === 'bow') {
    for (const s of sides) {
      t.oval(accent, [54 + s * 59, 152, -43], [63, 50, 33], s * 0.29, 14);
      t.oval(rimColor, [54 + s * 34, 151, -70], [30, 17, 10], s * 0.19);
    }
    t.oval(accent, [54, 149, -69], [31, 35, 27]);
  }
  if (cut === 'aviator' || cut === 'goggles') {
    const flying = cut === 'aviator';
    if (flying) {
      t.loft(
        accent,
        [
          [17, 147, 126],
          [78, 155, 149],
          [136, 125, 123],
          [170, 78, 78],
          [176, 0, 0],
        ],
        20
      );
      for (const s of sides) {
        t.oval(cream, [s * 141, -24, 9], [33, 88, 57]);
        t.oval(accent, [s * 155, -24, 9], [26, 81, 51]);
      }
    }
    t.loft(
      ink,
      [
        [54, 155, 150],
        [83, 156, 151],
        [87, 143, 141],
      ],
      22
    );
    for (const s of sides) {
      t.oval(ink, [s * 65, 81, -149], [62, 50, 22], s * 0.12, 16);
      t.oval(flying ? '#659ba8' : accent, [s * 65, 81, -158], [52, 41, 23], s * 0.12, 16);
      t.oval('#edf6fe', [s * 65 - 13, 91, -180], [10, 17, 4], -0.55);
    }
  }
  if (cut === 'crown') {
    t.loft(
      accent,
      [
        [97, 131, 128],
        [112, 144, 139],
        [131, 145, 142],
        [133, 130, 128],
      ],
      18
    );
    for (let i = 0; i < 9; i++) {
      const a = (tau * i) / 9 - Math.PI / 2,
        x = 137 * Math.cos(a),
        z = 137 * Math.sin(a);
      t.cord(
        accent,
        [
          [x, 115, z, 39],
          [x * 1.07, 161, z * 1.07, 17],
          [x * 1.12, 194, z * 1.12, 3],
        ],
        5
      );
      t.oval(gold, [x * 1.12, 194, z * 1.12], [10, 10, 10]);
      t.oval(i % 2 ? '#39cbbb' : '#ce3763', [x * 1.24, 118, z * 1.24], [12, 18, 12]);
    }
  }
  if (cut === 'cowboy' || cut === 'bucket' || cut === 'wizard') {
    if (cut === 'cowboy') {
      t.oval(accent, [0, 72, 0], [224, 20, 191], 0, 22);
      t.loft(
        accent,
        [
          [70, 156, 142],
          [91, 149, 143],
          [178, 126, 123],
          [190, 102, 108],
          [176, 74, 81],
          [176, 0, 0],
        ],
        20,
        0.75
      );
      t.loft(
        rimColor,
        [
          [85, 152, 146],
          [109, 149, 145],
        ],
        20,
        0.75
      );
      t.oval(gold, [0, 97, -145], [27, 19, 10]);
    } else if (cut === 'bucket') {
      t.loft(
        accent,
        [
          [28, 165, 163],
          [40, 199, 193],
          [95, 157, 151],
          [176, 139, 137],
          [184, 124, 124],
          [184, 0, 0],
        ],
        20
      );
      t.loft(
        rimColor,
        [
          [86, 169, 161],
          [91, 164, 157],
          [115, 158, 152],
        ],
        20
      );
      t.oval(cream, [0, 112, -149], [33, 18, 8]);
    } else {
      t.oval(accent, [0, 73, 0], [217, 23, 209], -0.06, 22);
      t.loft(
        accent,
        [
          [70, 161, 151],
          [119, 153, 144],
          [176, 116, 117, 7, 9],
          [238, 73, 74, 14, 29],
          [264, 45, 49, 7, 62],
          [288, 7, 12, 0, 134],
          [289, 0, 0, 0, 139],
        ],
        20
      );
      t.loft(
        gold,
        [
          [88, 163, 152],
          [113, 157, 147],
        ],
        20
      );
      for (const [x, y, z] of [
        [-91, 153, -92],
        [36, 194, -99],
        [74, 146, 105],
        [132, 275, 5],
      ] as Point[]) {
        t.oval(gold, [x, y, z], [9, 25, 9]);
        t.oval(gold, [x, y, z], [20, 9, 12]);
      }
    }
  }
}

export function createColleague(seed: number, deskIndex?: number) {
  const style = lookFor(seed);
  if (style.kind !== 'human') return createPet(style, deskIndex);
  const hasTablet = deskIndex === 0;
  const writing = deskIndex === 7;
  const shoulder = 946 + 315 * (style.height - 1);
  const center: Point = [0, shoulder + 31 + 142 * style.headScale, -20];
  const elbows: Point[] = sides.map((s) => [s * (177 + 54 * (style.bodyScale - 1)), 750, -32]);
  const t = new Tailor();
  legs(t, style);
  coat(t, style, shoulder, elbows);
  hand(t, style, -1, elbows[0]!);
  hand(t, style, 1, elbows[1]!, writing);
  t.origin = center;
  t.scale = style.headScale;
  face(t, style);
  haircut(t, style);
  headwear(t, style);

  const object = new Group();
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const mesh = new SkinnedMesh(t.geometry(), material);
  object.add(mesh);
  mesh.castShadow = mesh.receiveShadow = true;
  const bones: Bone[] = [];
  const joint = (parent: Object3D, [x, y, z]: Point) => {
    const bone = new Bone();
    parent.add(bone);
    bone.position.set(0.001 * x, 0.001 * y, 0.001 * z);
    bones.push(bone);
    return bone;
  };
  const base = joint(mesh, [0, 0, 0]);
  const torso = joint(base, [0, 575, 23]);
  const skull = joint(torso, [0, center[1] - 575, -43]);
  const eyes = joint(skull, [0, -16 * t.scale, 0]);
  const wrists = elbows.map((p) => joint(base, p));
  const blades = style.style === 'propeller' ? joint(skull, [0, shaftY * t.scale, 0]) : undefined;
  const skeleton = new Skeleton(bones);
  mesh.bind(skeleton);
  const phase = (seed % 29) * 1.779;
  function tick(seconds: number, active: boolean) {
    const u = seconds + phase;
    const typing = active ? Math.min(1, Math.max(0, 3 * (0.63 + Math.sin(u * 1.42)))) : 0;
    const breath = Math.sin(u * 2.03);
    torso.scale.y = 1 + breath * 0.006;
    torso.rotation.x = -0.018 + 0.009 * breath - 0.018 * typing;
    skull.rotation.x = -0.11 + 0.031 * Math.sin(u * 1.44) - 0.042 * typing - (writing ? 0.16 + 0.09 * typing : 0);
    skull.rotation.y = 0.098 * Math.sin(u * 0.86) + 0.021 * Math.sin(u * 4.3) - (hasTablet ? 0.21 : 0);
    skull.rotation.z = 0.035 * Math.sin(u * 0.68);
    const blink = Math.abs(Math.cos(u * 0.83));
    eyes.scale.y = Math.min(1, 0.07 + 13 * blink);
    if (blades) blades.rotation.y = active ? u * 5.2 + .24 * Math.sin(u * 2) : .29;
    for (const [i, arm] of wrists.entries()) {
      if (writing) {
        arm.rotation.x = i === 0 ? 0.146 : 0.192 + 0.004 * typing * Math.sin(u * 17);
        arm.rotation.y = i === 0 ? -0.245 : typing * (0.018 * Math.sin(u * 4) + 0.009 * Math.cos(u * 13));
        continue;
      }
      const key = Math.sin(u * 16 + i * 3.37);
      // The window seat has an inclined tablet on the left, with its laptop
      // keyboard set to the right. Pivot at the elbows to reach both surfaces.
      arm.rotation.x = typing * (0.013 + 0.014 * key) + (hasTablet && i === 0 ? 0.364 : 0);
      arm.rotation.y = typing * 0.028 * Math.sin(u * 4.8 + i * 1.85) - (hasTablet && i === 1 ? 0.16 : 0);
    }
  }
  tick(0, false);
  return {
    object,
    tick,
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
      skeleton.dispose();
    },
  };
}
