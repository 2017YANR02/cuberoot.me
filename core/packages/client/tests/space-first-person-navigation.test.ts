import { expect, it } from 'vitest';
import * as THREE from 'three';
import { CityFirstPersonNavigator, FIRST_PERSON_EYE_OFFSET, RoomFirstPersonNavigator } from '@/app/[lang]/space/space-first-person-navigation';
import cameras from '@/app/[lang]/space/space-shanghai-cameras.json';
import { WalkJump } from '@/app/[lang]/space/space-walk-jump';

it('can walk away from a saved 406 position now occupied by a low cabinet', () => {
  const room = new RoomFirstPersonNavigator({
    style: 'company',
    obstacles: [{ minX: -23.892, maxX: -23.346, minY: 0, maxY: .47, minZ: 3.062, maxZ: 3.191 }],
    foot: [-23.61, 0, 3.12],
  });
  expect(room.step({ forward: 1 }).moved).toBe(true);
  const [x, , z] = room.pose.foot;
  room.move(-22.09 - x, 0);
  expect(room.move(0, 4 - z).pose.foot[2]).toBeCloseTo(4);
});

// Only the first few metres of the authored route are needed. A single
// tread separates a smoothed camera height from the actual landing surface.
function entrance() {
  const [x, , z] = cameras.regentDoor.camera;
  const root = new THREE.Group();
  root.userData.spaceBundSite = 'regent';
  root.position.set(x, 0, z);
  const ground = new THREE.Mesh(new THREE.BoxGeometry(6, .2, 6));
  ground.position.y = -.1;
  const tread = new THREE.Mesh(new THREE.BoxGeometry(5, .18, 2.5));
  tread.position.set(0, .09, 1.65);
  root.add(ground, tread);
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(x, FIRST_PERSON_EYE_OFFSET, z);
  camera.lookAt(x + .4, 1, z + 1);
  const nav = new CityFirstPersonNavigator(camera, root, 'regent');
  nav.beginGuided('regentDoor');
  return { nav, camera };
}

it('takes over on the tread while the eye is still easing up, retaining the view for walking and jumping', () => {
  const { nav, camera } = entrance();
  for (let i = 0; i < 20 && nav.pose.foot[1] < .1; i++) nav.tickGuided(1 / 30);
  expect(nav.pose.foot[1]).toBeCloseTo(.18);
  expect(nav.pose.eye[1]).toBeLessThan(FIRST_PERSON_EYE_OFFSET + .17);
  const view = camera.quaternion.clone();
  nav.stopGuided();
  expect(camera.position.y).toBeCloseTo(FIRST_PERSON_EYE_OFFSET + .18);
  const jump = new WalkJump(nav.pose.foot, { style: 'modern', obstacles: [] }, undefined, nav.floor);
  expect(jump.advance(.1)[1]).toBeGreaterThan(.4);
  expect(nav.step({ forward: 1 }).moved).toBe(true);
  expect(camera.quaternion.angleTo(view)).toBeLessThan(1e-6);
});

it('hands control back when a guided route reaches the edge of loaded geometry', () => {
  const { nav } = entrance();
  for (let i = 0; i < 60 && nav.guidedActive; i++) nav.tickGuided(.1);
  expect(nav.guidedActive).toBe(false);
  expect(nav.step({ forward: -1 })).toMatchObject({ guided: false, moved: true });
});
