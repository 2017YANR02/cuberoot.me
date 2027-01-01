import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { gateKey } from './space-shanghai-banks31-dongjiadu-haiqi-court-plan';
import { parking, type Driveway } from './space-shanghai-banks31-dongjiadu-haiqi-garage';
import {
  booth, exitPillars, gates, gateway, postsAtGate, screen, seal,
} from './space-shanghai-banks31-dongjiadu-haiqi-gate-plan';
import { haiqiTowers } from './space-shanghai-banks31-dongjiadu-haiqi-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// The horizontal inscription reads from right to left.
// https://img1.soufunimg.com/viewimage/agents/2009_07/23/sh/project/1248316271355_000/1400x1050.jpg?t=1
function nameplate(k: Landscape, m: Driveway, font: Font, f: Face) {
  const { x, z, w, d } = screen;
  box(m.stone, x, .924, z, w, 2.048, d, f);
  const front = z + d / 2;
  box(m.dark, x, 1.154, front + .02, w - 1.453, 1.047, .211, f);
  box(m.curtain, x, 1.154, front + .098, w - 1.574, .923, .109, f);
  for (let j = 0; j < 3; j++)
    printSign(k.g, f, font, '海琪園'[j], [x + .912 - j * .87, 1.157, front + .174], .611, .654, m.brass.material);
  printSign(k.g, f, font, '中山南路398号', [x, .446, front + .042], 2.602, .236, m.dark.material);
  for (let j = 0; j < 2; j++) box(m.red, x - 1.381, .852 + j * .177, front + .171, .141, .143, .049, f);
}

// https://imgwcs2.soufunimg.com/viewimage/house/2019_07/19/b6de1f0b-e1ab-4a0d-82ae-d5f1d24675ca/1400x1050.jpg?t=1
function southMarker(k: Landscape, m: Driveway, font: Font) {
  const f = localFace(...k.project(seal), 0);
  box(m.roof, 0, 1.271, 0, 1.161, 2.704, 1.048, f);
  box(m.curtain, 0, 1.514, .557, 1.112, 2.114, .12, f);
  for (let j = 0; j < 3; j++) {
    box(m.white, 0, 2.116 - j * .574, .598, .671, .563, .095, f);
    printSign(k.g, f, font, '海琪園'[j], [0, 2.116 - j * .574, .662],
      .378, .437, m.brass.material);
  }
}

function guard(k: Landscape, m: Driveway, font: Font, f: Face) {
  const { x, z, w, d } = booth;
  const e = turn(f, x, z, 0);
  box(m.dark, 0, 1.395, 0, w, 3.21, d, e);
  for (let i = 0; i < 4; i++) {
    const half = (i % 2 ? d : w) / 2;
    const angle = i * Math.PI / 2;
    const face = turn(e, (i % 2 ? w : d) * -.5 * Math.sin(angle), (i % 2 ? w : d) * .5 * Math.cos(angle), angle);
    box(m.stone, 0, .449, .036, half * 2, .929, .128, face);
    sheet(m.curtain, face, .931, 2.595, .095 - half, half - .095, .078, 0, 0, 2, 1);
    for (const u of [0, 1, 2, 3]) box(m.iron, (.5 - u / 3) * (2 * half - .162), 1.75, .121, .097, 1.731, .128, face);
    panel(m.iron, 0, 2.172, .164, half * 2, .083, face);
    box(m.roof, 0, .916, .144, 2 * half + .152, .122, .379, face);
  }
  box(m.iron, 0, 2.844, 0, w + .887, .36, d + .632, e);
  box(m.roof, 0, 3.061, 0, w + .942, .131, d + .697, e);
  box(m.light, 0, 2.665, d / 2 + .182, w + .217, .082, .111, e);
  box(m.blue, -.182, .531, d / 2 + .114, 1.746, .361, .072, e);
  printSign(k.g, e, font, '398弄', [-.183, .531, d / 2 + .176], 1.016, .218, m.white.material);
}

// https://imgwcs2.soufunimg.com/viewimage/house/2019_07/19/3ae012cd-4453-47aa-b0f1-d94202461415/1400x1050.jpg?t=1
function gate(k: Landscape, m: Driveway, font: Font) {
  const f = localFace(...k.project([gates.x, gates.z]), gates.angle);
  box(m.roof, .445, -.171, .397, 9, .424, 21.683, f);
  const y = gateway.beam;
  for (const s of both) {
    for (const h of [-.21, .21])
      box(m.white, .482, y + h, .41 * s, gateway.span, .109, .084, f);
    for (let i = 0; i <= 10; i++)
      box(m.white, .482 + gateway.span * (i / 10 - .5), y, .41 * s, .069, .43, .095, f);
  }
  for (let i = 0; i <= 20; i++)
    box(m.white, .482 + gateway.span * (i / 20 - .5), y - .21, 0, .098, .09, .86, f);
  box(m.light, .48, y - .264, -.12, 7.824, .043, .173, f);
  for (const u of postsAtGate) {
    box(m.dark, u, y / 2, 0, .443, y + .31, .688, f);
    box(m.white, u, .264, 0, .467, .516, .724, f);
    box(m.light, u, 1.842, .371, .147, .497, .084, f);
  }
  guard(k, m, font, f);
  nameplate(k, m, font, f);
  // Rest the barrier upright at the side of the clear pedestrian aisle.
  box(m.brass, -3.557, .524, .717, .389, 1.121, .462, f);
  box(m.white, -3.531, 2.286, .866, .143, 2.724, .207, f);
  for (let i = 0; i < 5; i++)
    box(m.red, -3.531, 1.376 + .481 * i, .866, .152, .261, .218, f);
  for (const p of exitPillars) {
    const [a, b] = k.project(p);
    k.box(m.iron, a, .526, b, .582, 1.291, .582);
    k.box(m.light, a, 1.111, b, .616, .209, .618);
    k.box(m.iron, a, 1.246, b, .627, .117, .639);
  }
}

function paint(k: Landscape): Driveway {
  return {
    roof: k.paint('Bare concrete', 0x85868a, .053, .728, .069, 'cladding'),
    stone: k.paint('Monument granite', 0xb49c87, .074, .672, .072, 'cladding'),
    curtain: k.paint('Booth window', 0x465d5c, .349, .22, .001, 'glass'),
    dark: k.paint('Dark canopy', 0x303535, .422, .437, .078),
    brass: k.paint('Gold letters', 0xc59e57, .417, .366, .289),
    blue: k.paint('Blue signs', 0x224578, .251, .602, .177),
    white: k.paint('Lane paint', 0xe2e1ce, .071, .724, .308),
    red: k.paint('Scarlet', 0xbb4535, .173, .573, .217),
    louvre: k.paint('Service shutters', 0x49505a, .256, .536, .059, 'louvre'),
    iron: k.steel, light: k.light,
  };
}

export const haiqiGate: ShanghaiSite = {
  key: gateKey, ways: [], requires: haiqiTowers.map(b => b.way),
  build(lots, material, font, roads) {
    const k = landscape('Haiqi driveway', [0, 3460], 0, lots, material, roads);
    const m = paint(k);
    gate(k, m, font);
    southMarker(k, m, font);
    parking(k, font, m);
    return k.build();
  },
};
