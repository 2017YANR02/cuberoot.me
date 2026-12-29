import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { filmMotion } from '@/lib/video-tools/round/film-motion';
import { expect, test } from 'vitest';
import { manualReplay } from '@/lib/video-tools/round/manual';
import { filmCues, performanceTrack, simulated } from '@/lib/video-tools/round/simulation';
import { newClip, withScore, type Clip } from '@/lib/video-tools/round/project';

const clip = { ...newClip({ file: new File([], 'solve.mp4'), duration: 30, timeline: null }), score: '10', stop: 14 };

test('a 5×5 manual solve keeps inspection out of the clock and allocates missing times by turn count', async () => {
  const replay = await manualReplay({ event: '555', scramble: '', pickupTime: .3, putdownTime: .2,
    solution: "x // inspection\n3Rw U 2R // Centers (3.5)\n(Rw U')2 // Edges\nR2 F // Last" });
  const solve: Clip = { ...clip, replay };
  expect(simulated(solve)).toBe(true);
  const rows = filmCues(solve);
  expect(rows.map(row => row.start)).toEqual([4.3, 7.8, 11.8]);
  expect(rows.at(-1)?.end).toBeCloseTo(13.8);
  expect(performanceTrack(solve).turns.map(t => t.text)).toEqual(['3Rw', 'U', '2R', 'Rw', "U'", 'Rw', "U'", 'R2', 'F']);
  expect(filmCues(withScore(solve, '11.00'))[0].start).toBeCloseTo(3.3);
  expect(filmCues({ ...solve, stop: 15 })[0].start).toBeCloseTo(5.3);
});

test('manual playback validates a supplied scramble and refuses to drop broken notation or oversized layers', async () => {
  const input = { event: '444', scramble: "Rw U 2R", solution: "2R' U' Rw'" };
  expect((await manualReplay(input)).manual?.setup).toEqual(['Rw', 'U', '2R']);
  await expect(manualReplay({ ...input, solution: "U' Rw'" })).rejects.toThrow();
  await expect(manualReplay({ ...input, solution: "2R' nope U' Rw'" })).rejects.toThrow();
  await expect(manualReplay({ ...input, scramble: '', solution: '5Rw U' })).rejects.toThrow();
});

test('cross-stage cancellation brackets keep stage boundaries and distinguish wide and inner turns', async () => {
  const replay = await manualReplay({ event: '666', scramble: '',
    solution: "3r (R // Center (1.2)\nR) 3R (F U)2 // Edges" });
  expect(replay.manual?.stages.map(s => s.moves)).toEqual([['3Rw', 'R'], ['R', '3R', 'F', 'U', 'F', 'U']]);
});

test.each(['222', '333', '444', '555', '666', '777'])('the %s display engine lands solved even after a backward seek', async event => {
  const solution = event === '222' ? "x U F' R" : event === '333' ? "r U' M2 R F y" : "Rw U 2R 3Uw' F2 x L";
  const replay = await manualReplay({ event, scramble: '', solution });
  const cube = new Cube(Number(event[0]));
  const track = performanceTrack({ ...clip, replay });
  const driver = filmMotion(cube, replay, track);
  try {
    driver.draw(4);
    const initial = cube.serialize();
    expect(cube.complete).toBe(false);
    driver.draw(10);
    driver.draw(14);
    expect(cube.complete).toBe(true);
    driver.draw(4);
    expect(cube.serialize()).toBe(initial);
    driver.draw(14);
    expect(cube.complete).toBe(true);
  } finally { driver.dispose(); cube.dispose(); }
});
