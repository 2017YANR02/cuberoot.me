import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { companyContact, companyFloorGloss, companyGlazing, companyMirrorCorner, companyWindow } from './space-company-lighting';
import { guardPlanarReflection } from './space-planar-reflections';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadSpaceBlender, SPACE_ASSET_SOURCE, type SpaceAssetProgress } from './space-blender';
import { RUBIK_ATRIUM, RUBIK_RESIDENCE_ROOFS, rubikAtriumRoofHeight, VILLA_ROOMS, type RoomStyle, type WalkObstacle, type Environment } from './space-state';

import { applyIslandMaterial, createIsland } from './space-island';

const PALETTES = {
  minimal: { sky: 0x9aadb9, ground: 0x7e8986, stone: 0xbcbdb8, frame: 0xc9d0d2, wall: 0xe7e5de, wood: 0x847768, fabric: 0xd6d5cd, mirror: 0x727977, glow: 0xffedce, secondary: 0xe1eeff },
  cyberpunk: { sky: 0x060c17, ground: 0x080e17, stone: 0x20272d, frame: 0x56616b, wall: 0x131c28, wood: 0x18222a, fabric: 0x192730, mirror: 0x121e29, glow: 0x63e3ff, secondary: 0xff518b },
  modern: { sky: 0x8b9ba5, ground: 0x444c40, stone: 0xc7c1b3, frame: 0x4b4941, wall: 0xd4d0c5, wood: 0x625147, fabric: 0xc9c4b9, mirror: 0x5e625b, glow: 0xffd099, secondary: 0xffe0b9 },
} as const;
const EXTRA = {
 vintage: { ...PALETTES.modern, wood: 0x37251d, fabric: 0x74664b, frame: 0x907044, wall: 0xb7aa8f },
 italian: { ...PALETTES.modern, stone: 0xd5c7ac, wall: 0xe4d5bd, wood: 0x836445, fabric: 0xd8c4a4 },
 penthouse: { ...PALETTES.minimal, sky: 0x546777, frame: 0x31383b, wood: 0x504037, fabric: 0xc4bcae },
 japanese: { ...PALETTES.modern, wood: 0xa0845c, stone: 0xb5b3a2, wall: 0xe0dac8, fabric: 0xc5bda6 },
 company: { ...PALETTES.minimal, wood: 0xc5ad86, wall: 0xe5e4dc, frame: 0x3a3d3e, fabric: 0x797d7c }
};


// Deliberately separate from PALETTES.minimal: company and penthouse inherit that palette.
const ATRIUM_PALETTE = { ...PALETTES.minimal, stone: 0xe1dbce, wall: 0xf1eee5, frame: 0x29343b, wood: 0xa87d55, fabric: 0xc5bdae, mirror: 0xa5b8b4, glow: 0xffe1ae };

type V = [number, number, number];
type ResidenceFinishes = {
  graphite: THREE.MeshStandardMaterial; red: THREE.MeshStandardMaterial; yellow: THREE.MeshStandardMaterial; blue: THREE.MeshStandardMaterial;
  green: THREE.MeshStandardMaterial; orange: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial; soil: THREE.MeshStandardMaterial;
  privacy: THREE.MeshPhysicalMaterial; rail: THREE.MeshPhysicalMaterial;
};
const opaqueShadow: THREE.Mesh['onBeforeShadow'] = (_renderer, _object, _camera, _shadowCamera, _geometry, material) => {
  const depth = material as THREE.MeshDepthMaterial;
  // Opaque shadows need no color maps. Three's shared depth uniforms can retain a disposed room's map.
  if (!depth.alphaTest && !depth.alphaHash) { depth.map = null; depth.alphaMap = null; }
};
export class SpaceRoom {
  readonly root = new THREE.Group();
  readonly palette;
  readonly ready: Promise<void>;
  private resume?: () => void;
  private waiting = false;
  get deferred() { return !!this.resume; }
  get pendingVisit() { return this.waiting; }

  enter() {
    this.resume?.();
    this.resume = undefined;
  }
  floor!: Reflector;
  readonly surfaces: THREE.Mesh[] = [];
  readonly obstacles: WalkObstacle[] = [];
  private solids: THREE.Object3D[] = [];
  private lights: THREE.RectAreaLight[] = [];
  private lightSlots = Array.from({ length: 4 }, () => new THREE.RectAreaLight());
  private roof = new THREE.Group();
  private back = new THREE.Group();
  private mirrors: Reflector[] = [];
  private disposeCorner?: () => void;
  private galleryDoors?: (eye: THREE.Vector3) => void;
  private textures = new Map<string, THREE.Texture>();
  private models = new Map<string, Promise<THREE.Group | null>>();
  private carsLoaded = false;
  private distantMeshes?: THREE.Mesh[];
  private residenceFinishesCache: ResidenceFinishes | null = null;
  private plantingGeometry: THREE.SphereGeometry | null = null;
  private disposed = false;
  private glass = new THREE.MeshPhysicalMaterial({ color: 0xd7e6e5, roughness: 0.07, metalness: 0.15, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
  private stone!: THREE.MeshStandardMaterial;
  private wall!: THREE.MeshStandardMaterial;
  private wood!: THREE.MeshStandardMaterial;
  private fabric!: THREE.MeshStandardMaterial;
  private metal!: THREE.MeshStandardMaterial;
  private dark = new THREE.MeshStandardMaterial({ color: 0x242a2b, roughness: 0.5 });
  private ceramic = new THREE.MeshPhysicalMaterial({ color: 0xf0efdf, roughness: 0.12, clearcoat: 1 });
  private led!: THREE.MeshBasicMaterial;
  constructor(readonly style: RoomStyle, private helpers: THREE.Object3D[], private invalidate = () => {}, readonly environment: Environment = 'original', source: 'blender' | 'bootstrap' = SPACE_ASSET_SOURCE, private progress?: (progress: SpaceAssetProgress) => void, deferResidence = false) {
    this.palette = style === 'minimal' && source === 'bootstrap' ? ATRIUM_PALETTE : style in PALETTES ? PALETTES[style as keyof typeof PALETTES] : EXTRA[style as keyof typeof EXTRA];
    const p = this.palette;
    if (!('LTC_FLOAT_1' in THREE.UniformsLib)) RectAreaLightUniformsLib.init();
    if (source === 'blender' || style === 'company') {
      this.carsLoaded = true;
      // A city link can be kilometres from the editable residence. Reserve
      // its four light slots now so a later visit keeps all city shaders hot.
      this.waiting = deferResidence && environment === 'shanghai';
      if (this.waiting) {
        for (const light of this.lightSlots) light.intensity = 0;
        this.root.add(...this.lightSlots);
      }
      const start = this.waiting ? new Promise<void>(resolve => { this.resume = resolve; }) : Promise.resolve();
      this.ready = start.then(() => {
        if (!this.disposed) return this.loadRoom(source);
      }).then(() => { this.waiting = false; }).catch(error => { this.dispose(); throw error; });
      return;
    }
    this.ready = Promise.resolve();
    this.stone = this.material(p.stone, 'marble', 0.25);
    this.wall = new THREE.MeshStandardMaterial({ color: p.wall, roughness: 0.9 });
    this.wood = this.material(p.wood, 'wood', 0.48);
    this.fabric = this.material(p.fabric, 'fabric', 0.95);
    this.metal = new THREE.MeshStandardMaterial({ color: p.frame, metalness: 0.85, roughness: 0.25 });
    this.led = new THREE.MeshBasicMaterial({ color: new THREE.Color(p.glow).multiplyScalar(2.2) });
    this.root.add(this.roof, this.back);
    this.floor = this.mirror(20, 18, [0, 0.014, 0]);
    this.floor.rotation.x = -Math.PI / 2;
    this.surfaces.push(this.floor);
    this.villa();
    this.landscape();
    if (this.style === 'minimal' && this.environment !== 'shanghai') this.rubikCourtyard();
    this.root.updateWorldMatrix(true, true);
    for (const solid of this.solids) {
      const b = new THREE.Box3().setFromObject(solid);
      this.obstacles.push({ minX: b.min.x, maxX: b.max.x, minY: b.min.y, maxY: b.max.y, minZ: b.min.z, maxZ: b.max.z });
    }
    if (this.root.userData.spaceArchitecture === 'rubik-atrium') {
      // Capture each unmerged collision box first. Atrium facades are deeper
      // than the legacy batching pass, so merge their marked leaves bottom-up.
      const facadeGroups: THREE.Group[] = [];
      this.root.traverse(object => {
        if (object instanceof THREE.Group && object.userData.atriumBatch) facadeGroups.push(object);
      });
      for (const group of facadeGroups.reverse()) this.batch(group);
    }
    for (const light of this.lights) {
      light.getWorldPosition(light.position); light.getWorldQuaternion(light.quaternion); light.removeFromParent();
    }
    this.root.add(...this.lightSlots);
    for (const child of this.root.children) if (child instanceof THREE.Group && child !== this.roof) this.batch(child);
    for (const child of this.roof.children) if (child instanceof THREE.Group) this.batch(child);
    this.batch(this.root);
    this.batch(this.roof as THREE.Group);
    this.root.traverse(o => { if (o instanceof THREE.Mesh) o.onBeforeShadow = opaqueShadow; });
  }

  private async loadRoom(kind: 'blender' | 'bootstrap') {
    // The compact room is generated from the same set as the Blender export.
    // Keep both paths on the same contract for mirrors, light rigs and collision.
    const scene = kind === 'bootstrap'
      ? (await import('./space-company-fallback')).buildCompanyFallback()
      : (await loadSpaceBlender(`${this.style}-${this.environment}`, progress => {
        if (!this.disposed) this.progress?.(progress);
      })).scene;
    if (this.disposed) { this.disposeModel(scene); return; }
    let source: THREE.Object3D = scene;
    scene.traverse(o => { if (o.userData.spaceId === 'root') source = o; });
    if (scene.userData.space_contract !== 2) { this.disposeModel(scene); throw new Error('Space Blender asset needs contract 2 export'); }
    this.root.add(scene);
    this.root.userData.spaceSource = kind;
    const objects: THREE.Object3D[] = [];
    scene.traverse(o => objects.push(o));
    const materials = new Set<THREE.Material>();
    for (let object of objects) {
      const tags = object.userData;
      if (typeof tags.spaceVisible === 'boolean') object.visible = tags.spaceVisible;
      if (typeof tags.spaceRenderOrder === 'number') object.renderOrder = tags.spaceRenderOrder;
      if (tags.spaceRole === 'roof') this.roof = object as THREE.Group;
      if (tags.spaceRole === 'back') this.back = object as THREE.Group;
      if (!(object instanceof THREE.Mesh)) continue;
      if (tags.spaceRuntime === 'reflection') {
        // Retain Blender's edited plane and transform; only reflection rendering is live.
        const mirror = this.mirror(1, tags.spaceRole === 'floor' ? 18 : 1, [0, tags.spaceRole === 'floor' ? 0 : 1, 0]);
        mirror.geometry.dispose(); mirror.geometry = object.geometry;
        mirror.position.copy(object.position); mirror.quaternion.copy(object.quaternion); mirror.scale.copy(object.scale);
        mirror.userData = tags; mirror.renderOrder = object.renderOrder;
        const uniforms = (mirror.material as THREE.ShaderMaterial).uniforms;
        if (Number.isFinite(tags.spacePolish)) uniforms.uPolish.value = THREE.MathUtils.clamp(tags.spacePolish, 0, 1);
        if (tags.spaceId === 'root/x5/reflection/0') companyWindow(mirror.material as THREE.ShaderMaterial);
        if (Number.isInteger(tags.spaceTint)) uniforms.color.value.setHex(tags.spaceTint);
        object.parent!.add(mirror); object.removeFromParent();
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose();
        object = mirror;
        if (tags.spaceRole === 'floor') this.floor = mirror;
      } else if (tags.spaceRuntime === 'shadow') {
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose();
        object.material = new THREE.ShadowMaterial({ opacity: .3, depthWrite: false });
      }
      const mesh = object as THREE.Mesh;
      mesh.castShadow = tags.spaceCastShadow === true;
      mesh.receiveShadow = tags.spaceReceiveShadow === true;
      mesh.onBeforeShadow = opaqueShadow;
      if (tags.spaceSurface) this.surfaces.push(mesh);
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) materials.add(material);
    }
    for (const material of materials) {
      if (typeof material.userData.spaceDepthWrite === 'boolean') material.depthWrite = material.userData.spaceDepthWrite;
      if (material.userData.spaceGlass) this.glass = material as THREE.MeshPhysicalMaterial;
      const key = String(material.userData.spaceShaderKey ?? '');
      const kind = /^space-world-texture-(wood|marble|fabric|carpet|parquet)/.exec(key)?.[1];
      if (kind && material instanceof THREE.MeshStandardMaterial) this.configureMaterial(material, kind as 'wood' | 'marble' | 'fabric' | 'carpet' | 'parquet');
      if (material instanceof THREE.MeshStandardMaterial) {
        if (this.style === 'company') companyContact(material);
        if (key === 'space-island-terrain' || key.includes('vCoast')) applyIslandMaterial(material);
        const facade = /^space-city-facade-([0-3])/.exec(key);
        if (facade) this.configureCityFacade(material, Number(facade[1]));
      }
    }
    const rootTags = source.userData;
    if (rootTags.spaceArchitecture) this.root.userData.spaceArchitecture = rootTags.spaceArchitecture;
    if (Array.isArray(rootTags.spaceObstacles)) this.obstacles.push(...rootTags.spaceObstacles);
    for (const light of rootTags.spaceLights ?? []) {
      const area = new THREE.RectAreaLight();
      area.position.fromArray(light.position); area.quaternion.fromArray(light.quaternion);
      area.color.fromArray(light.color); area.intensity = light.intensity; area.width = light.width; area.height = light.height;
      this.lights.push(area);
    }
    // A dolly shot sees the office and both passages in one continuous
    // take. Keep the installed bays lit even when another is closer.
    // Switching area lights by distance shows up as a flash on a camera move.
    if (this.style === 'company') {
      while (this.lightSlots.length < this.lights.length) this.lightSlots.push(new THREE.RectAreaLight());
    }
    if (!this.waiting) this.root.add(...this.lightSlots);
    this.root.updateWorldMatrix(true, true);
    if (rootTags.spaceArchitecture === 'x5-406') {
      this.disposeCorner = companyMirrorCorner(this.mirrors);
      companyGlazing(objects, () => this.mirror(1, 1, [0, 1, 0]));
      companyFloorGloss(objects, () => this.mirror(1, 1, [0, 1, 0]));
      this.galleryDoors = galleryDoors(objects);
    }
    this.invalidate();
  }

  private material(color: number, kind: 'wood' | 'marble' | 'fabric' | 'carpet' | 'parquet', roughness: number) {
    const material = new THREE.MeshStandardMaterial({ color, roughness });
    const loader = new THREE.TextureLoader();
    for (const channel of ['map', 'normalMap'] as const) {
      const name = kind === 'fabric' || kind === 'carpet' || kind === 'parquet' ? 'v2/' + ({ fabric: 'rough_linen', carpet: 'dirty_carpet', parquet: 'herringbone_parquet' }[kind]) + '-' + (channel === 'map' ? 'Diffuse' : 'nor_gl') + '.jpg' : 'v1/' + (kind === 'wood' ? 'wood_floor' : 'marble_01') + (channel === 'map' ? '-Diffuse.jpg' : '-nor_gl.jpg');
      const texture = this.textures.get(name) ?? loader.load('/assets/space/' + name, () => { if (this.disposed) texture.dispose(); else this.invalidate(); });
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.setScalar(kind === 'fabric' ? 5 : 0.25);
      if (channel === 'map') texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      material[channel] = texture; this.textures.set(name, texture);
    }
    material.normalScale.setScalar(kind === 'fabric' ? 0.25 : 0.3);
    this.configureMaterial(material, kind);
    return material;
  }

  private configureMaterial(material: THREE.MeshStandardMaterial, kind: 'wood' | 'marble' | 'fabric' | 'carpet' | 'parquet') {
    // World-scale UVs keep the veining/wood grain consistent across different furniture sizes.
    const officeYarn = this.style === 'company' && (kind === 'fabric' || kind === 'carpet');
    if (officeYarn) {
      if (material.map) material.map.anisotropy = 4;
      if (material.normalMap) material.normalMap.anisotropy = 4;
    }
    material.onBeforeCompile = shader => {
      if (kind === 'fabric' || kind === 'carpet') {
        // The X5 yarn colours are on the mesh. Normalize the two source
        // weaves around their own linear luminances (.027 and .45).
        const value = officeYarn
          ? kind === 'carpet' ? 'clamp(.62 + 6.3 * yarn, .55, 1.1)' : 'clamp(2.35 * yarn - .24, .36, 1.24)'
          : `clamp(yarn * ${kind === 'carpet' ? '3.5' : '1.8'}, 0.0, 1.0)`;
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;', `float yarn = dot(sampledDiffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); sampledDiffuseColor.rgb = vec3(${value}); diffuseColor *= sampledDiffuseColor;`));
      }
      if (this.style === 'company' && (kind === 'wood' || kind === 'parquet')) {
        // The inherited floor boards have much stronger variation than
        // the thin veneer on the X5 joinery and the matte parquet finish.
        const veneer = kind === 'wood'
          ? 'sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, vec3(.318,.198,.122), .70);'
          : 'sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, vec3(.42,.27,.16), .22);';
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;', `
          sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, vec3(dot(sampledDiffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), 0.25) * 1.6;
          ${veneer}
          diffuseColor *= sampledDiffuseColor;
        `));
      }
      if (officeYarn && kind === 'fabric') {
        // Preserve the sculpted upholstery UVs. The inherited 5 repeats
        // per metre erase the boucle even in the close camera.
        shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
          #ifdef USE_MAP
          vMapUv *= .24;
          #endif
          #ifdef USE_NORMALMAP
          vNormalMapUv *= .24;
          #endif`);
      } else if (kind !== 'fabric') {
        const repeat = officeYarn ? '0.94' : kind === 'carpet' ? '1.8' : '0.25';
        shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\nvec3 wp = (modelMatrix * vec4(position, 1.0)).xyz; vec3 wn = abs(mat3(modelMatrix) * normal); vec2 surfaceUv = wn.y > max(wn.x,wn.z) ? wp.xz : wn.x > wn.z ? wp.zy : wp.xy;\n#ifdef USE_MAP\nvMapUv = surfaceUv * ${repeat};\n#endif\n#ifdef USE_NORMALMAP\nvNormalMapUv = surfaceUv * ${repeat};\n#endif`);
      }
    };
    material.customProgramCacheKey = () => 'space-world-texture-' + kind + (this.style === 'company' ? '-company' : '');
  }

