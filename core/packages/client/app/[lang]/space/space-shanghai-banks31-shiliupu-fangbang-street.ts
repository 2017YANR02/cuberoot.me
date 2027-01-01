import { front, length, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { fangbangPlots, type FangbangHouse } from './space-shanghai-banks31-shiliupu-fangbang-plan';
import { street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';
import { pavement } from './space-shanghai-banks31-shiliupu-xueyuan-kerbs';

const level = .094;

function sidewalk(k: Street, f: Face, w: number, h: FangbangHouse) {
  // Adjacent houses share party joints. Stop the raised curb before
  // every mapped lane, including both skew sections at Baodai Lane.
  const a = w / 2 + (h.left ? -.077 : .065), b = -w / 2 + (h.right ? .077 : -.065);
  const d = 1.395;
  const ring: Plan = [
    planPoint(f, a - (h.left ? .198 : 0), d), planPoint(f, b + (h.right ? .198 : 0), d),
  ];
  if (h.right) ring.push(planPoint(f, b, d - .256));
  ring.push(planPoint(f, b, -.125), planPoint(f, a, -.125));
  if (h.left) ring.push(planPoint(f, a, d - .256));
  pavement(k, ring, level, [], [1, 2, 3, 4, 5]);
}

function overdoor(k: Street, f: Face, i: number) {
  const y = 3.029;
  box(f, k.frame, 0, y, .531, .069, .073, .862);
  k.dark.strut(f(0, y + .383, .146), f(0, y + .021, .873), .043);
  box(f, k.dark, 0, y + .107, .209, .166, .522, .129);
  if (i % 3 === 1) return;
  const shade = i % 2 === 0 ? k.roof : k.dark;
  box(f, shade, 0, y - .061, .833, .256, .147, .204);
  box(f, k.warm, 0, y - .161, .827, .202, .103, .176);
  box(f, shade, 0, y - .227, .827, .239, .051, .204);
}

function meter(k: Street, f: Face) {
  box(f, k.roof, 0, 1.836, .289, .228, .423, .204);
  box(f, k.frame, 0, 1.849, .411, .22, .374, .056);
  cap(f, k.dark, 0, 1.897, .447, .136, .088, .031);
  for (const s of [-1, 1]) {
    const u = s * .037;
    k.dark.strut(f(u, .036, .321), f(u, 1.646, .321), .027);
  }
  k.dark.chain([f(0, 1.927, .306), f(0, 2.927, .303), f(.114, 3.267, .359)], .034);
}

function fixtures(k: Street, [x, z]: Point, h: FangbangHouse) {
  const [a, b] = h.ring, w = length(a, b);
  sidewalk(k, front(a, b), w, h);
  const f = front([a[0] - x, a[1] - z], [b[0] - x, b[1] - z]);
  const n = Math.ceil(w / 1.811);
  for (let j = 1; j < n; j++) {
    const u = (j / n - .5) * w;
    box(f, k.roof, u, level + .002, .568, .018, .016, 1.204);
  }
  const step = (w - .347) / h.bays;
  for (let i = 0; i <= h.bays; i++) {
    const u = (i - h.bays / 2) * step, g = shift(f, u, 0);
    if (i === 0 && h.seed % 2 === 0) meter(k, g);
    if ((h.seed + i) % 3 !== 0 || i === h.bays) continue;
    overdoor(k, g, h.seed + Math.floor(i / 3));
  }
}

export const fangbangShopStreet = fangbangPlots.map(({ key, pin, houses }) =>
  street(key, key + 'Street', [], pin, k => {
    for (const h of houses) fixtures(k, pin, h);
  }, [0, 0, 0]));
