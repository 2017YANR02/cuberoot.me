import type { Face } from './space-shanghai-block';
import { box, cap } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';

export function cooler(k: Lane, f: Face, y: number, full: boolean) {
  box(f, k.frame, 0, y + .062, .261, 1.019, .061, .493);
  box(f, k.lime, 0, y + .381, .247, .941, .584, .418);
  const end = y + .643;
  sheet(k.iron, f, y + .163, end, -.424, .12, .464);
  sheet(k.frame, f, y + .206, y + .593, -.372, .069, .471);
  for (let i = 0; i < 5; i++)
    sheet(k.iron, f, y + .221 + i * .079, y + .257 + i * .079, -.351, .039, .483);
  sheet(k.roof, f, y + .509, y + .595, .198, .398, .466);
  if (!full) return;
  k.roof.chain([f(.411, y + .224, .217), f(.598, y + .224, .217), f(.698, y + .296, .129),
    f(.698, y + .614, .129), f(.758, y + .681, .021)], .029, 6);
  for (const u of [-.353, .352]) k.iron.strut(f(u, y - .161, .038), f(u, y + .082, .373), .044);
}

export function meter(k: Lane, f: Face, h: number) {
  box(f, k.iron, 0, 1.673, .081, .462, .627, .207);
  box(f, k.shutter, 0, 1.664, .178, .436, .591, .062);
  sheet(k.iron, f, 1.686, 1.821, -.116, .118, .216);
  for (const u of [-.142, .141]) {
    cap(f, k.roof, u, 1.496, .22, .046, .086, .026);
    k.roof.chain([f(u, .091, .121), f(u, .709, .117), f(u, 1.351, .119)], .046);
  }
  k.roof.chain([f(-.137, 1.94, .127), f(-.137, 2.084, .112), f(-.047, 2.133, .112), f(-.049, h, .112),
    f(.147, h + .16, .022)], .044);
}

export function brackets(k: Lane, f: Face, w: number, y: number) {
  const room = w / 2;
  box(f, k.frame, 0, y, .268, w + .122, .063, .576);
  box(f, k.roof, 0, y - .046, .53, w + .119, .061, .059);
  for (const u of [-room, room])
    k.iron.strut(f(u, y - .269, .018), f(u, y, .424), .038);
}
