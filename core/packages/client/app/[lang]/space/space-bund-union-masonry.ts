import { localFace, ribbon, type Face, type Plan } from './space-shanghai-block';
import { arch, back, both, centre, circle, crossing, each, eaves, half, nave, north, opening, peak,
  rect, side, south, street, type Light, type Studio } from './space-bund-union-craft';

// Sloping stone caps step back at every stage. Looking down the street
// their profiles frame the lancets and cast the characteristic short shadows.
export function pier({ m, box, slab }: Studio, f: Face, x: number, width: number, levels: number[], extra = 0) {
  let foot = .71;
  box(f, x, .375, extra + .316, width + .216, .81, .86, m.base);
  for (const [i, top] of levels.entries()) {
    const w = width - .048 * i, d = .18 + .17 * (levels.length - 1 - i);
    box(f, x, (top + foot) * .5, extra + d / 2, w, top - foot, d + .136, m.red);
    box(f, x, top - .034, extra + d + .021, w + .058, .107, .144, m.rust);
    const face: Face = (u, y, z = 0) => f(x - z, y, extra + u);
    const cap = i === levels.length - 1 ? .425 : .543;
    slab(face, [[-.08, top], [d + .136, top], [d + .136, top + .054],
      [d - .082, top + cap], [-.08, top + cap]], -w / 2 - .066, w + .132, m.stone);
    box(f, x, top + cap, extra + d / 2 - .041, w + .105, .073, d + .012, m.edge);
    foot = top + cap;
  }
}

export function gableTrim({ m, box, rod, slab }: Studio, f: Face, r: number, eave: number, y: number,
  count: number, z: number, size = 1) {
  // Stepped Lombard corbels follow the coping, rather than stretching the
  // end brick diagonally. Each is bedded on its own projecting stretcher.
  const step = r / (count + .4), k = (y - eave) / r;
  for (const s of both) {
    const x = s * (r + .089);
    rod(f, [0, y + .073, z + .06], [x, eave - .042, z + .06], .156 * size, m.stone, .328);
    rod(f, [0, y + .124, z + .081], [x, eave + .018, z + .081], .072 * size, m.lead, .398);
    for (const i of each(count)) {
      const u = (i + .71) * step, top = y - k * u;
      const w = .277 * size, h = (.675 + .061 * (i % 2)) * size;
      const low = top - h - .18 * size;
      const a = s * u - w / 2, b = a + w;
      slab(f, [[a, low], [b, low], [b, y - k * Math.abs(b)], [a, y - k * Math.abs(a)]],
        z - .046, .193 * size, m.red);
      box(f, s * u, low, z + .085, w + .072, .09 * size, .23 * size, m.rust);
      box(f, s * u, low + .212 * size, z + .086, w + .028, .104 * size, .19 * size, m.red);
    }
  }
}

// Decorative flat radial joints in the hood moulds are kept apart from the
// real opening, which is continuous through the front and lining courses.
export function voussoirs({ slab, m }: Studio, f: Face, w: Light, r0: number, r1: number, z: number, n: number) {
  const a = arch(w, r0, n), b = arch(w, r1, n);
  for (const i of each(2 * n - 1)) {
    const j = i + 1;
    const [u, y] = a[j], [v, t] = b[j], [p, q] = a[j + 1];
    const length = Math.hypot(p - u, q - y);
    const dx = (p - u) * .016 / length, dy = (q - y) * .016 / length;
    slab(f, [[u, y], [u + dx, y + dy], [v + dx, t + dy], [v, t]], z, .011, m.base);
  }
}

