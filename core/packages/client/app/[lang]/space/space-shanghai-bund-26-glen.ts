import { at, glenKit, pair, series, type GlenKit } from './space-bund-glen-kit';
import { localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Bund 28, the restored east entrance. The main lobby on Beijing Road
// has different joinery and a clock. Leave its open doorways unchanged.
// https://m.thepaper.cn/newsDetail_forward_16456587
// https://5b0988e595225.cdn.sohucs.com/images/20190621/2915964b71ff445895774778dfe3c8bf.jpeg

// Narrow leaded borders run inside the bronze beads. Interleave the
// short bars with the eight rows of old leadwork behind them.
function grille(k: GlenKit, leaf: Face, width: number) {
  const { bronze, panel, quad } = k;
  for (const s of pair) {
    const edge = s * (width / 2 - .195), inner = edge - s * .084;
    panel(leaf, inner, 1.476, .014, 1.551, .089, .051, bronze);
    const l = Math.min(edge, inner), r = Math.max(edge, inner);
    for (let i = 0; i < 8; ++i) {
      const y = .703 + (i + .5) * 1.546 / 8;
      const a = leaf(l, y, .099), b = leaf(r, y, .099);
      quad(bronze, leaf(l, y - .009, .073), leaf(r, y - .009, .073), b, a);
      quad(bronze, a, b, leaf(r, y + .009, .073), leaf(l, y + .009, .073));
    }
  }
}

function turnstile(k: GlenKit, f: Face) {
  const { g, bronze, iron, panel, roundel } = k;
  for (const s of pair) {
    // Register the pulls with the two angled leaves of the baked door,
    // keeping clear of the spindle and the circular floor plate.
    const a = s * .154 * Math.PI, c = Math.cos(a), t = Math.sin(a);
    const leaf: Face = (x, y, z = 0) => f(c*x - t*z, y, -1.381 + t*x + c*z);
    grille(k, at(leaf, s * .451), .829);
    for (const y of [1.345, 1.429]) {
      g.beam(leaf(s * .164, y, .194), leaf(s * .802, y, .194), .036, iron, .036, true);
      for (const u of [.172, .791]) {
        panel(leaf, s * u, y, .049, .052, .219, .151, iron);
        roundel(leaf, s * u, y, .026, .222, bronze, 8);
      }
    }

    // The long handles occur in pairs on the outside edge of each side door.
    grille(k, at(f, s * 1.982, -1.424), 1.105);
    for (const u of [2.479, 2.59]) {
      const x = u * s;
      g.beam(f(x, .897, -1.221), f(x, 1.536, -1.221), .026, iron, .026, true);
      for (const y of [.938, 1.495]) {
        panel(f, x, y, .043, .044, -1.205, .122, iron);
        roundel(f, x, y, .023, -1.202, bronze, 8);
      }
    }
  }
}

function frieze({ panel, bronze, iron }: GlenKit, f: Face) {
  // The repaired revolving door has four pairs of square corbels
  // alternating with narrow reeds below the projecting bronze cornice.
  panel(f, 0, 2.923, 1.887, .126, -.434, .059, bronze);
  for (const u of series(11, -.212, .212)) panel(f, u, 2.924, .018, .096, -.417, .021, bronze);
  for (const s of pair) {
    for (const u of series(7, .457, .728)) panel(f, s * u, 2.924, .018, .096, -.417, .021, bronze);
    for (const u of [.28, .387, .792, .899]) {
      panel(f, s * u, 2.934, .074, .095, -.388, .071, bronze);
      panel(f, s * u, 2.943, .036, .032, -.382, .022, iron);
    }
  }
}

// The undecorated stone tablet under the arch has a shallow folded face.
// Each arris follows the vertical joint of the original stepped backing.
function tablet({ quad, shaft, raised, panel, g, iron }: GlenKit, f: Face) {
  const half: Plan = [[0,.617],[.016,.624],[.121,.621],[.139,.612],[.154,.616],
    [.171,.601],[.307,.584],[.318,.572],[.334,.581],[.441,.564],[.456,.54]];
  const path = [...half.slice(1).reverse().map(([x, z]): Point => [-x, z]), ...half];
  const section = ([x, z]: Point) => {
    const base = 4.14 - .044 * Math.abs(x);
    return [f(x, base, .489), f(x, base, z - .014), f(x, base + .018, z),
      f(x, 4.991, z), f(x, 5.011, z - .014), f(x, 5.011, .489)];
  };
  const strips = path.map(section);
  for (let i = 1; i < strips.length; ++i) {
    const a = strips[i - 1], b = strips[i];
    for (let j = 1; j < a.length; ++j) quad(shaft, a[j - 1], b[j - 1], b[j], a[j]);
  }
  for (const s of pair) {
    const [a, b, c, d, e, back] = s < 0 ? strips[0].slice().reverse() : strips[strips.length - 1];
    quad(shaft, a, back, e, d);
    quad(shaft, a, d, c, b);
    const x = s * .891;
    raised(f, [[x-.144,4.484], [x+.144,4.484], [x+.144,4.257], [x+.109,4.257],
      [x+.109,4.221], [x-.109,4.221], [x-.109,4.257], [x-.144,4.257]], .392, .468, shaft);
    // The small spotlights sit under the two side panels and point in
    // towards the stone. Model their housings without adding a light pass.
    const mount = s * 1.066;
    panel(f, mount, 4.131, .118, .096, .443, .055, iron);
    g.beam(f(mount,4.13,.433), f(mount,4.143,.546), .046, iron);
    g.beam(f(mount+s*.018,4.128,.551), f(mount-s*.061,4.207,.54), .13, shaft, .139);
  }
  raised(f, [[-.076,5.02],[.076,5.02],[.102,5.53],[-.102,5.53]], .594, .644, shaft);
  panel(f, 0, 4.062, .277, .147, .59, .178, shaft);
}

export const glen26: ShanghaiSite = {
  key: 'glen26', ways: [], requires: [177930858],
  build(lots, material, font) {
    const k = glenKit(lots, material, font);
    const east = localFace(0, -.31, -Math.PI / 2);
    turnstile(k, east);
    frieze(k, east);
    tablet(k, east);
    const group = k.result();
    const host = group.name;
    group.name = host + ' east vestibule';
    for (const mesh of group.children) mesh.name = mesh.name.replace(host, group.name);
    return group;
  },
};
