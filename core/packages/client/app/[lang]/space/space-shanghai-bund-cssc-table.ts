import { axis, box, drum, pair, pi, type Cssc, type Face } from './space-shanghai-bund-cssc-kit';
import { rounded, teacup } from './space-shanghai-bund-cssc-joinery';

const top = .768;

// Western boardroom chairs have a continuous low back and polished
// closed arms. The eastern boardroom has a separate padded headrest.
function chair(k: Cssc, f: Face, east: boolean) {
  const { m } = k;
  drum(m.graphite, f, 0, 0, .09, .41, .038, .043, 7, false, false);
  for (let i = 0; i < 5; i++) {
    const angle = i * 2 * pi / 5, x = .291 * Math.cos(angle), z = .291 * Math.sin(angle);
    m.chrome.strut(f(0, .149, 0), f(x, .074, z), .037, 4, .033);
    drum(m.leather, f, x, z, 0, .079, .035, .037, 5);
  }
  rounded(m.leather, f, 0, .441, .016, .542, .112, .522, .069, .024);
  rounded(m.leather, f, 0, .813, -.236, .556, .689, .124, .029, .019, -.138);
  if (east) {
    rounded(m.leather, f, 0, 1.211, -.268, .496, .179, .158, .041, .026);
    for (const s of pair) m.chrome.strut(f(s * .138, 1.113, -.286), f(s * .138, 1.194, -.283), .019);
  } else {
    rounded(m.leather, f, 0, .856, -.195, .442, .443, .052, .018, .006, -.137);
  }
  for (const s of pair) {
    const x = .302 * s;
    m.chrome.chain([f(.25 * s, .437, .137), f(x, .475, .151), f(x, .679, .215),
      f(x, .702, .157), f(x, .704, -.174), f(.247 * s, .614, -.206)], .026);
    box(m.leather, f, x, .715, -.018, .069, .042, .367);
  }
}

function place(k: Cssc, f: Face, east: boolean, station: number) {
  const { m } = k;
  const y = top;
  // Beige folders and steel clips, without reproducing anyone's name
  // or any of the meeting papers seen in the published photographs.
  box(m.leather, f, 0, y + .012, .689, .384, .024, .298);
  box(m.ivory, f, 0, y + .03, .686, .351, .013, .27);
  box(m.metal, f, 0, y + .043, .809, .123, .016, .018);
  m.graphite.strut(f(-.142, y + .048, .558), f(-.139, y + .048, .753), .012, 5);
  teacup(k, f, .297, y, .829);
  const x = -.286, z = .934;
  drum(m.clear, f, x, z, y, y + .159, .031, .03, 8, false, false);
  drum(m.clear, f, x, z, y + .159, y + .184, .03, .013, 8, false, false);
  drum(east ? m.red : m.green, f, x, z, y + .063, y + .112, .0316, .0315, 8, false, false);
  drum(east ? m.red : m.ivory, f, x, z, y + .184, y + .202, .015, .015, 8);
  const left = -.121, right = .121, d = 1.189, high = .109;
  const card = (u: number, h: number, ink = 0) => f(u, y + h, d + .056 * (1 - h / high) + ink);
  m.ivory.quad(card(left, high), card(right, high), f(right, y, d - .059), f(left, y, d - .059));
  m.ivory.quad(card(left, 0), card(right, 0), card(right, high), card(left, high));
  const ink = east ? m.red : m.blue;
  ink.quad(card(left + .007, .079, .0013), card(right - .007, .079, .0013),
    card(right - .007, .011, .0013), card(left + .007, .011, .0013));
  if (station % 2 === 1) return;
  box(m.chrome, f, .017, y + .007, 1.023, .296, .017, .077);
  box(m.leather, f, .013, y + .014, 1.026, .233, .011, .047);
  box(m.blue, f, -.117, y + .017, 1.026, .012, .008, .022);
}

export function boardTable(k: Cssc, f: Face, east: boolean) {
  const { m } = k;
  const w = east ? 2.48 : 2.36, d = east ? 8.08 : 7.69;
  rounded(m.walnut, f, 0, top - .059, 0, w, .118, d, .127, .019);
  rounded(m.bronze, f, 0, top - .123, 0, w - .104, .032, d - .067, .118, .009);
  for (const side of pair) {
    rounded(m.leather, f, 0, .061, side * d * .284, w * .584, .122, 1.034, .107, .027);
    rounded(m.walnut, f, 0, .364, side * d * .284, w * .549, .62, 1.008, .123, .031);
    const count = east ? 8 : 6, span = (d - 1.317) / (count - 1);
    for (let i = 0; i < count; i++) {
      const z = span * (i - (count - 1) / 2);
      const angle = side * pi / 2;
      const placeFrame = axis(f, side * (w / 2 + .419), z, angle);
      chair(k, axis(placeFrame, 0, -.016 - .036 * Math.sin(i * 2.32 + side), .032 * Math.cos(i - side)), east);
      place(k, placeFrame, east, i);
    }
  }
  if (east) {
    for (const z of [-2.43, 0, 2.43]) {
      rounded(m.leather, f, 0, top + .056, z, .134, .112, .216, .016, .008);
      box(m.ivory, f, 0, top + .118, z, .036, .039, .102);
    }
  } else {
    box(m.bronze, f, 0, top + .003, 0, .098, .006, d - 1.36);
    box(m.leather, f, 0, top + .007, 0, .058, .005, d - 1.418);
    for (const s of pair) {
      box(m.bark, f, s * .712, top + .0014, 0, .005, .0028, d - 1.61);
      for (const a of pair) {
        m.bark.strut(f(s * .712, top + .002, a * (d / 2 - .805)), f(s * 1.095, top + .002, a * (d / 2 - .132)), .004);
      }
    }
  }
}
