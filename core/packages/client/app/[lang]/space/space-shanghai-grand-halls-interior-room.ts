import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { room, type HallKit } from './space-shanghai-grand-halls-interior-kit';

const half = room.w / 2, end = room.d / 2;
const doorTop = 4.31;

// A two-leaf door and its bronze push plates. The room-facing pair is
// parked against the wall so the whole central opening remains walkable.
function pairOfLeaves(k: HallKit, width: number, height: number, open = false) {
  const { m, bar, place } = k;
  const leaf = width / 2;
  for (const s of both) {
    place(s * (leaf * .5 + (open ? width * .5 - .22 : 0)), 0, 0, 0, () => {
      bar(m.timber, 0, height / 2, .035, leaf - .018, height - .022, .097);
      for (const side of both) {
        bar(m.edge, side * (leaf / 2 - .047), height / 2, .085, .046, height - .039, .026);
        bar(m.gold, side * (leaf / 2 - .111), height / 2, .084, .013, height - .051, .018);
      }
      bar(m.walnut, 0, height / 2, .085, leaf - .271, height - .318, .022);
      for (const y of [.139, height - .139]) bar(m.gold, 0, y, .092, leaf - .205, .021, .019);
      const x = -s * (leaf * .5 - .203);
      bar(m.edge, x, 1.39, .101, .102, 1.487, .027);
      for (const y of [.91, 1.875]) bar(m.gold, x, y, .162, .067, .076, .117);
      bar(m.gold, x, 1.391, .223, .044, 1.175, .045);
    });
    bar(m.edge, s * (leaf + .033), height / 2, .043, .077, height + .009, .12);
  }
  bar(m.edge, 0, height + .054, .036, width + .151, .103, .097);
  bar(m.gold, 0, height + .103, .096, width + .196, .014, .024);
}

function vestibule(k: HallKit) {
  const { m, bar, place, dot } = k;
  const { door, lobby } = room;
  const depth = lobby - end, mid = end + depth / 2;
  // The vestibule terminates inside the north core. Its outer leaves do
  // not cut through the reception screen or change the older walking tour.
  bar(m.stone, 0, -.006, mid + .006, door * 2 + .109, .012, depth + .023);
  bar(m.timber, 0, doorTop + .066, mid, door * 2 + .112, .133, depth + .106);
  bar(m.timber, 0, doorTop / 2, lobby + .064, 2 * door + .248, doorTop + .016, .107);
  bar(m.gold, 0, .003, end, door * 2 - .013, .006, .055);
  for (const s of both) {
    bar(m.stone, s * (door + .051), doorTop / 2, mid, .109, doorTop + .024, depth + .042);
    bar(m.timber, s * (door - .003), .112, mid, .035, .226, depth - .013);
    bar(m.shade, s * (door - .064), doorTop - .024, mid, .057, .031, depth - .051);
    bar(m.edge, s * (door - .018), doorTop * .5, mid - .433, .072, doorTop, .067);
    dot(m.socket, s * .994, doorTop - .004, mid, .118);
    dot(m.lamp, s * .994, doorTop - .009, mid, .074);
  }
  place(0, 0, lobby, pi, () => pairOfLeaves(k, 2 * door - .135, doorTop - .16));
  place(0, 0, end, pi, () => {
    bar(m.timber, 0, (doorTop + room.h) / 2, -.071, 2 * door, room.h - doorTop, .145);
    for (const s of both) {
      const panel = half - door;
      bar(m.timber, s * (door + panel / 2), room.h * .5, -.093, panel + .007, room.h, .184);
      bar(m.walnut, s * (door + panel / 2), .28, .031, panel - .019, .56, .085);
      for (let i = 0; i < 6; ++i) {
        const x = s * (door + (i + .5) * panel / 6);
        bar(i % 2 ? m.timber : m.walnut, x, 5.569, .023, panel / 6 - .059, 9.971, .059);
        bar(m.edge, x + s * (panel / 12 - .069), 5.547, .069, .075, 9.969, .061);
        bar(m.gold, x + s * (panel / 12 - .114), 5.558, .073, .012, 9.974, .032);
      }
      bar(m.stone, s * 5.644, 5.341, .123, 1.36, 10.686, .194);
      bar(m.shade, s * 4.941, 5.371, .143, .037, 10.374, .063);
      bar(m.edge, s * 5.642, .19, .228, 1.421, .387, .129);
      bar(m.gold, s * 5.649, .394, .268, 1.436, .038, .051);
    }
    // Horizontal registers tie the high opening to the two pale jambs.
    for (const y of [4.664, 4.892, 9.854, 10.289])
      bar(m.edge, 0, y, .128, 9.902, .078, .139);
    for (let j = -14; j <= 14; ++j) {
      bar(m.walnut, j * .327, 7.378, .077, .243, 4.786, .122);
      bar(m.edge, j * .327 - .139, 7.383, .151, .043, 4.757, .076);
    }
    bar(m.shade, 0, 4.535, .117, 9.605, .069, .08);
    place(0, 0, .088, 0, () => pairOfLeaves(k, 2 * door, doorTop, true));
  });
}

