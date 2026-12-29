import { describe, expect, it } from 'vitest';
import { applyMove, applySequence, FACE_NAMES, MOVE_NAMES, formatMoves, invertSequence, parseMoves, solvedCubie } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { orientCubeFacelets } from '@cuberoot/shared/timer/cube-orientation';
import { CUBE_COLOR_LETTER_FOR_FACE, type CubeFace } from '@cuberoot/puzzle-render-core/support/cube-colors';
import World from '@/app/[lang]/sim/engine/world';
import type Cube from '@/app/[lang]/sim/engine/nxn/cube';
import {
  alignment, allPieces, atHome, bottoms, complete, coordinate, cross, crossHome, diagramFacelets, filled, fixedSlots, isCorner, joined, normalizeInput,
  cornerBase, faces, faceTile, location, locationAt, planRotation, position, relative, slotCombo, slotProgress, slots, stickers, tileAngle, trace,
} from '@/app/[lang]/dev/solvers/xcross-ranking/geometry';
import { connectInThree, contact, links, partnerFor } from '@/app/[lang]/dev/solvers/xcross-ranking/contacts';
import { continuationStart, nextQuestion, notice, planDrops, preserves, rehearsalStarts, resumeAt, safeDrops } from '@/app/[lang]/dev/solvers/xcross-ranking/coach';
import { bringOneMore, waitingSide } from '@/app/[lang]/dev/solvers/xcross-ranking/spacing';
import { compareRevision, refineOpening } from '@/app/[lang]/dev/solvers/xcross-ranking/refine';
import { orderPuzzle } from '@/app/[lang]/dev/solvers/xcross-ranking/order';
import { blueScramble, drills, readDrill, turnDrill } from '@/app/[lang]/dev/solvers/xcross-ranking/drills';
import {
  actions, blueOrange, blueRed, crossAndSlot, deqing, deqingLine, firstEight, freePairs, greenOrange, lastTwo, nextSix, recorded, redGreen,
} from '@/app/[lang]/dev/solvers/xcross-ranking/deqing';
import { choicesFor, decisions } from '@/app/[lang]/dev/solvers/xcross-ranking/decisions';
import { choosePlans, hasIdleTurn, inspect, makeLesson } from '@/app/[lang]/dev/solvers/xcross-ranking/planner';
import { fold, remainingScramble } from '@/app/[lang]/dev/solvers/xcross-ranking/insertions';
import { caption, feedback, outcome, pieceColors } from '@/app/[lang]/dev/solvers/xcross-ranking/explain';
import { buildOn, changeToStudy, editBetween, findHalfTurns, oneChange, readProposal, simplerPlan } from '@/app/[lang]/dev/solvers/xcross-ranking/bridge';
import { hold, turnPlan } from '@/app/[lang]/dev/solvers/xcross-ranking/holding';
import { clue, watch } from '@/app/[lang]/dev/solvers/xcross-ranking/observe';
import { backstory, landings, scan, trialResult } from '@/app/[lang]/dev/solvers/xcross-ranking/scout';
import { forecastHint, forecastWhy, predictions, space, tappedSpace } from '@/app/[lang]/dev/solvers/xcross-ranking/forecast';
import { elbowAt, elbowLesson, growElbow } from '@/app/[lang]/dev/solvers/xcross-ranking/elbow';
import { oneTurn, oneTurnText } from '@/app/[lang]/dev/solvers/xcross-ranking/oneTurn';
import { milestone } from '@/app/[lang]/dev/solvers/xcross-ranking/milestones';
import { edgeCue, placeEdge, simplerOrder, swapClue } from '@/app/[lang]/dev/solvers/xcross-ranking/oneEdge';
import { shorterJoin } from '@/app/[lang]/dev/solvers/xcross-ranking/consequence';
import { challengeSet } from '@/app/[lang]/dev/solvers/xcross-ranking/challenge';
import { afterTurn, compareClue, compareTurns, opportunities, turningHint, wrongPick } from '@/app/[lang]/dev/solvers/xcross-ranking/opportunities';

