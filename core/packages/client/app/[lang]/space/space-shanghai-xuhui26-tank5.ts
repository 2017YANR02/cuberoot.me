import { localFace } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { tankPlot } from './space-shanghai-xuhui26-tank';
import { parkGrade } from './space-xuhui-land';
import type { Plot } from './space-xuhui-plot';
import { drums, right, tankWays } from './space-xuhui-survey';

// OPEN's lawn elevation shows a light inner rail, a deep portal and a
// recessed, divided plinth under the cantilever. The photograph shows
// the stage open. Keep the host's closed shutter and its thirteen panels.
// https://www.openarch.com/sites/default/files/pdf/2019-12/2019_07_AJ.pdf#page=2
// https://www.openarch.com/sites/default/files/pdf/2019-08/2019_07_TA.pdf#page=3
// Frame and panel stations follow stage() in space-xuhui-entrances.
// Fold depths and the plinth divisions are visual estimates.
const five = drums[4];
const front = five.x + 20.22, bottom = 6.55, top = 16.67;
const at = localFace(front, five.z, -right);
type Fold = [finish: 'zinc' | 'chalk' | 'graphite', margin: number, depth: number];

function surround(p: Plot) {
  // Cap the high edge. At walking height keep all returns behind the
  // existing 52 mm face, clear of the person's approach from the lawn.
  p.box('zinc', ...at(0, top + .057, .013), 17.12, .154, .173, -right);
  p.box('graphite', ...at(0, top - .034, .049), 17.082, .047, .042, -right);
  const half = 7.825, low = bottom + .7, high = top - .7;
  const profile: Fold[] = [
    ['chalk', -.049, .045], ['zinc', -.069, .035], ['zinc', -.098, .035],
    ['graphite', -.098, -.011], ['graphite', .023, -.016],
  ];
  // Share mitred corners. Turn both edges into the host cladding.
  const corners = (d: number, v: number) => [
    at(-half - d, low - d, v), at(half + d, low - d, v),
    at(half + d, high + d, v), at(-half - d, high + d, v),
  ];
  let outer = corners(.026, .045);
  for (const [finish, margin, depth] of profile) {
    const inner = corners(margin, depth);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      p.quad(finish, outer[i], outer[j], inner[j], inner[i]);
    }
    outer = inner;
  }
}

function panelEdges(p: Plot) {
  const rail = bottom + 2.384;
  p.box('zinc', ...at(0, rail + .02, -.088), 15.442, .058, .184, -right);
  // Lap the skins on either side of each 8 mm joint below the coping.
  for (let j = 0; j < 12; j++) {
    const u = (j - 5.5) * 1.185;
    const fold = (y: number) => [at(u - .024, y, -.052), at(u - .009, y, -.028),
      at(u + .009, y, -.028), at(u + .024, y, -.052)];
    const a = fold(bottom + .734), b = fold(rail - .002);
    for (let i = 0; i < 3; i++) p.quad(i === 1 ? 'zinc' : 'chalk', a[i], a[i + 1], b[i + 1], b[i]);
  }
}

function plinth(p: Plot) {
  // Recess the dark apron behind the overhang and retain daylight at the
  // two corners. Lower each edge into the graded turf, clear of the path.
  const edge = (u: number, v: number) => [
    at(u, parkGrade(front + v, five.z - u) - .084, v), at(u, bottom + .016, v),
  ];
  const first = edge(-7.142, -1.85);
  let a = first;
  const turn = (finish: 'graphite' | 'zinc', u: number, v: number) => {
    const b = edge(u, v);
    p.quad(finish, a[0], b[0], b[1], a[1]);
    a = b;
  };
  for (let i = -5; i <= 5; i++) {
    const u = i * 1.42;
    turn('graphite', u - .042, -.59);
    turn('graphite', u - .031, -.552);
    turn('zinc', u + .031, -.552);
    turn('graphite', u + .042, -.59);
  }
  turn('graphite', 7.142, -1.85);
  p.quad('graphite', a[0], first[0], first[1], a[1]);
}

// OPEN's section through Tank 5 sets the west box on the gallery roof.
// Set the support back 4.6 m from the glazed end to fit the available
// slope between the existing coping and path. Keep the top joint recessed.
// https://www.openarch.com/sites/default/files/pdf/2019-12/2019_07_AJ.pdf#page=4
function westPlinth(p: Plot) {
  const x = five.x - 26.85 + 4.6;
  const foot = parkGrade(x, five.z) - .08;
  const shoulder = bottom - .16;
  p.box('zinc', x, (foot + shoulder) / 2, five.z, .152, shoulder - foot, 15.72);
  p.box('graphite', x + .028, bottom - .075, five.z, .112, .188, 15.68);
}

export const xuhuiFifthStage: ShanghaiSite = {
  key: 'xuhuiFifthStage', ways: [], requires: tankWays,
  build: tankPlot('TANK 5 lawn stage returns and plinth', [five.x, five.z], p => {
    surround(p);
    panelEdges(p);
    plinth(p);
    westPlinth(p);
  }),
};
