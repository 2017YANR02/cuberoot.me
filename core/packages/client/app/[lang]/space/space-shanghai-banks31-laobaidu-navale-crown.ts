import { inset, path, top } from './space-shanghai-banks31-laobaidu-navale-contours';
import { at, belt, lid, point, segment, type NavaleKit } from './space-shanghai-banks31-laobaidu-navale-kit';
import { length, type Plan } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// The overhead view shows two different shapes. The larger screen
// has an almost straight edge above the windows facing Zhangjiabang.
function cap(south: boolean): Plan {
  if (!south) {
    const { ring, bend } = path([11.58, 46.715]);
    bend([14.773, 45.714], [18.039, 47.578], [17.21, 51.046], 6);
    bend([16.49, 54.057], [15.983, 57.768], [12.648, 56.418], 6);
    bend([9.208, 55.025], [7.982, 53.735], [8.146, 50.711], 6);
    bend([8.244, 48.904], [9.423, 47.39], ring[0], 5);
    ring.pop();
    return ring;
  }
  const { ring, line, bend } = path([1.387, -.513]);
  line(11.278, -.513);
  bend([13.847, -.513], [15.51, 1.537], [15.284, 3.892], 5);
  bend([14.88, 8.104], [11.334, 8.212], [6.61, 8.478], 5);
  bend([2.887, 8.688], [-.107, 11.128], [-1.801, 8.736], 6);
  bend([-2.633, 7.561], [-1.519, 5.244], [-.938, 2.502], 4);
  bend([-.612, .963], [-.427, -.513], ring[0], 4);
  ring.pop();
  return ring;
}

// Clip each white blade to the inside of the parapet. A filled plate
// below the grille keeps both service roofs closed in the skyline mesh.
function blades(k: NavaleKit, rail: Plan, y: number) {
  const { lining, metal } = k;
  const xs = rail.map(p => p[0]), l = Math.min(...xs), r = Math.max(...xs);
  const n = Math.ceil((r - l) / .362);
  for (let i = 0; i < n; i++) {
    const x = l + (r - l) * (i + .5) / n, spans: number[] = [];
    rail.forEach(([a, b], j) => {
      const [c, d] = rail[(j + 1) % rail.length];
      if ((a > x) !== (c > x)) spans.push(b + (d - b) * (x - a) / (c - a));
    });
    spans.sort((a, b) => a - b);
    for (let j = 1; j < spans.length; j += 2) {
      const t = spans[j - 1], end = spans[j], f = at(x, t, -Math.PI / 2);
      const w = end - t;
      k.box(lining, f, w / 2, y - .177, 0, w + .029, .161, .173);
      if (i % 8 === 2) sheet(metal, f, y - .286, y - .142, 0, w, .054);
    }
  }
}

export function crown(k: NavaleKit, south: boolean) {
  const deck = top(south ? 16 : 13), y = south ? 52.375 : 42.978, sill = y - .684;
  const ring = cap(south), core = inset(ring, .407), rail = inset(ring, .196);
  const { bronze, granite, shade, metal, site } = k;
  const rim = new Members(site.g, site.finish('Plant room cornice', 0xe5e9eb, .264, .394, .073));
  belt(rim, ring, sill, y);
  lid(rim, ring, sill, false);
  for (const [i, p] of ring.entries()) {
    const j = (i + 1) % ring.length;
    rim.quad(point(p, y), point(ring[j], y), point(rail[j], y), point(rail[i], y));
  }
  rim.flush();
  lid(granite, rail, y - .314);
  belt(shade, rail.slice().reverse(), y - .338, y);
  belt(shade, core, deck - .019, sill + .018);
  blades(k, rail, y);
  for (const [i, a] of core.entries()) {
    const b = core[(i + 1) % core.length], w = length(a, b), f = segment(a, b);
    const n = Math.max(1, Math.round(w / 3.296));
    for (let j = 0; j < n; j++) {
      const u = w * j / n, width = w / n, post = Math.min(.793, width * .286);
      sheet(granite, f, deck, sill, u, u + post, .104, 0, 0, post, sill - deck);
      for (let m = 1; m <= 3; m++) {
        const h = deck + m * .595;
        sheet(shade, f, h, h + .026, u, u + post, .128);
      }
      if (!i && j < 2) {
        sheet(k.glass, f, deck + .265, sill - .139, u + post, u + width, .027, 0, 0, 2, 1);
        for (let m = 0; m < 12; m++) {
          const v = u + post + (width - post) * (m + .5) / 12;
          sheet(metal, f, deck, sill, v - .018, v + .022, .052);
        }
      } else {
        const count = Math.ceil((width - post) / .137);
        for (let m = 0; m < count; m++) {
          const v = u + post + (width - post) * (m + .5) / count;
          sheet(bronze, f, deck, sill, v - .024, v + .024, .078);
        }
      }
    }
  }
}
