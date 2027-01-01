import {
  entrancePoint, entranceTile, gatePaving, millBeds, millOffset, northWay, plazaKey, treePits, westWay,
} from './space-shanghai-banks31-dongjiadu-oil-plan';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { front, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft, post } from './space-shanghai-raffles-one-kit';

// Follow the road centre beneath the asphalt and meet the estate's east
// lawn in the west. The two original water polygons are holes in this slab.
const block: Plan = [
  [52.74, 3609.41], [123.7, 3601.48], [119.69, 3589.37], [105.41, 3552.34], [92.3, 3521.05],
  [96.6, 3515.3], [120.1, 3508.3], [172, 3495.1], [231.42, 3480.1], [236.4, 3480.18],
  [260.4, 3539], [277.2, 3578.7], [296.8, 3628.1], [230.8, 3637.3], [164.7, 3649.6],
  [148.6, 3651.8], [58.79, 3664.43], [58.43, 3658.33],
];

function west(k: Landscape) {
  const { granite, paving, lawn, hedge } = k;
  const basalt = k.paint('Inlaid basalt', 0x545959, .086, .741, .104, 'square');
  // The dark and light squares align with the west entrance, including the
  // paved pedestrian crossing. All inlays stop before Zhongshan South Road.
  k.pad(paving, gatePaving.map(k.project), .024);
  for (let i = -3; i <= 3; i++) {
    for (let j = -2; j <= 1; j++) {
      const x = i * 3.374 - 1.046, z = j * 3.374;
      k.fill(granite, entranceTile(x, z, 3.002).map(k.project), .031);
      k.fill(basalt, entranceTile(x, z, 2.639).map(k.project), .039);
      k.fill(paving, entranceTile(x, z, 1.48).map(k.project), .046);
      k.fill(granite, entranceTile(x, z, 1.204).map(k.project), .052);
    }
  }
  for (const { x, z, plan } of treePits) {
    k.pad(granite, plan.map(k.project), .341);
    k.fill(lawn, entranceTile(x, z, 1.838, 6.041).map(k.project), .367);
    k.tree(k.project(entrancePoint(x, z)), x < 0 ? 8.036 : 6.512, .353);
    for (const n of [-2.176, -.912, .916, 2.176]) {
      const [a, b] = k.project(entrancePoint(x, z + n));
      k.crown(hedge, a, .738, b, .919, .784);
    }
  }
  for (const u of [-8.197, -4.734])
    k.fill(paving, entranceTile(u, -12.198, 3.356, .234).map(k.project), -.027);
  const side: Plan = [[132.127, 3513.9], [140.637, 3544.617], [155.921, 3586.86]];
  const south: Plan = [[162.342, 3606.17], [168.647, 3627.06], [172.033, 3639.16]];
  for (const path of [side, south]) {
    const p = path.map(k.project);
    k.strip(lawn, p, 5.42, -.052);
    for (const sign of [-1, 1]) k.strip(granite, p, .284, -.034, sign * 2.855);
    for (const j of [1, 2]) {
      k.alley(p[j - 1], p[j], path === side ? 4 : 2, 7.337);
      k.shrubs(p[j - 1], p[j], .864);
    }
  }
}

function teaRoom(k: Landscape) {
  const { steel, bark, paving } = k;
  const p = k.plan(859488809), f = front(p[3], p[0]);
  const blue = k.paint('Blue table lanterns', 0x88d2ef, .128, .386, 1.649);
  for (const s of [-1, 1]) {
    const u = s * 3.148;
    box(steel, u, .173, 2.327, 3.313, .624, .592, f);
    for (let j = -3; j <= 3; j++) {
      const [x, z] = planPoint(f, u + j * .442, 2.327);
      k.crown(k.hedge, x, .619, z, .402, .465);
      if (j % 2 === 0) continue;
      box(steel, u + j * .442, .727, 2.414, .067, .525, .067, f);
      post(blue, u + j * .442, 1.068, 2.414, .09, .243, 6, .027, f);
    }
    post(steel, u, .353, 1.239, .072, .926, 7, .068, f);
    post(paving, u, .809, 1.239, .457, .09, 10, .451, f);
    for (const dx of [-.798, .798]) {
      post(steel, u + dx, .174, 1.239, .116, .547, 7, .069, f);
      post(bark, u + dx, .437, 1.239, .251, .109, 8, .259, f);
    }
    post(steel, u, 1.626, 1.239, .038, 2.117, 7, .028, f);
    const open = s < 0;
    loft(paving, f, u, 1.239, ellipse(2.156, 1.62, 8), [
      [open ? 2.317 : 1.066, open ? 1 : .128],
      [open ? 2.404 : 1.359, open ? .994 : .144], [2.747, .047],
    ]);
  }
}

