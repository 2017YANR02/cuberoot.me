import { describe, expect, it } from 'vitest';
import cameras from '@/app/[lang]/space/space-shanghai-cameras.json';
import { atlasRegionAt, atlasRegions, atlasScenes, type AtlasFocus } from '@/app/[lang]/space/atlas/regions';
import { regionAt, sceneGroups, sceneHref } from '@/app/[lang]/space/atlas/map-regions';
import { travelModes } from '@/app/[lang]/space/space-travel-modes';
import { walkEntrance } from '@/app/[lang]/space/space-shanghai-visits';

function screenAt(zoom: number) {
  const pixels = 512 * 2 ** zoom / 360;
  return ([lon, lat]: AtlasFocus) => ({
    x: lon * pixels,
    y: -Math.asinh(Math.tan(lat * Math.PI / 180)) * 180 / Math.PI * pixels,
  });
}

describe('Shanghai atlas destinations', () => {
  it('lands in the intended neighbourhood, including both banks opposite the original west-bank mix-up', () => {
    // Independent WGS84 checks. Looking up a generated focus by its own bounds
    // alone would still accept a real but unrelated camera across the city.
    for (const [id, lon, lat] of [
      ['lujiazui', 121.4996, 31.2384], ['pudongRiverfront', 121.5112, 31.2469],
      ['northBund', 121.4947, 31.2487], ['magnolia', 121.4936, 31.2513],
      ['bund', 121.4854, 31.2407], ['houtan', 121.4630, 31.1795], ['qiantan', 121.4670, 31.1600],
      ['xuhuiAirfield', 121.4607, 31.1675], ['xuhuiTanks', 121.4591, 31.1667], ['puxiRiverfront', 121.4613, 31.1667],
    ] as const) expect(atlasRegionAt(lon, lat)).toBe(id);
    expect(atlasRegionAt(119.43, 34.78)).toBe('liandao');
    expect(atlasRegionAt(119.01, 34.77)).toBe('haizhouBay');
    expect(atlasRegionAt(117, 35)).toBe('yellowSea');
    expect(atlasRegionAt(-3, 52)).toBe('world');
    for (const region of atlasRegions) {
      expect(regionAt(atlasRegions, region.focus[0], region.focus[1], region.zoom).id).toBe(region.id);
    }
  });

  it('keeps the web camera, both translations, map focus and entry mode together', () => {
    expect(new Set(atlasRegions.map(r => r.id)).size).toBe(atlasRegions.length);
    expect(new Set(atlasScenes.map(s => s.sceneId)).size).toBe(atlasScenes.length);
    expect(JSON.stringify(atlasRegions)).not.toContain('/root/');
    for (const scene of atlasScenes) {
      const [lon, lat] = scene.focus;
      const [x, , z] = cameras[scene.sceneId][scene.anchor];
      expect((lon - 121.4991) * 111319.490793 * Math.cos(31.2534 * Math.PI / 180)).toBeCloseTo(x, 3);
      expect((31.2534 - lat) * 111319.490793).toBeCloseTo(z, 3);
      expect(atlasRegionAt(lon, lat)).toBe(scene.id);
      expect(scene.label.en && scene.label.zh && scene.detail.en && scene.detail.zh).toBeTruthy();
      expect(sceneHref(scene, 'orbit')).toBe('/space?shanghai=' + scene.sceneId);
      for (const mode of travelModes) {
        const url = new URL(sceneHref(scene, mode), 'https://cuberoot.invalid');
        expect(url.pathname).toBe('/space');
        expect(url.searchParams.get('travel')).toBe(mode);
        expect(url.searchParams.get('shanghai')).toBe(scene.sceneId);
      }
      const walk = walkEntrance(scene.sceneId);
      // A panoramic lens can be across the river. SpaceScene.groundOrigin()
      // launches from its subject. Only redirected doors have a new camera.
      if (walk !== scene.sceneId) {
        const entrance = cameras[walk].camera;
        expect(Math.hypot(entrance[0] - x, entrance[2] - z)).toBeLessThan(50);
      }
    }
  });

  it('preserves every scene through projection-based clustering and separates it at the locator zoom', () => {
    const scenes = atlasScenes;
    expect(sceneGroups(scenes, 2, screenAt(2))).toHaveLength(1);
    for (const zoom of [10.5, 11.25, 13.25, 15.25, 16, 16.7, 17]) {
      const project = screenAt(zoom);
      const groups = sceneGroups(scenes, zoom, project);
      expect(groups.flatMap(g => g.scenes.map(s => s.id)).sort()).toEqual(scenes.map(s => s.id).sort());
      const points = groups.map(g => project(g.focus));
      for (const [i, a] of points.entries()) for (const b of points.slice(i + 1)) {
        expect(Math.abs(a.x - b.x) >= 156 || Math.abs(a.y - b.y) >= 48).toBe(true);
      }
    }
    for (const scene of scenes) {
      const groups = sceneGroups(scenes, scene.zoom, screenAt(scene.zoom));
      expect(groups.find(group => group.scenes.includes(scene))?.scenes).toEqual([scene]);
    }
  });
});