function panelledEnds(k: HallKit) {
  const { m, bar, place } = k;
  for (const s of both) place(s * half, 0, 0, s * pi / 2, () => {
    bar(m.timber, 0, room.h / 2, -.085, room.d + .172, room.h, .17);
    const pitch = room.d / 9;
    for (let j = -4; j <= 4; ++j) {
      const x = j * pitch;
      const door = Math.abs(j) === 3, lo = door ? 3.387 : .305;
      bar(m.walnut, x, (lo + 10.74) / 2, .023, pitch - .136, 10.74 - lo, .071);
      for (let line = -3; line <= 3; ++line) {
        const a = x + line * .283;
        bar(m.timber, a, (lo + 10.74) / 2, .077, .139, 10.73 - lo, .108);
        if (!(line % 3)) bar(m.edge, a - .051, (lo + 10.74) / 2, .142, .024, 10.736 - lo, .037);
      }
      bar(m.edge, x - pitch / 2 + .037, 5.305, .087, .105, 10.613, .196);
      if (door) place(x, 0, .045, 0, () => pairOfLeaves(k, 2.026, 3.27));
      else {
        bar(m.edge, x, .139, .057, pitch - .071, .278, .167);
        bar(m.gold, x, .285, .133, pitch - .082, .036, .064);
      }
      for (const u of [-.803, .803]) {
        bar(m.socket, x + u, lo + .15, .158, .184, .173, .076);
        bar(m.shade, x + u, lo + .138, .202, .133, .039, .023);
      }
    }
  });
}

// A pale stepped surround, an uninterrupted ventilation plinth and two
// slim lamps set into the flanking bronze stiles frame the painted wall.
function pictureWall(k: HallKit) {
  const { m, bar, dot, place } = k;
  place(0, 0, -end, 0, () => {
    bar(m.timber, 0, room.h / 2, -.088, room.w + .031, room.h, .176);
    bar(m.timber, 0, 5.44, .1115, 18.765, 9.376, .222);
    for (const sign of both) {
      for (const [x, w, depth] of [[11.182, 2.012, .223], [13.721, 3.063, .119], [16.361, 2.208, .20]]) {
        bar(m.stone, sign * x, 5.46, depth * .5, w, 10.922, depth);
        bar(m.edge, sign * x, .106, depth + .012, w - .012, .214, .076);
      }
      for (const x of [12.181, 15.248]) bar(m.shade, sign * x, 5.396, .152, .041, 10.724, .031);
      bar(m.shade, sign * 17.22, 5.407, .217, .059, 10.752, .09);
      bar(m.edge, sign * 9.834, 5.413, .179, .688, 10.845, .326);
      for (const x of [9.479, 9.575, 10.053, 10.132])
        bar(m.gold, sign * x, 5.45, .35, .038, 10.9, .038);
      bar(m.socket, sign * 9.816, 2.196, .359, .371, 1.927, .109);
      bar(m.shade, sign * 9.816, 2.193, .418, .289, 1.692, .055);
      for (const y of [1.503, 2.881]) bar(m.edge, sign * 9.816, y, .459, .328, .029, .046);
      bar(m.gold, sign * 9.816, 2.198, .466, .019, 1.717, .033);
      for (let i = 0; i < 3; i++)
        bar(i === 1 ? m.edge : m.gold, sign * (9.382 + .051 * i), 5.436, .269 + i * .026,
          .055, 9.434 + .092 * i, .056);
    }
    for (const y of [.733, 10.142]) {
      bar(m.gold, 0, y, .267, 18.818, .07, .046);
      bar(m.edge, 0, y + (y < 1 ? -.072 : .072), .249, 18.941, .09, .138);
    }
    bar(m.socket, 0, .336, .196, 19.044, .672, .24);
    for (let j = -98; j <= 98; ++j)
      bar(m.edge, j * .096, .238, .337, .027, .405, .061);
    bar(m.walnut, 0, .496, .327, 19.08, .128, .149);
    bar(m.gold, 0, .427, .391, 19.125, .018, .045);
    bar(m.timber, 0, 10.487, .265, 19.306, .455, .376);
    for (let i = 0; i < 3; ++i) {
      bar(m.edge, 0, 10.342 + i * .156, .47, 19.194, .053, .086);
    }
    bar(m.gold, 0, 10.707, .451, 19.343, .073, .147);
    bar(m.shade, 0, 10.286, .478, 19.077, .033, .061);
    for (let j = -13; j <= 13; ++j) {
      dot(m.socket, j * .704, 10.251, .469, .077);
      dot(m.lamp, j * .704, 10.247, .469, .052);
    }
  });
}

