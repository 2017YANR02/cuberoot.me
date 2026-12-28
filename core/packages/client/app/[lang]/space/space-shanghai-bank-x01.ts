import { between, block, front, length, planPoint, sides, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { box, pane } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Southernmost tower, north side of Yaohua Road at Jiming Road.
// https://www.shanghai.gov.cn/gwk/search/content/37a7720948944fd0a14568dffd1a80c0 (boundary and address)
// https://www.quntan.cn/content-51-194-1.html (six blocks of 27 to 31 storeys)
// https://www.shzjy.com/Project/Info/10198 (west gable, fourth block from left behind the waterfront slabs)
// https://imagepphcloud.thepaper.cn/pph/image/225/203/116.jpg (south elevation, three paired groups)
// https://www.jiemian.com/article/6915326.html (stone, ironwork and recessed balconies)
// https://sghexport.shobserver.com/html/toutiao/2021/05/20/438268.html (low west arcade beside Jiming Road)
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/17/53581/109762
// The front tower has a shorter roof displacement than either neighbour.
// Estimated 22 regular and four set-back residential floors above the open
// ground storey. The tree line hides the exact base and entrance geometry.
const way = 862247014;
const grade = .21, first = grade + 4.06, pitch = 2.94;
const shoulder = first + pitch * 22, roof = shoulder + pitch * 4;
const ends = [-1, 1] as const;
type Bay = [centre: number, width: number, role?: 'balcony' | 'sash' | 'service'];

// Occupied flats alternate with long runs of dark glass. Neighbouring
// windows can share light, with the blinds drawn to different levels.
const occupied = [
  '010020', '110000', '000100', '020010', '001120', '100000', '021000',
  '000002', '110010', '000000', '002100', '010001', '200010', '000200',
  '100022', '012000', '000100', '010010', '200000', '001100', '020002',
  '000010', '120000', '001020', '100002', '000100',
];

export const bankX01: ShanghaiSite = {
  key: 'bankX01', ways: [way],
  build(lots, material) {
    const data = lots.get('way/' + way)!;
    const centre = between(data.points[0], data.points[2], .5);
    const { g, outline, finish, group } = block('Yaohua Riverside II South', centre, lots, material);
    const plan = outline(way), [se, sw, nw] = plan;
    const south = front(se, sw), half = length(se, sw) / 2, depth = length(sw, nw);
    const batch = (m: ReturnType<typeof finish>) => new Members(g, m);
    const stone = batch(exteriorFinish(finish('Buff limestone', 0xdacaaf, .06, .59, .092), 'cladding'));
    const trim = batch(exteriorFinish(finish('Cut stone copings', 0xeee0ca, .05, .5, .112), 'cladding'));
    const bronze = batch(exteriorFinish(finish('Champagne screens', 0x887b69, .36, .43, .098), 'louvre'));
    const frame = batch(finish('Weathered metal', 0x393939, .33, .44, .019));
    const grey = batch(finish('Shadowed reveals', 0x706961, .16, .55, .035));
    const glass = batch(curtain(finish('Blue grey sashes', 0x536573, .29, .203, .006), 'apartment'));
    const clear = batch(architecturalGlass(finish('Balcony glazing', 0x85a3b6, .2, .15)));
    const amber = batch(finish('Warm drapes', 0xffbc74, .025, .68, .79));
    const white = batch(finish('Ivory light', 0xffe4bc, .035, .57, 1.09));

    // The end returns lose the outermost stack of windows on each side
    // at the terrace. The upper south wall retains its three wide bays.
    const cap: Plan = [
      planPoint(south, half - 2.57, -2.4), planPoint(south, 2.57 - half, -2.4),
      planPoint(south, 2.57 - half, 2.4 - depth), planPoint(south, half - 2.57, 2.4 - depth),
    ];
    const slab = (lot: Plan, y: number, h: number, m: Members) =>
      g.extrude({ points: lot }, y - h, h, m.material);
    slab(plan, grade, .69, grey);
    slab(plan, first, .48, trim);
    slab(plan, shoulder, .32, trim);
    slab(cap, roof, .29, grey);

    function bays(side: number, upper: boolean): Bay[] {
      if (side === 1 || side === 3) {
        const middle: Bay[] = [[-3.19, 1.07], [-1.18, 1.64], [1.18, 1.64], [3.19, 1.07]];
        return upper ? middle : [[-6.34, 1.16, 'sash'], ...middle, [6.34, 1.16, 'sash']];
      }
      if (side === 2) {
        const court: Bay[] = [[-10.41, 1.68], [-8.05, 1.27, 'sash'], [-5.34, 2.63, 'balcony'],
          [-2.78, 1.41], [0, 2.16, 'service'], [2.78, 1.41], [5.34, 2.63, 'balcony'],
          [8.05, 1.27, 'sash'], [10.41, 1.68]];
        return upper ? court : [[-13.74, 1.71, 'sash'], ...court, [13.74, 1.71, 'sash']];
      }
      const river: Bay[] = [[-10.27, 1.65], [-8.06, 2.31, 'balcony'], [-5.79, 1.71],
        [-2.38, 1.79], [0, 2.43, 'balcony'], [2.38, 1.79],
        [5.79, 1.71], [8.06, 2.31, 'balcony'], [10.27, 1.65]];
      return upper ? river : [[-13.76, 1.77, 'sash'], ...river, [13.76, 1.77, 'sash']];
    }

    function storeys(lot: Plan, upper: boolean) {
      const base = upper ? shoulder : first;
      const top = upper ? roof - .29 : shoulder - .32;
      sides(lot, (a, b, side, span) => {
        const f = front(a, b);
        const baysHere = bays(side, upper);
        let edge = -span / 2;
        // The deck and adjacent corner already close the end of each
        // vertical reveal. Only the exposed returns need stone faces.
        function pier(stop: number) {
          const w = stop - edge;
          const offset = w > 1.25 && edge > -span / 2 && stop < span / 2 ? .115 : 0;
          pane(stone, f, edge, stop, base, top, offset);
          if (edge > -span / 2) stone.quad(f(edge,base,offset), f(edge,top,offset), f(edge,top,-1.5), f(edge,base,-1.5));
          if (stop < span / 2) stone.quad(f(stop,base,-1.5), f(stop,top,-1.5), f(stop,top,offset), f(stop,base,offset));
          if (offset) {
            const x = edge + stop < 0 ? stop - .15 : edge + .15;
            pane(trim, f, x - .075, x + .075, base, top, offset + .012);
          }
          edge = stop;
        }
        baysHere.forEach(([x, w, role], bay) => {
          const l = x - w / 2, r = x + w / 2;
          pier(l);
          edge = r;
          const balcony = role === 'balcony', shaft = role === 'service';
          const d = balcony ? -.96 : shaft ? -.53 : -.236;
          const suite = Math.floor((bay + (upper ? 1 : 0)) / 2);
          for (let n = 0; n < (upper ? 4 : 22); n++) {
            const row = n + (upper ? 22 : 0);
            const y = base + n * pitch, t = Math.min(top, y + pitch);
            const deep = (upper ? n === 2 : n % 2 === 1) && role !== 'sash';
            const sill = y + (balcony ? .35 : deep ? .53 : .78);
            const face = deep ? -.13 : .018;
            pane(shaft ? bronze : deep ? grey : stone, f, l, r, y, sill, face);
            stone.quad(f(l, sill, face), f(r, sill, face), f(r, sill, d), f(l, sill, d));
            const code = row * 7 + bay * 11 + side * 5;
            const light = shaft ? 0 : Number(occupied[(row + side * 7) % occupied.length][suite + side % 2]);
            if (light) {
              const back = d - .22 - code % 3 * .07;
              pane(clear, f, l, r, sill, t, d);
              pane(light === 1 ? amber : white, f, l, r, sill, t, back);
              const shade = w * (.11 + .12 * (code % 4));
              if (code % 3) pane(grey, f, l, l + shade, sill, t, d - .05);
              else pane(grey, f, l, r, t - .34 - shade, t, d - .05);
              pane(frame, f, r - w * .44, r, sill, sill + .29 + .08 * (code % 5), d - .09);
              if (code % 3 === 2) pane(white, f, l + .1, r - .1, t - .18, t - .084, d - .135);
            } else {
              const u = side * 17 + bay;
              glass.quad(f(r,sill,d), f(r,t,d), f(l,t,d), f(l,sill,d), u + 1,row,u,row + 1);
            }
            if (balcony || shaft) {
              pane(frame, f, l, r, y + 1.24, y + 1.325, -.063);
              pane(bronze, f, l, r, sill, y + 1.01, -.09);
              frame.quad(f(l,t,d), f(r,t,d), f(r,t,0), f(l,t,0));
            } else if (side === 1) {
              pane(frame, f, l, r, sill + .52, sill + .588, d + .019);
            }
          }
          if (w > 1.24) {
            pane(frame, f, x - .049, x + .049, base, top, d + .023);
          }
        });
        pier(span / 2);
        // Four extra storeys sit behind the pair of shoulder cornices.
        box(trim, f, 0, top - .086, .066, span + .31, .172, .191);
        box(bronze, f, 0, top - .201, .053, span, .057, .141);
      });
    }
    storeys(plan, false);
    storeys(cap, true);

    sides(plan, (a, b, _, span) => {
      const f = front(a, b), h = span / 2 - .29;
      box(stone, f, 0, shoulder + .17, -.27, span - .13, .34, .36);
      bronze.strut(f(-h, shoulder + 1.1, -.29), f(h, shoulder + 1.1, -.29), .092);
      pane(grey, f, -h, h, shoulder + .47, shoulder + .54, -.29);
      const posts = Math.ceil(span / 1.33);
      for (let j = 0; j < posts; j++) {
        const x = (j / posts - .5) * 2 * h;
        pane(bronze, f, x - .039, x + .039, shoulder + .34, shoulder + 1.1, -.29);
      }
    });

    // The shaded arcade is open all the way through at the outer corners.
    const hall = first - .48;
    box(grey, south, 0, (grade + hall) / 2, -depth / 2, 21.6, hall - grade, depth - 6.6);
    for (const s of ends) {
      const entry = s > 0 ? south : front(nw, plan[3]);
      for (const x of [-14.1, -9.43, -4.66, 4.66, 9.43, 14.1]) {
        box(stone, entry, x, (grade + hall) / 2, -1.31, .91, hall - grade, 1.1);
        box(grey, entry, x, grade + .24, -1.31, 1.021, .48, 1.19);
      }
      for (let j = -4; j <= 4; j++) {
        const x = j * 2.22;
        pane(j % 3 ? amber : white, entry, x - 1.105, x + 1.105, grade, hall - .4, -3.01);
        pane(clear, entry, x - 1.11, x + 1.11, grade, hall - .31, -2.46);
        frame.strut(entry(x - 1.101, grade, -2.46), entry(x - 1.101, hall, -2.46), .11);
      }
      box(bronze, entry, 0, hall - .39, -1.1, 7.64, .252, 4.18);
      box(trim, entry, 0, hall - .29, .99, 7.71, .18, .15);
      box(white, entry, 0, hall - .522, .68, 7.21, .039, .086);
      const end = s > 0 ? front(sw, nw) : front(plan[3], se);
      for (const j of ends) {
        box(stone, end, j * 3.49, (grade + hall) / 2, -2.94, .88, hall - grade, .81);
        box(grey, end, j * 3.49, grade + .24, -2.94, .99, .48, .9);
        box(white, end, j * 3.49, hall - .21, -2.51, .62, .061, .09);
      }
      for (let j = -2; j <= 2; j++) {
        const x = j * 1.14;
        pane(j % 2 ? grey : amber, end, x - .568, x + .568, grade, hall - .44, -4.67);
        pane(clear, end, x - .57, x + .57, grade, hall - .36, -4.09);
        frame.strut(end(x - .57, grade, -4.06), end(x - .57, hall, -4.06), .094);
      }
      box(bronze, end, 0, hall - .32, -3.94, 6.23, .369, 1.77);
    }

    // The low two-storey gallery is visible in the aerial below the SK
    // tower. Its missing OSM outline is estimated from the gap between
    // this tower and the southwest corner of 862247011. Keep both ends
    // clear of the residential footprints and face the piers to Jiming.
    const adjacent: Point = [-2630.5 - centre[0], 9042.6 - centre[1]];
    const arcade = front(nw, adjacent), run = length(nw, adjacent) - 3.8;
    const baysWide = 9, spacing = run / baysWide, eave = grade + 9.29;
    box(grey, arcade, 0, -.13, 6.52, run + 1.9, .68, 13.04);
    box(stone, arcade, 0, (grade + eave) / 2, 4.48, run + .66, eave - grade, 8.63);
    box(bronze, arcade, 0, eave - .6, 10.38, run + 1.2, .35, 4.16);
    box(trim, arcade, 0, eave, 6.33, run + 1.56, .85, 12.62);
    box(grey, arcade, 0, eave + .49, 6.31, run - .12, .17, 11.3);
    for (const s of ends) {
      box(stone, arcade, 0, eave + .68, 6.31 + s * 5.98, run + 1.14, .54, .26);
      box(stone, arcade, s * (run / 2 + .44), eave + .68, 6.31, .26, .54, 11.7);
      // The short returns look into the opening between the two towers.
      const end = (u: number, y: number, d = 0) =>
        arcade(s * (run / 2 + .33 + d), y, 4.48 - s * u);
      pane(grey, end, -3.52, 3.52, grade + .41, eave - .83, .026);
      for (let j = -1; j <= 1; j++) {
        const x = j * 2.27;
        pane(glass, end, x - 1, x + 1, grade + .79, grade + 3.92, .055);
        pane(glass, end, x - 1, x + 1, grade + 4.84, eave - 1.02, .055);
        pane(bronze, end, x - 1, x + 1, grade + 4.19, grade + 4.51, .066);
      }
    }
    // Two rows of courtyard windows below the long stone cornice.
    const court = front(adjacent, nw);
    for (let i = 0; i < baysWide; i++) {
      const x = (i + .5) * spacing - run / 2;
      for (const level of [0, 1]) {
        const y = grade + .75 + level * 4;
        glass.quad(court(x+2,y,-.138), court(x+2,y+3.04,-.138),
          court(x-2,y+3.04,-.138), court(x-2,y,-.138), i + 1, level, i, level + 1);
        pane(frame, court, x - .061, x + .061, y, y + 3.04, -.119);
      }
    }
    for (let i = 0; i <= baysWide; i++) {
      const x = i * spacing - run / 2;
      box(stone, arcade, x, (eave + grade) / 2, 11.61, .96, eave - grade, 1.12);
      box(grey, arcade, x, grade + .29, 11.61, 1.11, .58, 1.31);
      if (i === baysWide) break;
      const mid = x + spacing / 2;
      pane(i === 3 || i === 7 ? amber : grey, arcade, x, x + spacing, grade, eave - .71, 8.86);
      pane(clear, arcade, x, x + spacing, grade, eave - .71, 9.49);
      pane(frame, arcade, x, x + spacing, grade + 4.07, grade + 4.56, 9.61);
      pane(frame, arcade, mid - .07, mid + .07, grade, eave - .71, 9.59);
      box(white, arcade, mid, eave - .802, 10.73, 2.53, .063, .132);
    }

    // The crown is an open rectangular lattice around a recessed plant
    // room. Both sky and the lift overrun show through from Xuhui.
    box(grey, south, 0, roof + 2.06, -depth / 2, 11.8, 4.12, 6.38);
    for (const s of ends) {
      box(bronze, south, s * 8.21, roof + 1.21, -depth / 2, 3.28, 2.42, 5.56);
      box(trim, south, s * 8.21, roof + 2.51, -depth / 2, 3.43, .18, 5.69);
    }
    sides(cap, (a, b, side, span) => {
      const f = front(a, b), w = span - 1.03, n = side % 2 ? 8 : 19;
      box(stone, f, 0, roof + .568, -.16, span, 1.136, .32);
      box(trim, f, 0, roof + 1.19, -.142, span + .14, .108, .47);
      const low = roof + 1.244, high = low + 5.16;
      for (let j = 0; j < n; j++) {
        const x = (j / n - .5) * w;
        bronze.strut(f(x, roof, -.515), f(x, high, -.515), .161);
        const mid = x + w / (2 * n);
        pane(grey, f, mid - .047, mid + .047, low, high, -.527);
      }
      for (let k = 0; k <= 5; k++) {
        const y = low + k * (high - low) / 5;
        bronze.strut(f(-w/2, y, -.515), f(w/2, y, -.515), k === 5 ? .187 : .109);
        if (k < 5) pane(grey, f, -w/2, w/2, y + .44, y + .57, -.543);
      }
    });
    for (const m of [stone, trim, bronze, frame, grey, glass, clear, amber, white]) m.flush();
    return group();
  },
};