function gable(a: Studio, f: Face, five: boolean, front = false) {
  const { m, box, rod, slab, pane, mould, ring } = a;
  const path: Plan = [[-nave, 0], [nave, 0], [nave, eaves], [0, peak], [-nave, eaves]];
  const field = { x: 0, r: five ? 3.262 : 2.273, sill: five ? 4.025 : 4.123, spring: 8.53, rise: 3.31 };
  const high = { x: 0, r: .193, sill: 12.689, spring: 13.481, rise: .293 };
  const crest = front ? opening(high) : circle(0, 13.164, .362);
  const holes = [opening(field, 0, 14), crest];
  slab(f, path, -.386, .386, m.blue, holes);
  slab(f, path, -.413, .031, m.nave, holes);
  if (front) {
    mould(f, high, 0, .196, -.018, .076, m.red);
    pane(f, high, -.172, 0, 2);
    box(f, 0, high.sill - .032, .038, .82, .096, .249, m.stone);
  } else {
    slab(f, circle(0, 13.164, .384), -.227, .045, m.glass);
    slab(f, circle(0, 13.164, .568), -.031, .061, m.red, [crest]);
    ring(f, 0, 13.164, .028, .379, .046, m.frame, 20);
    for (const i of each(4)) {
      const x = Math.cos(i * Math.PI / 4) * .356, y = Math.sin(i * Math.PI / 4) * .356;
      rod(f, [-x, 13.164 - y, -.153], [x, 13.164 + y, -.153], .026, m.iron);
    }
  }
  const lights: Light[] = each(five ? 5 : 3).map(i => {
    const j = i - (five ? 2 : 1);
    return { x: j * (five ? 1.047 : 1.211), sill: field.sill + .074, r: five ? .351 : .414,
      spring: 10.719 - Math.abs(j) * (five ? 1.105 : 1.571), rise: five ? .549 : .618 };
  });
  slab(f, opening(field, .016, 14), -.398, .343, m.red, lights.map(w => opening(w)));
  mould(f, field, -.031, .124, -.162, .149, m.rust, false, 14);
  mould(f, field, .105, .201, -.038, .129, m.stone, false, 14);
  mould(f, field, .189, .255, .019, .108, m.edge, false, 14);
  voussoirs(a, f, field, .024, .116, -.008, 19);
  for (const w of lights) {
    mould(f, w, -.018, .092, -.122, .095, m.rust, true, 6);
    pane(f, w, -.293, 1, Math.max(4, Math.round((w.spring - w.sill) / .973)));
    box(f, w.x, w.sill + .21, -.21, w.r * 2, .398, .082, m.frame);
    // A pair of narrow standing rebates catches light right beside the came.
    for (const s of both) box(f, w.x + s * (w.r + .033), (w.spring + w.sill) / 2, -.035,
      .045, w.spring - w.sill, .096, m.red);
  }
  const sill = field.sill;
  box(f, 0, sill - .046, .046, 2 * field.r + .369, .241, .338, m.stone);
  box(f, 0, sill + .045, .154, 2 * field.r + .482, .069, .219, m.edge);
  if (front) {
    box(f, 0, sill - .482, .035, 1.291, .682, .156, m.stone);
    for (const i of each(4)) box(f, 0, sill - .312 - .089 * i, .114, .946 - .076 * i, .017, .014, m.base);
  }
  for (const s of both) {
    for (const y of [sill - .056, 8.505]) {
      const span = nave - field.r;
      box(f, s * (nave - span / 2), y, -.048, span, .282, .143, m.red);
    }
    box(f, s * (nave - .154), (eaves + .52) * .5, -.047, .304, eaves - .52, .135, m.red);
    if (!front) pier(a, f, s * (nave - .3), .672, [3.802, 8.452]);
  }
  box(f, 0, .37, -.049, 2 * nave + .031, .793, .342, m.base);
  box(f, 0, .779, .058, 2 * nave + .063, .077, .186, m.stone);
  gableTrim(a, f, nave, eaves, peak, 10, 0);
  box(f, 0, peak + .179, .027, .362, .209, .437, m.stone);
  if (front) {
    rod(f, [0, peak + .251, .025], [0, peak + .721, .025], .113, m.edge);
    box(f, 0, peak + .579, .025, .376, .112, .135, m.edge);
  } else box(f, 0, peak + .417, .027, .248, .317, .344, m.base);
}

