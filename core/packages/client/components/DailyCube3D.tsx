'use client';

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import {
  analyzeAlignment,
  FACE_COLORS,
  FACES,
  getStickerIndex,
  moveFace,
  movePower,
  type FaceChar,
  type MoveId,
} from '@/lib/daily-cube-engine';
import './daily-cube-3d.css';

export interface DailyCube3DHandle {
  /** Animate a single turn visually; resolves when the turn animation settles. */
  animateMove: (move: MoveId, nextState: string, durationMs?: number) => Promise<void>;
  /** Smoothly recenter the camera view angle. */
  resetView: () => void;
  /** Trigger the 3D victory breathe-out & prism sparkle celebration. */
  triggerVictory: () => void;
}

interface DailyCube3DProps {
  cubeState: string;
  mode?: 'interactive' | 'preview';
  /** Highlight a hinted face gently on the cube. */
  hintFace?: FaceChar | null;
  /** Show the concentric 54-sticker Resonance Halo ring behind the cube. */
  showHalo?: boolean;
  /** Called when the user drags a face directly on the 3D cube. */
  onUserMove?: (move: MoveId) => void;
  /** Disable direct face turns (e.g. during replay or after solving). */
  locked?: boolean;
  className?: string;
  ariaLabel?: string;
}

const DEFAULT_ROT_X = 0.46;
const DEFAULT_ROT_Y = -0.62;

const WCA_HEX: Record<FaceChar, number> = {
  U: 0xf8fafc,
  D: 0xfacc15,
  F: 0x16a34a,
  B: 0x2563eb,
  R: 0xdc2626,
  L: 0xf97316,
};

interface StickerSlot {
  cubie: THREE.Group;
  mesh: THREE.Mesh;
  localNormal: THREE.Vector3;
  basePos: [number, number, number];
}

interface TurnSpec {
  axis: 'x' | 'y' | 'z';
  layer: number;
  angle: number; // radians
}

function getTurnSpec(move: MoveId): TurnSpec {
  const face = moveFace(move);
  const power = movePower(move);
  const steps = power === 3 ? -1 : power; // 1 = +90 CW, -1 = -90 CCW, 2 = 180
  const rad = (Math.PI / 2) * steps;
  switch (face) {
    case 'U': return { axis: 'y', layer: 1, angle: -rad };
    case 'D': return { axis: 'y', layer: -1, angle: rad };
    case 'R': return { axis: 'x', layer: 1, angle: -rad };
    case 'L': return { axis: 'x', layer: -1, angle: rad };
    case 'F': return { axis: 'z', layer: 1, angle: -rad };
    case 'B': return { axis: 'z', layer: -1, angle: rad };
  }
}

function createRoundedSquareShape(size: number, radius: number): THREE.Shape {
  const half = size / 2;
  const r = Math.min(radius, half * 0.45);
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
  return shape;
}

function createCubieGeometry(): THREE.BufferGeometry {
  const size = 0.85;
  const bevel = 0.05;
  const shape = createRoundedSquareShape(size, 0.11);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: size,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 6,
  });
  geom.center();
  return geom;
}

function createStickerGeometry(): THREE.BufferGeometry {
  const shape = createRoundedSquareShape(0.76, 0.11);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geom.center();
  return geom;
}

