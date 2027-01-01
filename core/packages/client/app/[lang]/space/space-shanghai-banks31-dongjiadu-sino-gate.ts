import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { planter } from './space-shanghai-banks31-dongjiadu-planting';
import {
  archKey, courtWay, gateTowers, northArch, screen, southArch,
} from './space-shanghai-banks31-dongjiadu-sino-court-plan';
import { centre } from './space-shanghai-banks31-dongjiadu-sino-plan';
import { finish, lantern, limestone, type Paint, type Site } from './space-shanghai-banks31-dongjiadu-sino-stone';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { inscription } from './space-shanghai-banks31-dongjiadu-yuelai-facade';
import { sprays } from './space-shanghai-banks31-jiangnan-foliage';
import { block, localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft, panel, post, top, turn } from './space-shanghai-raffles-one-kit';

export const axis = (b: Survey) => localFace(b.centre[0] - centre[0], b.centre[1] - centre[1], b.angle);

function nameplate(k: Site, m: Paint, f: Face, font: Font, w: number, y: number) {
  box(m.bronze, 0, y, .337, w, 1.382, .163, f);
  panel(m.dark, 0, y, .431, w - .174, 1.235, f);
  inscription(k, f, font, '融创外滩壹号院', [0, y + .157, .462], w - .921, .471, m.gold, '外滩壹号院');
  for (const [x, w, name] of [[-.864, .573, 'ONE'], [-.077, .714, 'SINO'], [.846, .804, 'PARK']] as const)
    inscription(k, f, font, name, [x, y - .354, .463], w, .159, m.light);
  for (const s of both) box(m.gold, 0, y + .614 * s, .46, w - .138, .039, .077, f);
}

function shutters(k: Site, m: Paint, f: Face, font: Font, w: number, h: number, name: boolean) {
  const y = h / 2 + .183;
  box(m.dark, 0, y, .095, w, h - 1.187, .257, f);
  const n = Math.floor(w / .266);
  for (let i = 0; i < n; i++)
    box(m.light, ((i + .5) / n - .5) * (w - .489), y, .221, (w - .49) / n - .019, h - 1.706, .14, f);
  for (const s of both) {
    box(m.bronze, 0, y + s * (h / 2 - .69), .253, w + .051, .249, .223, f);
    box(m.gold, 0, y + s * (h / 2 - .806), .371, w - .274, .044, .037, f);
    box(m.bronze, s * (w / 2 - .111), y, .251, .252, h - 1.219, .231, f);
    box(m.gold, s * (w / 2 - .233), y, .369, .04, h - 1.543, .037, f);
    for (let j = 1; j < n; j++)
      box(m.light, w * (j / n - .5), y + s * (h / 2 - .651), .376, .089, .164, .039, f);
  }
  if (name) nameplate(k, m, f, font, w - .517, y);
}

// Deep bronze reveals around the open central pedestrian entrance.
// https://www.sunac.com.cn/upload/img/2019-07-16/4e7892e6-407e-4ade-92fc-20e763f83e0d.jpg
function gate(k: Site, m: Paint, b: Survey, font: Font) {
  const out = b === southArch ? 1 : -1, f = axis(b);
  const r = gateTowers(b), d = b.d / 2, half = b.w / 2, h = b.h;
  const wing = half - r, clearance = h - 1.251;
  for (const s of both) {
    const g = turn(f, s * (r + wing / 2), 0, 0);
    box(m.sand, 0, h / 2 - .138, 0, wing, h + .338, b.d, g);
    box(m.base, 0, .424, 0, wing + .033, .881, b.d + .283, g);
    box(m.light, 0, .806, 0, wing + .046, .166, b.d + .301, g);
    box(m.slate, 0, h - .135, 0, wing + .122, .358, b.d + .199, g);
    box(m.light, 0, h + .075, 0, wing + .216, .217, b.d + .391, g);
    for (const t of both) {
      const q = turn(f, 0, t * d, t === 1 ? 0 : Math.PI);
      box(m.light, (r + .598) * s, h / 2 + .251, .157, 1.162, h - .615, .356, q);
      lantern(m, q, (r + .603) * s, 2.874, .366);
      box(m.light, (half - .344) * s, h / 2 + .368, .123, .704, h - .846, .308, q);
      const x = (r + 1.404 + (wing - 2.331) * .5) * s;
      shutters(k, m, turn(q, x, 0, 0), font, wing - 2.331, h, t === out && s === 1);
      for (const u of [r + .092, r + 1.086, half - .602, half - .089])
        panel(m.slate, s * u, h / 2 + .361, .347, .024, h - 1.21, q);
    }
  }
  box(m.bronze, 0, clearance + .274, 0, r * 2 + .085, .542, b.d + .219, f);
  box(m.light, 0, clearance + .734, 0, r * 2 + .048, .426, b.d + .186, f);
  box(m.slate, 0, clearance + 1.008, 0, r * 2 + .133, .137, b.d + .288, f);
  for (const s of both) {
    const g = turn(f, 0, s * d, s > 0 ? 0 : Math.PI);
    box(m.lamp, 0, clearance + .381, .131, r * 2 + .121, .052, .063, g);
    for (const t of both) {
      box(m.bronze, t * (r - .072), clearance / 2, .111, .257, clearance + .188, .232, g);
      box(m.gold, t * (r - .139), clearance / 2, .24, .057, clearance, .047, g);
    }
  }
  for (let i = 0; i < 7; i++) {
    const z = (i / 6 - .5) * (b.d - .262);
    const span = r - .151 + .096 * Math.abs(3 - i) / 3;
    const hi = clearance - .214 + .048 * Math.abs(3 - i);
    for (const s of both) {
      box(m.bronze, s * span, hi / 2, z, .202, hi + .121, .642, f);
      box(m.gold, s * (span - .118), hi / 2, z, .046, hi + .038, .078, f);
      if (Math.abs(i - 3) === 2) box(m.lamp, s * (span - .129), .161, z, .184, .123, .166, f);
    }
    box(m.bronze, 0, (hi + clearance) / 2, z, span * 2, clearance - hi + .026, .652, f);
    box(m.gold, 0, hi, z, span * 2, .051, .076, f);
  }
}

