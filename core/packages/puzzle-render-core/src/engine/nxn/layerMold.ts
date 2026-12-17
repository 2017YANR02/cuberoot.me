import { type BufferGeometry, Matrix4, Quaternion, Vector3 } from 'three';
import type { HardwarePalette } from './hardwareMold';
import { factoryDegrees, hasInnerRail, type FactoryHardware } from '../turnFeel';
import { Mold, PAD, POM, X, Y, speedDimensions, turn } from './speedMold';
import { boardPalette, EC, smartCore } from './smartCore';
import { openChannels } from './layerCharge';
import { layerOutline } from './layerOutlines';

// The same substrate can carry different finishes on a positioning cup,
// its lid and the metal disc. IDs here are local to the layer moulds.
export const LC = {
  body: 170, hub: 171, nut: 172, seam: 173, socket: 174, rim: 175, steel: 176,
  glass: 177, pole: 178, ink: 179, cap: 180, cam: 181, second: 182, post: 183,
  shell: 184, violet: 185, blue: 186, green: 187, frost: 188,
  red: 189, brass: 190, absBlack: 191, orange: 192,
  sleeveRed: 193, sleeveBlue: 194, sleeveGreen: 195, sleeveYellow: 196, sleeveOrange: 197,
  iron: 198, enamelRed: 199, enamelBlue: 200, enamelGreen: 201, enamelOrange: 202, enamelYellow: 203,
  solarPad: 204,
} as const;

export const hasSolarWeb = (hw?: FactoryHardware) => hw?.id === '444-solar-s4m' && hw.edition === 'black';
export const warriorShell = (hw: FactoryHardware) => hw.id === '222-warrior' && hw.surface?.form === 'split';

function blackInside(hw: FactoryHardware) {
  const frame = hw.surface?.frame;
  if (frame !== undefined) return Math.max(frame >> 16, frame >> 8 & 255, frame & 255) < 64;
  return hw.edition.startsWith('black') || hw.id === '222-warrior';
}