function roof({ g, m, rod }: Studio, f: Face, length: number) {
  // Both ridges meet at one crossing. Each slope stops on the valley, so
  // the opposite roof cannot poke through the open ceiling of the hall.
  for (const s of both) {
    const x = s * nave;
    const ridge = [f(0, peak - .267, -.143), f(0, peak - .267, -length)];
    const edge = [f(x, eaves - .267, -.143), f(x, eaves - .267, -length + nave)];
    if (s > 0) ribbon(g, ridge, edge, m.silver);
    else ribbon(g, edge, ridge, m.silver);
    const soffit = [f(0, peak - .434, -.184), f(0, peak - .434, -length)];
    const end = [f(x, eaves - .434, -.184), f(x, eaves - .434, -length + nave)];
    if (s > 0) ribbon(g, end, soffit, m.timber);
    else ribbon(g, soffit, end, m.timber);
    rod(f, [x, eaves - .22, -.191], [x, eaves - .22, -length + nave], .163, m.lead, .163, true);
    if (s > 0) rod(f, [x, eaves - .247, -length + nave], [0, peak - .233, -length], .097, m.lead);
    // A few narrow rolled seams follow the true pitch down to the gutter.
    const n = Math.floor((length - nave) / .81);
    for (const i of each(n)) {
      const z = -(.617 + i * .81);
      rod(f, [0, peak - .263, z], [x, eaves - .263, z], .029, m.lead);
    }
  }
  rod(f, [0, peak - .252, -.199], [0, peak - .252, -length + .045], .199, m.lead, .199, true);
}

export function entryArcade(a: Studio, s: number) {
  const { m, slab, mould, box } = a;
  const f = localFace(centre + s * nave, -11.71, -s * Math.PI / 2);
  const p = s * (north + 11.71), q = s * (crossing - nave + 11.71);
  const path = rect((p + q) / -2, Math.abs(p - q) / 2, .13, eaves - .265);
  const cut = { x: 0, sill: .574, r: 1.184, spring: 4.05, rise: 1.452 };
  const opening2 = { x: -4.752 * s, sill: .584, r: 1.382, spring: 4.074, rise: 1.59 };
  const apertures = [opening(cut), opening(opening2)];
  slab(f, path, -.337, .336, m.nave, apertures);
  for (const portal of [cut, opening2]) {
    for (const z of [-.444, -.028]) mould(f, portal, -.009, .262, z, .139, m.nave);
    for (const v of both) {
      const x = portal.x + v * (portal.r + .116);
      box(f, x, 1.591, -.148, .342, 1.172, .731, m.nave);
      box(f, x, 2.195, -.148, .378, .077, .756, m.stone);
    }
  }
  const exposed = rect((p + q) / -2, Math.abs(p - q) / 2 - .14, 7.751, eaves - .257);
  slab(f, exposed, -.012, .068, m.blue);
}

export function churchBody(a: Studio) {
  const { box, slab, m, mould, pane } = a;
  gable(a, street, true, true);
  gable(a, back, false);
  roof(a, street, crossing - north);
  roof(a, back, south - crossing);
  for (const s of both) {
    const outer = side(s);
    gable(a, outer, false);
    roof(a, outer, half);
    entryArcade(a, s);
    // Short returns to the south of the transepts.
    for (const east of [true, false]) {
      const r = east ? (south - crossing - nave) / 2 : (half - nave) / 2;
      const f = east ? localFace(centre + s * nave, south - r, -s * Math.PI / 2)
        : localFace(centre + s * (nave + r), crossing + nave, 0);
      const lights = both.map(v => ({ x: v * .812, sill: 2.213, spring: 5.481, rise: .752, r: .408 }));
      const path = rect(0, r - .018, .032, eaves - .243);
      const holes = lights.map(w => opening(w));
      slab(f, path, -.354, .354, m.blue, holes);
      slab(f, path, -.379, .031, m.nave, holes);
      for (const w of lights) {
        mould(f, w, -.003, .204, -.046, .084, m.red);
        mould(f, w, .182, .241, .01, .111, m.stone, false);
        pane(f, w, -.246, 1, 4);
        box(f, w.x, w.sill, .031, 1.219, .13, .223, m.stone);
      }
      box(f, 0, 8.536, -.015, r * 2 - .036, .314, .076, m.rust);
      box(f, 0, 9.068, .036, r * 2 - .036, .198, .174, m.red);
      box(f, 0, .386, -.036, r * 2 - .018, .803, .333, m.base);
      box(f, 0, 9.235, .065, r * 2 - .033, .148, .208, m.stone);
    }
    box(outer, s * (nave + .147), 8.614, -2.5, .296, 1.683, 4.992, m.blue);
    box(outer, s * (nave + .159), 8.512, -2.5, .339, .23, 4.986, m.red);
    // A soffit to the concert anteroom, kept lower than the gabled nave.
    box(outer, s * 7.336, 7.974, -2.507, 5.1, .287, 5.035, m.silver);
    box(outer, s * 7.321, 7.786, -2.511, 5.093, .111, 5.013, m.timber);
  }
}
