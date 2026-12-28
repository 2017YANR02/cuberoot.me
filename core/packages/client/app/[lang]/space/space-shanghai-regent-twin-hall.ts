import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, type Lot } from './space-shanghai-block';
import { floorY } from './space-bund-regent-kit';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { both, pi } from './space-bund-regent-interiors-kit';
import { hallKit, landing, level, passage, type Hall } from './space-shanghai-regent-hall-kit';
import { bank } from './space-shanghai-regent-hall-bank';
import { landingShell } from './space-shanghai-regent-hall-landing';
import { landingSeat } from './space-shanghai-regent-hall-seat';
import { halfBay, wallRun, roomNiche } from './space-shanghai-regent-hall-gallery';

// Short approach from the guest lifts to the one twin on this floor.
// The swing, closer, threshold and the room-side finishes are in regentTwinRoom.
const west = -5.163, east = 1.304;
const door = -2.52;
const { north, south, ceiling } = passage;
const axis = (north + south) / 2, width = south - north;

// Closed cross-corridor leaves bound the short part represented here.
// They are model limits, not a claim about an exit or a route to the bar.
function crossDoors(k: Hall, side: number) {
  const { m, place, bar, plane, dot, rod, disc } = k;
  place(side < 0 ? west : east, 0, axis, side * pi / 2, () => {
    bar(m.umber, 0, ceiling / 2, -.067, width + .157, ceiling, .12);
    bar(m.bronze, 0, 2.39, -.001, width, .057, .04);
    plane(m.reed, 0, 2.503, .004, width, .163, 'front');
    bar(m.umber, 0, 2.611, .009, width, .049, .025);
    for (const s of both) {
      const x = .376 * s;
      bar(m.bronze, .789 * s, 1.191, .007, .068, 2.382, .065);
      bar(m.gold, .763 * s, 1.193, .04, .007, 2.386, .004);
      plane(m.walnut, x, 1.187, .002, .742, 2.344, 'front');
      bar(m.umber, x, .072, .008, .739, .116, .011);
      bar(m.bronze, x, .132, .014, .741, .006, .009);
      bar(m.bronze, .016 * s, 1.187, .009, .018, 2.348, .015);
      for (const y of [.193, .982, 1.712, 2.226]) disc(m.bronze, .75 * s, y, .021, .013, .095);
      // The narrow articulated stays fold against each door leaf.
      bar(m.umber, s * .543, 2.296, .029, .269, .063, .05);
      rod(m.bronze, [.582 * s, 2.331, .032], [.504 * s, 2.356, .099], .016);
      rod(m.bronze, [.504 * s, 2.356, .099], [.321 * s, 2.383, .028], .017);
      disc(m.gold, .504 * s, 2.351, .099, .012, .034);
      bar(m.umber, .105 * s, 1.072, .007, .083, .362, .009);
      for (const y of [.935, 1.209]) {
        dot(m.bronze, s * .105, y, .023, .028, .022);
        dot(m.gold, s * .105, y, .046, .016, .038);
      }
      rod(m.gold, [s * .105, .925, .07], [s * .105, 1.22, .07], .026);
    }
    bar(m.bronze, 0, .002, .024, 1.506, .004, .048);
  });
}

function passageToTwin(k: Hall) {
  const { m, bar, plane, disc, ball, pin } = k;
  wallRun(k, west, landing.pier - .392, true);
  wallRun(k, landing.wall + .392, east, true);
  roomNiche(k, door, 'existing');
  plane(m.walnut, door, 0, axis, 2 * halfBay, width, 'up', .173);
  for (const s of both) {
    const a = s < 0 ? west : door + halfBay;
    const b = s < 0 ? door - halfBay : east;
    const x = door + s * halfBay;
    wallRun(k, a, b, false);
    plane(m.runner, (a + b) / 2, 0, axis, b - a, width, 'up', .182);
    for (const t of both) {
      bar(m.shale, (a + b) / 2, .001, axis + t * .786, b - a, .0014, .014);
      bar(m.bronze, (a + b) / 2, .001, axis + t * .766, b - a, .0016, .004);
    }
    bar(m.bronze, x - s * .01, .001, axis, .014, .0016, width);
    crossDoors(k, s);
  }
  plane(m.plaster, (west + east) / 2, ceiling, axis, east - west, width, 'down', .228);
  for (const [x, z] of [[-4.716, -.31], [-3.236, .363], [-1.684, -.303], [-.291, .337], [.944, -.314]]) {
    pin(x, ceiling, axis + z);
  }
  // Fine perforations in the round grille over the landing return.
  disc(m.washed, -.943, ceiling - .007, axis, .112, .019, .112, 1, 24);
  disc(m.shell, -.943, ceiling - .015, axis, .104, .008, .104, 1, 24);
  for (let i = 0; i < 36; i++) {
    const a = 2.39996 * i, r = .0148 * Math.sqrt(i + .5);
    disc(m.umber, -.943 + r * Math.cos(a), ceiling - .019, axis + r * Math.sin(a), .0038, .0012, .0038, 1, 6);
  }
  disc(m.umber, -3.983, ceiling - .014, axis, .075, .029, .075, .889);
  ball(m.piano, -3.983, ceiling - .022, axis, .061, .047, .061, 10);
}

export function regentTwinHall(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Regent twin approach', [-1119.5, 850], lots, material);
  // Use the same guest-room shader coordinate band as regentTwinRoom.
  // Move the entire group onto the existing lowest tower slab in world space.
  site.g.group.position.y += floorY(0) - level;
  const k = hallKit(site, font);
  k.place(0, level, 0, 0, () => {
    passageToTwin(k);
    bank(k, 5);
    landingShell(k);
    landingSeat(k, 5);
  });
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
