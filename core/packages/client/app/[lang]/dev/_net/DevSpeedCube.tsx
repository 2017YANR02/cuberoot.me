'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { isTrackpadSwipe } from '@/lib/cube-trackpad';
import { smoothDampAngle } from './cube-motion';
import { buildFaceStickerMap, WCA_FACE_META, type CubeFace, type DevFace, type WcaFaceCode } from './dev-catalog';

export interface DevSpeedCubeProps {
  faces: readonly DevFace[];
  /** Face to present when guided by the 2D net or search. */
  targetFace: CubeFace;
  /** Increment ONLY when external UI (2D net or search) wants to re-engage guided camera. */
  guideSignal: number;
  /** Hovered or highlighted entry href (pops that cubie outward). */
  activeHref: string | null;
  /** When search is active, set of matching hrefs; null when not searching. */
  matchingHrefs: ReadonlySet<string> | null;
  /** Increment to trigger a smooth mechanical R U R' U' -> solved showcase. */
  twistSignal?: number;
  ariaLabel: string;
  onHoverEntry?: (href: string | null, face: CubeFace | null) => void;
  onSelectEntry?: (href: string) => void;
  onManualFaceChange?: (face: CubeFace) => void;
}

interface StickerRecord {
  mesh: THREE.Mesh;
  material: THREE.MeshPhysicalMaterial;
  face: CubeFace;
  href: string | null;
  isCenter: boolean;
  baseColor: THREE.Color;
  dimColor: THREE.Color;
  idleColor: THREE.Color;
  basePosition: THREE.Vector3;
  normal: THREE.Vector3;
  currentLift: number;
}

interface LayerMove {
  axis: 'x' | 'y' | 'z';
  layer: -1 | 0 | 1;
  angle: number;
}

const DEMO_SEQUENCE: readonly LayerMove[] = [
  { axis: 'x', layer: 1, angle: -Math.PI / 2 },  // R
  { axis: 'y', layer: 1, angle: -Math.PI / 2 },  // U
  { axis: 'x', layer: 1, angle: Math.PI / 2 },   // R'
  { axis: 'y', layer: 1, angle: Math.PI / 2 },   // U'
  { axis: 'z', layer: 1, angle: Math.PI / 2 },   // F'
  { axis: 'y', layer: 1, angle: -Math.PI / 2 },  // U
  { axis: 'z', layer: 1, angle: -Math.PI / 2 },  // F
  { axis: 'y', layer: 1, angle: Math.PI / 2 },   // U'
];

const DEMO_ROUNDTRIP: readonly LayerMove[] = [
  ...DEMO_SEQUENCE,
  ...[...DEMO_SEQUENCE].reverse().map(move => ({ ...move, angle: -move.angle })),
];

const FACE_LIST: readonly CubeFace[] = ['system', 'compute', 'design', 'build', 'operations', 'ecosystem'];

function poseQuaternion(pitchDeg: number, yawDeg: number, out = new THREE.Quaternion()): THREE.Quaternion {
  const qx = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), THREE.MathUtils.degToRad(pitchDeg));
  const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(yawDeg));
  return out.copy(qx).multiply(qy).normalize();
}

function createTileGeometry(): THREE.ExtrudeGeometry {
  const size = 0.77;
  const half = size / 2;
  const r = 0.115;
  const shape = new THREE.Shape();
  shape.moveTo(-half + r, -half);
  shape.lineTo(half - r, -half);
  shape.quadraticCurveTo(half, -half, half, -half + r);
  shape.lineTo(half, half - r);
  shape.quadraticCurveTo(half, half, half - r, half);
  shape.lineTo(-half + r, half);
  shape.quadraticCurveTo(-half, half, -half, half - r);
  shape.lineTo(-half, -half + r);
  shape.quadraticCurveTo(-half, -half, -half + r, -half);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.center();
  // Normalize UVs to [0, 1] across the tile face so center-cap textures stay dead-center.
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const span = size + 0.03;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + span / 2) / span, (pos.getY(i) + span / 2) / span);
  }
  uv.needsUpdate = true;
  return geo;
}