  private box(w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, parent = this.root, round = 0.025) {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, round > 0.06 ? 3 : 1, Math.min(round, w / 3, h / 3, d / 3)), mat);
    mesh.position.set(x, y, z); mesh.castShadow = mat !== this.glass; mesh.receiveShadow = true;
    if (h >= 0.6 && parent !== this.roof) this.solids.push(mesh);
    parent.add(mesh); return mesh;
  }
  private cylinder(rt: number, rb: number, h: number, x: number, y: number, z: number, mat: THREE.Material, parent = this.root) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 32), mat);
    mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  private sphere(x: number, y: number, z: number, scale: V, mat: THREE.Material, parent = this.root) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat);
    mesh.position.set(x, y, z); mesh.scale.set(...scale); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  private line(points: V[], radius: number, mat: THREE.Material, parent = this.root) {
    const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, 24, radius, 8, false), mat);
    mesh.castShadow = true; parent.add(mesh); return mesh;
  }
  private area(position: V, target: V, w: number, h: number, intensity = 4, color: number = this.palette.glow) {
    const light = new THREE.RectAreaLight(color, intensity * (this.style === 'company' ? 0.12 : 0.2), w, h);
    light.position.set(...position); light.lookAt(...target); this.root.add(light);
    this.lights.push(light);
  }
  private model(name: string, x: number, y: number, z: number, height: number, rotation = 0, planted = false) {
    const holder = new THREE.Group(); holder.position.set(x, y, z); holder.rotation.y = rotation;
    holder.name = name; this.root.add(holder);
    if (!this.models.has(name)) this.models.set(name, new GLTFLoader().loadAsync(name === 'car-concept' ? '/assets/space/v3/car-concept.glb' : `/assets/space/v2/${name}/model.gltf`).then(({ scene }) => {
      if (this.disposed) { this.disposeModel(scene); return null; }
      scene.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return;
        o.castShadow = o.receiveShadow = true;
        if (name === 'car-concept') for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m instanceof THREE.MeshPhysicalMaterial && m.transmission > 0) {
          // The surrounding room already supplies reflections; avoid a second full-scene transmission pass.
          m.transmission = 0; m.transparent = true; m.opacity = 0.35; m.depthWrite = false;
        }
        if (name === 'throw_pillows_01' && this.style !== 'vintage') {
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m instanceof THREE.MeshStandardMaterial) {
            m.map?.dispose(); m.map = null; m.color.setHex(this.palette.fabric); m.roughness = 1;
          }
        }
      });
      return scene;
    }).catch(error => { console.warn(`Space asset could not load: ${name}`, error); return null; }));
    void this.models.get(name)!.then(source => {
      if (!source || this.disposed) return;
      const object = source.clone(true), bounds = new THREE.Box3().setFromObject(object), size = bounds.getSize(new THREE.Vector3());
      if (planted) object.traverse(o => { if (o.name.endsWith('_pot') || o.name.endsWith('_pebbles')) o.visible = false; });
      if (!Number.isFinite(size.y) || size.y <= 0) return;
      const scale = height / size.y, center = bounds.getCenter(new THREE.Vector3());
      object.scale.multiplyScalar(scale); object.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
      object.traverse(o => { if (o instanceof THREE.Mesh) o.onBeforeShadow = opaqueShadow; });
      holder.add(object); this.invalidate();
    });
    return holder;
  }
  private disposeModel(root: THREE.Object3D) {
    const textures = new Set<THREE.Texture>();
    root.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        for (const value of Object.values(m)) if (value instanceof THREE.Texture) textures.add(value);
        m.dispose();
      }
    });
    textures.forEach(t => t.dispose());
  }
  private platform(w: number, d: number, x: number, y: number, z: number, mat: THREE.Material) {
    const mesh = this.box(w, 0.16, d, x, y - 0.08, z, mat);
    this.surfaces.push(mesh); return mesh;
  }
  private books(x: number, y: number, z: number, n = 7) {
    const colors = [0xa99d87, 0x484e51, 0x845a45, 0xd2c8b5, 0x768279].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
    for (let i = 0; i < n; i++) {
      const h = 0.38 + (i * 7 % 5) * 0.055;
      this.box(0.11, h, 0.31, x + i * 0.14, y + h / 2, z, colors[i % colors.length]);
      this.box(0.09, 0.018, 0.004, x + i * 0.14, y + h * 0.7, z + 0.157, this.ceramic);
    }
  }
  private plant(x: number, y: number, z: number, size = 1) {
    this.model(size < 0.6 ? 'potted_plant_02' : 'potted_plant_01', x, y, z, 2.5 * size, x * 0.7);
  }
  private tree(x: number, y: number, z: number, size = 1) {
    this.model('island_tree_02', x, y, z, 3.2 * size, x * 0.7);
  }
  private sofa(x: number, y: number, z: number, width: number, mat = this.fabric) {
    if (this.style === 'vintage' && width > 2) {
      for (const offset of width > 4 ? [-width * 0.26, width * 0.26] : [0]) this.model('sofa_03', x + offset, y, z, 1.1);
      return;
    }
    this.box(width, 0.17, 1.16, x, y + 0.21, z, mat, this.root, 0.08);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box(0.045, 0.14, 0.045, x + sx * (width / 2 - 0.18), y + 0.07, z + sz * 0.43, this.metal);
    const n = Math.max(1, Math.round(width / 1.05));
    const seam = mat.clone(); seam.color.multiplyScalar(0.7); seam.onBeforeCompile = mat.onBeforeCompile; seam.customProgramCacheKey = mat.customProgramCacheKey;
    for (let i = 0; i < n; i++) {
      const sx = x - width / 2 + (i + 0.5) * width / n;
      this.box(width / n - 0.022, 0.24, 0.95, sx, y + 0.42, z + 0.08, mat, this.root, 0.11);
      const half = width / n / 2 - 0.075;
      this.line([[sx - half, y + 0.48, z - 0.33], [sx, y + 0.52, z - 0.37], [sx + half, y + 0.48, z - 0.33], [sx + half, y + 0.48, z + 0.48], [sx, y + 0.52, z + 0.51], [sx - half, y + 0.48, z + 0.48], [sx - half, y + 0.48, z - 0.33]], 0.004, seam);
      const back = this.box(width / n - 0.025, 0.6, 0.25, sx, y + 0.69, z - 0.43, mat, this.root, 0.115); back.rotation.x = -0.13;
      if (i === 0 || i === n - 1) {
        this.model('throw_pillows_01', sx, y + 0.52, z - 0.13, 0.44, i ? -0.25 : 0.35);
      }
    }
    for (const side of [-1, 1]) this.box(0.2, 0.36, 1.12, x + side * (width / 2 - 0.04), y + 0.46, z, mat, this.root, 0.1);
  }
  private table(x: number, y: number, z: number, w: number, d: number, mat = this.wood) {
    const top = this.box(w, 0.1, d, x, y, z, mat, this.root, 0.07); this.surfaces.push(top);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box(0.06, y, 0.06, x + sx * (w / 2 - 0.18), y / 2, z + sz * (d / 2 - 0.15), this.dark);
  }
  private bowl(x: number, y: number, z: number, rx: number, rz: number, h: number) {
    const shape = [[0.001, 0.03], [0.72, 0.03], [0.86, 0.12], [0.98, 0.8], [1, 0.96], [0.96, 1], [0.91, 0.95], [0.79, 0.25], [0.62, 0.17], [0.001, 0.17]].map(([r, v]) => new THREE.Vector2(r, v * h));
    const profile = new THREE.SplineCurve(shape).getPoints(64);
    const mesh = new THREE.Mesh(new THREE.LatheGeometry(profile, 96), this.ceramic);
    mesh.position.set(x, y, z); mesh.scale.set(rx, 1, rz); mesh.castShadow = mesh.receiveShadow = true; this.root.add(mesh);
    this.cylinder(0.045, 0.045, 0.01, x, y + h * 0.18, z, this.metal);
  }

  private villaFloorPlan() {
    const { stone, wall, wood, metal, led } = this;
    this.box(43, 0.5, 31, -9, -0.26, -2.5, stone);
    for (const r of Object.values(VILLA_ROOMS)) {
      this.platform(r.width, r.depth, r.x, r.level * 5, r.z, r === VILLA_ROOMS.bathroom || r === VILLA_ROOMS.interior ? stone : wood);
      // The residence generates its actual roofs from RUBIK_RESIDENCE_ROOFS.
      const ownsRoof = this.style === 'minimal';
      if (!ownsRoof) {
        this.box(r.width + 0.3, 0.23, r.depth + 0.3, r.x, r.ceiling + 0.1, r.z, wall, this.roof);
        for (const side of [-1, 1]) {
          this.box(r.width + 0.6, 0.18, 0.14, r.x, r.ceiling + 0.27, r.z + side * (r.depth / 2 + 0.18), stone, this.roof);
          this.box(0.14, 0.18, r.depth + 0.6, r.x + side * (r.width / 2 + 0.18), r.ceiling + 0.27, r.z, stone, this.roof);
          this.box(r.width + 0.4, 0.07, 0.12, r.x, r.ceiling - 0.1, r.z + side * (r.depth / 2 + 0.12), metal, this.roof);
        }
        this.box(r.width - 0.8, 0.026, 0.045, r.x, r.ceiling - 0.055, r.z + r.depth / 2 - 0.32, led, this.roof);
        for (const side of [-1, 1]) {
          this.box(r.width - 0.6, 0.14, 0.3, r.x, r.ceiling - 0.15, r.z + side * (r.depth / 2 - 0.18), wall, this.roof);
          this.box(0.3, 0.14, r.depth - 0.6, r.x + side * (r.width / 2 - 0.18), r.ceiling - 0.15, r.z, wall, this.roof);
          this.box(0.025, 0.025, r.depth - 1, r.x + side * (r.width / 2 - 0.36), r.ceiling - 0.07, r.z, led, this.roof);
        }
        for (const dx of [-1, 1]) for (const dz of [-1, 0, 1]) {
          this.cylinder(0.105, 0.105, 0.04, r.x + dx * r.width * 0.32, r.ceiling - 0.04, r.z + dz * r.depth * 0.31, this.dark, this.roof);
          this.cylinder(0.068, 0.068, 0.008, r.x + dx * r.width * 0.32, r.ceiling - 0.064, r.z + dz * r.depth * 0.31, led, this.roof);
        }
      }
      const lightHeight = this.style === 'minimal' ? rubikAtriumRoofHeight(r.x, r.z) - .4 : r.ceiling - .1;
      this.area([r.x, lightHeight, r.z], [r.x, r.level * 5, r.z], r.width * .7, r.depth * .55, 3);
    }
    this.floor.position.y = 0.018;
    const polish = stone.clone(); polish.onBeforeCompile = stone.onBeforeCompile; polish.customProgramCacheKey = stone.customProgramCacheKey; polish.transparent = true; polish.opacity = this.style === 'minimal' ? 0.16 : 0.55; polish.depthWrite = false;
    const film = new THREE.Mesh(new THREE.PlaneGeometry(20, 18), polish); film.rotation.x = -Math.PI / 2; film.position.y = 0.022; film.receiveShadow = true; this.root.add(film);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(20, 18), new THREE.ShadowMaterial({ opacity: 0.3, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.026; shadow.receiveShadow = true; this.root.add(shadow);
  }

  private villaSideWingShell() {
    const { wall, wood, metal, stone } = this;
    this.box(39, 9.5, 0.3, -9.5, 4.75, -16.1, wall);
    this.box(12, 4.7, 0.25, -23, 2.35, -6.1, wood);
    // The old bath partition stops before the suite's angled rear wall.
    this.box(this.style === 'minimal' ? 5.35 : 8.8, 4.4, .22, this.style === 'minimal' ? -26.475 : -24.6, 7.2, -4.1, wood);
    if (this.root.userData.spaceArchitecture === 'rubik-atrium') this.rubikLeftWing();
    else {
      this.box(0.25, 4.5, 22, -29.15, 7.25, -5, wall);
      for (const [y, h] of [[2.4, 4.8], [7.2, 4.4]]) {
        this.box(12, h, 0.03, -23, y, 10, this.glass);
        for (let i = 0; i <= 12; i += 3) this.box(0.045, h, 0.075, -29 + i, y, 10, metal);
        for (const edge of [-1, 1]) this.box(12, 0.07, 0.1, -23, y + edge * h / 2, 10, metal);
      }
      for (const x of [-29, -17]) this.box(0.26, 9.4, 0.26, x, 4.7, 9, stone);
      this.box(0.035, 4.5, 16, -29, 2.4, 2, this.glass);
      this.box(0.035, 4.4, 2.3, -17, 7.2, -14.85, this.glass);
      this.box(0.035, 4.4, 21.3, -17, 7.2, -0.65, this.glass);
      this.box(0.035, 1.6, 2.4, -17, 8.6, -12.5, this.glass);
      for (let z = -15; z <= 9; z += 3) if (Math.abs(z + 12.5) > 1.25) this.box(0.055, 4.4, 0.06, -17, 7.2, z, metal);
    }
    for (let i = 0; i < 25; i++) this.box(0.5, 0.14, 2.9, 9 - i * 0.44, 0.2 + i * 0.2, -12.35, wood);
    for (const z of [-13.85, -10.85]) {
      this.line([[9.2, 1.2, z], [-1.6, 6.1, z]], 0.035, metal);
      for (let i = 0; i < 6; i++) this.box(0.03, 1, 0.03, 9 - i * 2.1, 0.65 + i * 0.955, z, metal);
    }
    this.box(15, 1.1, 0.025, -9.5, 5.65, -9, this.glass);
    this.box(15, 0.04, 0.05, -9.5, 6.2, -9, metal);
  }

  private villaShell() {
    const { wall, metal, stone } = this;
    this.villaSideWingShell();
    this.box(0.3, 7.8, 13.5, 10.15, 3.9, -2.25, wall);
    this.box(0.3, 7.8, 2.5, 10.15, 3.9, 7.75, wall);
    this.box(0.3, 5, 2, 10.15, 5.3, 5.5, wall);
    for (const z of [4.45, 6.55]) this.box(0.35, 2.85, 0.06, 10.15, 1.425, z, metal);
    for (const dx of [-5.6, 5.6]) this.box(8.8, 7.8, 0.03, dx, 3.9, 9, this.glass);
    this.box(2.4, 5, 0.03, 0, 5.3, 9, this.glass);
    for (let i = 0; i <= 20; i += 3) if (Math.abs(-10 + i) > 1.2) this.box(0.045, 7.8, 0.075, -10 + i, 3.9, 9, metal);
    for (const edge of [-1, 1]) this.box(20, 0.07, 0.1, 0, 3.9 + edge * 3.9, 9, metal);
    for (const x of [-10, 10]) this.box(0.26, 7.8, 0.26, x, 3.9, 9, stone);
  }

  private villaLivingRoom() {
    const { stone, wood, fabric, metal, led } = this;
    const ceiling = this.style === 'minimal' ? 5.55 : 7.8;
    this.box(13, ceiling, .22, -3.5, ceiling / 2, -9.1, wood);
    this.box(12, 3.6, 0.08, -3.4, 3.4, -8.96, metal);
    this.mirror(11.8, 3.4, [-3.4, 3.4, -8.9]);
    this.box(12, 0.025, 0.03, -3.4, 5.18, -8.88, led);
    this.sofa(-4.7, 0, -6.6, 4.8);
    this.model('modern_arm_chair_01', -8, 0, -4.1, 0.95, 0.9);
    this.model('modern_arm_chair_01', -7.5, 0, -2.5, 0.95, 1.2);
    this.box(7.2, 0.025, 5, -4.8, 0.045, -4.5, fabric, this.root, 0.1);
    for (const [x, z, r, y] of [[-4.8, -4.2, 1, 0.51], [-3.3, -3.7, 0.65, 0.38]]) {
      this.surfaces.push(this.cylinder(r, r, 0.09, x, y, z, stone)); this.cylinder(r * 0.6, r * 0.6, y, x, y / 2, z, metal);
    }
    this.box(0.7, 0.06, 0.5, -4.8, 0.59, -4.2, wood);
    this.cylinder(0.15, 0.21, 0.42, -5.3, 0.75, -4.3, this.ceramic);
    this.plant(8.2, 0, -6.3);
    // Recessed timber fins, a stone hearth and a lit niche give the tall room depth.
    for (let x = -9.8; x < 3; x += 0.16) this.box(.075, this.style === 'minimal' ? .3 : 2.3, .1, x, ceiling - 1.18, -8.91, wood);
    this.box(2.8, ceiling, .45, 8.35, ceiling / 2, -8.85, stone);
    this.box(2.4, 0.8, 0.08, 8.35, 0.8, -8.59, this.dark);
    this.box(2.15, 0.015, 0.07, 8.35, 0.48, -8.52, led);
    this.box(3.2, 0.17, 0.85, 8.35, 0.16, -8.52, stone);
    this.area([-4, 4.7, -8.4], [-4, 1, -5.5], 8, 1.5, 9);
    this.area([-9.7, 3.8, -2], [-3, 1.3, -5], 7, 4, 8, 0xcad8e5);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15 + i * 0.22, 0.025, 8, 80), led);
      ring.rotation.x = Math.PI / 2 + i * 0.16; ring.position.set(-3, ceiling - 1.7 + i * .3, -3.4); this.root.add(ring);
      this.line([[-3, ceiling - .08, -3.4], [-3, ceiling - 1.6, -3.4]], .008, metal);
    }
  }

  private villaStudy() {
    const { wood, fabric, metal, led } = this;
    this.box(0.1, 4.5, 13.6, -28.93, 2.25, 2, wood);
    const bookCovers = [0x35454b, 0x766343, 0xbeb29a, 0x76574a, 0x878a79].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
    for (let z = -4.4; z < 8; z += 2.25) {
      this.box(0.5, 4.5, 0.065, -28.6, 2.25, z, wood);
      for (let y = 0.35; y < 4.1; y += 0.77) {
        this.box(0.7, 0.065, 2.1, -28.5, y, z + 1.08, wood);
        this.box(0.022, 0.015, 2, -28.2, y - 0.04, z + 1.08, led);
        for (let i = 0; i < 9; i++) {
          const h = 0.31 + (i * 7 + Math.round(y * 10)) % 5 * 0.045, bz = z + 0.22 + i * 0.17;
          this.box(0.32, h, 0.115, -28.4, y + 0.04 + h / 2, bz, bookCovers[(i + Math.round(y * 4)) % bookCovers.length]);
          for (const band of [0.11, h - 0.07]) this.box(0.004, 0.012, 0.075, -28.238, y + 0.04 + band, bz, this.ceramic);
        }
      }
    }
    this.area([-28.05, 2.9, 1], [-24, 1.4, 1], 0.5, 8, 7);
    this.box(5.1, 0.024, 4.1, -23.8, 0.022, 0.45, fabric, this.root, 0.1);
    this.table(-23.5, 0.76, 0, 2.6, 1.15);
    this.box(1.15, 0.008, 0.65, -23.35, 0.806, 0.08, this.dark, this.root, 0.04);
    this.box(0.76, 0.44, 0.045, -23.3, 1.14, -0.3, this.dark);
    this.box(0.04, 0.2, 0.04, -23.3, 0.88, -0.3, metal);
    this.box(0.42, 0.018, 0.15, -23.3, 0.825, 0.26, this.dark);
    for (let row = 0; row < 4; row++) for (let col = 0; col < 12; col++) this.box(0.026, 0.004, 0.024, -23.48 + col * 0.032, 0.837, 0.21 + row * 0.032, this.metal, this.root, 0.001);
    this.cylinder(0.06, 0.045, 0.11, -22.95, 0.87, 0.37, this.ceramic);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 20), this.ceramic); handle.position.set(-22.887, 0.88, 0.37); this.root.add(handle);
    this.books(-24.6, 0.82, -0.3, 4);
    this.cylinder(0.12, 0.12, 0.025, -22.5, 0.82, -0.32, metal);
    this.line([[-22.5, 0.84, -0.32], [-22.5, 1.45, -0.32], [-22.83, 1.52, -0.22]], 0.014, metal);
    this.cylinder(0.12, 0.21, 0.11, -22.83, 1.48, -0.22, metal);
    this.cylinder(0.19, 0.19, 0.008, -22.83, 1.422, -0.22, led);
    // Plaster reliefs break up the walnut wall without using a remote artwork image.
    for (const x of [-25.4, -21.8]) {
      this.box(2.5, 2.8, 0.075, x, 2.45, -5.91, metal);
      this.box(2.4, 2.7, 0.08, x, 2.45, -5.85, fabric);
      for (let i = 0; i < 8; i++) {
        const relief = new THREE.Mesh(new THREE.TorusGeometry(0.35 + i * 0.07, 0.023, 6, 64, Math.PI * 1.5), this.ceramic);
        relief.position.set(x, 2.45, -5.785); relief.rotation.z = x < -24 ? 0.4 : 2.4; relief.castShadow = relief.receiveShadow = true; this.root.add(relief);
      }
      this.box(2.4, 0.025, 0.05, x, 4.16, -5.7, led);
      this.area([x, 4.05, -5.4], [x, 2.2, -5.9], 2.2, 0.15, 5);
    }
    this.model('modern_arm_chair_01', -23.5, 0, 1.1, 0.94, Math.PI);
    this.sofa(-23.5, 0, 7, 3.6);
    this.plant(-18.5, 0, -3.5, 0.65);
  }

  /** The residence is two occupied levels; no stacked clerestory tower remains. */
  private rubikAtrium() {
    this.root.name = '魔方庭院，Cube Courtyard';
    this.root.userData.spaceArchitecture = 'rubik-atrium';
    this.villaSideWingShell();
    this.glass.color.setHex(0xc0d9df);
    this.glass.roughness = .055; this.glass.metalness = .05; this.glass.ior = 1.45;
    this.metal.metalness = .45; this.metal.roughness = .35;
    const finish = this.residenceFinishes();
    const hall = this.residenceGroup('Low living pavilion');
    // Four actual portals retain the water crossing, stair and leisure connections.
    const faces = [
      { angle: 0, span: 20.4, plane: 9.2, portal: 1, height: 5.55 },
      { angle: Math.PI / 2, span: 18.4, plane: 10.2, portal: 0, height: 6.05 },
      { angle: Math.PI, span: 20.4, plane: 9.2, portal: 0, height: 5.55 },
      { angle: -Math.PI / 2, span: 18.4, plane: 10.2, portal: 2, height: 5.55 },
    ];
    faces.forEach((face, faceIndex) => {
      const elevation = this.residenceGroup('Living pavilion elevation', hall);
      elevation.rotation.y = face.angle;
      const bay = face.span / 3, h = face.height;
      for (let col = 0; col < 3; col++) {
        const x = -face.span / 2 + bay * (col + .5), portal = col === face.portal;
        // A single continuous dark frame replaces the previous repetitive white boxes.
        this.residencePart(bay - .04, .28, .44, x, h - .14, face.plane, finish.graphite, elevation);
        for (const side of [-1, 1]) this.residencePart(.12, h - .28, .24, x + side * (bay / 2 - .08), (h - .28) / 2, face.plane, finish.graphite, elevation, true);
        if (portal) {
          // Door lintels are above the 1.8m walking envelope; the full lower opening is clear.
          this.residencePart(bay - .28, h - 3.05, .035, x, (h + 2.77) / 2, face.plane - .18, this.glass, elevation, true);
        } else {
          this.residencePart(bay - .28, h - .37, .035, x, (h - .37) / 2, face.plane - .18, this.glass, elevation, true);
        }
        this.residencePart(bay - .24, .07, 1.25, x, h - .34, face.plane - .38, this.wood, elevation);
        // Color is concentrated in a few deep end returns, not each window jamb.
        if (col === 0 && faceIndex !== 3) this.residencePart(.3, h - .4, .72, x - bay / 2 + .31, (h - .4) / 2, face.plane, faceIndex === 0 ? finish.red : finish.blue, elevation, true);
      }
    });
    // Each physical roof is also the corresponding precipitation mask.
    for (const r of RUBIK_RESIDENCE_ROOFS) {
      const roof = this.residenceGroup(r.name + ' roof cassette', this.roof);
      roof.position.set(r.x, r.height, r.z); roof.rotation.y = r.angle;
      this.residencePart(r.width, .24, r.depth, 0, -.12, 0, this.wall, roof);
      this.residencePart(r.width - .3, .08, r.depth - .3, 0, -.28, 0, this.wood, roof);
      this.residencePart(r.width + .04, .10, .14, 0, -.08, r.depth / 2, finish.graphite, roof);
      if (r.name.startsWith('Living')) this.residencePart(r.width - .5, .025, .035, 0, -.22, r.depth / 2 - .38, this.led, roof);
    }
    // A narrow vertical slice articulates the unequal living roof heights.
    const slot = this.residenceGroup('Living roof shift and light slot', this.roof);
    this.residencePart(.08, .5, 17.1, .03, 5.78, 0, finish.graphite, slot);
    this.residencePart(.035, .42, 16.8, .08, 5.78, 0, this.glass, slot);
    this.platform(5.2, 3.2, 0, 0, 10.5, this.wood);
    this.area([0, 5.05, 8.8], [0, 1, 5.5], 4.6, .4, 8);
  }

  private residenceFinishes(): ResidenceFinishes {
    return this.residenceFinishesCache ??= {
      graphite: new THREE.MeshStandardMaterial({ color: 0x29343b, roughness: .55, metalness: .18 }),
      red: new THREE.MeshStandardMaterial({ color: 0xc73b30, roughness: .3, metalness: .08 }),
      yellow: new THREE.MeshStandardMaterial({ color: 0xe3b527, roughness: .3, metalness: .08 }),
      blue: new THREE.MeshStandardMaterial({ color: 0x1659a2, roughness: .3, metalness: .08 }),
      green: new THREE.MeshStandardMaterial({ color: 0x277d50, roughness: .3, metalness: .08 }),
      orange: new THREE.MeshStandardMaterial({ color: 0xd87824, roughness: .3, metalness: .08 }),
      foliage: new THREE.MeshStandardMaterial({ color: 0x607957, roughness: 1 }),
      soil: new THREE.MeshStandardMaterial({ color: 0x4a493e, roughness: 1 }),
      privacy: new THREE.MeshPhysicalMaterial({ color: 0xc2d7dd, roughness: .8, transparent: true, opacity: .84, depthWrite: false, side: THREE.DoubleSide }),
      rail: new THREE.MeshPhysicalMaterial({ color: 0xc6dce3, roughness: .055, transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide }),
    };
  }

  private residenceGroup(name: string, parent = this.root) {
    const group = new THREE.Group(); group.name = name; group.userData.atriumBatch = true; parent.add(group); return group;
  }

  /** Real room envelopes collide; roof details are never registered as new floors or obstacles. */
  private residencePart(w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material, parent: THREE.Group, collidable = false, round = .025) {
    const mesh = this.box(w, h, d, x, y, z, material, collidable ? parent : this.roof, round);
    if (!collidable && parent !== this.roof) parent.add(mesh);
    return mesh;
  }

  private residenceBay(name: string, x: number, y: number, z: number, width: number, height: number, angle: number, accent: THREE.Material,
    options: { inset?: number; opening?: number; sill?: number; privacy?: boolean; shallow?: boolean; glazing?: THREE.Material } = {}) {
    const group = this.residenceGroup(name);
    group.position.set(x, y, z); group.rotation.y = angle;
    const part = (w: number, h: number, d: number, px: number, py: number, pz: number, mat: THREE.Material, collide = true) =>
      this.residencePart(w, h, d, px, py, pz, mat, group, collide);
    const finish = this.residenceFinishes(), inner = width - .9, inset = options.inset ?? .5;
    for (const side of [-1, 1]) part(.4, height - .15, options.shallow ? .28 : .95, side * (width / 2 - .21), height / 2, 0, this.wall);
    part(width, .36, options.shallow ? .35 : 1.05, 0, height - .18, 0, this.wall);
    if (!options.opening) part(width - .7, .14, options.shallow ? .28 : .85, 0, .07, 0, this.wall, false);
    part(.17, height - .65, options.shallow ? .26 : .73, -width / 2 + .53, height / 2, options.shallow ? 0 : -.2, accent);
    part(inner, .085, options.shallow ? .3 : .86, 0, height - .43, options.shallow ? 0 : -.12, this.wood, false);
    const glass = options.glazing ?? (options.privacy ? finish.privacy : this.glass);
    const sill = options.sill ?? .18, glassTop = height - .43;
    if (sill > .3) part(inner, sill, .28, 0, sill / 2, -inset + .1, this.wall);
    if (options.opening) {
      const opening = options.opening, sideWidth = (inner - opening) / 2;
      for (const side of [-1, 1]) if (sideWidth > .05) part(sideWidth, glassTop - sill, .035, side * (opening / 2 + sideWidth / 2), (glassTop + sill) / 2, -inset, glass);
      part(inner, glassTop - 2.85, .035, 0, (glassTop + 2.85) / 2, -inset, glass);
      for (const side of [-1, 1]) part(.045, glassTop - .08, .07, side * opening / 2, glassTop / 2, -inset + .04, finish.graphite);
    } else {
      part(inner, glassTop - sill, .035, 0, (glassTop + sill) / 2, -inset, glass);
      if (inner > 3) part(.045, glassTop - sill, .07, 0, (glassTop + sill) / 2, -inset + .04, finish.graphite);
    }
    for (const side of [-1, 1]) part(.045, glassTop - sill, .07, side * inner / 2, (glassTop + sill) / 2, -inset + .04, finish.graphite);
    for (const edge of [sill, glassTop]) part(inner, .045, .07, 0, edge, -inset + .04, finish.graphite, false);
    return group;
  }

  private residencePlanting(width: number, depth: number, x: number, y: number, z: number, parent = this.roof) {
    const finish = this.residenceFinishes(), group = this.residenceGroup('Low maintenance planting', parent);
    group.position.set(x, y, z);
    this.residencePart(width, .32, depth, 0, .16, 0, this.wall, group);
    this.residencePart(width - .2, .04, depth - .2, 0, .34, 0, finish.soil, group);
    this.plantingGeometry ??= new THREE.SphereGeometry(1, 10, 6);
    const alongX = width >= depth, length = Math.max(width, depth), breadth = Math.min(width, depth);
    const count = Math.max(5, Math.ceil(length / .28)), foliage = new THREE.InstancedMesh(this.plantingGeometry, finish.foliage, count);
    const leaf = new THREE.Object3D(), color = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const run = -length / 2 + .22 + (length - .44) * i / Math.max(1, count - 1), cross = Math.sin(i * 2.3) * Math.max(0, breadth / 2 - .24);
      leaf.position.set(alongX ? run : cross, .47 + i % 3 * .055, alongX ? cross : run);
      leaf.scale.set(alongX ? .24 + i % 3 * .025 : Math.min(.3, breadth * .4), .16 + i % 4 * .04, alongX ? Math.min(.3, breadth * .4) : .24 + i % 3 * .025); leaf.rotation.y = i * 1.7; leaf.updateMatrix();
      foliage.setMatrixAt(i, leaf.matrix); color.setHSL(.25 + i % 3 * .015, .16, .32 + i % 4 * .025); foliage.setColorAt(i, color);
    }
    foliage.castShadow = foliage.receiveShadow = true; group.add(foliage);
  }

  private rubikLeftWing() {
    const finish = this.residenceFinishes();
    // The bath remains full-size and private; its bridge doorway stays at z=-12.5.
    this.box(.25, 4.5, 13.55, -29.15, 7.25, -9.225, this.wall);
    this.box(.24, 4.65, 16, -29.12, 2.325, 2, this.wall);
    for (const [centre, width] of [[-14.85, 2.3], [-7.65, 7.3]]) {
      this.residenceBay('Bathroom frosted high window', -16.85, 5, centre, width, 4.4, Math.PI / 2, finish.yellow,
        { inset: .08, sill: 2.45, privacy: true, shallow: true });
    }
    this.box(.18, 1.6, 2.4, -16.94, 8.6, -12.5, this.wall);
    // Study's side entrance is still the original clear water-court crossing at z=5.
    this.residenceBay('Study court window south of entry', -16.85, 0, 8, 4, 4.75, Math.PI / 2, finish.red, { inset: .08, shallow: true });
    this.residenceBay('Study court window north of entry', -16.85, 0, -1, 10, 4.75, Math.PI / 2, finish.blue, { inset: .08, shallow: true });
    const base = this.residenceGroup('Graphite study base and splayed support');
    for (let bay = 0; bay < 3; bay++) {
      const x = -27 + bay * 4;
      this.residencePart(3.88, 4.5, .035, x, 2.25, 9.92, this.glass, base, true);
      this.residencePart(.065, 4.65, .13, x - 1.95, 2.325, 10, finish.graphite, base, true);
    }
    this.residencePart(12.3, .33, 1.1, -23, 4.67, 10.05, finish.graphite, base);
    this.residencePart(2.0, 4.85, 1.0, -28.0, 2.425, 8.8, finish.graphite, base, true);
    const support = this.residencePart(.78, 4.8, 1.1, -18.7, 2.43, 8.6, this.wall, base, true);
    support.rotation.z = -.14;
    this.residencePart(.035, 3.7, .045, -27.0, 2.05, 9.34, this.led, base);

    // The nine-facelet upper body is 80% of the old bedroom width and depth.
    // It turns around the existing floor, whose remaining area becomes a terrace.
    const { suiteWidth: width, suiteDepth: depth, suiteX, suiteZ, twist } = RUBIK_ATRIUM;
    const cube = this.residenceGroup('Reduced turning nine-facelet suite');
    cube.position.set(suiteX, 5, suiteZ); cube.rotation.y = twist;
    const faces = [
      { span: width, plane: depth / 2, angle: 0 },
      { span: depth, plane: width / 2, angle: Math.PI / 2 },
      { span: width, plane: depth / 2, angle: Math.PI },
      { span: depth, plane: width / 2, angle: -Math.PI / 2 },
    ];
    const faceColors = [
      [this.wall, null, finish.yellow, this.wall, null, this.wall, this.wall, finish.blue, finish.red],
      [this.wall, null, finish.red, this.wall, null, this.wall, this.wall, finish.green, this.wall],
      [null, this.wall, this.wall, null, this.wall, this.wall, this.wall, this.wall, this.wall],
      [this.wall, finish.orange, this.wall, this.wall, null, this.wall, finish.blue, this.wall, this.wall],
    ];
    faces.forEach((face, faceIndex) => {
      const elevation = this.residenceGroup('Suite facelet elevation', cube);
      elevation.rotation.y = face.angle;
      const bay = face.span / 3, rowHeight = 4.4 / 3;
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
        const x = -face.span / 2 + bay * (col + .5), y = rowHeight * (row + .5);
        const material = faceColors[faceIndex][row * 3 + col];
        const portal = (faceIndex < 2 && col === 1 || faceIndex === 2 && col === 0) && row < 2;
        if (portal) {
          // Two stacked missing facelets form a real, human-height door to the terrace/bath.
          const sideWidth = (bay - 2.4) / 2;
          for (const side of [-1, 1]) this.residencePart(sideWidth, rowHeight - .06, .14, x + side * (1.2 + sideWidth / 2), y, face.plane, finish.graphite, elevation, true);
          continue;
        }
        if (material) {
          this.residencePart(bay - .025, rowHeight - .025, .20, x, y, face.plane, finish.graphite, elevation, true, .055);
          this.residencePart(bay - .105, rowHeight - .105, .22, x, y, face.plane + .04, material, elevation, true, .07);
        } else {
          this.residencePart(bay - .12, rowHeight - .12, .035, x, y, face.plane - .24, this.glass, elevation, true);
          for (const side of [-1, 1]) this.residencePart(.06, rowHeight, .14, x + side * (bay / 2 - .035), y, face.plane, finish.graphite, elevation, true);
          for (const side of [-1, 1]) this.residencePart(bay, .06, .14, x, y + side * (rowHeight / 2 - .035), face.plane, finish.graphite, elevation);
        }
      }
    });
    const soffit = this.residenceGroup('Turned suite timber soffit', this.roof);
    soffit.position.set(suiteX, 5, suiteZ); soffit.rotation.y = twist;
    this.residencePart(width, .18, depth, 0, -.13, 0, finish.graphite, soffit);
    this.residencePart(width - .18, .065, depth - .18, 0, -.25, 0, this.wood, soffit);
    this.residencePart(width - .5, .025, .04, 0, -.29, depth / 2 - .25, this.led, soffit);

    // Guard all newly exposed edges of the unchanged y=5 floor plate.
    const balcony = this.residenceGroup('Accessible suite terrace and guards');
    this.residencePart(11.5, .025, 1.5, -23, 5.012, 9.15, this.wood, balcony);
    for (const x of [-28.94, -17.06]) {
      this.residencePart(.035, 1.05, 13.8, x, 5.57, 3.0, finish.rail, balcony, true);
      this.residencePart(.06, .045, 13.8, x, 6.11, 3.0, finish.graphite, balcony);
    }
    this.residencePart(11.86, 1.05, .035, -23, 5.57, 9.94, finish.rail, balcony, true);
    this.residencePart(11.86, .045, .07, -23, 6.11, 9.94, finish.graphite, balcony);
    this.residencePlanting(2.0, .5, -26.7, 5.02, 9.35, balcony);
    this.residencePlanting(2.0, .5, -19.6, 5.02, 9.35, balcony);
    this.residencePlanting(8.8, .7, -23.0, 9.68, -14.9);
  }

  private rubikLeisureShell() {
    const finish = this.residenceFinishes();
    const shell = this.residenceGroup('Stepped leisure pavilions');
    this.residencePart(20.3, 4.2, .25, 20, 2.1, -16.1, this.wall, shell, true);
    this.residenceBay('Garage wide sectional door', 30.14, 0, -10, 12, 4.2, Math.PI / 2, finish.blue, { glazing: finish.rail });
    for (const y of [.9, 1.7, 2.5, 3.3]) this.residencePart(.06, .045, 10.95, 29.7, y, -10, finish.graphite, shell);
    // The screen is behind this solid wall; the cinema is never a glass display bay.
    this.residenceBay('Cinema opaque acoustic frontage', 30.14, 0, 3, 14, 4.2, Math.PI / 2, finish.red, { inset: .08, sill: 3.35, privacy: true });
    for (const z of [-.55, 6.55]) {
      this.residencePart(.3, .72, 6.9, 30.2, 4.56, z, finish.red, shell);
      this.residencePart(.34, .06, 6.98, 30.2, 4.95, z, finish.graphite, shell);
    }
    // A low glass pavilion faces the court. Its upper volume is roof only, not another room.
    for (const z of [13.5, 20.5]) {
      this.residencePart(.035, 4.05, 6.85, 30.02, 2.025, z, this.glass, shell, true);
      for (const end of [-1, 1]) this.residencePart(.14, 4.2, .08, 30.08, 2.1, z + end * 3.48, finish.graphite, shell, true);
    }
    for (let bay = 0; bay < 3; bay++) {
      const x = 15 + bay * 6;
      this.residencePart(5.88, 4.05, .035, x, 2.025, 24, this.glass, shell, true);
      this.residencePart(.08, 4.2, .14, x - 2.96, 2.1, 24.08, finish.graphite, shell, true);
    }
    this.residencePart(18.2, .34, .54, 21, 4.4, 24.12, this.wall, shell);
    this.residencePart(.35, 4.2, 1.35, 30.16, 2.1, 23.48, finish.green, shell, true, .06);
    this.residencePart(1.25, 4.2, .32, 28.9, 2.1, 24.14, finish.orange, shell, true, .06);
    // Large offset roof bands give the three real rooms different silhouettes.
    for (const r of RUBIK_RESIDENCE_ROOFS.filter(r => ['Garage', 'Cinema', 'Gym'].includes(r.name))) {
      const fascia = this.residenceGroup(r.name + ' recessed roof band', this.roof);
      this.residencePart(.22, .34, r.depth, r.x + r.width / 2, r.height - .17, r.z, r.name === 'Cinema' ? finish.red : this.wall, fascia);
      this.residencePart(r.width, .34, .22, r.x, r.height - .17, r.z + r.depth / 2, this.wall, fascia);
      this.residencePart(r.width - .5, .025, .04, r.x, r.height - .36, r.z + r.depth / 2 - .33, this.led, fascia);
      this.residencePlanting(.9, r.depth - 2.2, 28.85, r.height, r.z);
    }
    this.residencePlanting(9.8, .7, 20.4, 5, 8.85);
    this.residencePlanting(9.8, .7, 20.4, 4.6, 22.85);
  }

  private rubikCourtyard() {
    // All surfaces lie on the existing y=0 terrace/forecourt; no walk boundary changes.
    const paving = this.residenceGroup('Stone and timber forecourt');
    for (let row = 0; row < 3; row++) for (let col = 0; col < 8; col++) {
      this.residencePart(4.92, .08, 3.96, -26.5 + col * 5, -.035, 14.7 + row * 4, this.wall, paving);
    }
    this.residencePart(37.5, .075, 2.2, -9.5, .008, 11.22, this.wood, paving);
    for (const x of [-16.46, -10.54]) this.residencePart(.22, .14, 18.1, x, .015, 0, this.wall, paving);
    for (const z of [-9.02, 9.02]) this.residencePart(6.1, .14, .22, -13.5, .015, z, this.wall, paving);
    // The original five crossing stones, pool exclusion and central entry remain untouched.
    this.residencePlanting(3.4, .65, -27, .02, 12.4, paving);
    this.residencePlanting(3.4, .65, -19.5, .02, 12.4, paving);
    this.residencePlanting(2.1, .65, 8.5, .02, 12.4, paving);
  }

  private villa() {
    this.villaFloorPlan();
    if (this.style === 'minimal') this.rubikAtrium();
    else this.villaShell();
    this.villaLivingRoom();
    this.villaStudy();
    this.bedroom();
    this.bathroom();
    // Retain the water-court exclusion and its original walkable crossing.
    const { stone } = this;
    this.box(6, 0.4, 18, -13.5, -0.22, 0, this.dark);
    const water = this.mirror(5.7, 17.7, [-13.5, -0.015, 0]); water.rotation.x = -Math.PI / 2;
    if (this.style === 'minimal') (water.material as THREE.ShaderMaterial).uniforms.color.value.setHex(0xaac3bd);
    this.box(2.2, 0.3, 2.2, -13.5, 0.08, -3.5, stone); this.plant(-13.5, 0.22, -3.5, 1.4);
    for (let i = 0; i < 5; i++) this.platform(1.1, 1.6, -15.8 + i * 1.15, 0.07, 5, stone);
    this.details();
    this.leisureWing();
  }

  private leisureWing() {
    const { wood, metal, led, stone, dark, fabric } = this;
    const graphite = this.material(0x373c3d, 'fabric', 1);
    this.box(20.4, 0.5, 40.5, 20.1, -0.26, 4, stone);
    if (this.root.userData.spaceArchitecture === 'rubik-atrium') this.rubikLeisureShell();
    else {
      this.box(20.3, 4.2, 0.25, 20, 2.1, -16.1, stone);
      this.box(0.25, 4.2, 40, 30.1, 2.1, 4, stone);
    }
    for (const z of [-4, 10]) this.box(18, 4.2, 0.22, 21, 2.1, z, wood);
    // Doors are open, 1.8 m wide, with a solid lintel above eye level.
    for (const [z, depth] of [[-10, 12], [3, 14], [17, 14]]) {
      const side = (depth - 1.8) / 2;
      for (const sign of [-1, 1]) this.box(0.22, 4.2, side, 12, 2.1, z + sign * (0.9 + side / 2), wood);
      this.box(0.22, 1.4, 1.8, 12, 3.5, z, wood);
      for (const sign of [-1, 1]) this.box(0.3, 2.85, 0.06, 12, 1.425, z + sign * 0.94, metal);
    }
    if (this.root.userData.spaceArchitecture !== 'rubik-atrium') {
      this.box(18, 4.2, 0.025, 21, 2.1, 24, this.glass);
      for (let x = 12; x <= 30; x += 3) this.box(0.055, 4.2, 0.08, x, 2.1, 24, metal);
    }
    // Garage: stone storage, charging bays, drainage and two low grand tourers.
    this.platform(17.5, 11.5, 21, 0.035, -10, dark);
    for (const x of [16.3, 25.5]) {
      for (const dx of [-2, 2]) this.box(0.045, 0.008, 7, x + dx, 0.045, -10, led);
      this.box(0.5, 0.75, 0.12, x, 1.15, -15.85, metal, this.root, 0.1);
      this.line([[x + 0.15, 1.15, -15.75], [x + 0.32, 0.55, -15.5], [x - 0.15, 0.45, -15.5], [x - 0.12, 0.9, -15.7]], 0.019, dark);
      this.obstacles.push({ minX: x - 1.1, maxX: x + 1.1, minY: 0, maxY: 1.5, minZ: -12.6, maxZ: -7.4 });
    }
    for (let x = 14; x < 29; x += 1.2) { this.box(1.17, 2.2, 0.65, x, 1.1, -15.7, wood); this.box(0.025, 0.45, 0.03, x + 0.43, 1.12, -15.34, metal); }
    // Screening room: two seating rows, acoustic folds and a softly lit screen.
    this.platform(17.6, 13.6, 21, 0.04, 3, graphite);
    this.box(0.14, 2.9, 8.8, 29.9, 2.1, 3, dark);
    const screen = new THREE.MeshBasicMaterial({ color: 0xa9bbbf });
    this.box(0.045, 2.5, 8.2, 29.8, 2.1, 3, screen);
    for (const z of [-3.84, 9.84]) for (let x = 12.6; x < 29.5; x += 0.32) this.box(0.14, 3.9, 0.12, x, 2, z, graphite);
    for (const x of [17, 21.5]) {
      for (const z of [-0.1, 3, 6.1]) {
        const start = this.root.children.length;
        this.sofa(x, 0, z, 1.7, graphite);
        this.table(x + 1.2, 0.52, z, 0.5, 0.65, wood);
        this.cylinder(0.09, 0.08, 0.19, x + 1.2, 0.68, z, metal);
        const seating = new THREE.Group(); seating.position.set(x, 0, z); this.root.add(seating); seating.updateMatrixWorld();
        for (const item of this.root.children.slice(start, -1)) seating.attach(item);
        seating.rotation.y = Math.PI / 2;
      }
    }
    for (const z of [-3.7, 9.7]) this.box(17, 0.02, 0.025, 21, 0.12, z, led);
    this.box(0.8, 0.3, 0.6, 15, 3.7, 3, dark, this.roof);
    this.area([29.6, 2.3, 3], [20, 1, 3], 2.4, 8, 2.4, 0xb5d9eb);
    // Gym: running decks, cable tower, free weights and a continuous wall mirror.
    this.platform(17.6, 13.6, 21, 0.025, 17, wood);
    this.mirror(15.5, 2.9, [21, 1.9, 10.16]);
    for (const x of [17, 21, 25]) {
      this.box(1.05, 0.13, 2.3, x, 0.16, 20.8, dark, this.root, 0.1);
      this.box(0.72, 0.015, 1.7, x, 0.24, 21, graphite);
      for (const sx of [-0.5, 0.5]) this.line([[x + sx, 0.2, 20], [x + sx, 1.35, 19.75], [x + sx, 1.35, 20.4]], 0.035, metal);
      this.box(0.8, 0.22, 0.3, x, 1.35, 19.75, dark, this.root, 0.06).rotation.x = -0.3;
    }
    this.table(22, 0.48, 14.4, 0.65, 1.8, graphite);
    for (const x of [14, 15.8]) this.box(0.1, 2.4, 0.1, x, 1.2, 12.1, metal);
    this.box(2, 0.1, 0.8, 14.9, 2.4, 12.1, metal);
    for (const x of [14.05, 15.75]) {
      this.line([[x, 0.25, 12.1], [x, 2.25, 12.1], [x, 1.6, 12.7]], 0.008, dark);
      for (let y = 0.2; y < 0.85; y += 0.065) this.box(0.35, 0.05, 0.28, x, y, 12.1, dark);
    }
    this.table(26, 0.65, 12, 4, 0.7, metal);
    for (let i = 0; i < 7; i++) {
      const x = 24.5 + i * 0.5, r = 0.11 + i * 0.014;
      const grip = this.cylinder(0.025, 0.025, 0.43, x, 0.83, 12, metal); grip.rotation.x = Math.PI / 2;
      for (const z of [11.8, 12.2]) { const weight = this.cylinder(r, r, 0.12, x, 0.83, z, dark); weight.rotation.x = Math.PI / 2; }
    }
    this.box(0.8, 0.015, 2, 16, 0.045, 17, fabric, this.root, 0.05);
    this.sphere(27, 0.62, 17, [0.6, 0.6, 0.6], graphite);
    for (const x of [13.3, 28.5]) this.plant(x, 0, 22.6, 0.6);
    this.area([21, 3.5, 23.6], [21, 0.8, 16], 15, 3, 7, 0xd5e4e9);
  }

  private bedroom() {
    const furnitureStart = this.root.children.length;
    this.box(5.5, 1.9, 0.15, -24.3, 6, -3.7, this.fabric, this.root, 0.15);
    this.box(5, 0.35, 6.6, -24.3, 5.25, 0, this.wood, this.root, 0.1);
    this.box(4.7, 0.42, 6.2, -24.3, 5.63, 0, this.ceramic, this.root, 0.2);
    const linen = this.material(0xe2d9c7, 'fabric', 1);
    const duvetGeo = new THREE.PlaneGeometry(6.3, 5.4, 110, 90); duvetGeo.rotateX(-Math.PI / 2);
    const duvetPoints = duvetGeo.attributes.position;
    for (let i = 0; i < duvetPoints.count; i++) {
      const x = duvetPoints.getX(i), z = duvetPoints.getZ(i), over = Math.max(0, Math.abs(x) - 2.24);
      duvetPoints.setX(i, Math.sign(x) * (Math.min(Math.abs(x), 2.24) + Math.sin(Math.min(over, 0.3) / 0.3 * Math.PI / 2) * 0.14));
      duvetPoints.setY(i, -over * 0.9 + 0.025 * Math.sin(x * 4.1 + z * 2.7) + 0.015 * Math.sin(z * 6.3 - x) + 0.065 * Math.exp(-Math.pow((z + 2.4) * 5, 2)));
    }
    duvetGeo.computeVertexNormals(); linen.side = THREE.DoubleSide;
    const duvet = new THREE.Mesh(duvetGeo, linen); duvet.position.set(-24.3, 5.98, 0.5); duvet.castShadow = duvet.receiveShadow = true; this.root.add(duvet);
    const throwGeo = new THREE.PlaneGeometry(6.2, 1.5, 110, 30); throwGeo.rotateX(-Math.PI / 2);
    const p = throwGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), over = Math.max(0, Math.abs(x) - 2.28);
      p.setX(i, Math.sign(x) * (Math.min(Math.abs(x), 2.28) + Math.sin(Math.min(over, 0.3) / 0.3 * Math.PI / 2) * 0.14));
      p.setY(i, 0.022 * Math.sin(x * 3.8 + z * 2) + 0.008 * Math.sin(z * 9 - x * 5) - over * 0.9);
    }
    throwGeo.computeVertexNormals(); const throwMesh = new THREE.Mesh(throwGeo, this.fabric); throwMesh.position.set(-24.3, 6.08, 1.9); throwMesh.castShadow = true; this.root.add(throwMesh);
    for (const x of [-25.5, -23.1]) {
      this.box(1.8, 0.28, 0.98, x, 6, -2.05, linen, this.root, 0.13);
      this.model('throw_pillows_01', x, 6.08, -1.7, 0.55, x < -24 ? 0.15 : -0.12);
    }
    for (const x of [-27.6, -21]) {
      const nightstand = this.box(1.1, 0.65, 1.05, x, 5.43, -2.7, this.wood, this.root, 0.08); this.surfaces.push(nightstand);
      this.box(0.9, 0.012, 0.025, x, 5.42, -2.163, this.metal);
      this.cylinder(0.12, 0.16, 0.35, x, 5.95, -2.7, this.metal);
      this.cylinder(0.25, 0.37, 0.4, x, 6.3, -2.7, linen);
    }
    this.box(4.5, 0.36, 1.1, -24.3, 5.6, 4.2, this.fabric, this.root, 0.12);
    for (const x of [-26, -22.6]) this.box(0.09, 0.5, 0.65, x, 5.25, 4.2, this.metal);
    const suite = new THREE.Group(); suite.position.set(-24.3, 5, -0.5); this.root.add(suite); suite.updateMatrixWorld();
    for (const item of this.root.children.slice(furnitureStart, -1)) suite.attach(item);
    // A super-king bed is 2.35 m wide; preserve human heights while fixing the oversized plan.
    suite.scale.set(0.5, 0.8, 0.48);
    this.box(6.3, 0.024, 5.2, -24.3, 5.03, 0.4, this.fabric);
    for (let x = -27.5; x < -20.8; x += 0.24) this.box(0.09, 2.9, 0.06, x, 6.6, -3.88, this.wood);
    this.box(6.8, 0.022, 0.03, -24.3, 7.92, -3.84, this.led);
    this.area([-24.3, 7.6, -3.7], [-24.3, 5.7, 0], 5, 1, 7);
    for (let z = 0; z < (this.style === 'minimal' ? 6.1 : 8); z += 1.2) {
      const x = this.style === 'minimal' ? -27.35 : -28.45;
      this.box(.72, 3.7, 1.15, x, 7.05, z, this.wood); this.box(.05, .8, .035, x + .4, 6.95, z + .38, this.metal);
    }
    this.sofa(-19.4, 5, this.style === 'minimal' ? 5.3 : 7.7, 2);
    this.area([-23, 8.4, this.style === 'minimal' ? 6.55 : 9.2], [-24, 5.8, 0], this.style === 'minimal' ? 8 : 10, 2, 4.5, 0xd6e4ff);
    // Pleated sheers keep the view open, with fabric depth at the sides of the glazing.
    for (const x of this.style === 'minimal' ? [-27.0, -19.0] : [-28.1, -17.9]) {
      const geo = new THREE.PlaneGeometry(1.25, 4.1, 48, 1), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 27) * 0.065);
      geo.computeVertexNormals(); const curtain = new THREE.Mesh(geo, this.material(0xe2ddcf, 'fabric', 1)); curtain.material.side = THREE.DoubleSide; curtain.position.set(x, 7.1, this.style === 'minimal' ? 6.65 : 9.76); curtain.castShadow = true; this.root.add(curtain);
    }
    if (this.style === 'minimal') {
      // Furniture and curtains follow the suite rotation, retaining their human scale.
      const suiteContents = this.residenceGroup('Turning suite furnishings');
      suiteContents.position.set(RUBIK_ATRIUM.suiteX, 5, RUBIK_ATRIUM.suiteZ);
      suiteContents.updateWorldMatrix(true, false);
      for (const item of this.root.children.slice(furnitureStart, -1)) suiteContents.attach(item);
      suiteContents.rotation.y = RUBIK_ATRIUM.twist;
    }
  }

  private bathroom() {
    const y = 5;
    this.box(12, 4.4, 0.13, -23, 7.2, -15.86, this.stone);
    // Large slabs, recessed shelves and a timber screen articulate the spa wall.
    for (let z = -11.2; z <= -4.4; z += 1.7) this.box(0.065, 4.1, 1.68, -28.93, 7.1, z, this.stone);
    this.box(0.08, 0.65, 2.8, -28.83, 6.9, -8.1, this.dark);
    this.box(0.055, 0.025, 2.8, -28.77, 7.19, -8.1, this.led);
    this.box(0.45, 0.08, 2.8, -28.61, 6.59, -8.1, this.wood);
    for (let i = 0; i < 4; i++) this.cylinder(0.055, 0.07, 0.2 + i % 2 * 0.08, -28.48, 6.74, -9 + i * 0.3, i % 2 ? this.ceramic : this.metal);
    this.box(5.8, 0.55, 1.2, -23.1, y + 0.75, -14.8, this.wood, this.root, 0.05);
    this.surfaces.push(this.box(6, 0.11, 1.3, -23.1, y + 1.08, -14.8, this.stone));
    for (let x = -25.8; x < -20.4; x += 0.95) this.box(0.015, 0.43, 0.025, x, 5.75, -14.187, this.dark);
    this.box(5.7, 0.02, 0.03, -23.1, 5.44, -14.2, this.led);
    for (const x of [-24.55, -21.75]) {
      this.bowl(x, y + 1.15, -14.65, 0.58, 0.43, 0.25);
      this.line([[x, 6.1, -15.28], [x, 6.68, -15.28], [x, 6.72, -14.99]], 0.035, this.metal);
      this.box(2.16, 2.12, 0.07, x, 7.68, -15.67, this.led, this.root, 0.12);
      this.mirror(2.04, 1.98, [x, 7.68, -15.61]);
      this.cylinder(0.055, 0.065, 0.19, x + 0.85, 6.34, -14.55, this.ceramic);
      this.box(0.06, 0.025, 0.025, x + 0.85, 6.46, -14.55, this.metal);
    }
    this.bowl(-25.3, 5.04, -7.8, 1.24, 0.63, 0.64);
    this.line([[-25.7, 5.1, -8.95], [-25.7, 6.25, -8.95], [-25.7, 6.35, -8.58]], 0.046, this.metal);
    this.box(0.42, 0.04, 1.4, -25.1, 5.7, -7.8, this.wood);
    for (let i = 0; i < 3; i++) { const towel = this.cylinder(0.095, 0.095, 0.32, -24.97, 5.81 + i * 0.008, -7.57 - i * 0.21, this.fabric); towel.rotation.z = Math.PI / 2; }
    // Walk-in rain shower with a door opening, floor drain, niche and wall controls.
    this.platform(3, 3.5, -27.35, 5.05, -13.65, this.stone);
    this.box(0.025, 3.6, 3.5, -25.8, 6.85, -13.65, this.glass);
    this.box(1.5, 3.6, 0.025, -28, 6.85, -11.9, this.glass);
    this.box(0.04, 3.6, 0.04, -25.8, 6.85, -11.9, this.metal);
    this.box(0.035, 0.55, 0.035, -27.1, 6.5, -11.9, this.metal);
    this.line([[-28.6, 6.1, -14], [-28.6, 8.65, -14], [-27.6, 8.65, -14]], 0.035, this.metal);
    this.cylinder(0.32, 0.32, 0.055, -27.6, 8.63, -14, this.metal);
    this.box(0.02, 0.65, 0.25, -28.8, 6.55, -13.9, this.metal);
    this.box(0.025, 0.5, 0.9, -28.81, 6.9, -12.9, this.dark);
    this.box(0.65, 0.008, 0.045, -27.5, 5.145, -13.8, this.metal);
    // Separate WC, recognisable ceramic bowl/seat and wall flush plate.
    this.box(0.15, 2.6, 3.3, -20.05, 6.3, -12, this.wood);
    this.box(2.9, 2.6, 0.15, -18.5, 6.3, -13.7, this.wood);
    this.box(0.32, 0.25, 0.34, -18.65, 5.35, -13.5, this.ceramic, this.root, 0.1);
    this.bowl(-18.65, 5.26, -13.22, 0.28, 0.41, 0.28);
    const seat = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 12, 64), this.ceramic); seat.rotation.x = Math.PI / 2; seat.scale.y = 1.43; seat.position.set(-18.65, 5.55, -13.22); this.root.add(seat);
    const lid = this.box(0.53, 0.56, 0.04, -18.65, 5.86, -13.6, this.ceramic, this.root, 0.13); lid.rotation.x = -0.09;
    this.box(0.25, 0.14, 0.015, -18.65, 6.3, -13.61, this.metal);
    const paper = this.cylinder(0.1, 0.1, 0.22, -19.9, 5.8, -12.75, this.ceramic); paper.rotation.x = Math.PI / 2;
    this.box(2.7, 0.022, 1.1, -23.1, 5.1, -13.15, this.fabric, this.root, 0.07);
    this.plant(-28.3, 5, -5.3, 0.5);
    this.area([-23, 8.8, -13], [-23, 5.2, -9], 5, 2, 5, 0xffefd7);
    const bathMirror = this.mirror(12, 12, [-23, 5.018, -10]); bathMirror.rotation.x = -Math.PI / 2;
    const film = this.stone.clone(); film.onBeforeCompile = this.stone.onBeforeCompile; film.customProgramCacheKey = this.stone.customProgramCacheKey; film.transparent = true; film.opacity = 0.65; film.depthWrite = false;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), film); top.rotation.x = -Math.PI / 2; top.position.set(-23, 5.022, -10); top.receiveShadow = true; this.root.add(top);
  }

  private details() {
    if (this.style === 'italian') {
      // Open-bottom arch profile: the opening remains a passage, not an opaque panel.
      for (const x of [-7.5, -2.5, 2.5, 7.5]) {
        const s = new THREE.Shape(); s.moveTo(-2.5, 0); s.lineTo(-2.5, 7.8); s.lineTo(2.5, 7.8); s.lineTo(2.5, 0); s.lineTo(2.1, 0); s.lineTo(2.1, 4.8); s.absarc(0, 4.8, 2.1, 0, Math.PI, false); s.lineTo(-2.1, 0); s.closePath();
        const arch = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 40 }), this.wall); arch.position.set(x, 0, 8.8); arch.castShadow = true; this.root.add(arch);
      }
      for (let x = -29; x < 10; x += 0.4) this.box(0.2, 0.16, 7.5, x, 9.65, -12.5, this.wood, this.roof, 0.06);
      for (const x of [-7.5, -2.5, 2.5, 7.5]) {
        const trim = new THREE.Mesh(new THREE.TorusGeometry(2.16, 0.045, 8, 64, Math.PI), this.stone); trim.position.set(x, 4.8, 9.34); this.root.add(trim);
        for (const side of [-1, 1]) {
          this.box(0.09, 4.8, 0.12, x + side * 2.16, 2.4, 9.3, this.stone);
          this.box(0.38, 0.16, 0.68, x + side * 2.3, 4.77, 9.05, this.stone);
          this.box(0.4, 0.18, 0.7, x + side * 2.3, 0.1, 9.05, this.stone);
        }
      }
      for (const x of [-8.5, 8.5]) { this.cylinder(0.48, 0.33, 1.2, x, 0.6, 12, this.stone); this.plant(x, 0.4, 12, 0.8); }
    }
    if (this.style === 'vintage') {
      this.cylinder(0.26, 0.28, 0.035, -1.55, 0.04, -6.55, this.metal);
      this.cylinder(0.025, 0.025, 1.65, -1.55, 0.87, -6.55, this.metal);
      this.cylinder(0.22, 0.38, 0.4, -1.55, 1.7, -6.55, new THREE.MeshStandardMaterial({ color: 0xefe1c7, roughness: 0.95, emissive: 0xc68b43, emissiveIntensity: 0.4 }));
      for (let x = -9; x < 9; x += 3) for (const y of [0.3, 2.8, 5.8, 7.5]) this.box(2.75, 0.055, 0.055, x + 1.4, y, -8.92, this.metal);
      for (let x = -9; x < 9; x += 3) this.box(0.055, 7.3, 0.06, x, 3.9, -8.91, this.metal);
      for (const z of [-5.8, 9.7]) for (let x = -28; x < -18; x += 2.2) {
        for (const side of [-1, 1]) this.box(0.04, 2.4, 0.07, x + side * 0.9, 1.65, z, this.metal);
        for (const y of [0.45, 2.85]) this.box(1.8, 0.04, 0.07, x, y, z, this.metal);
      }
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; this.line([[-3, 6.6, -3.4], [-3 + Math.cos(a) * 2, 5.8, -3.4 + Math.sin(a) * 2]], 0.035, this.metal); this.sphere(-3 + Math.cos(a) * 2, 5.8, -3.4 + Math.sin(a) * 2, [0.12, 0.25, 0.12], this.led); }
      for (let i = 0; i < 23; i++) this.sphere(-7.8 + i * 0.28, 0.95, -7.01, [0.04, 0.04, 0.02], this.metal);
    }
    if (this.style === 'japanese') {
      for (let x = -29; x <= 10; x += 1.1) this.box(0.13, 0.27, 29, x, 9.6, -3, this.wood, this.roof);
      for (let z = -8; z <= 9; z += 0.33) this.box(0.13, 7.8, 0.08, 9.9, 3.9, z, this.wood);
      for (let x = -28; x < -17; x += 0.5) this.box(0.06, 4.1, 0.09, x, 7.15, 9.85, this.wood);
      for (let i = 0; i < 6; i++) this.sphere(-14 + Math.sin(i) * 1.5, 0.12, -5 + i * 1.4, [0.55, 0.28, 0.36], this.stone);
    }
    if (this.style === 'cyberpunk') {
      const pink = new THREE.MeshBasicMaterial({ color: new THREE.Color(this.palette.secondary).multiplyScalar(2) });
      for (const x of [-29, -17, -10, 10]) this.box(0.055, 9.4, 0.055, x, 4.7, 9.1, pink);
      for (const y of [0.15, 5, 7.8]) this.box(20, 0.035, 0.08, 0, y, 9.15, this.led);
      this.area([-9, 4, -8], [0, 1, 0], 6, 3, 8, this.palette.secondary);
      for (let i = 0; i < 12; i++) this.box(0.025, 1 + i % 4, 0.03, -9 + i * 0.35, 3, -8.85, pink);
    }
  }
  private configureCityFacade(material: THREE.MeshStandardMaterial, variant: number) {
    material.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec3 vFacadePosition; varying vec3 vFacadeNormal;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFacadePosition = (modelMatrix * vec4(position, 1.0)).xyz; vFacadeNormal = abs(mat3(modelMatrix) * normal);');
      shader.fragmentShader = 'varying vec3 vFacadePosition; varying vec3 vFacadeNormal;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        vec2 facadeUv = vec2(vFacadeNormal.x > vFacadeNormal.z ? vFacadePosition.z : vFacadePosition.x, vFacadePosition.y) / vec2(${variant % 2 ? '2.4, 3.5' : '1.5, 3.2'});
        vec2 cell = fract(facadeUv), edge = max(fwidth(facadeUv), vec2(0.006));
        vec2 margin = vec2(${variant % 2 ? '0.2, 0.16' : '0.035, 0.09'});
        vec2 opening = smoothstep(margin, margin + edge, cell) * (1.0 - smoothstep(1.0 - margin - edge, 1.0 - margin, cell));
        float windowMask = opening.x * opening.y * (1.0 - step(0.5, vFacadeNormal.y));
        float suite = fract(sin(dot(floor(facadeUv), vec2(127.1,311.7))) * 43758.5453);
        float occupied = step(${this.style === 'cyberpunk' ? '0.58' : '0.84'}, suite);
        diffuseColor.rgb = mix(diffuseColor.rgb * 0.8, vec3(0.11, 0.16, 0.19) * (0.7 + suite * 0.5), windowMask);
      `);
      shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.78, 0.2, windowMask);');
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(${variant % 2 ? '0.8, 0.53, 0.29' : '0.5, 0.64, 0.75'}) * windowMask * occupied * (0.1 + suite * 0.3);`);
    };
    material.customProgramCacheKey = () => 'space-city-facade-' + variant + this.style;
  }

  private landscape() {
    if (this.environment === 'shanghai') return;
    const island = this.environment === 'island';
    if (island) this.root.add(createIsland());
    if (this.style === 'company') return;
    const urban = !island && (this.style === 'penthouse' || this.style === 'cyberpunk');
    if (urban) {
      const facades = [0x536779, 0x8b8174, 0x3d464e, 0x7c6252].map((color, variant) => {
        const material = new THREE.MeshStandardMaterial({ color, metalness: variant % 2 ? 0.2 : 0.7, roughness: 0.45 });
        this.configureCityFacade(material, variant);
        return material;
      });
      this.box(60.5, 119, 42.5, 0, -60, 3, facades[0], this.root, 0);
      for (let y = -118; y < 0; y += 3.2) this.box(60.8, 0.16, 42.8, 0, y, 3, this.metal, this.root, 0);
      for (let x = -28; x < 11; x += 1.8) this.box(0.07, 118, 0.07, x, -60, 12.1, this.metal);
      for (let gx = -5; gx <= 5; gx++) for (let gz = -5; gz <= 5; gz++) {
        if (Math.abs(gx) <= 1 && Math.abs(gz) <= 1) continue;
        const i = (gx + 5) * 11 + gz + 5, x = gx * 31 - 9, z = gz * 35, h = 25 + (Math.sin(i * 127.1) * 43758.5453 % 1 + 1) % 1 * 112, w = 13 + i % 8, d = 16 + i % 9, facade = facades[i % 4];
        const setback = i % 3 === 0;
        this.box(w, h * (setback ? 0.72 : 1), d, x, -120 + h * (setback ? 0.36 : 0.5), z, facade, this.root, 0);
        if (setback) {
          this.box(w * 0.76, h * 0.28, d * 0.72, x, -120 + h * 0.86, z, facade, this.root, 0);
          this.box(w + 0.5, 0.4, d + 0.5, x, -120 + h * 0.72, z, this.metal, this.root, 0);
        }
        if (i % 5 === 0) {
          this.box(w * 0.55, 5, d * 0.55, x, -117.5 + h, z, facade, this.root, 0);
          this.box(w * 0.3, 4, d * 0.3, x, -113 + h, z, facade, this.root, 0);
        }
        this.box(w * 0.36, 1.8, d * 0.26, x, -119.1 + h, z, this.dark, this.root, 0);
        if (i % 4 === 0) { this.cylinder(1, 1, 2, x + 3, -117.5 + h, z - 3, this.dark); this.cylinder(0.08, 0.08, 7, x, -115.5 + h, z, this.metal); }
        this.box(w + 3, 0.16, d + 3, x, -119.9, z, this.stone, this.root, 0);
      }
      this.box(600, 0.5, 600, 0, -120, 0, this.dark, this.root, 0);
      for (let lane = -5; lane < 5; lane++) {
        this.box(0.12, 0.01, 390, lane * 31 + 6.5, -119.73, 0, this.ceramic, this.root, 0);
        this.box(355, 0.01, 0.12, -9, -119.73, lane * 35 + 17.5, this.ceramic, this.root, 0);
      }
      for (const z of [-18.1, 13.1]) this.box(43, 1.15, 0.025, -9, 0.65, z, this.glass);
      for (const x of [-28, -20, -12, -4, 4]) {
        this.box(3.8, 0.5, 1.3, x, 0.18, 11.6, this.stone);
        this.model('potted_plant_01', x, 0.12, 11.6, 1.9, x, true);
      }
    } else {
      for (const [x, z, size] of [[-39, -20, 2.7], [-28, -30, 3.2], [-12, -28, 2.5], [6, -27, 3], [25, -26, 2.6], [39, 3, 2.8], [-41, 14, 3], [-31, 31, 2.4]]) this.tree(x, -0.6, z, size);
      if (!island) {
        const ground = new THREE.MeshStandardMaterial({ color: this.style === 'minimal' ? 0xaab795 : 0x526048, roughness: 1, vertexColors: true });
        const terrain = new THREE.PlaneGeometry(800, 800, 96, 96); terrain.rotateX(-Math.PI / 2);
        const vertices = terrain.getAttribute('position');
        const colors = new Float32Array(vertices.count * 3), tint = new THREE.Color();
        for (let i = 0; i < vertices.count; i++) {
          const x = vertices.getX(i), z = vertices.getZ(i), rise = Math.min(1, Math.max(0, (Math.hypot(x + 9, z + 3) - 65) / 100));
          vertices.setY(i, -0.65 + rise * (13 + 11 * Math.sin(x / 43) * Math.cos(z / 59) + 5 * Math.sin(x / 17 + z / 31)));
          tint.setHSL(0.22, 0.15, 0.48 + 0.08 * Math.sin(x * 0.37) * Math.cos(z * 0.23)); tint.toArray(colors, i * 3);
        }
        terrain.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        terrain.computeVertexNormals();
        const hills = new THREE.Mesh(terrain, ground); hills.receiveShadow = true; this.root.add(hills);
      }
      for (let row = 0; row < 5; row++) for (let col = 0; col < 8; col++) this.box(4.95, 0.15, 2.45, -26.5 + col * 5, -0.42, 14.5 + row * 2.5, this.stone, this.root, 0);
      for (let i = 0; i < 3; i++) this.platform(8, 0.75, 0, -0.04 - i * 0.12, 13.4 + i * 0.8, this.stone);
      for (const x of [-31.8, 32.2]) {
        this.box(2.2, 0.5, 36, x, -0.34, 5, this.stone);
        this.box(1.9, 0.02, 35.7, x, -0.08, 5, this.dark);
        for (let z = -11; z < 23; z += 2.5) this.model('potted_plant_01', x + Math.sin(z) * 0.3, -0.7, z, 2.1 + (z + 11) % 3 * 0.15, z, true);
      }
      const blades: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 9; i++) {
        const blade = new THREE.PlaneGeometry(0.018, 0.55, 1, 5), p = blade.attributes.position;
        for (let v = 0; v < p.count; v++) { const t = p.getY(v) / 0.55 + 0.5; p.setXYZ(v, p.getX(v) * (1 - t), t * (0.28 + i % 4 * 0.06), t * t * (0.16 + i % 3 * 0.06)); }
        blade.rotateY(i * 2.4); blade.computeVertexNormals(); blades.push(blade);
      }
      const grassShape = mergeGeometries(blades); blades.forEach(g => g.dispose());
      const grass = new THREE.InstancedMesh(grassShape, new THREE.MeshStandardMaterial({ color: 0x5e6950, roughness: 1, side: THREE.DoubleSide }), 700);
      const tuft = new THREE.Object3D();
      for (let i = 0; i < 700; i++) {
        tuft.position.set(i % 2 ? -33.8 - i % 17 * 0.14 : 34.2 + i % 17 * 0.14, -0.62, -13 + (i * 31 % 380) * 0.1);
        tuft.rotation.set(0, i * 2.4, 0); tuft.scale.setScalar(0.65 + i % 11 * 0.075); tuft.updateMatrix(); grass.setMatrixAt(i, tuft.matrix);
      }
      grass.castShadow = grass.receiveShadow = true; this.root.add(grass);
    }
  }

  private batch(parent: THREE.Object3D) {
    const groups = new Map<THREE.Material, THREE.Mesh[]>();
    for (const o of [...parent.children]) if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && o.type !== 'Reflector' && !this.surfaces.includes(o) && !o.userData.spaceBackdrop && !Array.isArray(o.material) && !o.material.transparent) {
      const group = groups.get(o.material) ?? []; group.push(o); groups.set(o.material, group);
    }
    for (const [material, meshes] of groups) {
      if (meshes.length < 2) continue;
      const geometries = meshes.map(m => { m.updateMatrix(); const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); geo.applyMatrix4(m.matrix); return geo; });
      const merged = mergeGeometries(geometries);
      geometries.forEach(g => g.dispose());
      if (!merged) continue;
      for (const mesh of meshes) { mesh.removeFromParent(); mesh.geometry.dispose(); }
      const mesh = new THREE.Mesh(merged, material); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
    }
  }
  private mirror(width: number, height: number, position: [number, number, number], parent = this.root) {
    const horizontal = height >= 10 || position[1] < 0.1;
    const clipBias = this.style === 'company' && !horizontal ? 0 : .001;
    const mirror = new Reflector(new THREE.PlaneGeometry(width, height), { color: horizontal ? this.palette.mirror : 0xffffff, textureWidth: 512, textureHeight: 512, clipBias, multisample: 0 });
    const material = mirror.material as THREE.ShaderMaterial;
    material.uniforms.uTexel = { value: new THREE.Vector2(1 / 1024, 1 / 1024) };
    material.uniforms.uPolish = { value: horizontal ? 0.58 : 0.94 };
    material.vertexShader = material.vertexShader.replace('varying vec4 vUv;', 'varying vec4 vUv; varying vec3 vMirrorWorld;').replace('vUv =', 'vMirrorWorld = (modelMatrix * vec4(position,1.0)).xyz; vUv =');
    material.fragmentShader = material.fragmentShader.replace('varying vec4 vUv;', 'varying vec4 vUv; varying vec3 vMirrorWorld; uniform vec2 uTexel; uniform float uPolish;').replace('vec4 base = texture2DProj( tDiffuse, vUv );', `
        vec2 uv = vUv.xy / vUv.w;
        vec2 stepUv = uTexel * ${horizontal ? '1.25' : '0.45'};
        vec4 base = texture2D(tDiffuse,uv) * 0.5;
        base += (texture2D(tDiffuse,uv+vec2(stepUv.x,0)) + texture2D(tDiffuse,uv-vec2(stepUv.x,0)) + texture2D(tDiffuse,uv+vec2(0,stepUv.y)) + texture2D(tDiffuse,uv-vec2(0,stepUv.y))) * 0.125;
      `).replace('vec4( blendOverlay( base.rgb, color ), 1.0 )', horizontal ? `vec4(mix(color * (0.45 + 0.08 * sin(vMirrorWorld.x * 1.6 + sin(vMirrorWorld.z * 0.7) * 3.0)), base.rgb, uPolish + 0.25 * pow(1.0 - abs(normalize(cameraPosition-vMirrorWorld).y), 3.0)), 1.0)` : 'vec4(mix(color * 0.28, base.rgb, uPolish), 1.0)');
    mirror.position.set(...position);
    const reflect = mirror.onBeforeRender;
    mirror.onBeforeRender = (...args) => {
      // ponytail: one bounce per mirror; recursive mirror rooms need a pass budget.
      const hidden = [...this.mirrors, ...this.helpers];
      const visibility = hidden.map(o => o.visible);
      hidden.forEach(o => { o.visible = false; });
      try { reflect.apply(mirror, args); }
      finally { hidden.forEach((o, i) => { o.visible = visibility[i]; }); }
    };
    guardPlanarReflection(mirror);
    parent.add(mirror);
    this.mirrors.push(mirror);
    return mirror;
  }

  resize(width: number) {
    if (this.disposed) return;
    for (const mirror of this.mirrors) {
      const size = mirror.userData.x5FloorGloss ? (width < 600 ? 192 : 384)
        : width < 600 ? 384 : mirror.userData.x5Glass ? 512 : 768;
      mirror.getRenderTarget().setSize(size, size);
      (mirror.material as THREE.ShaderMaterial).uniforms.uTexel.value.set(1 / size, 1 / size);
    }
  }

  update(camera: THREE.Camera, cutaway: boolean) {
    if (this.disposed) return;
    if (this.waiting) {
      // A free flight can approach the house without using the room menu.
      if (this.deferred && camera.position.lengthSq() < 180 ** 2) this.enter();
      return;
    }
    // While touring the opposite end of Shanghai the entire residence
    // falls below the skyline. Skip its furniture and plants, retaining
    // light slots so a flight back never changes the shader light count.
    if (this.environment==='shanghai') {
      const limit=(this.distantMeshes?2800:3200)*Math.max(1,camera.projectionMatrix.elements[5]*.44);
      if (camera.position.lengthSq()>limit*limit) {
        if (!this.distantMeshes) {
          const hidden:THREE.Mesh[]=[];
          this.root.traverse(o=>{
            if (o instanceof THREE.Mesh && o.layers.isEnabled(0)) {
              o.layers.disable(0);
              hidden.push(o);
            }
          });
          this.distantMeshes=hidden;
        }
        return;
      }
      if (this.distantMeshes) {
        for (const mesh of this.distantMeshes) mesh.layers.enable(0);
        this.distantMeshes=undefined;
      }
    }
    this.galleryDoors?.(camera.position);
    // Load the detailed cars only when their wing is approached.
    const nearGarage = camera.position.distanceToSquared(new THREE.Vector3(21, 1, -10)) < 24 * 24;
    if (this.style !== 'company' && !this.carsLoaded && nearGarage) {
      this.carsLoaded = true;
      for (const x of [16.3, 25.5]) this.model('car-concept', x, 0.04, -10, 1.35, 0);
    }
    this.root.traverse(child => { if (child.name.startsWith('car-concept')) child.visible = nearGarage || cutaway; });
    // A fixed light count avoids recompiling every material when changing styles.
    const nearby = this.lights.length <= this.lightSlots.length ? this.lights : [...this.lights].sort((a, b) => b.intensity * b.width * b.height / (4 + b.position.distanceToSquared(camera.position)) - a.intensity * a.width * a.height / (4 + a.position.distanceToSquared(camera.position))).slice(0, this.lightSlots.length);
    this.lightSlots.forEach((slot, i) => { const source = nearby[i]; if (source) { slot.copy(source); slot.intensity = source.intensity; } else slot.intensity = 0; });
    this.roof.visible = !cutaway;
    this.back.visible = true;
    for (const mirror of this.mirrors) {
      const world = mirror.getWorldPosition(new THREE.Vector3());
      const distance = camera.position.distanceTo(world);
      if (mirror.userData.x5FloorGloss) {
        mirror.visible = !cutaway && camera.position.y > .02 && camera.position.z > 2;
      } else if (mirror.userData.x5Glass) {
        // The last corner fades out at 7 m, before the pass is retired.
        mirror.visible = distance < 9 && !cutaway;
      } else {
        mirror.visible = this.style === 'company' ? mirror !== this.floor && distance < 25 : (mirror === this.floor ? distance < 85 : world.y > 5 ? distance < 23 : distance < 85);
      }
    }
    this.glass.opacity = this.root.userData.spaceArchitecture === 'rubik-atrium' ? (cutaway ? 0.07 : 0.30) : cutaway ? 0.035 : 0.075;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.enter();
    this.textures.forEach(t => t.dispose());
    this.root.removeFromParent();
    this.disposeCorner?.();
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    this.root.traverse(o => {
      if (o instanceof THREE.InstancedMesh) o.dispose();
      if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) {
        geometries.add(o.geometry);
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m);
      }
    });
    for (const mirror of this.mirrors) {
      for (const m of Array.isArray(mirror.material) ? mirror.material : [mirror.material]) materials.delete(m);
      mirror.dispose();
    }
    geometries.forEach(g => g.dispose());
    materials.forEach(m => { for (const value of Object.values(m)) if (value instanceof THREE.Texture) value.dispose(); m.dispose(); });
  }
}