// Tiered evergreen and glazed pot set in front of the stepped garden wall.
// https://imgwcs2.soufunimg.com/viewimage/house/2019_06/28/3c50c091-a464-4fd1-9d45-bbea9a71c600/1400x1050.jpg
function pine(k: Site, m: Paint, f: Face) {
  const pot = turn(f, 0, 1.631, 0);
  loft(m.bronze, pot, 0, 0, ellipse(2.625, 2.625, 30), [
    [.603, .808], [.694, .943], [.711, .897], [.918, 1], [1.084, .989], [1.122, .922],
    [1.173, .981], [1.254, .978], [1.293, .943], [1.309, .825],
  ]);
  post(m.gold, 0, 1.223, 0, 1.292, .023, 30, 1.292, pot);
  post(m.dark, 0, 1.302, 0, 1.109, .049, 28, 1.109, pot);
  const leaf = planter(k.finish, 'Ornamental pine');
  const branch = (x: number, y: number, z: number, u: number, v: number, w: number, r: number) =>
    m.dark.strut(pot(x, y, z), pot(u, v, w), r, 7);
  const tiers = [[0, 1.329], [-.258, 1.936], [.136, 2.488], [-.123, 3.224], [.153, 3.762], [.058, 4.626]];
  const crown = (u: number, y: number, v: number, r: number) => {
    const [x, , z] = pot(u, y, v);
    sprays(k.g, leaf, x, y, z, r, .364, 19);
    sprays(k.g, leaf, x, y + .121, z, r * .834, .379, 16);
    sprays(k.g, leaf, x, y + .225, z, r * .533, .253, 11);
  };
  for (let i = 1; i < tiers.length; i++) {
    const [x, y] = tiers[i - 1], [u, v] = tiers[i];
    branch(x, y - .032, 0, u, v + .054, 0, .21 - .023 * i);
    for (const s of both) {
      const a = .848 * i + Math.PI * s / 2;
      const c = s * (.918 - .092 * i) * (s > 0 ? .813 : 1);
      const z = Math.cos(a) * .493, h = v - .318 + .114 * s;
      branch(x, y + .064, 0, c, h, z, .064);
      branch(c, h, z, c + .241 * s, h + .131, z - .05, .045);
      crown(c + .277 * s, h + .196, z, .682 - i * .048);
    }
  }
  crown(.086, 4.488, 0, .675);
  for (let i = 0; i < 6; i++) {
    const a = i / 3 * Math.PI;
    crown(.721 * Math.cos(a), 1.332, .673 * Math.sin(a), .388);
  }
}

function backdrop(k: Site, m: Paint) {
  const f = axis(screen), r = screen.w / 2;
  box(m.dark, 0, 2.434, 0, screen.w, 4.035, .991, f);
  box(m.light, 0, screen.h - .186, 0, screen.w + .139, .477, 1.123, f);
  box(m.dark, 0, .323, .355, screen.w + .572, .588, 2.361, f);
  box(m.light, 0, .612, .364, screen.w + .682, .115, 2.484, f);
  post(m.dark, 0, .272, 1.349, 2.479, .618, 40, 2.467, f);
  post(m.light, 0, .626, 1.349, 2.522, .089, 40, 2.522, f);
  post(m.bronze, 0, .679, 1.349, 2.339, .022, 40, 2.339, f);
  for (const s of both) {
    box(m.light, (r - .197) * s, 2.474, 0, .463, 3.669, 1.131, f);
    for (let j = 0; j < 5; j++) {
      const x = s * (r - .703 - j * .155);
      box(m.bronze, x, 2.361, .562, .107, 3.495, .164, f);
    }
    box(m.light, 2.836 * s, 2.149, .661, .308, 3.024, .463, f);
    box(m.lamp, 2.659 * s, 2.186, .752, .069, 2.719, .094, f);
    for (let j = 0; j < 5; j++)
      box(m.light, (2.433 - .239 * j) * s, 2.13, .648, .158, 2.792, .337, f);
  }
  box(m.bronze, 0, 3.988, .577, 7.596, .186, .212, f);
  box(m.light, 0, 3.67, .751, 5.968, .349, .496, f);
  box(m.sand, 0, 2.146, .601, 3.163, 2.869, .204, f);
  for (let i = -6; i <= 6; i++) {
    const x = .208 * i;
    box(m.light, x, 2.261, .715, .116, 2.409, .098, f);
  }
  for (const s of both) top(m.lamp, 1.842 * s - .151, 1.842 * s + .151, 1.62, 1.798, .711, f);
  pine(k, m, f);
}

export const sinoGate: ShanghaiSite = {
  key: archKey, ways: [], requires: [courtWay],
  build(lots, material, font) {
    const k = block('Sino Park gates', centre, lots, material);
    const m = limestone(k, false);
    for (const b of [northArch, southArch]) gate(k, m, b, font);
    backdrop(k, m);
    return finish(k, m);
  },
};
