import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { roof } from './space-shanghai-banks31-shiliupu-qianye-eaves';
import type { Hall } from './space-shanghai-banks31-shiliupu-qianye-kit';
import { backYard, frontHall, inner, qianyeWidth, rearHall, teaHall, wings }
  from './space-shanghai-banks31-shiliupu-qianye-plan';

// Gables follow the same cross-section as the pitched roof above. The
// outer plaster returns down to the masonry of the courtyard buildings.
function gable(k: Hall, f: Face, depth: number, eave: number, rise: number, foot: number) {
  const point = (i: number, sill: boolean) => f(depth * i / 8,
    sill ? foot : eave + rise * Math.pow(1 - Math.abs(i / 4), 1.594) - .041, 0);
  for (let j = -4; j < 4; j++) {
    k.white.quad(point(j, true), point(j + 1, true), point(j + 1, false), point(j, false));
    k.ridge.strut(point(j, false), point(j + 1, false), .094, 4);
  }
}

function span(k: Hall, centre: number, depth: number, eave: number, rise: number, rear: boolean) {
  const { wood, warm, ink } = k;
  const f = shift(k.f, 0, centre);
  const width = rear ? 17.98 : 11.575;
  roof(k, f, 19.714, depth, eave, rise);
  for (const s of [-1, 1]) {
    gable(k, shift(f, s * qianyeWidth, 0, -s * Math.PI / 2), depth, eave, rise, rear ? 4.494 : 4.156);
  }
  // Perimeter boards and purlins above the open rooms. The recessed
  // lights are aimed at the display walls either side of the aisle.
  box(f, wood, 0, eave - .188, 0, 18.968, .164, depth - .561);
  for (const s of [-1, 1]) {
    const a = rear ? 8.987 : inner;
    box(f, wood, s * (a + .087), eave - .409, 0, .199, .561, depth - .766);
    if (rear && s === -1) box(f, wood, 0, eave - .377, -4.203, 18.232, .534, .438);
    else if (rear || centre < -5 || s < 0) {
      const z = s * (rear ? 4.46 : centre < -5 ? 3.12 : 2.212);
      box(f, wood, 0, (eave + 3.883) / 2, z, width, eave - 3.883, .238);
      if (!rear && centre > -5) box(f, wood, 0, 3.78, z, 11.66, .336, .277);
    }
  }
  for (let j = -2; j <= 2; j++) {
    const z = (depth - 1.172) * j / 4;
    box(f, wood, 0, eave - .366, z, width + .348, .299, .216);
    for (const s of [-1, 1]) {
      const x = s * (width / 2 - .73);
      wood.strut(f(s * width / 2, eave - 1.203, z), f(x - .262 * s, eave - .37, z), .161, 5);
      box(f, ink, x, eave - .554, z, .183, .146, .218);
      box(f, warm, x, eave - .637, z, .128, .034, .149);
    }
  }
  for (let j = -4; j <= 4; j++) {
    box(f, ink, width * j / 9, eave - .277, 0, .071, .061, depth - .676);
  }
}

function clerestory(k: Hall) {
  const { wood, warm, ink, glass, mat } = k;
  const d = backYard - rearHall;
  const f = shift(k.f, 0, (backYard + rearHall) * .5);
  // Three bays, with a bamboo shade over the middle and two strips
  // of daylight along it. The trusses rest on the cross walls.
  for (const s of [-1, 1]) {
    box(f, wood, s * (inner - .082), 4.727, 0, .213, 1.17, d + .008);
    box(f, glass, s * 3.681, 5.362, 0, 4.233, .087, d + .126);
    for (let j = 0; j <= 6; j++) {
      box(f, ink, s * (1.658 + j * .661), 5.283, 0, .083, .233, d + .19);
    }
    const wall = shift(f, 0, d / 2 * s);
    box(wall, wood, 0, 4.62, 0, 11.754, 1.406, .213);
    box(wall, warm, 0, 4.311, -s * .147, 10.739, .051, .089);
    for (let j = -16; j <= 16; j++) {
      box(wall, mat, j * .331, 4.758, -s * .124, .12, .367, .078);
    }
  }
  for (let j = -1; j <= 1; j++) box(f, ink, 0, 5.185, d * j / 2, 11.821, .24, .163);
  box(f, mat, 0, 5.312, 0, 3.295, .108, d + .184);
  for (let j = -18; j <= 18; j++) box(f, wood, 0, 5.238, j * d / 38, 3.151, .049, .022);
}

export function halls(k: Hall) {
  wings.forEach(p => k.room(p));
  span(k, frontHall / 2 - .508, 6.201, 4.459, 1.323, false);
  span(k, (teaHall + backYard) / 2, 7.142, 4.481, 1.477, false);
  span(k, -26.747, 10.193, 4.982, 2.162, true);
  for (const s of [-1, 1]) {
    const f = shift(k.f, s * (qianyeWidth + inner) / 2, (frontHall + rearHall) / 2, Math.PI / 2);
    roof(k, f, 17.552, 4.567, 4.207, .892);
    box(f, k.wood, 0, 4.108, 0, 17.53, .148, 4.26);
  }
  box(k.f, k.ridge, 0, 4.604, -30.94, 18.986, .292, .417);
  box(k.f, k.grey, 0, .193, -31.188, 19.116, .658, .135);
  clerestory(k);
}
