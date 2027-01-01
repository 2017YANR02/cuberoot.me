import { withLuochengWest, luochengWestKey } from './space-shanghai-huabin-longchuan-luocheng-road';
import { huabinGardenZhonghengKey, huabinGardenZhonghengFootprints, huabinGardenZhonghengPaving } from './space-shanghai-huabin-garden-zhongheng-plan';
import { bindPingfuNorth, pingfuRoads, pingfuNorthKey, pingfuParkingKey, pingfuVehicles, westWall } from './space-shanghai-huabin-pingfu-road-plan';
import { gridFilter } from './space-shanghai-grid-filter';
import { portDisplay, portScreenKey } from './space-shanghai-media-port-display';
import { mediaPortStone, portStoneKey, portOakKey } from './space-shanghai-media-port-light';
import { gateSkin, gateFinish } from './space-shanghai-gate-m-finish';
import { foyerKey, foyerLight } from './space-shanghai-gate-m-foyer-light';
import { HuangpuSailing, type CruiseView } from './space-shanghai-sailing';
import { installRiverVessels, riverVesselCabin } from './space-shanghai-river-vessels';
import { riverVisibility } from './space-shanghai-river-visibility';
import { skylineDetail } from './space-shanghai-distance';
import { prepareHorizon } from './space-shanghai-horizon-culling';
import { westBundExposure } from './space-xuhui-exposure';
import { WestBundRuntime } from './space-xuhui-runtime';
import { attachDistricts, fetchDistricts } from './space-shanghai-districts';
import { ShanghaiStream, shanghaiMetadata, streamedCity } from './space-shanghai-stream';
import { ShanghaiBatches } from './space-shanghai-batches';
import { cityMapPath } from './space-shanghai-policy';
import { verifiedSurvey } from './space-shanghai-survey';
import { waitanyuanFinish, waitanyuanRole } from './space-bund-waitanyuan-finish';
import { heroesFinish, heroesRole } from './space-bund-heroes-finish';
import { shanghaiDistantGlass } from './space-shanghai-distant-glass';
import { panoramaFinish, panoramaRole } from './space-bund-panorama-finish';
import { bundRoads, type BundRoads } from './space-bund-journey';
import { ATRIUM_CARS, ATRIUM_COVE, galleryLight } from './space-shanghai-jinmao-light';
import * as THREE from 'three';
import shanghaiCameras from './space-shanghai-cameras.json';
import { Footprints } from './space-shanghai-footprints';
import type { VesselWakeState } from './space-vessel-wake';
import { registerVesselRoute, registerVesselWater } from './space-vessel-navigation';
import { HuangpuSurface } from './space-shanghai-wave-surface';
import { BRIDGE_LIGHTS, DEFAULT_BRIDGE_LIGHT, type BridgeLight, type RiverColor, type Vec3, type Weather } from './space-state';
import { createShanghaiBridges, createShanghaiRoads, shanghaiRoadElevations, type ShanghaiRoad } from './space-shanghai-bridges';
import { ShanghaiTerrain, WATER_LEVEL } from './space-shanghai-terrain';
import { huabinConservatoryPaving } from './space-shanghai-huabin-conservatory-plan';
import { huabinYingtaiPaving } from './space-shanghai-huabin-homes-yt-court-plan';
import { huabinCampusPaving } from './space-shanghai-huabin-campus-plan';
import { huabinBaisePaving } from './space-shanghai-huabin-garden-baise-plan';
import { huabinShangzhongTowerPaving } from './space-shanghai-huabin-garden-portal-plan';
import { huabinAvenuePaving } from './space-shanghai-huabin-street-avenue-plan';
import { huabinSpanPaving } from './space-shanghai-huabin-street-span-plan';
import { huabinShangzhongPaving } from './space-shanghai-huabin-garden-shangzhong-plan';
import { guchengLevels, paveGuchengGate } from './space-shanghai-banks31-shiliupu-gucheng-bridge-plan';
import { danfengKey, danfengSpans, bindDanfengGround } from './space-shanghai-banks31-shiliupu-gucheng-plan';
import { jingmiBuildings, jingmiParcel, jingmiPaving, jingmiPiers, jingmiSpans } from './space-shanghai-banks31-shiliupu-jingmi-plan';
import { galleryFeet, gallerySpans, gladeFeet } from './space-shanghai-botanic-gallery-plan';
import { huabinGardenEastFootprints, huabinGardenEastPaving } from './space-shanghai-huabin-garden-east-plan';
import { huabinGardenTerraceFootprints, huabinGardenTerracePaving } from './space-shanghai-huabin-garden-terrace-plan';
import { huabinGardenRails, huabinGardenRailsKey, huabinGardenShorePaving, huabinWaterfrontRails } from './space-shanghai-huabin-garden-shore-plan';
import { longchuanFootKey, longchuanFootSpans } from './space-shanghai-huabin-longchuan-foot-plan';
import { huabinGardenQuayKey, huabinGardenQuayCeilings, huabinGardenQuayObstacles, huabinGardenQuayPaving } from './space-shanghai-huabin-garden-quay-plan';
import { huabinGardenWestFootprints, huabinGardenWestPaving } from './space-shanghai-huabin-garden-west-plan';
import { northWaters, paveNorthPark, shellLots } from './space-shanghai-botanic-north-plan';
import { gardenTrunks } from './space-shanghai-botanic-plan';
import { huabinNeighborPaving } from './space-shanghai-huabin-neighbors-plan';
import { huabinCourtPaving } from './space-shanghai-huabin-garden-plan';
import { huabinLongchuanLots, huabinLongchuanWaters } from './space-shanghai-huabin-longchuan-shells-plan';
import { nanpuRaised } from './space-shanghai-banks31-nanmatou-grade';
import { replaceNanpuNorth } from './space-shanghai-banks31-nanmatou-replace';
import { longchuanReplacements } from './space-shanghai-longchuan-verges';
import { retireLongwuStrips } from './space-shanghai-longwu-verges';
import { bindNanmatouGround, bindNanmatouPaving, nanmatouNanzhanRails } from './space-shanghai-banks31-nanmatou-plan';
import { applyLaobaiduCollision } from './space-shanghai-banks31-laobaidu-plan';
import { expoDeckKeys, expoPierFeet } from './space-shanghai-banks31-jiangnan-deck-plan';
import { expoSpans } from './space-shanghai-banks31-jiangnan-deck-paths';
import { bindJiangnanBanks, bindJiangnanGround } from './space-shanghai-banks31-jiangnan-plan';
import { haixiYardKey, haixiYardSolids } from './space-shanghai-banks31-haichao-yard-plan';
import { fitHaichaoGround } from './space-shanghai-banks31-haichao-plan';
import { bindDongjiaduPassages } from './space-shanghai-banks31-dongjiadu-plan';
import { huabinSpannedWater, huabinEastWater, huabinEastBankFootprints, huabinEastBankPaving } from './space-shanghai-huabin-street-bank-plan';
import { huabinLongwuPaving } from './space-shanghai-huabin-street-longwu-plan';
import { cornerGround, cornerKey, cornerYard } from './space-shanghai-baise-corner-plan';
import { bindRenminLaneGround } from './space-shanghai-banks31-shiliupu-renmin-lane-plan';
import { bindKangjiaGround } from './space-shanghai-banks31-shiliupu-kangjia-plan';
import { laoqingyunKey, jinglaoCeilings } from './space-shanghai-banks31-shiliupu-laoqingyun-plan';
import { arcadeKey as danfengArcadeKey, bindDanfengLaneGround, danfengLaneCeilings } from './space-shanghai-banks31-shiliupu-danfeng-lane-plan';
import { bindGuchengWestGround } from './space-shanghai-banks31-shiliupu-gucheng-west-plan';
import { bindQianyeGround } from './space-shanghai-banks31-shiliupu-qianye-plan';
import { baiseBuildings, paveAprons } from './space-shanghai-baise-arcade-plan';
import { baiseFrontage, paveBaise } from './space-shanghai-baise-west-plan';
import { baiseWestKey, longchuanActive, withLongchuanRoads } from './space-shanghai-huabin-longchuan-roads';
import { retireLongtengCanopies } from './space-shanghai-huabin-street-shore-retire';
import { longchuanSpanKey } from './space-shanghai-huabin-longchuan-span-plan';
import { huabinLongchuanFootprints, huabinLongchuanPaving, longchuanStreets } from './space-shanghai-huabin-longchuan-plan';
import { huabinBotanyPaving, huabinBotanyElevations, huabinBotanyWestWaters } from './space-shanghai-huabin-botany-plan';
import { huabinPaving } from './space-shanghai-huabin-paving';
import { huabinTerrain, huabinWater } from './space-shanghai-huabin-plan';
import { ShanghaiFlightMeshes } from './space-shanghai-flight-meshes';
import { shanghaiShape as shape, type ShanghaiPolygon as Polygon } from './space-shanghai-geometry';
import { createShanghaiArchitecture, setShanghaiClockTime, SHANGHAI_ARCHITECTURE_IDS, applyPeaceWash } from './space-shanghai-architecture';
import { FontLoader, type Font } from 'three/addons/loaders/FontLoader.js';
import { addShanghaiSigns } from './space-shanghai-signs';
import { createBundStreets, createShanghaiQuays, shanghaiStreetMaterial, applyShanghaiMarking } from './space-shanghai-streets';
import { exteriorFinish, finishType } from './space-shanghai-finishes';
import { BED_KEY, bedding } from './space-shanghai-garden';
import { parkSeeds, branchTexture, LEAF_KEY, packedFoliage } from './space-shanghai-planting';
import { gardenLighting, isYuFinish } from './space-shanghai-yu-lighting';
import { extendRiver, HORIZON, loadSkyline, placeHorizon, riverExtension, skylinePart } from './space-shanghai-horizon';
import { cityGround, streetSurface } from './space-shanghai-ground';
import { addShandongApproach, shandongRoadFinish, shandongWallFinish, shandongWalls } from './space-shanghai-shandong';
import { OUTLINE_LIGHT, outlineLight } from './space-shanghai-outline-light';
import { PIER_LIGHT, lightGuide } from './space-shanghai-pearl-pier';
import { PIER_TERRAZZO, whiteTerrazzo } from './space-shanghai-pier-lounge';
import { HOTEL_FOYER, entranceFinish } from './space-shanghai-convention-entrance';
import { CONVENTION_STONE, columnLight } from './space-shanghai-convention';
import { GLOBE, atlasGlass } from './space-shanghai-globes';
import { installMuseumMirror, mirrorWall, MAP_MIRROR } from './space-shanghai-map-mirror';
import { mapLamp, MAP_LAMP } from './space-shanghai-map-stone';
import { bundHeritageFinish } from './space-bund-heritage-materials';
import { museumGlazing } from './space-shanghai-aurora-base';
import { wireNet } from './space-shanghai-tennis';
import { regentFinish, regentRole } from './space-bund-regent-interiors-finish';
import { installRegentMirror } from './space-bund-regent-mirror';
import { broadwayCladding, broadwayRole } from './space-bund-broadway-cladding';
import { receptionFinish, receptionRole } from './space-bund-reception-finish';
import { redHallFinish, redHallRole } from './space-bund-red-hall-finish';
import { unionFinish, unionRole } from './space-bund-union-finish';
import { consulateFinish, consulateRole } from './space-bund-consulate-finish';
import { CreekGate } from './space-bund-sluice';
import { riverFinish, riverRole } from './space-bund-river-finish';
import { astorFinish, astorRole } from './space-bund-astor-finish';
import { regentStone } from './space-bund-regent-stone';
import { ballroomLights, hotelStone } from './space-shanghai-hotel-materials';
import { masonry, quaySurface, sheetMetal } from './space-shanghai-masonry';
import { riverSilhouette } from './space-shanghai-river-lod';
import { reflectCity } from './space-shanghai-reflections';
import { EYE_BRASS, EYE_JADE, eyeMaterial } from './space-shanghai-tower-eye-light';
import { TOWER_INNER, TOWER_SKIN, towerGlass } from './space-shanghai-tower-glass';
import { architecturalGlass, regentGlass, reflectivePool } from './space-shanghai-glass';
import { logoLight } from './space-shanghai-super-cladding';
import { ADVERT_KEY, displaySurface } from './space-shanghai-advert';
import { curtain, curtainSystem } from './space-shanghai-curtain';
import { createOrientalPearl, pearlCladding, pearlGlazing, pearlMastLight } from './space-shanghai-pearl';
import { createShanghaiSupertalls, glazing } from './space-shanghai-supertalls';
import { shanghaiWindowTexture, districtWindows, bundStone, roofMetal } from './space-shanghai-facades';
import { bindDistrictRoof, districtRoof, districtRoofMapper } from './space-shanghai-district-roof';
import { applyNewsStone } from './space-shanghai-bund';
import { applyCommercialFixtures } from './space-shanghai-commercial-bank';
import { loadSpaceBlender, SPACE_ASSET_SOURCE, type SpaceAssetProgress } from './space-blender';
import { ShanghaiTraffic, type TrafficObstacle } from './space-shanghai-traffic';
import { ShanghaiFacadeLighting } from './space-shanghai-lighting';
import { RoadLights } from './road-fleet/road-lights';
import { BlenderInteriorMirrors, guardPlanarReflection } from './space-planar-reflections';

