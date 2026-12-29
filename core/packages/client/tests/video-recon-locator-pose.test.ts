import { expect, it } from 'vitest';
import { locatePuzzle, locatePuzzleCandidates } from '@/lib/video-recon/multi/locator-model';
import { cubeMoment, recoverCubeBasis } from '@/lib/video-recon/multi/locator-orientation';
import { cubePoseVariants, estimateCubePose, nearestCubePose } from '@/lib/video-recon/multi/locator-pose';
import { cross, dot, normalize, project, rotate, type CameraPose } from '@/lib/video-recon/multi/projection';
import { fitCubePoints, type PointConstraint } from '@/lib/video-recon/multi/locator-refine-fit';
import { refineCubePose } from '@/lib/video-recon/multi/locator-refine';

it('keeps all 24 proper rotations equivalent through face ties and near frontal views', () => {
  for (const tilt of [0, .0001, .999, 1, 1.001, 3]) {
    const toward = normalize([tilt, tilt, 1]);
    const right = rotate(normalize(cross([0, 1, 0], toward)), toward, .77);
    const pose: CameraPose = {x: 30, y: 40, scale: 15, perspective: .03, right, up: cross(toward, right), toward};
    const all = cubePoseVariants(pose);
    expect(new Set(all.map(p => JSON.stringify(p.right) + JSON.stringify(p.up))).size).toBe(24);
    const coefficients = cubeMoment(pose);
    const predicted = {...pose, ...recoverCubeBasis(coefficients)};
    for (const sample of all) {
      expect(dot(cross(sample.right, sample.up), sample.toward)).toBeCloseTo(1, 6);
      const match = nearestCubePose(predicted, sample);
      expect(dot(sample.right, match.right) + dot(sample.up, match.up) + dot(sample.toward, match.toward)).toBeCloseTo(3, 6);
    }
  }
});

it('maps a single small face through both letterbox directions and clears the previous response', () => {
  const palette = [[235,46,28],[4,80,200],[255,245,18],[41,203,61],[255,148,14],[244,244,244]];
  for (const [width, height, cx, cy] of [[321,181,245,63], [181,321,63,245]]) {
    const data = new Uint8ClampedArray(width * height * 4).fill(50);
    for (let i = 3; i < data.length; i += 4) data[i] = 255;
    function draw(u: number, v: number) {
      for (let y = 0; y < 72; y++) for (let x = 0; x < 72; x++) {
        const color = palette[(Math.floor(x / 24) + 2 * Math.floor(y / 24)) % 6];
        data.set(x % 24 < 2 || y % 24 < 2 ? [12,12,12] : color, 4 * ((v - 36 + y) * width + u - 36 + x));
      }
    }
    draw(cx, cy);
    const frame = {width, height, time: 0, data};
    const roi = locatePuzzle(frame)!;
    expect(Math.hypot(roi.x - cx, roi.y - cy)).toBeLessThan(12);
    const pose = estimateCubePose(frame, roi)!;
    expect(Math.hypot(pose.x - cx, pose.y - cy)).toBeLessThan(8);
    expect(Math.max(...pose.toward.map(Math.abs))).toBeGreaterThan(.94);
    if (width > height) {
      draw(65, 115);
      const choices = locatePuzzleCandidates(frame, 2);
      expect(choices[0]).toEqual(locatePuzzle(frame));
      expect(choices.some(p => Math.hypot(p.x - 65, p.y - 115) < 12)).toBe(true);
      expect(choices.some(p => Math.hypot(p.x - cx, p.y - cy) < 12)).toBe(true);
    }
    data.fill(128);
    expect(locatePuzzle(frame)).toBeUndefined();
  }
});

it('fits a perspective camera without changing cube axes when some corners are missing', () => {
  const toward = normalize([-.38,.47,.78]);
  const right = rotate(normalize(cross([0,1,0],toward)),toward,-.42);
  const camera:CameraPose = {x:271,y:104,scale:36,perspective:.074,right,up:cross(toward,right),toward};
  const points:PointConstraint[] = [];
  for (const x of [-1.5,1.5]) for (const y of [-1.5,1.5]) for (const z of [-1.5,1.5]) {
    if (x > 0 && y < 0) continue;
    const [u,v] = project(camera,[x,y,z]);
    points.push({world:[x,y,z],x:u,y:v,weight:1});
  }
  const axis = normalize([.66,.13,-.5]);
  const initial = {...camera, x:264, y:109, scale:38, perspective:.04,
    right:rotate(right,axis,.15),up:rotate(camera.up,axis,.15),toward:rotate(toward,axis,.15)};
  expect(fitCubePoints(initial,points.slice(0,3))).toBeUndefined();
  const fitted = fitCubePoints(initial,points,6)!;
  expect(Math.hypot(fitted.x-camera.x,fitted.y-camera.y)).toBeLessThan(.02);
  expect(Math.abs(fitted.perspective-camera.perspective)).toBeLessThan(.001);
  expect(dot(fitted.toward,toward)).toBeGreaterThan(.99999);
  expect(dot(fitted.right,right)).toBeGreaterThan(.99999);
});

it('uses the projected local grid to reduce a translation and drops a blank frame', () => {
  const prior:CameraPose = {
    x:101,y:108,scale:34,perspective:0,right:[1,0,0],up:[0,1,0],toward:[0,0,1],
  };
  const palette = [[241,55,34],[15,82,215],[255,248,15],[49,201,82],[253,128,30],[235,236,231]];
  const data = new Uint8ClampedArray(208*208*4).fill(66);
  const frame = {width:208,height:208,time:0,data};
  for (const order of [4,5,6,7]) {
    for (let y=0; y<100; y++) for (let x=0; x<100; x++) {
      const u=x*order/100, v=y*order/100;
      const color = u%1 < .07 || v%1 < .07 ? [12,12,12] : palette[(Math.floor(u)*2+Math.floor(v))%6];
      data.set(color, ((54+y)*208+54+x)*4);
    }
    for (const mode of ['initial','tracking'] as const) {
      const pose = refineCubePose(frame,order,prior,mode)!;
      expect(Math.hypot(pose.x-104,pose.y-104)).toBeLessThan(4);
      expect(pose.confidence).toBeGreaterThan(.5);
    }
  }
  expect(refineCubePose(frame,3,prior)).toBeUndefined();
  for (const value of [0,128,255]) {
    data.fill(value);
    expect(refineCubePose(frame,5,prior)).toBeUndefined();
  }
});
