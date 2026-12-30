import { BundDrone } from '@/app/[lang]/space/space-bund-drone';
import { BundJourney, BundPromenade, bundRoads } from '@/app/[lang]/space/space-bund-journey';
import { shanghaiDistantGlass } from '@/app/[lang]/space/space-shanghai-distant-glass';
import { bundRoof } from '@/app/[lang]/space/space-bund-shelter';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { addShanghaiSigns, shanghaiSignLetters } from '@/app/[lang]/space/space-shanghai-signs';
import inscriptions from '@/app/[lang]/space/space-shanghai-inscriptions.json';
import signage from '@/app/[lang]/space/space-shanghai-signs-data.json';
import { SHANGHAI_VIEWS, ShanghaiScene, validateShanghaiData, type ShanghaiData } from '@/app/[lang]/space/space-shanghai';
import { createShanghaiBridges, createShanghaiRoads, shanghaiRoadElevations, type ShanghaiRoad } from '@/app/[lang]/space/space-shanghai-bridges';
import { createShanghaiArchitecture, setShanghaiClockTime, SHANGHAI_ARCHITECTURE_IDS } from '@/app/[lang]/space/space-shanghai-architecture';
import { BUND_BUILDING_IDS, createBundBuildings } from '@/app/[lang]/space/space-shanghai-bund';
import { createBundStreets, createShanghaiQuays } from '@/app/[lang]/space/space-shanghai-streets';
import { createShanghaiSupertalls } from '@/app/[lang]/space/space-shanghai-supertalls';
import { shanghaiWindowTexture } from '@/app/[lang]/space/space-shanghai-facades';
import { ShanghaiTraffic, shanghaiTrafficTracks, sampleShanghaiTraffic } from '@/app/[lang]/space/space-shanghai-traffic';
import { ShanghaiFacadeLighting } from '@/app/[lang]/space/space-shanghai-lighting';
import { HuangpuSailing } from '@/app/[lang]/space/space-shanghai-sailing';
import { postBridgeTrack } from '@/app/[lang]/space/space-shanghai-bund-post-bridge-grade';
import { ShanghaiTerrain } from '@/app/[lang]/space/space-shanghai-terrain';
import { TravelMotion } from '@/app/[lang]/space/space-travel-motion';
import { boxOrigin, boxBearing, boxId, groundFootprints, mangoBoxPass, mangoOverhead } from '@/app/[lang]/space/space-shanghai-xuhui26-mango-box-plan';
import { bindQiantanPark } from '@/app/[lang]/space/space-shanghai-qiantan-riverfront-public-safe';
import { zhapuBridgeTrack } from '@/app/[lang]/space/space-shanghai-bund-zhapu-bridge-grade';

const windows = new THREE.Texture();

describe('Shanghai illumination program sharing', () => {
  const city = () => {
    const scene = Object.create(ShanghaiScene.prototype) as ShanghaiScene;
    Object.assign(scene, { materials: new Set(), night: { value: .65 }, facadeLighting: { active: { value: new THREE.Vector4() } } });
    return scene;
  };
  const shader = (material: THREE.MeshStandardMaterial) => {
    const program = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader } as THREE.WebGLProgramParametersWithUniforms;
    material.onBeforeCompile(program, {} as THREE.WebGLRenderer);
    return program;
  };

  it('shares identical GLSL while retaining each material strength and the shared clock uniform', () => {
    const scene = city(), a = scene['material'](0xffffff, .1, .5, .12349), b = scene['material'](0xffffff, .1, .5, 1.2);
    const first = shader(a), second = shader(b);
    expect(a.customProgramCacheKey()).toBe('shanghai-illumination-uniform-v1');
    expect(b.customProgramCacheKey()).toBe(a.customProgramCacheKey());
    expect(first.fragmentShader).toBe(second.fragmentShader);
    expect(first.uniforms.cityIllumination.value).toBe(.123); expect(second.uniforms.cityIllumination.value).toBe(1.2);
    expect(first.uniforms.cityNight).toBe(second.uniforms.cityNight); expect(first.uniforms.cityNight.value).toBe(.65);
    expect(a.userData.spaceIllumination).toBe(.12349); expect(b.userData.spaceIllumination).toBe(1.2);
    a.dispose(); b.dispose();
  });

  it('restores legacy numeric keys and new metadata without rewriting stored Blender provenance', () => {
    const scene = city(), bank = { width: 1, axes: [], wingAxes: [], wingZ: 0 };
    for (const [key, metadata] of [['shanghai-illumination-0.1', undefined], ['traffic-shanghai-illumination-0.1', 99], ['shanghai-illumination-uniform-v1', .1], ['traffic-shanghai-illumination-uniform-v1', .1]] as const) {
      const material = new THREE.MeshStandardMaterial();
      material.userData = { spaceShaderKey: key, spaceIllumination: metadata, authoredDetail: 'preserved' };
      scene['restoreBlenderMaterial'](material, bank);
      expect(material.userData.spaceShaderKey).toBe(key); expect(material.userData.authoredDetail).toBe('preserved');
      expect(material.userData.spaceIllumination).toBe(.1); expect(shader(material).uniforms.cityIllumination.value).toBe(.1);
      material.dispose();
    }
    for (const invalid of [undefined, '0.1', NaN, Infinity, -1]) {
      const material = new THREE.MeshStandardMaterial();
      material.userData = { spaceShaderKey: 'shanghai-illumination-uniform-v1', spaceIllumination: invalid };
      expect(() => scene['restoreBlenderMaterial'](material, bank)).toThrow('Invalid Blender illumination');
      material.dispose();
    }
  });

  it('restores authored roof wash heights and linear colors while sharing programs across uniform values', () => {
    const scene = city(), bank = { width: 1, axes: [], wingAxes: [], wingZ: 0 };
    const profiles = [{ bottom: 60, top: 73.6, color: [.1, .4, .8] }, { bottom: -5, top: 7, color: [0, 1, .5] }];
    const keys = ['shanghai-illumination-0.001-bund-roof-shadowed-1.7-64', 'shanghai-illumination-uniform-v1-bund-roof-shadowed-1.7-64-height-wash-v1'];
    const materials = profiles.map((profile, i) => {
      const material = new THREE.MeshStandardMaterial();
      material.userData = { spaceShaderKey: keys[i], spaceRoofWash: profile, authoredDetail: 'preserved' };
      scene['restoreBlenderMaterial'](material, bank);
      expect(material.userData.spaceRoofWash).toBe(profile);
      expect(material.userData.spaceShaderKey).toBe(keys[i]);
      expect(material.userData.authoredDetail).toBe('preserved');
      return material;
    });
    const programs = materials.map(shader);
    for (const [i, program] of programs.entries()) {
      expect(program.uniforms.roofWashHeight.value.toArray()).toEqual([profiles[i].bottom, profiles[i].top]);
      expect(program.uniforms.roofWashColor.value.toArray()).toEqual(profiles[i].color);
      expect(program.vertexShader).toContain('roofHeight=position.y;');
      expect(program.fragmentShader).toContain('smoothstep(roofWashHeight.x,roofWashHeight.y,roofHeight)');
      expect(program.uniforms.cityFacadeLight).toBe(scene['facadeLighting'].active);
    }
    expect(materials[0].customProgramCacheKey()).toBe('shanghai-illumination-uniform-v1-bund-roof-shadowed-1.7-64-height-wash-v1');
    expect(materials[1].customProgramCacheKey()).toBe(materials[0].customProgramCacheKey());
    expect(programs[1].vertexShader).toBe(programs[0].vertexShader);
    expect(programs[1].fragmentShader).toBe(programs[0].fragmentShader);
    materials.forEach(material => material.dispose());
  });

  it('keeps local facade height fades separate from unfaded lamps while sharing height-profile programs', () => {
    const scene = city(), bank = { width: 1, axes: [], wingAxes: [], wingZ: 0 };
    const material = (height: { bottom: number; top: number } | undefined, key = 'shanghai-illumination-2.4') => {
      const m = new THREE.MeshStandardMaterial({ metalness: .74, roughness: .25 });
      m.userData = { spaceShaderKey: key, spaceIllumination: 2.4, spaceIlluminationHeight: height };
      scene['restoreBlenderMaterial'](m, bank);
      return m;
    };
    const a = material({ bottom: 10, top: 45 });
    const b = material({ bottom: 16, top: 50 }, 'shanghai-illumination-uniform-v1-height-v1');
    const lamp = material(undefined);
    const first = shader(a), second = shader(b), unfaded = shader(lamp);
    expect(a.customProgramCacheKey()).toBe('shanghai-illumination-uniform-v1-height-v1');
    expect(b.customProgramCacheKey()).toBe(a.customProgramCacheKey());
    expect(lamp.customProgramCacheKey()).not.toBe(a.customProgramCacheKey());
    expect(first.fragmentShader).toBe(second.fragmentShader);
    expect(first.vertexShader).toBe(second.vertexShader);
    expect(first.uniforms.cityIlluminationHeight.value.toArray()).toEqual([10, 45]);
    expect(second.uniforms.cityIlluminationHeight.value.toArray()).toEqual([16, 50]);
    expect(first.uniforms.cityNight).toBe(unfaded.uniforms.cityNight);
    expect(first.uniforms.cityIllumination.value).toBe(2.4);
    expect(unfaded.uniforms.cityIlluminationHeight).toBeUndefined();
    expect(unfaded.vertexShader).not.toContain('cityIlluminationY');
    expect(a.metalness).toBe(.74); expect(a.roughness).toBe(.25); expect(a.emissive.getHex()).toBe(0);
    for (const invalid of [null, {}, { bottom: 10, top: 10 }, { bottom: 11, top: 10 }, { bottom: NaN, top: 45 }, { bottom: 10, top: Infinity }]) {
      const m = new THREE.MeshStandardMaterial();
      m.userData = { spaceShaderKey: 'shanghai-illumination-2.4', spaceIlluminationHeight: invalid };
      expect(() => scene['restoreBlenderMaterial'](m, bank)).toThrow('Invalid Blender illumination height profile');
      m.dispose();
    }
    expect(() => material(undefined, 'shanghai-illumination-uniform-v1-height-v1')).toThrow('Missing Blender illumination height profile');
    a.dispose(); b.dispose(); lamp.dispose();
  });

  it('preserves independent SWFC top PBR materials without applying the opaque tower window shader', () => {
    const scene = city(), bank = { width: 1, axes: [], wingAxes: [], wingZ: 0 };
    const glass = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(.92, .96, .98),
      transmission: .9, roughness: .12, metalness: 0, ior: 1.45, opacity: 1, side: THREE.FrontSide });
    const panels = new THREE.MeshStandardMaterial({ color: new THREE.Color(.64, .66, .65),
      roughness: .58, metalness: 0, side: THREE.FrontSide });
    for (const [role, material] of [['top_glass', glass], ['soffit_panels', panels]] as const) {
      material.userData = { spaceMaterialId: `swfc-top-20260910/material/${role}`, spaceSwfcTopMaterialRole: role, spaceOpticsEstimated: true };
      const before = material.toJSON(), callback = material.onBeforeCompile, cacheKey = material.customProgramCacheKey();
      scene['restoreBlenderMaterial'](material, bank);
      expect(material.toJSON()).toEqual(before);
      expect(material.onBeforeCompile).toBe(callback);
      expect(material.customProgramCacheKey()).toBe(cacheKey);
      expect(material.userData.spaceShaderKey).toBeUndefined();
      expect(shader(material).uniforms.cityIllumination).toBeUndefined();
    }
    expect(glass.transmission).toBe(.9); expect(glass.ior).toBe(1.45);
    expect(glass.transparent).toBe(false); expect(glass.depthWrite).toBe(true);
    expect(glass.side).toBe(THREE.FrontSide); expect(panels.emissive.getHex()).toBe(0);
    glass.dispose(); panels.dispose();
  });

  it('keeps roofs without authored wash on their original shader and cache variant', () => {
    const scene = city(), material = new THREE.MeshStandardMaterial();
    material.userData.spaceShaderKey = 'shanghai-illumination-0.001-bund-roof-shadowed-1.7-64';
    scene['restoreBlenderMaterial'](material, { width: 1, axes: [], wingAxes: [], wingZ: 0 });
    const program = shader(material);
    expect(material.customProgramCacheKey()).toBe('shanghai-illumination-uniform-v1-bund-roof-shadowed-1.7-64');
    expect(material.userData.spaceRoofWash).toBeUndefined();
    expect(program.uniforms.roofWashHeight).toBeUndefined();
    expect(program.uniforms.roofWashColor).toBeUndefined();
    expect(program.vertexShader).not.toContain('roofHeight');
    expect(program.fragmentShader).not.toContain('roofWashColor');
    expect(program.fragmentShader).toContain('diffuseColor.rgb*vec3(1.,.9,.7)*cityNight*1.700*grazing*roofDistantWash');
    material.dispose();
  });

  it('rejects malformed roof wash metadata before shader compilation', () => {
    const scene = city(), profile = { bottom: 60, top: 73.6, color: [.1, .4, .8] };
    const invalid = [null, false, 1, 'profile', [], {},
      ...[undefined, '60', NaN, Infinity, -Infinity].map(bottom => ({ ...profile, bottom })),
      ...[undefined, '73.6', NaN, Infinity, -Infinity, 60, 59].map(top => ({ ...profile, top })),
      ...[undefined, null, [], [0, 1], [0, 1, .5, .2], ['0', 1, .5], [NaN, 1, .5], [Infinity, 1, .5], [-.01, 1, .5], [0, 1.01, .5]].map(color => ({ ...profile, color }))];
    for (const spaceRoofWash of invalid) {
      const material = new THREE.MeshStandardMaterial();
      material.userData = { spaceShaderKey: 'shanghai-illumination-0.001-bund-roof-shadowed-1.7-64', spaceRoofWash };
      expect(() => scene['restoreBlenderMaterial'](material, { width: 1, axes: [], wingAxes: [], wingZ: 0 })).toThrow('Invalid Blender roof wash profile');
      material.dispose();
    }
  });
});

