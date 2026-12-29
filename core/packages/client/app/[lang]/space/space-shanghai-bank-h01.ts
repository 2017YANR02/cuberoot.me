import * as THREE from 'three';
import { between, block, front, localFace, onFace, panel, sides, wordmark, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Shanghai Huadian Building, 839 Guozhan Road. The OSM rectangle sets
// the ground corners. Its 96 m is a level conversion. Use 23 physical
// storeys and the reported 120 m envelope, including the roof screen.
// https://www.sh-kuaizu.com/zlp/1300.html (height, fins and entrance)
// https://www.shpdhdds.cn/ (4.5 m pitch, 10 m lobby and revolving door)
// https://www.quanhuaoffice.com/nei/887building.html (plant floor, upper hall)
// https://www.siadr.com/projectdetails/5c3d75d4e4d1cc075411de3f/ (roof and west face)
// The fin depths, rear openings, fit-out and distribution of lamps are estimates.
const way = 521469445;
const street = .21, lobby = street + 10, crown = street + 100;
const roof = street + 117, top = street + 120;
const pierTop = top - .136;
const pair = [-1, 1] as const;

// The first and last columns of a pane run keep the floor UVs of the
// entire elevation, even where a transparent, furnished suite breaks it.
function pane(m: Members, f: Face, l: number, r: number, b: number, t: number, d: number,
  u = 0, v = 0, bays = 1, levels = 1) {
  m.quad(f(r,b,d), f(r,t,d), f(l,t,d), f(l,b,d), u + bays,v,u,v + levels);
}

export const bankH01: ShanghaiSite = {
  key: 'bankH01', ways: [way],
  build(lots, material, font) {
    const lot = lots.get('way/' + way)!;
    const centre = between(lot.points[0], lot.points[2], .5);
    const { g, outline, finish, group } = block('Shanghai Huadian Building', centre, lots, material);
    const ring = outline(way);
    const [a,b] = ring;
    const axis = localFace(0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]));
    const stone = new Members(g, exteriorFinish(finish('Limestone blades', 0xd6cfc0, .037, .593, .093), 'cladding'));
    const ink = new Members(g, finish('Graphite reveals', 0x273541, .37, .372, .024));
    const alloy = new Members(g, finish('Satin steel', 0x959fa5, .52, .32, .081));
    const glass = new Members(g, curtain(finish('Blue insulating glass', 0x416682, .32, .187), 'laminate'));
    const clear = new Members(g, architecturalGlass(finish('Clear entrance and vision glass', 0x82b4c0, .14, .16)));
    const warm = new Members(g, finish('Warm offices', 0xe4c49b, .026, .51, .397));
    const cool = new Members(g, finish('Opal diffusers', 0xd7e6ef, .055, .39, .673));
    const paving = exteriorFinish(finish('Forecourt stone', 0x929297, .045, .7, .061), 'court');
    const leaf = bedding(finish('Clipped shrubs', 0x456338, .024, .82, .048));
    // The ground plane is at world -1.00 m, the pedestrian paving at
    // -.44 m. Take the plinth below both and meet the paving at its top.
    g.extrude({ points: ring }, -.47, street + .47, paving);
    panel(g, axis, [16.5, lobby - street, 23.8], [0, (lobby + street) / 2, 0], stone.material);
    panel(g, axis, [41.8, .41, 48.1], [0, lobby - .2, 0], ink.material);

    // Small neighbouring offices share a ceiling and a back wall. The
    // reveals and furniture sit behind actual transparent vision panes.
    function suite(f: Face, left: number, right: number, base: number, height: number, seed: number) {
      const depth = -2.42 - (seed % 5) * .31, tint = seed % 3 ? warm : cool;
      const sill = base + .36, head = base + height - .67;
      pane(clear, f, left, right, sill, head, -.5);
      pane(ink, f, left, right, base, sill, -.5);
      pane(alloy, f, left, right, head, base + height, -.5);
      pane(tint, f, left, right, sill, head, depth);
      ink.quad(f(left,sill,-.5), f(right,sill,-.5), f(right,sill,depth), f(left,sill,depth));
      stone.quad(f(left,head,depth), f(right,head,depth), f(right,head,-.5), f(left,head,-.5));
      ink.quad(f(left,sill,depth), f(left,head,depth), f(left,head,-.5), f(left,sill,-.5));
      ink.quad(f(right,sill,-.5), f(right,head,-.5), f(right,head,depth), f(right,sill,depth));
      const span = right - left, desk = left + span * (.18 + .065 * (seed % 6));
      pane(ink, f, desk, desk + span * .39, sill, sill + .5, -1.53);
      pane(ink, f, desk + .22, desk + .76, sill + .5, sill + .88, -1.65);
      if (seed % 4 !== 0) {
        pane(stone, f, left, left + span * .48, head - .26 * (1 + seed % 5), head, -.69);
      }
      pane(cool, f, left + .29, right - .31, head - .19, head - .068, depth + .46);
    }

    function offices(f: Face, side: number, half: number, count: number) {
      const pitch = 2 * half / count, start = side * 29;
      // Twenty 4.5 m rows above the lobby, then the two taller upper
      // floors. Keep the horizontal mechanical strip on the west only.
      for (let k = 0; k < 22; k++) {
        const y = k < 21 ? lobby + k * 4.5 : crown + 5.2;
        const h = k < 20 ? 4.5 : k === 20 ? 5.2 : 8.25;
        if (k === 9 && side === 3) {
          pane(alloy, f, -half, half, y, y + h, -.5);
          for (let i = 0; i < 12; i++) {
            pane(ink, f, -half, half, y + .32 * i + .41, y + .32 * i + .528, -.475);
          }
          continue;
        }
        let blank = 0;
        const glazing = (end: number) => {
          if (end > blank) pane(glass, f, blank * pitch - half, end * pitch - half,
            y, y + h, -.5, start + blank, k, end - blank);
        };
        for (let i = 0; i < count - 1; i++) {
          const seed = Math.floor(Math.abs(Math.sin(k * 27.15 + i * 7.41 + side * 18.97)) * 17947);
          if (seed % 19 || k === 9) continue;
          const end = Math.min(count, i + 2 + seed % 3);
          glazing(i);
          suite(f, i * pitch - half, end * pitch - half, y, h, seed);
          blank = end;
          i = end;
        }
        glazing(count);
        for (const line of [y + .37, y + h - .65, y + h - 1.38]) {
          pane(ink, f, -half, half, line, line + .064, -.459);
        }
        // Small top-hung ventilators, opened in short groups as in the
        // street photograph, cast a darker edge across the spandrel.
        if ((k + side) % 3 !== 1 && k !== 9) {
          const first = (k * 7 + side * 11) % (count - 3);
          for (let j = first; j < first + 1 + k % 3; j++) {
            const l = j * pitch - half + .33, r = l + pitch - .66, t = y + h - .61;
            ink.quad(f(l,t - .72,-.21), f(r,t - .72,-.21), f(r,t,-.45), f(l,t,-.45));
            ink.quad(f(l,t - .72,-.5), f(r,t - .72,-.5), f(r,t - .72,-.21), f(l,t - .72,-.21));
          }
        }
      }
      pane(glass, f, -half, half, crown + 13.45, top, -.5, start, 22, count, 3);
      // Projecting limestone fins stop at the double-height lobby.
      for (let i = 1; i < count; i++) {
        const u = i * pitch - half;
        panel(g, f, [.7, pierTop - lobby, .544], [u, (pierTop + lobby) / 2, -.242], stone.material);
        panel(g, f, [.82, pierTop - lobby - .06, .125], [u, (pierTop + lobby) / 2, -.444], ink.material);
        const foot = side === 2 && Math.abs(u) < 7.2 ? 3.52 : street;
        panel(g, f, [.125, lobby - foot, .23], [u, (foot + lobby) / 2, -.54], ink.material);
        if (side === 2) {
          for (let k = 0; k <= 20; k++) {
            const y = lobby + k * 4.5 + 1.61;
            pane(ink, f, u - .35, u + .35, y, y + .022, .039);
          }
          panel(g, f, [.25, .13, .26], [u, lobby + 1.67, .135], alloy.material);
          pane(warm, f, u - .109, u + .109, lobby + 1.68, lobby + 1.725, .266);
        }
      }
    }

    function corners(f: Face, edge: number, half: number, side: number) {
      // Each corner changes from solid stone to flush blue glass below
      // the crown. The thin ventilated strip returns into the lobby.
      for (const sign of pair) {
        const l = sign > 0 ? edge - 2.85 : -edge;
        pane(stone, f, l, l + 2.85, street, crown + 4.5, 0);
        pane(glass, f, l, l + 2.85, crown + 4.5, top, 0, 2 * side, 0, 2, 6);
        for (let i = 1; i < 6; i++) {
          const y = crown + 4.5 + i * (top - crown - 4.5) / 6;
          pane(ink, f, l, l + 2.85, y, y + .077, .023);
        }
        const jamb = sign * (half + .715);
        panel(g, f, [1.43, pierTop - street, .74], [jamb, (pierTop + street) / 2, -.37], stone.material);
        const x = sign * (edge - 2.85);
        panel(g, f, [.114, pierTop - street, .65], [x, (street + pierTop) / 2, -.32], ink.material);
        const end = sign * (half + 1.43), low = Math.min(x, end), high = Math.max(x, end);
        pane(glass, f, low, high, lobby, top, -.5, 3 + side, 1, 1, 24);
        pane(ink, f, low, high, street, lobby, -.42);
        for (let i = 1; i < 46; i++) {
          const y = street + i * .215;
          pane(alloy, f, low, high, y, y + .029, -.368);
        }
      }
    }

    // Tall planters sit inside the glazing. The concealed track lamps
    // repeat along the two corridors either side of the lift core.
    function lobbyDetails(f: Face, half: number) {
      for (const s of pair) {
        for (const [x, z] of [[9.08, -2.53], [11.75, -9.71]]) {
          g.add(new THREE.CylinderGeometry(.453, .36, .76, 12), alloy.material, f(s * x, street + .38, z));
          for (const j of pair) {
            ink.strut(f(s * x + j * .16, street + .76, z), f(s * x - j * .18, 2.69, z), .105, 6);
          }
          g.add(new THREE.IcosahedronGeometry(.785, 1), leaf, f(s * x, 2.76, z));
        }
        for (let j = 0; j < 3; j++) {
          const z = -4.2 - 2.83 * j;
          panel(g, f, [half - 1.2, .12, .21], [s * half * .5, lobby - .46, z], alloy.material);
          for (let i = 0; i < 5; i++) {
            panel(g, f, [1.24, .043, .112], [s * (1.58 + 3.03 * i), lobby - .522, z], cool.material);
          }
        }
        panel(g, f, [.17, 8.88, .083], [s * 7.92, 4.72, -12.52], warm.material);
      }
      panel(g, f, [16.55, .16, .12], [0, street + .08, -12.51], ink.material);
      panel(g, f, [16.1, .184, .27], [0, lobby - .64, -12.46], warm.material);
      panel(g, f, [13.92, .12, .136], [0, 3.75, -.547], ink.material);
      panel(g, f, [1.01, .414, .051], [-half - 4.34, 2.78, .028], warm.material);
      wordmark(g, f, font, '839', [-half - 4.34, 2.78, .054], .79, .268, ink.material,
        { depth: .014, weight: 0, curveSegments: 2, spacing: .07 });
    }

    function entrance(f: Face, half: number) {
      const centreZ = -.52, radius = 2.078;
      for (const sign of pair) {
        const mid = sign * (7.08 + radius) / 2;
        panel(g, f, [7.08 - radius, .32, .38], [mid, 3.47, -.389], alloy.material);
        for (let i = 0; i <= 4; i++) {
          const u = sign * (radius + i * (7.08 - radius) / 4);
          panel(g, f, [.091, 3.16, .17], [u, 1.79, -.433], alloy.material);
          if (i === 2 || i === 3) panel(g, f, [.044, 1.02, .109], [u, 1.54, -.293], cool.material);
        }
      }
      // A nickel drum with two curved sidelights and four glass leaves.
      const circle = (angle: number, y: number) => f(radius * Math.cos(angle), y, centreZ + radius * Math.sin(angle));
      for (let i = 0; i < 24; i++) {
        const t = i * Math.PI / 12, u = t + Math.PI / 12;
        alloy.quad(circle(t,3.32), circle(t,3.74), circle(u,3.74), circle(u,3.32));
        ink.triangle(f(0,3.32,centreZ), circle(t,3.32), circle(u,3.32));
        alloy.triangle(f(0,3.74,centreZ), circle(u,3.74), circle(t,3.74));
        if (Math.cos(t + Math.PI / 24) ** 2 > .26) {
          clear.quad(circle(t,street), circle(t,3.32), circle(u,3.32), circle(u,street));
          if (i % 2 === 0) alloy.strut(circle(t,street), circle(t,3.32), .067);
        }
        if (i % 6 === 1) {
          clear.quad(f(0,street,centreZ), f(0,3.32,centreZ), circle(t,3.32), circle(t,street));
          alloy.strut(circle(t,street), circle(t,3.32), .054);
        }
      }
      alloy.strut(f(0,street,centreZ), f(0,3.32,centreZ), .14, 8);

      const brim = 5.61, eave = 6.92;
      clear.quad(f(-half,eave,-.49), f(-half,eave,brim), f(half,eave,brim), f(half,eave,-.49));
      for (const d of [-.48, brim]) panel(g, f, [half * 2 + .24, .4, .182], [0, eave, d], ink.material);
      for (let i = 0; i <= 16; i++) {
        const u = (i / 8 - 1) * half;
        panel(g, f, [.146, .23, brim + .48], [u, eave - .106, (brim - .48) / 2], ink.material);
        for (const d of [1.22, 4.31]) {
          panel(g, f, [.093, .021, .17], [u, eave - .226, d], warm.material);
        }
        if (i % 4 === 1 || i % 4 === 3) {
          alloy.strut(f(u, eave,brim), f(u, lobby,-.43), .046);
        }
      }
      for (const d of [1.03, 2.55, 4.07]) panel(g, f, [2 * half, .056, .079], [0, eave - .017, d], alloy.material);
      // The entrance photograph shows alternating short pale and dark
      // granite pavers. Carry the apron beneath both planting beds.
      panel(g, f, [2 * half + 9.3, .69, 9.14], [0, street - .336, 4.05], paving);
      for (let i = -12; i <= 12; i++) {
        for (let j = 0; j < 14; j++) {
          const sample = Math.abs(Math.sin(13.902 * i + 34.283 * j));
          if (sample > .53) continue;
          const x = i * .975 + .4875 * (j % 2), z = .74 + j * .535;
          const tile = sample > .18 ? stone : ink;
          tile.quad(f(x - .48,.23,z - .253), f(x - .48,.23,z + .253),
            f(x + .48,.23,z + .253), f(x + .48,.23,z - .253));
        }
      }
      for (const sign of pair) {
        const x = sign * (half + 1.1);
        panel(g, f, [5.84, .51, 2.13], [x, .41, 1.21], alloy.material);
        panel(g, f, [5.66, .15, 1.94], [x, .7, 1.21], leaf);
        for (let j = 0; j < 4; j++) {
          const width = .57 + .09 * Math.sin(3.2 * j + sign);
          g.add(new THREE.IcosahedronGeometry(width, 1), leaf, f(x + (j - 1.5) * 1.4, 1.058, 1.14));
        }
        panel(g, f, [.18, 1.91, .18], [sign * 11.87, 1.16, 3.71], ink.material);
        panel(g, f, [.173, .37, .174], [sign * 11.87, 2.29, 3.71], warm.material);
      }
    }

    // Pale raised lettering and two wave-shaped channel faces appear
    // above the canopy on the Guozhan Road elevation.
    function signboard(f: Face) {
      const x = -9.57;
      for (const y of [108.35, 110.06, 112.27, 114.72]) {
        panel(g, f, [9.13, .084, .29], [x, y, .15], ink.material);
      }
      wordmark(g, f, font, '中国华电', [x, 109.25, .266], 8.64, 2.08, cool.material,
        { depth: .186, weight: 0, curveSegments: 2, spacing: .062 });
      const wave = new THREE.Shape().moveTo(-3.62, -1.79)
        .bezierCurveTo(-2.52, -.72, -2.53, 3.52, .63, 1.74)
        .lineTo(.16, .97).bezierCurveTo(-.48, .79, -.41, -.33, -.91, -.76)
        .lineTo(-.57, -.82).bezierCurveTo(-1.02, -2.15, -2.37, -2.47, -3.62, -1.79);
      for (const k of pair) {
        const geo = new THREE.ExtrudeGeometry(wave, { depth: .193, bevelEnabled: false, curveSegments: 7 });
        if (k < 0) geo.rotateZ(Math.PI);
        onFace(g, f, geo.translate(x, 113.68, .26), cool.material);
      }
    }

    sides(ring, (p, q, side, span) => {
      const f = front(p,q), half = span / 2 - 5.45;
      const count = side % 2 === 0 ? 16 : 19;
      corners(f, span / 2, half, side);
      offices(f, side, half, count);
      const main = side === 2;
      if (main) {
        pane(clear, f, -half, half, 3.32, lobby, -.63);
        pane(clear, f, -half, -2.078, street, 3.32, -.63);
        pane(clear, f, 2.078, half, street, 3.32, -.63);
        entrance(f, half);
        lobbyDetails(f, half);
        signboard(f);
      } else pane(clear, f, -half, half, street, lobby, -.63);
      for (const k of pair) {
        panel(g, f, [1.09, lobby - street, 1.11], [k * half * .749, (lobby + street) / 2, -3.4], stone.material);
        panel(g, f, [half * .75, .082, .42], [k * half / 2, lobby - .563, -4.82], warm.material);
      }
      // Mitre the four coping corners so adjacent top faces do not
      // overlap when the tower is seen from above.
      const w = span / 2;
      alloy.quad(f(-w,top,0), f(w,top,0), f(w - 1.13,top,-1.13), f(-w + 1.13,top,-1.13));
      pane(alloy, f, -w, w, top - .21, top, .042);
      panel(g, f, [span - 1.1, top - roof - .21, .24], [0, (top + roof - .21) / 2, -.862], ink.material);
    });

    // A shallow parapet surrounds the open plant deck seen in the
    // Shanghai Institute of Architectural Design aerial photographs.
    panel(g, axis, [41.58, .45, 47.92], [0, roof - .225, 0], ink.material);
    panel(g, axis, [14.8, 2.69, 23.2], [0, roof + 1.345, 0], alloy.material);
    panel(g, axis, [15.08, .216, 23.5], [0, roof + 2.78, 0], ink.material);
    for (const s of pair) {
      panel(g, axis, [.92, .24, 39], [s * 17.37, roof + .12, 0], alloy.material);
      for (let i = 0; i < 4; i++) {
        const u = s * 11.49, z = (i - 1.5) * 6.06 + s * 2.7;
        panel(g, axis, [4.74, 2.34, 5.42], [u, roof + 1.17, z], stone.material);
        g.add(new THREE.CylinderGeometry(1.75, 1.83, .344, 16), ink.material, axis(u, roof + 2.498, z));
        for (let j = -3; j <= 3; j++) {
          const x = .44 * j, reach = Math.sqrt(1.74 ** 2 - x * x);
          alloy.strut(axis(u + x, roof + 2.68, z - reach), axis(u + x, roof + 2.68, z + reach), .061);
        }
        panel(g, axis, [2.56, .84, 1.36], [s * 8.39, roof + 1.32, z], alloy.material);
      }
      panel(g, axis, [7.59, 2.15, 4.74], [s * 3.57, roof + 1.075, s * 16.3], alloy.material);
      for (let j = 0; j < 8; j++) {
        panel(g, axis, [7.1, .092, .133], [s * 3.57, roof + .24 + .22 * j, s * 18.67], ink.material);
      }
    }
    for (const batch of [stone, ink, alloy, glass, clear, warm, cool]) batch.flush();
    return group();
  },
};
