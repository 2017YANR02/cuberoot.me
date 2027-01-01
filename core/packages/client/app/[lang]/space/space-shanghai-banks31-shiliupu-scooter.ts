import type { Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import type { Members } from './space-shanghai-tower-members';
import { foot, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

// Small parked electric scooters seen against the lane entrances. Build
// the tyres in cross sections about the hub so the sidewall has depth.
function tyre(k: Street, f: Face, x: number) {
  const y = foot + .247;
  const p = (i: number, r: number, s: number) => {
    const a = Math.PI * i / 7;
    return f(x + r * Math.cos(a), y + r * Math.sin(a), s);
  };
  for (let i = 0; i < 14; i++) {
    const j = i + 1;
    k.dark.quad(p(i, .248, -.044), p(j, .248, -.044), p(j, .248, .044), p(i, .248, .044));
    for (const s of [-.044, .044]) {
      const l = s < 0 ? j : i, r = s < 0 ? i : j;
      k.dark.quad(p(l, .248, s), p(r, .248, s), p(r, .164, s), p(l, .164, s));
      k.frame.triangle(f(x, y, s), p(l, .164, s), p(r, .164, s));
    }
  }
  k.dark.strut(f(x, y, -.056), f(x, y, .056), .191, 9);
}

function shell(f: Face, mat: Members, profile: number[][]) {
  const p = (i: number, s: number) => {
    const [x, y, width] = profile[i];
    return f(x, y, width * s);
  };
  for (let i = 0; i < profile.length; i++) {
    const j = (i + 1) % profile.length;
    mat.quad(p(i, -1), p(j, -1), p(j, 1), p(i, 1));
    if (i && j) for (const s of [-1, 1])
      mat.triangle(p(0, s), p(s === 1 ? i : j, s), p(s === 1 ? j : i, s));
  }
}

export function scooter(k: Street, f: Face, paint: Members, rack: boolean) {
  const { dark, frame, warm } = k;
  tyre(k, f, -.543);
  tyre(k, f, .554);
  box(f, dark, .084, .437, 0, .66, .113, .346);
  shell(f, paint, [[-.637, .629, .129], [-.24, .412, .154], [.031, .457, .141],
    [.047, .796, .168], [-.214, .874, .196], [-.643, .911, .142], [-.716, .793, .126]]);
  shell(f, dark, [[-.602, .879, .144], [.051, .778, .155], [.058, .87, .149],
    [-.106, .914, .187], [-.531, .994, .162], [-.634, .967, .14]]);
  shell(f, paint, [[.24, .423, .144], [.407, .504, .154], [.469, .888, .186],
    [.347, 1.109, .172], [.294, 1.079, .161], [.311, .71, .167]]);
  for (const s of [-1, 1]) {
    frame.strut(f(.554, .402, s * .074), f(.306, 1.139, s * .073), .046);
    dark.strut(f(-.54, .415, s * .074), f(-.172, .561, s * .103), .087);
    dark.strut(f(.309, 1.135), f(.251, 1.119, s * .333), .04, 6);
    frame.strut(f(.27, 1.119, s * .224), f(.321, 1.346, s * .288), .021);
    box(f, dark, .317, 1.373, s * .301, .049, .08, .115);
  }
  box(f, paint, .328, 1.139, 0, .201, .147, .281);
  box(f, warm, .427, 1.131, 0, .043, .098, .179);
  dark.strut(f(-.116, .431), f(-.21, foot - .008, .243), .038);
  if (rack) {
    box(f, frame, -.724, .92, 0, .314, .058, .211);
    box(f, paint, -.752, 1.056, 0, .309, .242, .348);
    box(f, dark, -.754, 1.167, 0, .33, .049, .363);
  }
}
