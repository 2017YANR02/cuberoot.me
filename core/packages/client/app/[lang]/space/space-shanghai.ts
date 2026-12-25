import { riverVisibility } from './space-shanghai-river-visibility';
import { skylineDetail } from './space-shanghai-distance';
import { westBundExposure } from './space-xuhui-exposure';
import { WestBundRuntime } from './space-xuhui-runtime';
import { attachDistricts, fetchDistricts } from './space-shanghai-districts';
import { ShanghaiStream, streamedCity } from './space-shanghai-stream';
import { waitanyuanFinish, waitanyuanRole } from './space-bund-waitanyuan-finish';
import { heroesFinish, heroesRole } from './space-bund-heroes-finish';
import { shanghaiDistantGlass } from './space-shanghai-distant-glass';
import { panoramaFinish, panoramaRole } from './space-bund-panorama-finish';
import { bundRoads, type BundRoads } from './space-bund-journey';
import { ATRIUM_CARS, ATRIUM_COVE, galleryLight } from './space-shanghai-jinmao-light';
import * as THREE from 'three';
import shanghaiCameras from './space-shanghai-cameras.json';
import { Footprints } from './space-shanghai-footprints';
import { Water } from 'three/addons/objects/Water.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { BRIDGE_LIGHTS, DEFAULT_BRIDGE_LIGHT, type BridgeLight, RIVER_COLORS, type RiverColor, type Vec3, type Weather } from './space-state';
import { createShanghaiBridges, createShanghaiRoads, type ShanghaiRoad } from './space-shanghai-bridges';
import { shanghaiShape as shape, type ShanghaiPolygon as Polygon } from './space-shanghai-geometry';
import { createShanghaiArchitecture, setShanghaiClockTime, SHANGHAI_ARCHITECTURE_IDS, applyPeaceWash } from './space-shanghai-architecture';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { addShanghaiSigns } from './space-shanghai-signs';
import { createBundStreets, createShanghaiQuays, shanghaiStreetMaterial, applyShanghaiMarking } from './space-shanghai-streets';
import { exteriorFinish, finishType } from './space-shanghai-finishes';
import { BED_KEY, bedding } from './space-shanghai-garden';
import { parkSeeds, branchTexture, LEAF_KEY, packedFoliage } from './space-shanghai-planting';
import { extendRiver, HORIZON, loadSkyline, placeHorizon, riverExtension, skylinePart } from './space-shanghai-horizon';
import { cityGround } from './space-shanghai-ground';
import { OUTLINE_LIGHT, outlineLight } from './space-shanghai-outline-light';
import { PIER_LIGHT, lightGuide } from './space-shanghai-pearl-pier';
import { PIER_TERRAZZO, whiteTerrazzo } from './space-shanghai-pier-lounge';
import { HOTEL_FOYER, entranceFinish } from './space-shanghai-convention-entrance';
import { CONVENTION_STONE, columnLight } from './space-shanghai-convention';
import { GLOBE, atlasGlass } from './space-shanghai-globes';
import { installMuseumMirror, mirrorWall, MAP_MIRROR } from './space-shanghai-map-mirror';
import { mapLamp, MAP_LAMP } from './space-shanghai-map-stone';
import { lujiazuiSites } from './space-shanghai-lujiazui';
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
import { masonry, sheetMetal } from './space-shanghai-masonry';
import { reflectCity } from './space-shanghai-reflections';
import { EYE_BRASS, EYE_JADE, eyeMaterial } from './space-shanghai-tower-eye-light';
import { TOWER_INNER, TOWER_SKIN, towerGlass } from './space-shanghai-tower-glass';
import { architecturalGlass, regentGlass, reflectivePool } from './space-shanghai-glass';
import { logoLight } from './space-shanghai-super-cladding';
import { ADVERT_KEY, displaySurface } from './space-shanghai-advert';
import { curtain, curtainSystem } from './space-shanghai-curtain';
import { createOrientalPearl, pearlCladding, pearlGlazing, pearlMastLight } from './space-shanghai-pearl';
import { createShanghaiSupertalls, glazing } from './space-shanghai-supertalls';
import { shanghaiWindowTexture, bundStone, roofMetal } from './space-shanghai-facades';
import { applyNewsStone } from './space-shanghai-bund';
import { applyCommercialFixtures } from './space-shanghai-commercial-bank';
import { loadSpaceBlender, SPACE_ASSET_SOURCE, type SpaceAssetProgress } from './space-blender';
import { ShanghaiTraffic } from './space-shanghai-traffic';
import { ShanghaiFacadeLighting } from './space-shanghai-lighting';
import { BlenderInteriorMirrors, guardPlanarReflection } from './space-planar-reflections';

