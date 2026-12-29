import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from 'three';
import { expect, it } from 'vitest';
import { BundWalk } from '@/app/[lang]/space/space-bund-walk';
import { ShanghaiTerrain, WATER_LEVEL } from '@/app/[lang]/space/space-shanghai-terrain';
import { Swim } from '@/app/[lang]/space/space-swim';

const direction = { x: 1, z: 0 };
const water = { id: 'river', kind: 'water' as const,
  points: [[-3,-3],[3,-3],[3,3],[-3,3]] as [number,number][] };

function approach(terrain: ShanghaiTerrain, walk?: BundWalk) {
  const swim = new Swim([2,0,0], [0,WATER_LEVEL+.27-1.65,0], [0,0,0], terrain, walk);
  swim.advance(.01, { x: 0, z: 0 }, direction, false, 1, WATER_LEVEL);
  const offered = swim.status.shore;
  swim.action(direction);
  expect(swim.status.climbing).toBe(offered);
  return swim;
}

function dock(edge: number, wall?: number) {
  const root = new Group();
  root.userData.spaceBundSite = 'westBundTanks';
  function box(a: number, b: number, low: number, top: number) {
    const mesh = new Mesh(new BoxGeometry(b-a, top-low, 4), new MeshBasicMaterial());
    mesh.position.set((a+b)/2, (low+top)/2, 0);
    root.add(mesh);
  }
  box(edge, 3, -1, 0);
  box(-1, 3, 3, 3.2);
  if (wall) box(.39, .48, -1, wall);
  return new BundWalk(root, 'westBundTanks', 1.65);
}

it('uses the full arm reach on a low bank without extending it by the shoulder radius', () => {
  const terrain = new ShanghaiTerrain([], [], [water]);
  terrain.addPaving(water.points, x => x >= .78 ? 0 : -Infinity);
  const swimmer = approach(terrain);
  expect(swimmer.status.climbing).toBe(true);
  for (let i = 0; i < 5; i++) swimmer.advance(.25, direction, direction, false, 1, WATER_LEVEL);
  expect(swimmer.done).toBe(true);
  expect(swimmer.feet[1]).toBeCloseTo(0, 8);
  const river = new ShanghaiTerrain([], [], [water]);
  expect(approach(river, dock(.78)).status.climbing).toBe(true);
  expect(approach(river, dock(.85)).status.climbing).toBe(false);
});

it('keeps an open landing under a bridge accessible while respecting both wall sources', () => {
  const open = new ShanghaiTerrain([], [], [water]);
  const blocked = new ShanghaiTerrain([], [], [water, {
    id: 'pier', kind: 'building', points: [[.41,-3],[.44,-3],[.44,3],[.41,3]],
  }]);
  const landing = dock(.26);
  expect(approach(open, landing).status.climbing).toBe(true);
  expect(approach(blocked, landing).status.climbing).toBe(false);
  expect(approach(open, dock(.48, 1.2)).status.climbing).toBe(false);
});
