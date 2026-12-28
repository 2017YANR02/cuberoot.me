import { block, length, localFace, panel, wordmark, type Face } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Yaohua Service Station opposite Youcheng Road. The East Bund trail sign
// names this single-storey pavilion. The 12 m in the map is a fallback.
// https://www.openstreetmap.org/way/865188863
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821111036885Q3&pos=1_0&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821111034104Q3&pos=1_0&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821111036167Q3&pos=1_0&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821111031666Q3&pos=1_7&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821123641707Q3&pos=3_3&z=5
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214327/439042
type Opening = [first: number, last: number, kind: 'vent' | 'window' | 'entry' | 'portal'];

export const bankQ07: ShanghaiSite = {
  key: 'bankQ07', ways: [865188863],
  build(lots, material, font) {
    const { g, finish, outline, group } = block('Yaohua Service Station', [-3070.85, 9188], lots, material);
    const [a, b, c] = outline(865188863);
    const w = length(a, b) / 2, l = length(b, c) / 2;
    const plan = localFace(0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]));
    const south: Face = (x, y, d = 0) => plan(x, y, l + d);
    const north: Face = (x, y, d = 0) => plan(-x, y, -l - d);
    const east: Face = (x, y, d = 0) => plan(w + d, y, -x);
    const west: Face = (x, y, d = 0) => plan(-w - d, y, x);
    const floor = .7, head = 3.73, rim = 4.85;
    const cedar = new Members(g, finish('Rose vertical fins', 0xbf8b7e, .14, .53, .072));
    const umber = new Members(g, finish('Weathered fins', 0xae7568, .12, .6, .063));
    const shade = new Members(g, finish('Deep reveals', 0x43373c, .08, .86));
    const frame = new Members(g, finish('Charcoal sashes', 0x36363f, .43, .35));
    const steel = new Members(g, finish('Brushed stainless steel', 0xb3b3b0, .63, .32, .062));
    const stone = new Members(g, finish('Pale granite', 0xc0b6af, .04, .82, .053));
    const lining = new Members(g, finish('Light ash interior', 0xe7cba1, .06, .73, .56));
    const lamps = new Members(g, finish('Warm ceiling strips', 0xffe4b8, .06, .32, 1.85));
    const glass = new Members(g, architecturalGlass(finish('Glazing', 0x7196a3, .23, .13)));
    const green = new Members(g, finish('Park green', 0x4d673b, .03, .89));
    function box(m: Members, face: Face, x: number, y: number, d: number, width: number, height: number, depth: number) {
      panel(g, face, [width, height, depth], [x, y, d], m.material);
    }

    // Cut the cladding on the pitch of the battens, keeping both side
    // reveals and the thin projecting tips above the recessed roof edge.
    function elevation(face: Face, span: number, bays: number, openings: Opening[]) {
      const pitch = span / bays;
      const at = (i: number) => i * pitch - span / 2;
      function screen(from: number, to: number, low: number, high: number) {
        if (from >= to || low >= high) return;
        const top = high === rim ? rim - .082 : high;
        box(shade, face, at((from + to) / 2), (top + low) / 2, -.191, (to - from) * pitch, top - low, .194);
        for (let i = from; i < to; i++) {
          const left = at(i + .16), right = at(i + .84);
          const m = (i * 7 + Math.floor(i / 9)) % 11 < 3 ? umber : cedar;
          const bl = face(left, low), br = face(right, low), tl = face(left, high), tr = face(right, high);
          const b0 = face(left, low, -.098), b1 = face(right, low, -.098);
          const t0 = face(left, high, -.098), t1 = face(right, high, -.098);
          m.quad(bl, br, tr, tl);
          m.quad(b0, bl, tl, t0);
          m.quad(br, b1, t1, tr);
          m.quad(tl, tr, t1, t0);
          if (low > floor) m.quad(b0, b1, br, bl);
        }
      }
      let last = 0;
      for (const [from, to, kind] of openings) {
        const x0 = at(from), x1 = at(to), mid = (x0 + x1) / 2, width = x1 - x0;
        const sill = kind === 'vent' ? 2.58 : kind === 'window' ? floor + .07 : floor;
        screen(last, from, floor, rim);
        screen(from, to, head, rim);
        screen(from, to, floor, sill);
        last = to;
        if (kind === 'portal') continue;
        for (const x of [x0, x1]) box(frame, face, x, (sill + head) / 2, -.116, .088, head - sill, .235);
        for (const y of [sill, head]) box(frame, face, mid, y, -.12, width, .082, .197);
        if (kind === 'vent') {
          const p = face(x0 + .047, sill + .052, .145), q = face(x1 - .047, sill + .052, .145);
          const r = face(x1 - .047, head - .04, -.078), s = face(x0 + .047, head - .04, -.078);
          glass.quad(p, q, r, s);
          frame.chain([p, q, r, s], .055, 4, true);
          steel.strut(p, face(x0 + .065, sill + .34, -.175), .019);
          steel.strut(q, face(x1 - .065, sill + .34, -.175), .019);
          continue;
        }
        glass.quad(face(x0, sill, -.15), face(x1, sill, -.15), face(x1, head, -.15), face(x0, head, -.15));
        if (kind === 'entry') {
          for (const x of [mid - 1.02, mid, mid + 1.02]) {
            box(steel, face, x, 1.93, -.116, .035, 2.45, .071);
          }
          box(steel, face, mid, 3.15, -.122, width, .05, .082);
          for (const x of [mid - .138, mid + .138]) {
            steel.chain([face(x, 1.25, -.15), face(x, 1.25), face(x, 2.38), face(x, 2.38, -.15)], .039, 8);
          }
        } else {
          const bars = width > 4 ? [.23, .48, .73] : [.215, .765];
          for (const frac of bars) box(frame, face, x0 + frac * width, (sill + head) / 2, -.119, .067, head - sill, .135);
          box(frame, face, mid, 1.52, -.096, width, .068, .127);
        }
      }
      screen(last, bays, floor, rim);
    }
    // Street view shows two large panes and four outward-opening lights.
    // The unphotographed west wall follows the same internal room division.
    const street: Opening[] = [[6, 38, 'window'], [42, 74, 'window'], [81, 87, 'vent'],
      [99, 105, 'vent'], [117, 123, 'vent'], [135, 141, 'vent']];
    elevation(east, l * 2, 164, street);
    elevation(west, l * 2, 164, street.slice().reverse().map(([i, j, type]) => [164 - j, 164 - i, type]));
    elevation(south, w * 2, 120, [[19, 68, 'entry'], [72, 114, 'window']]);
    elevation(north, w * 2, 120, [[2, 118, 'portal']]);
    // On the path toward the river the whole underside of the timber
    // fascia steps back. Two passages flank the small glazed service desk.
    const portal = .04;
    for (const side of [-1, 1]) {
      const x = portal + side * 2.27;
      box(frame, north, x + side * 2.064, 2.244, -.335, 4.128, 3.11, .16);
      box(frame, north, x, 2.244, -1.292, .147, 3.11, 2.032);
      box(lamps, north, portal + side * 1.651, 3.551, -1.017, .28, .091, .895);
      box(steel, north, x + side * .302, 2.079, -.235, .351, .257, .051);
    }
    box(shade, north, portal, 2.244, -2.372, 4.72, 3.11, .186);
    box(frame, north, portal, 2.214, -1.587, 2.034, 3.035, 1.243);
    box(steel, north, portal, 3.635, -1.284, 4.54, .159, 2.314);
    function framedPane(x: number, y: number, d: number, width: number, height: number, door: boolean) {
      box(shade, north, x, y, d, width, height, .082);
      box(steel, north, x, y, d + .053, width - .121, height - .118, .029);
      glass.quad(north(x - width / 2, y - height / 2, d + .071), north(x + width / 2, y - height / 2, d + .071),
        north(x + width / 2, y + height / 2, d + .071), north(x - width / 2, y + height / 2, d + .071));
      if (door) {
        box(frame, north, x, y + .079, d + .088, width, .068, .047);
        box(steel, north, x - .303, y + .089, d + .14, .21, .034, .077);
      } else {
        box(frame, north, x, y, d + .086, .058, height, .045);
      }
    }
    framedPane(-4.29, 2.639, -.235, 1.14, .595, false);
    framedPane(portal, 2.085, -.94, 1.183, 1.163, false);
    for (const x of [3.339, 5.659]) framedPane(x, 1.751, -.235, .899, 2.096, true);
    box(stone, north, 4.486, 2.199, -.232, .912, .44, .072);
    if (font) wordmark(g, north, font, '公共厕所', [portal, 4.306, .025], 2.064, .417, steel.material,
      { depth: .046, weight: 0, curveSegments: 2 });
    box(stone, plan, 0, .047, 0, 2 * w, 1.306, 2 * l);
    box(lining, plan, 0, 3.94, 0, 2 * w - .35, .18, 2 * l - .35);
    box(stone, plan, 0, 4.275, 0, 2 * w - .36, .49, 2 * l - .36);
    for (const [face, half] of [[north, w], [south, w], [west, l], [east, l]] as const) {
      box(frame, face, 0, 4.734, -.223, half * 2 - .25, .076, .224);
    }
    // Recessed flat roof with a pair of rectangular dark openings and low
    // service boxes. Their positions come from the overhead image.
    for (const x of [-1.88, 1.27]) {
      box(frame, plan, x, 4.616, -2.82, 1.9, .21, 2.76);
      box(glass, plan, x, 4.731, -2.82, 1.78, .022, 2.6);
      for (const z of [-4.13, -3.26, -2.38, -1.51]) box(steel, plan, x, 4.767, z, 1.83, .05, .049);
    }
    for (const [x, z, size] of [[-3.43, 1.21, 1.38], [2.24, 1.33, 1.12], [-3.25, 5.01, .72]]) {
      box(shade, plan, x, 4.6, z, size, .17, size);
      box(stone, plan, x, 4.82, z, size - .09, .29, size - .09);
      for (let i = -3; i <= 3; i++) box(frame, plan, x, 4.98, z + i * size / 10, .66 * size, .036, .031);
    }

    // Glazed lounge to the south, with separate, screened facilities
    // behind the bank of high-level opening windows to the north.
    box(lining, plan, 0, 2.28, .53, 2 * w - .39, 3.16, .135);
    box(stone, plan, 0, 2.28, -3.12, .18, 3.16, 7.19);
    for (const x of [-4.4, -1.55, 1.55, 4.4]) {
      box(lamps, plan, x, 3.817, 4.71, .117, .09, 5.85);
      box(lamps, plan, x, 3.817, -3.63, .128, .09, 4.84);
    }
    for (const x of [-3.91, 3.91]) {
      box(cedar, plan, x, 1.148, 2.71, 3.6, .824, .74);
      box(stone, plan, x, 1.62, 2.71, 3.85, .136, .935);
      for (const d of [-1.48, 0, 1.48]) {
        box(shade, plan, x + d, 1.015, 3.8, .46, .63, .45);
        box(umber, plan, x + d, 1.372, 3.8, .51, .092, .51);
      }
      box(cedar, plan, x, 2.053, .75, 3.85, 2.67, .28);
      for (const y of [1.3, 1.86, 2.42, 2.98]) box(stone, plan, x, y, .998, 3.9, .056, .38);
    }

    // Three-bay glass canopy, the park number on the corner pier and a
    // small projecting toilet blade at the other end of the long facade.
    const entry = -16.5 * w / 60;
    glass.quad(south(entry - 2.92, 4, 1.68), south(entry + 2.92, 4, 1.68),
      south(entry + 2.92, 4, -.04), south(entry - 2.92, 4, -.04));
    for (const d of [0, 1.67]) box(frame, south, entry, 3.985, d, 5.91, .109, .073);
    for (const x of [-2.92, -.97, .97, 2.92]) box(frame, south, entry + x, 3.973, .815, .069, .137, 1.79);
    box(green, south, w - .309, 2.755, .028, .363, .238, .064);
    if (font) wordmark(g, south, font, '236', [w - .309, 2.756, .068], .302, .108, lining.material,
      { depth: .007, weight: 0, curveSegments: 2 });
    box(steel, east, l - 1.142, 2.68, .05, 1.17, .422, .118);
    for (const x of [l - 1.51, l - 1.29]) {
      frame.strut(east(x, 2.75, .113), east(x, 2.804, .113), .055, 7);
      box(frame, east, x, 2.682, .117, .083, .12, .021);
      for (const offset of [-.023, .023]) box(frame, east, x + offset, 2.59, .117, .026, .096, .02);
    }

    // Paved platform, accessible approach and stone retaining planter.
    box(stone, south, 0, .15, 1.24, 2 * w, 1.08, 2.48);
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 20; i++) box(stone, south, (i - 9.5) * w / 10, .697,
        .31 + row * .62, w / 10 - .011, .025, .606);
    }
    for (let i = 0; i < 3; i++) {
      box(stone, south, -2.85, .22 - i * .065, 2.65 + i * .34, 5.8, .72 - i * .13, .34);
      box(stone, north, 0, .22 - i * .065, .19 + i * .38, 2 * w, .72 - i * .13, .38);
    }
    const ramp: Face = (x, y, d = 0) => south(1.395 + x, y + floor - d * .08, 2.48 + d);
    box(stone, ramp, 0, -.367, 3.07, 1.98, .74, 6.14);
    for (const x of [-.912, .912]) {
      for (const y of [.665, .902]) steel.strut(ramp(x, y), ramp(x, y, 6.14), .042, 9);
      for (let i = 0; i <= 5; i++) steel.strut(ramp(x, 0, i * 1.228), ramp(x, .904, i * 1.228), .038, 8);
    }
    box(shade, south, -1.612, .336, 5.808, 3.96, .927, 4.505);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 6; j++) {
        box(stone, south, -3.28 + j * .664, .335 + i * .169, 8.076, .65, .154, .144);
        box(stone, south, .38, .335 + i * .169, 3.93 + j * .746, .144, .154, .733);
        box(stone, south, -3.61, .335 + i * .169, 3.93 + j * .746, .144, .154, .733);
      }
    }
    box(green, south, -1.6, .938, 5.8, 3.765, .4, 4.343);
    // Low clipped hedge. Vary the crowns without introducing separate
    // trees or taking ownership of the park's vegetation layer.
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 11; j++) {
        const x = -3.255 + i * .411, d = 3.904 + j * .379;
        const crown = south(x + .027 * Math.sin(i + j), 1.184 + .043 * Math.cos(i * 7.12 + j * 4.6), d);
        const corners = [south(x - .226, 1.099, d - .215), south(x - .226, 1.099, d + .215),
          south(x + .226, 1.099, d + .215), south(x + .226, 1.099, d - .215)];
        for (let k = 0; k < 4; k++) green.triangle(corners[k], corners[(k + 1) % 4], crown);
      }
    }
    for (const m of [cedar, umber, shade, frame, steel, stone, lining, lamps, glass, green]) m.flush();
    return group();
  },
};
