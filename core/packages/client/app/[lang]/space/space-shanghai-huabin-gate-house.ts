import { CylinderGeometry, type Material } from 'three';
import { onFace, panel, type Face } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import { huabinGateParts } from './space-shanghai-huabin-gate-plan';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

type Surfaces = Record<'brick' | 'base' | 'trim' | 'glass' | 'lining' | 'frosted' | 'iron' | 'steel' | 'opal' | 'greens' | 'ivory', Material>;

// The two rectangular overhead lights share their positions with the
// warm return on the plaster. Store both ambient light and lamp falloff
// in the UVs so the recess needs no extra lights after the Blender export.
const lamps = [-1.147, .831];
function wash(batch: Members, at: Face, left: number, right: number, z: number, lights: number[]) {
  const rows = [.25, 1.182, 1.71, 2.145, 2.52, 2.82, 3.075];
  const cols = Math.ceil((right - left) / .341);
  const sample = (i: number, j: number) => {
    const u = left + i / cols * (right - left), y = rows[j];
    const edge = Math.min(1, (u - left) / .344, (right - u) / .344);
    const light = lights.reduce((l, p) => l + Math.exp(-(((p - u) / .842) ** 2 + ((y - 2.792) / .89) ** 2)), 0);
    return { point: at(u, y, z), sky: .49 + .24 * edge + .08 * y, warm: .029 + .022 * y + light * .48 };
  };
  for (let j = 1; j < rows.length; j++) for (let i = 1; i <= cols; i++) {
    const a = sample(i, j - 1), b = sample(i, j), c = sample(i - 1, j), d = sample(i - 1, j - 1);
    batch.triangle(a.point, b.point, c.point, a.sky, a.warm, b.sky, b.warm, c.sky, c.warm);
    batch.triangle(a.point, c.point, d.point, a.sky, a.warm, c.sky, c.warm, d.sky, d.warm);
  }
}

