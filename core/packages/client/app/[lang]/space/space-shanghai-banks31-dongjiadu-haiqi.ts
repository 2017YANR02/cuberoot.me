import type { Material } from 'three';
import { groundFloor } from './space-shanghai-banks31-dongjiadu-haiqi-entrance';
import {
  cornice, haiqiNorth, haiqiSouth, haiqiTowers, haiqiWest, nose, pitch, type Haiqi, type HaiqiGroup,
} from './space-shanghai-banks31-dongjiadu-haiqi-plan';
import { liftHead, parapet } from './space-shanghai-banks31-dongjiadu-haiqi-roof';
import { balcony, casements, drum, skirt, type Paint } from './space-shanghai-banks31-dongjiadu-haiqi-windows';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { block, counterclockwise, front, sides, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { Members } from './space-shanghai-tower-members';

// Zhongshan South Road Lane 398. Four slabs face the raised garden
// between Baidu Road and Maojiayuan Road. The shortest block returns
// from Doushi Street, with projecting loggias at the two lift shafts.
// https://www.fang.com/xiaoqu/sh-1210027315/
type Site = ReturnType<typeof block>;
function paint({ g, finish }: Site): Paint {
  const batch = (m: Material) => new Members(g, m);
  return {
    tile: batch(exteriorFinish(finish('Ivory tile', 0xe4e1da, .041, .751, .048), 'cladding')),
    trim: batch(finish('Stone headers', 0xe7e1d3, .067, .678, .079)),
    plinth: batch(exteriorFinish(finish('Granite base', 0x726971, .053, .647, .057), 'cladding')),
    iron: batch(finish('Iron frames', 0x313c43, .413, .332, .048)),
    plant: batch(exteriorFinish(finish('Plant screens', 0x515a59, .276, .548, .061), 'louvre')),
    roof: batch(finish('Metal deck', 0x888581, .181, .62, .058)),
    glass: batch(curtain(finish('Casements', 0x607584, .319, .242, .001), 'apartment')),
    sea: batch(curtain(finish('Curved rooms', 0x4d7c7e, .336, .195, .001), 'apartment')),
    rail: batch(curtain(finish('Balconies', 0x77a19a, .312, .214, .041), 'pleat')),
    door: batch(curtain(finish('Lobby doors', 0x51686d, .321, .238, .001), 'entrance')),
    glow: batch(finish('Canopy lights', 0xffdc98, .046, .414, 1.531)),
  };
}

function shaft(m: Paint, b: Haiqi, f: Face, x: number, w: number) {
  const h = cornice(b);
  jamb(m.tile, f, x, -.07, h + 1.52, w, .711);
  box(m.trim, x, h + 1.468, .293, w + .135, .161, .928, f);
  casements(m, b, f, x, Math.min(1.145, w * .41), .736, true);
  if (b.side === 'low')
    for (let j = 1; j <= 3; j++)
      box(m.trim, x, h - pitch * j, .69, w + 1.821, .369, 1.29, f);
}

function flats(m: Paint, b: Haiqi, f: Face, w: number) {
  const broad = b.side === 'north', low = b.side === 'low';
  // The north house has a wider centre stack and narrow return panes.
  const count = broad ? 3 : 2, module = w / count;
  for (let j = 0; j < count; j++) {
    const x = module * (j + .5) - w / 2;
    const e = turn(f, x, 0, 0);
    shaft(m, b, e, 0, low ? 2.179 : 1.743);
    for (const s of both) {
      balcony(m, b, e, s * module * .143, module * .178, !broad || !j);
      casements(m, b, e, s * module * .312, module * .098);
      casements(m, b, e, s * module * .428, module * .088, low && s < 0 ? .39 : 0);
    }
  }
}

function curves(m: Paint, b: Haiqi, f: Face, span: number, count: number) {
  const w = span / count;
  for (let i = 0; i < count; i++) {
    const e = turn(f, (i + .5) * w - span / 2, 0, 0);
    shaft(m, b, e, 0, 1.961);
    for (const s of both) {
      drum(m, b, e, s * w * .231, w * .167, 1.884);
      casements(m, b, e, s * w * .108, w * .066, 0, true);
      casements(m, b, e, s * w * .381, w * .099, .126);
      casements(m, b, e, s * w * .463, w * .049, 0, true);
    }
  }
}

function end(m: Paint, b: Haiqi, f: Face, w: number, round: boolean) {
  const h = cornice(b), centre = w * nose.x;
  if (round) {
    drum(m, b, f, centre, w * nose.w, nose.depth, -.108);
    for (const s of both) {
      const x = s > 0 ? w * .398 : -w * .267;
      groundFloor(m, turn(f, x, 0, 0), s > 0 ? 3.313 : 4.173, undefined, false);
    }
    casements(m, b, f, -w * .267, w * .176, .337);
    casements(m, b, f, w * .398, w * .13, 0, true);
    return;
  }
  casements(m, b, f, w * .194, 1.787, .416, true);
  jamb(m.tile, f, -w * .031, -.069, h + 1.394, .821, .443);
  casements(m, b, f, w * .414, 1.176, 0, true);
  for (let j = 0; j < 3; j++) panel(m.plinth, -w * .21, h - 1.771 - j * .361, .12, w * .419, .114, f);
}

function northStreet(m: Paint, b: Haiqi, f: Face, i: number, w: number) {
  if (w > 18) {
    balcony(m, b, f, 0, 4.776, true);
    for (const s of both) {
      casements(m, b, f, s * w * .222, 2.608, .364);
      casements(m, b, f, s * w * .379, 2.12);
    }
  } else if (i === 1 || i === 5) {
    shaft(m, b, f, 0, 2.467);
    for (const s of both) casements(m, b, f, s * w * .326, 1.655, 0, true);
  } else if (w > 6) {
    for (const s of both) casements(m, b, f, s * w * .206, 2.181, 0, true);
  }
}

function tower(k: Site, m: Paint, b: Haiqi) {
  const h = cornice(b), points = counterclockwise(k.outline(b.way));
  const north = b.side === 'north', west = b.side === 'west', low = b.side === 'low';
  k.g.extrude({ points }, -.405, h + .405, m.tile.material);
  k.g.extrude({ points }, h - .011, .074, m.roof.material);
  sides(points, (a, c, i, span) => {
    const f = front(a, c);
    const round = north && i === 8;
    const entry = north ? (i === 3 ? 0 : undefined) : west ? (i === 3 ? 0 : undefined)
      : (i === b.main ? 0 : undefined);
    skirt(m, f, span);
    if (!round) groundFloor(m, f, span, entry, north && i !== b.main);
    if (i === b.main) {
      if (west) curves(m, b, f, span, 1);
      else flats(m, b, f, span);
      liftHead(m, f, b);
    } else if (north && i !== 8 && i !== 10) {
      northStreet(m, b, f, i, span);
    } else if (span > 18) {
      if (b.side === 'south') curves(m, b, f, span, 2);
      else if (low) flats(m, b, f, span);
      else {
        for (const s of both) {
          balcony(m, b, f, s * 5.488, 3.683, true);
          casements(m, b, f, s * 9.633, 2.411, .163);
          casements(m, b, f, s * 1.938, 1.228, 0, true);
        }
      }
    } else if (span > 9.4) end(m, b, f, span, round);
    parapet(m, f, span, h);
  });
}

function cluster({ key, anchor }: HaiqiGroup): ShanghaiSite {
  const blocks = haiqiTowers.filter(b => b.key === key);
  return {
    key,
    ways: blocks.map(b => b.way),
    build(lots, material) {
      const k = block('Haiqi ' + blocks[0].side, anchor, lots, material);
      const m = paint(k);
      for (const b of blocks) tower(k, m, b);
      for (const batch of Object.values(m)) batch.flush();
      return k.group();
    },
  };
}

export const haiqiRoad = cluster({ key: haiqiNorth, anchor: [-37.78, 3418.615] });
export const haiqiPair = cluster({ key: haiqiWest, anchor: [-34.69, 3487.423] });
export const haiqiMaojiayuan = cluster({ key: haiqiSouth, anchor: [28.384, 3494.803] });
