import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { Vec3 } from './space-state';
import {
  belt, block, curvedFront, front, length, lettering, localFace, onFace,
  panel, planPoint, ribbon, roundedPlan, scaled, wall, wordmark, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { airHandler } from './space-shanghai-roofs';
import { plantMaterial, tree } from './space-shanghai-planting';
import { path, pavedLot, paving } from './space-shanghai-plaza';
import labels from './space-shanghai-inscriptions.json';

export function mirae(lots: Lot, material: MaterialFactory, font: Font, roads: ShanghaiRoad[]) {
  const datum: Point = [-327.6922, 1796.62];
  const { g, outline, finish, group } = block('Mirae Asset Tower', datum, lots, material);
  const glazing = curtain(finish('insulated green glass', 0x55918a, .51, .2, .001), 'mirae');
  const crown = curtain(finish('fritted crown', 0x63998e, .44, .26, .001), 'miraetop');
  const upper = curtain(finish('club glazing', 0x345c66, .48, .19, .001), 'screen');
  const entrance = curtain(finish('lobby glass', 0x35636c, .44, .18, .001), 'foyer');
  const wave = curtain(finish('podium glass', 0x99b2bb, .55, .23, .001), 'wave');
  const rail = finish('polished stainless', 0xc9dedd, .71, .25, .083);
  const frame = finish('spandrel covers', 0x76a3a1, .41, .37, .058);
  const dark = finish('shadow channels', 0x1a363e, .31, .41, .03);
  const louvre = finish('aluminium', 0x738a8c, .39, .48, .057);
  const white = finish('sign faces', 0xfafaf3, .16, .35, 1.14);
  const accent = finish('sign accent', 0xff913a, .19, .32, 1.16);
  const light = finish('warm soffits', 0xffdca9, .16, .31, .96);
  const stone = finish('limestone', 0xbdb5aa, .05, .75, .081);
  const planting = finish('roof and planter beds', 0x4b6b42, .015, .75, .069);
  const bark = finish('bark', 0x4b3928, .02, .85, .041);
  const leaves = plantMaterial(finish('branch sprays', 0xffffff, 0, .81, .014));
  const driveway = finish('basalt drive', 0x464a47, .019, .79, .046);
  const deck = finish('gravel roof', 0x797e7b, .035, .83, .048);
  // A superellipse fit to the 23 survey-map vertices. Keep the maximum
  // width along the two local axes while softening the corner transitions.
  const site = localFace(0, 0, -15.27575 * Math.PI / 180);
  const bays = 104;
  const ring = roundedPlan(site, 22.43445, 23.03968, 4.14834, bays);
  // Thin sheets at each slab do not need the thousands of hidden caps of
  // individual strips. Store metre UVs on the continuous external face.
  function band(y: number, h: number, out: number, m: THREE.Material, plan = ring) {
    wall(g, scaled(plan, 1 + out / 23), y - h / 2, y + h / 2, m);
  }
  wall(g, ring, 26.7, 141.5, glazing);
  for (let j = 0; j <= 28; j++) {
    const y = 26.7 + j * 4.1;
    band(y, .325, .123, frame);
    band(y + .125, .079, .17, rail);
  }
  // Two distinctive dotted rows visible on the river elevation. The
  // heights are photo estimates, independent of nominal storey counts.
  for (const y of [57.45, 123.05]) {
    band(y, 2.48, .138, dark);
    for (const h of [y - 1.21, y + 1.21]) band(h, .18, .243, frame);
    for (let j = 0; j < bays; j += 2) {
      const face = front(ring[j], ring[(j+1) % bays]);
      onFace(g, face, new THREE.CylinderGeometry(.645,.645,.184,16).rotateX(Math.PI/2).translate(0,y,.24), rail);
      onFace(g, face, new THREE.CylinderGeometry(.529,.529,.063,16).rotateX(Math.PI/2).translate(0,y,.358), louvre);
      for (let k = -1; k <= 1; k++) panel(g, face, [.913, .061, .095], [0,y+.226*k,.404], rail);
    }
  }
  wall(g, ring, 141.5, 161.9, upper);
  wall(g, ring, 161.9, 179.56, crown);
  for (const y of [141.76, 146.6, 151.7, 161.9]) {
    band(y, .96, .134, frame);
    band(y + .47, .144, .169, rail);
  }
  // Green spandrel glass covers the mechanical level. Backing and
  // tangent blades are separate, preserving the narrow highlight at dusk.
  band(144.37,4.06,.056,frame);
  for (let k = 0; k < 11; k++) band(142.6 + k*.331,.046,.17,louvre);
  for (let i = 0; i < bays; i++) {
    const a = ring[(i+bays-1)%bays], b = ring[(i+1)%bays];
    const face = localFace(...ring[i], Math.atan2(a[1]-b[1],a[0]-b[0]));
    panel(g, face, [.067, 152.93, .24], [0, 103.165, .16], rail);
    panel(g, face, [.104, 17.52, .38], [0, 170.86, .09], frame);
    if (i % 2 === 0) panel(g, face, [.058, 17.36, .087], [0, 170.86, .315], light);
  }
  // The aerial and river photos show the English mark on opposite faces
  // and Chinese lettering over the pavilion and facing the Grand Tower.
  for (const index of [0, bays/2]) {
    const face = curvedFront(ring,index);
    wordmark(g, face, font, labels.miraeEnglish, [-.82,170.61,.714], 30.5, 3.19, white,
      { slant: .158, depth: .24, spacing: .052, weight: .024 });
    const swoosh = new THREE.Shape();
    swoosh.moveTo(13.84,171.87); swoosh.quadraticCurveTo(16.47,172.51,17.22,175.29);
    swoosh.lineTo(17.45,173.29); swoosh.quadraticCurveTo(16.28,171.94,13.84,171.87);
    swoosh.closePath();
    onFace(g, face, new THREE.ExtrudeGeometry(swoosh, { depth: .21, bevelEnabled: false, curveSegments: 8 }).translate(0,0,.74), accent);
  }
  for (const index of [26,78]) {
    lettering(g, curvedFront(ring,index), font, labels.mirae, [0,170.61,.68], 22.4, 4.26, white, .24);
  }
  // Silver crown rim, green ring around a raised mechanical court and
  // two rows of roof-mounted units visible from the observatories.
  g.extrude({ points: ring }, 176.3, .3, deck);
  wall(g, scaled(ring,.958).reverse(), 176.56, 179.55, frame);
  g.extrude({ points: scaled(ring,.925) }, 176.59, .23, planting);
  const rim = scaled(ring,.968);
  const circle = (plan: Plan, h: number): Vec3[] => [...plan,plan[0]].map(([x,z]) => [x,h,z]);
  ribbon(g, circle(ring,179.85), circle(rim,179.85), rail);
  band(179.44,1.12,.09,rail);
  band(179.16,.14,.146,light);
  panel(g, site, [23.5,.54,21.14], [0,177.03,0], stone);
  for (const i of [-1,1]) {
    panel(g, site, [22,.61,.31], [0,177.43,i*10.21], louvre);
    for (let j = -1; j <= 1; j++) airHandler(g, site, j*6.59, 177.34, i*5.77, 5.74, 1.74, 5.16, louvre, dark);
  }
  panel(g, site, [17.42,2.12,3.1], [0,178.37,0], rail);
  for (let i = -2; i <= 2; i++) panel(g, site, [2.65,.28,2.42], [3.14*i,179.51,0], frame);
  const pavement = paving(finish);
  // The paved court stays five centimetres under the existing OSM drives.
  // Its south edge follows the garden rather than paving over the lawn.
  const boundary: Plan = [[-49.6,-22.4],[-36.1,4.6],[-2.13,61.56],[-1.1,58],[9.1,52.8],
    [15.8,45.2],[28.3,37.7],[42.2,40.6],[51,38.3],[61.4,33.3],[68.72,29.91],
    [55.3,-2.93],[45.91,-46.88],[34.41,-62.48]];
  const east = curvedFront(ring,0);
  const straight = localFace(...planPoint(east,0,0), -15.27575 * Math.PI / 180 - Math.PI / 2);
  pavedLot(g, boundary, pavement, -.055, straight);
  // Three levels of double-height glazing and a recessed transition into
  // the regular office bays. A curved silver roof shelters the entrance.
  const base = scaled(ring,.892);
  g.extrude({ points: scaled(ring,1.01) }, -.08, .47, stone);
  wall(g, base, .37, 23.1, entrance);
  for (const y of [7.61, 15.18, 22.7]) {
    band(y,.33,.16,rail,base);
    band(y-.31,.17,.08,louvre,base);
  }
  g.extrude({ points: ring }, 22.76, .63, rail);
  wall(g, ring, 23.39, 26.7, dark);
  for (let k = 0; k < 12; k++) band(23.46 + .26*k,.097,.128,frame);
  for (let i = 0; i < bays; i++) {
    const [x,z] = base[i];
    if (i % 4) {
      g.add(new THREE.CylinderGeometry(.067,.067,22.56,6), rail, [x*1.004,11.62,z*1.004]);
    } else {
      g.add(new THREE.CylinderGeometry(.34,.46,22.71,12), rail, [x*1.058,11.61,z*1.058]);
      g.add(new THREE.CylinderGeometry(.6,.63,.58,12), dark, [x*1.058,.62,z*1.058]);
    }
  }
  const skin = curvedFront(base,0);
  const arc = (d: number, span = 19): Plan =>
    Array.from({length:33}, (_,i) => planPoint(skin, span*(1-i/16), d));
  const porch = [...arc(6.41), ...arc(-.55).reverse()];
  g.extrude({ points: porch },5.82,.43,rail);
  g.extrude({ points: porch },5.77,.064,dark);
  for (let i = -8; i <= 8; i++) {
    const s = i * 2.18;
    g.beam(skin(s,5.67,0), skin(s,5.67,6.39), .126, rail, .26);
    for (const d of [1.48, 5.21]) g.add(new THREE.CylinderGeometry(.147,.147,.057,10), light, skin(s,5.715,d));
    if (i % 3 === 0 && i !== 0) g.beam(skin(s,5.79,5.58), skin(s,9.46,.12), .103, rail);
  }
  for (const h of [5.87,6.21]) {
    const path = arc(6.45);
    wall(g, path, h-.046, h+.046, light, undefined, false);
  }
  const platform = [...arc(5.4,16.1), ...arc(1.75,16.1).reverse()];
  g.extrude({ points: platform }, -.08,.46,stone);
  for (let i = 0; i < 3; i++) {
    const step = [...arc(5.88+i*.442, 14.35), ...arc(5.39+i*.442,14.35).reverse()];
    g.extrude({ points: step },-.08,.35-i*.11,stone);
  }
  for (const sign of [-1,1]) {
    const x = 4.67*sign;
    // The door glass returns the same city reflection as the lobby wall.
    wall(g, [planPoint(skin,x+3.34,.39),planPoint(skin,x-3.34,.39)], .38,4.58,entrance,undefined,false);
    for (const y of [.57,3.33]) panel(g, skin, [6.74,.117,.19], [x,y,.45], rail);
    for (let k = -2; k <= 2; k++) {
      panel(g, skin, [.137,4.16,.21], [x+k*1.62,2.48,.47], rail);
      if (k < 2) panel(g, skin, [.064,1.37,.19], [x+k*1.62+.27,2.02,.66], rail);
    }
    panel(g, skin, [7.12,.31,1.23], [x,4.67,.38], rail);
    panel(g, skin, [6.34,.073,.26], [x,4.48,.75], light);
  }
  panel(g, skin, [11.33,1.062,.21], [0,5.19,6.2], dark);
  panel(g, skin, [11.38,.067,.29], [0,4.68,6.2], rail);
  lettering(g, skin, font, labels.miraeTower, [0,5.19,6.39], 8.4,.69,white,.094);
  for (const sign of [-1,1]) {
    for (let i=0;i<4;i++) {
      const u = sign * (9.52 + i*1.18);
      g.add(new THREE.CylinderGeometry(.113,.141,.86,10), rail, skin(u,.81,4.94));
      g.add(new THREE.CylinderGeometry(.118,.118,.089,10), light, skin(u,1.07,4.94));
    }
  }
  // The east porte-cochère is centred on the mapped circular drive. The
  // curb and stone basin are separate from the moving street traffic.
  const drive = roads.find(r => r.id === 964446759);
  if (drive) {
    const points = drive.points.slice(0,-1);
    const x = points.reduce((sum,p) => sum+p[0],0)/points.length-datum[0];
    const z = points.reduce((sum,p) => sum+p[1],0)/points.length-datum[1];
    const ringPath: Plan = points.map(([px,pz]) => [px-datum[0],pz-datum[1]]);
    path(g, ringPath, 4.46,.055,driveway,{ closed: true });
    g.add(new THREE.TorusGeometry(6.61,.089,6,64).rotateX(Math.PI/2), stone, [x,.096,z]);
    // Short roadside markers stop before the three radial driveways.
    for (let k=0;k<60;k++) {
      const face = localFace(x,z,2*Math.PI*k/60);
      const [px,,pz] = face(0,0,10.55);
      if (px>x+7.3 && Math.abs(pz-z+2.6)<3.2 || pz>z+8 && Math.abs(px-x-3.5)<3.2 ||
          pz<z-8 && Math.abs(px-x+1.44)<3) continue;
      panel(g, face, [1.073,.078,.19], [0,.074,10.92], stone);
    }
    const paving = (r: number, bottom: number, h: number, m: THREE.Material) => {
      g.add(new THREE.CylinderGeometry(r, r, h, 52), m, [x,bottom+h/2,z]);
    };
    paving(6.34,-.13,.39,stone);
    paving(6.11,.26,.26,dark);
    paving(5.89,.52,.089,rail);
    paving(5.46,.609,.061,finish('reflecting basin',0x154352,.6,.12,.13));
    g.add(new THREE.TorusGeometry(5.29,.063,6,58).rotateX(Math.PI / 2), light, [x,.688,z]);
    for (let i = 0; i < 21; i++) {
      const theta = i*2*Math.PI/21;
      g.add(new THREE.CylinderGeometry(.084,.11,.113,8),rail,[x+4.04*Math.cos(theta),.727,z+4.04*Math.sin(theta)]);
    }
  }

  // The southern pavilion follows the varying radii of the mapped wave.
  // The line shared with the tower is a chord set just clear of the lobby.
  const raw = outline(164968798);
  const open = [raw[27], ...raw.slice(0,23)];
  const spline = new THREE.CatmullRomCurve3(open.map(([x,z])=>new THREE.Vector3(x,0,z)),false);
  const count = Math.round(spline.getLength() / 1.39);
  const outer: Plan = spline.getSpacedPoints(count).map(p => [p.x,p.z]);
  const inner = raw.slice(23,27);
  const outlineWave = [...outer, ...inner];
  g.extrude({ points: outlineWave },-.12,.44,stone);
  wall(g, outlineWave,.32,22.72,wave);
  for (const y of [7.71,15.19,22.77]) {
    belt(g, outlineWave, y, .34, .46, rail);
    belt(g, outlineWave, y+.28, .19, .32, louvre);
  }
  let station=0;
  for (let i = 0; i < count; i++) {
    const [x,z] = outer[i];
    g.add(new THREE.CylinderGeometry(.077,.077,22.66,8), rail, [x,11.54,z]);
    const face = front(outer[i],outer[i+1]);
    const span = length(outer[i],outer[i+1]);
    for (let level = 0; level < 3; level++) {
      const y = 1.32 + 7.48*level;
      for (const h of [y, y+5.51]) panel(g, face, [span,.117,.21], [0,h,.041], louvre);
      if (i % 2 === 0) panel(g,face,[.071,6.65,.145],[0,y+2.71,.089],rail);
    }
    if (station > 9 && station < 27) {
      panel(g, face, [span+.02,.31,2.55], [0,4.68,1.12], rail);
      panel(g, face, [span+.02,.068,.134], [0,4.49,2.08], light);
    }
    station+=span;
  }
  g.extrude({ points: outlineWave },22.73,.27,deck);
  // Light wells on the two lobes and two enclosed links across the reveal.
  for (const [u,d,r] of [[-5.14,36.7,5.11],[23.28,35.34,3.41]]) {
    g.add(new THREE.CylinderGeometry(r,r,.39,32),rail,site(u,23.18,d));
    g.add(new THREE.CylinderGeometry(r-.18,r-.18,.22,32),louvre,site(u,23.44,d));
    for (let j = -3; j <= 3; j++) {
      const dx = r*j/4, half = Math.sqrt(r*r-dx*dx);
      panel(g,site,[.125,.13,half*2],[u+dx,23.579,d],rail);
    }
  }
  for (const y of [7.57,15.05]) {
    panel(g,site,[9.82,.4,4.4],[.57,y,21.85],dark);
    for (const x of [-4.32,5.46]) panel(g,site,[.17,4.2,4.1],[x,y+2.3,21.82],louvre);
    panel(g,site,[10.13,.17,4.46],[.57,y+4.39,21.81],rail);
  }
  airHandler(g,site,5.91,23.06,30.17,8.4,1.91,4.33,louvre,dark);
  // The southern garden boundary comes from way/965081057. Leave a
  // break in the tree line where the wave pavilion opens onto the paths.
  const garden: Plan = [[28.3,37.7],[23.2,39],[18.9,42],[15.8,45.2],[13.4,48.7],[11.5,50.9],
    [9.1,52.8],[-1.1,58],[11.9,82.8],[13.8,84.3],[15.8,85.4],[18.5,85.2],[21,84.5],
    [59.4,58.6],[48.6,38.3],[44.1,40.3],[39.4,40.6],[33.6,38.3]];
  g.extrude({ points: garden },-.27,.48,stone);
  g.extrude({ points: scaled(garden,.987,[24,58]) },.2,.075,planting);
  path(g, [[3.3,56],[10.19,56.42],[22.59,64.24],[30.75,63.02],[35.44,55.31],[44.97,45.83],
    [50.27,43.19]], 2.16,.30,pavement,{curb:stone,rail:.046});
  path(g, [[16.44,85.14],[17.91,74.77],[22.59,64.24],[20.94,53.1],[23.2,39]],
    1.86,.323,pavement);
  for (const [x,z,h] of [[7,61,6.8],[10.9,67,9.4],[14.33,78,7.3],[20.51,80,6.6],[25.54,74.04,9.7],
    [30.81,72,7.24],[35.19,67.43,9.96],[40.27,62,7.2],[43.59,63.11,7.7],[51.4,60.7,8.6],
    [53.1,55.44,7.9],[48.15,50.19,4.61],[41.74,42.78,5.14],[30.04,52.92,5.81],[26.6,50.1,4.81],
    [25,46,3.47],[16.34,51.37,4.1],[15.04,54.1,4.5],[18.57,47.98,3.46],[26.6,58.9,3.14]]) {
    tree(g,[x,.27,z],h,.365*h,bark,leaves);
  }
  for (const [x,z,h] of [[40.6,15,6.1],[37,7,5.4],[45.3,27,5.8],[33,2.8,3.66],[40.9,-27,4.93],
    [26,-26.6,5.21],[28.89,12.77,3.53],[18.7,-34,7.25],[-25,13,6.1],[-26.9,7.4,5.58]]) {
    g.add(new THREE.CylinderGeometry(1.62,1.51,.44,18),stone,[x,.168,z]);
    g.add(new THREE.CylinderGeometry(1.46,1.46,.084,18),planting,[x,.422,z]);
    tree(g,[x,.46,z],h,h*.325,bark,leaves);
  }
  return group();
}
