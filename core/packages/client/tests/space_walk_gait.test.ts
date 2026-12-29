import { expect, it } from 'vitest';
import { WalkGait } from '@/app/[lang]/space/space-walk-gait';

function walk(speed: number, hz: number, steady = false) {
  const gait = new WalkGait();
  gait.advance(0, 0, true, steady);
  let contacts = 0, peak = 0, continuous = true;
  for (let i = 1; i <= hz*10; i++) {
    const phase = gait.phase;
    gait.advance(1000*i/hz, speed/hz, true, steady);
    if (gait.contact) contacts++;
    continuous &&= gait.phase >= phase && gait.phase-phase < Math.PI/2;
    peak = Math.max(peak, Math.abs(gait.rise), Math.abs(gait.lateral), Math.abs(gait.roll), Math.abs(gait.pitch));
  }
  return { gait, contacts, continuous, peak };
}

it.each([[.03, 0], [.1, 2], [2.2, 21], [4.8, 30], [9.6, 33]])(
  'keeps contacts and head motion in sync across refresh rates at %s m/s', (speed, count) => {
    const reference = walk(speed, 20);
    expect(reference.contacts).toBe(count);
    if (!count) expect(reference.peak).toBe(0);
    for (const hz of [60, 120, 360]) {
      const { gait, contacts, continuous } = walk(speed, hz);
      expect(contacts).toBe(count);
      expect(continuous).toBe(true);
      expect(gait.phase).toBeCloseTo(reference.gait.phase, 9);
      expect(gait.swing).toBeCloseTo(reference.gait.swing, 9);
      expect(gait.rise).toBeCloseTo(reference.gait.rise, 9);
    }
  },
);

it('keeps footfalls under reduced motion and fully settles after stopping', () => {
  const still = walk(2.2, 60, true);
  expect(still.peak).toBe(0);
  expect(still.contacts).toBe(21);
  const { gait } = walk(2.2, 60);
  const phase = gait.phase;
  for (let i = 1; i <= 30; i++) gait.advance(10000 + i*1000/60, 0, true, false);
  expect(gait.phase).toBe(phase);
  expect(gait.settling).toBe(false);
  expect(gait.swing).toBe(0);
  expect(Math.abs(gait.rise)).toBe(0);
});

it('keeps airborne travel silent and gives the landing a full stride before the next footfall', () => {
  const gait = new WalkGait();
  gait.advance(0, 0, true, false);
  for (let i = 1; i <= 7; i++) gait.advance(i*1000/60, 2.2/60, true, false);
  const phase = gait.phase;
  for (let i = 8; i <= 54; i++) gait.advance(i*1000/60, 2.2/60, false, false);
  expect(gait.phase).toBe(phase);
  expect(Math.abs(gait.rise)).toBe(0);
  gait.advance(55*1000/60, 0, true, false);
  expect(gait.contact).toBe(false);
  let first = 0;
  for (let i = 1; i <= 30 && !first; i++) {
    gait.advance((55+i)*1000/60, 2.2/60, true, false);
    if (gait.contact) first = i;
  }
  expect(first).toBe(29);
});
