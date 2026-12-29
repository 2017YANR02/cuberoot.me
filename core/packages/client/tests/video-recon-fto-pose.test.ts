import { expect, it } from 'vitest';
import { ftoPoseVariants, nearestFtoPose, simulatorFrame, vertexFrame } from '@/lib/video-recon/multi/fto-pose-frame';
import { cubeMoment, recoverCubeBasis } from '@/lib/video-recon/multi/locator-orientation';
import { polyGeometry } from '@/lib/video-recon/multi/poly-geometry';
import { cross, dot, normalize, type CameraPose } from '@/lib/video-recon/multi/projection';

it('preserves the physical FTO sticker positions across all 24 camera representatives', () => {
  const right = normalize([.2, -.4, .8]);
  const up = normalize(cross([.33, .2, .7], right));
  const camera = { right, up, toward: cross(right, up), x: 120, y: 90, scale: 45, perspective: .06 };
  const { slots } = polyGeometry('fto');
  function positions(pose: CameraPose) {
    return slots.map(({ center }) => [dot(pose.right, center), dot(pose.up, center), dot(pose.toward, center)]);
  }
  const original = positions(camera);
  const variants = ftoPoseVariants(camera);
  expect(new Set(variants.map(view => JSON.stringify(view))).size).toBe(24);
  const recovered = simulatorFrame({ ...camera, ...recoverCubeBasis(cubeMoment(vertexFrame(camera))) });
  for (const view of variants) {
    expect(dot(cross(view.right, view.up), view.toward)).toBeCloseTo(1, 8);
    const aligned = nearestFtoPose(recovered, view);
    expect(dot(aligned.right, view.right) + dot(aligned.up, view.up) + dot(aligned.toward, view.toward)).toBeCloseTo(3, 7);
    // Rotating about the cube axes without changing basis would fail this
    // test, even though the model's own encode/decode still round-trips.
    const indices = positions(view).map(([x, y, z]) =>
      original.findIndex(([a, b, c]) => Math.hypot(a - x, b - y, c - z) < 1e-5));
    expect(indices).not.toContain(-1);
    expect(new Set(indices).size).toBe(72);
  }
});