// The street view looks diagonally into the reveals of the brown brick
// corner. Recess both rows of glazing behind the sill and the brick piers.
export function gateHouse(g: CityGeometry, f: Face, m: Surfaces) {
  const { brick, base, trim, glass, frosted, iron, steel, opal } = m;
  const { house: { x, w, d }, rearWall } = huabinGateParts;
  const side = x + w / 2, end = d / 2;
  const street: Face = (u, y, out = 0) => f(x + u, y, end + out);
  const drive: Face = (u, y, out = 0) => f(side + out, y, -u);
  function place(at: Face) {
    return (surface: Material, u: number, y: number, z: number, a: number, h: number, b: number) =>
      panel(g, at, [a, h, b], [u, y, z], surface);
  }
  const box = place(f), front = place(street), bay = place(drive);
  const recess = .18, sill = .91, lintel = 3.067;
  box(brick, x - recess / 2, 1.955, -end + recess / 2, w - recess, 3.536, recess);
  box(brick, x - w / 2 + recess / 2, 1.955, 0, recess, 3.536, d - 2 * recess);
  box(base, x, .221, 0, w + .043, .072, d + .042);
  bay(base, 0, .329, -.007, d, .151, .054);
  front(base, .809, .329, -.007, 3.203, .151, .054);
  box(brick, x, (lintel + 3.722) / 2, 0, w - .002, 3.722 - lintel, d - .002);
  function pier(face: Face, a: number, b: number, top = lintel) {
    panel(g, face, [b - a, top - .202, recess], [(a + b) / 2, (top + .202) / 2, -recess / 2], brick);
  }
  pier(street, -w / 2, -2.22);
  pier(street, -.8, 1.123);
  pier(street, 1.123, 2.189, sill);
  pier(street, 2.189, w / 2);
  pier(drive, -end + recess, -2.035);
  pier(drive, -2.035, 2.32, sill);
  pier(drive, 2.32, end);

  // A single narrow pane faces the shops. On the return the shades sit
  // higher under the projecting canopy. Each blade casts a fine dark edge.
  const panes = new Members(g, glass), blinds = new Members(g, frosted);
  const edges = new Members(g, steel);
  function windows(at: Face, left: number, right: number, count: number, rail: number) {
    const frame = place(at), half = (right - left) / 2, centre = left + half;
    const pitch = 2 * half / count;
    for (let i = 0; i < count; i++) {
      const a = left + pitch * i + .03, b = left + pitch * (i + 1) - .03;
      sheet(panes, at, sill + .063, rail - .021, a, b, -.108, 2 + i, 0, 3 + i, 1);
      sheet(blinds, at, rail + .031, lintel - .063, a, b, -.105);
      for (let k = 1; k < 9; k++) {
        const y = rail + .031 + k * (lintel - rail - .094) / 9;
        edges.quad(at(b, y, -.09), at(b, y + .009, -.104), at(a, y + .009, -.104), at(a, y, -.09));
      }
      frame(steel, (a + b) / 2, 1.57, -.076, b - a, .026, .026);
    }
    for (let i = 0; i <= count; i++)
      frame(iron, left + pitch * i, 1.987, -.084, .066, 2.139, .103);
    for (const y of [.94, rail, lintel - .033])
      frame(iron, centre, y, -.076, 2 * half, .064, .101);
    frame(trim, centre, .89, -.007, 2 * half + .092, .077, .296);
    frame(steel, centre, .857, .104, 2 * half + .098, .018, .082);
  }
  windows(street, 1.123, 2.189, 1, 2.29);
  windows(drive, -2.035, 2.32, 5, 2.43);
  front(m.lining, -1.51, 1.645, -.188, 1.404, 2.774, .036);
  front(iron, -1.51, .402, -.132, 1.42, .295, .086);
  front(iron, -1.51, 3.026, -.132, 1.42, .08, .086);
  for (const u of [-2.18, -.84]) front(iron, u, 1.76, -.132, .091, 2.502, .086);
  sheet(panes, street, .545, 2.477, -2.14, -.886, -.112, 12, 0, 13, 1);
  sheet(panes, street, 2.553, 2.995, -2.14, -.886, -.112, 12, 1, 13, 2);
  front(iron, -1.51, 2.51, -.081, 1.347, .075, .073);
  front(steel, -1.01, 1.31, -.016, .033, .445, .037);
  for (const y of [1.115, 1.506]) front(steel, -1.01, y, -.06, .032, .027, .105);
  front(trim, -1.51, .23, -.026, 1.393, .053, .34);
  // Two pale sheets in the small wall frame, without invented notices.
  front(iron, .714, 1.514, .033, .622, .793, .071);
  front(steel, .714, 1.514, .069, .574, .744, .014);
  for (const y of [1.345, 1.683]) sheet(blinds, street, y - .142, y + .142, .5, .929, .081);
  // Fold the lining into the masonry reveals, clear of the last pane.
  // All finishes beyond the glass are illustrative.
  const ivory = new Members(g, m.ivory);
  const rear = -2.057, back = -d + recess + .012, wall = w / 2 + rear;
  wash(ivory, drive, -end + recess, -end - back, rear, lamps);
  wash(ivory, street, wall, w / 2 - recess, back, [1.295]);
  ivory.quad(drive(-end+recess,3.061,rear), drive(end-recess,3.061,rear),
    drive(end-recess,3.061,-recess), drive(-end+recess,3.061,-recess), .66,.22,.66,.18);
  bay(base, 0, .692, rear + .027, d - .36, .883, .056);
  bay(trim, 0, 1.154, rear + .039, d - .36, .046, .088);
  front(base, 1.322, .692, back + .027, 1.82, .883, .056);
  front(trim, 1.336, 1.154, back + .039, 1.792, .046, .088);
  // Slim timber battens and a projecting ledge return around the corner.
  for (let j = 0; j < 9; j++) {
    const u = .534 + .09 * j;
    front(base, u, 1.92, back + .019, .045, 1.496, .051);
  }
  front(trim, 1.301, 2.676, back + .098, 1.606, .062, .207);
  front(opal, 1.302, 2.641, back + .127, 1.313, .022, .054);
  front(trim, 1.304, 1.182, back + .103, 1.617, .051, .219);
  bay(frosted, -.12, .809, -.417, 4.099, .175, .475);
  bay(trim, -.12, .918, -.409, 4.146, .051, .497);
  bay(base, -.29, .677, -1.756, 2.364, .146, .479);
  for (let k = 0; k < 5; k++) bay(trim, -.29, .778, -1.94 + k * .092, 2.362, .064, .079);
  for (const u of [-1.242, .662]) bay(base, u, .427, -1.756, .077, .364, .412);
  for (const u of lamps) bay(opal, u, 3.023, -1.206, 1.099, .099, .226);
  // A single shallow relief of layered hills behind the bench. Keep the
  // matte edge, backing and coloured silhouette at different depths.
  bay(base, -.19, 1.894, rear + .027, 1.676, .817, .064);
  sheet(ivory, drive, 1.52, 2.266, -.993, .613, rear + .064, .91,.095,.91,.241);
  const ridge = (batch: Members, heights: number[], z: number) => {
    const at = (i: number, y: number) => drive(-.926 + i * 1.472 / (heights.length - 1), y, rear + z);
    for (let i = 1; i < heights.length; i++)
      batch.quad(at(i,1.588), at(i,heights[i]), at(i-1,heights[i-1]), at(i-1,1.588));
  };
  ridge(blinds, [1.938,2.005,2.036,2.1,2.077,2.058,2.126,2.14,2.086,
    1.998,1.956,1.922,1.947,1.888,1.912,1.906,1.831], .069);
  const hills = new Members(g, m.lining);
  ridge(hills, [1.831,1.807,1.732,1.76,1.771,1.728,1.706,1.669,1.693,
    1.767,1.807,1.824,1.88,1.906,1.87,1.985,2.021], .077);
  hills.flush();
  ivory.flush();
  panes.flush();
  blinds.flush();
  edges.flush();
  const leaves = new Members(g, m.greens);
  for (const u of [-1.565, 1.623]) {
    onFace(g, drive, new CylinderGeometry(.13, .092, .196, 9).translate(u, 1.039, -.369), trim);
    for (let i = 0; i < 12; i++) {
      const a = 2.4 * i, h = 1.448 + .096 * Math.cos(i);
      const dx = .209 * Math.cos(a), dz = .209 * Math.sin(a);
      const mid = (n: number) => drive(u + .41 * dx + n * dz, h - .126, -.369 + .41 * dz - n * dx);
      const root = drive(u, 1.109, -.369), tip = drive(u + dx, h, -.369 + dz);
      leaves.quad(root, mid(-.204), tip, mid(.204));
    }
  }
  leaves.flush();

  // A continuous pale course wraps the brickwork above the lintel. The
  // dark line behind the drip is visible even from the far pavement.
  box(trim, x, 3.206, 0, w + .121, .17, d + .123);
  box(base, x, 3.106, 0, w + .072, .031, d + .075);
  box(trim, x, 3.756, 0, w + .124, .086, d + .121);
  box(base, x, 3.804, 0, w - .277, .035, d - .277);
  bay(trim, .04, 3.074, .616, 5.087, .19, 1.266);
  bay(iron, .04, 3.18, .627, 5.094, .031, 1.264);
  bay(steel, .04, 2.977, 1.202, 5.084, .034, .044);
  // The pale louvred box just clears the canopy in the oblique street view.
  bay(trim, -.342, 3.462, .438, .821, .538, .402);
  bay(iron, -.452, 3.462, .644, .527, .432, .017);
  for (let i = -3; i <= 3; i++) bay(steel, -.452, 3.462 + i * .057, .657, .54, .021, .026);
  const joints = new Members(g, base);
  for (let i = 0; i <= 19; i++) {
    const u = 2.468 - .255 * i;
    sheet(joints, drive, 2.996, 3.164, u - .006, u + .006, 1.253);
    if (i % 2 === 0)
      joints.quad(drive(u, 2.975, .076), drive(u + .01, 2.975, .076),
        drive(u + .01, 2.975, 1.201), drive(u, 2.975, 1.201));
  }
  for (let i = -9; i <= 9; i++)
    sheet(joints, street, 3.132, 3.282, i * .245, i * .245 + .009, .065);
  joints.flush();
  for (const u of [-1.65, -.067, 1.76]) bay(opal, u, 2.974, .69, .174, .019, .248);
  box(brick, x, 1.088, rearWall.z, w, 1.781, rearWall.d);
  box(base, x, .301, rearWall.z, w + .039, .207, rearWall.d + .045);
  box(base, x, 1.956, rearWall.z, w + .041, .031, rearWall.d + .044);
  box(trim, x, 2.014, rearWall.z, w + .057, .09, rearWall.d + .053);
}