export function layerPalette(hw: FactoryHardware): HardwarePalette {
  const { id, brand, edition, surface } = hw;
  const dark = blackInside(hw);
  const gan = brand === 'GAN', moyu = brand === 'MoYu';
  const clearSleeve = id === '444-gan460-v2' || id === '555-gan562-m';
  const qiyi = brand === 'QiYi' || brand === 'X-Man Design';
  const beta = id === '222-mgc2-beta';
  const primary = surface?.frame ?? (dark ? 0x17191c : gan ? 0xf8f6ee : moyu ? 0xfff4d9 : 0xf5f0de);
  const white = 0xf5f5ef;
  const hub = surface?.core ?? (id.includes('-solar') ? 0x808ece : id.endsWith('-warrior') ? 0x9bcc12
    : gan ? 0xeeedf0 : brand === 'YJ' && !beta && id !== '444-pocket' ? 0x2a9da5 : primary);
  const accent = beta ? edition === 'core-uv' ? 0x5fe522 : 0xff641d
    : id === '666-shadow-v3' ? 0xffd822
      : qiyi ? 0xb2de0b : gan ? id === '555-gan562-m' ? 0xd1372f : 0x2580cf
      : moyu ? 0xffecbd : brand === 'VIN' ? 0x52bddf : 0x629cdc;
  return {
    ...(hw.smart ? boardPalette : {}),
    // The frosted contact skin and solid internal ribs are separate.
    [LC.body]: [primary, 'plastic'],
    [LC.solarPad]: [primary, 'plastic'],
    [LC.hub]: [hub, surface?.coreClear ? 'clear' : 'plastic'],
    [LC.nut]: [accent, 'plastic'], [LC.seam]: [0x343439, 'rubber'],
    [LC.socket]: [gan ? 0xe7e9eb : primary, 'plastic'],
    [LC.rim]: clearSleeve ? [id === '555-gan562-m' ? 0x117f9e : 0x99acba, 'clear']
      : [id === '222-tengyun-plus' ? 0x2281d2 : gan ? 0x325da7 : accent, 'plastic'],
    [LC.steel]: [0xb0b1b6, 'metal'], [LC.glass]: [0xe7eff7, 'clear'],
    [LC.pole]: [0xc9c5be, 'metal'], [LC.ink]: [0x2a3036, 'ink'],
    [LC.cap]: [white, 'plastic'], [LC.cam]: [accent, beta ? 'clear' : 'plastic'],
    [LC.second]: clearSleeve ? [id === '555-gan562-m' ? 0xde4616 : 0xc5312d, 'clear']
      : [gan ? 0xe4452a : dark ? 0x272932 : primary, 'plastic'],
    [LC.post]: [dark ? 0x101114 : gan ? 0xc9c9ce : 0xcac4b5, 'plastic'],
    [LC.shell]: [surface?.frame ?? (moyu ? 0xfff6db : 0xecebf1), 'clear'],
    [LC.violet]: [0x912dde, 'clear'], [LC.blue]: [0x2aabf3, 'clear'],
    [LC.green]: [0x58cc67, 'clear'], [LC.frost]: [0xf2f5f8, 'clear'],
    [LC.red]: [0xbf1625, 'clear'], [LC.brass]: [0xc7913a, 'metal'],
    [LC.absBlack]: [0x17191c, 'plastic'], [LC.orange]: [0xff6f13, 'plastic'],
    [LC.sleeveRed]: [0xc72727, 'plastic'], [LC.sleeveBlue]: [id === '222-stellar' ? 0x618696 : 0x2359b5, 'plastic'],
    [LC.sleeveGreen]: [0x26b64d, 'plastic'], [LC.sleeveYellow]: [id === '555-hong' ? 0xf4f51b : 0xe1dd26, 'plastic'],
    [LC.sleeveOrange]: [0xf2701b, 'plastic'],
    [LC.iron]: [0x202026, 'metal'], [LC.enamelRed]: [0xb61a22, 'metal'],
    [LC.enamelBlue]: [0x163994, 'metal'], [LC.enamelGreen]: [0x0e8c38, 'metal'],
    [LC.enamelOrange]: [0xea640d, 'metal'], [LC.enamelYellow]: [0xf2d52d, 'metal'],
  };
}

type Drive = 'travel' | 'tension' | 'magnet' | 'slider' | 'selector' | 'screw' | 'coil' | 'washer' | 'nut';
type Actuator = {
  start: number; end: number; drive: Drive; axis: Vector3;
  z0: number; z1: number;
};
type Pose = (settings: FactoryHardware) => void;
type PadPoint = { p: Vector3; n: Vector3; light: number; ink: number };
const motion = new WeakMap<BufferGeometry, Pose>();
export function layerMechanism(geometry: BufferGeometry) {
  return motion.get(geometry);
}

const radians = Math.PI / 180;
// A cam runs continuously through its last detent into the first. Keep
// unwrapped angles for the dial, but close the axial rise over that step.
function rise(step: number, stops = 0) {
  if (stops < 2) return 0;
  const t = ((step - 1) % stops + stops) % stops;
  return Math.min(t / (stops - 1), stops - t) - .5;
}