type Point = [number, number];
type Road = ShanghaiRoad;
export type ShanghaiData = { version: number; origin: Point; river: Point[]; polygons: Polygon[]; roads: Road[] };
export const SHANGHAI_VIEWS = shanghaiCameras as { [K in keyof typeof shanghaiCameras]: {
  zh: string; en: string; camera: Vec3; target: Vec3; near?: number; shadowSpan?: number; shiftY?: number; inside?: boolean; fov?: number; mobileFov?: number; tour?: 'waibaidu';
} };
export type ShanghaiView = keyof typeof SHANGHAI_VIEWS;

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
  cruising = false;
  distance = 0;
  private elapsed = 0;
  private lastTime = 0;
  private abort = new AbortController();
  private disposed = false;
  private travelling = false;
  private water?: Reflector & { material: THREE.ShaderMaterial };
  private regentMirror?: ReturnType<typeof installRegentMirror>;
  private museumMirror?: ReturnType<typeof installMuseumMirror>;
  private interiorMirrors?: BlenderInteriorMirrors;
  private boats?: THREE.InstancedMesh;
  private boatTime = NaN;
  private boatDetails: THREE.InstancedMesh[] = [];
  streets?: BundRoads;
  stream?: ShanghaiStream;
  private distantGlass?: ReturnType<typeof shanghaiDistantGlass>;
  private traffic?: ShanghaiTraffic;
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
  private westBund: WestBundRuntime;
  private skylineDetail?: ReturnType<typeof skylineDetail>;

  constructor(private narrow: boolean, private changed: () => void, private source: 'blender' | 'bootstrap' = SPACE_ASSET_SOURCE, private progress?: (progress: SpaceAssetProgress) => void, private streaming = false, private progressive = false, private landing?:ShanghaiView | null) {
    this.root.name = 'Shanghai Huangpu River';
    this.facadeLighting = new ShanghaiFacadeLighting(narrow);
    this.westBund = new WestBundRuntime(narrow,changed,this.root);
    this.root.add(this.facadeLighting.root);
    this.textures.add(this.officeWindows); this.textures.add(this.homeWindows);
    this.ready = this.load().then(()=>{
      if (this.disposed) return;
      this.skylineDetail=skylineDetail(this.root);
    });
  }

  private material(color: number, metalness = 0, roughness = .8, illumination = 0, target?: THREE.MeshStandardMaterial) {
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
    if (illumination) {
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
      shader.fragmentShader = 'varying vec3 cityBuilding,cityPosition,cityNormal; varying vec2 cityUV; uniform float cityNight; uniform sampler2D cityWindows;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 facadeUV=${tower ? 'cityUV' : 'vec2(abs(cityNormal.x)>.6?cityPosition.z:cityPosition.x,cityPosition.y)'}/vec2(${glass ? '2.8,3.8' : '3.4,3.2'});
        vec2 edge=abs(fract(facadeUV)-.5), aa=fwidth(facadeUV);
        float resolved=1.-smoothstep(.3,.85,max(aa.x,aa.y));
        float windowMask=(1.-smoothstep(.39-aa.x,.39+aa.x,edge.x))*(1.-smoothstep(.36-aa.y,.36+aa.y,edge.y));
        windowMask=mix(.5616,windowMask,resolved)*(1.-smoothstep(.5,.85,abs(cityNormal.y)));
        diffuseColor.rgb*=mix(1.,${glass ? '.66' : '.32'},windowMask);
        // Each footprint owns a seed, height and base. Offices light up in floor
        // groups; homes in separate rooms, with one colour temperature per block.
        // Keep the per-building atlas offset constant across every triangle.
        float seed=floor(cityBuilding.x+.5), localHeight=max(0.,cityPosition.y-cityBuilding.z);
        float office=step(65.,cityBuilding.y);
        float lit=texture2D(cityWindows,(facadeUV+vec2(mod(seed,32.),floor(seed/32.)))/vec2(32.,64.)).r;
        vec3 lampColor=mix(vec3(1.,.66,.34),vec3(.65,.82,1.),step(.57,fract(seed*.017)) * office);
        float wall=1.-smoothstep(.5,.85,abs(cityNormal.y));
        float crownDistance=abs(localHeight-cityBuilding.y+1.2);
        float crownAA=max(fwidth(localHeight),.2);
        float crown=(1.-smoothstep(.35,.35+crownAA,crownDistance))*min(1.,1.4/crownAA)*office*step(.72,fract(seed*.031));
      `);
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float occupancy=mix(.12,1.,smoothstep(.15,.85,fract(seed*.043)));
        totalEmissiveRadiance+=cityNight*wall*(lampColor*lit*.09*occupancy + vec3(1.,.52,.18)*crown*.9 + vec3(.055,.029,.012)*exp(-localHeight*.14));
      `);
    };
    m.customProgramCacheKey = () => distant ? HORIZON+(glass?'glass':'wall') : `shanghai-facade-${glass}-${tower}`;
    return m;
  }

  private async load() {
    try {
      const signal = this.abort.signal;
      const early = this.source === 'bootstrap' && !this.streaming;
      const [response,skyline,preview,signs] = await Promise.all([
        fetch('/assets/space/shanghai-v1/huangpu.json?v=20260908-traffic', {signal}),
        early ? loadSkyline(signal) : undefined,
        early && this.progressive && typeof Worker !== 'undefined' ? fetchDistricts(signal).catch(error=>{
          if (!this.disposed) console.warn('Shanghai preview unavailable',error);
        }) : undefined,
        early ? fetch('/assets/space/shanghai-v1/sign-font.json?v=20261225-2',{signal}) : undefined,
      ]);
      if (!response.ok) throw new Error(`Shanghai map HTTP ${response.status}`);
      const data: unknown = await response.json(); validateShanghaiData(data);
      this.streets = bundRoads(data.roads);
      if (this.disposed) return;
      this.route = new THREE.CurvePath();
      for (let i = 1; i < data.river.length; i++) this.route.add(new THREE.LineCurve3(new THREE.Vector3(data.river[i - 1][0], 0, data.river[i - 1][1]), new THREE.Vector3(data.river[i][0], 0, data.river[i][1])));
      if (this.streaming) {
        const pack = await streamedCity(this.abort.signal, this.progress).catch(error => {
          if (!this.disposed) console.warn('Shanghai packages unavailable, using standard scene', error);
        });
        if (pack) { await this.loadBlender(data, pack); return; }
        if (this.disposed) return;
      }
      if (this.source === 'blender') { await this.loadBlender(data); return; }
      const horizon = skyline ?? await loadSkyline(signal);
      if (this.disposed) return;
      const sites = lujiazuiSites(data.polygons, data.roads);
      const fontResponse = signs ?? await fetch('/assets/space/shanghai-v1/sign-font.json?v=20261225-2', { signal: this.abort.signal });
      if (!fontResponse.ok) throw new Error(`Bund sign font HTTP ${fontResponse.status}`);
      const fontData = await fontResponse.json();
      if (this.disposed) return;
      const font = new FontLoader().parse(fontData);
      if (preview && preview.length === sites.length && preview.every((d,i)=>d.key===sites[i].key)) {
        this.stream = attachDistricts(preview,this.root,data,font,m=>{
          this.materials.add(m);
          this.restoreBlenderMaterial(m);
        },this.night,signal,this.changed,this.narrow);
        if (this.landing && Object.hasOwn(SHANGHAI_VIEWS,this.landing)) {
          const preset=SHANGHAI_VIEWS[this.landing];
          const camera=new THREE.PerspectiveCamera(this.narrow ? preset.mobileFov??60 : preset.fov??46,1.8,.02,20000);
          camera.position.fromArray(preset.camera);
          camera.lookAt(new THREE.Vector3(...preset.target));
          this.stream.update(camera,null);
        }
      }
      const distant = skylinePart('skyline', horizon, this.material.bind(this));
      this.root.add(distant);
      for (const mesh of distant.children) if (mesh instanceof THREE.Mesh) {
        const role = mesh.material.userData.spaceShaderKey;
        if (role === HORIZON+'glass' || role === HORIZON+'wall') {
          this.facade(mesh.material.color.getHex(), role === HORIZON+'glass', false, mesh.material, true);
        }
      }
      for (const bridge of horizon.bridges) this.root.add(skylinePart(bridge.id, horizon, this.material.bind(this)));
      const facades = [this.facade(0xc2beb0, false), this.facade(0xa4a49b, false), this.facade(0x7e9caa, true), this.facade(0xadb7b6, true)];
      const grass = this.material(0x536548), pavement = this.material(0x9a9788);
      // Draw the city ground as a background, before water and structures, without
      // storing depth: at city distances the buffer cannot reliably distinguish
      // the river from the ground only 0.5 m below it, even with tessellation.
      pavement.depthWrite = false;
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
      this.root.add(createShanghaiRoads(data.roads, this.material.bind(this), walks));
      this.root.add(createBundStreets(data.roads, data.polygons, this.material.bind(this)));
      this.root.add(createShanghaiQuays(data.polygons, this.material.bind(this)));
      this.traffic = new ShanghaiTraffic(data.roads, this.material.bind(this), this.narrow);
      this.root.add(this.traffic.root);
      for (const {footprints,material} of batches.values()) {
        const mesh = new THREE.Mesh(footprints.geometry(),material);
        mesh.castShadow = mesh.receiveShadow = true;
        this.root.add(mesh);
      }
      batches.clear();
      const normals = await new THREE.TextureLoader().loadAsync('/assets/space/shanghai-v1/waternormals.jpg');
      if (this.disposed) { normals.dispose(); return; }
      this.textures.add(normals);
      const channels = distant.children.find(o => o instanceof THREE.Mesh && riverExtension(o));
      if (!(channels instanceof THREE.Mesh)) throw new Error('Missing outer river');
      this.makeWater(extendRiver(new THREE.ShapeGeometry(waters), channels), normals); this.makeLandmarks(this.material(0xadb7b6, .58, .3));
      this.root.add(createShanghaiBridges(this.material.bind(this)));
      const architecture = createShanghaiArchitecture(data.polygons, this.material.bind(this), data.roads);
      this.root.add(architecture);
      this.facadeLighting.register(architecture);
      addShanghaiSigns(architecture, font, this.material.bind(this));
      if (!this.stream) {
        for (const site of sites) {
          const group=site.create(this.material.bind(this),font);
          if(site.district==='xuhui')for(const child of group.children){
            if(!(child instanceof THREE.Mesh))continue;
            const material=child.material;
            const key=material.userData.spaceShaderKey;
            if(key?.startsWith('xuhui-'))this.westBund.bind(material,key);
          }
          this.root.add(group);
        }
      }
      let leaves: THREE.Texture | undefined;
      for (const m of this.materials) if (m instanceof THREE.MeshStandardMaterial && m.userData.spaceShaderKey === LEAF_KEY) {
        m.map = leaves ??= branchTexture();
      }
      if (leaves) this.textures.add(leaves);
      for (const t of reflectCity(this.root, data.polygons, data.roads)) this.textures.add(t);
      this.distantGlass = shanghaiDistantGlass(this.root, this.materials);
      this.creekGate.bind(this.root);
      this.regentMirror = installRegentMirror(this.root, this.narrow);
      this.museumMirror = installMuseumMirror(this.root, this.narrow);
      this.makeTrees(data.polygons, grass, new Set(sites.flatMap(s => s.replanted))); this.makeBoats();
      this.changed();
    } catch (error) { if (!this.disposed) { this.dispose(); throw error; } }
  }

  private async loadBlender(data: ShanghaiData, pack?: Awaited<ReturnType<typeof streamedCity>>) {
    const { scene } = pack ?? await loadSpaceBlender('shanghai', progress => { if (!this.disposed) this.progress?.(progress); });
    // Attach first so the same disposer owns even an interrupted or failed load.
    this.root.add(scene);
    if (this.disposed) { this.dispose(); return; }
    if (scene.userData.space_contract !== 2) throw new Error('Shanghai needs Blender contract 2');
    this.root.userData.spaceSource = 'blender';
    const nodes = new Map<string, THREE.Object3D>();
    scene.traverse(o => {
      nodes.set(o.userData.spaceId, o);
      if (typeof o.userData.spaceName === 'string') o.name = o.userData.spaceName;
      // Legacy bootstrap predates spaceName. glTF sanitizes spaces in node names.
      if (/^Customs_(hour|minute)_hand$/.test(o.name)) o.name = o.name.replaceAll('_', ' ');
      if (typeof o.userData.spaceVisible === 'boolean') o.visible = o.userData.spaceVisible;
      if (Number.isFinite(o.userData.spaceRenderOrder)) o.renderOrder = o.userData.spaceRenderOrder;
      if (!(o instanceof THREE.Mesh)) return;
      o.castShadow = o.userData.spaceCastShadow === true;
      o.receiveShadow = o.userData.spaceReceiveShadow === true;
      if (!Array.isArray(o.material)) placeHorizon(o, String(o.material.userData.spaceShaderKey ?? ''));
      for (const [from, to] of [['_buildingdata', 'buildingData'], ['_bundbuildingid', 'bundBuildingId'], ['_bundlighttop', 'bundLightTop']]) {
        const attribute = o.geometry.getAttribute(from);
        if (attribute) o.geometry.setAttribute(to, attribute);
      }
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
    for (const t of reflectCity(scene, data.polygons, data.roads)) this.textures.add(t);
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
    this.root.add(this.traffic.root);
    this.boats = boats[0] as THREE.InstancedMesh;
    this.boatDetails = boats.slice(1) as THREE.InstancedMesh[];
    for (const part of this.boatDetails) part.instanceMatrix = this.boats.instanceMatrix;
    const normals = await new THREE.TextureLoader().loadAsync('/assets/space/shanghai-v1/waternormals.jpg');
    this.textures.add(normals);
    if (this.disposed) { this.dispose(); return; }
    const channels = [...nodes.values()].find(o => o instanceof THREE.Mesh && riverExtension(o));
    this.makeWater(channels instanceof THREE.Mesh ? extendRiver(water.geometry, channels) : water.geometry, normals);
    this.water!.position.copy(water.position); this.water!.quaternion.copy(water.quaternion); this.water!.scale.copy(water.scale);
    this.water!.renderOrder = water.renderOrder;
    water.parent!.add(this.water!); water.removeFromParent();
    this.facadeLighting.register(scene);
    if (pack) this.stream = new ShanghaiStream(pack.tiles, nodes, this.abort.signal, this.changed, this.narrow);
    this.changed();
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
    const heroes = heroesRole(key);
    const waitanyuan = waitanyuanRole(key);
    const panorama = panoramaRole(key);
    const redHall = redHallRole(key), reception = receptionRole(key);
    const union = unionRole(key);
    const consulate = consulateRole(key), river = riverRole(key), regent = regentRole(key), astor = astorRole(key), broadway = broadwayRole(key);
    if (key === HORIZON+'glass' || key === HORIZON+'wall') {
      this.facade(m.color.getHex(), key === HORIZON+'glass', false, m, true);
    }
    // Retain the shipyard's native glTF PBR, including its baked emission.
    else if (key === 'mifa-1862') factory(m.color.getHex(),m.metalness,m.roughness);
    else if (key.startsWith('xuhui-')) this.westBund.bind(factory(m.color.getHex(),m.metalness,m.roughness,m.userData.spaceIllumination),key);
    else if (key.startsWith(HORIZON)) factory(m.color.getHex(),m.metalness,m.roughness,m.userData.spaceIllumination);
    else if (system) curtain(factory(m.color.getHex(), m.metalness, m.roughness, .001), system);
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
    else if (key === LEAF_KEY) packedFoliage(factory(m.color.getHex(), m.metalness, m.roughness, m.userData.spaceIllumination));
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
    else if (street) shanghaiStreetMaterial(factory, street[1] === 'true', street[2] === 'true');
    else if (tower) glazing(factory, this.officeWindows, m.color.getHex(), Number(tower[1]), Number(tower[2]), tower[3] === 'true');
    else if (key.endsWith('-bund-marking-aa')) applyShanghaiMarking(m);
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
    m.needsUpdate = true;
  }

  private makeWater(shapes: THREE.Shape[] | THREE.BufferGeometry, normals: THREE.Texture) {
    // Three.js Water's bundled normal map is served locally, including mipmaps.
    normals.wrapS = normals.wrapT = THREE.RepeatWrapping; normals.anisotropy = 4; normals.needsUpdate = true;
    const geometry = shapes instanceof THREE.BufferGeometry ? shapes : new THREE.ShapeGeometry(shapes);
    const template = new Water(geometry, { waterNormals: normals, waterColor: 0x4d5746, sunColor: 0xffebca, sunDirection: new THREE.Vector3(-.5, .55, .5).normalize(), distortionScale: 1.2, fog: true });
    // Reuse Water's shader with Reflector's public dispose/getRenderTarget lifecycle.
    // The template is never rendered and therefore allocates no GPU render target.
    const source = template.material;
    const uniforms = { ...source.uniforms }; delete uniforms.mirrorSampler;
    // Reflector already includes modelMatrix in textureMatrix; Water normally does not.
    const vertexShader = source.vertexShader.replace('mirrorCoord = textureMatrix * mirrorCoord;', 'mirrorCoord = textureMatrix * vec4( position, 1.0 );');
    this.water = new Reflector(geometry, { textureWidth: this.narrow ? 512 : 1024, textureHeight: this.narrow ? 512 : 1024, multisample: 0,
      shader: { name: 'HuangpuWater', uniforms: { ...uniforms, riverSlope: { value: .28 }, riverTint: { value: 0 }, riverNight: this.night, tDiffuse: { value: null }, color: { value: new THREE.Color() } }, vertexShader,
        fragmentShader: ('uniform float riverSlope, riverTint, riverNight;\n' + source.fragmentShader).replaceAll('mirrorSampler', 'tDiffuse')
          // Retain metre-scale ripples and add a resolved, broader wave scale so
          // night reflections break up even from the high drone viewpoints.
          .replace('vec4 noise = getNoise( worldPosition.xz * size );', 'vec4 noise = mix(getNoise(worldPosition.xz*size),getNoise(worldPosition.xz*2.4),.45);')
          .replace('( 0.001 + 1.0 / distance )', '( 0.004 + 1.0 / distance )')
          // The two park ponds are sheltered from the ferry wakes. The
          // bounds only intersect water IDs 134626455 and 165166860.
          .replace('vec3 surfaceNormal =', `vec2 parkXZ=worldPosition.xz;
            bool pond=all(lessThan(abs(parkXZ-vec2(261.,1412.)),vec2(76.,71.))) ||
              all(lessThan(abs(parkXZ-vec2(-300.,1130.)),vec2(54.,24.)));
            float slope=riverSlope*(pond?.34:1.);
            vec3 surfaceNormal =`)
          .replace('noise.xzy * vec3( 1.5, 1.0, 1.5 )', 'noise.xzy * vec3( slope, 1.0, slope )')
          .replace('vec3 outgoingLight = albedo;', `if(pond) {
            vec3 pool=mix(vec3(.036,.12,.114), waterColor, riverTint) * mix(1.,.065,riverNight);
            vec3 body=pool*(.91+diffuseLight*sunColor*.46)*(.62+.38*getShadowMask());
            albedo=mix(body,reflectionSample+specularLight,.119+.881*reflectance);
          }
          vec3 outgoingLight = albedo;`)
          .replace('* waterColor;', '* waterColor * mix(1.0, 0.06, riverNight);')
          // Filter diffuse sunlight through the chosen water tint, while leaving
          // surface reflections/specular highlights and the natural preset intact.
          .replace('sunColor * diffuseLight * 0.3', 'sunColor * diffuseLight * mix(vec3(0.3), waterColor * 0.8, riverTint)') } }) as Reflector & { material: THREE.ShaderMaterial };
    source.dispose();
    const m = this.water.material as THREE.ShaderMaterial; m.lights = true; m.fog = true; m.uniforms.normalSampler.value = normals;
    const reflect = this.water.onBeforeRender.bind(this.water);
    // Reflection coordinates are projected in world space. Reuse the last
    // projection between nearby frames on a ride, but refresh immediately
    // after a turn or jump. A short dolly can reuse the world projection
    // across several frames. Refresh at rest even with weather motion off.
    const origin = new THREE.Vector3(), orientation = new THREE.Quaternion();
    const visible=riverVisibility(geometry);
    let stamp = -Infinity, lens = NaN;
    this.water.onBeforeRender = (...args) => {
      if (args[2].userData.spaceRearView) return;
      const camera = args[2], eye:THREE.Vector3 = m.uniforms.eye.value;
      eye.setFromMatrixPosition(camera.matrixWorld);
      const zoom = camera.projectionMatrix.elements[5];
      const river=visible(camera,this.water!,eye);
      if (river==='outside') return;
      const far=river==='distant';
      if (this.travelling && this.lastTime-stamp<(far?320:124) && Math.abs(lens/zoom-1)<.12 &&
          eye.distanceToSquared(origin)<Math.max(far?360:2.25,eye.y*eye.y*.2) &&
          Math.abs(orientation.dot(camera.quaternion))>(far?.989:.9984)) return;
      stamp = this.lastTime;
      origin.copy(eye);
      orientation.copy(camera.quaternion);
      lens = zoom;
      reflect(...args);
    };
    guardPlanarReflection(this.water);
    this.water.rotation.x = -Math.PI / 2; this.water.position.y = -.5; this.water.userData.spaceBackdrop = true; m.uniforms.size.value = 48;
    this.root.add(this.water);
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
    const cabin = this.material(0x244653,.2,.3,.001,target), compile = cabin.onBeforeCompile;
    cabin.onBeforeCompile = (shader, renderer) => {
      compile.call(cabin, shader, renderer);
      shader.vertexShader = 'varying float cabinAlong,cabinWall;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncabinAlong=(abs(normal.x)>.5?position.z:position.x)/2.8; cabinWall=1.-abs(normal.y);');
      shader.fragmentShader = 'varying float cabinAlong,cabinWall;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float frame=abs(fract(cabinAlong)-.5), aa=max(fwidth(cabinAlong),.001);
        float windowLight=mix(.7,1.-smoothstep(.35-aa,.35+aa,frame),1.-smoothstep(.3,1.,aa));
        totalEmissiveRadiance+=vec3(1.,.65,.3)*cityNight*1.8*windowLight*cabinWall;
      `);
    };
    cabin.customProgramCacheKey = () => 'shanghai-lit-boat-cabin';
    return cabin;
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
    this.interiorMirrors?.invalidateProbe();
    this.night.value = night;
    this.creekGate.weather(weather);
    this.traffic?.setWeather(night, ['drizzle','rain','downpour','thunderstorm','typhoon'].includes(weather) ? 1 : 0);
    if (timeOfDay !== undefined) this.timeOfDay = timeOfDay;
    setShanghaiClockTime(this.root, this.timeOfDay);
    if (!this.water) return;
    const storm = ['typhoon', 'thunderstorm', 'downpour'].includes(weather);
    const rippled = ['windy', 'rain', 'drizzle'].includes(weather);
    this.westBund.weather(storm,rippled,weather,night);
    this.water.material.uniforms.riverSlope.value = storm ? .9 : rippled ? .65 : .4;
    this.water.material.uniforms.distortionScale.value = storm ? 8 : rippled ? 4 : 1.8;
    const tint = this.water.material.uniforms.waterColor.value as THREE.Color;
    this.water.material.uniforms.riverTint.value = Number(riverColor !== 'huangpu');
    tint.setHex(RIVER_COLORS[riverColor].color);
    if (storm) {
      if (riverColor === 'huangpu') tint.setHex(0x364740);
      else tint.multiplyScalar(.65);
    }
    this.water.material.uniforms.sunDirection.value.copy(sunDirection);
    this.water.material.uniforms.sunColor.value.setHex(storm ? 0x788a92 : 0xffebca).multiplyScalar(THREE.MathUtils.smoothstep(sunDirection.y, 0, .18));
  }

  get lightingTransitioning() { return this.facadeLighting?.transitioning ?? false; }

  update(time: number, motion: boolean, camera: THREE.PerspectiveCamera, target: THREE.Vector3, traveller?: THREE.Vector3, travelling = false) {
    this.travelling = travelling;
    const dt = this.lastTime ? Math.min(.1, (time - this.lastTime) / 1000) : 0; this.lastTime = time;
    if (motion) this.elapsed += dt;
    if (this.water) this.water.material.uniforms.time.value = this.elapsed * .65;
    this.westBund?.update(camera,time,this.elapsed,travelling);
    this.skylineDetail?.(camera);
    this.distantGlass?.(camera.position);
    this.traffic?.update(this.elapsed, traveller, camera.position);
    const shadowChanged = this.facadeLighting?.update(camera, this.night.value, dt) ?? false;
    this.regentMirror?.update(camera);
    this.museumMirror?.update(camera);
    this.interiorMirrors?.update(camera, !this.lightingTransitioning);
    if (!this.route) return shadowChanged;
    const length = this.route.getLength();
    if (this.cruising) {
      this.distance = Math.min(length, this.distance + dt * 95);
      const p = this.route.getPoint(Math.min(.999, this.distance / length)), ahead = this.route.getPoint(Math.min(1, (this.distance + 460) / length));
      camera.position.set(p.x, 165, p.z); target.set(ahead.x, 125, ahead.z); camera.lookAt(target);
      if (this.distance >= length - 1) { this.cruising = false; this.changed(); }
    }
    if (this.boats && this.boatTime !== this.elapsed) {
      this.boatTime = this.elapsed;
      const m = new THREE.Object3D();
      for (let i = 0; i < this.boats.count; i++) {
        const t = (i / this.boats.count + this.elapsed * (i % 2 ? -.0005 : .0006) + 1) % 1, p = this.route.getPoint(t), dir = this.route.getTangent(t);
        m.position.set(p.x + dir.z * (i % 2 ? 65 : -65), 1.7, p.z - dir.x * (i % 2 ? 65 : -65)); m.rotation.y = Math.atan2(dir.x, dir.z) + (i % 2 ? Math.PI : 0); m.scale.setScalar(.65 + i % 3 * .17); m.updateMatrix(); this.boats.setMatrixAt(i, m.matrix);
      }
      this.boats.instanceMatrix.needsUpdate = true; this.boats.computeBoundingSphere();
      this.boatDetails.forEach(mesh => mesh.computeBoundingSphere());
    }
    return shadowChanged;
  }

  dispose() {
    this.disposed = true; this.cruising = false; this.abort.abort(); this.root.removeFromParent();
    this.stream?.dispose();
    this.regentMirror?.dispose();
    this.museumMirror?.dispose();
    this.interiorMirrors?.dispose();
    this.root.traverse(o => {
      if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of Array.isArray(o.material) ? o.material : [o.material]) this.materials.add(m); }
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
    // Reflector owns the reflection framebuffer as well as its color texture.
    this.water?.dispose();
    this.facadeLighting.dispose();
    this.westBund.dispose();
    this.materials.forEach(m => m.dispose()); this.textures.forEach(t => t.dispose()); this.root.clear();
  }
}