function cofferedCeiling(k: HallKit) {
  const { add, dot, m, bar, place } = k;
  const cell = 1.961, xEdge = cell * 4.5, zEdge = cell * 2.5;
  add(m.timber, new THREE.PlaneGeometry(room.w + .088, room.d + .098).rotateX(pi / 2), 0, room.h, 0);
  // Each cell is a recessed diffuse panel with sloping bronze returns.
  // At a junction, three small downlights flank the deep longitudinal rib.
  for (let j = -4; j <= 4; ++j) for (let i = -2; i <= 2; ++i) {
    place(j * cell, 0, i * cell, 0, () => {
      add(m.shade, new THREE.PlaneGeometry(1.344, 1.344).rotateX(pi / 2), 0, 11.643, 0);
      for (let side = 0; side < 4; ++side) place(0, 0, 0, side * pi / 2, () => {
        k.strip(m.ceiling, 1, (u, upper) => upper ?
          [(u - .5) * 1.344, 11.644, -.672] : [(u - .5) * 1.872, 11.355, -.936]);
        bar(m.edge, 0, 11.624, -.665, 1.36, .057, .029);
        bar(m.gold, 0, 11.357, -.939, 1.882, .028, .027);
      });
    });
  }
  for (let i = 0; i <= 5; ++i) {
    const z = i * cell - zEdge;
    bar(m.edge, 0, 11.379, z, xEdge * 2 + .091, .174, .119);
    for (let j = 0; j <= 9; ++j) {
      const x = j * cell - xEdge;
      bar(m.socket, x, 11.222, z, .174, .073, .49);
      for (const t of [-.152, 0, .152]) dot(m.lamp, x, 11.182, z + t, .048);
    }
  }
  for (let j = 0; j <= 9; ++j) {
    const x = j * cell - xEdge;
    bar(m.timber, x, 11.366, 0, .128, .229, 2 * zEdge + .067);
    bar(m.gold, x, 11.25, 0, .019, .023, 2 * zEdge + .073);
  }
  // Layered apron around the light well, outer mitres and banks of spots.
  for (let i = 0; i < 4; ++i) {
    const along = i % 2 === 0;
    const side = along ? half : end, limit = along ? end : half;
    const inner = along ? xEdge : zEdge, reach = along ? zEdge : xEdge;
    place(0, 0, 0, i * pi / 2, () => {
      const width = inner + 1.271, edge = reach + 1.271;
      const outer = limit - .936;
      bar(m.timber, 0, 11.298, -reach - .544, 2 * inner + (along ? .1 : 2.096), .306, 1.036);
      bar(m.edge, 0, 11.315, -reach - 1.107, 2 * width - .168, .581, .214);
      bar(m.shade, 0, 11.178, -reach - 1.218, 2 * width - .126, .047, .057);
      k.strip(m.walnut, 1, (u, high) => high ?
        [(u - .5) * 2 * width, 11.083, -edge] : [(u - .5) * (side - .332) * 2, 10.746, -limit + .332]);
      bar(m.edge, 0, 10.798, -limit + .293, roomSide(along), .291, .262);
      bar(m.lamp, 0, 10.683, -limit + .271, roomSide(along) - .067, .038, .33);
      const count = along ? 15 : 9;
      for (let index = 0; index <= count; ++index) {
        const t = index / count - .5;
        k.strip(m.edge, 1, (u, high) => {
          const span = high ? width : side - .332;
          return [t * span * 2 + (u - .5) * .025, high ? 11.076 : 10.74, high ? -edge : -limit + .332];
        });
        if (index === count || !index || !((index + 1) % 2)) continue;
        const x = t * (side - .877) * 2;
        bar(m.socket, x, 10.764, -outer, 1.312, .11, .148);
        for (let j = -3; j <= 3; ++j) if (j) dot(m.lamp, x + j * .188, 10.704, -outer, .054);
      }
    });
  }
  // A focused fixture at the front of the central grid, over the two
  // principal places. The fixed light starts below its exposed lens.
  bar(m.socket, 0, 11.245, -zEdge, .292, .119, .293);
  dot(m.lamp, 0, 11.18, -zEdge, .109, 16);
}

function roomSide(long: boolean) {
  return (long ? room.w : room.d) - .306;
}

export function enclosure(k: HallKit) {
  k.add(k.m.carpet, new THREE.PlaneGeometry(room.w, room.d, 82, 52).rotateX(-pi / 2));
  // Keep the carpet backing entirely above the 4.39 m original terrace mesh.
  k.bar(k.m.timber, 0, -.008, 0, room.w + .12, .012, room.d + .12);
  pictureWall(k);
  panelledEnds(k);
  vestibule(k);
  cofferedCeiling(k);
}
