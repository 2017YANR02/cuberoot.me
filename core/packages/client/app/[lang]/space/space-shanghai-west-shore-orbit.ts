import { ExtrudeGeometry, Shape } from 'three';
import { block, front, onFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { G, axis, pi, skirt, survey } from './space-shanghai-west-orbit-kit';
import { firstCornice } from './space-shanghai-west-orbit-steps';

// Aalborg White, Heatherwick Studio, Orbit street and side views, pp. 05–06.
// https://www.aalborgwhite.com/sites/default/files/documents/2026-04/Heatherwick_Studio_x_Aalborg_White_landmarks.pdf#page=6
// The river entrance sits beneath the low landing. Scale the flared bronze
// returns and the split fascia from the model's 3.28 m door and 8.62 m brim.
export const westShoreOrbit: ShanghaiSite = {
  key: 'westShoreOrbit',
  ways: [],
  requires: [1376876640],
  build(lots, material) {
    const { g, finish, group } = block('West Bund Orbit river portal returns', survey, lots, material);
    const bronze = finish('brushed bronze haunches', 0x65554a, .54, .36, .059);
    const seam = new Members(g, finish('fascia shadow joint', 0x292323, .42, .42, .024));
    // After orbitKit's quarter turn the east chord faces world +X.
    const azimuth = pi / 2, radius = skirt(azimuth);
    const face = front(axis(-.06, radius), axis(.06, radius));
    const head = G + 3.28, top = firstCornice(azimuth) - 1.4;

    // Fill behind the existing round lower rib. Above the canopy the web
    // sweeps back into the vertical mullion, meeting the first-flight soffit.
    const web = new Shape();
    // The outer glass at the next fold reaches -0.203 m. Keep even the
    // back bevel ahead of it, within the depth of the bronze support.
    const back = -.173;
    web.moveTo(back, head - .797);
    web.lineTo(-.114, head - .797);
    web.bezierCurveTo(-.114, head - .29, .18, head + .036, .684, head + .036);
    web.lineTo(.684, head + .221);
    web.bezierCurveTo(.19, head + .221, -.016, head + .69, -.016, top);
    web.lineTo(back, top);
    web.closePath();

    // The other branch runs tangentially along the glass, out past the
    // ends of the brim. Its taper follows the receding sawtooth lights.
    const wing = new Shape();
    wing.moveTo(-.014, head - 1.014);
    wing.lineTo(.075, head - 1.014);
    wing.bezierCurveTo(.075, head - .33, .423, head - .052, 1.026, head - .052);
    wing.lineTo(1.404, head - .052);
    wing.lineTo(1.404, head + .267);
    wing.lineTo(1.064, head + .267);
    // Return the wing into the web below the soffit so only the web
    // carries a horizontal end face at the bearing.
    const shoulder = top - .046;
    wing.bezierCurveTo(.408, head + .267, .061, head + .69, .061, shoulder);
    wing.lineTo(-.014, shoulder);
    wing.closePath();

    function casting(shape: Shape, depth: number, place: Face) {
      const part = new ExtrudeGeometry(shape, {
        depth, curveSegments: 6, bevelSegments: 1, bevelSize: .014, bevelThickness: .014,
      }).translate(0, 0, -depth / 2);
      onFace(g, place, part, bronze);
    }
    for (const side of [-1, 1]) {
      const post = side * 3.13;
      casting(web, .148, (out, y, v = 0) => face(post - v, y, out));
      casting(wing, .118, (x, y, v = 0) => face(post + side * x, y, -.089 - .24 * x + side * v));
    }

    // Follow all 25 original chords so the reveal never sinks behind a
    // straight section of the cladding near the tightly rounded ends.
    const lip = (i: number, dy: number, offset: number) => {
      const t = pi * i / 25;
      return face((4.31 + offset) * Math.cos(t), head + dy,
        2.37 * Math.sin(t) ** .72 - .487 + offset * Math.sin(t));
    };
    for (let i = 0; i < 25; i++) {
      const a = lip(i, .122, .014), b = lip(i, .153, .014);
      const c = lip(i + 1, .153, .014), d = lip(i + 1, .122, .014);
      seam.quad(a, b, c, d);
      seam.quad(a, d, lip(i + 1, .122, -.004), lip(i, .122, -.004));
      seam.quad(b, lip(i, .153, -.004), lip(i + 1, .153, -.004), c);
    }
    seam.flush();
    return group();
  },
};