// The exported hinge groups include the pulls, patches and etched bands.
// Use distance along the doorway normal, not elapsed frames. This keeps a
// fast walker, a paused film frame and the same shot after a seek in sync.
function galleryDoors(objects: THREE.Object3D[]) {
  const leaves = objects.filter(o => Number.isFinite(o.userData.spaceDoorSwing))
    .sort((a, b) => a.userData.spaceDoorSwing - b.userData.spaceDoorSwing);
  if (leaves.length !== 2) return;
  const [a, b] = leaves.map(o => o.getWorldPosition(new THREE.Vector3()));
  const centre = a.clone().lerp(b, .5);
  const axis = b.sub(a).normalize();
  const closed = leaves.map(leaf => leaf.quaternion.clone());
  const spin = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  let previous = -1;
  return (eye: THREE.Vector3) => {
    const x = eye.x - centre.x, z = eye.z - centre.z;
    const along = Math.abs(x * axis.x + z * axis.z);
    const normal = x * axis.z - z * axis.x;
    // Swing into the landing. Reserve the entire one-metre arc on that
    // side before starting to close. Passing parallel in the lounge at a
    // distance leaves both leaves shut, as in the recorded walkthrough.
    const outside = Math.hypot(Math.max(0, normal - .46, -normal - 1.42), Math.max(0, along - 1.02));
    const gap = Math.max(outside, eye.y - 2.65);
    const open = 1 - THREE.MathUtils.smoothstep(gap, 0, 1.34);
    if (open === previous) return;
    previous = open;
    leaves.forEach((leaf, i) => {
      spin.setFromAxisAngle(up, open * leaf.userData.spaceDoorSwing);
      leaf.quaternion.copy(closed[i]).multiply(spin);
      leaf.updateMatrixWorld(true);
    });
  };
}