// Record vertex ranges while a mechanism is moulded. This keeps adjustment
// separate from part colour and leaves the large shell buffers untouched.
export class LayerMold extends Mold {
  /** Axis of a yellow corner on the charging face of the WeiPo V5 AI. */
  chargeAxis?: number;
  private count = 0;
  private readonly drives: Actuator[] = [];
  private readonly pads = new Map<number, PadPoint>();
  private frame?: Matrix4;
  private inSmartHub = false;
  readonly magnetic: boolean;
  readonly core: boolean;
  readonly innerTrack: boolean;
  readonly gan: boolean;
  readonly dark: boolean;
  readonly painted: boolean;
  readonly coloredFeet: boolean;
  readonly scale: number;
  readonly cut: number;
  readonly plateDepth: number;
  constructor(readonly hw: FactoryHardware, readonly order: 2 | 4 | 5 | 6 | 7,
              readonly kind: string, readonly anchor = false) {
    super();
    this.magnetic = hw.mechanism !== 'plain' && hw.mechanism !== 'unknown';
    this.core = hw.mechanism.includes('core') || hw.mechanism.includes('repelling');
    // The extra 48 (4/5/6) or 72 (6/7) are on stems and hidden guides.
    // A ball core alone adds just 16 to the outer magnetic circuit.
    this.innerTrack = this.magnetic && hasInnerRail(hw);
    this.gan = hw.brand === 'GAN';
    this.dark = blackInside(hw);
    // A coloured shell can still clip onto a separate natural sliding
    // shoe. The even-layer cages and Pocket 7 use a distinct injection.
    // The SMC has coloured sliding centres behind the centre caps. Its
    // fixed post, corners and wings use a separate natural-colour mould.
    this.painted = (hw.surface?.form === 'split' && order >= 4 && kind !== 'guide' && kind !== 'core')
      || (hw.id === '777-smc' && kind === 'center');
    this.coloredFeet = this.painted && ((order % 2 === 1 && hw.id !== '777-pocket')
      || (order === 6 && hw.id !== '666-mgc6' && hw.id !== '666-aoshi-v4'
        && !(hw.id === '666-qiyi-m-pro' && kind === 'center'))
      || (hw.id === '444-solar' && hw.edition === 'matte') || (hw.id === '444-aosu-v7' && kind === 'center')
      || (hw.id === '444-mosheng' && (this.magnetic || kind === 'center')));
    const width = speedDimensions[this.order].half * 2;
    this.cut = layerOutline(hw)?.cut ?? speedDimensions[order].cut;
    this.scale = width / (hw.mm || width);
    // The cap rim meets the supporting cup very near the flat face on
    // the GAN460 V2 and 562. Fit the exposed lip from the teardowns.
    // Wall thickness below the clips is not specified by the factories.
    const depth = order === 2 ? this.gan ? 1.82 : hw.id === '222-mgc2-beta' ? 1.38 : 1.62
      : hasSolarWeb(hw) ? 1.15 : this.gan ? 1.21 : order === 7 ? 1.11 : 1.47;
    this.plateDepth = hw.surface?.form === 'tile' || warriorShell(hw) ? depth * this.scale : speedDimensions[order].cap;
  }

