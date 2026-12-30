import { readFileSync } from 'node:fs';
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { BundWalk } from '@/app/[lang]/space/space-bund-walk';
import type { ShanghaiData } from '@/app/[lang]/space/space-shanghai';
import { shanghaiRoadElevations } from '@/app/[lang]/space/space-shanghai-bridges';
import { createShanghaiQuays } from '@/app/[lang]/space/space-shanghai-streets';
import { ShanghaiTerrain, WATER_LEVEL } from '@/app/[lang]/space/space-shanghai-terrain';
import { Swim } from '@/app/[lang]/space/space-swim';
import { railFlight } from '@/app/[lang]/space/space-swim-quay';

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

it('stays outside the visible conference quay while swimming into it, then climbs onto dry paving', () => {
  const data: ShanghaiData = JSON.parse(readFileSync(new URL('../public/assets/space/shanghai-v1/huangpu.json', import.meta.url), 'utf8'));
  const terrain = new ShanghaiTerrain(data.roads, shanghaiRoadElevations(data.roads), data.polygons);
  const bank = createShanghaiQuays(data.polygons, () => new MeshBasicMaterial());
  const facing = new Vector3(.996695, 0, -.081234).normalize();
  const swim = new Swim([-738,.519,1292.59], [-741,-1.9,1292.84], [0,0,0], terrain);
  const distance = () => {
    const [x,,z] = swim.feet;
    return new Raycaster(new Vector3(x,-.27,z), facing, 0, 4).intersectObject(bank, true)[0]?.distance;
  };
  for (let i=0; i<60 && !swim.status.shore; i++) swim.advance(.1, facing, facing, false, 1, WATER_LEVEL);
  expect(swim.status.shore).toBe(true);
  expect(distance()).toBeLessThan(.84);
  // Holding forward after the prompt used to put the camera inside the wall.
  for (let i=0; i<15; i++) {
    swim.advance(.1, facing, facing, false, 1, WATER_LEVEL);
    expect(distance()).toBeGreaterThan(.22);
  }
  swim.action(facing);
  expect(swim.status.climbing).toBe(true);
  expect(swim.stoneGrip?.reach).toBeLessThan(.32);
  // Signed distance from the visible handrail between (-729.1,1271.9)
  // and (-760.9,1343.9). The 1.55 s pull is followed by a 1.20 m drop.
  const inland = (x:number,z:number) => ((x+729.1)*72+(z-1271.9)*31.8)/Math.hypot(72,31.8);
  let crossed=false;
  for (let i=0; i<105 && !swim.done; i++) {
    const [x,y,z]=swim.advance(.02, facing, facing, false, 1, WATER_LEVEL);
    if (Math.abs(inland(x,z))<.35) {
      crossed=true;
      expect(y).toBeGreaterThan(1.6525);
    }
  }
  const [x,y,z] = swim.feet;
  expect(crossed).toBe(true);
  expect(inland(x,z)).toBeGreaterThan(.86);
  expect(swim.done).toBe(true);
  expect(terrain.waterAt(x,z)).toBe(false);
  expect(terrain.footLevel(x,z)).toBeCloseTo(y, 4);
  bank.traverse(o => {
    if (o instanceof Mesh) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
});

it('clears a high quay before falling to its lower back pavement and can swim away from a cliff', () => {
  const river = { ...water, id:'way/71118583',
    points:[[-10,1495], [0,1495], [0,1505], [-10,1505]] as [number,number][] };
  const start = (terrain: ShanghaiTerrain) =>
    new Swim([2,0,1500], [-1.1,WATER_LEVEL+.24-1.65,1500], [0,0,0], terrain);
  const swimmer = start(new ShanghaiTerrain([], [], [river]));
  swimmer.action(direction);
  expect(swimmer.status.climbing).toBe(true);
  const drop: number[] = [];
  for (let i=0; i<44; i++) {
    const [x,y] = swimmer.advance(.05, direction, direction, false, 1, WATER_LEVEL);
    if (x>-.38 && x<.38) expect(y).toBeGreaterThan(.95);
    if (x>.5 && y<.9 && !swimmer.done) drop.push(y);
  }
  expect(swimmer.done).toBe(true);
  expect(drop.length).toBeGreaterThan(3);
  expect((drop[2]-2*drop[1]+drop[0])/.05**2).toBeCloseTo(-9.81, 3);

  const cliff = new ShanghaiTerrain([], [], [river]);
  cliff.addPaving([[-1,1495],[3,1495],[3,1505],[-1,1505]], x => x >= 0 ? 2 : -Infinity);
  const blocked = start(cliff);
  for (let i=0; i<15; i++) blocked.advance(.1, direction, direction, true, 1, WATER_LEVEL);
  expect(blocked.status.shore).toBe(false);
  expect(blocked.feet[0]).toBeLessThan(-.6);
  for (let i=0; i<15; i++) blocked.advance(.1, {x:-1,z:0}, direction, false, 1, WATER_LEVEL);
  expect(blocked.feet[0]).toBeLessThan(-1.5);
});

it('keeps the Fudu bend solid over both concrete and lawn, with a usable return from the water', () => {
  const data: ShanghaiData = JSON.parse(readFileSync(new URL('../public/assets/space/shanghai-v1/huangpu.json', import.meta.url), 'utf8'));
  const terrain = new ShanghaiTerrain(data.roads, shanghaiRoadElevations(data.roads), data.polygons);
  // Last two spans of wharf rail 17. The deck ends halfway along the first
  // span. The last probe is beyond the former fast rejection boundary.
  for (const [ax,az,bx,bz,u,y] of [
    [-771.2,1634.1,-748.7,1624.4,1,.519],
    [-771.2,1634.1,-748.7,1624.4,17.2,-.73],
    [-748.7,1624.4,-737.1,1649.3,21.5,-.73],
  ]) {
    const facing=new Vector3(bz-az,0,ax-bx).normalize();
    const x=ax-u*facing.z,z=az+u*facing.x;
    const inland=(a:number,b:number)=>(a-x)*facing.x+(b-z)*facing.z;
    const stop=terrain.walk([x+1.1*facing.x,y,z+1.1*facing.z],-facing.x,-facing.z);
    expect(inland(stop[0],stop[2])).toBeCloseTo(.86,4);
    expect(stop[1]).toBeCloseTo(y,4);
    expect(!!railFlight(terrain,stop,{x:-2*facing.x,z:-2*facing.z},WATER_LEVEL)).toBe(y>0);
    const swim=new Swim(stop,[x-.67*facing.x,-2.01,z-.67*facing.z],[0,0,0],terrain);
    swim.action(facing);
    expect(swim.status.climbing).toBe(true);
    let crossed=false;
    for (let i=0;i<125&&!swim.done;i++) {
      const [a,height,b]=swim.advance(.02,facing,facing,false,1,WATER_LEVEL);
      if (Math.abs(inland(a,b))<.09) {
        expect(height).toBeGreaterThan(1.6525);
        crossed=true;
      }
    }
    expect(crossed&&swim.done).toBe(true);
    expect(swim.feet[1]).toBeCloseTo(y,4);
    expect(inland(swim.feet[0],swim.feet[2])).toBeGreaterThan(.86);
  }
});