type Point = [number, number];
type Road = ShanghaiRoad;
export type ShanghaiData = { version: number; origin: Point; river: Point[]; polygons: Polygon[]; roads: Road[] };
export const SHANGHAI_VIEWS = shanghaiCameras as { [K in keyof typeof shanghaiCameras]: {
  zh: string; en: string; camera: Vec3; target: Vec3; near?: number; shadowSpan?: number; shiftY?: number; inside?: boolean; fov?: number; mobileFov?: number; tour?: 'waibaidu';
  /** Measured clear radius in metres at this exact aerial eye. */
  clearRadius?: number;
  /** Exact site keys for a walkable room and its connected approaches. */
  walkSites?: string[];
  /** Keep this facade in full detail for its long-distance portrait. */
  subject?: string;
} };
export type ShanghaiView = keyof typeof SHANGHAI_VIEWS;

// One version for bootstrap, progressive and Blender frontage loading.
const signFontUrl = '/assets/space/shanghai-v1/sign-font.json?v=68982e890f91';

export function validateShanghaiData(raw: unknown): asserts raw is ShanghaiData {
  const d = raw as ShanghaiData;
  const point = (p: Point) => Array.isArray(p) && p.length === 2 && p.every(n => Number.isFinite(n) && Math.abs(n) < 20000);
  const ring = (p: Point[]) => Array.isArray(p) && p.length >= 3 && p.length < 20000 && p.every(point);
  if (!d || d.version !== 1 || !point(d.origin) || Math.abs(d.origin[0]) > 180 || Math.abs(d.origin[1]) > 90 || !Array.isArray(d.river) || d.river.length < 2 || d.river.length > 20000 || !d.river.every(point) || !d.river.some(p => p[0] !== d.river[0][0] || p[1] !== d.river[0][1]) ||
    !Array.isArray(d.polygons) || !d.polygons.length || d.polygons.length > 50000 || d.polygons.some(p => !p || !ring(p.points) || p.holes !== undefined && (!Array.isArray(p.holes) || p.holes.some(h => !ring(h))) ||
      !['building', 'water', 'green'].includes(p.kind) || p.kind === 'building' && (!Number.isFinite(p.height) || p.height! < 0 || p.height! > 650 || !Number.isFinite(p.minHeight) || p.minHeight! < 0 || p.minHeight! > p.height!)) ||
    !Array.isArray(d.roads) || d.roads.length > 50000 || d.roads.some(r => !r || !Array.isArray(r.points) || r.points.length < 2 || r.points.length > 20000 || !r.points.every(point) || !Number.isFinite(r.width) || r.width <= 0 || r.width > 100 || typeof r.bridge !== 'boolean' || r.layer !== undefined && (!Number.isInteger(r.layer) || r.layer < -5 || r.layer > 5) || r.oneway !== undefined && ![-1,0,1].includes(r.oneway) || r.lanes !== undefined && (!Number.isInteger(r.lanes) || r.lanes < 1 || r.lanes > 12))) throw new Error('Invalid Shanghai map');
}

const landmarks = [
  { x: -365, z: 1280, radius: 78, name: 'Oriental Pearl' },
  { x: 206, z: 1982, radius: 70, name: 'Shanghai Tower' },
  { x: 371, z: 1871, radius: 63, name: 'Shanghai World Financial Center' },
  { x: 218, z: 1796, radius: 51, name: 'Jin Mao Tower' },
];

// Rendering uses local metres with south as +Z. No GCJ/BD tile coordinates are mixed in.
export class ShanghaiScene {
  readonly root = new THREE.Group();
  readonly ready: Promise<void>;
  route: THREE.CurvePath<THREE.Vector3> | null = null;
  cruiseSpeedScale = 1;
  cruising = false;
  distance = 0;
  private elapsed = 0;
  private lastTime = 0;
  private abort = new AbortController();
  private disposed = false;
  private cameraDetail = 1;
  private reflectionRevision = 0;
  private surface?: HuangpuSurface;
  pilot:VesselWakeState|null=null;
  get darkness(){ return this.night.value; }
  resetWake(){ this.surface?.vesselWake.reset(); }
  get swimmingSurface(){ return this.surface; }
  private regentMirror?: ReturnType<typeof installRegentMirror>;
  private museumMirror?: ReturnType<typeof installMuseumMirror>;
  private interiorMirrors?: BlenderInteriorMirrors;
  private boats?: THREE.InstancedMesh;
  cruiseView: CruiseView = 'air';
  private sailing = new HuangpuSailing();
  private riverVessels?: ReturnType<typeof installRiverVessels>;
  private boatDetails: THREE.InstancedMesh[] = [];
  streets?: BundRoads;
  terrain?: ShanghaiTerrain;
  stream?: ShanghaiStream;
  batches?: ShanghaiBatches;
  private reflectedSkyline?: ReturnType<typeof riverSilhouette>;
  visitReflectionMaterial(visit: (mesh: THREE.Object3D) => void) {
    this.reflectedSkyline?.visitMaterial(visit);
  }
  private distantGlass?: ReturnType<typeof shanghaiDistantGlass>;
  private traffic?: ShanghaiTraffic;
  readonly blockedByTraffic=(vehicle:TrafficObstacle,from?:THREE.Vector3,fromYaw?:number)=>this.traffic?.blocked(vehicle,from,fromYaw)??false;
  private banks: Polygon[] = [];
  private inlets: THREE.Shape[] = [];
  private night = { value: 0 };
  private creekGate = new CreekGate();
  private bridgeLight = {
    lower: { value: new THREE.Color(...BRIDGE_LIGHTS[DEFAULT_BRIDGE_LIGHT].lower) },
    upper: { value: new THREE.Color(...BRIDGE_LIGHTS[DEFAULT_BRIDGE_LIGHT].upper) },
  };

  setBridgeLight(preset: BridgeLight = DEFAULT_BRIDGE_LIGHT) {
    this.bridgeLight.lower.value.fromArray(BRIDGE_LIGHTS[preset].lower);
    this.bridgeLight.upper.value.fromArray(BRIDGE_LIGHTS[preset].upper);
  }
  private timeOfDay = '09:00';
  private textures = new Set<THREE.Texture>();
  private officeWindows = shanghaiWindowTexture(true);
  private homeWindows = shanghaiWindowTexture(false);
  private materials = new Set<THREE.Material>();
  private facadeLighting: ShanghaiFacadeLighting;
  readonly roadLights?: RoadLights;
  private westBund: WestBundRuntime;
  private skylineDetail?: ReturnType<typeof skylineDetail>;
  readonly flightFinishes: THREE.Mesh[] = [];
  private riverDetail?: (camera: THREE.PerspectiveCamera) => void;
  withOriginalHorizon = (draw: () => void) => draw();