function createTurnFromDrag(
  cubiePos: [number, number, number],
  localNormal: THREE.Vector3,
  localDragAxis: THREE.Vector3,
  dragSign: 1 | -1,
): MoveId | null {
  // Cross product gives the rotation axis for right-hand rule around +angle.
  const rotAxis = new THREE.Vector3().crossVectors(
    localNormal,
    localDragAxis.clone().multiplyScalar(dragSign),
  );
  const ax = Math.round(rotAxis.x);
  const ay = Math.round(rotAxis.y);
  const az = Math.round(rotAxis.z);

  const [cx, cy, cz] = cubiePos;
  let face: FaceChar | null = null;
  let cwRightHandSign = 1; // sign of right-hand rotation around +axis for CW turn

  if (ax !== 0) {
    if (cx === 1) { face = 'R'; cwRightHandSign = -1; }
    else if (cx === -1) { face = 'L'; cwRightHandSign = 1; }
    else return null;
    const desiredSign = Math.sign(ax);
    return (desiredSign === cwRightHandSign ? face : `${face}'`) as MoveId;
  }
  if (ay !== 0) {
    if (cy === 1) { face = 'U'; cwRightHandSign = -1; }
    else if (cy === -1) { face = 'D'; cwRightHandSign = 1; }
    else return null;
    const desiredSign = Math.sign(ay);
    return (desiredSign === cwRightHandSign ? face : `${face}'`) as MoveId;
  }
  if (az !== 0) {
    if (cz === 1) { face = 'F'; cwRightHandSign = -1; }
    else if (cz === -1) { face = 'B'; cwRightHandSign = 1; }
    else return null;
    const desiredSign = Math.sign(az);
    return (desiredSign === cwRightHandSign ? face : `${face}'`) as MoveId;
  }
  return null;
}