// Plate 33 looks south along the west mill towards the glazed oil works.
// The rows of small trees and recessed lights stand between the storefront
// and the mapped path 257425035. Keep a clear route behind the tree pits.
function millFront(k: Landscape) {
  const p = k.plan(westWay), f = front(p[9], p[10]);
  const { granite, lawn, light, paving, steel } = k;
  const path = (u: number, v: number, w: number) => [planPoint(f, u - w / 2, v), planPoint(f, u + w / 2, v)];
  k.strip(paving, path(0, 1.724, 52.421), 3.079, -.046);
  k.strip(granite, path(0, 2.863, 52.372), .184, -.037);
  for (const u of millBeds) {
    const band = path(u, millOffset, 3.54);
    k.strip(granite, path(u, millOffset, 3.941), 1.718, -.038);
    k.strip(lawn, band, 1.399, -.026);
    k.tree(planPoint(f, u, millOffset), u > 0 ? 6.563 : 5.643, -.058);
    for (const s of [-1, 1]) {
      const [x, z] = planPoint(f, u + s * 1.023, millOffset);
      k.crown(k.hedge, x, .334, z, .844, .713);
    }
  }
  for (let j = -7; j <= 7; j++) {
    const u = j * 3.711;
    post(steel, u, -.046, 2.886, .156, .073, 7, .151, f);
    post(light, u, -.01, 2.886, .096, .035, 7, .092, f);
  }
}

function poolSide(k: Landscape) {
  const { granite, paving, lawn } = k;
  const p = k.plan(northWay);
  const f = front(p[3], p[0]), green = [planPoint(f, -15.622, 6.511), planPoint(f, 16.12, 6.511)];
  k.strip(lawn, green, 4.012, -.051);
  k.strip(granite, green, .22, -.028, 2.107);
  k.strip(granite, green, .22, -.028, -2.107);
  for (const u of [-13.414, -6.177, 1.952, 8.647, 14.356])
    k.tree(planPoint(f, u, 6.481), u < 0 ? 6.819 : 5.414, -.071);
  // The south-facing entrance and upper street-side door each have
  // a band of stone distinct from the pale slab across the lawn.
  const apron = [planPoint(f, -17.16, 2.254), planPoint(f, 18.412, 2.254)];
  k.strip(granite, apron, 4.268, -.043);
  k.strip(paving, apron, 3.691, -.025);
  const east: Plan = [[251.958, 3546.664], [256.697, 3544.683], [269.974, 3574.852],
    [260.669, 3576.179], [254.164, 3560.669]];
  k.fill(lawn, east.map(k.project), -.049);
  k.strip(granite, [k.project([252.234, 3546.362]), k.project([262.308, 3575.95])], 2.031, -.028);
  k.shrubs(k.project([256.91, 3556.71]), k.project([263.249, 3572.97]), 1.68);
  const trees: [Point, number][] = [
    [[257.422, 3550.125], 7.648], [[260.529, 3560.192], 7.483], [[265.281, 3570.241], 6.395],
    [[194.253, 3576.707], 7.642], [[205.614, 3573.581], 6.427],
  ];
  for (const [q, h] of trees) k.tree(k.project(q), h, -.067);
  for (const q of [[258.46, 3551.64], [253.21, 3573.68], [255.521, 3618.402],
    [196.627, 3571.655]] as Plan) k.lamp(k.project(q), 3.244);
}

function zixia(k: Landscape) {
  const { granite, lawn, paving } = k;
  const line: Plan = [[61.024, 3654.958], [129.271, 3645.758], [123.995, 3625.591], [116.373, 3606.061]];
  const left = line.map(k.project);
  k.strip(lawn, left, 3.977, -.052);
  k.strip(granite, left, .288, -.027, 2.13);
  k.strip(paving, left, 3.523, -.032, 4.33);
  for (let j = 1; j <= 3; j++) {
    k.alley(left[j - 1], left[j], j === 1 ? 8 : 2, 7.92);
    k.shrubs(left[j - 1], left[j], 1.11);
  }
  const [a, b] = k.plan(858839045), f = front(a, b);
  for (const u of [-9.533, 3.786, 11.917]) {
    const [x, z] = planPoint(f, u, 4.136);
    k.lamp([x, z], 3.848);
  }
  k.strip(granite, [planPoint(f, -3.32, 2.173), planPoint(f, -3.32, 14.869)], 4.617, -.016);
  k.strip(paving, [planPoint(f, -3.32, 2.191), planPoint(f, -3.32, 14.841)], 4.147, -.003);
}

export const oilPlaza: ShanghaiSite = {
  key: plazaKey, ways: [], requires: [westWay, northWay, 404033607, 858839005, 859488809, 858839045],
  build(lots, material, _font, roads, map) {
    const k = landscape('Cool Docks west square', [181, 3574], 0, lots, material, roads);
    const holes = [404033604, 404033605].map(id => {
      const water = map?.find(p => p.id === 'way/' + id && p.kind === 'water');
      if (!water || water.points.length !== 5) throw Error('Missing Cool Docks fountain ' + id);
      return water.points.slice(0, 4).map(k.project);
    });
    k.g.extrude({ points: block.map(k.project), holes }, -.412, .344, k.granite.material);
    west(k);
    teaRoom(k);
    poolSide(k);
    millFront(k);
    zixia(k);
    return k.build();
  },
};