  constructor(private narrow: boolean, private changed: (reason?: 'detail') => void, private source: 'blender' | 'bootstrap' = SPACE_ASSET_SOURCE,
    private progress?: (progress: SpaceAssetProgress) => void, private streaming = false, private progressive = false,
    private landing?:ShanghaiView | null, private renderer?: THREE.WebGLRenderer) {
    this.root.name = 'Shanghai Huangpu River';
    this.facadeLighting = new ShanghaiFacadeLighting(narrow);
    if (progressive) this.roadLights = new RoadLights();
    this.westBund = new WestBundRuntime(narrow,changed,this.root);
    this.root.add(this.facadeLighting.root);
    this.textures.add(this.officeWindows); this.textures.add(this.homeWindows);
    this.ready = this.load().then(()=>{
      if (this.disposed) return;
      this.skylineDetail=skylineDetail(this.root);
      if (this.progressive && this.terrain) this.traffic?.activatePedestrians(this.terrain, this.material.bind(this), this.narrow);
      if (this.progressive && this.boats) this.riverVessels=installRiverVessels(this.boats,this.night,this.narrow);
      // The Blender capture and verification entry points retain their original geometry.
      if (this.progressive) {
        const drawOriginal = prepareHorizon(this.root, this.abort.signal);
        const batches = this.batches;
        this.withOriginalHorizon = draw => {
          this.reflectionRevision++;
          try {
            if (batches) batches.original(() => drawOriginal(draw));
            else drawOriginal(draw);
          } finally { this.reflectionRevision++; }
        };
      }
    });
  }

  // Branch cards added at street level use the same shaded atlas as the
  // Blender tiles. Binding the cutout alone leaves the tree nearly black.
  private bindRiverFinish(m: THREE.MeshStandardMaterial, key: string) {
    if (key !== LEAF_KEY) return this.bindWestBund(m,key);
    if (!m.userData.spaceIllumination) this.material(m.color.getHex(), m.metalness, m.roughness, 0, m, true);
    packedFoliage(m);
    this.bindBranches(m);
  }

  private bindWestBund(m: THREE.MeshStandardMaterial, key: string) {
    // Even steel with zero authored emission uses cityNight for light
    // reflected from the street. Keep the uniform layout identical across
    // the shared finish program regardless of which tile compiles first.
    if (!m.userData.spaceIllumination) this.material(m.color.getHex(), m.metalness, m.roughness, 0, m, true);
    this.westBund.bind(m, key);
    this.roadLights?.receiveFinish(m, key);
  }