  // Keep the common Hall boards, battery and transparent spindle assembly.
  // GAN specifies a 21 mm ball. The shortened stems stop inside the 2x2
  // travel nuts. The precise board traces are not shown in the teardown.
  smartHub() {
    this.inSmartHub = true;
    smartCore(this, this.gan ? 'xmd' : 'moyu', this.core);
    this.inSmartHub = false;
    if (this.gan) {
      // The wireless 251 uses Hall packages rather than brushed encoders.
      // The induction winding is fitted inside the polar board.
      for (let i = 0; i < 6; ++i) {
        const r = 3.71 + .24 * i;
        turn(this, Y, EC.gold, [[-6.24, r], [-6.34, r], [-6.36, r + .16], [-6.23, r + .16]], 28);
      }
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
        const pole = new Vector3(x, y, z).normalize();
        if (x < 0 && y < 0 && z < 0) {
          // The post at the keyed corner replaces the eighth magnet.
          turn(this, pole, EC.lens, [[8.14, 1.88], [10.52, 1.88], [11.41, 1.53],
            [11.41, .94], [8.97, .94]], 20);
          continue;
        }
        turn(this, pole, EC.lens, [[7.57, 2.1], [10.29, 2.01], [10.62, 1.74], [10.62, 1.38]], 20);
        turn(this, pole, EC.nickel, [[8.43, 1.39], [10.62, 1.36], [10.7, 1.23], [10.7, 0]], 20);
      }
    }
  }

  // The dial decals, coils and cross recess are modelled once along Z.
  along(axis: Vector3, build: () => void, origin?: Vector3, right?: Vector3) {
    const prior = this.frame;
    const tangent = right ?? (Math.abs(axis.y) > .96 ? X : Y.clone().cross(axis).normalize());
    this.frame = new Matrix4().makeBasis(tangent, axis.clone().cross(tangent), axis);
    if (origin) this.frame.setPosition(origin);
    if (prior) this.frame.premultiply(prior);
    build();
    this.frame = prior;
  }

  moving(drive: Drive, axis: Vector3, build: () => void, z0 = 0, z1 = 0) {
    const start = this.count;
    build();
    const n = this.frame ? axis.clone().transformDirection(this.frame) : axis;
    if (this.count > start) this.drives.push({ start, end: this.count, drive, axis: n, z0, z1 });
  }

  override vertex(p: Vector3, n: Vector3, id: number, light: number, rimDistance = 0) {
    if (this.inSmartHub) {
      const r = this.gan ? 10.5 : 9.78;
      // The blue WeiPo socket has a recessed cross. Leave its full depth
      // free above the key. On the GAN the coloured axle is visible.
      const end = this.gan ? 19.07 : 18.24;
      p = p.clone().multiplyScalar(r / (this.gan ? 20.5 * 28 / 55.5 : 9.78));
      for (let k = 0; k < 3; ++k) {
        const v = p.getComponent(k);
        if (Math.abs(v) > r) p.setComponent(k, Math.sign(v) * (r + (Math.abs(v) - r) * (end - r) / (r * 1.58)));
      }
    }
    if (this.painted && (id === PAD || (id === POM && this.coloredFeet))) {
      id = this.kind === 'center' ? 2 : this.kind === 'corner' && p.y >= Math.max(p.x, p.z) ? 1 : p.x > p.z ? 0 : 2;
      if (this.kind !== 'center') this.pads.set(this.count, { p: p.clone(), n: n.clone(), light, ink: id });
      rimDistance = 2;
    }
    if (id === POM || id === PAD) id = LC.body;
    this.count++;
    return this.frame
      ? super.vertex(p.clone().applyMatrix4(this.frame), n.clone().transformDirection(this.frame), id, light, rimDistance)
      : super.vertex(p, n, id, light, rimDistance);
  }

  // A real injection seam has no gradient. Split the few triangles spanning
  // the diagonal, then duplicate the seam vertices with each mould's pigment.
  override triangle(a: number, b: number, c: number) {
    const A = this.pads.get(a);
    if (!A) return super.triangle(a, b, c);
    const B = this.pads.get(b), C = this.pads.get(c);
    if (!B || !C || A.ink === B.ink && A.ink === C.ink) return super.triangle(a, b, c);
    const channels = this.kind === 'corner' ? [0, 1, 2] : [0, 2];
    for (const ink of channels) {
      let points = [A, B, C];
      for (const other of channels) {
        if (other === ink) continue;
        const distance = (v: PadPoint) => v.p.getComponent(ink) - v.p.getComponent(other);
        const clipped: PadPoint[] = [];
        for (let k = 0; k < points.length; ++k) {
          const p = points[k], q = points[(k + 1) % points.length];
          const x = distance(p), y = distance(q);
          if (x >= 0) clipped.push(p);
          if (x * y >= 0) continue;
          const t = x / (x - y);
          clipped.push({ p: p.p.clone().lerp(q.p, t), n: p.n.clone().lerp(q.n, t).normalize(),
            light: p.light + t * (q.light - p.light), ink });
        }
        points = clipped;
      }
      if (points.length < 3) continue;
      const row = points.map(p => this.vertex(p.p, p.n, ink, p.light, 2));
      for (let j = 2; j < row.length; ++j) super.triangle(row[0], row[j - 1], row[j]);
    }
  }

  override build() {
    const g = super.build();
    if (this.hw.id === '222-weipo-v5-ai' && (this.chargeAxis !== undefined || this.kind === 'core')) {
      openChannels(g, speedDimensions[2].half - this.plateDepth, this.chargeAxis);
    }
    if (!this.drives.length) return g;
    const position = g.getAttribute('position'), normal = g.getAttribute('normal');
    const surface = g.getAttribute('surface');
    const drives = this.drives.map(part => ({
      ...part,
      points: position.array.slice(part.start * 3, part.end * 3),
      normals: normal.array.slice(part.start * 3, part.end * 3),
      lastAngle: NaN, lastLift: NaN, lastScale: NaN,
    }));
    const p = new Vector3(), n = new Vector3(), q = new Quaternion();
    const step = factoryDegrees(this.hw);
    const swapped = this.hw.brand === 'YJ' || this.hw.id === '555-nezha'
      || this.hw.id === '222-gan251-m' || this.hw.id === '666-shadow-v3';
    const pose: Pose = hw => {
      const { controls: c } = hw;
      const turns = c.screw ? hw.screwTurns ?? 0 : 0;
      const shift = .25 * rise(hw.travel, c.travel) - turns * .34;
      const press = .39 * rise(hw.tension, c.tension);
      for (const d of drives) {
        const { axis, drive, points, normals, z0, z1 } = d;
        let angle = 0, lift = 0, scale = 1;
        if (drive === 'screw') {
          angle = 360 * turns;
          lift = shift;
        } else if (drive === 'coil') {
          lift = shift - press;
          if (swapped) scale = 1 + press * .24;
        } else if (drive === 'washer') lift = shift - press;
        else if (drive === 'slider') {
          if (z1) {
            const level = 2 * rise(hw.magnet, c.magnet) + 1;
            lift = z1 * (Math.min(1, Math.max(0, level - z0)) - .5);
          } else lift = 3.4 * rise(hw.magnet, c.magnet);
        } else if (drive === 'selector') angle = step.magnet * (hw.magnet - 1);
        else if (drive === 'nut') {
          const slot = ((Math.round(hw.tension) - 1) % 4 + 4) % 4;
          const color = c.tension ? [LC.violet, LC.blue, LC.green, LC.frost][slot] : LC.frost;
          if (surface.getX(d.start) !== color) {
            for (let i = d.start; i < d.end; i++) surface.setX(i, color);
            surface.needsUpdate = true;
          }
          angle = step.travel * (hw.travel - 1);
          lift = shift;
        } else {
          angle = step[drive] * (hw[drive] - 1);
          lift = drive === 'magnet' ? -.27 * rise(hw.magnet, c.magnet) : shift - (drive === 'tension' ? press : 0);
        }
        if (d.lastAngle === angle && d.lastLift === lift && d.lastScale === scale) continue;
        q.setFromAxisAngle(axis, -angle * radians);
        for (let i = d.start, j = 0; i < d.end; ++i, j += 3) {
          p.fromArray(points, j);
          if (drive === 'coil') {
            const h = p.dot(axis);
            const t = Math.max(0, Math.min(1, (h - z0) / (z1 - z0)));
            p.multiplyScalar(scale).addScaledVector(axis, h * (1 - scale) + lift * t);
          } else {
            p.applyQuaternion(q).addScaledVector(axis, lift);
            n.fromArray(normals, j).applyQuaternion(q);
            normal.setXYZ(i, n.x, n.y, n.z);
          }
          position.setXYZ(i, p.x, p.y, p.z);
        }
        position.needsUpdate = true;
        if (angle !== d.lastAngle) normal.needsUpdate = true;
        d.lastAngle = angle;
        d.lastLift = lift;
        d.lastScale = scale;
      }
    };
    pose(this.hw);
    motion.set(g, pose);
    return g;
  }
}
