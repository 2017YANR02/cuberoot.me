/** Compile CubeRoot's actual simulator moves into signed rotations of persistent objects.
 * Coordinates are Three.js world coordinates (Y up, +Z front) before camera/hand motion.
 * Send the meshes once. Interpolating the signed sweep keeps the arc of a 180° slice. */
import { Box3, Color, Matrix4, Mesh, Vector3, type BufferGeometry, type Object3D } from 'three';
import { parseSq1Algorithm } from '@cuberoot/shared/sq1-notation';
import { parsePyraAlgorithm } from '@cuberoot/shared/pyra-notation';
import { parseSkewbAlgorithm } from '@cuberoot/shared/skewb-notation';
import { isClockSolved, parseClockMoves, SOLVED_CLOCK, applyClockMove } from '@cuberoot/puzzle-solvers/clock';
import { clockSignedDelta } from '@cuberoot/puzzle-render-core/engine/clock/clockBoard';
import { supportsReplayMove } from '@cuberoot/puzzle-render-core/replay/mountReplayCube';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
import CubeGroup from '@cuberoot/puzzle-render-core/engine/nxn/group';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { SIZE } from '@cuberoot/puzzle-render-core/engine/define';
import PyraCube from '@cuberoot/puzzle-render-core/engine/pyra/PyraCube';
import SkewbCube from '@cuberoot/puzzle-render-core/engine/skewb/SkewbCube';
import FtoCube from '@cuberoot/puzzle-render-core/engine/fto/FtoCube';
import { faceAxisVec } from '@cuberoot/puzzle-render-core/engine/fto/ftoGeometry';
import { ftoEifTokenMoves } from '@cuberoot/puzzle-render-core/engine/fto/ftoEifMoves';
import MegaminxCube from '@cuberoot/puzzle-render-core/engine/mega/MegaminxCube';
import { parseMegaMoves } from '@cuberoot/puzzle-render-core/engine/mega/megaState';
import Sq1Cube from '@cuberoot/puzzle-render-core/engine/sq1/Sq1Cube';
import { isSlashValid, moveToString } from '@cuberoot/puzzle-render-core/engine/sq1/sq1State';
import type { PieceAnim } from '@cuberoot/puzzle-render-core/engine/pieceAnim';

export const puzzles = ['222', '333', '444', '555', '666', '777', 'pyram', 'skewb', 'minx', 'sq1', 'fto', 'clock'];
const examples: Record<string, string> = {
  pyram: "U L' R u b'", skewb: "R B' L U", minx: "R++ D-- R-- D++ U'",
  sq1: '(1,0) / (0,3) / (3,0)', fto: "U BR' R B' L", clock: 'UR3+ D2- y2 UL1+ ALL3-',
};

function example(puzzle: string, seed: number) {
  if (examples[puzzle]) return examples[puzzle];
  const order = Number(puzzle[0]);
  // Short reproducible examples. These are not competition scrambles.
  const moves = ['U', 'R', 'F', 'D', 'L', 'B'];
  const width = order >= 6 ? '3Rw' : order >= 4 ? 'Rw' : 'R';
  const result = [width];
  for (let i = 0; i < 4; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const options = moves.filter(m => !result.at(-1)!.includes(m));
    result.push(options[seed % options.length] + ['', "'", '2'][Math.floor(seed / 256) % 3]);
  }
  return result.join(' ');
}

function tokens(text: string, puzzle: string): string[] {
  if (puzzle === 'sq1') {
    const parsed = parseSq1Algorithm(text);
    if (parsed.invalid.length) throw new Error('Invalid Square-1 notation: ' + parsed.invalid.join(' '));
    return parsed.tokens.map(moveToString);
  }
  return text.trim().split(/\s+/).filter(Boolean);
}

function inverse(token: string) {
  if (token === '/' || token.endsWith('2')) return token;
  const pair = /^\((-?\d+),(-?\d+)\)$/.exec(token);
  if (pair) {
    const neg = (v: string) => Number(v) === 6 ? 6 : -Number(v);
    return `(${neg(pair[1])},${neg(pair[2])})`;
  }
  if (/[+-]$/.test(token)) return token.replace(/[+-]/g, c => c === '+' ? '-' : '+');
  return token.endsWith("'") ? token.slice(0, -1) : token + "'";
}

type Spin = { axis: number[]; radians: number; objects: number[] };
type Step = { token: string; spins: Spin[]; clock?: { flip: boolean; delta: number[]; pins: number };
  turn?: { axis: 'x' | 'y' | 'z'; layers: number[]; dir: 1 | -1; quarters: number } };
type Geometry = { xyz: number[]; indices: number[] };
type Part = { shape: number; home: number[]; sticker?: string };
type Builder = { shapes: Geometry[]; parts: Part[]; scale: number; move: (token: string) => Step; solved: () => boolean };

