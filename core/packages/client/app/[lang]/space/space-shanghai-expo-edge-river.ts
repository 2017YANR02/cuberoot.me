import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { publicKit, type Gallery } from './space-shanghai-expo-axis-gallery';
import { grade, rect } from './space-shanghai-expo-axis-kit';
import type { Vec3 } from './space-state';

// The entrance photos show glazed bays alongside the open approach.
// https://touch.travel.qunar.com/comment/6088897
// https://go.ly.com/travels/401382.html
// Register the glazing shoes to riverPorch(), not the side bridges.
// The sill height follows the adjacent 115 mm cafe plinth. Gasket and
// drainage details are estimated from the 91 mm mullion section.
const z = -23.74;
const jambs = [3.89, 5.462, 6.992];

function sill({ m }: Gallery, hand: number, start: number, end: number) {
  // Return both ends into the jambs. The narrow bead touches the glass
  // while the apron falls towards the river, away from the shop floor.
  const left = start + .036, right = end - .036;
  const edge = (depth: number, h: number): [Vec3, Vec3] => [
    [hand * left, grade + h, z + depth], [hand * right, grade + h, z + depth],
  ];
  const profile = [
    edge(.061, -.005), edge(.061, .106), edge(.025, .115),
    edge(.014, .132), edge(-.014, .132), edge(-.025, .115),
    edge(-.078, .101), edge(-.078, .078), edge(-.065, .074),
    edge(-.065, .026), edge(-.058, .018), edge(-.058, -.005),
  ];
  for (let i = 1; i < profile.length; i++) {
    const [a, b] = profile[i - 1], [c, d] = profile[i];
    const surface = i >= 3 && i <= 5 ? m.ink : i > 9 ? m.metal : m.trim;
    if (hand > 0) surface.quad(a, b, d, c);
    else surface.quad(b, a, c, d);
  }
  // Hooded weeps sit beneath the sloping cap on the outside only.
  for (const x of [left + .198, right - .198]) {
    rect(m.metal, hand * x, grade + .051, z - .069, .095, .021, .014);
    rect(m.trim, hand * x, grade + .063, z - .075, .113, .008, .026);
  }
}

export const expoEdgeRiver: ShanghaiSite = {
  key: 'expoAxisRiverSills',
  ways: [],
  requires: [48759637],
  build(lots, material, font) {
    const site = publicKit('River Mall north glazing shoes', lots, material, font);
    const { m } = site;
    for (const hand of [-1, 1]) {
      for (let j = 0; j < jambs.length; j++) {
        const x = hand * jambs[j];
        // Keep the first collar flush with the existing opening. Higher
        // returns overlap the post, capping the ends of the sill extrusions.
        // The outer mullion is half recessed into the bronze surround.
        const outer = j === jambs.length - 1;
        const foot = x + hand * (outer ? -.041 : j === 0 ? .026 : 0);
        const width = outer ? .096 : .136;
        rect(m.metal, foot, grade + .033, z, width, .078, .184, 'top');
        rect(m.trim, foot, grade + .113, z, width - .007, .122, .174);
        rect(m.metal, foot, grade + .176, z, width - .012, .012, .153);
        if (j === 0) continue;
        const start = jambs[j - 1], end = jambs[j];
        sill(site, hand, start, end);
        for (const edge of [start + .049, end - .049]) {
          // Stop at the existing brass waist rail. No face over the glass.
          rect(m.ink, hand * edge, grade + .621, z, .018, .929, .035);
        }
      }
    }
    return site.group();
  },
};
