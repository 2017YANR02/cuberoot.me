import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Face, Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { indigoArrival } from './space-shanghai-south-indigo-arrival';
import { indigoLobby } from './space-shanghai-south-indigo-lobby';
import { indigoRoom } from './space-shanghai-south-indigo-room';
import { indigoTerrace } from './space-shanghai-south-indigo-terrace';
import {
  deck, endFace, firstBay, flank, halfLength, halfWidth, indigoKit, pitch, roomBay, rows, sides,
  type IndigoKit,
} from './space-shanghai-south-indigo-kit';

// The former Bank of Shanghai headquarters has two combs of punched
// windows either side of a projecting glass spine. On the end walls the
// narrow light repeats every third window. The blue ledges turn the corner
// and stop at the high, plain piers below the two rooftop signs.
function indigoTower(k: IndigoKit) {
  const { m, box, rect, pane } = k;
  let cell = 0;
  function facade(face: Face, span: number, bays: number, leds: boolean, clearBays: number, first = 0) {
    const start = firstBay + pitch * first;
    const bay = span / bays;
    // End courses overlap the returns. Set the lips of each pair at
    // slightly different depths so their caps never share a plane.
    const endLip = bays === 15 ? .012 : 0;
    const pierTop = deck - .083 - endLip;
    const lightHeight = 2.56, sill = .33;
    const opening = (i: number) => bay * (i % 3 === 1 ? .506 : .743);
    for (let i = 0; i <= bays; i++) {
      const l = (i === 0 ? 0 : bay - opening(i - 1)) / 2;
      const r = (i === bays ? 0 : bay - opening(i)) / 2;
      const u = -span / 2 + bay * i + (r - l) / 2;
      rect(m.stone, face, u, (start + endLip + pierTop) / 2, -.193, l + r, pierTop - start - endLip, .388);
      rect(m.dark, face, u, (start + deck) / 2, -.203, l + r + .117, deck - start - .055, .089);
    }
    for (let j = first; j < rows; j++) {
      const floor = firstBay + j * pitch;
      rect(m.stone, face, 0, floor + .13, -.18, span - .01, .42 + endLip, .404);
      rect(m.stone, face, 0, floor + 3.403, -.178, span - .013, 1.046 + endLip, .404);
      rect(m.dark, face, 0, floor + 2.862, -.163, span - .12, .084 + endLip, .122);
      if (leds) {
        rect(m.trim, face, 0, floor + .046, .052, span + .04, .206 + endLip, .296);
        pane(m.blueLamp, face, 0, floor + .064, .221, span - .012, .197);
      }
      for (let i = 0; i < bays; i++) {
        const width = opening(i), u = -span / 2 + bay * (i + .5);
        const open = j === roomBay && i < clearBays;
        // Three adjacent lights share a room. Curtains temper the repeated
        // pattern of blue reflections without changing as the user moves.
        const curtains = Math.sin(7.6 * (cell + Math.floor(i / 3)) + j * 4.815 + j * j * .314) > .706;
        pane(open ? m.clear : curtains ? m.drapes : m.guest, face, u, floor + sill + lightHeight / 2, -.222,
          width + .011, lightHeight + .01, cell + i, j);
        if (i % 3 === 1) {
          rect(m.dark, face, u, floor + 1.224, -.184, width - .01, .056, .098);
        }
        if (open) {
          // Inside, the sill, rail and two reveal linings have independent
          // depth. The view out uses the same sheet seen from the quay.
          for (const dir of sides) {
            rect(m.dark, face, u + dir * (width / 2 - .031), floor + 1.62, -.324, .064, 2.61, .216);
            rect(m.dark, face, u + dir * width * .44, floor + 1.07, -.446, .036, .12, .166);
          }
          rect(m.steel, face, u, floor + 1.08, -.506, width + .17, .042 + endLip, .059);
          rect(m.trim, face, u, floor + .313, -.352, width + .14, .083 + endLip, .238);
          rect(m.dark, face, u, floor + 2.86, -.324, width, .077 + endLip, .212);
        }
      }
    }
    if (leds) rect(m.trim, face, 0, deck - .071, .081, span - .017, .268 + endLip, .269);
    cell += bays + 2;
  }

  for (const dir of sides) {
    facade(endFace(dir, halfLength), halfWidth * 2, 15, true, dir < 0 ? 5 : 0, dir < 0 ? 4 : 0);
    for (const end of sides) {
      const corner = dir < 0 && end < 0;
      facade(flank(dir, end * 15.325, halfWidth), 6.15, 4, true, corner ? 4 : 0);
      facade(flank(dir, end * 9.075, 11.68), 6.35, 4, false, 0);
      box(m.stone, end * 12.25, (firstBay + deck) / 2, dir * 11.89, .36, deck - firstBay - .071, 1.07);
      box(m.buff, end * 12.226, (firstBay + deck) / 2, dir * 12.446, .252, deck - firstBay - .113, .09);
      box(m.stone, end * 5.90, (firstBay + deck) / 2, dir * 11.998, .328, deck - firstBay - .056, 1.174);
      box(m.dark, end * 5.86, (firstBay + deck) / 2, dir * 12.56, .122, deck - firstBay - .111, .21);
    }
    const spine = flank(dir, 0, 12.56);
    pane(m.blue, spine, 0, (firstBay + deck) / 2, 0, 11.72, deck - firstBay, cell, 0, 7, rows);
    for (let j = 0; j <= rows; j++) {
      const y = firstBay + j * pitch;
      rect(m.dark, spine, 0, y, .032, 11.73, .119, .121);
      if (j > 3 && j < rows - 2 && j % 3 !== 0) {
        const u = ((j * 3 + 1) % 7 - 3) * 11.72 / 7;
        rect(m.dark, spine, u, y + 1.52, .046, 1.052, 1.176, .111);
        rect(m.steel, spine, u, y + 2.1, .138, 1.088, .06, .216);
      }
    }
    for (let j = 1; j < 7; j++)
      rect(m.dark, spine, (j - 3) * 11.72 / 7, (firstBay + deck) / 2, .014, .049, deck - firstBay, .094);
    cell += 9;
  }
}

export function bundIndigo(lots: Lot, material: MaterialFactory, font: Font) {
  const kit = indigoKit(lots, material, font);
  indigoTower(kit);
  indigoArrival(kit);
  indigoLobby(kit);
  indigoRoom(kit);
  indigoTerrace(kit);
  return kit.group();
}
