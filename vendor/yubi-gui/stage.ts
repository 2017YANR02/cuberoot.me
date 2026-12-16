import * as THREE from 'three';
import { readJSON } from './core.ts';
import { presentX } from './assets/x_presentation.ts';
import { Viewer } from './shared/viewer_base.ts';
import { SIDES, errorMessage, type Side, type Route, type Turn, type FrameSegment } from './types.ts';
import type { Clip, CubiePose, Homes, PosePlayer, Skeleton } from './motion-types.ts';
import type { Motion } from './natural_motion.ts';
type Manifest = { entries: { file: string; sha256: string }[] };
type CubeEvent = FrameSegment & { owner: Turn; members?: Set<number> };
import * as runtime from './product/runtime.mts';
import { makeHand } from './hand_skin.ts';
import { loadNaturalMotion, withNaturalMotion, handoffFraction } from './natural_motion.ts';
import { productCube, segmentFraction, rotationStages } from './product_cube.ts';
import { loadCubeModel, createCubeMeshes } from './cube_model.ts';
import { loadHandModel, createHandGeometry } from './assets/hand_model.ts';
import { advancePose } from './shared/cube_pose.ts';
const { segmentPose } = productCube(THREE);
import { createProductPlayer } from './product_player.ts';
const cache = new Map<string, Promise<unknown>>();
const json = async <T>(url: string): Promise<T> => {
  if (!cache.has(url))
    cache.set(
      url,
      fetch(url)
        .then(async (r) => {
          if (!r.ok) throw Error(`製品データ読込失敗: ${url}`);
          return readJSON(r, url);
        })
        .catch((e) => {
          cache.delete(url);
          throw e;
        })
    );
  return cache.get(url) as Promise<T>;
};
const clipURL = (file: string) => {
  if (!/^hand_library\/product\/dist\/clips\/[a-f0-9]+\.json$/.test(file))
    throw Error('製品クリップのパスが不正です');
  return '/product/dist/' + file.split('/dist/')[1];
};
const verifiedClips = new Map<string, Promise<Clip>>();
async function loadClip(
  file: string,
  manifest: Manifest,
  bindings: Route['pose_bindings'],
  hashes: Route['clip_hashes']
): Promise<Clip> {
  const entry =
    manifest.entries.find((e) => 'hand_library/product/dist/' + e.file === file) ||
    (!Array.isArray(hashes) && hashes?.[file] ? { sha256: hashes[file] } : null) ||
    Object.values(bindings || {}).find((b) => b.file === file && b.sha256);
  if (!entry) throw Error('製品 manifest に動作がありません: ' + file);
  const key = file + ':' + entry.sha256;
  if (!verifiedClips.has(key))
    verifiedClips.set(
      key,
      (async () => {
        const response = await fetch(clipURL(file) + '?v=' + entry.sha256);
        if (!response.ok) throw Error('製品クリップの読込に失敗しました');
        const bytes = await response.arrayBuffer(),
          hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (x) =>
            x.toString(16).padStart(2, '0')
          ).join('');
        if (hash !== entry.sha256) throw Error('製品クリップの SHA-256 が一致しません');
        try {
          return JSON.parse(new TextDecoder().decode(bytes));
        } catch (error) {
          throw Error(`${clipURL(file)}: ${errorMessage(error)}`);
        }
      })().catch((error) => {
        verifiedClips.delete(key);
        throw error;
      })
    );
  return verifiedClips.get(key)!;
}
let rigPromise: Promise<{ hash: string; rig: Skeleton }> | null = null;
function loadRig() {
  return (rigPromise ??= (async () => {
    const response = await fetch('/product/dist/skeleton.json?v=2');
    if (!response.ok) throw Error('製品データ読込失敗: skeleton.json');
    const bytes = await response.arrayBuffer();
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (v) =>
      v.toString(16).padStart(2, '0')
    ).join('');
    return { hash, rig: JSON.parse(new TextDecoder().decode(bytes)) };
  })().catch((e) => {
    rigPromise = null;
    throw e;
  }));
}
export class ScheduleStage extends Viewer {
  private product!: Manifest;
  private homes!: Homes;
  private naturalMotion!: Motion;
  private rigs: Partial<Record<Side, ReturnType<typeof makeHand>>> = {};
  private cubeGeneration = 0;
  private clips: Record<string, Clip> = {};
  private player?: PosePlayer;
  private initialCube?: CubiePose[];
  private events: Turn[] = [];
  private cubeEvents: CubeEvent[] = [];
  cubeStyle = 'stickered';
  skeleton!: Skeleton;
  center!: number[];
  route?: Route;
  async initialize() {
    // Softer key light keeps the yellow face from washing out.
    for (const light of this.scene.children) {
      if (light instanceof THREE.HemisphereLight) light.intensity = 2.0;
      else if (light instanceof THREE.DirectionalLight) light.intensity = light.position.y > 0 ? 2.2 : 0.85;
    }
    this.rotationCaption = document.createElement('div');
    this.rotationCaption.className = 'rotation-caption';
    this.rotationCaption.style.cssText =
      'position:absolute;bottom:8px;left:8px;right:8px;z-index:3;padding:6px 9px;border-radius:5px;background:#172430dc;color:white;font-size:12px;pointer-events:none';
    this.element.appendChild(this.rotationCaption);
    const [product, { rig, hash }, homes, model, motion] = await Promise.all([
      json<Manifest>('/product/dist/manifest.json'),
      loadRig(),
      json<Homes>('/product/dist/homes.json'),
      loadHandModel(),
      loadNaturalMotion(),
    ]);
    if (hash !== model.skeleton_sha256) throw Error('表示メッシュと製品骨格の版が一致しません');
    this.product = product;
    this.skeleton = rig;
    this.homes = homes;
    this.naturalMotion = motion;
    const texture = await new THREE.TextureLoader().loadAsync('/assets/hand_skin.webp?v=3');
    texture.colorSpace = THREE.SRGBColorSpace;
    this.initializationResources?.add(texture);
    if (this.disposed) throw Error('3D viewer is disposed');
    const geometry = createHandGeometry(THREE, model);
    this.initializationResources?.add(geometry);
    this.hands = {};
    this.rigs = {};
    for (const h of SIDES) {
      const hand = makeHand(geometry, texture, rig, h);
      this.scene.add(hand.mesh);
      this.hands[h] = hand.mesh;
      this.rigs[h] = hand;
    }
    const cs = this.skeleton.coordinate_system;
    this.center = cs.center;
    this.pitch = [cs.half_extent[0], cs.half_extent[2], cs.half_extent[1]].map((v) => v / 1.5);
    this.cubies = [];
    await this.setCubeStyle(this.cubeStyle || 'stickered');
    this.scene.background = new THREE.Color('#657480');
    this.view('right');
  }
  async setCubeStyle(style: string) {
    this.cubeStyle = style;
    if (!this.pitch) return;
    const token = (this.cubeGeneration || 0) + 1;
    this.cubeGeneration = token;
    const asset = await loadCubeModel(style);
    if (token !== this.cubeGeneration || this.disposed) return;
    const next = createCubeMeshes(THREE, asset, this.pitch),
      materials = new Set<THREE.Material>();
    for (const c of [...(this.cubies || []), ...(this.cubies?.statics || [])]) {
      this.scene.remove(c.obj);
      c.obj.geometry.dispose();
      for (const m of c.obj.material) materials.add(m);
    }
    for (const m of materials) m.dispose();
    this.cubies = next;
    for (const c of [...next, ...next.statics]) this.scene.add(c.obj);
    this.draw(this.time || 0);
  }
  async load(route: Route) {
    const generation = (this.generation || 0) + 1;
    this.generation = generation;
    this.playing = false;
    await this.ensureReady();
    if (this.disposed) return;
    if (!route.pose_bindings || !route.moves.every((m) => m.cube_segments))
      throw Error('この旧スケジュールには製品姿勢の接続情報がありません。「探索」で更新してください。');
    route = await presentX(route);
    const files = new Set(
      [
        ...Object.values(route.lanes)
          .flat()
          .map((e) => e.clip),
        ...Object.values(route.pose_bindings)
          .filter((b) => b.kind === 'clip')
          .map((b) => b.file),
      ].filter((file): file is string => !!file)
    );
    const clips = Object.fromEntries(
      await Promise.all(
        [...files].map(
          async (file) =>
            [file, await loadClip(file, this.product, route.pose_bindings, route.clip_hashes)] as const
        )
      )
    );
    if (generation !== this.generation || this.disposed) return;
    this.route = route;
    this.clips = clips;
    this.player = withNaturalMotion(
      createProductPlayer(runtime, route, this.homes, clips),
      route,
      this.naturalMotion
    );
    this.events = route.moves;
    this.cubeEvents = route.moves.flatMap((m) => m.cube_segments.map((s) => ({ ...s, owner: m })));
    this.initialCube = this.cubies.map((c) => ({ pos: [...c.origin], q: new THREE.Quaternion() }));
    /* Recon：スクランブルを解いた状態から始める（route.scramble_setup の記号を順に当てる）。
       それ以外は従来どおり、全部の回転を逆に当てて「終わりが揃った状態」から逆算する。 */
    if (Array.isArray(route.scramble_setup) && route.scramble_setup.length) {
      for (const move of route.scramble_setup) this.initialCube = advancePose(this.initialCube, move);
    } else
      for (const s of [...this.cubeEvents].reverse()) this.initialCube = segmentPose(this.initialCube, s, -1);
    // Membership is calculated in discrete cube states, never by rounding a partly turned layer.
    let full = this.initialCube;
    for (const s of this.cubeEvents) {
      const axis = 'xyz'.indexOf(s.axis);
      s.members = new Set(
        full.map((v, i) => (s.layers.includes(Math.round(v.pos[axis])) ? i : -1)).filter((i) => i >= 0)
      );
      full = segmentPose(full, s, 1, s.members);
    }
    this.duration = Math.max(
      route.t_end,
      this.player.motionEnd || 0,
      ...Object.values(route.lanes)
        .flat()
        .map((e) => e.end)
    );
    this.time = route.playback_start || 0;
    this.onStatus('製品クリップ＋指別の戻し ／ xyzはキューブ状態にも反映');
    this.draw(this.time);
  }
  drawHand(hand: Side, time: number) {
    this.rigs[hand]!.update(this.player!.at(hand, time).pose);
  }
  draw(time: number) {
    this.needsRender = true;
    if (!this.player || !this.initialCube) return;
    for (const hand of SIDES) this.drawHand(hand, time);
    let state = this.initialCube.map((s) => ({ pos: [...s.pos], q: s.q.clone() }));
    for (const segment of this.cubeEvents) {
      let start = segment.start;
      const m = segment.owner,
        clip = m.clip ? this.clips[m.clip] : undefined;
      // Simple clips include authored preparation. Compound segments already carry source timings.
      if (m.cube_segments.length === 1 && clip?.drive_start && !clip.components?.length)
        start = m.start + ((m.end - m.start) * clip.drive_start) / clip.duration;
      // A finished component can follow a partial parallel component in storage order.
      // Snapping here would deform that already partially rotated layer.
      let fraction = segmentFraction(segment, time, start);
      if (m.presentation === 'authored_x_wrists') fraction = fraction * fraction * (3 - 2 * fraction);
      if (m.execution === 'manual_both_wrists') fraction = handoffFraction(m, fraction);
      if (fraction) state = segmentPose(state, segment, fraction, segment.members, false);
    }
    for (let i = 0; i < this.cubies.length; i++) {
      this.cubies[i].obj.position.fromArray(state[i].pos.map((v, j) => v * this.pitch[j]));
      this.cubies[i].obj.quaternion.copy(state[i].q);
    }
    const current = this.events.filter((e) => e.start <= time).at(-1) || this.events[0];
    const phases = rotationStages(current.cube_segments);
    const caption = this.rotationCaption!;
    caption.replaceChildren();
    caption.append(document.createTextNode(`${current.move}：`));
    phases.forEach((p, i) => {
      if (i) caption.append(document.createTextNode(' → '));
      const span = document.createElement('span');
      span.textContent = p.moves.join(' ＋ ');
      if (p.start <= time && time < p.end)
        span.style.cssText = 'color:#ffdf76;font-weight:bold;text-decoration:underline';
      caption.append(span);
    });
    this.onTime({ time, duration: this.duration, index: current.i });
  }
  view(name: string) {
    const positions: Record<string, [number, number, number]> = {
      front: [0.02, 1.1, 3.6],
      right: [1.35, 1.05, 3.4],
      left: [-1.35, 1.05, 3.4],
      top: [0.02, 3.8, 0.6],
    };
    this.camera.position.set(...(positions[name] || positions.right));
    this.controls.target.set(0, 0, 0);
    this.controls.minDistance = 1.3;
    this.controls.maxDistance = 9;
    this.controls.update();
  }
}