function createCenterTexture(code: WcaFaceCode, tileHex: string, isIvory: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = tileHex;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = isIvory ? 'rgba(28, 25, 23, 0.28)' : 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(128, 128, 72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = isIvory ? 'rgba(28, 25, 23, 0.8)' : 'rgba(255, 255, 255, 0.86)';
    ctx.font = '600 84px ui-monospace, "SF Mono", "Roboto Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(code, 128, 134);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(80, 80, 10, 80, 80, 76);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.34)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.12)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 160, 160);
  }
  return new THREE.CanvasTexture(canvas);
}

function resolveCssColor(el: HTMLElement, tokenExpr: string, fallback: string): string {
  const probe = document.createElement('span');
  probe.style.color = tokenExpr;
  probe.style.position = 'absolute';
  probe.style.visibility = 'hidden';
  probe.style.pointerEvents = 'none';
  el.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  return computed || fallback;
}

function nearestFaceFromQuat(q: THREE.Quaternion): CubeFace {
  const view = new THREE.Vector3(0, 0, 1);
  let best: CubeFace = 'system';
  let bestDot = -Infinity;
  const vec = new THREE.Vector3();
  for (const face of FACE_LIST) {
    const [nx, ny, nz] = WCA_FACE_META[face].normal;
    vec.set(nx, ny, nz).applyQuaternion(q);
    const dot = vec.dot(view);
    if (dot > bestDot) {
      bestDot = dot;
      best = face;
    }
  }
  return best;
}