/** Preserve physical sticker IDs through scrambles, including mirrored Square-1 pieces. */
function model() {
  const shapes: Geometry[] = [], parts: Part[] = [];
  const index = new Map<BufferGeometry, number>();
  const computed: Matrix4[] = [];
  function add(geometry: BufferGeometry, home: Matrix4, sticker?: string) {
    let shape = index.get(geometry);
    if (shape === undefined) {
      const pos = geometry.getAttribute('position');
      const indices = geometry.index ? Array.from(geometry.index.array) : Array.from({ length: pos.count }, (_, i) => i);
      shape = shapes.length;
      shapes.push({ xyz: Array.from(pos.array), indices });
      index.set(geometry, shape);
    }
    computed.push(home.clone());
    return parts.push({ shape, home: home.toArray(), sticker }) - 1;
  }
  // Reconstruct the exported motion independently and compare with the actual engine after each step.
  function verify(spins: Spin[], actual: (id: number) => Matrix4) {
    for (const spin of spins) {
      const delta = new Matrix4().makeRotationAxis(new Vector3().fromArray(spin.axis), spin.radians);
      for (const id of spin.objects) computed[id].premultiply(delta);
    }
    computed.forEach((expected, i) => {
      const observed = actual(i).elements;
      if (expected.elements.some((x, k) => !(Math.abs(x - observed[k]) < 0.001))) {
        throw new Error(`Pose drift on simulator mesh ${i}`);
      }
    });
  }
  return { shapes, parts, add, verify };
}

function nxn(order: number): Builder {
  const cube = new Cube(order, false, { useStackKernel: false });
  const { shapes, parts, add, verify } = model();
  const ir = cube.instancedRenderer;
  const owners: number[] = [];
  const objects = new Map<number, number[]>();
  const local: Matrix4[] = [];
  function world(id: number) {
    return ir.getCubeletRenderMatrix(owners[id], new Matrix4())!.multiply(local[id]);
  }
  function attach(owner: number, offset: Matrix4, geometry: BufferGeometry, color?: string) {
    const id = owners.push(owner) - 1;
    local.push(offset);
    add(geometry, world(id), color);
    objects.get(owner)!.push(id);
  }
  for (const owner of cube.initials.keys()) {
    objects.set(owner, []);
    attach(owner, new Matrix4(), ir.staticFrame.geometry);
  }
  ir.stickerSlots.forEach((slot, i) => {
    const color = new Color();
    ir.staticSticker.getColorAt(i, color);
    attach(slot.cubeletInitial, slot.localMat, ir.staticSticker.geometry, color.getHexString());
  });
  return {
    shapes, parts, scale: 3 / (SIZE * order), solved: () => cube.complete,
    move(token) {
      if (!supportsReplayMove(token, order)) throw new Error('Invalid layer or move: ' + token);
      const action = new TwistAction(token);
      if (![1, 2].includes(action.times)) throw new Error('Use quarter or half turns: ' + token);
      const slices = cube.table.convert(action);
      if (!slices.length) throw new Error('Empty turn: ' + token);
      const spins = slices.map(({ group, twist }) => {
        if (!group.drag()) throw new Error('Overlapping slice: ' + token);
        return { axis: CubeGroup.AXIS_VECTOR[group.axis].toArray(), radians: twist * Math.PI / 2,
          objects: group.cubelets.flatMap(piece => objects.get(piece.initial)!) };
      });
      slices.forEach(({ group }, i) => group.twist(spins[i].radians, true));
      verify(spins, world);
      const { group, twist } = slices[0];
      return { token, spins, turn: { axis: group.axis as 'x' | 'y' | 'z', layers: slices.map(s => s.group.layer),
        dir: twist > 0 ? 1 : -1, quarters: Math.abs(twist) } };
    },
  };
}

type Mechanism<M> = Object3D & {
  complete: boolean;
  beginMove(move: M): PieceAnim[];
  finishMove(anims: PieceAnim[], move: M): void;
};

/** FTO rotations turn all the pivots. The simulator's complete flag checks
 * its home orientation, while a filmed solve can finish in any grip. Two
 * nonparallel stickers determine a rigid orientation. Require every sticker,
 * including each interchangeable centre, to agree with that same rotation. */
function finishedFto(cube: FtoCube) {
  const reference = cube.pieces.find(p => p.stickerFaces.length >= 2);
  if (!reference) return false;
  const grip = reference.pivot.quaternion;
  return cube.pieces.every(({ pivot, stickerFaces }) => stickerFaces.every(face => {
    const home = faceAxisVec(face);
    return home.clone().applyQuaternion(grip).dot(home.applyQuaternion(pivot.quaternion)) > 1 - 1e-6;
  }));
}