/** Concentric 54-sticker Resonance Halo SVG rendered behind the 3D cube. */
function ResonanceHalo({ cubeState, compact }: { cubeState: string; compact: boolean }) {
  const alignment = useMemo(() => analyzeAlignment(cubeState), [cubeState]);
  const allSolved = alignment.solvedFaces === 6;

  // 6 face groups around 360 deg, 60 deg per face, 9 ticks per face.
  const radius = compact ? 92 : 168;
  const outerRadius = compact ? 98 : 178;
  const center = compact ? 110 : 200;
  const viewBox = compact ? '0 0 220 220' : '0 0 400 400';

  return (
    <svg
      className={`daily-halo${allSolved ? ' is-solved' : ''}`}
      viewBox={viewBox}
      aria-hidden="true"
    >
      {/* Subtle orbital reference circle */}
      <circle
        cx={center}
        cy={center}
        r={radius - (compact ? 7 : 12)}
        fill="none"
        className="daily-halo-track"
      />
      {FACES.map((face, fi) => {
        const groupStartDeg = -90 + fi * 60 + 5;
        const groupSpanDeg = 50;
        const faceDone = alignment.faceSolved[face];
        const color = FACE_COLORS[face];

        // Outer arc when a full face is aligned
        const startRad = (groupStartDeg * Math.PI) / 180;
        const endRad = ((groupStartDeg + groupSpanDeg) * Math.PI) / 180;
        const ax1 = center + outerRadius * Math.cos(startRad);
        const ay1 = center + outerRadius * Math.sin(startRad);
        const ax2 = center + outerRadius * Math.cos(endRad);
        const ay2 = center + outerRadius * Math.sin(endRad);

        return (
          <g key={face}>
            <path
              d={`M ${ax1.toFixed(2)} ${ay1.toFixed(2)} A ${outerRadius} ${outerRadius} 0 0 1 ${ax2.toFixed(2)} ${ay2.toFixed(2)}`}
              fill="none"
              stroke={color}
              strokeWidth={compact ? 2.2 : 2.8}
              strokeLinecap="round"
              className={`daily-halo-arc${faceDone ? ' is-lit' : ''}${face === 'U' ? ' is-white' : ''}`}
            />
            {Array.from({ length: 9 }, (_, si) => {
              const stickerIdx = fi * 9 + si;
              const solved = alignment.stickerSolved[stickerIdx];
              const deg = groupStartDeg + (si / 8) * groupSpanDeg;
              const rad = (deg * Math.PI) / 180;
              const inner = radius - (compact ? 4 : 6);
              const outer = radius + (solved ? (compact ? 4 : 7) : (compact ? 1.5 : 2.5));
              const x1 = center + inner * Math.cos(rad);
              const y1 = center + inner * Math.sin(rad);
              const x2 = center + outer * Math.cos(rad);
              const y2 = center + outer * Math.sin(rad);
              return (
                <line
                  key={si}
                  x1={x1.toFixed(2)}
                  y1={y1.toFixed(2)}
                  x2={x2.toFixed(2)}
                  y2={y2.toFixed(2)}
                  stroke={color}
                  strokeWidth={compact ? (solved ? 2.6 : 1.7) : (solved ? 3.6 : 2.2)}
                  strokeLinecap="round"
                  className={`daily-halo-tick${solved ? ' is-lit' : ''}${face === 'U' ? ' is-white' : ''}`}
                />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

const DailyCube3D = forwardRef<DailyCube3DHandle, DailyCube3DProps>(function DailyCube3D(
  {
    cubeState,
    mode = 'interactive',
    hintFace = null,
    showHalo = true,
    onUserMove,
    locked = false,
    className = '',
    ariaLabel,
  },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [diagram, setDiagram] = useState(false);

  const onUserMoveRef = useRef(onUserMove);
  onUserMoveRef.current = onUserMove;
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  const hintFaceRef = useRef(hintFace);
  hintFaceRef.current = hintFace;
  const stateRef = useRef(cubeState);
  stateRef.current = cubeState;

  // Track the state that active/queued move animations are heading toward so
  // React state updates triggered alongside animateMove() do not cancel turns.
  const scheduledStateRef = useRef<string | null>(null);

  // Bridge hooks exposed to Three.js lifecycle
  const engineRef = useRef<{
    paintState: (s: string) => void;
    animateMove: (move: MoveId, nextState: string, durationMs?: number) => Promise<void>;
    resetView: () => void;
    triggerVictory: () => void;
  } | null>(null);

  useImperativeHandle(ref, () => ({
    animateMove: (move, nextState, durationMs) => {
      scheduledStateRef.current = nextState;
      if (!engineRef.current) return Promise.resolve();
      return engineRef.current.animateMove(move, nextState, durationMs);
    },
    resetView: () => engineRef.current?.resetView(),
    triggerVictory: () => engineRef.current?.triggerVictory(),
  }), []);

  // Paint immediately only when cubeState jumps outside an active turn (stage switch / reset / archive).
  useEffect(() => {
    if (scheduledStateRef.current === cubeState) return;
    scheduledStateRef.current = null;
    engineRef.current?.paintState(cubeState);
  }, [cubeState]);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let renderer: THREE.WebGLRenderer;
    try {
      const attributes = { antialias: true, alpha: true, powerPreference: 'high-performance' } as const;
      const context = canvas.getContext('webgl2', attributes) as WebGL2RenderingContext | null;
      if (!context) {
        setDiagram(true);
        return;
      }
      renderer = new THREE.WebGLRenderer({ canvas, context, ...attributes });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0, mode === 'preview' ? 8.1 : 9.0);

    // Studio 3-point lighting for rich specular highlights in both light and dark modes
    const hemi = new THREE.HemisphereLight(0xfffaf3, 0x3b3530, 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(6, 9, 10);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.65);
    fillLight.position.set(-7, -3, 6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfde68a, 0.55);
    rimLight.position.set(-4, 7, -8);
    scene.add(rimLight);

    // Root rotation group (user orbit + gentle float)
    const rootGroup = new THREE.Group();
    rootGroup.rotation.set(DEFAULT_ROT_X, DEFAULT_ROT_Y, 0);
    scene.add(rootGroup);

    const cubeGroup = new THREE.Group();
    rootGroup.add(cubeGroup);

    const pivotGroup = new THREE.Group();
    cubeGroup.add(pivotGroup);

    // Shared geometries & materials
    const cubieGeom = createCubieGeometry();
    const stickerGeom = createStickerGeometry();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x17171a,
      roughness: 0.36,
      metalness: 0.12,
    });

    const faceMaterials: Record<FaceChar, THREE.MeshPhysicalMaterial> = {
      U: new THREE.MeshPhysicalMaterial({ color: WCA_HEX.U, roughness: 0.16, metalness: 0.02, clearcoat: 0.55, clearcoatRoughness: 0.12 }),
      D: new THREE.MeshPhysicalMaterial({ color: WCA_HEX.D, roughness: 0.16, metalness: 0.02, clearcoat: 0.55, clearcoatRoughness: 0.12 }),
      F: new THREE.MeshPhysicalMaterial({ color: WCA_HEX.F, roughness: 0.18, metalness: 0.02, clearcoat: 0.5, clearcoatRoughness: 0.14 }),
      B: new THREE.MeshPhysicalMaterial({ color: WCA_HEX.B, roughness: 0.18, metalness: 0.02, clearcoat: 0.5, clearcoatRoughness: 0.14 }),
      R: new THREE.MeshPhysicalMaterial({ color: WCA_HEX.R, roughness: 0.18, metalness: 0.02, clearcoat: 0.5, clearcoatRoughness: 0.14 }),
      L: new THREE.MeshPhysicalMaterial({ color: WCA_HEX.L, roughness: 0.18, metalness: 0.02, clearcoat: 0.5, clearcoatRoughness: 0.14 }),
    };

    // Subtle glowing hint ring plane that highlights a hinted face
    const hintRingGeom = new THREE.RingGeometry(1.52, 1.66, 4);
    const hintRingMat = new THREE.MeshBasicMaterial({
      color: 0xe07a57,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const hintRing = new THREE.Mesh(hintRingGeom, hintRingMat);
    hintRing.rotation.z = Math.PI / 4;
    cubeGroup.add(hintRing);

    // Build 27 cubies with recessed glossy stickers
    const SPACING = 0.995;
    const STICKER_OFFSET = 0.478;
    const cubies: Array<{ group: THREE.Group; basePos: [number, number, number] }> = [];
    const stickerSlots: StickerSlot[] = [];
    const stickerMeshes: THREE.Mesh[] = [];

    const faceDefs: Array<{
      axis: 'x' | 'y' | 'z';
      val: 1 | -1;
      normal: [number, number, number];
      rot: [number, number, number];
    }> = [
      { axis: 'y', val: 1, normal: [0, 1, 0], rot: [-Math.PI / 2, 0, 0] },
      { axis: 'y', val: -1, normal: [0, -1, 0], rot: [Math.PI / 2, 0, 0] },
      { axis: 'x', val: 1, normal: [1, 0, 0], rot: [0, Math.PI / 2, 0] },
      { axis: 'x', val: -1, normal: [-1, 0, 0], rot: [0, -Math.PI / 2, 0] },
      { axis: 'z', val: 1, normal: [0, 0, 1], rot: [0, 0, 0] },
      { axis: 'z', val: -1, normal: [0, 0, -1], rot: [0, Math.PI, 0] },
    ];

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const group = new THREE.Group();
          group.position.set(x * SPACING, y * SPACING, z * SPACING);
          const body = new THREE.Mesh(cubieGeom, bodyMat);
          group.add(body);

          const basePos: [number, number, number] = [x, y, z];
          for (const fd of faceDefs) {
            const coord = fd.axis === 'x' ? x : fd.axis === 'y' ? y : z;
            if (coord !== fd.val) continue;
            const sticker = new THREE.Mesh(stickerGeom, faceMaterials.U);
            sticker.position.set(
              fd.normal[0] * STICKER_OFFSET,
              fd.normal[1] * STICKER_OFFSET,
              fd.normal[2] * STICKER_OFFSET,
            );
            sticker.rotation.set(fd.rot[0], fd.rot[1], fd.rot[2]);
            sticker.userData = {
              basePos,
              localNormal: new THREE.Vector3(...fd.normal),
            };
            group.add(sticker);
            stickerSlots.push({
              cubie: group,
              mesh: sticker,
              localNormal: new THREE.Vector3(...fd.normal),
              basePos,
            });
            stickerMeshes.push(sticker);
          }

          cubeGroup.add(group);
          cubies.push({ group, basePos });
        }
      }
    }

    // 36 prism victory particles (hidden until victory)
    const particleGeom = new THREE.OctahedronGeometry(0.11, 0);
    interface PrismParticle {
      mesh: THREE.Mesh;
      mat: THREE.MeshPhysicalMaterial;
      vel: THREE.Vector3;
      rotVel: THREE.Vector3;
    }
    const particles: PrismParticle[] = [];
    const particleGroup = new THREE.Group();
    rootGroup.add(particleGroup);

    for (let i = 0; i < 36; i++) {
      const f = FACES[i % 6];
      const mat = new THREE.MeshPhysicalMaterial({
        color: WCA_HEX[f],
        roughness: 0.15,
        metalness: 0.1,
        transparent: true,
        opacity: 0,
      });
      const mesh = new THREE.Mesh(particleGeom, mat);
      mesh.visible = false;
      particleGroup.add(mesh);
      particles.push({
        mesh,
        mat,
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
      });
    }

    // Paint all 54 stickers directly from a canonical 54-char state string
    function paintState(state: string) {
      for (const slot of stickerSlots) {
        const [x, y, z] = slot.basePos;
        const idx = getStickerIndex(
          x,
          y,
          z,
          slot.localNormal.x,
          slot.localNormal.y,
          slot.localNormal.z,
        );
        if (idx >= 0 && idx < state.length) {
          const ch = state[idx] as FaceChar;
          if (faceMaterials[ch]) slot.mesh.material = faceMaterials[ch];
        }
      }
    }
    paintState(stateRef.current);

    // Turn animation state
    interface ActiveTurn {
      spec: TurnSpec;
      cubieSet: THREE.Group[];
      startTime: number;
      duration: number;
      nextState: string;
      resolve: () => void;
    }
    let activeTurn: ActiveTurn | null = null;
    const pendingTurns: Array<{
      move: MoveId;
      nextState: string;
      duration: number;
      resolve: () => void;
    }> = [];

    function finalizeActiveTurn() {
      if (!activeTurn) return;
      const done = activeTurn;
      activeTurn = null;
      // Detach cubies back to cubeGroup at exact canonical grid coordinates
      pivotGroup.rotation.set(0, 0, 0);
      for (const item of cubies) {
        if (item.group.parent !== cubeGroup) cubeGroup.add(item.group);
        item.group.position.set(
          item.basePos[0] * SPACING,
          item.basePos[1] * SPACING,
          item.basePos[2] * SPACING,
        );
        item.group.rotation.set(0, 0, 0);
      }
      paintState(done.nextState);
      done.resolve();
      pumpTurnQueue();
    }

    function pumpTurnQueue() {
      if (activeTurn || pendingTurns.length === 0) return;
      const next = pendingTurns.shift()!;
      if (reducedMotion.matches || next.duration <= 0) {
        paintState(next.nextState);
        next.resolve();
        pumpTurnQueue();
        return;
      }
      const spec = getTurnSpec(next.move);
      const slice: THREE.Group[] = [];
      pivotGroup.rotation.set(0, 0, 0);
      for (const item of cubies) {
        const coord = spec.axis === 'x' ? item.basePos[0] : spec.axis === 'y' ? item.basePos[1] : item.basePos[2];
        if (coord === spec.layer) {
          pivotGroup.add(item.group);
          slice.push(item.group);
        }
      }
      activeTurn = {
        spec,
        cubieSet: slice,
        startTime: performance.now(),
        duration: next.duration,
        nextState: next.nextState,
        resolve: next.resolve,
      };
    }

    function animateMove(move: MoveId, nextState: string, durationMs?: number): Promise<void> {
      const defaultDur = movePower(move) === 2 ? 235 : 175;
      return new Promise<void>(resolve => {
        pendingTurns.push({
          move,
          nextState,
          duration: durationMs ?? defaultDur,
          resolve,
        });
        pumpTurnQueue();
      });
    }

    // Orbit, view reset, and victory celebration state
    let rotX = DEFAULT_ROT_X;
    let rotY = DEFAULT_ROT_Y;
    let velX = 0;
    let velY = 0;
    let resettingView = false;
    let victoryStart: number | null = null;

    function resetView() {
      resettingView = true;
      velX = 0;
      velY = 0;
    }

    function triggerVictory() {
      if (reducedMotion.matches) return;
      victoryStart = performance.now();
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const theta = (i / particles.length) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 2.2 + Math.random() * 2.4;
        p.mesh.visible = true;
        p.mesh.position.set(0, 0, 0);
        p.mesh.scale.setScalar(0.8 + Math.random() * 0.6);
        p.vel.set(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed,
          Math.sin(phi) * Math.sin(theta) * speed,
        );
        p.rotVel.set(
          (Math.random() - 0.5) * 9,
          (Math.random() - 0.5) * 9,
          (Math.random() - 0.5) * 9,
        );
        p.mat.opacity = 1;
      }
    }

    engineRef.current = {
      paintState: (s: string) => {
        if (activeTurn) finalizeActiveTurn();
        pendingTurns.length = 0;
        paintState(s);
      },
      animateMove,
      resetView,
      triggerVictory,
    };

    // Pointer interaction: direct 3D sticker drag-to-turn + smooth background orbit
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerState:
      | null
      | {
          id: number;
          startX: number;
          startY: number;
          lastX: number;
          lastY: number;
          kind: 'orbit' | 'face';
          consumed: boolean;
          cubiePos?: [number, number, number];
          localNormal?: THREE.Vector3;
        } = null;

    function projectLocalDirToScreen(dir: THREE.Vector3): { x: number; y: number } {
      const origin = new THREE.Vector3(0, 0, 0);
      const tip = dir.clone();
      rootGroup.localToWorld(origin);
      rootGroup.localToWorld(tip);
      origin.project(camera);
      tip.project(camera);
      return {
        x: (tip.x - origin.x) * (host!.clientWidth / 2),
        y: -(tip.y - origin.y) * (host!.clientHeight / 2),
      };
    }

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const bounds = canvas.getBoundingClientRect();
      if (bounds.width <= 0 || bounds.height <= 0) return;
      canvas.setPointerCapture(event.pointerId);
      resettingView = false;
      velX = 0;
      velY = 0;

      if (mode === 'interactive' && !lockedRef.current && !activeTurn) {
        pointerNdc.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
        pointerNdc.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(stickerMeshes, false);
        if (hits.length > 0) {
          const hit = hits[0].object;
          const basePos = hit.userData.basePos as [number, number, number] | undefined;
          const localNormal = hit.userData.localNormal as THREE.Vector3 | undefined;
          if (basePos && localNormal) {
            pointerState = {
              id: event.pointerId,
              startX: event.clientX,
              startY: event.clientY,
              lastX: event.clientX,
              lastY: event.clientY,
              kind: 'face',
              consumed: false,
              cubiePos: basePos,
              localNormal,
            };
            return;
          }
        }
      }

      pointerState = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        kind: 'orbit',
        consumed: false,
      };
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!pointerState || pointerState.id !== event.pointerId) return;
      if (pointerState.consumed) return;

      const dx = event.clientX - pointerState.lastX;
      const dy = event.clientY - pointerState.lastY;
      pointerState.lastX = event.clientX;
      pointerState.lastY = event.clientY;

      if (pointerState.kind === 'face' && pointerState.cubiePos && pointerState.localNormal) {
        const totalDx = event.clientX - pointerState.startX;
        const totalDy = event.clientY - pointerState.startY;
        if (Math.hypot(totalDx, totalDy) < 18) return;

        // Build the two unit tangent axes orthogonal to localNormal
        const n = pointerState.localNormal;
        const candidates: THREE.Vector3[] = [];
        if (Math.abs(n.x) < 0.5) candidates.push(new THREE.Vector3(1, 0, 0));
        if (Math.abs(n.y) < 0.5) candidates.push(new THREE.Vector3(0, 1, 0));
        if (Math.abs(n.z) < 0.5) candidates.push(new THREE.Vector3(0, 0, 1));

        let bestAxis = candidates[0];
        let bestDot = 0;
        for (const axis of candidates) {
          const proj = projectLocalDirToScreen(axis);
          const len = Math.hypot(proj.x, proj.y);
          if (len < 0.001) continue;
          const dot = (totalDx * proj.x + totalDy * proj.y) / len;
          if (Math.abs(dot) > Math.abs(bestDot)) {
            bestDot = dot;
            bestAxis = axis;
          }
        }

        const dragSign: 1 | -1 = bestDot >= 0 ? 1 : -1;
        const move = createTurnFromDrag(pointerState.cubiePos, n, bestAxis, dragSign);
        if (move && onUserMoveRef.current) {
          pointerState.consumed = true;
          onUserMoveRef.current(move);
          return;
        }
        // Dragging across a middle slice gracefully becomes orbit
        pointerState.kind = 'orbit';
      }

      if (pointerState.kind === 'orbit') {
        const speed = 0.0092;
        rotY += dx * speed;
        rotX = Math.max(-1.25, Math.min(1.25, rotX + dy * speed));
        velY = dx * speed * 0.7;
        velX = dy * speed * 0.7;
      }
    };

    const onPointerUp = (event: PointerEvent) => {
      if (!pointerState || pointerState.id !== event.pointerId) return;
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      pointerState = null;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    // Resize observer for crisp HiDPI canvas sizing
    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w <= 0 || h <= 0) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    // Animation loop
    let rafId = 0;
    let lastNow = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      // Orbit inertia or serene preview auto-orbit
      if (!pointerState) {
        if (resettingView) {
          rotX += (DEFAULT_ROT_X - rotX) * Math.min(1, dt * 9);
          rotY += (DEFAULT_ROT_Y - rotY) * Math.min(1, dt * 9);
          if (Math.abs(DEFAULT_ROT_X - rotX) < 0.004 && Math.abs(DEFAULT_ROT_Y - rotY) < 0.004) {
            rotX = DEFAULT_ROT_X;
            rotY = DEFAULT_ROT_Y;
            resettingView = false;
          }
        } else {
          rotY += velY;
          rotX = Math.max(-1.25, Math.min(1.25, rotX + velX));
          velX *= Math.pow(0.04, dt);
          velY *= Math.pow(0.04, dt);
          if (mode === 'preview' && !reducedMotion.matches) {
            rotY += dt * 0.42;
            rotX = DEFAULT_ROT_X + Math.sin(now * 0.0009) * 0.14;
          }
        }
      }

      rootGroup.rotation.set(rotX, rotY, 0);
      // Gentle breathing float in space
      rootGroup.position.y = reducedMotion.matches
        ? 0
        : Math.sin(now * 0.0018) * (mode === 'preview' ? 0.07 : 0.055);

      // Update active layer turn
      if (activeTurn) {
        const rawT = Math.min(1, (now - activeTurn.startTime) / activeTurn.duration);
        // Snappy cubic ease-out with subtle magnetic latch
        const eased = 1 - Math.pow(1 - rawT, 3.2);
        const angle = activeTurn.spec.angle * eased;
        pivotGroup.rotation.set(
          activeTurn.spec.axis === 'x' ? angle : 0,
          activeTurn.spec.axis === 'y' ? angle : 0,
          activeTurn.spec.axis === 'z' ? angle : 0,
        );
        if (rawT >= 1) finalizeActiveTurn();
      }

      // Hint face glow ring
      const activeHint = hintFaceRef.current;
      if (activeHint && !activeTurn) {
        const pulse = 0.55 + 0.35 * Math.sin(now * 0.007);
        hintRingMat.opacity = pulse;
        hintRingMat.color.setHex(WCA_HEX[activeHint] === 0xf8fafc ? 0xe07a57 : WCA_HEX[activeHint]);
        const offset = 1.56;
        switch (activeHint) {
          case 'U': hintRing.position.set(0, offset, 0); hintRing.rotation.set(-Math.PI / 2, 0, Math.PI / 4); break;
          case 'D': hintRing.position.set(0, -offset, 0); hintRing.rotation.set(Math.PI / 2, 0, Math.PI / 4); break;
          case 'R': hintRing.position.set(offset, 0, 0); hintRing.rotation.set(0, Math.PI / 2, Math.PI / 4); break;
          case 'L': hintRing.position.set(-offset, 0, 0); hintRing.rotation.set(0, -Math.PI / 2, Math.PI / 4); break;
          case 'F': hintRing.position.set(0, 0, offset); hintRing.rotation.set(0, 0, Math.PI / 4); break;
          case 'B': hintRing.position.set(0, 0, -offset); hintRing.rotation.set(0, Math.PI, Math.PI / 4); break;
        }
      } else {
        hintRingMat.opacity = 0;
      }

      // Victory breathe-out & prism particle burst
      if (victoryStart !== null) {
        const elapsed = (now - victoryStart) / 1000;
        const breatheDur = 0.9;
        if (!activeTurn && elapsed <= breatheDur) {
          const p = elapsed / breatheDur;
          const expand = Math.sin(p * Math.PI) * 0.19;
          for (const item of cubies) {
            item.group.position.set(
              item.basePos[0] * (SPACING + expand),
              item.basePos[1] * (SPACING + expand),
              item.basePos[2] * (SPACING + expand),
            );
          }
          rotY += dt * 1.45 * (1 - p);
        } else if (!activeTurn) {
          for (const item of cubies) {
            item.group.position.set(
              item.basePos[0] * SPACING,
              item.basePos[1] * SPACING,
              item.basePos[2] * SPACING,
            );
          }
        }

        const particleDur = 1.35;
        if (elapsed <= particleDur) {
          const fade = Math.max(0, 1 - elapsed / particleDur);
          for (const p of particles) {
            p.mesh.position.addScaledVector(p.vel, dt);
            p.vel.multiplyScalar(Math.pow(0.18, dt));
            p.mesh.rotation.x += p.rotVel.x * dt;
            p.mesh.rotation.y += p.rotVel.y * dt;
            p.mesh.rotation.z += p.rotVel.z * dt;
            p.mat.opacity = fade * fade;
          }
        } else {
          for (const p of particles) p.mesh.visible = false;
          victoryStart = null;
        }
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      engineRef.current = null;
      cubieGeom.dispose();
      stickerGeom.dispose();
      hintRingGeom.dispose();
      hintRingMat.dispose();
      particleGeom.dispose();
      bodyMat.dispose();
      Object.values(faceMaterials).forEach(m => m.dispose());
      particles.forEach(p => p.mat.dispose());
      renderer.dispose();
    };
  }, [mode]);

  return (
    <div
      ref={hostRef}
      className={`daily-cube-viewport daily-cube-viewport--${mode}${className ? ` ${className}` : ''}`}
    >
      {showHalo && <ResonanceHalo cubeState={cubeState} compact={mode === 'preview'} />}
      {diagram ? (
        <svg viewBox="-1 -2 14 13" role="img" aria-label={ariaLabel} className="daily-cube-canvas" style={{ cursor: 'default' }}>
          {/* Face order follows the daily engine's URFDLB state. */}
          {[[3, 0], [6, 3], [3, 3], [3, 6], [0, 3], [9, 3]].map(([x, y], i) => (
            <g key={FACES[i]} transform={`translate(${x} ${y})`}>
              {Array.from(cubeState.slice(i * 9, i * 9 + 9), (face, j) => (
                <rect key={j} x={j % 3} y={Math.floor(j / 3)} width=".94" height=".94" rx=".12" fill={FACE_COLORS[face as FaceChar]} />
              ))}
            </g>
          ))}
        </svg>
      ) : <canvas
        ref={canvasRef}
        className="daily-cube-canvas"
        role="img"
        aria-label={ariaLabel}
      />}
    </div>
  );
});

export default DailyCube3D;
