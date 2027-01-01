import {
  at, both, east, frame, main, wing, type HotelKit,
} from './space-shanghai-banks31-laobaidu-pudong-hotel-kit';
import { sheet } from './space-shanghai-residential';

function fan(k: HotelKit, u: number, z: number, y: number, r: number) {
  const { box, shade, silver, steel } = k, f = at(u, z);
  box(steel, f, 0, y, 0, r * 2.312, .972, r * 2.366);
  box(shade, f, 0, y + .968, 0, r * 2.251, .068, r * 2.212);
  for (let i = 0; i < 12; i++) {
    const p = (j: number, w: number) => f(r * w * Math.cos(j * Math.PI / 6), y + 1.053, r * w * Math.sin(j * Math.PI / 6));
    silver.quad(p(i, 1), p(i, .895), p(i + 1, .895), p(i + 1, 1));
    if (i % 2 === 0) steel.quad(p(i, .863), p(i, .091), p(i + 1, .107), p(i + 1, .702));
  }
  for (const s of both) for (let j = 0; j < 4; j++) {
    box(shade, f, 0, y + .167 + j * .179, s * r * 1.193, r * 2.1, .077, .043);
  }
}

function guard(k: HotelKit, x: number, z: number, w: number, d: number, y: number) {
  for (const s of both) {
    k.box(k.steel, frame, x, y, z + s * (d - .147) / 2, w, .544, .147);
    k.box(k.steel, frame, x + s * (w - .147) / 2, y, z, .147, .544, d - .294);
  }
}

export function plant(k: HotelKit) {
  const { box, slate, shade, silver, steel, glass } = k;
  guard(k, 8.932, 14.671, 17.812, 29.331, wing);
  guard(k, 32.746, 39.614, 32.946, 20.728, main);
  box(shade, frame, 8.462, wing, 13.944, 15.257, .097, 26.277);
  box(slate, frame, 7.718, wing, 6.644, 9.472, 3.162, 7.716);
  box(steel, frame, 7.718, wing + 3.159, 6.644, 9.711, .27, 7.921);
  for (let i = 0; i < 4; i++) {
    fan(k, 4.369 + 2.418 * i, 12.629, wing + .097, .956);
    fan(k, 27.442 + 3.724 * i, 34.384, main, 1.388);
  }
  for (let i = 0; i < 5; i++) {
    box(steel, frame, 7.785, wing + .884 + i * .328, 10.571, 8.448, .192, .219);
    box(steel, frame, 6.841 + i * .468, wing + .36, 17.225, .212, .221, 6.688);
  }
  box(slate, frame, 7.761, wing, 22.996, 9.758, 2.517, 5.327);
  box(steel, frame, 7.761, wing + 2.512, 22.996, 10.023, .231, 5.609);
  box(slate, frame, 21.566, main, 38.372, 8.632, 3.968, 14.398);
  box(steel, frame, 21.566, main + 3.968, 38.372, 8.853, .344, 14.676);
  for (const s of both) {
    const f = at(21.566 + s * 4.316, 38.372, s * east);
    sheet(shade, f, main + .593, main + 3.482, -5.819, 5.819, .018);
    for (let j = 0; j < 8; j++) box(steel, f, 0, main + .816 + j * .336, .117, 11.895, .117, .241);
  }
  box(steel, frame, 36.227, main, 43.713, 13.174, 1.378, 8.981);
  box(glass, frame, 36.227, main + 1.378, 43.713, 13.114, .184, 8.815);
  for (let i = 0; i <= 4; i++) box(silver, frame, 36.227, main + 1.432, 39.305 + 2.205 * i, 13.326, .548, .246);
  for (let i = 0; i <= 7; i++) box(silver, frame, 29.687 + 1.868 * i, main + 1.428, 43.713, .238, .559, 9.038);
  // The projecting metal lid sits on the glazed vertical spine.
  box(slate, frame, 42.471, main, 52.696, 6.682, 6.813, 7.629);
  box(silver, frame, 42.471, main + 6.813, 53.663, 8.179, .46, 10.862);
  box(steel, frame, 42.471, main + 7.273, 53.663, 8.233, .226, 10.916);
  box(shade, frame, 42.471, main + 7.499, 53.663, 7.972, .216, 10.562);
}
