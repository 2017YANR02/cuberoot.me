import * as THREE from 'three';
import type { Studio } from './space-bund-regent-interiors-kit';
import { parkWindows, swfcDepth, swfcYaw } from './space-shanghai-swfc-suite-windows';

// In the tower's bridge frame X increases toward the NE and +Z leads in
// from the Huangpu. The window position follows the three tower chords,
// including their changing rake. The lower datum is the timber gallery.
const { courses, side } = parkWindows.lobby;
export const floor = courses[0] + .5;
export const front = side * swfcDepth(courses[0]);
export const carpet = .336;
export const ceiling = 4.57;
export const foyer = 3.87;
export const originY = 5.13, originZ = 10.25;
export const cos = Math.cos(swfcYaw), sin = Math.sin(swfcYaw);

export function windowZ(y: number) {
  const h = y + floor;
  const i = h < courses[1] ? 0 : h < courses[2] ? 1 : 2;
  const a = courses[i], b = courses[i + 1];
  const t = (h - a) / (b - a);
  return side * (swfcDepth(a) * (1 - t) + swfcDepth(b) * t) - front;
}

export function bounce(k: Studio, x: number, y: number, z: number, power: number) {
  k.sources.push({ x: x*cos + z*sin, y: originY + y, z: originZ - x*sin + z*cos, power });
}

// A plinth, panel edge or small fitting needs no concealed tessellation.
// Only the visible room surfaces get a denser grid for contact shading.
export function trim(k: Studio, m: THREE.Material, x: number, y: number, z: number,
  w: number, h: number, d: number, tilt = 0, roll = 0) {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (tilt) geo.rotateX(tilt);
  if (roll) geo.rotateZ(roll);
  k.add(m, geo, x, y, z);
}

export function deck(k: Studio, m: THREE.Material, x: number, y: number, z0: number, z1: number,
  w: number, up = true, pitch = .26) {
  const d = z1 - z0;
  const plane = new THREE.PlaneGeometry(w, d, Math.ceil(w / pitch), Math.ceil(d / pitch));
  k.add(m, plane.rotateX((up ? -1 : 1) * Math.PI / 2), x, y, (z1 + z0) / 2);
}

// The active pin in each twin recessed light is 10 mm below the bezel.
export function spots(k: Studio, x: number, y: number, z: number) {
  trim(k, k.m.smoke, x, y-.009, z, .26, .018, .115);
  for (const a of [-.063, .063]) k.disc(k.m.wick, x+a, y-.023, z, .034, .01, .034, 1, 8);
}

// Inset face in a fine double frame. +Z is the front of the panel.
export function panel(k: Studio, face: THREE.Material, x: number, y: number, z: number,
  width: number, height: number, edge = k.m.washed) {
  trim(k, face, x, y, z, width, height, .034);
  for (const s of [-1,1]) {
    trim(k, edge, x+s*width*.5, y, z+.019, .055, height+.052, .06);
    trim(k, edge, x, y+s*height*.5, z+.019, width-.055, .055, .061);
    trim(k, k.m.bronze, x+s*(width*.5-.036), y, z+.026, .009, height-.058, .02);
    trim(k, k.m.bronze, x, y+s*(height*.5-.036), z+.026, width-.085, .009, .02);
  }
}