describe('Cross classroom', () => {
  it('checks the extra sticker rule against all outer turns of every corner and compatible edge', () => {
    // Project onto just two pieces. The remaining pieces can absorb
    // orientation and permutation parity without affecting this check.
    const counts = [0, 0, 0, 0];
    for (const link of links) {
      const { slot, edge } = link;
      const corner = slot.corner - cornerBase;
      const common = faces(edge).map(f => faces(slot.corner).indexOf(f));
      const connected = (state: ReturnType<typeof solvedCubie>) => {
        const a = location(state, slot.corner), b = location(state, edge);
        return a[common[0]] === b[0] && a[common[1]] === b[1];
      };
      for (let x = 0; x < 24; x++) for (let y = 0; y < 24; y++) {
        const s = solvedCubie();
        const i = Math.floor(x / 3), j = Math.floor(y / 2);
        s.cp[corner] = i; s.cp[i] = corner; s.co[i] = x % 3;
        s.ep[edge] = j; s.ep[j] = edge; s.eo[j] = y % 2;
        const info = contact(s, link), together = connected(s);
        if (together !== (info.reason === 'joined')) throw new Error('Incorrect connection');
        if (partnerFor(slot, info.extra) !== link) throw new Error('Wrong partner for the covered colour');
        const path = connectInThree(s, link);
        if (!path || !connected(applySequence(s, path))) throw new Error('Unreachable proposed join');
        counts[path.length]++;
        let closest = together ? 0 : 3;
        for (let m = 0; m < MOVE_NAMES.length; m++) {
          const after = applyMove(s, m);
          const expected = together ? MOVE_NAMES[m][0] !== info.face : info.turn === m;
          if (connected(after) !== expected) throw new Error(`${slot.name}/${edge} at ${x}/${y}, ${MOVE_NAMES[m]}`);
          if (together) continue;
          if (!expected) {
            if (contact(after, link).turn !== undefined) closest = Math.min(closest, 2);
            continue;
          }
          closest = 1;
          if (coordinate(s, edge) !== coordinate(after, edge) || MOVE_NAMES[m][0] !== info.face) {
            throw new Error('A direct join must move the corner around its extra sticker');
          }
        }
        if (path.length !== closest) throw new Error('An easier join was missed');
      }
    }
    expect(counts).toEqual([288, 864, 3168, 2592]);
  });

  it('finds the only face that carries an L in each of its 288 poses, including off-centre ones', () => {
    const counts = [0, 0, 0];
    const coords = Array.from({ length: 24 }, (_, i) => i);
    for (const { slot, edge: missing } of links) for (const x of coords) {
      const s = solvedCubie();
      const corner = slot.corner - cornerBase, at = Math.floor(x / 3);
      s.cp[corner] = at; s.cp[at] = corner; s.co[at] = x % 3;
      const edges = [slot.edge, ...slot.neighbours].filter(id => id !== missing);
      for (const edge of edges) {
        const target = faces(edge).map(f => location(s, slot.corner)[faces(slot.corner).indexOf(f)]);
        const y = coords.find(c => locationAt(c, false).every((f, i) => f === target[i]))!;
        const to = Math.floor(y / 2);
        s.ep[s.ep.indexOf(edge)] = s.ep[to]; s.ep[to] = edge; s.eo[to] = y % 2;
      }
      if (joined(s, slot, missing)) s.eo[s.ep.indexOf(missing)] ^= 1;
      const l = elbowAt(s, slot)!;
      counts[l.solved ? 0 : l.direct !== undefined ? 1 : 2]++;
      for (const [m, name] of MOVE_NAMES.entries()) {
        const after = applyMove(s, m);
        const moved = l.ids.filter(id => coordinate(s, id) !== coordinate(after, id));
        const intact = edges.every(id => joined(after, slot, id));
        if ((intact && !!moved.length) !== (l.face === name[0])) throw Error('Wrong face for an L');
        if (intact && moved.length && l.ids.every(id => atHome(after, id)) !== (l.direct === m)) throw Error('Wrong landing');
        if (intact && l.ids.some(id => location(after, id)[faces(id).indexOf(l.colour)] !== l.face)) throw Error('Changed plane');
      }
    }
    expect(counts).toEqual([12, 36, 240]);
  });

  it('points every turn arrow at the real landing with each face viewed head on', () => {
    const s = position(blueScramble, 'B').start;
    // Asymmetric rows expose mirrored B/D views even with identical centre colours.
    const net = 'URFDLB'.repeat(9);
    for (const [faceIndex, face] of FACE_NAMES.entries()) {
      const projected = orientCubeFacelets(net, planRotation[face]);
      expect(projected.slice(0, 9)).toBe(net.slice(faceIndex * 9, faceIndex * 9 + 9));
      const ids = allPieces.filter(piece => location(s, piece).includes(face));
      expect(ids).toHaveLength(8);
      for (const turns of [1, 2, 3]) {
        const next = applySequence(s, [faceIndex * 3 + turns - 1]);
        for (const piece of ids) {
          const start = faceTile(s, piece, face)!;
          const end = faceTile(next, piece, face)!;
          expect((tileAngle[start] + 90 * turns) % 360).toBe(tileAngle[end]);
        }
      }
    }
  });

  it('puts each cross edge home from all 24 coordinates without losing any completed edge', () => {
    const pos = position("R U'", 'W');
    for (const edge of cross) for (let c = 0; c < 24; c++) {
      // Occupy the chosen coordinate with as many solved cross edges
      // as possible. Balance permutation and flip parity away from them.
      const s = solvedCubie();
      const p = Math.floor(c / 2);
      if (edge !== p) {
        [s.ep[edge], s.ep[p]] = [s.ep[p], s.ep[edge]];
        [s.cp[0], s.cp[1]] = [s.cp[1], s.cp[0]];
      }
      s.eo[p] = s.eo[p === 0 ? 1 : 0] = c % 2;
      const leg = placeEdge(s, edge);
      expect(leg.moves.length).toBeLessThanOrEqual(5);
      const end = applySequence(s, leg.moves);
      expect(atHome(end, edge) && crossHome(s).every(e => atHome(end, e))).toBe(true);
      for (const i of leg.moves.keys()) {
        const cue = edgeCue(pos, leg, i, zh => zh);
        expect(coordinate(leg.states[i], cue.id)).not.toBe(coordinate(leg.states[i + 1], cue.id));
        expect(cue.ask + cue.why).not.toContain('undefined');
      }
    }
  });

  it('saves two moves on blue by changing the middle order, with a benefit on the last edge', () => {
    const pos = position(blueScramble, 'B');
    let s = pos.start;
    const path = [4, 6, 5, 7].map(id => {
      const leg = placeEdge(s, id);
      s = leg.states.at(-1)!;
      return leg;
    });
    expect(fold(path.flatMap(l => l.moves))).toHaveLength(7);
    const change = simplerOrder(path)!;
    expect(change.from).toBe(1);
    expect(change.saved).toBe(2);
    expect(swapClue(pos, change, zh => zh)).toContain('蓝白棱');
    const reordered = [path[0], ...change.route].flatMap(l => l.moves);
    expect(formatMoves(reordered)).toBe("D2 U' F2 L2 B");
    expect(complete(applySequence(pos.start, reordered), 0)).toBe(true);
  });

  it('proves what a shorter join changes, separating a lost connection from a missed second one', () => {
    for (const [alg, target, wasJoined] of [
      ["U' R' L2 B F U' F D2 L D", 'BL FR', true],
      ["U' L2 U B U' R' F D", 'BR', false],
    ] as const) {
      const moves = parseMoves(alg);
      const start = applySequence(solvedCubie(), invertSequence(moves));
      const plan = inspect(start, moves, target.split(' ').map(name => slots.find(s => s.name === name)!))!;
      const path = decisions(plan).map(b => shorterJoin(plan, b)).find(x => x?.fork)!;
      const { link, suffix } = path.fork!;
      for (const s of [path.plain, path.stop]) {
        expect(joined(s, path.slot, path.edge)).toBe(true);
        expect(joined(s, link.slot, link.edge)).toBe(wasJoined);
      }
      expect(joined(applySequence(path.plain, suffix), link.slot, link.edge)).toBe(false);
      expect(joined(applySequence(path.stop, suffix), link.slot, link.edge)).toBe(true);
    }
  });

  it('accepts every working turn in fresh challenges and distinguishes both orders even when both solve the cross', () => {
    const kinds = new Set<string>();
    for (const [seed, bottom] of [[0, 'W'], [1, 'B'], [42, 'G']] as const) {
      const rounds = challengeSet(seed, bottom);
      expect(rounds.map(r => 'spot' in r ? r.spot.aim : 'elbow' in r ? 'elbow' : 'order')).toEqual(['pair', 'pillar', 'elbow', 'order', 'order']);
      for (const round of rounds) {
        const start = round.pos.start;
        if ('spot' in round) {
          const { picks, aim } = round.spot;
          expect(picks.some(p => p.moves.length)).toBe(true);
          for (const { slot, moves } of picks) {
            const edges = aim === 'pair' ? [slot!.edge] : slot!.neighbours;
            const working = MOVE_NAMES.flatMap((_, turn) =>
              edges.some(e => !joined(start, slot!, e) && joined(applyMove(start, turn), slot!, e)) ? [turn] : []);
            expect(moves.map(m => m.turn)).toEqual(working);
          }
        } else if ('elbow' in round) {
          const { ids, slot, edges, direct } = round.elbow;
          expect(edges.every(e => joined(start, slot, e))).toBe(true);
          const choices = MOVE_NAMES.flatMap((_, turn) =>
            ids.every(id => atHome(applyMove(start, turn), id)) ? [turn] : []);
          expect(choices).toEqual(direct === undefined ? [] : [direct]);
          kinds.add(direct === undefined ? 'tilted' : 'aligned');
        } else {
          const { kind, slot, right, plain } = round.order;
          kinds.add(kind);
          expect(joined(start, slot)).toBe(kind === 'direct' || kind === 'early');
          const win = applySequence(start, right), miss = applySequence(start, plain);
          expect(crossHome(win)).toHaveLength(4);
          expect(crossHome(miss)).toHaveLength(4);
          expect(filled(win, slot)).toBe(true);
          expect(filled(miss, slot)).toBe(false);
        }
      }
    }
    expect(kinds).toEqual(new Set(['borrow', 'wait', 'direct', 'early', 'tilted', 'aligned']));
  });

  it.each(drills)('$id has playable checkpoints in every direction', drill => {
    for (const turn of [0, 1, 2, 3]) {
      const { lesson: { stage, guide, pos, shortest }, beats } = turn ? turnDrill(drill, turn) : readDrill(drill);
      for (const plan of [guide, shortest]) {
        expect(plan.targets.length).toBe(stage);
        expect(plan.states.findIndex(s => complete(s, stage))).toBe(plan.moves.length);
        expect(plan.targets.every(slot => filled(plan.states.at(-1)!, slot))).toBe(true);
        const { at, ids } = milestone(pos, plan, zh => zh);
        expect(at).toBeLessThan(plan.states.length);
        expect(ids.length).toBeGreaterThanOrEqual(2);
        const together = (s: typeof pos.start) => stage
          ? plan.targets.every(slot => ids.includes(slot.corner) && ids.some(e => !isCorner(e)
            && (slot.edge === e || slot.neighbours.includes(e)) && joined(s, slot, e)))
          : alignment(s, ids[0]) !== undefined && alignment(s, ids[0]) === alignment(s, ids[1]);
        expect(plan.states.slice(at).every(together)).toBe(true);
        if (at) expect(together(plan.states[at - 1])).toBe(false);
      }
      expect(beats.flatMap(b => b.moves)).toEqual(guide.moves);
      const t = (zh: string) => zh;
      const spots = opportunities(guide);
      expect(spots.length).toBeGreaterThan(0);
      expect(new Set(spots.map(r => r.at)).size).toBe(spots.length);
      for (const q of spots) {
        const s = guide.states[q.at];
        const stillTogether = (state: typeof s) => !q.guard || joined(state, q.guard.slot, q.guard.edge);
        expect(stillTogether(s)).toBe(true);
        expect(q.picks.some(p => p.moves.length)).toBe(true);
        for (const pick of q.picks) {
          const tips = pick.moves.length ? turningHint(pos, s, pick, t) : wrongPick(pos, s, pick, t);
          expect(tips).not.toContain('undefined');
          // A second valid turn, including a different partner, is a win.
          // Check the answer key against all 18 actual turns, independently
          // of the move played by the lesson.
          const winning = [];
          const possible = q.aim === 'edge' ? [] : q.aim === 'pair' ? [pick.slot!.edge] : pick.slot!.neighbours;
          for (let move = 0; move < 18; move++) {
            const after = applySequence(s, [move]);
            const makes = pick.slot
              ? possible.some(e => !joined(s, pick.slot!, e) && joined(after, pick.slot!, e))
              : !atHome(s, pick.piece) && atHome(after, pick.piece);
            if (makes && stillTogether(after)) winning.push(move);
            if (!turn && pick.moves.length) expect(afterTurn(pos, q, pick, move, s, after, t)).not.toContain('undefined');
          }
          expect(pick.moves.map(m => m.turn)).toEqual(winning);
        }
      }
      const rounds = predictions(guide, beats);
      expect(rounds.length).toBeGreaterThan(0);
      for (const r of rounds) {
        const before = guide.states[r.beat.from];
        const after = applySequence(before, r.beat.moves);
        expect(space(after, r.piece)).toBe(r.answer);
        expect(space(before, r.piece)).not.toBe(r.answer);
        expect(r.options).toContain(r.answer);
        expect(new Set(r.options).size).toBe(3);
        expect(r.options.every(id => isCorner(id) === isCorner(r.piece))).toBe(true);
        // Tap the position the piece will occupy, never its own starting stickers.
        const occupant = allPieces.find(id => space(before, id) === r.answer)!;
        expect(stickers(occupant).every(sid => tappedSpace(before, sid) === r.answer)).toBe(true);
        expect(forecastWhy(pos, guide, r, t) + forecastHint(pos, guide, r, t)).not.toContain('undefined');
      }
      for (const showSlots of [false, true]) {
        const options = scan(pos, guide, showSlots, t);
        expect(options).toHaveLength(4);
        expect(options.filter(o => o.used)).toHaveLength(showSlots ? stage : 4);
        expect(options.every(o => o.show.includes(o.piece) && !o.why.includes('undefined'))).toBe(true);
        for (const [n, pick] of options.entries()) {
          if (pick.trial === undefined) continue;
          const s = applySequence(pos.start, [pick.trial]);
          expect(pick.show.some(id => coordinate(pos.start, id) !== coordinate(s, id))).toBe(true);
          expect(trialResult(pos, s, pick, showSlots ? slots[n] : undefined, t)).not.toContain('undefined');
        }
      }
      const drops = landings(guide);
      expect(drops.length).toBeGreaterThan(0);
      for (const drop of drops) {
        expect(applySequence(guide.states[drop.at], [drop.undo])).toEqual(guide.states[drop.at - 1]);
        expect(backstory(pos, guide, drop, true, t)).not.toContain('undefined');
      }
      for (const beat of beats) {
        if (beat.moves.length > 1) {
          const steps = beat.moves.map((_, i) => oneTurn(guide, beat, i, watch(guide, beat)));
          expect(steps.flatMap(s => s.moves)).toEqual(beat.moves);
          for (const step of steps) {
            const id = step.focus[0];
            expect(coordinate(guide.states[step.from], id)).not.toBe(coordinate(guide.states[step.to], id));
            expect(choicesFor(guide, step).map(c => c.correct).sort()).toEqual([false, false, true]);
            expect(Object.values(oneTurnText(pos, guide, beat, step, t)).join('')).not.toContain('undefined');
          }
        }
        const options = choicesFor(guide, beat);
        expect(new Set(options.map(o => o.label)).size).toBe(3);
        expect(options.filter(o => o.correct).map(o => o.moves)).toEqual([beat.moves]);
        const wrong = options.filter(o => !o.correct);
        for (const option of wrong) {
          expect(complete(option.after, stage)).toBe(false);
          expect(complete(applySequence(option.after, guide.moves.slice(beat.to)), stage)).toBe(false);
        }
        for (const language of [0, 1]) {
          const t = (zh: string, en: string) => [zh, en][language];
          const lines = [...Object.values(caption(pos, guide, beat, t)), clue(pos, guide, beat, watch(guide, beat), t),
            ...wrong.map(o => feedback(pos, guide, beat, o, t))];
          expect(lines.every(line => line && !line.includes('undefined'))).toBe(true);
        }
      }
    }
  });

  it('matches the published wide turn and both following F2L insertions on reconstruction 3078', () => {
    const { pos } = deqing;
    expect(pos.scramble).toBe(blueScramble);
    const fixed = `${firstEight} U ${lastTwo}`;
    expect(normalizeInput(recorded)).toBe(fixed);
    const cube = new World().cube as Cube;
    cube.twister.setup(`${pos.scramble} ${recorded} ${nextSix}`);
    const original = cube.serialize();
    cube.twister.setup(`${pos.scramble} ${fixed} ${nextSix}`);
    expect(cube.serialize()).toEqual(original);
    const { points, states } = deqingLine('U');
    const yellowGreen = cross.find(e => pieceColors(pos, e) === 'YG')!;
    expect(atHome(points[0], redGreen.edge)).toBe(true);
    expect(atHome(points[1], redGreen.edge)).toBe(true);
    expect(joined(points[1], redGreen, yellowGreen)).toBe(false);
    expect(states.slice(5).every(s => joined(s, redGreen, yellowGreen))).toBe(true);
    expect(freePairs(points[5])).toEqual(expect.arrayContaining([blueRed, blueOrange]));
    expect(filled(points[6], blueOrange)).toBe(true);
    expect(joined(points[6], blueRed)).toBe(false);
    expect(joined(states[15], greenOrange)).toBe(true);
    expect(filled(points[7], greenOrange)).toBe(true);
  });

  it('varies only move 9 and counts loose pairs separately from filled slots', () => {
    const outcomes = actions.map(choice => {
      const { points, stops } = deqingLine(choice);
      const before = points[3], afterLeft = points[4], finish = points[5];
      const top = applySequence(before, parseMoves(choice));
      expect(crossAndSlot.every(id => !location(before, id).includes('U'))).toBe(true);
      expect(crossAndSlot.map(id => coordinate(top, id))).toEqual(crossAndSlot.map(id => coordinate(before, id)));
      expect(joined(top, blueRed)).toBe(choice === 'U');
      expect(joined(top, blueOrange)).toBe(true);
      expect(relative(before).edges).toHaveLength(3);
      expect(relative(afterLeft).edges).toHaveLength(4);
      expect(relative(afterLeft).turn).toBe(parseMoves('D')[0]);
      expect(crossHome(afterLeft)).toHaveLength(0);
      expect(filled(afterLeft, blueOrange)).toBe(!choice);
      expect(crossAndSlot.every(id => atHome(finish, id))).toBe(true);
      const slotsDone = (s: typeof finish) => slots.filter(slot => filled(s, slot)).length;
      return [stops[5], slotsDone(finish), freePairs(finish).length, slotsDone(points[6]), slotsDone(points[7])];
    });
    expect(outcomes).toEqual([[10, 1, 0, 1, 1], [11, 1, 2, 2, 3], [11, 1, 1, 1, 1], [11, 1, 0, 1, 1]]);
  });

  it('contrasts the first lasting pair with the first lasting block on blue', () => {
    const { pos, guide, shortest } = readDrill(drills.find(d => d.id === 'split')!).lesson;
    const guidePoint = milestone(pos, guide, zh => zh);
    const shortPoint = milestone(pos, shortest, zh => zh);
    expect(guidePoint).toMatchObject({ at: 1, kind: '配成一对' });
    expect(shortPoint).toMatchObject({ at: 3, kind: '搭成柱块' });
    expect(shortest.bonds.find(b => b.edge === b.slot.edge)!.from).toBe(6);
  });

  it('starts the blue recognition challenge at the real scramble and accepts both solutions to a protected block', () => {
    const { guide } = readDrill(drills.find(d => d.id === 'twist')!).lesson;
    const [first, , last] = opportunities(guide);
    expect(first).toMatchObject({ at: 0, aim: 'pair' });
    expect(first.picks.flatMap(p => p.moves.map(m => m.turn))).toEqual(parseMoves("D'"));
    expect(last.guard).toBeDefined();
    expect(last.aim).toBe('pillar');
    expect(last.picks.flatMap(p => p.moves.map(m => m.turn))).toEqual(parseMoves("D' L'"));
    const pick = last.picks.find(p => p.moves.length === 2)!;
    const [a, b] = compareTurns(guide.states[last.at], last, pick, parseMoves("L'")[0])!;
    expect([a.home, b.home]).toEqual([0, 3]);
    expect(compareClue(guide, last, a.state, undefined, zh => zh)).toContain("D'");
    expect(compareClue(guide, last, b.state, undefined, zh => zh)).toContain("B'");
    expect(complete(applySequence(b.state, parseMoves("B'")), 2)).toBe(true);
  });

  it('explains why to park a block separately from the face it clears', () => {
    const pos = position("B2 U' L2 U F2 L2 D2 L2 U F2 L F2 L D U L' D2 F' U2 B", 'W');
    const plan = inspect(pos.start, parseMoves("L' R2 F' L F' U F U' F' B D L'"), fixedSlots('0,1', 2)!)!;
    const beats = decisions(plan);
    const [edge, corner] = beats[0].focus;
    expect(joined(plan.states[3], beats[0].slot!, edge)).toBe(true);
    expect(beats[0].slot?.corner).toBe(corner);
    const park = beats.find(b => b.from === 7)!;
    expect(formatMoves(park.moves)).toBe("U'");
    const bond = plan.bonds.find(b => b.from === 7)!;
    expect(joined(applySequence(plan.states[7], parseMoves("F'")), bond.slot, bond.edge)).toBe(false);
    expect(joined(plan.states[9], bond.slot, bond.edge)).toBe(true);
    expect(joined(plan.states[10], bond.slot)).toBe(true);
    const text = caption(pos, plan, park, zh => zh);
    expect(text.ask).toContain('右后上方');
    expect(text.why).toContain('接上蓝红棱');
  });

  it('builds the blue split from a plain cross even if the solver only provides another seven-move line', () => {
    const { start } = position(blueScramble, 'B');
    const ordinary = "D' U2 R2 F2 D' B'";
    const base = inspect(start, parseMoves(ordinary), [])!;
    const raw = { len: 7, sols: [{ m: "R' U R F B2 D2 L'", c: 'FR' }] };
    const plans = choosePlans(start, 1, raw, [base]);
    expect(plans.some(p => p.moves.length === 7)).toBe(true);
    const [plan] = plans;
    expect(formatMoves(plan.moves)).toBe("D' U2 R2 F U2 F D' B'");
    expect(plan.insertion?.base).toBe(ordinary);
    const split = decisions(plan).find(b => b.aim === 'split')!;
    const plain = choicesFor(plan, split).find(o => o.label === 'F2')!;
    const guided = plan.states[split.to];
    expect(cross.every(e => coordinate(plain.after, e) === coordinate(guided, e))).toBe(true);
    expect(complete(base.states.at(-1)!, 1)).toBe(false);
    expect(complete(plan.states.at(-1)!, 1)).toBe(true);
  });

  it('retains the timer slot instead of accepting another pair or using its lower minimum', () => {
    const pos = position(blueScramble, 'B');
    const required = fixedSlots('1', 1)!;
    expect(required.map(s => s.name)).toEqual(['BR']);
    expect(slotCombo(fixedSlots('2,3', 2))).toBe('2,3');
    expect(fixedSlots('1,1', 2)).toBeUndefined();
    const other = applySequence(pos.start, parseMoves("R' U R F B2 D2 L'"));
    expect(complete(other, 1)).toBe(true);
    expect(complete(other, 1, required)).toBe(false);
    const lesson = makeLesson(pos, 1, [
      { len: 5, sols: [{ m: 'U F R2 B2 D2', c: '' }] },
      { len: 8, sols: [{ m: "U2 D' R2 F U2 F D' B'", c: 'BR' }] },
    ], required);
    expect(lesson.min).toBe(8);
    expect(lesson.guide.targets).toEqual(required);
    expect(complete(lesson.guide.states.at(-1)!, 1, required)).toBe(true);
  });

  it('distinguishes the parked corner from a kept middle edge and a plain bottom turn', () => {
    const get = (id: string) => readDrill(drills.find(d => d.id === id)!).lesson.guide;
    for (const id of ['key', 'key2']) {
      const plan = get(id), [key] = plan.keyholes;
      expect(key.kept).toBe(id === 'key' ? key.slot.corner : key.slot.edge);
      expect(decisions(plan).map(b => b.aim)).toEqual(['park', 'insert', 'restore']);
      expect(new Set(plan.states.slice(1, 5).map(s => coordinate(s, key.kept))).size).toBe(1);
    }
    expect(get('split').keyholes).toEqual([]);
    for (const id of ['key', 'key2', 'pretend']) {
      const plan = get(id);
      const q = orderPuzzle(plan)!;
      expect(q.kind).toBe(id === 'pretend' ? 'wait' : 'borrow');
      expect(applySequence(q.before, q.right)).toEqual(q.after);
      expect(applySequence(q.before, q.plain)).toEqual(q.miss);
      expect(filled(q.after, q.slot)).toBe(true);
      expect(filled(q.miss, q.slot)).toBe(false);
      expect(atHome(q.after, q.kept) && atHome(q.after, q.added)).toBe(true);
    }
  });

  it('follows a new opening and never suggests undoing a three-edge offset just to place one edge', () => {
    // The student chose R over the original F' after joining blue-orange.
    const pos = position("R2 L' D' B R' F U2 B U2 R2 F2 R' L2 U2 R F2 R D2 F2 D'", 'W');
    const slot = slots.find(s => s.name === 'BR')!;
    const link = { slot, edge: slot.edge };
    const plan = inspect(pos.start, parseMoves("D' R U' B' F' R' D' R"), [slot])!;
    const picks = safeDrops(plan.states[1], link)!.picks;
    expect(picks.filter(p => p.landing?.safe).map(p => MOVE_NAMES[p.landing!.turn])).toEqual(['R']);
    expect(picks.some(p => p.landing?.split)).toBe(true);
    expect(relative(plan.states[6]).edges).toHaveLength(3);
    expect(atHome(applyMove(plan.states[6], MOVE_NAMES.indexOf('R')), picks.find(p => p.landing?.safe)!.id)).toBe(true);
    expect(safeDrops(plan.states[6], link)?.picks.some(p => p.landing?.safe && MOVE_NAMES[p.landing.turn] === 'R')).toBeFalsy();
    expect(nextQuestion(pos, { plan, at: 6 }, zh => zh).turn).toBe(MOVE_NAMES.indexOf("D'"));
  });

  it('offers a longer keyhole only as a verified exercise on the same scramble', () => {
    const pos = position("R2 L' D' B R' F U2 B U2 R2 F2 R' L2 U2 R F2 R D2 F2 D'", 'W');
    const raw = [
      { len: 5, sols: [{ m: "D' F' R' D' R2", c: '' }, { m: "R' D' F' D' R2 F", c: '' }] },
      { len: 6, sols: [{ m: "D' F' U' R' D' R2", c: 'BR' }] },
    ];
    const lesson = makeLesson(pos, 1, raw);
    expect(lesson.guide.moves.length).toBeLessThanOrEqual(lesson.min + 3);
    const extra = lesson.openings!.find(p => p.moves.length > lesson.min + 3)!;
    const q = orderPuzzle(extra)!;
    expect(q.kind).toBe('borrow');
    expect(extra.moves.length).toBeLessThanOrEqual(lesson.min + 5);
    expect(q.added).toBe(q.slot.corner);
    expect(atHome(q.before, q.kept)).toBe(true);
    expect(filled(q.miss, q.slot)).toBe(false);
    expect(filled(q.after, q.slot)).toBe(true);
    expect(cross.every(e => coordinate(q.before, e) === coordinate(q.after, e))).toBe(true);
    expect(extra.crossAt).toBe(extra.moves.length);
    expect(resumeAt(lesson, extra.states[q.from])?.plan).not.toBe(extra);
  });

  it('finds a new pillar after an unexpected move and distinguishes it from a plain miss', () => {
    const pos = position("R2 L' D' B R' F U2 B U2 R2 F2 R' L2 U2 R F2 R D2 F2 D'", 'W');
    const guide = inspect(pos.start, parseMoves("D' F' U' R' D' R2"), [slots.find(s => s.name === 'BR')!])!;
    const lesson = { pos, stage: 1 as const, guide, shortest: guide, min: 6, count: 1 };
    const after = (move: string) => {
      const m = MOVE_NAMES.indexOf(move);
      const now = applyMove(pos.start, m);
      return notice(lesson, pos.start, now, m, zh => zh, { plan: guide, at: 0 });
    };
    expect(after('U')?.chance).toBeUndefined();
    const other = after('U2')!.chance!;
    expect(pieceColors(pos, other.slot.corner)).toBe('WGR');
    expect(pieceColors(pos, other.edge)).toBe('WG');
    expect(MOVE_NAMES[other.turn!]).toBe('B2');
    const block = applySequence(pos.start, parseMoves('U2 B2'));
    expect(joined(block, other.slot, other.edge)).toBe(true);
    expect(joined(block, other.slot)).toBe(false);
  });

  it('keeps a green opening and teaches two edges on one bottom turn before a tempting single drop', () => {
    const pos = position("B D2 L2 B2 D' B2 L2 U' F2 U2 F2 L2 U F' R U2 B' L2 R2 F L", 'G');
    const slot = slots.find(s => s.name === 'BR')!;
    const mine = inspect(pos.start, parseMoves("D' R2 D' R2 U L2 R' U' R' F R2"), [slot])!;
    const link = mine.bonds[0];
    const now = mine.states[2];
    const direct = applyMove(now, MOVE_NAMES.indexOf("D'"));
    expect(crossHome(direct)).toHaveLength(1);
    const quiz = bringOneMore(now, MOVE_NAMES.indexOf("D'"), [link])!;
    expect(pieceColors(pos, quiz.id)).toBe('GO');
    expect(pos.colors[waitingSide(quiz.id, quiz.bottom)]).toBe('U');
    expect(crossHome(quiz.finish)).toHaveLength(2);
    expect(joined(quiz.finish, slot, link.edge)).toBe(true);
    expect(atHome(applyMove(direct, quiz.move), quiz.id)).toBe(false);
    const path = planDrops({ stage: 1 }, now, safeDrops(now, link)!, mine.moves[1])!.plan;
    expect(path.moves.slice(0, 2)).toEqual([quiz.move, quiz.bottom]);
    expect(path.crossAt).toBe(6);
    expect(preserves(path, link)).toBe(true);
    const greenRed = cross.find(id => pieceColors(pos, id) === 'GR')!;
    const catchIt = growElbow(quiz.finish, link, greenRed)!;
    expect(MOVE_NAMES[catchIt.turn]).toBe('F');
    const proof = elbowLesson(path, 3)!.comparison!;
    expect(formatMoves(proof.plain)).toBe('R2 F');
    expect(formatMoves(proof.right)).toBe('R F R');
    expect(pieceColors(pos, proof.extra)).toBe('GW');
    expect(catchIt.elbow.ids.every(id => atHome(proof.miss, id) && atHome(proof.after, id))).toBe(true);
    expect(atHome(proof.miss, proof.extra)).toBe(false);
    expect(atHome(proof.after, proof.extra)).toBe(true);
    const edit = refineOpening(mine, 7)!;
    expect(edit.moves.slice(0, 2)).toEqual(mine.moves.slice(0, 2));
    expect(edit.moves.length).toBe(8);
    expect(edit.states.slice(2).every(s => joined(s, slot, slot.edge))).toBe(true);
    const comparison = compareRevision(pos, mine, edit, zh => zh);
    expect(comparison.common).toBe(2);
    expect(comparison.points[1].point.ids).toContain(quiz.id);
    expect(refineOpening(edit, 8)).toBeUndefined();
  });

  it('can improve a different landing for the same pillar through all four front colours', () => {
    const pos = position("D L2 R2 F' U2 F2 U2 R2 D2 U2 F' L2 F2 L' U F U2 L F2 R'", 'B');
    const slot = slots.find(s => s.name === 'FR')!;
    const mine = inspect(pos.start, parseMoves("U2 R F U F D R D F2 D2 R2"), [slot])!;
    const edit = refineOpening(mine, 7)!;
    expect(edit.moves.length).toBeLessThan(mine.moves.length);
    for (const yaw of [0, 1, 2, 3]) {
      const view = position(pos.scramble, pos.bottom, yaw);
      const a = turnPlan(mine, view, yaw), b = turnPlan(edit, view, yaw);
      const link = a.bonds[0];
      expect(pieceColors(view, link.edge)).toBe('BR');
      expect(pieceColors(view, link.slot.corner)).toBe('BYR');
      expect(preserves(b, link, link.from)).toBe(true);
      expect(complete(b.states.at(-1)!, 1, a.targets)).toBe(true);
      const { common, points } = compareRevision(view, a, b, zh => zh);
      expect(common).toBeLessThan(link.from);
      expect(points[0].point.at).toBe(points[1].point.at);
      expect(points[0].point.kind).not.toBe(points[1].point.kind);
    }
  });

  it('replays every handoff in the chosen grip and rehearses progressively earlier checkpoints', () => {
    const keyhole = readDrill(drills.find(d => d.id === 'key')!);
    expect(rehearsalStarts(keyhole.lesson, keyhole.beats)).toEqual([4, 1, 0]);
    const original = readDrill(drills.find(d => d.id === 'split')!).lesson;
    for (const yaw of [0, 1, 2, 3]) {
      const lesson = hold(original, yaw);
      const { pos, guide } = lesson;
      for (let at = 0; at < guide.moves.length; at++) {
        const { start, setup } = continuationStart(pos, guide.moves.slice(0, at));
        expect(applySequence(solvedCubie(), parseMoves(setup))).toEqual(guide.states[at]);
        const resumed = resumeAt(lesson, start)!;
        expect(resumed.at).toBe(at);
        const q = nextQuestion(pos, resumed, zh => zh);
        expect(q.turn).toBe(guide.moves[at]);
        expect(q.ids.some(id => coordinate(start, id) !== coordinate(guide.states[at + 1], id))).toBe(true);
      }
    }
  });

  it('only offers a half-turn question when exactly one face can lift the pair, in every holding', () => {
    const lesson = readDrill(drills.find(d => d.id === 'split')!).lesson;
    for (const yaw of [0, 1, 2, 3]) {
      const view = hold(lesson, yaw);
      const base = simplerPlan(view)!;
      const question = findHalfTurns(base, view.guide)!;
      expect(question.start).toBe(1);
      expect(question.halves.map(h => [h.at, h.still, h.turns.map(o => o.lifted)])).toEqual([
        [1, true, [false, false]], [2, true, [false, false]], [3, false, [true, false]],
      ]);
      expect(question.halves[2].turns[0].after).toEqual(view.guide.states[4]);
      const split = decisions(view.guide).find(b => b.aim === 'split')!;
      const middle = oneTurn(view.guide, split, 1, watch(view.guide, split));
      expect(view.guide.states[middle.from]).toEqual(question.halves[2].turns[0].after);
      expect(middle.focus).toEqual([question.extra.corner, question.extra.edge]);
      expect(choicesFor(view.guide, middle).map(c => c.label).sort()).toEqual(['U', "U'", 'U2']);
      const text = oneTurnText(view.pos, view.guide, split, middle, zh => zh);
      expect(text.why).toContain('两个位置在对角');
      if (!yaw) expect(text.ask).toContain('从左前上方转到右后上方');
      // A solution for another slot is not evidence for splitting this turn.
      expect(findHalfTurns(base, view.shortest)).toBeUndefined();
    }
  });

  it('finds an edit from a personal cross and proves the checkpoint by undoing only the original suffix', () => {
    const base = readDrill(drills.find(d => d.id === 'leave')!).lesson.guide;
    const guide = oneChange(base, 10)!;
    expect(formatMoves(guide.moves)).toBe("D' U2 R2 F U2 F D' B'");
    const { from, oldTo, to } = editBetween(base, guide)!;
    expect([from, oldTo, to]).toEqual([3, 4, 6]);
    const back = applySequence(guide.states.at(-1)!, invertSequence(base.moves.slice(oldTo)));
    expect(back).toEqual(guide.states[to]);
    expect(cross.map(e => coordinate(back, e))).toEqual(cross.map(e => coordinate(base.states[oldTo], e)));
    const target = readDrill(drills.find(d => d.id === 'split')!).lesson;
    expect(buildOn(target, 'R U', '')).toBe(target);
    expect(buildOn(target, formatMoves(base.moves), '').bridge?.result).toBe('edit');
    expect(buildOn(target, formatMoves(guide.moves), '').bridge?.result).toBe('free');
    const deep = buildOn(target, 'U F R2 B2 D2', '');
    expect(deep.bridge?.result).toBe('edit');
    expect(editBetween(deep.bridge!.base, deep.guide)).toMatchObject({ from: 2, oldTo: 4, to: 8 });
    expect(complete(deep.guide.states.at(-1)!, 1)).toBe(true);
    expect(buildOn(target, "U F R2 B2 D2 R U R' U' R U R' U'", '').bridge?.result).toBe('other');
  });

  it('can add a second pair by moving just the missing edge or twisting just one corner before the old finish', () => {
    const get = (id: string) => readDrill(drills.find(d => d.id === id)!).lesson;
    const { shortest, guide } = get('split');
    for (const [base, keep, id, kind] of [[shortest, '2', 'shelter', 'edge'], [guide, '1', 'twist', 'corner']] as const) {
      const result = buildOn(get('blue-two'), formatMoves(base.moves), keep);
      const route = result.guide;
      expect(result.bridge?.result).toBe('edit');
      expect(route.moves).toEqual(get(id).guide.moves);
      expect(findHalfTurns(base, route)).toBeUndefined();
      expect(outcome(route, zh => zh)).toBe('XXCross');
      const edit = editBetween(base, route)!;
      expect(edit.moved).toEqual([edit.extra[kind]]);
      const ids = [...cross, ...route.targets.flatMap(s => [s.corner, s.edge])];
      const changed = ids.filter(i => coordinate(base.states[edit.oldTo], i) !== coordinate(route.states[edit.to], i));
      expect(changed).toEqual(edit.moved);
      if (kind === 'corner') {
        expect(edit).toMatchObject({ from: 5, oldTo: 6, to: 10 });
        expect(route.states.slice(5, 11).map(s => location(s, edit.extra.corner)[0])).toEqual(['D', 'L', 'F', 'F', 'B', 'B']);
        expect(location(base.states[6], edit.extra.corner).sort()).toEqual(location(route.states[10], edit.extra.corner).sort());
      }
    }
  });

  it('lets a learner try just the middle turn and see why the block needs to move aside', () => {
    const drill = drills.find(d => d.id === 'shelter')!;
    for (const turn of [0, 1, 2, 3]) {
      const { lesson: { guide, pos } } = turn ? turnDrill(drill, turn) : readDrill(drill);
      const beat = decisions(guide).find(b => b.aim === 'shelter')!;
      expect(beat.shelter!.changed.length).toBe(2);
      const { rider, changed: [corner], plain } = beat.shelter!;
      const simple = choicesFor(guide, beat).find(choice => choice.moves.length === 1)!;
      expect(simple.correct).toBe(false);
      expect(simple.after).toEqual(plain);
      expect(coordinate(plain, rider)).toBe(coordinate(guide.states[beat.to], rider));
      expect(coordinate(plain, corner)).not.toBe(coordinate(guide.states[beat.to], corner));
      const parts = beat.moves.map((_, n) => oneTurn(guide, beat, n, beat.focus).focus[0]);
      expect(parts).toEqual([corner, rider, corner]);
      if (!turn) expect(feedback(pos, guide, beat, simple, zh => zh)).toContain('蓝黄橙角也跟到了左前上方');
    }
  });

  it('checks the scramble, starting frame and first slot before changing a personal plan', () => {
    const lesson = readDrill(drills.find(d => d.id === 'split')!).lesson;
    const { pos } = lesson;
    const via = "D' U2 R2 F2 D' B'";
    for (const line of [via, "x y D' U2 F2 L2 D' R'", "yD'U2F2L2D'R'"]) {
      expect(readProposal(pos, line, 1)).toEqual({ via, keep: '' });
    }
    expect(readProposal(pos, 'R U', 1)).toEqual({ error: 'edges', edges: 0 });
    expect(readProposal(pos, 'z2 R', 1)).toEqual({ error: 'bottom' });
    for (const bad of ['', 'x y', via + ' x', via + ' M', via + ' Uw', via + ' ?']) {
      expect(readProposal(pos, bad, 1)).toEqual({ error: 'syntax' });
    }
    const paired = "x y D' U2 F2 L U2 L D' R'";
    expect(readProposal(pos, via, 2)).toEqual({ error: 'slot' });
    expect(readProposal(pos, paired, 2, fixedSlots('2,3', 2))).toEqual({ error: 'slot' });
    expect(readProposal(pos, paired, 2, fixedSlots('0,1', 2))).toEqual({ via: formatMoves(lesson.guide.moves), keep: '1' });
    const br = fixedSlots('1', 1)!;
    const adapted = buildOn({ ...lesson, fixed: br }, via, '');
    const base = simplerPlan(adapted)!;
    expect(formatMoves(base.moves)).toBe(via);
    expect(changeToStudy(adapted, base)).toMatchObject({ from: 3, oldTo: 4, to: 6, extra: br[0] });
    expect(adapted.guide.targets).toEqual(br);
    expect(changeToStudy(lesson, simplerPlan(lesson))?.from).toBe(3);
  });

  it('preserves the existing slot and distinguishes an integrated second pair from one appended after the cross', () => {
    for (const [id, label] of [['free', 'XXCross'], ['make', 'XCross+1']]) {
      const base = readDrill(drills.find(d => d.id === id)!).lesson.guide;
      const guide = oneChange(base, 9)!;
      expect(guide.targets).toContain(base.targets[0]);
      expect(outcome(guide, (_, en) => en)).toBe(label);
      expect(guide.detour).toBeUndefined();
      const { oldTo, to } = editBetween(base, guide)!;
      for (const x of base.targets) for (const id of [x.edge, x.corner]) {
        expect(coordinate(base.states[oldTo], id)).toBe(coordinate(guide.states[to], id));
      }
    }
  });

  it('changes the front without changing the physical scramble, selected pieces or recorded turns', () => {
    const source = readDrill(drills.find(d => d.id === 'split')!).lesson;
    const fixed = source.guide.targets;
    const original = remainingScramble(source.pos, source.guide.moves);
    const colors = pieceColors(source.pos, fixed[0].corner);
    for (const yaw of [1, 2, 3]) {
      const { pos, guide, fixed: target } = hold({ ...source, fixed }, yaw);
      expect(pos.scramble).toBe(blueScramble);
      expect(pieceColors(pos, target![0].corner)).toBe(colors);
      expect(remainingScramble(pos, guide.moves)).toBe(original);
      expect(complete(guide.states.at(-1)!, 1, target)).toBe(true);
      expect(turnPlan(guide, source.pos, 4 - yaw).moves).toEqual(source.guide.moves);
      if (yaw === 1) {
        expect(target![0].name).toBe('FR');
        expect(formatMoves(guide.moves)).toBe("D' U2 F2 L U2 L D' R'");
      }
    }
  });

  it('renders the same facelets as the independent simulator, including after taking over a blue scramble', () => {
    const moves = parseMoves("D' U2 R2 F U2 F");
    const cube = new World().cube as Cube;
    for (const bottom of bottoms) {
      const pos = position(blueScramble, bottom);
      const after = trace(pos.start, moves).at(-1)!;
      const resumed = position(remainingScramble(pos, moves), bottom);
      expect(resumed.start).toEqual(after);
      cube.twister.setup(pos.setup + ' ' + formatMoves(moves));
      const colors = Array.from(cube.serialize(), f => CUBE_COLOR_LETTER_FOR_FACE[pos.colors[f as CubeFace]].toLowerCase());
      expect(diagramFacelets(pos, after, allPieces)).toBe(colors.join(''));
      const mask = diagramFacelets(pos, after, [...cross]);
      expect(mask).toMatch(/^[dwyrobg]{54}$/);
      expect(mask.replaceAll('d', '')).toHaveLength(6 + 4 * 2);
      expect([...mask].every((c, i) => c === 'd' || c === colors[i])).toBe(true);
    }
  });

  it('preserves unrelated turns in a personal replay but filters them out of recommendations', () => {
    const { start } = position('R', 'Y');
    const idle = inspect(start, parseMoves("U R'"), [])!;
    expect(hasIdleTurn(idle)).toBe(true);
    const plans = choosePlans(start, 0, { len: 1, sols: [{ m: "U R'", c: '' }, { m: "R'", c: '' }] });
    expect(plans.map(p => formatMoves(p.moves))).toEqual(["R'"]);
  });

  it('needs no tables for completed targets and rejects malformed or oversized input', () => {
    const lesson = makeLesson(position("R R'", 'W'), 2, []);
    expect(lesson.min).toBe(0);
    expect(slotProgress(lesson.pos.start, 2)).toBe(2);
    expect(decisions(lesson.guide)).toEqual([]);
    expect(normalizeInput("U2 R'")).toBe("U2 R'");
    for (const bad of ['', 'R Q2', 'R (U)2000', 'R U '.repeat(31)]) expect(normalizeInput(bad)).toBeNull();
  });
});