  private material(color: number, metalness = 0, roughness = .8, illumination = 0, target?: THREE.MeshStandardMaterial, withNight = false) {
    const m = target ?? new THREE.MeshStandardMaterial({ color, metalness, roughness });
    // An authored lower facade can rely on actual fixtures while the tower's
    // distant wash resumes above it. Heights are mesh-local Y-up metres.
    const height = m.userData.spaceIlluminationHeight;
    if (height !== undefined && (!height || typeof height !== 'object' ||
      !Number.isFinite(height.bottom) || !Number.isFinite(height.top) || height.top <= height.bottom)) {
      throw new Error('Invalid Blender illumination height profile');
    }
    m.userData.cityFacadeLight = this.facadeLighting.active;
    // Keep the asset's value independent of its program key. Different lamp
    // strengths share GLSL instead of compiling a program for every constant.
    m.userData.spaceIllumination = illumination;
    if (illumination || withNight) {
      const strength = { value: Number(westBundExposure(m.name, illumination).toFixed(3)) };
      m.onBeforeCompile = shader => {
        shader.uniforms.cityNight = this.night;
        shader.uniforms.cityIllumination = strength;
        shader.fragmentShader = 'uniform float cityNight, cityIllumination;\n' + shader.fragmentShader;
        if (height) {
          shader.uniforms.cityIlluminationHeight = { value: new THREE.Vector2(height.bottom, height.top) };
          shader.vertexShader = 'varying float cityIlluminationY;\n' + shader.vertexShader;
          shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncityIlluminationY=position.y;');
          shader.fragmentShader = 'uniform vec2 cityIlluminationHeight; varying float cityIlluminationY;\n' + shader.fragmentShader;
        }
        shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuse*cityNight*cityIllumination${height ? '*smoothstep(cityIlluminationHeight.x,cityIlluminationHeight.y,cityIlluminationY)' : ''};`);
      };
      m.customProgramCacheKey = () => `shanghai-illumination-uniform-v1${height ? '-height-v1' : ''}`;
    }
    this.materials.add(m); return m;
  }

  private facade(color: number, glass: boolean, tower = false, target?: THREE.MeshStandardMaterial, distant = false) {
    const m = this.material(color, glass ? .58 : .06, glass ? .3 : .83, 0, target);
    m.onBeforeCompile = shader => {
      shader.uniforms.cityNight = this.night;
      shader.uniforms.cityWindows = { value: glass ? this.officeWindows : this.homeWindows };
      shader.vertexShader = (distant?'':'attribute vec3 buildingData; ')+'varying vec3 cityBuilding,cityPosition,cityNormal; varying vec2 cityUV;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncityPosition=(modelMatrix*vec4(position,1.)).xyz; cityNormal=normalize(mat3(modelMatrix)*normal); cityUV=uv; cityBuilding='+(distant?'vec3(uv,-.65);':'buildingData;'));
      shader.fragmentShader = gridFilter + 'varying vec3 cityBuilding,cityPosition,cityNormal; varying vec2 cityUV; uniform float cityNight; uniform sampler2D cityWindows;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\n'+districtWindows(glass,tower,distant));
      shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.29,windowMask*(1.-frames));
      `);
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float occupancy=mix(.12,1.,smoothstep(.15,.85,fract(seed*.043)));
        totalEmissiveRadiance+=cityNight*wall*(lampColor*lit*.29*occupancy + vec3(1.,.52,.18)*crown*.9 + vec3(.055,.029,.012)*exp(-localHeight*.14));
        ${tower || distant ? '' : districtRoof}
      `);
    };
    m.customProgramCacheKey = () => distant ? HORIZON+(glass?'glass':'wall') : `shanghai-facade-${glass}-${tower}`;
    return m;
  }

  private async load() {
    try {
      const signal = this.abort.signal;
      const early = this.source === 'bootstrap' && !this.streaming;
      const fallback = () => Promise.all([
        loadSkyline(signal),
        this.progressive && typeof Worker !== 'undefined' ? fetchDistricts(signal).catch(error=>{
          if (!this.disposed) console.warn('Shanghai preview unavailable',error);
        }) : undefined,
        fetch(signFontUrl,{signal}),
      ] as const);
      const metadata = this.streaming ? shanghaiMetadata(signal).catch(error => {
        if (!this.disposed) console.warn('Shanghai metadata unavailable, using standard scene', error);
        return undefined;
      }) : undefined;
      const survey = fetch(cityMapPath, {signal, cache:'no-cache'}).then(response =>
        verifiedSurvey(response, signal, metadata?.then(index => index?.lineage)));
      const [{data,matched},bootstrap,index] = await Promise.all([survey,early ? fallback() : undefined,metadata]);
      signal.throwIfAborted();
      validateShanghaiData(data);
      const streamed = index && matched ? streamedCity(signal, this.progress, this.renderer, index).catch(error => {
        if (!this.disposed) console.warn('Shanghai packages unavailable, using standard scene', error);
      }) : undefined;
      // Let a decoder that is already ready issue the base request before
      // building the road index synchronously on the main thread.
      if (streamed) await Promise.resolve();
      signal.throwIfAborted();
      const baseRoadCount = data.roads.length;
      // Only change the solids after the matching group is known to exist.
      // A rejected increment retains the base city's visual and collision map.
      const prepareGround=(keys: ReadonlySet<string>,north:Polygon[]=[])=>{
        const hasStreet = keys.has(longchuanSpanKey) && longchuanStreets.every(s => keys.has(s.key));
        const west = keys.has(baiseWestKey);
        if (hasStreet) data.roads = withLongchuanRoads(data.roads, west);
        const longchuan = hasStreet && longchuanActive(data.roads, west);
        const heights = shanghaiRoadElevations(data.roads);
        this.streets = bundRoads(data.roads,heights);
        const houses=['huabinTowers','huabinNorth','huabinSlabs'].every(key=>keys.has(key));
        const quay=keys.has(huabinGardenQuayKey);
        const canal=keys.has('huabinChunshengang') ? huabinWater(data.roads, quay) : undefined;
        const ground=houses ? huabinTerrain(data.polygons,keys) : data.polygons.slice();
        ground.push(...north);
        const inlets = canal ? [canal] : [];
        if (keys.has('huabinEastBank')) {
          inlets.push(keys.has('huabinChunshenSpan') ? huabinSpannedWater : huabinEastWater);
          ground.push(...huabinEastBankFootprints);
        }
        if (keys.has('huabinBotanicLake')) inlets.push(...northWaters);
        if (keys.has(longchuanSpanKey)) inlets.push(...huabinLongchuanWaters);
        if (keys.has('huabinBotanyWestBank')) inlets.push(...huabinBotanyWestWaters);
        if (keys.has('huabinBotanicShells')) ground.push(...shellLots);
        // Only activate the upper layer when its geometry is available.
        // Keep independent gardens traversable even in a partial export.
        const raisedPaths=[];
        if (keys.has('huabinBotanicGallery')) {
          ground.push(...galleryFeet);
          raisedPaths.push(...gallerySpans);
        }
        if (expoDeckKeys.every(key => keys.has(key))) {
          ground.push(...expoPierFeet);
          raisedPaths.push(...expoSpans);
        }
        if (keys.has(jingmiParcel)) {
          ground.push(...jingmiBuildings, ...jingmiPiers);
          raisedPaths.push(...jingmiSpans);
        }
        bindQianyeGround(ground, keys);
        bindGuchengWestGround(ground, keys);
        bindKangjiaGround(ground, keys);
        if (keys.has(laoqingyunKey)) raisedPaths.push(...jinglaoCeilings);
        bindDanfengLaneGround(ground, keys);
        bindRenminLaneGround(ground, keys);
        if (longchuan && keys.has(longchuanFootKey)) raisedPaths.push(...longchuanFootSpans);
        if (keys.has(danfengArcadeKey)) raisedPaths.push(...danfengLaneCeilings);
        bindDanfengGround(ground, keys);
        if (keys.has(danfengKey)) {
          raisedPaths.push(...danfengSpans);
        }
        if (longchuan) ground.push(...huabinLongchuanFootprints(keys), ...huabinLongchuanLots(keys), ...baiseFrontage(keys), ...baiseBuildings(keys), ...cornerGround(keys));
        if (keys.has('huabinBotanicGlade')) ground.push(...gladeFeet);
        if (keys.has('huabinGardenEast')) ground.push(...huabinGardenEastFootprints);
        if (keys.has('huabinGardenTerrace')) ground.push(...huabinGardenTerraceFootprints);
        if (keys.has('huabinGardenWest')) ground.push(...huabinGardenWestFootprints);
        if (quay) {
          ground.push(...huabinGardenQuayObstacles(Boolean(canal)));
          raisedPaths.push(...huabinGardenQuayCeilings);
        }
        ground.push(...inlets);
        this.banks.push(...inlets);
        this.inlets=inlets.map(p=>shape(p));
        if (keys.has('pumingWind')) ground.push({ id:'pumingWindNorth',kind:'building',height:24,
          points:[[785.6,4712.2],[818.7,4721.9],[812.4,4744],[779.3,4734.4],[785.6,4712.2]] });
        gardenTrunks(ground, data.polygons, data.roads, keys);
        applyLaobaiduCollision(ground, keys);
        if (keys.has(huabinGardenZhonghengKey)) ground.push(...huabinGardenZhonghengFootprints);
        if (keys.has(pingfuNorthKey)) ground.push(westWall);
        if (keys.has(pingfuParkingKey)) ground.push(...pingfuVehicles);
        if (keys.has(haixiYardKey)) ground.push(...haixiYardSolids);
        const haixiSteps=fitHaichaoGround(ground, keys);
        bindNanmatouGround(ground, keys);
        bindJiangnanGround(ground, keys);
        const parkLevels = huabinBotanyElevations(data.roads, heights, keys);
        const pavedRoads = quay && keys.has(pingfuNorthKey) ? pingfuRoads(data.roads) : [];
        if (longchuan && keys.has(luochengWestKey)) {
          for (const road of withLuochengWest(data.roads).slice(data.roads.length)) {
            pavedRoads.push({road, heights:road.points.map(()=>-.64)});
          }
        }
        this.terrain = new ShanghaiTerrain(data.roads, guchengLevels(data.roads, parkLevels, keys), ground, raisedPaths, pavedRoads);
        for(const step of haixiSteps) this.terrain.addPaving(step.points,()=>step.y-.65);
        paveGuchengGate(this.terrain, keys);
        if (keys.has(jingmiParcel)) this.terrain.addPaving(jingmiPaving.points, () => jingmiPaving.y);
        if (houses && keys.has('huabinGate') && keys.has('huabinStreet') && keys.has('huabinGardenLandscape')) {
          huabinPaving(this.terrain);
        }
        if (keys.has('huabinLongwuRoad')) huabinLongwuPaving(this.terrain);
        if (keys.has('huabinEastBank')) huabinEastBankPaving(this.terrain);
        if (keys.has('huabinGardenCourts')) huabinCourtPaving(this.terrain);
        if (keys.has('huabinGardenEast')) huabinGardenEastPaving(this.terrain);
        if (keys.has('huabinGardenTerrace')) huabinGardenTerracePaving(this.terrain);
        if (keys.has('huabinGardenLandscape')) {
          huabinGardenShorePaving(this.terrain, data.roads);
          this.terrain.addLowRails(huabinWaterfrontRails(data.roads));
        }
        if (keys.has(huabinGardenRailsKey)) this.terrain.addLowRails(huabinGardenRails(data.roads));
        if (keys.has('huabinGardenWest')) huabinGardenWestPaving(this.terrain);
        if (keys.has(huabinGardenZhonghengKey)) huabinGardenZhonghengPaving(this.terrain);
        if (keys.has(pingfuNorthKey)) bindPingfuNorth(this.terrain);
        if (quay) huabinGardenQuayPaving(this.terrain, Boolean(canal));
        if (keys.has('huabinConservatory') || keys.has('huabinConservatoryII')) huabinConservatoryPaving(this.terrain, keys);
        huabinCampusPaving(this.terrain, keys);
        huabinYingtaiPaving(this.terrain, keys);
        huabinBotanyPaving(this.terrain, keys);
        if (longchuan) {
          huabinLongchuanPaving(this.terrain, keys);
          paveBaise(this.terrain, keys);
          paveAprons(this.terrain, keys);
          if (keys.has(cornerKey)) this.terrain.addPaving(cornerYard, () => -.523);
        }
        if (keys.has('huabinBotanicLake')) paveNorthPark(this.terrain);
        if (keys.has('huabinBaiseField')) huabinBaisePaving(this.terrain);
        if (keys.has('huabinShangzhong')) huabinShangzhongPaving(this.terrain);
        if (keys.has('huabinShangzhongTower')) huabinShangzhongTowerPaving(this.terrain);
        if (keys.has('huabinChunshenSpan')) huabinSpanPaving(this.terrain);
        huabinAvenuePaving(this.terrain,keys);
        if (houses) huabinNeighborPaving(this.terrain, keys);
        bindDongjiaduPassages(this.terrain, ground, keys);
        bindJiangnanBanks(this.terrain, keys);
        bindNanmatouPaving(this.terrain, keys);
        this.terrain.addLowRails(nanmatouNanzhanRails(keys,data.roads));
        this.terrain.prepareCollisionIndex();
        this.sailing.terrain = this.terrain;
        registerVesselRoute(this.terrain, data.river);
        return longchuan ? longchuanReplacements(keys) : undefined;
      };
      if (this.disposed) return;
      this.route = HuangpuSailing.route(data.river);
      this.banks = data.polygons.filter(p => p.kind === 'water' || p.kind === 'green');
      if (streamed) {
        // The sign font and river catalogue are independent of GLB decode.
        // Both remain abortable with this city and only bind to a verified scene.
        const details = this.loadRiverDetails();
        const pack = await streamed;
        if (pack) {
          const keys = new Set<string>();
          pack.scene.traverse(node=>{
            const key=node.userData.spaceBundSite??node.userData.spacePudongSite;
            if (key) keys.add(key);
          });
          const north=replaceNanpuNorth(pack.scene,data.roads,keys);
          data.roads=north.roads;
          const replaceLegacy = prepareGround(keys,north.columns);
          if (keys.has('huabinLongwuTrees') || replaceLegacy) pack.scene.traverse(node => {
            if (!(node instanceof THREE.Mesh)) return;
            const role = node.material.userData?.spaceShaderKey;
            if (role === HORIZON+'canopy' && keys.has('huabinLongwuTrees')) retireLongwuStrips(node.geometry);
            replaceLegacy?.(node.geometry, role);
          });
          retireLongtengCanopies(pack.scene, keys);
          if (data.roads.length > baseRoadCount) {
            this.root.add(createShanghaiRoads(data.roads, this.material.bind(this), undefined, false, this.roadLights, baseRoadCount));
          }
          this.root.userData.spaceRevision = pack.revision;
          this.root.userData.spaceExport = pack.source;
          await this.loadBlender(data, pack, details);
          return;
        }
        if (this.disposed) return;
      }
      // Never translate a transient stream failure into a multi-gigabyte
      // authoring download. The bundled city uses the same cameras and terrain.
      if (!this.streaming && this.source === 'blender') { prepareGround(new Set()); await this.loadBlender(data); return; }
      this.root.userData.spaceSource = 'bootstrap';
      const [horizon, districts, fontResponse] = bootstrap ?? await fallback();
      const preview=districts?.filter(s=>!nanpuRaised(s.key));
      if (this.disposed) return;
      // Coverage travels with the preview. The foreground only needs to load
      // the modelling catalogue itself on the non-worker fallback path.
      const generators = preview ? [] : (await import('./space-shanghai-lujiazui')).lujiazuiSites(data.polygons, data.roads)
        .filter(s=>!nanpuRaised(s.key));
      if (this.disposed) return;
      const sites = preview ?? generators;
      const keys = new Set(sites.map(site => site.key));
      const replaceLegacy = prepareGround(keys);
      if (!fontResponse.ok) throw new Error(`Bund sign font HTTP ${fontResponse.status}`);
      const fontData = await fontResponse.json();
      if (this.disposed) return;
      const font = new FontLoader().parse(fontData);
      if (preview) {
        this.stream = attachDistricts(preview,this.root,data,font,m=>{
          this.materials.add(m);
          this.restoreBlenderMaterial(m);
        },this.night,signal,() => this.changed('detail'),this.narrow);
        if (this.landing && Object.hasOwn(SHANGHAI_VIEWS,this.landing)) {
          const preset=SHANGHAI_VIEWS[this.landing];
          const camera=new THREE.PerspectiveCamera(this.narrow ? preset.mobileFov??60 : preset.fov??46,1.8,.02,20000);
          camera.position.fromArray(preset.camera);
          camera.lookAt(new THREE.Vector3(...preset.target));
          this.stream.update(camera,null,preset.subject ?? preset.walkSites?.[0]);
        }
      }
      const distant = skylinePart('skyline', horizon, this.material.bind(this));
      this.root.add(distant);
      for (const mesh of distant.children) if (mesh instanceof THREE.Mesh) {
        const role = mesh.material.userData.spaceShaderKey;
        replaceLegacy?.(mesh.geometry, role);
        if (role === HORIZON+'canopy' && keys.has('huabinLongwuTrees')) retireLongwuStrips(mesh.geometry);
        if (role === HORIZON+'glass' || role === HORIZON+'wall') {
          this.facade(mesh.material.color.getHex(), role === HORIZON+'glass', false, mesh.material, true);
        } else if (role === HORIZON+'roof') bindDistrictRoof(mesh.material);
      }
      for (const bridge of horizon.bridges) this.root.add(skylinePart(bridge.id, horizon, this.material.bind(this)));
      const facades = [this.facade(0xc2beb0, false), this.facade(0xa4a49b, false), this.facade(0x7e9caa, true), this.facade(0xadb7b6, true)];
      const grass = this.material(0x536548), pavement = this.material(0x9a9788);
      // Draw the city ground as a background, before water and structures, without
      // storing depth: at city distances the buffer cannot reliably distinguish
      // the river from the ground only 0.5 m below it, even with tessellation.
      pavement.depthWrite = false;
      if (this.progressive) this.finishStreet(pavement, data);
      const walks = new Set(sites.flatMap(site => site.walks));
      const ground = new THREE.Mesh(cityGround(sites.flatMap(site => site.openings)), pavement);
      ground.renderOrder = -1;
      ground.rotation.x = -Math.PI / 2; ground.position.set(-2000, -1, 6000); ground.receiveShadow = true; this.root.add(ground);
      const authored = new Set(sites.flatMap(site => site.ids));
      const greens = new Set(sites.flatMap(site => site.greens));
      const batches = new Map<string,{ footprints:Footprints; material:THREE.Material }>();
      const waters: THREE.Shape[] = [];
      for (let i = 0; i < data.polygons.length; i++) {
        const p = data.polygons[i], [x, z] = p.points[0];
        if (p.kind === 'water') { waters.push(shape(p)); continue; }
        if (p.kind === 'green' && greens.has(p.id)) continue;
        if (p.kind === 'building' && (SHANGHAI_ARCHITECTURE_IDS.has(p.id) || authored.has(p.id))) continue;
        if (p.kind === 'building' && landmarks.some(l => p.points.every(([px, pz]) => Math.hypot(px - l.x, pz - l.z) < l.radius))) continue;
        if (p.kind === 'building' && p.height! <= p.minHeight!) continue;
        const variant = p.kind === 'green' ? 4 : p.height! > 65 ? 2 + i % 2 : i % 2;
        const key=`${Math.floor(x / 1000)}:${Math.floor(z / 1000)}:${variant}`;
        let batch=batches.get(key);
        if (!batch) {
          batch={footprints:new Footprints(),material:p.kind==='green'?grass:facades[variant]};
          batches.set(key,batch);
        }
        batch.footprints.add(p);
        if (i % 700 === 699) { await new Promise(resolve => setTimeout(resolve, 0)); if (this.disposed) return; }
      }
      const network = createShanghaiRoads(data.roads, this.material.bind(this), walks, false, this.roadLights);
      if (this.progressive) shandongRoadFinish(network, data.roads);
      this.root.add(network);
      if (!keys.has('bundSidewalk')) this.root.add(createBundStreets(data.roads, data.polygons, this.material.bind(this), this.roadLights));
      const quays = createShanghaiQuays(data.polygons, this.material.bind(this), keys);
      // CityGeometry batches stone first and the separate light channel second.
      quaySurface(quays.children[0], WATER_LEVEL, false);
      quaySurface(quays.children[1], WATER_LEVEL, true);
      this.root.add(quays);
      this.traffic = new ShanghaiTraffic(data.roads, this.material.bind(this), this.narrow);
      this.root.add(this.traffic.root);
      const prepareRoofs = districtRoofMapper(data.polygons, this.progressive ? shandongWalls(data.polygons) : undefined);
      for (const {footprints,material} of batches.values()) {
        const mesh = new THREE.Mesh(footprints.geometry(),material);
        if (material !== grass && prepareRoofs(mesh.geometry)) shandongWallFinish(mesh);
        mesh.castShadow = mesh.receiveShadow = true;
        this.root.add(mesh);
      }
      batches.clear();
      const normals = await new THREE.TextureLoader().loadAsync('/assets/space/shanghai-v1/waternormals.jpg');
      if (this.disposed) { normals.dispose(); return; }
      this.textures.add(normals);
      const channels = distant.children.find(o => o instanceof THREE.Mesh && riverExtension(o));
      if (!(channels instanceof THREE.Mesh)) throw new Error('Missing outer river');
      this.makeWater(extendRiver(new THREE.ShapeGeometry(waters), channels, this.inlets), normals); this.makeLandmarks(this.material(0xadb7b6, .58, .3));
      this.root.add(createShanghaiBridges(this.material.bind(this)));
      const architecture = createShanghaiArchitecture(data.polygons, this.material.bind(this), data.roads, { keys, footprints: authored });
      this.root.add(architecture);
      addShanghaiSigns(architecture, font, this.material.bind(this));
      if (!this.stream) {
        for (const site of generators) {
          const group=site.create(this.material.bind(this),font);
          for(const child of group.children){
            if(!(child instanceof THREE.Mesh))continue;
            const material=child.material;
            const key=material.userData.spaceShaderKey;
            if(key?.startsWith('xuhui-'))this.bindWestBund(material,key);
          }
          this.root.add(group);
        }
      }
      const details = await this.loadRiverDetails(font);
      if (this.disposed) return;
      this.makeTrees(data.polygons, grass, new Set(sites.flatMap(s => s.replanted)));
      retireLongtengCanopies(this.root, keys);
      if (details) this.riverDetail = details.add(this.root, data, this.material.bind(this), details.font, 'bootstrap',
        (m, key) => this.bindRiverFinish(m, key), authored, this.terrain);
      this.facadeLighting.register(this.root);
      this.bindFoliage();
      const reflection = reflectCity(this.root, this.terrain?.polygons ?? data.polygons, data.roads);
      for (const texture of reflection.textures) this.textures.add(texture);
      await reflection.ready;
      if (this.disposed) return;
      this.distantGlass = shanghaiDistantGlass(this.root, this.materials);
      this.creekGate.bind(this.root);
      this.regentMirror = installRegentMirror(this.root, this.narrow);
      this.museumMirror = installMuseumMirror(this.root, this.narrow);
      this.makeBoats();
      this.changed();
    } catch (error) { if (!this.disposed) { this.dispose(); throw error; } }
  }

  private finishStreet(m: THREE.MeshStandardMaterial, data: ShanghaiData) {
    const texture = streetSurface(m, data, this.night, this.narrow);
    if (texture) this.textures.add(texture);
    this.roadLights?.receive(m);
    if (texture) addShandongApproach(this.root, data.roads, m, data.polygons);
  }

  // The export and authoring path must not capture these additions a second time.
  private async loadRiverDetails(font?: Font) {
    if (!this.progressive) return;
    try {
      const [catalogue, signs] = await Promise.all([
        import('./space-shanghai-river-details'),
        font ?? fetch(signFontUrl, { signal: this.abort.signal })
          .then(async response => {
            if (!response.ok) throw new Error(`Shanghai sign font HTTP ${response.status}`);
            return new FontLoader().parse(await response.json());
          }),
      ]);
      return {
        add: catalogue.addRiverDetails, font: signs,
        glass: catalogue.applyBund26Glass, canopy: catalogue.applyXuhui26Canopy,
        expoLighting: catalogue.applyExpo26Lighting, pudong: catalogue.applyPudong26,
      };
    } catch (error) {
      if (!this.disposed) console.warn('Shanghai river details unavailable', error);
    }
  }

  private leafCutout?: THREE.Texture;

  private bindBranches(m: THREE.MeshStandardMaterial) {
    if (m.map) return;
    // Districts can arrive after the initial traversal. Never draw an
    // untextured branch card while its neighbours already have cutouts.
    if (!this.leafCutout) {
      this.leafCutout = branchTexture();
      this.textures.add(this.leafCutout);
    }
    m.map = this.leafCutout;
    m.alphaTest = .43;
    m.alphaToCoverage = true;
    m.side = THREE.DoubleSide;
  }

  private bindFoliage() {
    for (const m of this.materials) {
      if (m instanceof THREE.MeshStandardMaterial && m.userData.spaceShaderKey === LEAF_KEY) this.bindBranches(m);
    }
  }

  private async loadBlender(data: ShanghaiData, pack?: Awaited<ReturnType<typeof streamedCity>>,
    catalogue = this.loadRiverDetails()) {
    const { scene } = pack ?? await loadSpaceBlender('shanghai', progress => {
      if (!this.disposed) this.progress?.(progress);
    }, this.abort.signal);
    // Attach first so the same disposer owns even an interrupted or failed load.
    this.root.add(scene);
    if (this.disposed) { this.dispose(); return; }
    if (scene.userData.space_contract !== 2) throw new Error('Shanghai needs Blender contract 2');
    this.root.userData.spaceSource = 'blender';
    const details = await catalogue;
    if (this.disposed) return;
    const finishes: (() => void)[] = [];
    const nodes = new Map<string, THREE.Object3D>();
    const prepareRoofs = districtRoofMapper(data.polygons, this.progressive ? shandongWalls(data.polygons) : undefined);
    scene.traverse(o => {
      nodes.set(o.userData.spaceId, o);
      if (typeof o.userData.spaceName === 'string') o.name = o.userData.spaceName;
      // Blender appends .001 through .003 to the other three dials, and
      // glTF also sanitizes the names. Bind the eight animated nodes by ID.
      const hand = /^root\/147\/5\/[4-7]\/([23])$/.exec(o.userData.spaceId);
      if (hand) o.name = hand[1] === '2' ? 'Customs hour hand' : 'Customs minute hand';
      if (typeof o.userData.spaceVisible === 'boolean') o.visible = o.userData.spaceVisible;
      if (!pack && nanpuRaised(o.userData.spacePudongSite)) o.visible=false;
      if (Number.isFinite(o.userData.spaceRenderOrder)) o.renderOrder = o.userData.spaceRenderOrder;
      if (!(o instanceof THREE.Mesh)) return;
      details?.glass(o, this.night, finishes);
      details?.canopy(o);
      details?.expoLighting(o, finishes);
      details?.pudong(o, this.night, finishes);
      o.castShadow = o.userData.spaceCastShadow === true;
      o.receiveShadow = o.userData.spaceReceiveShadow === true;
      if (!Array.isArray(o.material)) placeHorizon(o, String(o.material.userData.spaceShaderKey ?? ''));
      for (const [from, to] of [['_buildingdata', 'buildingData'], ['_bundbuildingid', 'bundBuildingId'], ['_bundlighttop', 'bundLightTop']]) {
        const attribute = o.geometry.getAttribute(from);
        if (attribute) o.geometry.setAttribute(to, attribute);
      }
      if (prepareRoofs(o.geometry)) finishes.push(() => shandongWallFinish(o));
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        this.materials.add(m);
        for (const value of Object.values(m)) if (value instanceof THREE.Texture) this.textures.add(value);
      }
    });
    // Stable IDs belong to the one-time migration contract, independent of
    // artist renaming/reordering. Their geometry remains editable in the source.
    const pool = nodes.get('root/0'), traffic = nodes.get('root/5');
    const water = nodes.get('root/131'), boats = ['149', '150', '151', '152'].map(id => nodes.get(`root/${id}`));
    if (!pool || !traffic || !(water instanceof THREE.Mesh) || boats.some(o => !(o instanceof THREE.InstancedMesh))) throw new Error(`Missing Shanghai animation bindings: ${[pool, traffic, water, ...boats].map(o => `${o?.userData.spaceId}:${o?.type}`).join(', ')}`);
    pool.removeFromParent();
    scene.updateWorldMatrix(true, true);
    const bank = [...nodes.values()].find(o => o.userData.bundNumber === 6);
    const polygon = data.polygons.find(p => p.id === 'way/178408827');
    const bankWidth = bank?.userData.frontage as number;
    const annex = bank && polygon ? polygon.points.map(([x, z]) => bank.worldToLocal(new THREE.Vector3(x, 0, z))).filter(p => p.x > bankWidth / 2 - .2 && p.z < -.5) : [];
    const left = Math.min(...annex.map(p => p.x)), right = Math.max(...annex.map(p => p.x)), wingZ = Math.min(...annex.map(p => p.z));
    if (![bankWidth, left, right, wingZ].every(Number.isFinite) || right - left < 1) throw new Error('Invalid Commercial Bank lighting binding');
    const bankLights = { width: bankWidth, axes: bank!.userData.groundOpeningCenters as number[], wingAxes: [.24, .5, .76].map(t => THREE.MathUtils.lerp(left, right, t)), wingZ };
    for (const m of this.materials) {
      if (typeof m.userData.spaceDepthWrite === 'boolean') m.depthWrite = m.userData.spaceDepthWrite;
      if (m instanceof THREE.MeshStandardMaterial && !m.userData.spaceRuntimeShader) this.restoreBlenderMaterial(m, bankLights);
    }
    for (const finish of finishes) finish();
    quaySurface(nodes.get('root/4/0'), WATER_LEVEL, false);
    quaySurface(nodes.get('root/4/1'), WATER_LEVEL, true);
    const surface = nodes.get('root/1');
    if (this.progressive && surface instanceof THREE.Mesh && surface.material instanceof THREE.MeshStandardMaterial) {
      this.finishStreet(surface.material, data);
      shandongRoadFinish(nodes.get('root/2/2'), data.roads);
    }
    if (details) {
      this.riverDetail = details.add(scene, data, this.material.bind(this), details.font, 'blender',
        (m, key) => this.bindRiverFinish(m, key), undefined, this.terrain, this.narrow ? undefined : this.flightFinishes);
      this.bindFoliage();
    }
    const reflection = reflectCity(scene, this.terrain?.polygons ?? data.polygons, data.roads, this.progressive ? this.abort.signal : undefined);
    for (const texture of reflection.textures) this.textures.add(texture);
    this.distantGlass = shanghaiDistantGlass(scene, this.materials);
    this.creekGate.bind(scene);
    this.regentMirror = installRegentMirror(scene, this.narrow);
    this.museumMirror = installMuseumMirror(scene,this.narrow);
    const hallMirror = nodes.get('swfc-skywalk-20260913/interior-mirror');
    if (hallMirror instanceof THREE.Mesh && hallMirror.material instanceof THREE.MeshStandardMaterial) {
      let mirrorPiers: THREE.Mesh | undefined;
      scene.traverse(o => {
        if (o instanceof THREE.Mesh && !Array.isArray(o.material) && o.material.userData.spaceSwfcTopMaterialRole === 'pier-cladding') mirrorPiers = o;
      });
      const fixtures = [
        'swfc-hall-lighting-20260913/handrails', 'swfc-hall-lighting-20260913/lamp-trim',
        'swfc-hall-ends-20260913/metal', 'swfc-hall-ends-20260913/panels',
      ].flatMap(id => {
        const node = nodes.get(id);
        return node instanceof THREE.Mesh && node.material instanceof THREE.MeshStandardMaterial ? [node.material] : [];
      });
      const floor = nodes.get('swfc-floor-finish-20260913/floor');
      this.interiorMirrors = new BlenderInteriorMirrors(hallMirror, this.narrow, mirrorPiers, fixtures,
        floor instanceof THREE.Mesh && floor.material instanceof THREE.MeshStandardMaterial ? floor : undefined);
    }
    this.traffic = new ShanghaiTraffic(data.roads, this.material.bind(this), this.narrow, traffic);
    if (this.progressive) this.traffic.bindSignalLenses(data.roads, nodes.get('authored/pudong/crossCore'),
      nodes.get('authored/pudong/crossOuter'), nodes.get('authored/pudong/crossWest'), nodes.get('authored/pudong/crossSouth'));
    this.root.add(this.traffic.root);
    this.boats = boats[0] as THREE.InstancedMesh;
    this.boatDetails = boats.slice(1) as THREE.InstancedMesh[];
    for (const part of this.boatDetails) part.instanceMatrix = this.boats.instanceMatrix;
    const normals = await new THREE.TextureLoader().loadAsync('/assets/space/shanghai-v1/waternormals.jpg');
    this.textures.add(normals);
    if (this.disposed) { this.dispose(); return; }
    const channels = [...nodes.values()].find(o => o instanceof THREE.Mesh && riverExtension(o));
    const river = this.makeWater(channels instanceof THREE.Mesh ? extendRiver(water.geometry, channels, this.inlets) : water.geometry, normals);
    river.position.copy(water.position); river.quaternion.copy(water.quaternion); river.scale.copy(water.scale);
    river.renderOrder = water.renderOrder;
    water.parent!.add(river); water.removeFromParent();
    this.facadeLighting.register(scene);
    if (this.terrain) this.terrain.flightMeshes = new ShanghaiFlightMeshes(scene);
    if (pack) {
      this.stream = new ShanghaiStream(pack.tiles, nodes, this.abort.signal, () => this.changed('detail'), this.narrow, this.night, pack.profiles, this.terrain?.sightlines);
      if (this.progressive) {
        this.batches = new ShanghaiBatches(this.root, nodes, this.night);
        if (!this.narrow) this.reflectedSkyline = riverSilhouette(nodes,this.night,river.material,
          boats as THREE.InstancedMesh[], this.facadeLighting.root);
      }
    }
    await reflection.ready;
    if (!this.disposed) this.changed();
  }

  private restoreBlenderMaterial(m: THREE.MeshStandardMaterial, bank?: { width: number; axes: number[]; wingAxes: number[]; wingZ: number }) {
    const key = String(m.userData.spaceShaderKey ?? '').replace(/^traffic-/, '');
    const factory = (color: number, metal?: number, rough?: number, light?: number) => this.material(color, metal, rough, light, m);
    const facade = /^shanghai-facade-(true|false)-(true|false)$/.exec(key);
    const stone = /-bund-stone-shadowed-([\d.]+)-(true|false)-([\d.,]*)-([\d.]+)/.exec(key);
    const roof = /-bund-roof-shadowed-([\d.]+)-([\d.]+)/.exec(key);
    const street = /-bund-street-(true|false)-(true|false)/.exec(key);
    const tower = /-supertall-glass-([\d.]+)-([\d.]+)-(true|false)/.exec(key);
    const system = curtainSystem(key), finish = finishType(key);
    const heritage = bundHeritageFinish(key);
    const gate = gateSkin(key);
    const heroes = heroesRole(key);
    const waitanyuan = waitanyuanRole(key);
    const panorama = panoramaRole(key);
    const redHall = redHallRole(key), reception = receptionRole(key);
    const union = unionRole(key);
    const consulate = consulateRole(key), river = riverRole(key), regent = regentRole(key), astor = astorRole(key), broadway = broadwayRole(key);
    if (key === HORIZON+'glass' || key === HORIZON+'wall') {
      this.facade(m.color.getHex(), key === HORIZON+'glass', false, m, true);
    }
    else if (key === HORIZON+'roof') bindDistrictRoof(factory(m.color.getHex(), m.metalness, m.roughness));
    // Retain the shipyard's native glTF PBR, including its baked emission.
    else if (key === 'mifa-1862') factory(m.color.getHex(),m.metalness,m.roughness);
    else if (key === portScreenKey) portDisplay(factory(m.color.getHex(),m.metalness,m.roughness,.001));
    else if (key === portStoneKey || key === portOakKey) mediaPortStone(factory(m.color.getHex(),m.metalness,m.roughness,.026),key===portOakKey);
    else if (key === foyerKey) foyerLight(factory(m.color.getHex(),m.metalness,m.roughness,m.userData.spaceIllumination || .001));
    else if (gate) gateFinish(factory(m.color.getHex(),m.metalness,m.roughness,m.userData.spaceIllumination),gate);
    else if (heritage) heritage(factory(m.color.getHex(),m.metalness,m.roughness,m.userData.spaceIllumination));
    else if (key.startsWith('xuhui-')) this.bindWestBund(factory(m.color.getHex(),m.metalness,m.roughness,m.userData.spaceIllumination),key);
    else if (key.startsWith(HORIZON)) factory(m.color.getHex(),m.metalness,m.roughness,m.userData.spaceIllumination);
    else if (system) {
      // Preserve the suite groups authored behind the clear Crystal Plaza
      // skin. The default glass lighting alone discards their occupancy.
      const suites = system === 'bluecap' && /^Crystal Plaza T[1-3] (Occupied office bays|Office lining)$/.test(m.name);
      const light = suites && m.userData.spaceIllumination > 0 ? m.userData.spaceIllumination : .001;
      curtain(factory(m.color.getHex(), m.metalness, m.roughness, light), system);
    }
    else if (key === EYE_JADE || key === EYE_BRASS) eyeMaterial(factory(m.color.getHex(),m.metalness,m.roughness,.001),key === EYE_JADE);
    else if (key === TOWER_SKIN || key === TOWER_INNER) towerGlass(factory(m.color.getHex(),m.metalness,m.roughness,.001),key === TOWER_SKIN);
    else if (key === 'bund-regent-clear-v1') regentGlass(factory(m.color.getHex(), m.metalness, m.roughness, .001));
    else if (key === 'pudong-glass-structural-v1') architecturalGlass(factory(m.color.getHex(), m.metalness, m.roughness, .001));
    else if (key === 'pudong-glass-pool-v1') reflectivePool(factory(m.color.getHex(), m.metalness, m.roughness, .001));
    else if (key === 'pudong-opal-sign-v1') logoLight(factory(m.color.getHex(), m.metalness, m.roughness, .002));
    else if (key === ATRIUM_COVE || key === ATRIUM_CARS) galleryLight(factory(m.color.getHex(),m.metalness,m.roughness,m.userData.spaceIllumination),key === ATRIUM_CARS);
    else if (key === OUTLINE_LIGHT) outlineLight(factory(m.color.getHex(),m.metalness,m.roughness,m.userData.spaceIllumination));
    else if (key === PIER_LIGHT) lightGuide(factory(m.color.getHex(),m.metalness,m.roughness,.001));
    else if (key === PIER_TERRAZZO) whiteTerrazzo(factory(m.color.getHex(),m.metalness,m.roughness,.001));
    else if (key === HOTEL_FOYER) entranceFinish(factory(m.color.getHex(),m.metalness,m.roughness,m.userData.spaceIllumination));
    else if (key === CONVENTION_STONE) columnLight(factory(m.color.getHex(),m.metalness,m.roughness,m.userData.spaceIllumination));
    else if (key === GLOBE) atlasGlass(factory(m.color.getHex(),m.metalness,m.roughness,.001));
    else if (key === MAP_MIRROR) mirrorWall(factory(m.color.getHex(),m.metalness,m.roughness,.001));
    else if (key === MAP_LAMP) mapLamp(factory(m.color.getHex(), m.metalness, m.roughness, .001));
    else if (key === ADVERT_KEY) displaySurface(factory(m.color.getHex(), m.metalness, m.roughness, .001));
    else if (finish) exteriorFinish(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination), finish);
    else if (key === BED_KEY) bedding(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination));
    else if (isYuFinish(key)) gardenLighting(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination),key);
    else if (key === LEAF_KEY) {
      packedFoliage(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination || .001));
      if (this.progressive) this.bindBranches(m);
    }
    else if (key === 'aurora-opal-v1') museumGlazing(factory(m.color.getHex(), m.metalness, m.roughness, .001));
    else if (key === 'pudong-ballroom-v1') ballroomLights(masonry(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination)));
    else if (key === 'pudong-arrivals-v1') ballroomLights(shanghaiStreetMaterial(factory, true, true), true);
    else if (key === 'pudong-netting-v1') wireNet(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination));
    else if (broadway) broadwayCladding(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination), broadway);
    else if (heroes) heroesFinish(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination), heroes);
    else if (waitanyuan) waitanyuanFinish(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination), waitanyuan);
    else if (panorama) panoramaFinish(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination), panorama);
    else if (reception) receptionFinish(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination), reception);
    else if (redHall) redHallFinish(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination), redHall);
    else if (union) unionFinish(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination), union);
    else if (consulate) consulateFinish(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination), consulate);
    else if (river) riverFinish(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination), river, this.bridgeLight);
    else if (astor) astorFinish(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination), astor);
    else if (regent) regentFinish(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination), regent);
    else if (key === 'bund-regent-stone-v1') regentStone(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination));
    else if (key === 'pudong-hotel-stone-v1') hotelStone(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination));
    else if (key === 'pudong-roof-trays-v1') sheetMetal(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination));
    else if (key === 'pudong-coursed-stone-v1') masonry(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination));
    else if (facade) this.facade(m.color.getHex(), facade[1] === 'true', facade[2] === 'true', m);
    else if (stone) {
      bundStone(factory, m.color.getHex(), Number(stone[1]), stone[2] === 'true', stone[3] ? stone[3].split(',').map(Number) : [], Number(stone[4]));
      if (key.endsWith('-peace-riverfront-wash')) applyPeaceWash(m);
      if (key.endsWith('-news-two-stone-zones')) applyNewsStone(m);
      if (bank && key.includes('-commercial-bank-fixtures-')) applyCommercialFixtures(m, bank.width, bank.axes, bank.wingAxes, bank.wingZ);
    } else if (roof) roofMetal(factory, m.color.getHex(), Number(roof[1]), Number(roof[2]));
    else if (street) {
      shanghaiStreetMaterial(factory, street[1] === 'true', street[2] === 'true');
      this.roadLights?.receive(m);
    }
    else if (tower) glazing(factory, this.officeWindows, m.color.getHex(), Number(tower[1]), Number(tower[2]), tower[3] === 'true');
    else if (key.endsWith('-bund-marking-aa')) {
      applyShanghaiMarking(m);
      this.roadLights?.receive(m);
    }
    else if (key === 'oriental-pearl-panels-v1') pearlGlazing(factory(m.color.getHex(), m.metalness, m.roughness, .012));
    else if (key === 'oriental-pearl-core-v1' || key === 'oriental-pearl-panel-v1' || key === 'oriental-pearl-window-v1') {
      pearlCladding(factory(m.color.getHex(), m.metalness, m.roughness, .001),
        key === 'oriental-pearl-core-v1' ? 'core' : key === 'oriental-pearl-panel-v1' ? 'panel' : 'window');
    }
    else if (key === 'oriental-pearl-led') this.pearlMaterial(m);
    else if (key === 'shanghai-lit-boat-cabin') this.cabinMaterial(m);
    else {
      const illumination = /^shanghai-illumination-([\d.]+)$/.exec(key);
      if (illumination || /^shanghai-illumination-uniform-v1(?:-height-v1)?$/.test(key)) {
        // Existing .blend/GLB assets encode this in the old key; new exports
        // retain the unrounded authoring value in a separate userData field.
        const value = illumination ? Number(illumination[1]) : m.userData.spaceIllumination;
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new Error(`Invalid Blender illumination: ${key}`);
        if (key.endsWith('-height-v1') && m.userData.spaceIlluminationHeight === undefined) throw new Error('Missing Blender illumination height profile');
        factory(m.color.getHex(), m.metalness, m.roughness, value);
        if (m.userData.spaceMaterialId?.includes('/root/133/Pearl ')) pearlMastLight(m);
      }
      else if (key && !key.includes('onBeforeCompile') && !key.includes('trafficVisibility')) throw new Error(`Unsupported Blender material: ${key}`);
    }
    if (!key.startsWith('xuhui-')) this.roadLights?.receiveFinish(m, key);
    m.needsUpdate = true;
  }

  private makeWater(shapes: THREE.Shape[] | THREE.BufferGeometry, normals: THREE.Texture) {
    // Three.js Water's bundled normal map is served locally, including mipmaps.
    normals.wrapS = normals.wrapT = THREE.RepeatWrapping; normals.anisotropy = 4; normals.needsUpdate = true;
    const geometry = shapes instanceof THREE.BufferGeometry ? shapes : new THREE.ShapeGeometry(shapes);
    if (this.terrain) registerVesselWater(this.terrain,geometry);
    const surface = this.surface = new HuangpuSurface(geometry,normals,this.night,this.narrow);
    const water = surface.mesh;
    const m = water.material;
    const reflect = water.onBeforeRender.bind(water);
    // Reflection coordinates are projected in world space. Reuse the last
    // projection between nearby frames on a ride, but refresh immediately
    // after a turn or jump. A short dolly can reuse the world projection
    // across several frames. Only the low-frequency reflected scene is
    // cached. Normals, rain, foam, boat wakes and ripples update every frame.
    const origin = new THREE.Vector3(), orientation = new THREE.Quaternion();
    const visible=riverVisibility(geometry);
    let stamp = -Infinity, lens = NaN, aspect = NaN, revision = -1, detail = 1;
    let capturedSubmerged = false;
    water.onBeforeRender = (...args) => {
      if (args[2].userData.spaceRearView) return;
      const camera = args[2], eye:THREE.Vector3 = m.uniforms.eye.value;
      eye.setFromMatrixPosition(camera.matrixWorld);
      const zoom = camera.projectionMatrix.elements[5];
      const river=visible(camera,water,eye);
      if (river==='outside') return;
      const far=river==='distant';
      if (!far && eye.y<72) surface.prepareRain();
      // Reflector skips a back-facing plane. Never label the previous
      // view as a fresh capture while the camera is underneath.
      if (m.uniforms.swimming.value && eye.y <= water.position.y) {
        stamp = -Infinity;
        return;
      }
      // A wave can cover the lens while the camera has already crossed
      // the flat reflector. Its grazing view collapses the reflected rows.
      // Refresh on surfacing, then resume normal reuse.
      const submerged = m.uniforms.swimming.value && m.uniforms.swimClearance.value <= 0;
      if (capturedSubmerged && !submerged) stamp = -Infinity;
      const moving = this.cameraDetail < 1;
      const maxAge = far ? 320 : eye.y<5 ? 90 : this.cameraDetail < .5 ? 180 : 124;
      if (revision===this.reflectionRevision && this.lastTime-stamp<maxAge &&
          (moving || detail === 1) && Math.abs(lens/zoom-1)<(moving?.08:.001) &&
          Math.abs(aspect/camera.projectionMatrix.elements[0]-1)<(moving?.08:.001) &&
          eye.distanceToSquared(origin)<(moving?Math.max(far?360:2.25,eye.y*eye.y*.2):.0001) &&
          Math.abs(orientation.dot(camera.quaternion))>(moving?(far?.989:.9984):.999999)) return;
      stamp = this.lastTime;
      capturedSubmerged = submerged;
      revision = this.reflectionRevision;
      detail = this.cameraDetail;
      origin.copy(eye);
      orientation.copy(camera.quaternion);
      lens = zoom;
      aspect = camera.projectionMatrix.elements[0];
      // The parent render has already updated every world matrix. The
      // reflected camera is independent and still updates its own transform.
      const scene=args[1], auto=scene.matrixWorldAutoUpdate;
      scene.matrixWorldAutoUpdate=false;
      try {
        const skyline = moving && this.reflectedSkyline;
        const draw = () => reflect(...args);
        if (skyline && eye.y > 64) skyline.draw(scene, this.root, draw);
        else if (!(skyline && this.batches?.withNearbyReflections(eye, 165,
          (near, replaced) => skyline.draw(scene, this.root, draw, near, replaced)))) {
          if (this.batches) this.batches.reflect(draw);
          else draw();
        }
        surface.captureProjection();
      } finally { scene.matrixWorldAutoUpdate=auto; }
    };
    guardPlanarReflection(water);
    water.rotation.x = -Math.PI / 2; water.position.y = -.5; water.userData.spaceBackdrop = true;
    this.root.add(water);
    return water;
  }

  private mesh(g: THREE.BufferGeometry, m: THREE.Material, position: Vec3, group: THREE.Group = this.root) {
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(...position); group.add(mesh); return mesh;
  }
  private pearlMaterial(target?: THREE.MeshStandardMaterial) {
    const pearl = this.material(0xc3629a, .55, .34, .008, target);
    const compilePearl = pearl.onBeforeCompile;
    pearl.onBeforeCompile = (shader, renderer) => {
      compilePearl.call(pearl, shader, renderer);
      shader.vertexShader = 'varying vec2 pearlUV; varying vec3 pearlViewNormal;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npearlUV=uv; pearlViewNormal=normalize(normalMatrix*normal);');
      shader.fragmentShader = 'varying vec2 pearlUV; varying vec3 pearlViewNormal;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec2 led=pearlUV*vec2(96.,48.); vec2 pixel=max(fwidth(led),vec2(.001));
        vec2 edge=abs(fract(led)-.5);
        float dots=(1.-smoothstep(.075,.075+pixel.x,edge.x))*(1.-smoothstep(.075,.075+pixel.y,edge.y));
        dots=mix(.0225,dots,1.-smoothstep(.15,.55,max(pixel.x,pixel.y)));
        // Photo reference shows discrete LEDs on a dark shell. Preserve their
        // integrated energy at distance instead of flooding the whole sphere.
        float facing=pow(abs(normalize(pearlViewNormal).z),.65);
        vec3 ledColor=mix(vec3(.035,.22,1.),vec3(.1,.8,.7),smoothstep(.18,.7,pearlUV.y));
        ledColor=mix(ledColor,vec3(.8,.025,.24),smoothstep(.72,.95,pearlUV.y));
        totalEmissiveRadiance+=cityNight*ledColor*dots*3.2*facing;
      `);
    };
    pearl.customProgramCacheKey = () => 'oriental-pearl-led';
    return pearl;
  }

  private makeLandmarks(silver: THREE.Material) {
    this.root.add(createShanghaiSupertalls(this.material.bind(this), this.officeWindows));
    this.root.add(createOrientalPearl(this.material.bind(this)));
    // Landmark silhouettes are authored approximations at OSM positions, not surveyed meshes.
    this.mesh(new THREE.SphereGeometry(87, 48, 20), silver, [-991, 20, 6952]).scale.set(1, .26, .82);
    const chinaRed = this.material(0x963d30, .2, .6);
    for (let i = 0; i < 7; i++) this.mesh(new THREE.BoxGeometry(70 + i * 12, 5, 66 + i * 11), chinaRed, [-878, 20 + i * 6, 7460]);
    for (const x of [-903, -853]) for (const z of [7435, 7485]) this.mesh(new THREE.BoxGeometry(10, 25, 10), chinaRed, [x, 12, z]);
  }

  private makeTrees(polygons: Polygon[], material: THREE.Material, replanted: Set<string>) {
    const seeds = parkSeeds(polygons,this.narrow ? 1200 : 2800).filter(p => !replanted.has(p.id));
    const trees = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), material, seeds.length);
    trees.userData.spaceParkTrees = true;
    const matrix = new THREE.Object3D();
    seeds.forEach(({position, index: i}, slot) => {
      matrix.position.set(...position);
      matrix.scale.set(2.7 + i % 3, 4 + i % 3, 2.8 + i % 2);
      matrix.rotation.y = i * 2.4;
      matrix.updateMatrix();
      trees.setMatrixAt(slot, matrix.matrix);
    });
    this.root.add(trees);
  }

  private cabinMaterial(target?: THREE.MeshStandardMaterial) {
    return riverVesselCabin(this.material(0x244653,.2,.3,.001,target), this.night);
  }

  private makeBoats() {
    const hull = new THREE.Shape([[-6,-24],[6,-24],[6,16],[3,25],[0,29],[-3,25],[-6,16]].map(([x,z]) => new THREE.Vector2(x,-z)));
    const geometry = new THREE.ExtrudeGeometry(hull, { depth: 4, bevelEnabled: false }); geometry.rotateX(-Math.PI / 2); geometry.translate(0,-2,0);
    this.boats = new THREE.InstancedMesh(geometry, this.material(0x334347, .3, .4), 12);
    this.root.add(this.boats);
    const deck = new THREE.BoxGeometry(10,3,34); deck.translate(0,3,-3);
    const windows = new THREE.BoxGeometry(8.8,2.2,25); windows.translate(0,5.6,-5);
    const roof = new THREE.BoxGeometry(10, .7, 29); roof.translate(0,7,-4);
    const cabin = this.cabinMaterial();
    for (const [g,m] of [[deck,this.material(0xd9d9cd,.2,.45,.2)],[windows,cabin],[roof,this.material(0xe1e1d5,.2,.5,.15)]] as const) {
      const mesh = new THREE.InstancedMesh(g,m,12); mesh.instanceMatrix = this.boats.instanceMatrix;
      this.boatDetails.push(mesh); this.root.add(mesh);
    }
  }

  setWeather(weather: Weather, night: number, sunDirection: THREE.Vector3, riverColor: RiverColor = 'huangpu', timeOfDay?: string) {
    this.reflectionRevision++;
    this.interiorMirrors?.invalidateProbe();
    this.night.value = night;
    this.creekGate.weather(weather);
    this.traffic?.setWeather(night, ['drizzle','rain','downpour','thunderstorm','typhoon'].includes(weather) ? 1 : 0);
    if (timeOfDay !== undefined) this.timeOfDay = timeOfDay;
    setShanghaiClockTime(this.root, this.timeOfDay);
    if (!this.surface) return;
    const storm = ['typhoon', 'thunderstorm', 'downpour'].includes(weather);
    const rippled = ['windy', 'rain', 'drizzle'].includes(weather);
    this.westBund.weather(storm,rippled,weather,night);
    this.surface.weather(weather,sunDirection,riverColor);
  }

  get lightingTransitioning() { return this.facadeLighting?.transitioning ?? false; }

  // Capturing a still also restores the full view, without advancing the
  // cruise, light fades, water clock or traffic between the two renders.
  setCameraDetail(camera: THREE.PerspectiveCamera, detail = 1) {
    this.cameraDetail = detail;
    this.distantGlass?.(camera.position, detail < 1);
    this.westBund?.update(camera, this.lastTime, this.elapsed, detail < 1);
    this.skylineDetail?.(camera, detail);
    this.riverDetail?.(camera);
    this.riverVessels?.update(camera, detail, this.elapsed);
  }

  soundSources(eye: THREE.Vector3) {
    return { banks: this.banks, car: this.traffic?.nearestCar(eye), boats: this.boats };
  }

  update(time: number, motion: boolean, camera: THREE.PerspectiveCamera, target: THREE.Vector3, traveller?: THREE.Vector3, detail = 1, roadUser?: TrafficObstacle) {
    const dt = this.lastTime ? Math.min(.1, (time - this.lastTime) / 1000) : 0; this.lastTime = time;
    if (motion) this.elapsed += dt;
    if (this.route && this.boats) {
      const length = this.route.getLength();
      if (this.cruising) {
        const speed = this.cruiseView === 'air' ? 95 : 9.6;
        this.distance = Math.min(length, this.distance + dt * speed * this.cruiseSpeedScale);
      }
      this.sailing.update(this.route, this.boats, this.boatDetails, this.elapsed, camera, target,
        this.distance, this.cruising ? this.cruiseView : undefined, this.pilot);
      if (this.cruising && this.distance >= length) { this.cruising = false; this.changed(); }
    }
    this.surface?.vesselWake.update(dt,this.pilot);
    this.surface?.update(this.boats,camera,this.elapsed,motion || this.cruising || this.pilot ? dt : 0);
    this.setCameraDetail(camera, detail);
    const shadowChanged = this.facadeLighting?.update(camera, this.night.value, dt) ?? false;
    this.regentMirror?.update(camera);
    this.museumMirror?.update(camera);
    this.interiorMirrors?.update(camera, !this.lightingTransitioning);
    const parked=this.terrain?.parked;
    const obstacles=parked ? (roadUser ? [roadUser,parked] : [parked]) : roadUser ? [roadUser] : undefined;
    this.traffic?.update(this.elapsed, traveller, camera.position, camera, obstacles);
    return shadowChanged;
  }

  dispose() {
    this.disposed = true; this.cruising = false; this.abort.abort(); this.root.removeFromParent();
    if (this.terrain) this.terrain.flightMeshes = undefined;
    this.stream?.dispose();
    this.regentMirror?.dispose();
    this.museumMirror?.dispose();
    this.interiorMirrors?.dispose();
    this.traffic?.dispose();
    this.traffic = undefined;
    this.root.traverse(o => {
      if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of Array.isArray(o.material) ? o.material : [o.material]) this.materials.add(m); }
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
    // Reflector disposes its own material and reflection framebuffer.
    if (this.surface) {
      this.materials.delete(this.surface.mesh.material);
      this.surface.dispose();
      this.surface = undefined;
    }
    this.reflectedSkyline?.dispose();
    this.batches?.dispose();
    this.facadeLighting.dispose();
    this.westBund.dispose();
    this.materials.forEach(m => m.dispose()); this.textures.forEach(t => t.dispose()); this.root.clear();
  }
}