const data: unknown = JSON.parse(readFileSync(new URL('../public/assets/space/shanghai-v1/huangpu.json', import.meta.url), 'utf8'));
validateShanghaiData(data);
const inside = (x: number, z: number, ring: number[][]) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
  }
  return hit;
};

describe('Shanghai geographic asset and river cruise', () => {
  it('opens the suspended office passage to walkers while keeping cars, cores and planting out of it', () => {
    const host = data.polygons.find(p => p.id === boxId)!;
    const original = new ShanghaiTerrain([], [], [host]);
    const terrain = new ShanghaiTerrain([], [], [host]);
    expect(terrain.openArcade(host, mangoBoxPass, groundFootprints)).toBe(true);
    const c = Math.cos(boxBearing), s = Math.sin(boxBearing);
    const point = (u:number, v:number) =>
      [boxOrigin[0]+u*c-v*s, boxOrigin[1]+u*s+v*c] as const;
    expect(original.floor(...boxOrigin)).toBeNull();
    for (let i = -21; i <= 21; i += .25) expect(terrain.floor(...point(i,0))).not.toBeNull();
    expect(terrain.floor(...boxOrigin,undefined,1.85)).toBeNull();
    for (const v of [-8,8]) expect(terrain.floor(...point(0,v))).toBeNull();
    expect(terrain.floor(...point(25,-10))).toBeNull();
  });

  it('keeps the Qiantan coping slope, running track and raised wooden floor at their rendered heights', () => {
    const terrain = new ShanghaiTerrain([], [], []);
    // Even a camera or landing query can build the index before the park arrives.
    expect(terrain.footLevel(-3002.2,10362.2)).toBe(-.73);
    bindQiantanPark(new THREE.Group(), -.65, terrain);
    expect(terrain.floor(-3048.1 + .6,10339.4)).toBeCloseTo(-.444,2);
    expect(terrain.floor(-3048.1 + 7,10339.4)).toBeCloseTo(-.605,3);
    expect(terrain.floor(-3002.2,10362.2)).toBeCloseTo(-.521,3);
  });

  it('updates both indexed walls of the streamed Mango arcade without opening its cores or admitting cars', () => {
    const terrain = new ShanghaiTerrain(data.roads, shanghaiRoadElevations(data.roads), data.polygons);
    const host = data.polygons.find(p => p.id === boxId)!;
    const c = Math.cos(boxBearing), s = Math.sin(boxBearing);
    const point = (u: number, v = 0) => [boxOrigin[0]+u*c-v*s, boxOrigin[1]+u*s+v*c] as const;
    const eye = (u: number, v = 0) => {
      const [x,z] = point(u,v);
      return new THREE.Vector3(x, 1, z);
    };
    const from = eye(-21), to = eye(21);
    terrain.prepareCollisionIndex();
    expect(terrain.footLevel(...boxOrigin)).toBeNull();
    expect(terrain.cameraFraction(from, to)).toBeLessThan(1);
    expect(terrain.openArcade(host, mangoBoxPass, groundFootprints, mangoOverhead)).toBe(true);
    expect(terrain.openArcade(host, mangoBoxPass, groundFootprints, mangoOverhead)).toBe(false);
    terrain.prepareCollisionIndex();
    expect(terrain.cameraFraction(from, to)).toBe(1);
    for (const v of [-8,8]) {
      const hit = terrain.cameraFraction(eye(0), eye(0,v));
      expect(hit).toBeGreaterThan(.5);
      expect(hit).toBeLessThan(.75);
      // Axis-by-axis sliding must not squeeze the camera through its margin
      // on a facade rotated relative to the world axes.
      const motion = new TravelMotion(), step = eye(0,v).sub(eye(0)).multiplyScalar(1/40);
      let drone = eye(0);
      for (let i=0; i<40; i++) drone = motion.fly(drone,step,terrain,1,3000);
      expect((drone.z-boxOrigin[1])*c-(drone.x-boxOrigin[0])*s).toBeCloseTo(v*hit,3);
    }
    // The suspended offices replace the 12 m map solid. Keep the clear air
    // above the link and catch both the underside and rooftop plant.
    expect(terrain.cameraFraction(from.clone().setY(8), to.clone().setY(8))).toBe(1);
    expect(terrain.cameraFraction(from.clone().setY(24), to.clone().setY(24))).toBeLessThan(1);
    const low = eye(0), high = eye(0).setY(64);
    expect(low.clone().lerp(high,terrain.cameraFraction(low,high)).y).toBeCloseTo(4.13,2);
    expect(high.clone().lerp(low,terrain.cameraFraction(high,low)).y).toBeCloseTo(41.33,2);
    const base = terrain.footLevel(from.x, from.z)!;
    expect(base).not.toBeNull();
    let feet: [number, number, number] = [from.x, base, from.z];
    for (const direction of [1, -1]) {
      for (let i = 0; i < 42; i++) feet = terrain.walk(feet, direction*c, direction*s);
      const goal = direction === 1 ? to : from;
      expect(feet[0]).toBeCloseTo(goal.x, 4);
      expect(feet[2]).toBeCloseTo(goal.z, 4);
    }
    for (const [x,z] of [point(0,-8), point(0,8), point(25,-10)]) expect(terrain.footLevel(x,z)).toBeNull();
    const [x,z] = point(-16);
    expect(terrain.fits(x, base, z, 0, { width: 1.85, length: 4.4 })).toBe(false);
  });
  const settleLights = (pool: ShanghaiFacadeLighting, camera: THREE.Camera, night = 1) => {
    for (let frame = 0; frame < 40; frame++) pool.update(camera, night, 1 / 60);
    expect(pool.transitioning).toBe(false);
  };
  const authoredRig = () => ({ width: 28, height: 58, centre: [10, 36, 20], washTop: 0,
    lamps: Array.from({ length: 6 }, (_, i) => ({ position: [i, 40, -7], target: [0, 42, 4.7],
      color: [1, .5, .2], intensity: 360, angle: Math.PI * .32, penumbra: .65, distance: 44 })) });

  it('hands authored roof wash to its lamps without requiring a legacy crown, while leaving unlit clock roofs independent', () => {
    const pool = new ShanghaiFacadeLighting(false), root = new THREE.Group();
    const authored = new THREE.Group(); authored.userData.facadeLighting = authoredRig(); root.add(authored);
    const clock = new THREE.Group(); clock.userData.facadeLighting = { width: 36, height: 34.5 }; root.add(clock);
    const material = new THREE.MeshStandardMaterial(); material.userData.bundRoof = true;
    const authoredRoof = new THREE.Mesh(new THREE.BoxGeometry(), material), clockRoof = new THREE.Mesh(new THREE.BoxGeometry(), material);
    authored.add(authoredRoof); clock.add(clockRoof);
    pool.register(root);
    expect(new Set(authoredRoof.geometry.getAttribute('bundBuildingId').array)).toEqual(new Set([1]));
    expect(new Set(authoredRoof.geometry.getAttribute('bundLightTop').array)).toEqual(new Set([0]));
    expect(clockRoof.geometry.getAttribute('bundBuildingId')).toBeUndefined();
    expect(clockRoof.geometry.getAttribute('bundLightTop')).toBeUndefined();
    pool.dispose(); authoredRoof.geometry.dispose(); clockRoof.geometry.dispose(); material.dispose();
  });

  it('uses Blender-authored local lamps and aim centre, then fully restores the legacy pool', () => {
    const pool = new ShanghaiFacadeLighting(false), root = new THREE.Group(), building = new THREE.Group();
    building.position.set(100, 0, 200); building.rotation.y = Math.PI / 2;
    building.userData.facadeLighting = authoredRig(); root.add(building);
    const material = new THREE.MeshStandardMaterial(); material.userData.bundStone = true;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(), material); building.add(wall);
    const legacy = new THREE.Group(); legacy.position.x = 600;
    legacy.userData.facadeLighting = { width: 40, height: 20 }; root.add(legacy);
    pool.register(root);
    const camera = new THREE.PerspectiveCamera(); camera.position.set(120, 36, 90); camera.lookAt(120, 36, 190);
    pool.update(camera, .5);
    expect(pool.active.value.toArray()).toEqual([1, 1]);
    expect(pool.lights[0].position.toArray()).toEqual([93, 40, 200]);
    expect(pool.lights[0].target.position.x).toBeCloseTo(104.7, 6);
    expect(pool.lights[0].color.toArray()).toEqual([1, .5, .2]);
    expect(pool.lights[0].intensity).toBe(180);
    expect(pool.lights[0].angle).toBe(Math.PI * .32);
    expect(pool.lights[0].penumbra).toBe(.65);
    expect(pool.lights[0].shadow.camera.far).toBe(44);
    expect(new Set(wall.geometry.getAttribute('bundLightTop').array)).toEqual(new Set([0]));
    camera.position.set(600, 10, -100); camera.lookAt(600, 10, 0); pool.update(camera, 1);
    settleLights(pool, camera);
    expect(pool.active.value.x).toBe(2);
    expect(pool.lights[0].color.getHex()).toBe(0xffdbaf);
    expect(pool.lights[0].penumbra).toBe(.8);
    expect(pool.lights[0].angle).toBe(Math.PI * .29);
    expect(pool.lights[4].intensity).toBe(0);
    pool.dispose(); wall.geometry.dispose(); material.dispose();
  });

  it('rejects malformed authored rigs before using their GPU light parameters', () => {
    const pool = new ShanghaiFacadeLighting(true), root = new THREE.Group();
    for (const patch of [{ interiorBounds: null }, { interiorBounds: { min: [0, 0, 0], max: [1, NaN, 1] } }, { interiorBounds: { min: [1, 0, 0], max: [1, 2, 2] } }, { centre: [1, 2] }, { centre: [1, NaN, 3] }, { washTop: -1 }, { washTop: Infinity }, { lamps: [] }, { lamps: null }]) {
      root.userData.facadeLighting = { ...authoredRig(), ...patch };
      expect(() => pool.register(root)).toThrow('Invalid Blender facade');
    }
    for (const patch of [{ position: [NaN, 0, 0] }, { target: [0, 40, -7] }, { color: [1, -1, 0] },
      { intensity: -1 }, { intensity: Infinity }, { angle: 0 }, { angle: Math.PI }, { penumbra: 2 }, { distance: .3 }]) {
      const rig = authoredRig(); Object.assign(rig.lamps[0], patch); root.userData.facadeLighting = rig;
      expect(() => pool.register(root)).toThrow('Invalid Blender facade light rig');
    }
    pool.dispose();
  });

  it('keeps hall lamps fixed while looking in all directions inside rotated local bounds, then releases outside', () => {
    const pool = new ShanghaiFacadeLighting(false), root = new THREE.Group();
    root.position.set(900, 0, -350); root.rotation.y = .75; root.scale.setScalar(1.1);
    root.userData.facadeLighting = { ...authoredRig(), centre: [0, 475, 0],
      interiorBounds: { min: [-3, 474, -25], max: [3, 478, 25] } };
    pool.register(root);
    const camera = new THREE.PerspectiveCamera();
    camera.position.copy(root.localToWorld(new THREE.Vector3(1, 476, 12)));
    const positions: number[][][] = [];
    for (const axis of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      camera.lookAt(camera.position.clone().add(new THREE.Vector3(...axis)));
      settleLights(pool, camera);
      expect(pool.active.value.toArray()).toEqual([1, 1]);
      expect(pool.lights.map(l => l.intensity)).toEqual(Array(6).fill(360));
      positions.push(pool.lights.map(l => l.position.toArray()));
    }
    expect(positions.every(p => JSON.stringify(p) === JSON.stringify(positions[0]))).toBe(true);
    camera.position.copy(root.localToWorld(new THREE.Vector3(0, 479, 12)));
    camera.lookAt(camera.position.clone().add(new THREE.Vector3(0, 1, 0)));
    settleLights(pool, camera);
    expect(pool.active.value.toArray()).toEqual([-1, 0]);
    expect(pool.lights.map(l => l.intensity)).toEqual(Array(6).fill(0));
    pool.dispose();
  });

  it('re-registers saved lamp edits and keeps night transitions and zero-power lamps deterministic', () => {
    const pool = new ShanghaiFacadeLighting(false), root = new THREE.Group(), rig = authoredRig();
    rig.lamps[0].intensity = 0; root.userData.facadeLighting = rig; pool.register(root);
    const camera = new THREE.PerspectiveCamera(); camera.position.set(10, 36, -80); camera.lookAt(10, 36, 20);
    pool.update(camera, 1); expect(pool.lights[0].intensity).toBe(0);
    rig.lamps[1].position = [9, 45, -10]; pool.register(root);
    expect(pool.update(camera, 1)).toBe(true);
    expect(pool.lights[1].position.toArray()).toEqual([9, 45, -10]);
    pool.update(camera, 0); expect(pool.lights.every(l => l.intensity === 0)).toBe(true);
    expect(pool.update(camera, .5)).toBe(true); expect(pool.lights[1].intensity).toBe(180);
    pool.lights.forEach(l => { l.shadow.needsUpdate = false; });
    expect(pool.update(camera, .5)).toBe(false);
    expect(pool.lights.every(l => !l.shadow.needsUpdate)).toBe(true);
    pool.dispose();
  });

  it('initializes dormant shadow samplers and keeps facade lamps fixed during camera movement', () => {
    const pool = new ShanghaiFacadeLighting(false);
    expect(pool.lights).toHaveLength(6);
    for (const light of pool.lights) {
      expect(light.shadow.needsUpdate).toBe(true);
      expect(light.shadow.autoUpdate).toBe(false);
      expect(light.shadow.mapSize.toArray()).toEqual([1024, 1024]);
    }
    const building = new THREE.Group();
    building.position.set(100, 0, 200); building.rotation.y = Math.PI / 2;
    building.userData.facadeLighting = { width: 80, height: 30 };
    const material = new THREE.MeshStandardMaterial(); material.userData.bundStone = true;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(80, 30, 1), material);
    building.add(wall); pool.register(building);
    expect(new Set(wall.geometry.getAttribute('bundBuildingId').array)).toEqual(new Set([1]));
    expect(new Set(wall.geometry.getAttribute('bundLightTop').array)).toEqual(new Set([30]));
    const camera = new THREE.PerspectiveCamera(); camera.position.set(0, 20, 200); camera.lookAt(100, 15, 200);
    expect(pool.update(camera, 1)).toBe(true);
    expect(pool.active.value.toArray()).toEqual([1, 1]);
    expect(pool.lights[0].position.toArray()).toEqual([88, 5.5, 230]);
    const positions = pool.lights.map(light => light.position.toArray());
    pool.lights.forEach(light => { light.shadow.needsUpdate = false; });
    camera.position.x += 1;
    expect(pool.update(camera, 1)).toBe(false);
    expect(pool.lights.map(light => light.position.toArray())).toEqual(positions);
    expect(pool.lights.every(light => !light.shadow.needsUpdate)).toBe(true);
    camera.lookAt(-100, 20, 200);
    pool.update(camera, 1);
    settleLights(pool, camera);
    expect(pool.active.value.toArray()).toEqual([-1, 0]);
    expect(pool.lights.every(light => light.intensity === 0)).toBe(true);
    camera.lookAt(100, 15, 200); pool.update(camera, NaN);
    expect(pool.lights.every(light => light.intensity === 0)).toBe(true);
    expect(pool.update(camera, .5)).toBe(true);
    pool.dispose(); expect(pool.root.children).toHaveLength(0);
    wall.geometry.dispose(); material.dispose();
  });

  it('fades frontage lighting before the aerial view and rejects invalid building dimensions', () => {
    const pool = new ShanghaiFacadeLighting(true), root = new THREE.Group();
    for (const width of [0, -1, NaN, Infinity]) {
      const invalid = new THREE.Group(); invalid.userData.facadeLighting = { width, height: 30 }; root.add(invalid);
    }
    const building = new THREE.Group(); building.userData.facadeLighting = { width: 60, height: 30 }; root.add(building);
    pool.register(root);
    const camera = new THREE.PerspectiveCamera(); camera.position.set(0, 15, -235); camera.lookAt(0, 15, 0);
    pool.update(camera, 1);
    expect(pool.active.value.toArray()).toEqual([1, .5]);
    expect(pool.lights[0].shadow.mapSize.x).toBe(512);
    camera.position.z = -321; pool.update(camera, 1);
    settleLights(pool, camera);
    expect(pool.active.value.toArray()).toEqual([-1, 0]);
    expect(pool.lights).toHaveLength(6);
    pool.dispose();
  });

  it('lights the photographed HSBC crown from the roof and releases those lights at the next building', () => {
    const pool = new ShanghaiFacadeLighting(false), root = new THREE.Group();
    const crown = new THREE.Group(); crown.userData.facadeLighting = { width: 83, height: 29.4, crown: { height: 41, depth: 4.7, width: 22 } }; root.add(crown);
    const plain = new THREE.Group(); plain.position.x = 500; plain.userData.facadeLighting = { width: 40, height: 20 }; root.add(plain);
    pool.register(root);
    const camera = new THREE.PerspectiveCamera(); camera.position.set(0, 20, -100); camera.lookAt(0, 20, 0);
    pool.update(camera, 1);
    expect(pool.lights[4].position.toArray()).toEqual([-22, 33, -9]);
    expect(pool.lights[5].position.toArray()).toEqual([22, 33, -9]);
    expect(pool.lights[4].target.position.toArray()).toEqual([0, 41, 4.7]);
    expect(pool.lights[4].intensity).toBe(1300);
    camera.position.x = 500; camera.lookAt(500, 10, 0); pool.update(camera, 1);
    settleLights(pool, camera);
    expect(pool.active.value.x).toBe(2);
    expect(pool.lights.slice(4).map(light => light.intensity)).toEqual([0, 0]);
    pool.dispose();
  });

  it('illuminates the building being inspected instead of a nearer side building', () => {
    const pool = new ShanghaiFacadeLighting(false), root = new THREE.Group();
    for (const [x, y, z, width, height] of [[-1259.5, 0, 1780.3, 21.63, 13.8], [-1277.3, 0, 1716.3, 83.45, 29.4]]) {
      const building = new THREE.Group(); building.position.set(x, y, z);
      building.userData.facadeLighting = { width, height }; root.add(building);
    }
    pool.register(root);
    const camera = new THREE.PerspectiveCamera(); camera.position.set(-1169, 23.5, 1765);
    camera.lookAt(-1259.5, 6.9, 1780.3); pool.update(camera, 1);
    expect(pool.active.value.x).toBe(1);
    expect(pool.lights[0].intensity).toBeCloseTo(127.74715398442, 6);
    camera.lookAt(-1302, 20, 1718); pool.update(camera, 1);
    settleLights(pool, camera);
    expect(pool.active.value.x).toBe(2);
    expect(pool.lights[0].intensity).toBe(1050);
    pool.dispose();
  });

  it('hands adjacent facades over at zero power and keeps shadow maps static while fading', () => {
    const pool = new ShanghaiFacadeLighting(false), root = new THREE.Group();
    for (const x of [-60, 60]) {
      const building = new THREE.Group(); building.position.x = x;
      building.userData.facadeLighting = { width: 40, height: 20 }; root.add(building);
    }
    pool.register(root);
    const camera = new THREE.PerspectiveCamera(); camera.position.set(0, 10, -80); camera.lookAt(-60, 10, 0);
    pool.update(camera, 1);
    const positions = pool.lights.map(l => l.position.toArray()), power = pool.lights[0].intensity;
    pool.lights.forEach(l => { l.shadow.needsUpdate = false; });
    camera.lookAt(60, 10, 0);
    expect(pool.update(camera, 1, .075)).toBe(false);
    expect(pool.active.value.toArray()).toEqual([1, .75]);
    expect(pool.lights[0].intensity).toBe(power * .75);
    expect(pool.lights.map(l => l.position.toArray())).toEqual(positions);
    expect(pool.lights.every(l => !l.shadow.needsUpdate)).toBe(true);
    pool.update(camera, 1, .075); pool.update(camera, 1, .075);
    expect(pool.update(camera, 1, .075)).toBe(true);
    expect(pool.active.value.toArray()).toEqual([2, 0]);
    expect(pool.lights.every(l => l.intensity === 0 && l.shadow.needsUpdate)).toBe(true);
    expect(pool.lights[0].position.toArray()).toEqual([45, 5.5, -12]);
    expect(pool.transitioning).toBe(true);
    pool.lights.forEach(l => { l.shadow.needsUpdate = false; });
    expect(pool.update(camera, 1, .075)).toBe(false);
    expect(pool.active.value.toArray()).toEqual([2, .25]);
    expect(pool.lights[0].intensity).toBe(power * .25);
    settleLights(pool, camera);
    expect(pool.active.value.toArray()).toEqual([2, 1]);
    expect(pool.lights.every(l => !l.shadow.needsUpdate)).toBe(true);
    pool.dispose();
  });

  it('reverses an interrupted fade without teleporting lamps or flickering at the aim boundary', () => {
    const pool = new ShanghaiFacadeLighting(true), root = new THREE.Group();
    root.userData.facadeLighting = { width: 40, height: 20 }; pool.register(root);
    const camera = new THREE.PerspectiveCamera(); camera.position.set(0, 10, -100); camera.lookAt(0, 10, 0);
    pool.update(camera, 1); const positions = pool.lights.map(l => l.position.toArray());
    camera.lookAt(0, 10, -200); pool.update(camera, 1, .075);
    expect(pool.active.value.toArray()).toEqual([1, .75]);
    camera.lookAt(0, 10, 0); pool.update(camera, 1, .0375);
    expect(pool.active.value.toArray()).toEqual([1, .875]);
    for (const invalid of [NaN, Infinity, -1, 0]) {
      pool.update(camera, 1, invalid); expect(pool.active.value.toArray()).toEqual([1, .875]);
    }
    pool.update(camera, 1, .0375);
    expect(pool.active.value.toArray()).toEqual([1, 1]); expect(pool.transitioning).toBe(false);
    expect(pool.lights.map(l => l.position.toArray())).toEqual(positions);
    camera.lookAt(0, 10, -200); pool.update(camera, 1, 100);
    expect(pool.active.value.y).toBeCloseTo(2 / 3, 10);
    settleLights(pool, camera); expect(pool.active.value.toArray()).toEqual([-1, 0]);
    camera.lookAt(0, 10, 0); pool.update(camera, 1, .075);
    expect(pool.active.value.toArray()).toEqual([1, 0]); expect(pool.transitioning).toBe(true);
    settleLights(pool, camera); expect(pool.active.value.toArray()).toEqual([1, 1]);
    pool.dispose();
  });

  it('advances the same light fade at different frame rates while weather is paused', () => {
    const weights: number[] = [];
    for (const hz of [30, 60, 120]) {
      const pool = new ShanghaiFacadeLighting(false), root = new THREE.Group();
      root.userData.facadeLighting = { width: 40, height: 20 }; pool.register(root);
      const scene = Object.create(ShanghaiScene.prototype) as ShanghaiScene;
      Object.assign(scene, { facadeLighting: pool, night: { value: 1 }, lastTime: 0, elapsed: 0 });
      const camera = new THREE.PerspectiveCamera(); camera.position.set(0, 10, -100); camera.lookAt(0, 10, 0);
      scene.update(1000, false, camera, new THREE.Vector3());
      camera.lookAt(0, 10, -200);
      for (let frame = 1; frame <= hz * .2; frame++) scene.update(1000 + frame * 1000 / hz, false, camera, new THREE.Vector3());
      weights.push(pool.active.value.y);
      expect(scene['elapsed']).toBe(0); expect(scene.lightingTransitioning).toBe(true);
      settleLights(pool, camera); expect(scene.lightingTransitioning).toBe(false);
      pool.dispose();
    }
    for (const weight of weights) expect(weight).toBeCloseTo(1 / 3, 10);
  });

  it('bundles every inscription glyph with finite, bounded raised lettering', () => {
    const font = new FontLoader().parse(JSON.parse(readFileSync(new URL('../public/assets/space/shanghai-v1/sign-font.json', import.meta.url), 'utf8')));
    const bund = signage.flatMap(s => [...s.lines.map(l => l.text), ...(s.blade ? [s.blade.text, s.blade.english] : [])]);
    const glyphs = new Set([...bund, ...Object.values(inscriptions)].join(''));
    expect(Object.keys(font.data.glyphs).sort()).toEqual([...glyphs].sort());
    for (const item of signage) for (const line of [...item.lines, ...(item.blade ? [{text:item.blade.text,height:1.45,width:1.6},{text:item.blade.english,height:.28,width:1.95}] : [])]) {
      const geometry = shanghaiSignLetters(font, line.text, line.height, line.width);
      geometry.computeBoundingBox();
      const size = geometry.boundingBox!.getSize(new THREE.Vector3());
      expect(size.x).toBeLessThanOrEqual(line.width + .00001);
      expect(size.y).toBeLessThanOrEqual(line.height + .00001);
      expect(size.z).toBeCloseTo(.051, 5);
      for (const name of ['position','normal','uv']) expect(Array.from(geometry.getAttribute(name).array).every(Number.isFinite)).toBe(true);
      geometry.dispose();
    }
    for (const [text, height, width] of [['',1,1],[' ',1,1],['?',1,1],['A',0,1],['A',1,-1],['A',NaN,1],['A',1,Infinity]] as const) expect(()=>shanghaiSignLetters(font,text,height,width)).toThrow();
  });

  it('attaches physical signage to all 16 photographed buildings and keeps empty regions allocation-free', () => {
    const font = new FontLoader().parse(JSON.parse(readFileSync(new URL('../public/assets/space/shanghai-v1/sign-font.json', import.meta.url), 'utf8')));
    const material = () => new THREE.MeshStandardMaterial();
    let allocated = 0;
    addShanghaiSigns(new THREE.Group(), font, () => { allocated++; return material(); });
    expect(allocated).toBe(0);
    const root = createShanghaiArchitecture(data.polygons, material, data.roads);
    addShanghaiSigns(root, font, material);
    root.updateMatrixWorld(true);
    expect(signage).toHaveLength(16);
    for (const item of signage) {
      const signs = root.getObjectByName(`Bund ${item.building} physical signage`)!;
      expect(signs.userData.signTexts).toEqual([...item.lines.map(l=>l.text), ...(item.blade ? [item.blade.text,item.blade.english] : [])]);
      expect(signs.parent?.name).not.toBe('');
      const bounds = new THREE.Box3().setFromObject(signs);
      expect([...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite)).toBe(true);
      signs.traverse(o => { if(o instanceof THREE.Mesh) expect(o.geometry.getAttribute('position').count).toBeGreaterThan(0); });
    }
    const peace = root.getObjectByName('Bund 20 physical signage')!;
    // Both faces of the projecting blade are solid and visible from the street.
    for(const side of [-1,1]) {
      const hits = new THREE.Raycaster(new THREE.Vector3(-1318.7 + side * 2, 12.1, 1383.2), new THREE.Vector3(-side,0,0)).intersectObject(peace,true);
      expect(hits.length).toBeGreaterThan(0);
      expect(hits[0].distance).toBeLessThan(2);
      const cap = (dz: number) => new THREE.Raycaster(new THREE.Vector3(-1318.7 + side * 2, 17.96, 1383.2 + dz), new THREE.Vector3(-side,0,0)).intersectObject(peace,true);
      expect(cap(0).length).toBeGreaterThan(0);
      for (const dz of [-1.1,1.1]) expect(cap(dz)).toHaveLength(0);
    }
    root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();(o.material as THREE.Material).dispose();}});
  });

  it('respects forward, reverse and two-way streets and excludes pedestrian routes and tunnels', () => {
    const road: ShanghaiRoad = { kind: 'residential', bridge: false, width: 8, points: [[0,0],[0,0],[0,100]] };
    const position = new THREE.Vector3(), direction = new THREE.Vector3();
    const tracks = shanghaiTrafficTracks([road, {...road, oneway:1}, {...road, oneway:-1}]);
    expect(tracks).toHaveLength(4);
    for(const [i,x,z,dz] of [[0,-2,25,1],[1,2,75,-1],[2,0,25,1],[3,0,75,-1]]) {
      sampleShanghaiTraffic(tracks[i],25,position,direction);
      expect(position.toArray()).toEqual([x,-.64,z]); expect(direction.toArray()).toEqual([0,0,dz]);
    }
    for(const invalid of [{...road,kind:'footway'}, {...road,layer:-1}, {...road,width:4}, {...road,points:[[0,0],[0,0]] as [number,number][]}]) expect(shanghaiTrafficTracks([invalid])).toEqual([]);
    sampleShanghaiTraffic(tracks[2],-1,position,direction); expect(position.z).toBe(0);
    sampleShanghaiTraffic(tracks[2],101,position,direction); expect(position.z).toBe(100);
  });

  it('uses the rendered road elevations for every traffic track and connects only matching endpoints', () => {
    const tracks = shanghaiTrafficTracks(data.roads), heights = shanghaiRoadElevations(data.roads);
    // Keep the original track indices stable. Westbound Dongchang turns north
    // on Fucheng and rejoins Shibu Street instead of entering the ferry access.
    const base = 4517, west = [12655537, 1126658995, 961322851, 1192341097, 1298335698, 1126658976];
    expect(tracks).toHaveLength(base + west.length);
    for (const [i, id] of west.entries()) {
      const leg = tracks[base + i];
      expect(data.roads[leg.road].id).toBe(id);
      expect(leg.localOrigin).toBe(base);
      expect(leg.next.map(j => data.roads[tracks[j].road].id)).toEqual([west[i + 1] ?? 10211620]);
    }
    const position = new THREE.Vector3(), direction = new THREE.Vector3();
    for(const track of tracks) {
      const road=data.roads[track.road];
      // The post office and Zhapu bridges have surveyed deck stations,
      // including both approaches. They replace the coarse map vertices.
      const deck = postBridgeTrack(road) ?? zhapuBridgeTrack(road);
      if (deck) {
        if (road.oneway === -1 || (!road.oneway && track.points[0].equals(deck.at(-1)!))) deck.reverse();
        expect(track.points).toEqual(deck);
      } else if (road.id === west[0]) {
        // Enter after both Dongtai Road crossings, on the last mapped segment.
        expect(track.points.map(({ x, z }) => [x, z])).toEqual(road.points.slice(2));
      } else if (road.oneway===1) expect(track.points[0].x).toBe(road.points[0][0]);
      for(let i=0;i<track.points.length;i++) {
        const p=track.points[i], ri=road.points.findIndex(([x,z])=>x===p.x&&z===p.z);
        expect(p.y).toBe(deck ? deck[i].y : heights[track.road][ri]);
        sampleShanghaiTraffic(track,track.distances[i],position,direction);
        expect(position.toArray().every(Number.isFinite)).toBe(true);
        expect(position.y).toBeCloseTo(p.y,6);
        expect(Math.hypot(position.x-p.x,position.z-p.z)).toBeLessThanOrEqual(road.width/2);
      }
      for(const next of track.next) {
        expect(tracks[next].road).not.toBe(track.road);
        expect(tracks[next].points[0].toArray()).toEqual(track.points.at(-1)!.toArray());
      }
    }
  });

  it('moves finite instanced cars, stays paused at the same time and caps desktop and narrow allocations', () => {
    for(const [narrow,count] of [[false,820],[true,300]] as const) {
      const traffic=new ShanghaiTraffic(data.roads,()=>new THREE.MeshStandardMaterial(),narrow);
      expect(traffic.root.userData.trafficDensity).toBe('low');
      expect(traffic.root.userData.cars).toBe(count); expect(traffic.root.children).toHaveLength(7);
      const meshes=traffic.root.children as THREE.InstancedMesh[];
      const before=Array.from(meshes[0].instanceMatrix.array);
      traffic.update(.05);
      const moved=Array.from(meshes[0].instanceMatrix.array);
      expect(moved.every(Number.isFinite)).toBe(true); expect(moved).not.toEqual(before);
      const version = meshes[0].instanceMatrix.version;
      const visibility = meshes[0].geometry.getAttribute('trafficVisibility');
      const visibilityVersion = (visibility as THREE.InstancedBufferAttribute).version;
      traffic.update(.05); expect(Array.from(meshes[0].instanceMatrix.array)).toEqual(moved);
      expect(meshes[0].instanceMatrix.version).toBe(version);
      expect((visibility as THREE.InstancedBufferAttribute).version).toBe(visibilityVersion);
      traffic.update(.1); expect(meshes[0].instanceMatrix.version).toBe(version + 1);
      for(const mesh of meshes) {
        expect(mesh.count).toBe(count); expect(mesh.instanceMatrix).toBe(meshes[0].instanceMatrix);
        expect(mesh.boundingSphere!.radius).toBeGreaterThan(0);
        mesh.dispose(); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose();
      }
    }
    let allocated=0;
    const empty=new ShanghaiTraffic([],()=>{allocated++; return new THREE.MeshStandardMaterial();},false);
    empty.update(1); expect(empty.root.children).toEqual([]); expect(allocated).toBe(0);
  });

  it('keeps boat buffers and bounds unchanged while paused, with camera lighting still updating', () => {
    const city = Object.create(ShanghaiScene.prototype) as ShanghaiScene;
    const boats = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 1, 4), new THREE.MeshBasicMaterial(), 3);
    const route = HuangpuSailing.route([[0,0], [1000,0]]);
    const lighting = { update: vi.fn(() => false), transitioning: false };
    Object.assign(city, { boats, boatDetails: [], sailing: new HuangpuSailing(), distance: 0,
      elapsed: 0, lastTime: 0, route, night: { value: 0 }, facadeLighting: lighting });
    const camera = new THREE.PerspectiveCamera(), target = new THREE.Vector3();
    const bounds = vi.spyOn(boats, 'computeBoundingSphere');
    try {
      city.update(100, false, camera, target);
      const version = boats.instanceMatrix.version, matrix = Array.from(boats.instanceMatrix.array);
      camera.position.set(200, 100, 300);
      city.update(200, false, camera, target);
      expect(boats.instanceMatrix.version).toBe(version);
      expect(Array.from(boats.instanceMatrix.array)).toEqual(matrix);
      expect(bounds).toHaveBeenCalledTimes(1); expect(lighting.update).toHaveBeenCalledTimes(2);
      city.update(300, true, camera, target);
      expect(boats.instanceMatrix.version).toBe(version + 1); expect(bounds).toHaveBeenCalledTimes(2);
      expect(Array.from(boats.instanceMatrix.array)).not.toEqual(matrix);
    } finally { boats.dispose(); boats.geometry.dispose(); (boats.material as THREE.Material).dispose(); }
  });

  it('validates optional OSM traffic metadata while preserving older maps', () => {
    const road={kind:'secondary',bridge:false,width:8,points:[[0,0],[0,100]]};
    for(const oneway of [undefined,-1,0,1]) expect(()=>validateShanghaiData({...data,roads:[{...road,oneway}]})).not.toThrow();
    for(const metadata of [{oneway:2},{oneway:'yes'},{lanes:0},{lanes:13},{lanes:1.5},{lanes:'2'}]) expect(()=>validateShanghaiData({...data,roads:[{...road,...metadata}]})).toThrow('Invalid Shanghai map');
  });

  it('clips the waterfront promenade around roads, water and narrow obstacles', () => {
    const root=createBundStreets([
      { name:'中山东一路',width:7,bridge:false,kind:'secondary',points:[[-1280,1250],[-1280,1370]] },
      { id:909213000,kind:'footway',width:2,bridge:false,points:[[-1240,1250],[-1240,1370]] },
      { width:8,bridge:false,kind:'residential',points:[[-1310,1310],[-1240,1310]] },
    ],[
      {id:'river',kind:'water',points:[[-1237,1200],[-1200,1200],[-1200,1400],[-1237,1400]]},
      {id:'small-obstacle',kind:'building',points:[[-1245,1340],[-1244.8,1340],[-1244.8,1340.2],[-1245,1340.2]]},
    ],()=>new THREE.MeshStandardMaterial());
    root.updateMatrixWorld(true);
    const probe=(x:number,z:number)=>new THREE.Raycaster(new THREE.Vector3(x,1,z),new THREE.Vector3(0,-1,0)).intersectObject(root,true).filter(hit=>Math.abs(hit.point.y+.44)<.001);
    expect(probe(-1250,1270)[0].point.y).toBeCloseTo(-.44,4);
    // The last slab must reach the road margin, without whole-strip steps.
    expect(probe(-1275.8,1270)[0].point.y).toBeCloseTo(-.44,4);
    expect(probe(-1276.2,1270)).toEqual([]);
    for(const [x,z] of [[-1280,1270],[-1250,1310],[-1235,1270],[-1244.9,1340.1]]) expect(probe(x,z).length,`${x},${z}`).toBe(0);
    root.traverse(o=>{if(o instanceof THREE.Mesh){
      for(const name of ['position','normal','uv']) expect(Array.from(o.geometry.getAttribute(name).array).every(Number.isFinite)).toBe(true);
      o.geometry.dispose();(o.material as THREE.Material).dispose();
    }});
  });

  it('keeps illuminated quays on the acquired central Huangpu banks, leaving the navigation channel open', () => {
    const root = createShanghaiQuays(data.polygons, () => new THREE.MeshStandardMaterial());
    expect(root.userData.segments).toBe(252);
    expect(root.children).toHaveLength(2);
    root.updateMatrixWorld(true);
    // The two former lit barriers crossed the tributary, away from
    // the main channel's centreline. Probe both spans as well.
    const mouths = [[-1193.45, 954.35], [-1175.3, 908.55]];
    for (const [x, z] of [...mouths, ...data.river.filter(p => p[1] > 700 && p[1] < 2600)]) {
      expect(new THREE.Raycaster(new THREE.Vector3(x, 10, z), new THREE.Vector3(0, -1, 0)).intersectObject(root, true)).toHaveLength(0);
    }
    const bounds = new THREE.Box3().setFromObject(root);
    expect(bounds.min.y).toBeCloseTo(-.65, 5); expect(bounds.max.y).toBeCloseTo(.95, 5);
    expect(bounds.min.z).toBeGreaterThan(699); expect(bounds.max.z).toBeLessThan(2601);
    root.traverse(o => { if (o instanceof THREE.Mesh) { expect(Array.from(o.geometry.getAttribute('position').array).every(Number.isFinite)).toBe(true); o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  });

  it('does not allocate quays for unrelated ponds, missing banks or degenerate segments', () => {
    let allocations = 0;
    const factory = () => { allocations++; return new THREE.MeshStandardMaterial(); };
    const pond = { id: 'pond', kind: 'water' as const, points: [[0, 1000], [0, 1000], [10, 1020]] as [number, number][] };
    for (const polygons of [[], [pond], [{ ...pond, id: 'way/71118583', points: [[0, 1000], [0, 1000], [0, 1000]] as [number, number][] }]]) expect(createShanghaiQuays(polygons, factory).children).toHaveLength(0);
    expect(allocations).toBe(0);
  });

  it('keeps the night-window atlas deterministic, filtered and mostly unlit', () => {
    const office = shanghaiWindowTexture(true), home = shanghaiWindowTexture(false), repeat = shanghaiWindowTexture(true);
    expect(office.image.data).toEqual(repeat.image.data);
    for (const texture of [office, home]) {
      expect(texture.image.width).toBe(256); expect(texture.image.height).toBe(512);
      expect(texture.minFilter).toBe(THREE.LinearMipmapLinearFilter);
      expect(texture.generateMipmaps).toBe(true);
      expect(texture.wrapS).toBe(THREE.RepeatWrapping); expect(texture.wrapT).toBe(THREE.RepeatWrapping);
      const bytes = texture.image.data!;
      let lit = 0;
      for (let i = 0; i < bytes.length; i += 4) if (bytes[i]) lit++;
      expect(lit).toBe(texture === office ? 21660 : 20676);
    }
    for (const texture of [office, home, repeat]) texture.dispose();
  });

  it('keeps the three supertalls at documented heights with finite batched geometry', () => {
    const root = createShanghaiSupertalls(() => new THREE.MeshStandardMaterial(), windows);
    root.updateMatrixWorld(true);
    for (const [name, height] of [['Jin Mao Tower', 420.5], ['Shanghai World Financial Center', 492], ['Shanghai Tower', 632]] as const) {
      const building = root.getObjectByName(name)!;
      const bounds = new THREE.Box3().setFromObject(building);
      // Mullion thickness can extend under 0.5 m past the crown centreline.
      expect(bounds.max.y - building.position.y).toBeCloseTo(height, 0);
      expect(building.position.y).toBe(-.65);
      expect(bounds.min.y - building.position.y).toBeCloseTo(0, 0);
    }
    let meshes = 0;
    root.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      meshes++;
      for (const attribute of ['position', 'normal', 'uv']) expect(o.geometry.getAttribute(attribute).array.every(Number.isFinite)).toBe(true);
      expect((o.material as THREE.MeshStandardMaterial).map).toBe(null);
      o.geometry.dispose(); (o.material as THREE.Material).dispose();
    });
    expect(meshes).toBe(58);
  });

  it('keeps the SWFC trapezoidal portal open from both faces with solid jambs and roof', () => {
    const root = createShanghaiSupertalls(() => new THREE.MeshStandardMaterial(), windows);
    root.updateMatrixWorld(true);
    const building = root.getObjectByName('Shanghai World Financial Center')!;
    for (const side of [-1, 1]) {
      const probe = (x: number, y: number) => new THREE.Raycaster(
        building.localToWorld(new THREE.Vector3(x, y, side * 100)),
        new THREE.Vector3(0, 0, -side).transformDirection(building.matrixWorld),
      ).intersectObject(building, true);
      expect(probe(0, 460)).toEqual([]);
      expect(probe(26, 468)).toEqual([]); // opening is wider at the top
      expect(probe(26, 448).length > 0).toBe(true);
      for (const [x, y] of [[29, 460], [-29, 460], [0, 485], [0, 430], [0, 439], [0, 472]]) expect(probe(x, y).length > 0).toBe(true);
    }
    root.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  });

  it('leaves Shanghai Tower crown open with its inner roof below the sloping glass rim', () => {
    const root = createShanghaiSupertalls(() => new THREE.MeshStandardMaterial(), windows);
    root.updateMatrixWorld(true);
    const tower = root.getObjectByName('Shanghai Tower')!;
    const fromAbove = (x: number) => {
      const ray = new THREE.Raycaster(tower.localToWorld(new THREE.Vector3(x, 700, 0)), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObject(tower, true)[0];
      return [hit.object.name, tower.worldToLocal(hit.point.clone()).y] as const;
    };
    // A solid replacement for the crown, service cap or light well would
    // hide the sculpture from the axial ray. Just outside it the cap is solid.
    const [centre, eyeHeight] = fromAbove(0);
    expect(centre).toBe('Shanghai Tower cast amber glass');
    expect(eyeHeight).toBeCloseTo(591.1, 0);
    expect(fromAbove(2.91)[1]).toBeCloseTo(605.99, 2);
    expect(fromAbove(18)[1]).toBeCloseTo(561.25, 2);
    root.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  });

  it('renders separate Bund carriageways without narrowing bridges or unrelated streets', () => {
    const base: ShanghaiRoad = { name: '中山东一路', width: 11.5, bridge: false, points: [[-1280, 1250], [-1280, 1370]] };
    for (const [road, width] of [[base, 7], [{ ...base, bridge: true }, 11.5], [{ ...base, name: '其他道路' }, 11.5]] as const) {
      const root = createShanghaiRoads([road], () => new THREE.MeshStandardMaterial());
      const mesh = root.children.at(-1) as THREE.Mesh;
      mesh.geometry.computeBoundingBox();
      expect(mesh.geometry.boundingBox!.max.x - mesh.geometry.boundingBox!.min.x).toBe(width);
      root.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
    }
  });

  it('keeps road light spacing continuous through bends and excludes narrow paths', () => {
    for (const [width, lit] of [[8, true], [3, false]] as const) {
      const root = createShanghaiRoads([{ kind: 'residential', width, bridge: false, points: [[0, 0], [34, 0], [34, 0], [34, 68]] }], () => new THREE.MeshStandardMaterial());
      const geometry = (root.children[0] as THREE.Mesh).geometry;
      const position = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
      expect(position.count).toBe(12); expect(uv.count).toBe(position.count);
      expect(Array.from({ length: uv.count }, (_, i) => uv.getX(i))).toEqual(lit ? [0, 0, 1, 0, 1, 1, 1, 1, 3, 1, 3, 3] : Array(12).fill(-1000));
      expect(Array.from({ length: uv.count }, (_, i) => uv.getY(i))).toEqual([-1, 1, 1, -1, 1, -1, -1, 1, 1, -1, 1, -1]);
      root.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
    }
  });

  it('keeps Bund paving out of roads and buildings, and renders upward-facing paint decals', () => {
    const root = createBundStreets([
      { name: '中山东一路', width: 11.5, bridge: false, points: [[-1280, 1250], [-1280, 1370]] },
      { id: 178412507, kind: 'footway', width: 2, bridge: false, points: [[-1292, 1250], [-1292, 1370]] },
      { id: 178412509, kind: 'footway', width: 2, bridge: false, points: [[-1296, 1290], [-1268, 1290]] },
      { width: 8, bridge: false, points: [[-1340, 1310], [-1240, 1310]] },
    ], [{ id: 'test-building', kind: 'building', points: [[-1296, 1340], [-1288, 1340], [-1288, 1350], [-1296, 1350]] }], () => new THREE.MeshStandardMaterial());
    root.updateMatrixWorld(true);
    const probe = (x: number, z: number) => new THREE.Raycaster(new THREE.Vector3(x, 1, z), new THREE.Vector3(0, -1, 0)).intersectObject(root, true);
    expect(probe(-1292, 1270)[0].point.y).toBeCloseTo(-.44, 4);
    expect(probe(-1292, 1310)).toEqual([]); // side street remains passable
    expect(probe(-1292, 1345)).toEqual([]); // no slab through a building
    const paint = root.children.filter(o => (o as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material.polygonOffset) as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[];
    expect(paint.length).toBe(1);
    for (const mesh of paint) {
      expect(mesh.material.depthTest).toBe(true); // buildings can still occlude paint
      expect(mesh.castShadow).toBe(false);
      const positions = mesh.geometry.getAttribute('position'), normals = mesh.geometry.getAttribute('normal');
      for (let i = 0; i < positions.count; i++) {
        expect(positions.getY(i)).toBeCloseTo(-.61, 4);
        expect(normals.getY(i)).toBe(1); // no vertical beams standing in the road
      }
    }
    root.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  });

  it('does not allocate Bund street furniture without a ground-level Bund road', () => {
    let allocated = 0;
    const material = () => { allocated++; return new THREE.MeshStandardMaterial(); };
    expect(createBundStreets([], [], material).children).toEqual([]);
    expect(createBundStreets([{ name: '中山东一路', bridge: true, width: 7, points: [[-1280, 1250], [-1280, 1370]] }], [], material).children).toEqual([]);
    expect(allocated).toBe(0);
  });

  it('keeps every elevated junction continuous and all ramp grades finite', () => {
    const heights = shanghaiRoadElevations(data.roads), junctions = new Map<string, number>();
    const steep: { id: number | undefined; grade: number }[] = [];
    data.roads.forEach((r, index) => r.points.forEach((p, j) => {
      const h = heights[index][j];
      expect(Number.isFinite(h)).toBe(true);
      const key = p.join(',');
      if (r.bridge) {
        if (junctions.has(key)) expect(h).toBe(junctions.get(key));
        junctions.set(key, h);
        if (j) {
          const length = Math.hypot(p[0] - r.points[j - 1][0], p[1] - r.points[j - 1][1]);
          const grade = length > .01 ? Math.abs(h - heights[index][j - 1]) / length : 0;
          if (grade > .16) steep.push({ id: r.id, grade });
        }
      }
    }));
    expect(steep).toEqual([]);
    for (const [id, maximum] of [[730934055, 11947], [914661635, 12000]]) {
      const index = data.roads.findIndex(r => r.id === id);
      // Actual East Bank foot/cycle bridges overlap Nanpu in plan, beneath its 48.4 m deck.
      expect(Math.round(Math.max(...heights[index]) * 1000)).toBe(maximum);
      expect(heights[index][0]).toBe(-.64);
      expect(heights[index].at(-1)).toBe(-.64);
    }
  });

  it('follows both carriageways, keeps the gaze independent and dismounts on the timber deck', () => {
    const roads=bundRoads(data.roads)!;
    expect(roads.bund).toHaveLength(2);
    expect(bundRoads([])).toBeUndefined();
    for(const line of roads.bund) {
      expect(line.length).toBeGreaterThan(1380);
      expect(line.length).toBeLessThan(1410);
      const arrival=line.sample(line.stops.regent,'car',0);
      expect(Math.hypot(arrival.p.x+1109.4,arrival.p.z-819.5)).toBeLessThan(2);
      expect(line.sample(line.stops.bridge,'car',0).p.y).toBeCloseTo(6.2,3);
      const centre = line.nearest(-1271.75,900.15);
      const sample = line.sample(centre,'bike',0);
      expect(sample.p.y).toBeCloseTo(6.2,3);
      expect(sample.half-sample.offset).toBeGreaterThan(1.1);
      expect(sample.offset).toBeGreaterThan(line.sample(centre,'car',0).offset);
    }
    const rider=new BundJourney(roads,'bike',new THREE.Vector3(-1271.75,8,900.15));
    const none=new Set<string>();
    expect(rider.tick(0,none,false).info).toMatchObject({auto:false,speed:0,stop:'bridge'});
    const first=rider.base.clone();
    const heading=rider.rotation.clone();
    const nearWindow=rider.gaze.clone();
    rider.look(1.28,.05);
    rider.tick(.04,none,false);
    expect(rider.base.equals(first)).toBe(true);
    expect(rider.rotation.equals(heading)).toBe(true);
    expect(rider.gaze.angleTo(nearWindow)).toBeGreaterThan(1);
    const promenade=new BundPromenade(roads,rider.eye,new THREE.Vector3(0,0,1));
    const before=promenade.at();
    expect(before.y).toBeCloseTo(6.523,3);
    expect(before.distanceTo(first)).toBeGreaterThan(3);
    expect(promenade.move(0,.1)[2]).toBeGreaterThan(before.z);
    for(let i=0;i<70;i++)rider.tick(.05,new Set(['forward','left']),false);
    expect(rider.base.distanceTo(first)).toBeGreaterThan(10);
    rider.action('pause');
    expect(rider.tick(.05,none,false).speed).toBe(0);
    rider.change('car');
    expect(rider.tick(.05,none,false).info?.auto).toBe(true);
    rider.action('turn');
    expect(rider.tick(.05,none,false).info?.reverse).toBe(true);
    expect(rider.base.x).toBeGreaterThan(first.x-2);
    rider.action('auto');
    expect(rider.tick(.04,none,false).moving).toBe(false);
  });

  it('returns the drone to its saved position, bearing and lens from a circle or a nadir shot',()=>{
    const camera=new THREE.PerspectiveCamera(54);
    const origin=new THREE.Vector3(-1269,19,860), focus=new THREE.Vector3(-1111,18,855);
    const target=focus.clone();
    camera.position.copy(origin);
    camera.lookAt(target);
    const flight=new BundDrone(camera,target);
    flight.action('circle');
    flight.tick(1,10);
    expect(camera.position.distanceTo(origin)).toBeGreaterThan(100);
    flight.action('down');
    expect(flight.automatic).toBe(false);
    expect(camera.getWorldDirection(new THREE.Vector3()).y).toBeLessThan(-.9999);
    flight.action('horizon');
    expect(camera.getWorldDirection(new THREE.Vector3()).y).toBeCloseTo(0);
    flight.action('home');
    expect(camera.position.equals(origin)).toBe(true);
    expect(target.equals(focus)).toBe(true);
    expect(camera.fov).toBe(54);
    flight.action('flyby');
    flight.tick(2,10);
    const hover=camera.position.clone();
    flight.action('flyby');
    flight.tick(10,10);
    expect(camera.position.equals(hover)).toBe(true);
    flight.action('flyby');
    for (let i=0; i<780 && flight.automatic; i++) {
      const start=camera.position.clone();
      flight.tick(.1,10);
      expect(start.distanceTo(camera.position)).toBeLessThan(1.08);
      expect(camera.position.distanceTo(target)).toBeGreaterThan(20);
    }
    expect(flight.plan).toBeNull();
    expect(camera.position.distanceTo(new THREE.Vector3(-1037,54,904))).toBeLessThan(.001);
    flight.action('home');
    expect(camera.position.equals(origin)).toBe(true);
  });

  it('restores near glass and keeps rain off the Regent beds and the lobby',()=>{
    const refractive=new THREE.MeshPhysicalMaterial({transmission:.97});
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(),refractive);
    const owned=new Set<THREE.Material>([refractive]);
    const update=shanghaiDistantGlass(mesh,owned);
    update(new THREE.Vector3(0,0,800));
    expect(mesh.material.transmission).toEqual(0);
    expect(refractive.transmission).toEqual(.97);
    update(new THREE.Vector3(0,0,418));
    expect(mesh.material.transmission).toEqual(0);
    update(new THREE.Vector3(0,0,291));
    expect(mesh.material).toBe(refractive);
    mesh.geometry.dispose();
    owned.forEach(m=>m.dispose());
    for(const key of ['regentRoom','regentLobby','regentSuite','regentBallroom','regentBreakfast','broadwayHall'] as const) {
      const [x,y,z]=SHANGHAI_VIEWS[key].camera;
      expect(bundRoof(x,z),key).toBeGreaterThan(y);
    }
    for(const key of ['regentCafe','broadwayTea','waibaiduWalk'] as const) {
      const [x,y,z]=SHANGHAI_VIEWS[key].camera;
      expect(bundRoof(x,z),key).toBeLessThan(y);
    }
  });

  it('carries both directions of traffic over the Waibaidu steel deck and down the approach roads', () => {
    const levels = shanghaiRoadElevations(data.roads);
    const bridge = data.roads.findIndex(r => r.id === 27498117);
    expect(levels[bridge]).toEqual([6.2, 6.2]);
    for (const id of [144968539, 144960887]) {
      const i = data.roads.findIndex(r => r.id === id);
      expect(Math.max(...levels[i])).toBe(6.2);
      expect(Math.min(...levels[i])).toBeGreaterThan(2);
      const [a, b] = data.roads[i].points;
      expect(Math.abs(levels[i][0]-levels[i][1]) / Math.hypot(a[0]-b[0], a[1]-b[1])).toBeLessThan(.16);
    }
    const crossing = shanghaiTrafficTracks(data.roads).filter(track => track.road === bridge);
    expect(crossing).toHaveLength(2);
    for (const track of crossing) {
      expect(track.next.length).toBeGreaterThan(0);
      expect(track.points.every(p => p.y === 6.2)).toBe(true);
    }
  });

  it('grounds an isolated approach gradually and preserves separate stacked crossings', () => {
    const roads: ShanghaiRoad[] = [
      { points: [[0, 1990], [0, 2000]], width: 8, bridge: false },
      { points: [[0, 2000], [0, 2100], [0, 2200]], width: 8, bridge: true, layer: 2 },
      { points: [[-100, 2100], [100, 2100]], width: 8, bridge: true, layer: 3 },
    ];
    expect(shanghaiRoadElevations(roads)).toEqual([[-.64, -.64], [-.64, 3.86, 8.36], [36, 36]]);
  });

  it('builds engineering-sized bridge decks and exposes the underside of elevated roads', () => {
    const material = () => new THREE.MeshStandardMaterial();
    const bridges = createShanghaiBridges(material);
    for (const [name, length, width] of [['Nanpu Bridge', 846, 30.35], ['Lupu Bridge', 750, 40], ['Waibaidu Bridge', 107, 18]] as const) {
      const bridge = bridges.getObjectByName(name)!;
      // The first batch is the asphalt surface, measured in each bridge's local frame.
      const deck = (bridge.children[0] as THREE.Mesh).geometry;
      deck.computeBoundingBox();
      expect(deck.boundingBox!.max.z - deck.boundingBox!.min.z).toBeCloseTo(length, 4);
      expect(deck.boundingBox!.max.x - deck.boundingBox!.min.x).toBeCloseTo(width, 4);
    }
    const roads = createShanghaiRoads([{ points: [[-600, 4850], [-600, 4860]], width: 8, bridge: true }], material);
    const ray = new THREE.Raycaster(new THREE.Vector3(-600, 0, 4855), new THREE.Vector3(0, 1, 0));
    roads.updateMatrixWorld(true);
    expect(ray.intersectObject(roads, true).length > 0).toBe(true);
    for (const root of [bridges, roads]) root.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  });

  it('reconstructs the mapped buildings while keeping hotel courtyards and the Tomson pool open', () => {
    const architecture = createShanghaiArchitecture(data.polygons, () => new THREE.MeshStandardMaterial(), data.roads);
    expect(architecture.children.map(o => o.name)).toEqual([
      'Tomson Riviera relation/12966760', 'Tomson Riviera relation/12966761',
      'Tomson Riviera way/964405391', 'Tomson Riviera way/964405392', 'Fairmont Peace Hotel',
      'Shanghai Customs House', 'HSBC Building Bund', 'Tomson Riviera podium and garden', 'Bund photographic reconstructions',
    ]);
    const peace = architecture.getObjectByName('Fairmont Peace Hotel')!;
    architecture.updateMatrixWorld(true);
    expect(new THREE.Box3().setFromObject(peace).max.y).toBe(77);
    const customs = architecture.getObjectByName('Shanghai Customs House')!;
    expect(new THREE.Box3().setFromObject(customs).max.y).toBeCloseTo(79.2, 4);
    const hsbc = architecture.getObjectByName('HSBC Building Bund')!;
    expect(new THREE.Box3().setFromObject(hsbc).max.y).toBeCloseTo(46.3, 4);
    // Raycast the assembled buildings, including cornices and door furniture.
    // Bund 12 keeps only the fanlight above the walkable central doorway.
    const entrance = new THREE.Raycaster(hsbc.localToWorld(new THREE.Vector3(-.45, 1.3, -10)),
      new THREE.Vector3(0, 0, 1).transformDirection(hsbc.matrixWorld), 0, 12);
    expect(entrance.intersectObject(hsbc, true)).toHaveLength(0);
    // Window panes sit behind the masonry; a plinth must not seal an arched door.
    for (const [building, probes] of [
      [hsbc, [[-28.5, 14.2, .6], [-30, 14.2, -.06], [-6.65, 1.3, .6], [-.45, 4.3, .6], [1.65, 5.35, -.06]]],
      [customs, [[-.55, 17.6, .6], [-10, 17.6, -.06], [-.45, 1.2, .6], [1.65, 5.45, -.06]]],
    ] as const) for (const [x, y, depth] of probes) {
      const origin = building.localToWorld(new THREE.Vector3(x, y, -10));
      const direction = new THREE.Vector3(0, 0, 1).transformDirection(building.matrixWorld);
      const hit = new THREE.Raycaster(origin, direction).intersectObject(building, true)[0];
      expect(hit, `${building.name} opening at ${x},${y}`).toBeDefined();
      expect(building.worldToLocal(hit.point).z, building.name + x + "," + y).toBeCloseTo(depth, 4);
    }
    // The centre arch at No. 12 now opens into the hall. Require both the
    // unobstructed entrance and its glazed fanlight above the spring line.
    const door = new THREE.Vector3(0,0,1).transformDirection(hsbc.matrixWorld);
    const through = (y: number) => new THREE.Raycaster(
      hsbc.localToWorld(new THREE.Vector3(-.45,y,-10)),door,0,14).intersectObject(hsbc,true);
    expect(through(1.3)).toHaveLength(0);
    expect(through(4.15)[0]?.distance).toBeCloseTo(10.6,4);
    const garden = architecture.getObjectByName('Tomson Riviera podium and garden')!;
    const peacePlan = data.polygons.find(p => p.id === 'relation/2376366')!;
    expect(peacePlan.holes).toHaveLength(3);
    const hsbcPlan = data.polygons.find(p => p.id === 'relation/2380996')!;
    expect(hsbcPlan.holes).toHaveLength(1);
    const pool = data.polygons.find(p => p.id === 'way/964405405')!;
    for (const [root, holes] of [[peace, peacePlan.holes!], [hsbc, hsbcPlan.holes!], [garden, [pool.points]]] as const) for (const hole of holes) {
      const x = (Math.min(...hole.map(p => p[0])) + Math.max(...hole.map(p => p[0]))) / 2;
      const z = (Math.min(...hole.map(p => p[1])) + Math.max(...hole.map(p => p[1]))) / 2;
      const ray = new THREE.Raycaster(new THREE.Vector3(x, 100, z), new THREE.Vector3(0, -1, 0));
      expect(ray.intersectObject(root, true)).toHaveLength(0);
    }
    const hourHands: THREE.Object3D[] = [], minuteHands: THREE.Object3D[] = [];
    customs.traverse(o => {
      if (o.name === 'Customs hour hand') hourHands.push(o);
      if (o.name === 'Customs minute hand') minuteHands.push(o);
    });
    expect(hourHands).toHaveLength(4); expect(minuteHands).toHaveLength(4);
    for (const [time, hours, minutes] of [['00:00', 0, 0], ['06:30', 195, 180], ['23:59', 719.5, 354], ['invalid', 270, 0]] as const) {
      setShanghaiClockTime(architecture, time);
      for (const hand of hourHands) expect(hand.rotation.z).toBeCloseTo(-hours * Math.PI / 180, 10);
      for (const hand of minuteHands) expect(hand.rotation.z).toBeCloseTo(-minutes * Math.PI / 180, 10);
    }
    architecture.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  });

  it('omits architecture when its mapped footprint is missing', () => {
    expect(createShanghaiArchitecture([], () => new THREE.MeshStandardMaterial()).children).toHaveLength(0);
  });

  it('replaces the full photographed Bund row without duplicate OSM shells or texture dependencies', () => {
    const root = createBundBuildings(data.polygons, () => new THREE.MeshStandardMaterial());
    expect(root.children.map(o => o.userData.bundNumber)).toEqual([1, 2, 3, 5, 6, 7, 9, 14, 15.1, 15, 16, 17, 18, 19, 23, 24, 26, 27, 28, 29, 33]);
    const ids = root.children.flatMap(o => o.userData.osmIds as string[]);
    expect(new Set(ids).size).toBe(24);
    expect(new Set(ids)).toEqual(BUND_BUILDING_IDS);
    for (const id of ids) {
      expect(data.polygons.some(p => p.id === id), `Missing footprint ${id}`).toBe(true);
      expect(SHANGHAI_ARCHITECTURE_IDS.has(id), `Generic shell would overlap ${id}`).toBe(true);
    }
    let meshes = 0, triangles = 0;
    const materials = new Set<THREE.Material>();
    root.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      meshes++; triangles += (o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3;
      for (const name of ['position', 'normal', 'uv']) expect(Array.from(o.geometry.getAttribute(name).array).every(Number.isFinite)).toBe(true);
      expect((o.material as THREE.MeshStandardMaterial).map).toBe(null);
      materials.add(o.material as THREE.Material); o.geometry.dispose();
    });
    // Keep the 20 other buildings fixed as the former consulate is refined.
    const estate=root.children.find(o=>o.userData.bundNumber===33)!;
    const estateFaces=estate.children.reduce((n,m)=>{
      const {geometry:g}=m as THREE.Mesh;
      return n+(g.index?.count??g.getAttribute('position').count)/3;
    },0);
    expect(estate.userData.spaceBundSite).toBe('waitanyuan');
    expect(estate.children.length).toBeGreaterThan(15);
    expect(estateFaces).toBeGreaterThan(50000);
    expect(meshes-estate.children.length).toBe(100);
    // The Commercial Bank attic now has a 64-sided stairwell cutout.
    expect(triangles-estateFaces).toBe(690448 + 64 + 2);
    for (const m of materials) m.dispose();
  });

  it('keeps the assembled Chartered portico and Gothic pointed windows recessed behind their walls', () => {
    const root = createBundBuildings(data.polygons, () => new THREE.MeshStandardMaterial());
    root.updateMatrixWorld(true);
    for (const [name, probes] of [
      ['Chartered Bank Bund', [[1.8, 13.7, .6]]],
      ['Bund Public Service Center 15-1', [[.8, 6.2, .6]]],
    ] as const) {
      const building = root.getObjectByName(name)!;
      for (const [x, y, depth] of probes) {
        const hit = new THREE.Raycaster(building.localToWorld(new THREE.Vector3(x, y, -10)), new THREE.Vector3(0, 0, 1).transformDirection(building.matrixWorld)).intersectObject(building, true)[0];
        expect(hit, `${name} opening at ${x},${y}`).toBeDefined();
        expect(building.worldToLocal(hit.point).z).toBeCloseTo(depth, 4);
      }
    }
    root.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  });

  it('keeps every Commercial Bank window recessed and preserves masonry between its paired openings', () => {
    const root = createBundBuildings(data.polygons, () => new THREE.MeshStandardMaterial());
    root.updateMatrixWorld(true);
    const b=root.getObjectByName('China Commercial Bank')!;
    const probe=(x:number,y:number)=>{
      const hit=new THREE.Raycaster(b.localToWorld(new THREE.Vector3(x,y,-10)),new THREE.Vector3(0,0,1).transformDirection(b.matrixWorld)).intersectObject(b,true)[0];
      expect(hit,`No. 6 at ${x}, ${y}`).toBeDefined();
      return b.worldToLocal(hit.point).z;
    };
    // Probe actual meshes, including glazing, reveals, frames and the whole shell.
    // Eleven axes on four floors; offset from the centre mullion and transoms.
    const axes=[-13.031815,-11.841254,-7.754734,-6.531996,-2.300678,0,2.300678,6.531996,7.754734,11.841254,13.031815];
    for(const [i,x] of axes.entries()) for(const y of [2.8,7.35,11.65,i===5?16:15.2]) expect(probe(x+.15,y),`No. 6 glazing at ${x}, ${y}`).toBeCloseTo(.6,4);
    // Adjacent openings must not cut away their shared pier above the columns.
    for(const i of [0,2,7,9]) expect(probe((axes[i]+axes[i+1])/2,9.05)).toBeCloseTo(-.06,4);
    // The central gable's three slits penetrate its recessed plaster panel.
    for(const x of [-.34,0,.34]) expect(probe(x,19.3)).toBeCloseTo(.6,4);
    expect(probe(.17,19.3)).toBeCloseTo(.15,4);
    // Annex glazing is also recessed; the old uninterrupted OSM wall is gone.
    for(const x of [17.418454,19.012925,20.607396]) for(const y of [2.7,7.35,11.65]) expect(probe(x,y)).toBeCloseTo(-1.990334,4);
    root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();(o.material as THREE.Material).dispose();}});
  });

  it('allocates no photo-reconstruction materials for a map without Bund buildings', () => {
    let allocations = 0;
    expect(createBundBuildings([], () => { allocations++; return new THREE.MeshStandardMaterial(); }).children).toEqual([]);
    expect(allocations).toBe(0);
  });

  it('keeps the complete acquired asset valid, with an unbroken water route and both banks in every section', () => {
    expect(data.polygons.filter(p => p.kind === 'building')).toHaveLength(16409);
    expect(data.polygons.filter(p => p.kind === 'water')).toHaveLength(115);
    expect(data.roads).toHaveLength(8646);
    expect(data.river).toHaveLength(43);
    const water = data.polygons.filter(p => p.kind === 'water');
    let length = 0;
    for (let i = 1; i < data.river.length; i++) {
      const a = data.river[i - 1], b = data.river[i], distance = Math.hypot(b[0] - a[0], b[1] - a[1]); length += distance;
      for (let s = 0; s < Math.ceil(distance / 50); s++) {
        const t = s / Math.ceil(distance / 50), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        expect(water.some(p => inside(x, z, p.points) && !p.holes?.some(h => inside(x, z, h))), `Route on land at ${x},${z}`).toBe(true);
      }
    }
    expect(length).toBeCloseTo(16717.658, 2);
    expect(data.river[0]).toEqual([1239, 438.5]);
    expect(data.river.at(-1)![1]).toBeGreaterThan(12000);
    for (const z of [1000, 2500, 5000, 7000, 9500, 11500]) {
      const p = data.river.reduce((a, b) => Math.abs(a[1] - z) < Math.abs(b[1] - z) ? a : b);
      for (const side of [-1, 1]) expect(data.polygons.some(b => b.kind === 'building' && Math.abs(b.points[0][1] - z) < 600 && (b.points[0][0] - p[0]) * side > 150), `Missing bank ${side} at ${z}`).toBe(true);
    }
  });

  it('covers all eight new Xujiahui blocks and places the camera at the WGS84 South Wanping Road neighbourhood', () => {
    const project = (lon: number, lat: number) => [(lon - data.origin[0]) * Math.PI / 180 * 6378137 * Math.cos(data.origin[1] * Math.PI / 180), (data.origin[1] - lat) * Math.PI / 180 * 6378137];
    for (const lat of [31.185, 31.2]) for (const lon of [121.425, 121.44, 121.455, 121.47]) {
      const [west, south] = project(lon, lat), [east, north] = project(lon + .015, lat + .015);
      const inBlock = ([x, z]: number[]) => x >= west && x <= east && z >= north && z <= south;
      expect(data.polygons.some(p => p.kind === 'building' && p.points.some(inBlock)), `Missing buildings in ${lon},${lat}`).toBe(true);
      expect(data.roads.some(r => r.points.some(inBlock)), `Missing roads in ${lon},${lat}`).toBe(true);
    }
    // Independently project the public OSM residential boundary, never the offset Amap coordinates.
    const [x, z] = project((121.4414951 + 121.4437254) / 2, (31.1937655 + 31.1966478) / 2);
    expect(SHANGHAI_VIEWS.xujiahui.target[0]).toBeCloseTo(x, 0);
    expect(SHANGHAI_VIEWS.xujiahui.target[2]).toBeCloseTo(z, 0);
    expect(data.polygons.filter(p => p.kind === 'building' && Math.hypot(p.points[0][0] - x, p.points[0][1] - z) < 230)).toHaveLength(17);
    expect(data.roads.some(r => r.name === '宛平南路' && r.points.some(p => Math.hypot(p[0] - x, p[1] - z) < 300))).toBe(true);
  });

  it('rejects malformed versions, geometry and non-finite building heights before allocating meshes', () => {
    const minimal: ShanghaiData = { version: 1, origin: [121.4991, 31.2534], river: [[0, 0], [0, 100]], polygons: [{ id: 'test', kind: 'building', height: 10, minHeight: 0, points: [[0, 0], [10, 0], [0, 10]] }], roads: [] };
    expect(() => validateShanghaiData(minimal)).not.toThrow();
    expect(() => validateShanghaiData({ ...minimal, river: [[0, 0], [0, 0]] })).toThrow('Invalid Shanghai map');
    expect(() => validateShanghaiData({ ...minimal, roads: [{ points: [[0, 0], [1, 0]], width: 8, bridge: 'false' }] })).toThrow('Invalid Shanghai map');
    for (const bad of [null, {}, { ...minimal, version: 2 }, { ...minimal, origin: [181, 31] }, { ...minimal, river: [[0, NaN], [0, 100]] }, { ...minimal, river: [[0, 0], [25000, 0]] }, { ...minimal, polygons: [null] }, { ...minimal, polygons: [{ ...minimal.polygons[0], holes: {} }] }, { ...minimal, polygons: [{ ...minimal.polygons[0], height: Infinity }] }, { ...minimal, polygons: [{ ...minimal.polygons[0], minHeight: 11 }] }, { ...minimal, roads: [null] }, { ...minimal, roads: [{ points: [[0, 0], [1, 0]], width: -1 }] }]) expect(() => validateShanghaiData(bad)).toThrow('Invalid Shanghai map');
  });

  it('pauses without advancing, clamps long frames, and stops exactly at the end', () => {
    // Exercise the runtime camera update without fetch, DOM or GPU allocation.
    const city = Object.create(ShanghaiScene.prototype) as ShanghaiScene;
    const boats = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1);
    const changed = vi.fn();
    Object.assign(city, { lastTime: 1000, elapsed: 0, distance: 0, cruising: false, changed, boats, boatDetails: [],
      sailing: new HuangpuSailing(), cruiseView: 'air', cruiseSpeedScale: 1 });
    city.route = HuangpuSailing.route([[0,0],[0,100]]);
    const camera = new THREE.PerspectiveCamera(), target = new THREE.Vector3();
    try {
      city.update(2000, false, camera, target); expect(city.distance).toBe(0);
      city.cruising = true; city.update(3000, false, camera, target); expect(city.distance).toBe(9.5);
      city.cruiseView = 'deck'; city.distance = 99;
      city.update(3100, false, camera, target); expect(city.distance).toBeCloseTo(99.96); expect(city.cruising).toBe(true);
      city.update(3200, false, camera, target); expect(city.distance).toBe(100); expect(city.cruising).toBe(false);
      city.update(3300, true, camera, target); expect(city.distance).toBe(100); expect(changed).toHaveBeenCalledTimes(1);
    } finally { boats.dispose(); boats.geometry.dispose(); boats.material.dispose(); }
  });
});
