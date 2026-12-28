import * as THREE from 'three';
import { onFace, type Face } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { range, sides, type Mat, type Council } from './space-bund-council-kit';

export function shops(k: Council) {
  const {
    g, east, half, joint,
    slab, plane, rod, turned, reveal, print, pier,
    stone, lintel, reveals, plinth, coursed, ink, pewter, bronze, brass, clear,
    storefront, opal, joinery, light, chalk, canvas, orange,
  } = k;

  // Keep the visible chestnut cakes, tea bowls and wrapped boxes in the
  // first two metres of the shop. The stepped dark cases and stone tops
  // follow Wuzhi Design's 2024 AM103 fit-out.
  function confectionery(x: number, w: number, tang: boolean) {
    slab(x, .953, -1.247, w - .398, .679, .759, tang ? ink : joinery);
    slab(x, 1.314, -1.229, w - .336, .049, .854, stone);
    slab(x, 1.253, -.854, w - .428, .033, .054, light);
    if (tang) {
      for (const s of sides) slab(x + s * 1.213, .942, -.865, .021, .592, .033, brass);
      for (const i of range(7)) {
        const u = x + (i - 3) * .322;
        slab(u, 1.357, -1.118, .258, .039, .231, brass);
        turned(u, 1.369, -1.136, [[.093, 0], [.105, .058], [.079, .105], [.005, .12]], i % 2 ? chalk : joinery, 9);
      }
      for (const j of range(3)) {
        const y = 1.563 + j * .229, z = -1.783 - j * .239;
        const width = w - .265 - j * .344;
        slab(x, y - .149, z, width, .282, .231, joinery);
        slab(x, y, z, width + .056, .049, .248, stone);
        slab(x, y - .037, z + .119, width, .023, .032, brass);
        for (const s of sides) {
          const u = x + s * (.451 + j * .152);
          if (j === 0) {
            turned(u, y + .022, z, [[.047, 0], [.05, .026], [.093, .084], [.089, .097],
              [.08, .096], [.043, .035]], chalk, 10);
            slab(u + s * .294, y + .081, z, .258, .106, .171, bronze);
          } else {
            slab(u, y + .103, z, .295, .157, .151, ink);
            slab(u, y + .151, z + .004, .316, .023, .166, brass);
            slab(u, y + .098, z + .078, .059, .056, .008, brass);
          }
        }
      }
      slab(x - .959, 2.456, -.699, .434, .744, .074, ink);
      slab(x - .959, 2.456, -.65, .373, .672, .068, light);
      [...labels.bundTangSuo].forEach((c, i) => print(east, c, [x - .959, 2.586 - i * .258, -.608], .192, .19, ink));
      return;
    }

    for (const i of range(7)) {
      const u = x + (i - 3) * .322;
      slab(u, 1.477, -1.373, .259, .302, .223, i % 3 ? brass : orange);
      slab(u, 1.479, -1.251, .071, .301, .022, chalk);
    }
    const wrappers = [orange, joinery, brass, bronze, chalk];
    for (const j of range(3)) {
      const y = 1.757 + j * .5;
      slab(x, y, -2.087, w - .324, .047, .381, bronze);
      slab(x, y - .029, -1.938, w - .426, .033, .052, light);
      for (const i of range(8)) {
        const u = x + (i - 3.5) * .318;
        const h = .201 + ((i + j) % 3) * .068;
        const m = wrappers[(Math.floor(i / 2) + j * 2) % wrappers.length];
        slab(u, y + .02 + h / 2, -2.09, .279, h, .221, m);
        slab(u, y + h * .55, -1.972, .294, .046, .016, m === chalk ? bronze : brass);
      }
    }
  }

  // The Rockbund store photographs 03 and 04 show the slatted tables
  // and the Probat drum, blower, brass hopper and round cooling pan.
  // https://arabicacoffee.hk/locations/arabica-shanghai-rockbound
  function roastery(x: number, machine: boolean) {
    for (const u of [-.744, .723]) {
      rod([x + u, 3.993, -1.259], [x + u + .087, 3.813, -1.226], .113, chalk);
      rod([x + u + .087, 3.813, -1.226], [x + u + .091, 3.796, -1.224], .089, light);
    }
    if (!machine) {
      // The second shop door opens beside this bench in the ciguë fit-out.
      // Retain the street mark on its fixed sidelight and move the table
      // along the wall beneath the broad pier between the two entrances.
      const mark = x + 1.127;
      x -= 2.545;
      for (const z of [-1.898, -.732]) {
        for (const end of sides) {
          const u = x + end * .873;
          for (const t of sides) slab(u, .845, z + t * .12, .029, .455, .028, ink);
          slab(u, .641, z, .029, .028, .261, ink);
        }
        for (const t of sides) slab(x + t * .543, 1.084, z, 1.071, .106, .343, joinery);
      }
      for (const t of sides) {
        const z = -1.313 + t * .338;
        slab(x, 1.37, z, 2.107, .042, .033, ink);
        for (const end of sides) slab(x + end * 1.039, .992, z, .031, .753, .033, ink);
        slab(x + t * 1.039, 1.369, -1.313, .031, .047, .678, ink);
        slab(x + t * 1.039, .634, -1.313, .031, .03, .678, ink);
      }
      for (const j of range(9)) slab(x + (j - 4) * .227, 1.377, -1.313, .219, .037, .647,
        [plinth, stone, joinery][j % 3]);
      print(east, labels.bundArabica, [mark, 2.11, -.236], .485, .527, chalk);
      return;
    }

    const u = x + .329;
    const disc = (dx: number, y: number, z: number, r: number, d: number, m: Mat, n = 24) => {
      const part = new THREE.CylinderGeometry(r, r, d, n).rotateX(Math.PI / 2).translate(u + dx, y, z);
      onFace(g, east, part, m);
    };
    slab(u, .747, -1.571, 1.394, .253, 1.256, ink);
    slab(u, 1.184, -1.732, 1.033, .817, .859, plinth);
    disc(0, 2.021, -1.737, .611, .949, pewter);
    disc(0, 2.021, -1.271, .586, .117, bronze);
    disc(0, 2.021, -1.218, .529, .106, chalk);
    disc(0, 2.021, -1.147, .134, .053, pewter, 16);
    disc(0, 2.021, -1.105, .079, .044, brass, 12);
    disc(.155, 1.852, -1.152, .086, .029, brass, 12);
    disc(.155, 1.852, -1.129, .052, .032, ink, 12);
    for (const j of range(12)) {
      const a = (j + .5) * Math.PI / 6;
      disc(.494 * Math.cos(a), 2.021 + .494 * Math.sin(a), -1.16, .021, .027, pewter, 6);
    }
    print(east, 'PROBAT', [u, 1.723, -1.156], .268, .062, ink);
    rod([u, 2.021, -1.115], [u, 2.021, -.986], .047, joinery);
    rod([u - .679, 1.995, -1.114], [u - .379, 1.995, -1.158], .052, pewter);
    rod([u - .666, 1.999, -1.114], [u - .666, 1.693, -1.114], .032, ink);
    slab(u, 2.408, -1.194, .292, .482, .25, plinth);
    slab(u, 2.563, -1.019, .208, .064, .292, pewter);
    turned(u, 2.591, -1.309, [[.127, 0], [.197, .201], [.201, .231]], ink);
    turned(u, 2.792, -1.309, [[.183, 0], [.493, .306], [.494, .371], [.471, .387]], brass);
    disc(.526, 2.642, -1.812, .311, .295, plinth, 16);
    disc(.526, 2.642, -1.648, .245, .076, pewter, 16);
    disc(.526, 2.642, -1.597, .083, .058, brass, 12);
    rod([u + .572, 2.656, -1.554], [u + .705, 1.857, -1.594], .048, bronze);
    rod([u + .697, 1.882, -1.957], [u + .697, 3.998, -1.957], .193, pewter);
    turned(u, .728, -1.013, [[.376, 0], [.452, .255], [.549, .344], [.549, .584], [.527, .586]], ink, 24);
    g.add(new THREE.CylinderGeometry(.531, .532, .059, 24), joinery, east(u, 1.239, -1.013));
    turned(u, 1.249, -1.013, [[.083, 0], [.076, .131], [.029, .185]], pewter, 12);
    for (const j of range(3)) {
      const a = 2 * Math.PI * j / 3;
      rod([u, 1.335, -1.013], [u + .486 * Math.sin(a), 1.333, -1.013 + .486 * Math.cos(a)], .033, pewter);
    }
  }

  // Shallow display recesses show the lit counters through the
  // steel-framed storefronts. The upper panels keep the street reflections.
  function showcase(x: number, index: number, w: number, south: boolean) {
    const door = index === 1 || index === 3 || (south && index === 2);
    const shop = south ? (index < 2 ? 'Venchi' : labels.bundArabica)
      : (index < 2 ? labels.bundTangSuo : labels.bundQipao);
    const high = 4.576;
    const awning = index > 2 ? .059 : -.143;
    const sill = .613;
    const back = -2.445;
    const low = door ? .521 : .647;
    const tint = shop === labels.bundArabica ? chalk : shop === labels.bundQipao ? opal : storefront;
    const transom = shop === labels.bundTangSuo ? 3.425 : 3.654;
    const wallZ = -.201;
    const left = x - w / 2, right = x + w / 2;
    // Two live interiors have a continuous floor behind the original steps.
    const room = shop === labels.bundArabica || shop === labels.bundTangSuo;
    reveal(east, left, right, low, high, wallZ, room ? -.482 : back, shop === labels.bundArabica ? stone : reveals);
    if (!room) {
      slab(x, 2.543, back - .062, w + .043, 4.076, .159, tint);
      slab(x, sill - .043, -1.331, w + .016, .095, 2.256, plinth);
    }
    slab(x, 4.021, -1.424, w + .086, .08, 2.111, ink);
    if (door && room) {
      plane(east, left + .052, x - w / 4, sill, high, -.291, clear);
      plane(east, x + w / 4, right - .052, sill, high, -.291, clear);
    } else plane(east, left + .052, right - .052, sill, high, -.291, clear);
    slab(x, 3.955, -1.272, w - .452, .038, .099, light);
    slab(x, (high + transom) / 2, -.393, w + .018, high - transom, .068, shop === labels.bundTangSuo ? opal : storefront);
    for (const s of sides) slab(x + s * (w / 2 - .052), 2.586, -.293, .112, 4.039, .182, ink);
    for (const y of [sill, transom, high - .031]) slab(x, y, -.278, w, .086, .157, ink);
    const panes = door ? 4 : 2;
    for (const j of range(panes - 1)) {
      const u = x + ((j + 1) / panes - .5) * w;
      const base = door && room && j === 1 ? transom : sill;
      slab(u, (high + base) * .5, -.276, .074, high - base, .134, ink);
    }
    if (shop === labels.bundTangSuo) {
      for (const j of range(19)) {
        const u = x + (j - 9) * (w - .286) / 18;
        slab(u, (high + transom) / 2, -.263, .029, high - transom, .113, bronze);
      }
    }
    if (door) {
      if (room && index === 2) roastery(x, false);
      if (!room) for (const s of sides) {
        const u = x + s * .119;
        rod([u, 1.335, -.144], [u, 2.148, -.144], .035, brass);
        for (const y of [1.375, 2.108]) rod([u, y, -.144], [u, y, -.253], .026, brass);
      }
      for (const j of range(3)) {
        const top = (j + 1) * .201;
        const z = .868 - j * .312;
        const width = w + .819 - j * .39;
        slab(x, top - .126, (z - .411) / 2, width, .25, z + .411, plinth);
        slab(x, top - .017, z, width + .022, .052, .045, stone);
      }
      if (!room) for (const q of sides) {
        slab(x + q * (w / 2 - .148), 2.197, -1.971, .207, 3.21, .305, bronze);
        slab(x + q * (w / 2 - .152), 2.28, -1.886, .059, 2.611, .179, light);
      }
    } else if (shop === labels.bundArabica) {
      roastery(x, index === 4);
    } else if (shop === labels.bundQipao) {
      if (index === 2) {
        for (const s of sides) {
          const mannequin = x + .652 * s;
          slab(mannequin, .765, -1.51, 1.016, .289, .735, bronze);
          // High stand collar, bound hem and the diagonal fastening.
          const piping = s < 0 ? bronze : brass;
          const dress = (profile: [number, number][], m: Mat) => {
            const silhouette = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 16)
              .scale(1, 1, .617).translate(mannequin, .902, -1.501);
            onFace(g, east, silhouette, m);
          };
          dress([[.417, 0], [.338, .313], [.256, .797], [.215, .942], [.295, 1.198],
            [.317, 1.288], [.147, 1.365], [.134, 1.45]], s < 0 ? chalk : canvas);
          dress([[.421, .009], [.415, .032]], piping);
          dress([[.143, 1.422], [.14, 1.45], [.066, 1.452]], piping);
          const points = [[0, 2.329, -1.41], [0, 2.266, -1.401], [-.079, 2.209, -1.339],
            [-.18, 2.122, -1.344], [-.241, 2.016, -1.418]];
          points.forEach(([u, y, z], i) => {
            if (i) {
              const [v, h, d] = points[i - 1];
              g.beam(east(mannequin + u, y, z), east(mannequin + v, h, d), .014, piping);
            }
            slab(mannequin + u, y, z + .01, .054, .019, .023, piping);
          });
          rod([mannequin, 2.223, -1.504], [mannequin, 2.438, -1.504], .138, pewter);
        }
      } else {
        rod([x - 1.269, 2.593, -1.442], [x + 1.269, 2.593, -1.442], .043, bronze);
        for (const j of range(11)) {
          const u = x + (j - 5) * .221;
          const h = 1.073 + .168 * Math.sin(j * .59);
          const fabric = new THREE.LatheGeometry([
            [.217, 0], [.159, h * .67], [.185, h - .136], [.203, h - .09], [.053, h], [.04, h + .05],
          ].map(p => new THREE.Vector2(...p)), 8).scale(.393, 1, 1).rotateY(.205 * Math.sin(j * 2.63));
          onFace(g, east, fabric.translate(u, 2.375 - h, -1.414), [canvas, joinery, chalk, stone][j % 4]);
          rod([u, 2.367, -1.404], [u, 2.591, -1.442], .021, ink);
        }
      }
    } else confectionery(x, w, shop === labels.bundTangSuo);

    // Folded canvas with separate valance, edge piping and metal brackets.
    const edge = .829 + awning * .181;
    const wt = w + .224;
    const angle = Math.atan2(.536, edge - wallZ);
    const awningTop = new THREE.BoxGeometry(wt, .047, Math.hypot(.536, edge - wallZ) + .037);
    onFace(g, east, awningTop.rotateX(angle).translate(x, 4.472, (edge + wallZ) / 2), canvas);
    slab(x, 4.095, edge, wt + .017, .242, .052, canvas);
    slab(x, 3.979, edge, wt + .029, .029, .061, pewter);
    for (const t of sides) {
      const u = x + t * (w / 2 + .045);
      rod([u, 3.82, wallZ], [u, 4.119, edge], .027, ink);
      rod([u, 4.75, wallZ], [u, 4.211, edge], .042, ink);
    }
    const logo = shop === labels.bundArabica;
    print(east, shop, [x, 4.089, edge + .037], logo ? .137 : (shop === labels.bundTangSuo ? .254 : .543),
      logo ? .144 : .111, chalk, shop === 'Venchi' ? .264 : 0);
    if (shop === labels.bundTangSuo) {
      for (const t of sides) for (const q of sides) {
        const u = x + .216 * t;
        for (const e of sides) {
          g.beam(east(u + q * .066, 4.09, edge + .041), east(u, 4.09 + e * .063, edge + .041), .009, chalk);
        }
      }
    }
  }

  for (const s of sides) {
    let inner = 3.001;
    const bays = [4.724, 8.995, 13.237, 18.312, 21.971];
    bays.forEach((u, i) => {
      const x = s * u;
      const w = [3.142, 3.047, 3.091, 3.064, 3.151][i];
      const outer = u - w / 2;
      const column = s * (inner + outer) / 2;
      pier(east, column, outer - inner, -.145);
      slab(column, .217, -.249, outer - inner + .041, .774, .278, plinth);
      if (i) {
        slab(column, 4.041, -.083, .172, .378, .189, ink);
        slab(column, 3.843, -.081, .144, .028, .155, light);
        slab(column, 4.223, -.073, .144, .03, .151, light);
      }
      if (i === 1 || i === 3) {
        slab(column, 2.41, -.111, .457, .672, .119, i === 1 ? brass : bronze);
        slab(column, 2.399, -.051, .398, .612, .026, i === 1 ? bronze : pewter);
        slab(column, 2.393, -.032, .354, .579, .017, i === 1 ? brass : bronze);
        const face = i === 1 ? ink : chalk;
        if (s > 0 && i === 1) {
          print(east, labels.bundUnionBuilding, [column, 2.589, -.017], .212, .047, face);
          print(east, labels.bundUnionBuildingEn, [column, 2.527, -.017], .301, .021, face);
          print(east, labels.bundYuanmingyuan, [column, 2.351, -.017], .154, .036, face);
          print(east, '169', [column, 2.261, -.017], .127, .057, face);
        } else {
          const text = i === 3 ? s < 0 ? labels.bundArabica : labels.bundQipao : 'Venchi';
          print(east, text, [column, 2.448, -.017], text === '%' ? .121 : .277, text === '%' ? .119 : .057, face);
          print(east, '1F', [column, 2.247, -.017], .075, .051, face);
        }
        for (const t of sides) for (const q of sides) slab(column + .194 * t, 2.411 + .291 * q, -.036, .017, .017, .044, brass);
      }
      slab(x, .201, -.275, w, .795, .234, plinth);
      slab(x, .601, -.193, w + .024, .064, .222, stone);
      slab(x, 4.85, -.333, w, .578, .306, coursed);
      showcase(x, i, w, s < 0);
      inner = u + w / 2;
    });
    const end = s * (inner + half) / 2;
    pier(east, end, half - inner, -.129);
    slab(end - .015 * s, .231, -.212, half - inner + .006, .787, .331, plinth);
    const x = (half + 2.951) * s / 2;
    slab(x, 5.28, -.266, half - 2.978, .392, .345, stone);
    slab(x, 5.441, -.152, half - 2.991, .139, .31, reveals);
    slab(x, 5.561, -.089, half - 2.967, .174, .512, lintel);
    for (const [a, b, z] of [[2.957, joint, -.071], [joint, half, .051]]) {
      slab((a + b) * s / 2, 5.799, z - .077, b - a, .427, .296, stone);
      slab((a + b) * s / 2, 6.005, z - .035, b - a - .019, .068, .341, lintel);
    }
    slab(s * (half - .162), 3.063, -.283, .277, 5.925, .297, plinth);
    slab(s * (half - .136), 15.821, -.102, .233, 19.741, .363, stone);
  }
  slab(0, 5.822, -.331, 5.947, .712, .338, stone);

  // The blade signs are mounted at right angles to the frontage, just
  // behind the balcony and on the inner uprights of the outer wings.
  function banner(x: number, y: number, text: string, cloth: Mat) {
    const outside = Math.abs(x) > joint;
    const z = outside ? .214 : -.163;
    const w = .831 - z;
    const h = outside ? 1.988 : 1.893;
    const side: Face = (u, v, d = 0) => east(x + d + .036 * Math.cos(5 * u + v * .831), y + v, z + w * .5 - u);
    rod([x, y + h / 2 + .025, z - .091], [x, y + h / 2 + .025, .892], .043, brass);
    rod([x, y + h / 2 + .025, z], [x, y + h / 2 + .619, z - .075], .036, bronze);
    const width = w - .06;
    for (const s of sides) {
      const plane: Face = (u, v, d = 0) => side(u * s, v, d * s);
      onFace(g, plane, new THREE.PlaneGeometry(width, h, 6, 8).translate(0, 0, .009), cloth);
      const color = cloth === chalk ? ink : chalk;
      if (text === labels.bundTangSuo || text === labels.bundQipao) {
        [...text].forEach((c, i) => print(plane, c, [0, ((text.length - 1) * .5 - i) * .24, .027], .203, .208, color));
      } else {
        print(plane, text, [0, .092, .028], text === 'Venchi' ? .714 : .332,
          text === 'Venchi' ? .181 : .364, color, text === 'Venchi' ? .265 : 0);
      }
    }
  }
  banner(-2.76, 7.297, 'Venchi', orange);
  banner(2.76, 7.297, labels.bundTangSuo, chalk);
  banner(-16.011, 6.563, labels.bundArabica, chalk);
  banner(16.011, 6.563, labels.bundQipao, chalk);
}