function poly<M>(cube: Mechanism<M>, parse: (token: string) => M | undefined): Builder {
  const { shapes, parts, add, verify } = model();
  const meshes: Mesh[] = [];
  const ids = new Map<Object3D, number>();
  cube.updateMatrixWorld(true);
  cube.traverseVisible(obj => {
    if (!(obj instanceof Mesh)) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    const id = add(obj.geometry, obj.matrixWorld, obj.userData.simRole === 'sticker' ? mat.color.getHexString() : undefined);
    ids.set(obj, id);
    meshes.push(obj);
  });
  const extent = new Box3().setFromObject(cube).getSize(new Vector3());
  return {
    shapes, parts, scale: (cube instanceof PyraCube || cube instanceof FtoCube ? 3.9 : cube instanceof MegaminxCube ? 3.5 : 3)
      / Math.max(extent.x, extent.y, extent.z),
    solved: () => cube.complete || (cube instanceof FtoCube && finishedFto(cube)),
    move(token) {
      const move = parse(token);
      if (!move) throw new Error('Invalid puzzle move: ' + token);
      const anims = cube.beginMove(move);
      const spins = anims.filter(a => a.angle !== 0).map(({ pivot, axis, angle }) => {
        const objects: number[] = [];
        pivot.traverseVisible(obj => { if (ids.has(obj)) objects.push(ids.get(obj)!); });
        const worldAxis = pivot.parent ? axis.clone().transformDirection(pivot.parent.matrixWorld) : axis;
        return { axis: worldAxis.toArray(), radians: angle, objects };
      });
      const orientation = cube.quaternion.clone();
      cube.finishMove(anims, move);
      cube.updateMatrixWorld(true);
      // Skewb and Pyraminx animate the piece pivots, then bake a reorientation
      // into their parent. Carry the hidden core in that same signed sweep.
      const turns = !orientation.equals(cube.quaternion) && spins.length
        ? [{ ...spins[0], objects: Array.from(meshes.keys()) }] : spins;
      verify(turns, id => meshes[id].matrixWorld);
      return { token, spins: turns };
    },
  };
}

function clock(): Builder {
  let state = SOLVED_CLOCK(), flipped = false, pins = 0;
  return {
    shapes: [], parts: [], scale: 1, solved: () => isClockSolved(state),
    move(token) {
      const flip = token === 'y2';
      let delta = Array<number>(18).fill(0);
      if (flip) flipped = !flipped;
      else {
        if (!/^[A-Z]+[0-6][+-]$/.test(token)) throw new Error('Expected a dial move or y2: ' + token);
        const [move] = parseClockMoves((flipped ? 'y2 ' : '') + token);
        delta = clockSignedDelta(move);
        state = applyClockMove(state, move);
        pins = flipped ? move.mask ^ 15 : move.mask;
      }
      return { token, spins: [], clock: { flip, delta, pins } };
    },
  };
}

function mechanism(puzzle: string): Builder {
  switch (puzzle) {
    case 'clock': return clock();
    case 'sq1': {
      const cube = new Sq1Cube();
      return poly(cube, token => {
        const [move] = parseSq1Algorithm(token).tokens;
        if (move.kind === 'slice' && !isSlashValid(cube.state)) throw new Error('Blocked Square-1 slice');
        return move;
      });
    }
    case 'minx': return poly(new MegaminxCube(), token => parseMegaMoves(token)[0]);
    case 'fto': return poly(new FtoCube(), token => {
      // Use the physical face names from /sim. Compound EIF macros cannot share a turn interval.
      const moves = ftoEifTokenMoves(token, 'simulator');
      if (moves?.length === 1) return moves[0];
    });
    case 'pyram': return poly(new PyraCube(), token => {
      const r = parsePyraAlgorithm(token);
      if (!r.invalid.length && r.moves.length === 1) return r.moves[0];
    });
    case 'skewb': return poly(new SkewbCube(), token => {
      const r = parseSkewbAlgorithm(token);
      if (!r.invalid.length && r.moves.length === 1) return r.moves[0];
    });
    default: return nxn(Number(puzzle[0]));
  }
}

export function compile(puzzle: string, seed: number, scramble?: string, solution?: string) {
  if (!puzzles.includes(puzzle)) throw new Error('Choose ' + puzzles.join(', '));
  const setup = tokens(scramble ?? example(puzzle, seed), puzzle);
  const moves = solution === undefined ? setup.map(inverse).reverse() : tokens(solution, puzzle);
  if (!setup.length || !moves.length) throw new Error('Empty scramble or solution');
  const { shapes, parts, scale, move, solved } = mechanism(puzzle);
  if (puzzle !== 'clock' && !parts.some(part => part.sticker)) throw new Error('Empty simulator geometry');
  const initial = setup.map(move);
  const steps = moves.map(move);
  if (!solved()) throw new Error('The supplied solution did not solve this scramble');
  return { puzzle, shapes, parts, scale, initial, steps, solved: true,
    ...(puzzle === 'fto' && { faceConvention: 'simulator' }) };
}
