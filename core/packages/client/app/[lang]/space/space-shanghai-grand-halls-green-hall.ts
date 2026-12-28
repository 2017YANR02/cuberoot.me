import { both, pi } from './space-bund-regent-interiors-kit';
import { green, type MeetingKit } from './space-shanghai-grand-halls-green-kit';

// Local +z points from the wall face into the room.
function lantern(k: MeetingKit, x: number, y: number, z: number) {
  const {m, solid, disc} = k;
  solid(m.antique, x, y, z + .015, .183, 1.193, .04);
  solid(m.frame, x, y, z + .041, .129, 1.116, .031);
  disc(m.opal, x, y, z + .156, .067, .879, .067, 1, 10);
  for (const side of both) {
    solid(m.brass, x, y + side * .422, z + .097, .063, .057, .171);
    disc(m.brass, x, y + side * .465, z + .156, .074, .076, .074, 1, 10);
    disc(m.antique, x, y + side * .544, z + .156, .038, .093, .038, 1, 8);
    solid(m.antique, x + side * .066, y, z + .155, .01, .888, .016);
  }
}

function handle(k: MeetingKit, x: number, z: number) {
  const {m, disc, solid} = k;
  disc(m.brass, x, 1.217, z + .093, .019, .603, .019, 1, 8);
  for (const s of both) {
    solid(m.antique, x, 1.217 + s * .213, z, .05, .078, .022);
    solid(m.brass, x, 1.217 + s * .213, z + .046, .028, .028, .091);
  }
}

function marker(k: MeetingKit, x: number, y: number, z: number) {
  const {m, solid, rod} = k;
  solid(m.black, x, y, z, .354, .171, .062);
  solid(m.way, x, y, z + .035, .318, .134, .018);
  solid(m.opal, x + .077, y, z + .046, .065, .089, .007);
  solid(m.opal, x - .04, y, z + .046, .133, .014, .007);
  for (const s of both) rod(m.opal, [x - .047, y + s * .044, z + .047],
    [x - .09, y, z + .047], .014, .01, false);
}

// Paired elm panels with indented bronze inlays. The opposite wall of the
// upper foyer is the potential connection to Lansheng Hall on the same level.
function pairedDoors(k: MeetingKit, width: number, height: number, folding: boolean) {
  const {m, solid} = k;
  const half = width / 2;
  if (folding) {
    solid(m.frame, 0, height + .06, 0, width + .235, .165, .405);
    solid(m.brass, 0, height + .01, .221, width + .137, .034, .064);
    solid(m.antique, 0, height - .002, -.055, width + .049, .023, .286);
  } else {
    solid(m.frame, 0, height / 2, .02, width + .173, height + .213, .068);
    solid(m.brass, 0, height + .032, .074, width + .084, .019, .042);
  }
  for (const s of both) {
    const jamb = (half + .046) * s;
    solid(m.antique, jamb, height / 2, .024, .101, height + .019, .357);
    solid(m.brass, jamb, height / 2, .211, .019, height + .048, .029);
    const leaf = folding ? (half + .886) * s : s * half / 2;
    const size = folding ? 1.507 : half - .024;
    const d = folding ? .189 : .096;
    solid(m.wall, leaf, height / 2, d, size, height - .028, .085);
    solid(m.teak, leaf, height / 2, d + .054, size - .193, height - .251, .028);
    for (const q of both) {
      solid(m.antique, leaf + q * (size / 2 - .125), height / 2, d + .069, .015, height - .304, .012);
      solid(m.brass, leaf, height / 2 + q * (height / 2 - .153), d + .069, size - .247, .012, .012);
    }
    solid(m.frame, leaf, .066, d + .05, size - .053, .087, .024);
    handle(k, leaf - s * (size / 2 - .158), d + .07);
  }
}

