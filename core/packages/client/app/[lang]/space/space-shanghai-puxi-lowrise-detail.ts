import { block, front, length, panel, sides, type Plan } from './space-shanghai-block';
import type { Material } from 'three';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

/**
 * Small, additive exterior details for the two low-rise Puxi parcels in the
 * West Bund riverfront set.  The existing bankI09/bankI10 sites own their
 * footprints.  These sites only require those lots so they can be loaded as a
 * separate pass without changing the footprint registry.
 */
const collegeWay = 397282210;
const kindergartenWay = 798047438;

function centre(plan: Plan): [number, number] {
  const count = plan.length || 1;
  return [plan.reduce((sum, [x]) => sum + x, 0) / count,
    plan.reduce((sum, [, z]) => sum + z, 0) / count];
}

/** Add a shallow equipment screen and roof drains while retaining a clear parapet. */
function roofPlant(
  g: ReturnType<typeof block>['g'],
  plan: Plan,
  roof: number,
  wall: Material,
  louvre: Material,
) {
  const [cx, cz] = centre(plan);
  const width = Math.max(4.2, Math.min(10.5, Math.sqrt(Math.abs(plan.length)) * 2.1));
  const depth = Math.max(2.6, width * .56);
  g.box([width, .22, depth], [cx, roof + .11, cz], wall);
  g.box([width + .22, .08, depth + .22], [cx, roof + .27, cz], wall);
  const fins = Math.max(4, Math.round(width / 1.05));
  for (let i = 0; i < fins; i++) {
    const x = cx - width / 2 + (i + .5) * width / fins;
    g.box([.062, .64, depth - .34], [x, roof + .58, cz], louvre);
  }
  // Two low drain collars keep the roof silhouette legible from river level.
  for (const z of [cz - depth * .34, cz + depth * .34]) {
    g.box([.18, .46, .18], [cx + width * .31, roof + .34, z], louvre);
  }
}

/**
 * College low-rise frontage.  The base and classroom windows remain owned by
 * bankI09.  This pass adds the street arcade, recessed entrance trim and roof
 * plant that are visible below the taller West Bund buildings.
 */
const collegeDetail: ShanghaiSite = {
  key: 'puxiCollegeLowriseDetail',
  ways: [],
  requires: [collegeWay],
  build(lots, material) {
    const { g, outline, finish, group } = block('Puxi SCAC low-rise frontage detail', [-4685, 9002], lots, material);
    const plan = outline(collegeWay);
    const roof = lots.get('way/' + collegeWay)?.height ?? 38.4;
    const masonry = finish('Low-rise limestone apron', 0x8c8178, .08, .72, .01);
    const canopy = finish('Low-rise street canopy', 0x5b463d, .34, .42, .02);
    const metal = finish('Low-rise dark frames', 0x202b30, .47, .39, .006);
    const glass = finish('Low-rise entry glass', 0x6f9aa5, .24, .19, .08);
    const warm = finish('Low-rise entry lamps', 0xffc078, .04, .35, 1.1);
    const vents = finish('Low-rise roof louvres', 0x3d4646, .42, .5, .015);

    // The mapped street sides are the two long edges and the recessed gate.
    // A 1.5 m canopy keeps the ground floor readable without covering windows.
    sides(plan, (a, b, i, span) => {
      if (![1, 4, 11].includes(i)) return;
      const f = front(a, b);
      const width = Math.max(2.4, span - .56);
      const y = i === 11 ? 4.58 : 4.34;
      panel(g, f, [width, .16, 1.48], [0, y, .72], canopy);
      panel(g, f, [width + .14, .055, 1.58], [0, y - .11, .72], metal);
      panel(g, f, [width, .12, .12], [0, .16, .08], masonry);
      const supportCount = Math.max(2, Math.floor(width / 5));
      const support = new Members(g, metal);
      for (let j = 0; j <= supportCount; j++) {
        const u = -width / 2 + width * j / supportCount;
        support.strut(f(u, .2, .64), f(u, y - .05, .64), .075);
      }
      support.flush();
      // A narrow glazed band sits behind the canopy, with offset mullions so
      // the frontage does not read as a repeated single strip at night.
      const band = new Members(g, glass);
      const bays = Math.max(2, Math.round(width / 2.18));
      for (let j = 0; j < bays; j++) {
        const l = -width / 2 + j * width / bays + .13;
        const r = -width / 2 + (j + 1) * width / bays - .13;
        band.quad(f(r, .51, .08), f(r, 3.71, .08), f(l, 3.71, .08), f(l, .51, .08), j, 0, j + 1, 1);
        if ((j + i) % 3 === 0) panel(g, f, [r - l - .18, .045, .034], [(l + r) / 2, 2.31, .11], warm);
      }
      band.flush();
      for (const u of [-width * .32, width * .32]) {
        panel(g, f, [.07, 3.26, .12], [u, 2.1, .14], metal);
      }
    });

    // Keep the roof equipment low and set back from the parapet.  The fins are
    // intentionally uneven so they break up the regular classroom roof line.
    roofPlant(g, plan, roof, masonry, vents);
    for (const [u, h] of [[-8.3, 1.1], [-3.4, .8], [3.8, 1.25], [8.1, .92]]) {
      const edge = front(plan[1], plan[2]);
      panel(g, edge, [.44, h, .34], [u, roof + h / 2, -.16], vents);
    }
    // Two vertical drain boxes tie the apron to the roof datum on the street
    // return and avoid a floating facade at the lower corner.
    const returnFace = front(plan[11], plan[12] ?? plan[0]);
    for (const u of [-Math.min(5, length(plan[11], plan[12] ?? plan[0]) / 3), 0]) {
      panel(g, returnFace, [.13, roof - .26, .13], [u, roof / 2, .17], vents);
    }
    return group();
  },
};