export default function DevSpeedCube({
  faces,
  targetFace,
  guideSignal,
  activeHref,
  matchingHrefs,
  twistSignal = 0,
  ariaLabel,
  onHoverEntry,
  onSelectEntry,
  onManualFaceChange,
}: DevSpeedCubeProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef({
    targetFace,
    activeHref,
    matchingHrefs,
    onHoverEntry,
    onSelectEntry,
    onManualFaceChange,
  });
  propsRef.current = {
    targetFace,
    activeHref,
    matchingHrefs,
    onHoverEntry,
    onSelectEntry,
    onManualFaceChange,
  };

  // Tracks whether the user manually orbited the cube; ONLY an explicit external
  // guideSignal (from hovering the 2D net or searching) blends back to guided poses.
  const controlRef = useRef({
    manual: false,
    justExitedManual: false,
    reblendProgress: 1,
    reblendFrom: new THREE.Quaternion(),
    lastGuideSignal: guideSignal,
  });
  const moveQueueRef = useRef<LayerMove[]>([]);
  const lastTwistSignalRef = useRef(twistSignal);

  useEffect(() => {
    if (guideSignal !== controlRef.current.lastGuideSignal) {
      controlRef.current.lastGuideSignal = guideSignal;
      if (controlRef.current.manual) {
        controlRef.current.manual = false;
        controlRef.current.justExitedManual = true;
        controlRef.current.reblendProgress = 0;
      }
    }
  }, [guideSignal]);

  useEffect(() => {
    if (twistSignal !== lastTwistSignalRef.current) {
      lastTwistSignalRef.current = twistSignal;
      if (moveQueueRef.current.length === 0) {
        moveQueueRef.current = DEMO_ROUNDTRIP.map(m => ({ ...m }));
      }
    }
  }, [twistSignal]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 40);
    // Distance chosen so the full 3x3 cube + hovered tile pop + 45° layer turns
    // stay strictly inside the frustum at every orientation without clipping.
    camera.position.set(0, 0, 10.6);
    camera.lookAt(0, 0, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const ambient = new THREE.AmbientLight(0xffffff, 0.34);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xfff8f0, 1.05);
    keyLight.position.set(5.5, 7.5, 6.5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xd9e8ff, 0.58);
    rimLight.position.set(-6, 3.5, -5.5);
    scene.add(rimLight);
    const bounceLight = new THREE.DirectionalLight(0xffeedd, 0.25);
    bounceLight.position.set(0, -5, 3.5);
    scene.add(bounceLight);

    const floatGroup = new THREE.Group();
    scene.add(floatGroup);
    const cubeRoot = new THREE.Group();

    const initialPose = WCA_FACE_META[propsRef.current.targetFace].viewPose;
    let pitch = initialPose.x;
    let yaw = initialPose.y;
    let pitchVel = 0;
    let yawVel = 0;
    cubeRoot.quaternion.copy(poseQuaternion(pitch, yaw));
    floatGroup.add(cubeRoot);

    const shadowTex = createShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.65 });
    const shadowGeo = new THREE.PlaneGeometry(4.2, 4.2);
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -2.42, 0);
    scene.add(shadowPlane);

    const cubieGeo = new RoundedBoxGeometry(0.935, 0.935, 0.935, 4, 0.115);
    const tileGeo = createTileGeometry();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#151413'),
      roughness: 0.46,
      metalness: 0.1,
    });

    const stickerMaps = new Map<CubeFace, Map<number, string>>();
    for (const face of faces) {
      const map = buildFaceStickerMap(face);
      const hrefMap = new Map<number, string>();
      map.forEach((entry, cell) => hrefMap.set(cell, entry.href));
      stickerMaps.set(face.id, hrefMap);
    }

    const cubies: THREE.Group[] = [];
    const stickers: StickerRecord[] = [];
    const centerTextures: THREE.CanvasTexture[] = [];
    const entryMeshes: THREE.Mesh[] = [];
    const meshToSticker = new Map<THREE.Mesh, StickerRecord>();

    const readThemePalette = () => {
      const isDark = getComputedStyle(document.documentElement).getPropertyValue('--site-color-scheme').trim() === 'dark'
        || document.documentElement.dataset.theme === 'dark'
        || (document.documentElement.dataset.theme !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);

      const faceColors: Record<CubeFace, THREE.Color> = {
        system: new THREE.Color(resolveCssColor(host, 'var(--dev-face-f)', WCA_FACE_META.system.fallbackHex)),
        compute: new THREE.Color(isDark ? '#ebe5da' : '#f4f0e8'),
        design: new THREE.Color(resolveCssColor(host, 'var(--dev-face-r)', WCA_FACE_META.design.fallbackHex)),
        build: new THREE.Color(resolveCssColor(host, 'var(--dev-face-l)', WCA_FACE_META.build.fallbackHex)),
        operations: new THREE.Color(resolveCssColor(host, 'var(--dev-face-d)', WCA_FACE_META.operations.fallbackHex)),
        ecosystem: new THREE.Color(resolveCssColor(host, 'var(--dev-face-b)', WCA_FACE_META.ecosystem.fallbackHex)),
      };
      return { isDark, faceColors };
    };

    const initialPalette = readThemePalette();
    const applyBodyTheme = (isDark: boolean) => {
      bodyMat.color.set(isDark ? '#151413' : '#242220');
      shadowMat.opacity = isDark ? 0.65 : 0.34;
      ambient.intensity = isDark ? 0.34 : 0.56;
    };
    applyBodyTheme(initialPalette.isDark);

    const spacing = 0.99;
    const tileOffset = 0.468;

    const addSticker = (
      cubie: THREE.Group,
      face: CubeFace,
      col: number,
      row: number,
      normalArr: readonly [number, number, number],
    ) => {
      const cell = row * 3 + col;
      const isCenter = cell === 4;
      const href = stickerMaps.get(face)?.get(cell) ?? null;
      const baseColor = initialPalette.faceColors[face].clone();
      const dimColor = baseColor.clone().multiplyScalar(0.18).lerp(new THREE.Color('#181716'), 0.45);
      const idleColor = baseColor.clone().multiplyScalar(face === 'compute' ? 0.56 : 0.44);

      const mat = new THREE.MeshPhysicalMaterial({
        color: href || isCenter ? baseColor.clone() : idleColor.clone(),
        roughness: href ? 0.3 : isCenter ? 0.34 : 0.58,
        metalness: 0.03,
        clearcoat: href ? 0.62 : isCenter ? 0.45 : 0.16,
        clearcoatRoughness: href ? 0.2 : 0.38,
        envMapIntensity: 0.52,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
      });

      if (isCenter) {
        const tex = createCenterTexture(WCA_FACE_META[face].code, `#${baseColor.getHexString()}`, face === 'compute');
        centerTextures.push(tex);
        mat.map = tex;
        mat.color.set(0xffffff);
      }

      const mesh = new THREE.Mesh(tileGeo, mat);
      const normal = new THREE.Vector3(normalArr[0], normalArr[1], normalArr[2]);
      const basePos = normal.clone().multiplyScalar(tileOffset + (href ? 0.012 : 0));
      mesh.position.copy(basePos);

      const meta = WCA_FACE_META[face];
      const rightV = new THREE.Vector3(...meta.right);
      const upV = new THREE.Vector3(-meta.down[0], -meta.down[1], -meta.down[2]);
      const basis = new THREE.Matrix4().makeBasis(rightV, upV, normal);
      mesh.quaternion.setFromRotationMatrix(basis);

      cubie.add(mesh);
      const record: StickerRecord = {
        mesh,
        material: mat,
        face,
        href,
        isCenter,
        baseColor,
        dimColor,
        idleColor,
        basePosition: basePos,
        normal,
        currentLift: 0,
      };
      stickers.push(record);
      if (href) {
        entryMeshes.push(mesh);
        meshToSticker.set(mesh, record);
      }
    };

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          if (x === 0 && y === 0 && z === 0) continue;
          const cubie = new THREE.Group();
          cubie.position.set(x * spacing, y * spacing, z * spacing);
          cubie.add(new THREE.Mesh(cubieGeo, bodyMat));

          if (z === 1) addSticker(cubie, 'system', x + 1, 1 - y, [0, 0, 1]);
          if (y === 1) addSticker(cubie, 'compute', x + 1, z + 1, [0, 1, 0]);
          if (x === 1) addSticker(cubie, 'design', 1 - z, 1 - y, [1, 0, 0]);
          if (x === -1) addSticker(cubie, 'build', z + 1, 1 - y, [-1, 0, 0]);
          if (y === -1) addSticker(cubie, 'operations', x + 1, 1 - z, [0, -1, 0]);
          if (z === -1) addSticker(cubie, 'ecosystem', 1 - x, 1 - y, [0, 0, -1]);

          cubeRoot.add(cubie);
          cubies.push(cubie);
        }
      }
    }

    const syncThemeColors = () => {
      const palette = readThemePalette();
      applyBodyTheme(palette.isDark);
      for (const s of stickers) {
        s.baseColor.copy(palette.faceColors[s.face]);
        s.dimColor.copy(s.baseColor).multiplyScalar(0.18).lerp(new THREE.Color(palette.isDark ? '#181716' : '#807a72'), 0.45);
        s.idleColor.copy(s.baseColor).multiplyScalar(s.face === 'compute' ? (palette.isDark ? 0.56 : 0.78) : (palette.isDark ? 0.44 : 0.62));
        if (s.isCenter && s.material.map) {
          const nextTex = createCenterTexture(WCA_FACE_META[s.face].code, `#${s.baseColor.getHexString()}`, s.face === 'compute');
          s.material.map.dispose();
          s.material.map = nextTex;
          s.material.needsUpdate = true;
          centerTextures.push(nextTex);
        }
      }
    };

    const themeObserver = new MutationObserver(syncThemeColors);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-palette', 'data-palette-scheme', 'class'],
    });
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', syncThemeColors);

    const resize = () => {
      const rect = host.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let pointerDown = false;
    let pointerMoved = false;
    let activePointerId: number | null = null;
    let lastX = 0;
    let lastY = 0;
    let startX = 0;
    let startY = 0;
    let velX = 0;
    let velY = 0;
    let hovered3dHref: string | null = null;
    let lastReportedManualFace: CubeFace = propsRef.current.targetFace;

    const enterManualOrbit = () => {
      controlRef.current.manual = true;
      controlRef.current.reblendProgress = 1;
      controlRef.current.reblendFrom.copy(cubeRoot.quaternion);
    };

    const applyOrbitDelta = (dx: number, dy: number) => {
      const sensitivity = 0.0082;
      const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dx * sensitivity);
      const qx = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), dy * sensitivity);
      cubeRoot.quaternion.premultiply(qy).premultiply(qx).normalize();
      controlRef.current.reblendFrom.copy(cubeRoot.quaternion);
    };

    const pickSticker = (clientX: number, clientY: number): StickerRecord | null => {
      if (activeTurn || moveQueueRef.current.length > 0) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(entryMeshes, false);
      if (hits.length === 0) return null;
      return meshToSticker.get(hits[0].object as THREE.Mesh) ?? null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || !e.isPrimary) return;
      pointerDown = true;
      pointerMoved = false;
      activePointerId = e.pointerId;
      startX = lastX = e.clientX;
      startY = lastY = e.clientY;
      velX = velY = 0;
      renderer.domElement.setPointerCapture(e.pointerId);
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (pointerDown && e.pointerId === activePointerId) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        if (!pointerMoved && Math.hypot(e.clientX - startX, e.clientY - startY) > 5) {
          pointerMoved = true;
          enterManualOrbit();
          if (hovered3dHref) {
            hovered3dHref = null;
            propsRef.current.onHoverEntry?.(null, null);
          }
        }
        if (pointerMoved) {
          applyOrbitDelta(dx, dy);
          velX = dx;
          velY = dy;
        }
        lastX = e.clientX;
        lastY = e.clientY;
        return;
      }

      const picked = pickSticker(e.clientX, e.clientY);
      const nextHref = picked?.href ?? null;
      renderer.domElement.style.cursor = nextHref ? 'pointer' : 'grab';
      if (nextHref !== hovered3dHref) {
        hovered3dHref = nextHref;
        propsRef.current.onHoverEntry?.(nextHref, picked?.face ?? null);
      }
    };

    const endPointer = (e: PointerEvent) => {
      if (!pointerDown || e.pointerId !== activePointerId) return;
      pointerDown = false;
      activePointerId = null;
      if (renderer.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId);
      }
      if (!pointerMoved) {
        const picked = pickSticker(e.clientX, e.clientY);
        if (picked?.href) propsRef.current.onSelectEntry?.(picked.href);
      } else {
        const front = nearestFaceFromQuat(cubeRoot.quaternion);
        if (front !== lastReportedManualFace) {
          lastReportedManualFace = front;
          propsRef.current.onManualFaceChange?.(front);
        }
      }
      renderer.domElement.style.cursor = hovered3dHref ? 'pointer' : 'grab';
    };

    const onPointerLeave = () => {
      if (!pointerDown && hovered3dHref) {
        hovered3dHref = null;
        propsRef.current.onHoverEntry?.(null, null);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!isTrackpadSwipe(e)) return;
      e.preventDefault();
      enterManualOrbit();
      applyOrbitDelta(-e.deltaX * 0.75, -e.deltaY * 0.75);
      const front = nearestFaceFromQuat(cubeRoot.quaternion);
      if (front !== lastReportedManualFace) {
        lastReportedManualFace = front;
        propsRef.current.onManualFaceChange?.(front);
      }
    };

    const canvas = renderer.domElement;
    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    let activeTurn: { move: LayerMove; pivot: THREE.Group; affected: THREE.Group[]; progress: number; duration: number } | null = null;

    const startNextTurn = () => {
      const next = moveQueueRef.current.shift();
      if (!next) return;
      const pivot = new THREE.Group();
      cubeRoot.add(pivot);
      const affected: THREE.Group[] = [];
      for (const cubie of cubies) {
        const coord = Math.round(cubie.position[next.axis] / spacing);
        if (coord === next.layer) {
          pivot.attach(cubie);
          affected.push(cubie);
        }
      }
      activeTurn = { move: next, pivot, affected, progress: 0, duration: prefersReducedMotion ? 0.08 : 0.2 };
    };

    const finishTurn = () => {
      if (!activeTurn) return;
      const { move, pivot, affected } = activeTurn;
      pivot.rotation[move.axis] = move.angle;
      pivot.updateMatrixWorld(true);
      for (const cubie of affected) {
        cubeRoot.attach(cubie);
        cubie.position.set(
          Math.round(cubie.position.x / spacing) * spacing,
          Math.round(cubie.position.y / spacing) * spacing,
          Math.round(cubie.position.z / spacing) * spacing,
        );
        const e = new THREE.Euler().setFromQuaternion(cubie.quaternion);
        cubie.quaternion.setFromEuler(new THREE.Euler(
          Math.round(e.x / (Math.PI / 2)) * (Math.PI / 2),
          Math.round(e.y / (Math.PI / 2)) * (Math.PI / 2),
          Math.round(e.z / (Math.PI / 2)) * (Math.PI / 2),
        ));
      }
      cubeRoot.remove(pivot);
      activeTurn = null;
    };

    let rafId = 0;
    let lastTime = performance.now();
    const guidedQuat = new THREE.Quaternion();
    const targetColor = new THREE.Color();
    const targetEmissive = new THREE.Color();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!prefersReducedMotion) {
        const phase = now * 0.0011;
        floatGroup.position.y = Math.sin(phase) * 0.036;
        const s = 1 - Math.sin(phase) * 0.03;
        shadowPlane.scale.set(s, s, 1);
      }

      if (!activeTurn && moveQueueRef.current.length > 0) {
        for (const s of stickers) {
          s.currentLift = 0;
          s.mesh.position.copy(s.basePosition);
        }
        startNextTurn();
      }
      if (activeTurn) {
        activeTurn.progress = Math.min(1, activeTurn.progress + dt / activeTurn.duration);
        const t = activeTurn.progress;
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        activeTurn.pivot.rotation[activeTurn.move.axis] = activeTurn.move.angle * eased;
        if (activeTurn.progress >= 1) finishTurn();
      }

      if (!pointerDown) {
        const ctrl = controlRef.current;
        if (ctrl.manual) {
          if (Math.abs(velX) > 0.02 || Math.abs(velY) > 0.02) {
            applyOrbitDelta(velX, velY);
            const decay = Math.pow(0.9, dt * 60);
            velX *= decay;
            velY *= decay;
            const front = nearestFaceFromQuat(cubeRoot.quaternion);
            if (front !== lastReportedManualFace) {
              lastReportedManualFace = front;
              propsRef.current.onManualFaceChange?.(front);
            }
          }
        } else {
          // Critically damped turntable spring on (pitch, yaw): C¹ continuous velocity,
          // deterministic 180° horizontal turn, zero twitch or overshoot.
          const desired = WCA_FACE_META[propsRef.current.targetFace].viewPose;
          if (prefersReducedMotion) {
            pitch = desired.x;
            yaw = desired.y;
            pitchVel = 0;
            yawVel = 0;
            ctrl.reblendProgress = 1;
            poseQuaternion(pitch, yaw, cubeRoot.quaternion);
          } else {
            if (ctrl.justExitedManual) {
              ctrl.justExitedManual = false;
              pitch = desired.x;
              yaw = desired.y;
              pitchVel = 0;
              yawVel = 0;
            } else {
              const nextPitch = smoothDampAngle(pitch, desired.x, pitchVel, 0.28, 340, dt);
              const nextYaw = smoothDampAngle(yaw, desired.y, yawVel, 0.28, 380, dt);
              pitch = nextPitch.value;
              pitchVel = nextPitch.velocity;
              yaw = nextYaw.value;
              yawVel = nextYaw.velocity;
            }
            poseQuaternion(pitch, yaw, guidedQuat);

            if (ctrl.reblendProgress < 1) {
              ctrl.reblendProgress = Math.min(1, ctrl.reblendProgress + dt / 0.36);
              const t = ctrl.reblendProgress;
              const smooth = t * t * (3 - 2 * t);
              cubeRoot.quaternion.copy(ctrl.reblendFrom).slerp(guidedQuat, smooth);
            } else {
              cubeRoot.quaternion.copy(guidedQuat);
            }
          }
        }
      }

      const { activeHref: currentHref, matchingHrefs: matches } = propsRef.current;
      const isSearching = matches !== null;
      const colorStep = prefersReducedMotion ? 1 : 1 - Math.exp(-11 * dt);
      const liftStep = prefersReducedMotion ? 1 : 1 - Math.exp(-13 * dt);

      if (!activeTurn && moveQueueRef.current.length === 0) {
        for (const s of stickers) {
          const isHovered = Boolean(currentHref && s.href === currentHref);
          const isMatch = Boolean(isSearching && s.href && matches.has(s.href));

          let desiredLift = 0;
          if (isHovered) desiredLift = 0.14;
          else if (isMatch) desiredLift = 0.055;

          s.currentLift += (desiredLift - s.currentLift) * liftStep;
          s.mesh.position.copy(s.basePosition).addScaledVector(s.normal, s.currentLift);

          if (s.isCenter) {
            targetColor.set(isSearching ? 0x6f6c68 : 0xffffff);
            s.material.color.lerp(targetColor, colorStep);
            s.material.emissiveIntensity += (0 - s.material.emissiveIntensity) * colorStep;
            continue;
          }

          if (isHovered) {
            targetColor.copy(s.baseColor).lerp(new THREE.Color(0xffffff), 0.16);
            targetEmissive.copy(s.baseColor);
            s.material.emissive.lerp(targetEmissive, colorStep);
            s.material.emissiveIntensity += (0.28 - s.material.emissiveIntensity) * colorStep;
          } else if (isSearching) {
            targetColor.copy(isMatch ? s.baseColor : s.dimColor);
            targetEmissive.copy(isMatch ? s.baseColor : new THREE.Color(0x000000));
            s.material.emissive.lerp(targetEmissive, colorStep);
            s.material.emissiveIntensity += ((isMatch ? 0.16 : 0) - s.material.emissiveIntensity) * colorStep;
          } else {
            targetColor.copy(s.href ? s.baseColor : s.idleColor);
            s.material.emissiveIntensity += (0 - s.material.emissiveIntensity) * colorStep;
          }
          s.material.color.lerp(targetColor, colorStep);
        }
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      mediaQuery.removeEventListener('change', syncThemeColors);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', endPointer);
      canvas.removeEventListener('pointercancel', endPointer);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('wheel', onWheel);
      cubieGeo.dispose();
      tileGeo.dispose();
      bodyMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envRT.dispose();
      for (const tex of centerTextures) tex.dispose();
      for (const s of stickers) s.material.dispose();
      renderer.dispose();
      if (canvas.parentElement === host) host.removeChild(canvas);
    };
  }, [faces]);

  return (
    <div
      ref={hostRef}
      className="dev-speedcube"
      role="img"
      aria-label={ariaLabel}
    />
  );
}