function paintingWall(k: MeetingKit) {
  const {m, solid} = k;
  solid(m.frame, 0, 2.226, -.068, green.width + .114, 4.535, .142);
  for (const s of both) {
    solid(m.stone, s * 4.533, 2.105, .079, .637, 4.174, .164);
    lantern(k, s * 4.533, 2.12, .162);
    solid(m.wall, s * 6.227, 2.179, .038, 2.738, 4.383, .091);
    solid(m.antique, s * 4.892, 2.13, .126, .071, 4.298, .118);
    solid(m.teak, s * 7.088, 2.103, .091, .051, 4.215, .034);
    for (let i = 0; i < 4; ++i) solid(m.frame, s * (7.207 + i * .079), 2.112, .096, .035, 4.24, .043);
    solid(m.frame, s * 6.129, .096, .123, 2.911, .217, .091);
    solid(m.antique, s * 6.127, .207, .122, 2.876, .026, .117);
    solid(m.frame, s * 4.194, 2.16, .107, .122, 3.765, .26);
    solid(m.brass, s * 4.14, 2.16, .226, .033, 3.61, .052);
    const rail = 2.16 + 1.785 * s;
    solid(m.antique, 0, rail, .171, 8.296, .084, .174);
    solid(m.brass, 0, rail - .032 * s, .251, 8.255, .024, .033);
  }
  solid(m.wall, 0, 4.123, .1, 8.311, .288, .118);
  solid(m.opal, 0, 4.001, .174, 8.184, .029, .048);
  solid(m.antique, 0, .198, .109, 8.303, .397, .117);
  solid(m.black, 0, .184, .174, 8.166, .151, .021);
  for (let i = 0; i < 4; ++i) solid(m.antique, 0, .125 + i * .04, .194, 8.144, .014, .026);
  for (let i = -4; i <= 4; ++i) solid(m.matte, i * .858, .184, .191, .019, .154, .012);
  solid(m.frame, 6.024, 1.138, .133, 1.192, 2.29, .103);
  solid(m.wall, 6.024, 1.109, .177, 1.071, 2.197, .049);
  handle(k, 5.642, .203);
  marker(k, 6.024, 2.411, .126);
}

function sideWall(k: MeetingKit, s: number) {
  const {m, solid, place, rod} = k;
  const w = green.length / 2, d = green.door * s;
  const a = d - green.opening / 2, b = d + green.opening / 2;
  const pier = (left: number, right: number) => {
    const x = (left + right) / 2, span = right - left;
    solid(m.wall, x, 2.233, -.058, span, 4.536, .155);
    solid(m.frame, x, .118, .045, span, .246, .109);
    solid(m.brass, x, .25, .092, span, .017, .047);
    solid(m.antique, x, .305, .059, span, .063, .053);
  };
  if (s === -1) {
    pier(-w, a); pier(b, w);
    solid(m.wall, d, 3.703, -.061, green.opening, 1.641, .156);
    place(d, 0, 0, 0, () => pairedDoors(k, green.opening, 2.894, true));
    marker(k, d, 3.217, .083);
  } else {
    pier(-w, w);
    for (let i = -3; i <= 3; ++i) solid(m.frame, d + i * .631, 2.219, .036, .021, 3.802, .058);
  }
  // Shallow ribs and diagonal stitching set the woven panels apart from
  // the darker high-gloss timber bays on either side.
  const start = -2.97, pitch = 1.279;
  for (let i = 0; i < 9; ++i) {
    const x = (start + (i + .5) * pitch) * s;
    solid(m.silk, x, 2.193, .074, pitch - .024, 3.636, .121);
    solid(m.antique, x + s * (pitch / 2 - .006), 2.205, .112, .013, 3.69, .067);
    for (let j = 0; j < 3; ++j) {
      const left = .41 + j * .996 + (i % 2 ? .478 : 0);
      const rise = .478 * (i % 2 ? -1 : 1);
      rod(m.seam, [x - s * .617, left, .137], [x + s * .617, left + rise, .137], .008, .011, false);
    }
  }
  const center = s * (start + 4.5 * pitch);
  solid(m.frame, center, 4.085, .096, pitch * 9 + .089, .127, .152);
  solid(m.opal, center, 4.016, .142, pitch * 9 - .079, .025, .072);
  solid(m.brass, center, .359, .107, pitch * 9 + .04, .022, .087);
  for (const station of [-11.041, -10.294, -9.535, -4.26, -3.624, 8.841, 9.53, 10.224, 10.941]) {
    const x = s * station;
    solid(m.frame, x, 2.165, .065, .045, 3.788, .094);
    solid(m.antique, x, 2.165, .116, .012, 3.747, .026);
  }
  lantern(k, -3.624 * s, 2.184, .129);
  lantern(k, 9.53 * s, 2.184, .129);
}