/**
 * Kindergarten low-rise frontage.  The existing two-storey wing owns the
 * peach wall and windows.  This pass adds the child-scale fence, gate canopy,
 * eave gutter and roof extraction boxes visible from Fenggu Road.
 */
const kindergartenDetail: ShanghaiSite = {
  key: 'puxiKindergartenLowriseDetail',
  ways: [],
  requires: [kindergartenWay],
  build(lots, material) {
    const { g, outline, finish, group } = block('Puxi Fenggu kindergarten frontage detail', [-4480, 9356], lots, material);
    const plan = outline(kindergartenWay);
    const roof = (lots.get('way/' + kindergartenWay)?.height ?? 10.62);
    const paving = finish('Kindergarten paving edge', 0x8d9188, .07, .74, .01);
    const white = finish('Kindergarten eave trim', 0xf0eee4, .1, .44, .02);
    const fence = new Members(g, finish('Kindergarten fence', 0x657b77, .28, .42, .015));
    const gate = finish('Kindergarten gate', 0x35535a, .31, .38, .03);
    const awning = finish('Kindergarten entry awning', 0xd69c6e, .08, .58, .04);
    const lamp = finish('Kindergarten warm entry light', 0xffd28f, .03, .35, 1.05);
    const vent = finish('Kindergarten roof vents', 0x4f5755, .42, .5, .012);

    // Leave the shared faces clear, as the source building meets its north and
    // east neighbours there.  The remaining edges get a low, open fence.
    sides(plan, (a, b, i, span) => {
      if (![0, 2, 14, 18, 19].includes(i)) return;
      const f = front(a, b);
      const width = Math.max(2, span - .38);
      const posts = Math.max(2, Math.ceil(width / 2.25));
      for (let j = 0; j <= posts; j++) {
        const u = -width / 2 + width * j / posts;
        fence.strut(f(u, .26, .43), f(u, 1.37, .43), .055);
      }
      for (const y of [1.02, 1.37]) fence.strut(f(-width / 2, y, .43), f(width / 2, y, .43), .057);
      panel(g, f, [width, .08, .1], [0, .12, .39], paving);
    });
    fence.flush();

    // Entry doors are on the two outward projections in bankI10.  Use shallow
    // pitched awnings and a single warm line instead of a large sign panel.
    sides(plan, (a, b, i, span) => {
      if (i !== 12 && i !== 16) return;
      const f = front(a, b), width = Math.min(3.1, span - .6), y = 3.28;
      panel(g, f, [width + .58, .13, 1.28], [0, y, .61], awning);
      panel(g, f, [width + .74, .05, 1.41], [0, y - .1, .61], white);
      panel(g, f, [width, .06, .11], [0, 3.02, .09], gate);
      panel(g, f, [width - .32, .055, .06], [0, 3.04, .17], lamp);
      const columns = new Members(g, white);
      for (const u of [-(width / 2 - .12), width / 2 - .12]) {
        columns.strut(f(u, .22, .53), f(u, y - .1, .53), .075);
      }
      columns.flush();
    });

    // White gutter and shallow roof vents are visible above the setback wing.
    sides(plan, (a, b, i, span) => {
      if (![0, 2, 14, 18, 19].includes(i)) return;
      const f = front(a, b);
      panel(g, f, [Math.max(1.8, span - .2), .12, .2], [0, roof + .09, .03], white);
    });
    const [cx, cz] = centre(plan);
    for (const [x, z, w, d] of [[cx - 2.6, cz + 1.1, 2.2, 1.18], [cx + 1.4, cz - 1.35, 1.75, .92]]) {
      g.box([w, .18, d], [x, roof + .09, z], paving);
      g.box([w - .12, .52, d - .12], [x, roof + .42, z], vent);
      for (let n = 0; n < 4; n++) g.box([.055, .42, d - .24], [x - w / 2 + .2 + n * (w - .4) / 3, roof + .42, z], white);
    }
    return group();
  },
};

/** Standalone additions for the Puxi low-rise pass. */
export const puxiLowriseDetails: ShanghaiSite[] = [collegeDetail, kindergartenDetail];
