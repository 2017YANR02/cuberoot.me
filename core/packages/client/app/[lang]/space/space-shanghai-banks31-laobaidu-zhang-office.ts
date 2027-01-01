import { officeCourt } from './space-shanghai-banks31-laobaidu-zhang-office-court';
import { both, eaves, officeKit, sash, storey, type OfficeKit } from './space-shanghai-banks31-laobaidu-zhang-office-kit';
import { zhangOffice } from './space-shanghai-banks31-laobaidu-zhang-office-plan';
import { officeRoof } from './space-shanghai-banks31-laobaidu-zhang-office-roof';
import { block, length, planPoint, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// Surviving office and infirmary of Zhangjiabang Power Station. The
// waterfront facade faces the tributary, not the Huangpu to the west.
// https://mzj.sh.gov.cn/lnb-wsws/20220512/704b34d97a924f2386ca03758b5ed0f0.html
// https://www.somchina.cn/wp-content/uploads/fly-images/77293/JWMarriott_013_jpg-1644465309-scaled-1366x767-c.jpg
const { room, gallery, plan, anchor, way, key } = zhangOffice;
const { half, back, front, elbow, north } = room;
const { wing, wall, spread, column } = gallery;

function entry(k: OfficeKit, f: Face, x: number, y: number, width: number) {
  const { box, wood, plaster, stone, pane, coping, lead } = k;
  const w = width / 2;
  box(wood, f, x, y, .042, width + .112, 3.122, .176);
  box(stone, f, x, y + 3.158, .113, width + .647, .169, .383);
  box(coping, f, x, y + 3.324, .119, width + .786, .131, .431);
  for (const s of both) {
    const u = x + s * w / 2, r = (w - .248) / 2;
    box(plaster, f, x + s * (w + .157), y, .075, .229, 3.173, .234);
    box(coping, f, u, y + .116, .157, w - .183, .633, .113);
    box(wood, f, u, y + .183, .209, w - .311, .485, .053);
    for (const [a, b] of [[.917, 2.365], [2.524, 2.988]])
      sheet(pane, f, y + a, y + b, u - r, u + r, .171, 0, 0, 2, 1);
    for (const a of [1.381, 1.889]) box(wood, f, u, y + a, .186, 2 * r, .058, .063);
    box(wood, f, u, y + .877, .183, .061, 2.161, .063);
    box(lead, f, x + s * .112, y + .964, .239, .047, .493, .063);
    for (const a of [1.021, 1.421]) box(lead, f, x + s * .112, y + a, .157, .058, .052, .167);
  }
  box(stone, f, x, y - .128, .221, width + .647, .194, .541);
}

function galleryFace(k: OfficeKit) {
  const { box, frame, at, wood, lead, plaster, coping, lamp, stone } = k;
  const inside = at(0, wall), width = 2 * wing, depth = front - wall;
  box(stone, frame, 0, -.372, wall + depth / 2, width + .146, .476, depth + .061);
  box(stone, frame, 0, storey - .225, wall + depth / 2, width + .177, .283, depth + .064);
  box(wood, frame, 0, eaves - .486, wall + depth / 2, width + .152, .239, depth + .091);
  box(plaster, frame, 0, eaves - .262, wall + depth / 2, width + .185, .254, depth + .153);
  box(wood, frame, 0, eaves - .703, column, width + .028, .346, .471);
  box(stone, frame, 0, eaves - .652, column + .247, width + .051, .207, .116);
  for (const y of [storey - .216, eaves - .496]) {
    for (let i = -7; i <= 7; i++)
      box(wood, frame, i * .671, y - .126, wall + depth / 2, .091, .143, depth - .413);
  }
  for (const s of both) {
    for (const y of [.091, storey + .044]) {
      entry(k, inside, s * spread / 2, y, 1.738);
      sash(k, inside, s * 4.272, y + .842, 1.076, 2.078, 2, y + s * .521, false);
      const z = wall + 1.291;
      box(lead, frame, s * spread / 2, y + 3.23, z, .048, .589, .048);
      box(lead, frame, s * spread / 2, y + 3.204, z, .419, .073, .404);
      box(lamp, frame, s * spread / 2, y + 2.949, z, .287, .269, .288);
      box(lead, frame, s * spread / 2, y + 2.89, z, .341, .061, .347);
    }
    const loggia = at(s * spread / 2, column);
    box(k.wall, loggia, 0, storey + .02, .035, spread, .843, .433);
    box(stone, loggia, 0, storey + .854, .052, spread, .132, .527);
    for (let i = -2; i <= 2; i++) {
      box(coping, loggia, i * .696, storey + .218, .244, .581, .454, .113);
      box(k.wall, loggia, i * .696, storey + .277, .301, .439, .338, .063);
    }
    box(coping, loggia, 0, storey - .457, .071, spread, .324, .52);
    // Brick segmental arch below the balcony. The soffit under
    // every voussoir is visible looking back from the open gallery.
    const n = 13, extent = spread / 2 - .173;
    for (let i = 0; i < n; i++) {
      const a = 2 * i / n - 1, b = 2 * (i + 1) / n - 1;
      const top = storey - .446;
      const bottom = (p: number) => storey - .568 - .657 * p * p;
      const pts = (z: number) => [loggia(a * extent, bottom(a), z), loggia(b * extent, bottom(b), z),
        loggia(b * extent, top, z), loggia(a * extent, top, z)];
      const material = i === 6 ? stone : i % 2 ? coping : k.wall;
      const p = pts(.403), q = pts(-.231);
      material.quad(p[0], p[1], p[2], p[3]);
      material.quad(q[3], q[2], q[1], q[0]);
      plaster.quad(q[0], q[1], p[1], p[0]);
      coping.strut(loggia(a * extent, bottom(a), .417), loggia(b * extent, bottom(b), .417), .089);
    }
  }
  for (const s of [-1, 0, 1]) {
    const f = at(s * spread, column);
    for (const y of [.101, storey + .046]) {
      box(stone, f, 0, y, 0, .608, .449, .616);
      box(plaster, f, 0, y + .437, 0, .476, 3.241, .498);
      box(stone, f, 0, y + .466, 0, .582, .142, .574);
      box(stone, f, 0, y + 3.195, 0, .555, .124, .579);
      box(stone, f, 0, y + 3.581, 0, .623, .234, .654);
      box(plaster, f, 0, y + 3.797, 0, .752, .191, .711);
    }
  }
}

function masonry(k: OfficeKit) {
  const { box, frame, site, at, paving, coping, lead, stone } = k;
  const outline = { points: plan.map(([u, v]) => planPoint(frame, u, v)) };
  site.g.extrude(outline, -.382, eaves + .391, k.wall.material);
  function courses(f: Face, w: number, opening = 0) {
    const plinth = (x: number, span: number) => {
      box(paving, f, x, -.357, .051, span + .122, .938, .157);
      box(coping, f, x, .566, .081, span + .159, .226, .189);
      const l = x - span / 2, r = x + span / 2, n = Math.max(1, Math.round(span / .867));
      sheet(lead, f, .274, .284, l, r, .136);
      for (let i = 0; i < n; i++) {
        const u = l + i * span / n, v = u + span / (2 * n);
        if (i > 0) sheet(lead, f, .038, .274, u - .005, u + .005, .136);
        sheet(lead, f, .284, .566, v - .005, v + .005, .136);
      }
    };
    if (opening) {
      for (const s of both) plinth(s * (w + opening) / 4, (w - opening) / 2);
    } else plinth(0, w);
    box(stone, f, 0, storey - .042, .022, w + .108, .094, .125);
    box(coping, f, 0, storey + .078, .023, w + .121, .113, .138);
    box(coping, f, 0, eaves - .241, .062, w + .164, .151, .19);
    const count = Math.round(w / 4.1);
    for (let i = 0; i < count; i++) {
      const x = w * ((i + .5) / count - .5);
      if (opening && Math.abs(x) < opening / 2 + .38) continue;
      box(lead, f, x, .179, .119, .711, .247, .062);
      for (let j = -2; j <= 2; j++) box(paving, f, x + j * .112, .175, .178, .043, .251, .069);
    }
  }
  for (const s of both) {
    const f = at(s * (half + wing) / 2, front);
    courses(f, half - wing);
    const start = s < 0 ? back : north;
    courses(at(s * half, (start + front) / 2, -s * Math.PI / 2), front - start);
    const end = at(s * half, 0, -s * Math.PI / 2);
    for (const y of [0, storey]) {
      sash(k, f, 0, y + .976, 1.327, 2.307, 2, y + 9 + s);
      const positions = s < 0 ? [-3.48, 1.615] : [-10.321, -5.972, -1.363, 2.026];
      for (const z of positions) sash(k, end, -s * z, y + 1.115, 1.704, 2.142, 3, y + z + 13);
    }
    const u = -s * 1.611;
    box(lead, f, u, 1.724, .076, .093, .566, .138);
    box(lead, f, u, 2.223, .189, .109, .081, .298);
    box(lead, f, u, 2.19, .346, .322, .109, .362);
    box(k.lamp, f, u, 1.821, .346, .216, .371, .231);
    box(lead, f, u, 1.766, .346, .274, .077, .297);
    for (let i = 0; i < 11; i++)
      box(i % 2 ? coping : k.wall, f, s * 2.126, .814 + i * .676, .054, .461, .269, .221);
    const gutter = s * (half + .221), z = front - .276;
    lead.strut(frame(gutter, .398, z), frame(gutter, eaves - .117, z), .117, 7);
    lead.strut(frame(gutter, .409, z), frame(gutter, .233, z + .26), .117, 7);
    for (const y of [1.354, 3.249, 5.161, 7.232])
      box(lead, frame, gutter - s * .098, y, z, .381, .063, .174);
  }
  const rear = at((elbow + half) / 2, north, Math.PI);
  courses(rear, half - elbow);
  for (const y of [0, storey]) {
    for (const s of both) sash(k, rear, s * 1.719, y + 1.189, 1.741, 2.013, 3, 7 + y + s);
    sash(k, at(elbow, -9.597, Math.PI / 2), 0, y + 1.526, 1.128, 1.641, 2, 8 + y);
  }
  const backWall = at((elbow - half) / 2, back, Math.PI);
  courses(backWall, half + elbow, 2.372);
  for (const y of [0, storey]) for (const u of [-3.661, 0, 3.661]) {
    if (!u && !y) entry(k, backWall, u, .102, 2.031);
    else sash(k, backWall, u, y + 1.127, 1.624, 2.011, 3, 27 + y + u);
  }
}

export const laobaiduZhangOffice: ShanghaiSite = {
  key, ways: [way],
  build(lots, material) {
    const site = block('Zhangjiabang Former Power Station Office', anchor, lots, material);
    const k = officeKit(site);
    const p = site.outline(way);
    if (p.length !== 6 || length(p[2], planPoint(k.frame, -half, front)) > .107 ||
      length(p[0], planPoint(k.frame, half, north)) > .107)
      throw Error('Recheck the Zhangjiabang office loggia');
    masonry(k);
    galleryFace(k);
    officeRoof(k);
    officeCourt(k);
    return k.done();
  },
};