function doorway(k: MeetingKit) {
  const {m, solid, place, lens} = k;
  const threshold = -green.width / 2, end = green.opposite;
  const width = threshold - end, x = (end + threshold) / 2, z = green.door;
  const half = green.hall / 2, gap = green.opening / 2;
  solid(m.stone, x, -.055, z, width, .11, green.hall);
  solid(m.antique, threshold, -.012, z, .118, .031, green.opening);
  for (const s of both) {
    solid(m.antique, x, -.012, z + s * 3.713, width, .029, .056);
    solid(m.frame, x + s * 1.873, -.011, z, .077, .029, 7.45);
    solid(m.stone, x, 1.757, z + s * (half + .057), width + .19, 3.561, .134);
    solid(m.frame, x, .102, z + s * (half - .034), width + .181, .209, .111);
    solid(m.antique, x, .213, z + s * (half - .071), width, .027, .059);
    for (let i = -2; i < 3; ++i) solid(m.antique, x + i * .855, 1.758, z + s * (half - .021), .024, 3.087, .042);
    place(x, 0, z + s * (half - .045), s === -1 ? 0 : pi, () => lantern(k, 0, 1.986, .048));
    const station = z + s * ((gap + half) / 2);
    solid(m.antique, threshold - .159, 1.748, station, .082, 3.518, half - gap);
    solid(m.frame, end, 1.76, station, .132, 3.576, half - gap);
    solid(m.wall, end + .066, 1.679, station, .117, 3.343, half - gap - .063);
    solid(m.brass, end + .127, 1.674, station, .026, 3.216, .018);
    solid(m.frame, end + .085, .093, station, .139, .21, half - gap);
    solid(m.antique, x + 1.236 * s, 3.38, z, .149, .138, 7.938);
    solid(m.opal, x + 1.149 * s, 3.342, z, .038, .046, 7.845);
    for (let j = -2; j <= 2; ++j) {
      lens(m.black, x + 1.687 * s, 3.445, z + j * 1.441, .079);
      lens(m.opal, x + 1.687 * s, 3.44, z + j * 1.441, .044);
    }
  }
  solid(m.wall, threshold - .164, 3.219, z, .097, .621, green.opening + .031);
  solid(m.frame, end, 3.209, z, .144, .645, green.opening + .014);
  place(end, 0, z, -pi / 2, () => pairedDoors(k, green.opening, 2.904, false));
  solid(m.silk, x, 3.507, z, width + .17, .106, green.hall + .072);
  solid(m.matte, x, 3.437, z, 2.362, .049, 7.937);
  for (let i = -2; i <= 2; ++i) {
    solid(m.antique, x, 3.372, z + i * 1.433, 2.096, .094, 1.194);
    solid(m.opal, x, 3.316, z + i * 1.433, 1.948, .042, 1.057);
  }
}

export function enclosure(k: MeetingKit) {
  const {place, solid, m} = k;
  const across = green.width / 2, along = green.length / 2;
  place(0, 0, -along, 0, () => paintingWall(k));
  for (const s of both) place(s * across, 0, 0, s * pi / 2, () => sideWall(k, s));
  place(0, 0, along, pi, () => {
    solid(m.wall, 0, 2.238, -.065, green.width + .152, 4.531, .157);
    solid(m.frame, 0, .114, .036, green.width, .241, .075);
    place(0, 0, 0, 0, () => pairedDoors(k, 2.612, 2.868, false));
    for (const s of both) {
      for (let i = 0; i < 5; ++i) {
        const x = (2.149 + 1.149 * i) * s;
        solid(m.teak, x, 2.14, .043, 1.127, 3.717, .071);
        solid(m.antique, x, 2.142, .082, .017, 3.671, .021);
      }
      lantern(k, 3.298 * s, 2.168, .09);
    }
  });
  doorway(k);
}
