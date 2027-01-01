import { bank, quayKey, quayPlan, walkwayHeight, walkwayWidth } from './space-shanghai-banks31-dongjiadu-quay-plan';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { between, front, length, localFace, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';

// South Bund, Laiyi Wharf Street to the seam just past Duojia Road.
// The darker strip seen from the river is the mouth of the pile deck.
// A continuous kerb and three separate rails turn with way/71118319.
export function coping(k: Landscape, p: Plan) {
  const { box, steel, paving, granite, light } = k;
  const rail = k.parallel(p, .284);
  for (const h of [.492, .875, 1.29])
    steel.chain(rail.map(([x, z]) => [x, h, z]), h > 1 ? .082 : .043);
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], f = front(a, b), w = length(a, b);
    box(granite, 0, -.41, .331, w + .063, 1.236, .624, f);
    box(paving, 0, .242, .344, w + .075, .12, .614, f);
    box(steel, 0, -.388, .021, w - .026, .517, .086, f);
    const spans = Math.ceil(w / 3.219);
    for (let j = 0; j < spans; j++) {
      const [x, z] = between(rail[i - 1], rail[i], j / spans);
      steel.strut([x, .287, z], [x, 1.292, z], .087);
      if (j % 3 === 1) {
        const u = w * (j / spans - .5);
        box(granite, u, -.621, .158, .441, 1.454, .475, f);
        if (j % 2) box(light, u, .168, .624, .931, .049, .089, f);
      }
    }
  }
  const [x, z] = rail[rail.length - 1];
  steel.strut([x, .285, z], [x, 1.298, z], .088);
}

// Four shallow crescent roofs on the landward edge of the undulating walk.
// Build the two faces of a folded roof and put the supports on either side
// of the mapped entrance. The narrowest opening is on Huiguan Wharf Street.
function shelter(k: Landscape, ceramic: Members, p: Plan, narrow: boolean) {
  const { box, steel, light, granite, paving } = k;
  const [a, b] = p, span = length(a, b), depth = Math.min(3.41, span * .241);
  const [x, z] = between(a, b, .447), half = narrow ? 8.76 : 10.836;
  const f = localFace(x, z, Math.atan2(a[0] - b[0], b[1] - a[1]));
  const roof = (u: number, edge: number, dy = 0) => {
    const t = u / half;
    const v = depth * (-.842 + edge * (1.83 - 1.581 * t * t));
    return f(u, 3.476 + .326 * (1 - t * t) + .237 * edge + dy, v);
  };
  for (let i = 0; i < 14; i++) {
    const left = (i / 7 - 1) * half, right = left + half / 7;
    ceramic.quad(roof(left, 0), roof(left, 1), roof(right, 1), roof(right, 0));
    ceramic.quad(roof(left, 0, -.103), roof(right, 0, -.103), roof(right, 1, -.103), roof(left, 1, -.103));
    for (const edge of [0, 1]) steel.strut(roof(left, edge, -.059), roof(right, edge, -.059), .153);
    steel.strut(roof(left, 0, -.115), roof(left, 1, -.115), .097);
    if (i % 2 === 0) light.strut(roof(left, .17, -.165), roof(left, .874, -.165), .037);
  }
  steel.strut(roof(half, 0, -.115), roof(half, 1, -.115), .097);
  for (const side of [-1, 1]) {
    const u = 2.78 * side, v = -.521 * depth;
    box(granite, u, .275, v, .55, .633, .656, f);
    box(steel, u, 2.109, v, .239, 3.248, .33, f);
    for (const end of [.414, .824])
      steel.strut(f(u, 2.241, v), roof(side * half * end, .534, -.115), .15);
    steel.strut(f(u, 2.53, v), roof(u, .865, -.114), .106);
    const centre = 5.726 * side;
    box(granite, centre, .089, v, 4.376, .406, .786, f);
    box(paving, centre, .322, v, 4.428, .087, .818, f);
    box(k.bark, centre, .418, v, 3.816, .114, .62, f);
  }
  k.strip(granite, p, 4.31, .071);
  k.strip(paving, p, 3.88, .083);
}

// Long green islands lie between the street and the walking lane. Each
// breaks at the entrance fans, leaving the transverse paths fully open.
function beds(k: Landscape, lane: Plan) {
  const { lawn, paving, granite } = k;
  const inner = k.parallel(lane, 3.93), outer = k.parallel(lane, 8.621);
  for (const [a, b] of [[0, 3], [7, 9], [13, 18], [20, 22], [25, 27]]) {
    const line = lane.slice(a, b + 1), rear = outer.slice(a, b + 1);
    k.fill(lawn, [...inner.slice(a, b + 1), ...rear.reverse()], .021);
    k.strip(granite, line, .197, .079, 3.91);
    k.strip(paving, line, .176, .068, 8.581);
    const hedge = k.parallel(line, 5.13), trees = k.parallel(line, 6.873);
    for (let i = 1; i < line.length; i++) {
      const n = Math.max(1, Math.floor(length(line[i - 1], line[i]) / 8.74));
      k.alley(trees[i - 1], trees[i], n, 6.38 + .677 * Math.sin(i * 17.27 + b), .58);
      k.shrubs(hedge[i - 1], hedge[i], 1.125);
    }
  }
  const poles = k.parallel(lane, 3.653);
  for (const i of [1, 3, 7, 9, 13, 15, 17, 20, 22, 25, 27]) k.lamp(poles[i], 4.122);
}

export function riversideLane(k: Landscape, lane: Plan) {
  k.strip(k.granite, lane, walkwayWidth + .491, .091);
  k.strip(k.paving, lane, walkwayWidth, walkwayHeight);
  for (const d of [-2.18, 2.18]) k.strip(k.granite, lane, .103, .119, d);
  k.slope(k.granite, k.parallel(lane, 3.426), .091, .357, -.055);
  k.slope(k.granite, k.parallel(lane, -3.426).reverse(), .091, .357, -.055);
}

export const southQuay: ShanghaiSite = {
  key: quayKey, ways: [], requires: [1286966217, 289656294],
  build(lots, material, _font, roads) {
    const plan = quayPlan(roads);
    if (!plan || plan.lane.length !== 30 || plan.openings.length !== 4)
      throw new Error('Missing Dongjiadu promenade or access survey');
    const k = landscape('Waima Road riverwalk', [284, 4519], 0, lots, material, roads);
    const lane = plan.lane.map(k.project), edge = plan.edge.map(k.project), water = bank.map(k.project);
    const roof = k.paint('Pale shelter roof', 0xd2e7e8, .287, .298, .234);
    // Extend *beneath* the asphalt (local +.01) to the opposite kerb so
    // neither road edge shows the gap down to the city base (local -.35).
    k.pad(k.granite, [...water, ...plan.subgrade.map(k.project).reverse()], -.055);
    k.strip(k.paving, edge, .714, .033, -.375);
    riversideLane(k, lane);
    k.strip(k.paving, water, 1.368, .058, 1.235);
    k.strip(k.steel, water, .156, .071, 1.804);
    coping(k, water);
    for (const { path, id } of plan.openings) shelter(k, roof, path.map(k.project), id === 1007200352);
    beds(k, lane);
    return k.build();
  },
};
