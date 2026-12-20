import { describe, expect, it } from 'vitest';
import { applyScramble, toFaceletString } from '@cuberoot/shared/timer/reconstruct/state';
import { faceletToCubie } from '@/lib/cube-facelet';
import { stageProgress } from '@cuberoot/shared/cross-progress';
import { customMaskFn, countSids } from '@/components/sim-embed/customStickering';
import { stageStickerColors } from '@cuberoot/puzzle-render-core/engine/nxn/vcStageMask';
import { questionMask, reviewPosition, simulatorLink } from '@/app/[lang]/speed-training/mask';
import { turnFeedback } from '@/lib/speed-training/feedback';
import { inputRhythm } from '@/lib/speed-training/rhythm';
import { LESSONS } from '@/app/[lang]/speed-training/lessons';
import {
  canTurn, checkTurns, earlierFinish, GENG_FIRST, GENG_OFFSET, GENG_SCRAMBLE, GENG_XC, solution,
} from '@cuberoot/shared/speed-training';
import { parseTrainingEvidenceV1, parseTrainingToolConfigForActivity, readSpeedAttempt, SPEED_TRACKS, SPEED_QUESTION_IDS } from '@cuberoot/shared/teaching';
import { trainingToolHref } from '@/lib/teaching-training';

const stickers = (alg: string) => toFaceletString(applyScramble(3, alg));
const measure = (alg: string) => stageProgress(faceletToCubie(stickers(alg)), 3);

describe('classroom exercises', () => {
  for (const track of SPEED_TRACKS) {
    it(track + ' provides playable, distinct questions with reachable goals', () => {
      const list = LESSONS[track];
      expect(list.map(q => q.id)).toEqual(SPEED_QUESTION_IDS[track]);
      expect(new Set(list.map(q => q.id)).size).toBe(list.length);
      for (const q of list) {
        const alg = solution(q);
        expect(new Set(q.answers.map(a => a.label.zh)).size, q.id).toBe(3);
        expect(new Set(q.answers.map(a => a.label.en)).size, q.id).toBe(3);
        expect(alg.split(' ').every(m => canTurn(q, m)), q.id + ' ' + alg).toBe(true);
        expect(checkTurns(q, '').correct, q.id + ' already done').toBe(false);
        expect(checkTurns(q, alg).correct, q.id + ' ' + alg).toBe(true);
        expect(readSpeedAttempt({ speedTrack: track, questionId: q.id, choice: null, moves: alg, correct: true, hinted: false })).toBeTruthy();
        if (track === 'pairs' || track === 'cross') {
          for (const a of q.answers.slice(1)) {
            if (a.moves) expect(checkTurns(q, a.moves).correct, q.id + ' alternate ' + a.moves).toBe(false);
          }
        }
      }
    });
  }

  it('keeps thumbnail, interactive play and /sim on the same masked stickers', () => {
    for (const track of SPEED_TRACKS) for (const q of LESSONS[track]) {
      const { stickerColors, atStep, encoded } = questionMask(q);
      const link = new URL(simulatorLink(q, solution(q)), 'https://example.org').searchParams;
      expect(link.get('setup')).toBe(q.setup);
      expect(link.get('alg')).toBe(solution(q));
      expect(link.get('stickering')).toBe('custom');
      const fromSim = customMaskFn(3, link.get('stickeringMask')!);
      expect(stageStickerColors(3, fromSim), q.id).toEqual(stickerColors);
      expect(stageStickerColors(3, atStep()), q.id).toEqual(stickerColors);
      const count = countSids(encoded);
      expect(count, q.id).toBeLessThan(54);
      expect(count, q.id).toBeGreaterThanOrEqual(9);
      if (track === 'cross') expect(count).toBe(13);
      if (track === 'oll') expect(count).toBe(9);
      if (q.id.startsWith('pair-')) expect(count).toBe(18); // 13 cross stickers and one pair
    }
  });

  it('checks the intended slot and preserves prior work, even if it is masked', () => {
    const first = LESSONS.slot[0];
    // Solve the opposite pair and leave the required front-left slot empty.
    const other = solution(first) + " F' U F R' U R L U L' L' U L";
    expect(measure(first.setup + ' ' + other)).toMatchObject({ crossEdges: 4, complete: 3 });
    expect(checkTurns(first, other).correct).toBe(false);
    expect(checkTurns(first, solution(first) + ' U').correct).toBe(true);
    const pair = LESSONS.pairs[0];
    expect(checkTurns(pair, solution(pair) + " L' U L").correct).toBe(false);
  });

  it('matches the original wide-turn reconstruction and checks each trade-off independently', () => {
    expect(stickers(GENG_OFFSET)).toBe(stickers(GENG_SCRAMBLE + " x' z' D' r R2' D' R U R"));
    expect(measure(GENG_FIRST + " U' B2")).toMatchObject({ crossEdges: 4, level: 0 });
    expect(measure(GENG_FIRST + " D' R2 D")).toMatchObject({ crossEdges: 4, level: 0.5 });
    expect(measure(GENG_OFFSET).crossEdges).toBe(0);
    expect(measure(GENG_OFFSET + ' D')).toMatchObject({ crossEdges: 4, level: 0.5 });
    expect(measure(GENG_FIRST + " D' R U R' D").crossEdges).toBeLessThan(4);
    expect(measure(GENG_XC)).toMatchObject({ crossEdges: 4, level: 1 });
    expect(measure(GENG_XC + " U F' U F R' U' R").complete).toBe(3);
    expect(measure(GENG_XC + " F' U2 F R' U' R").complete).toBe(2);
  });

  it('locates the missing edge and spots a solved stage that the next input undid', () => {
    const down = LESSONS.cross[0];
    expect(earlierFinish(down, 'R R')).toBeNull();
    expect(earlierFinish(down, 'R R D')).toBe(2);
    expect(turnFeedback(down, 'R2 D').zh).toContain('蓝心下方');
    expect(turnFeedback(down, 'R2 U').zh).toContain('省下');
    expect(turnFeedback(LESSONS.cross[3], 'R F').zh).toContain('白色在前面');
    expect(turnFeedback(LESSONS.recon[4], "D'").zh).toContain('黄绿棱');
  });

  it('reveals only the damaged slot if the requested pair was solved but a different pair broke', () => {
    const q = LESSONS.pairs[0];
    const moves = solution(q) + " L' U L";
    const frame = reviewPosition(q, moves);
    expect(frame.slots).toEqual(['FL']);
    expect(frame.focus).toEqual({ wings: ['w', 'gr'], corners: ['wgr'] });
    expect(questionMask(frame).encoded).not.toBe(questionMask(q).encoded);
    expect(countSids(questionMask(frame).encoded)).toBe(19);
    expect(reviewPosition(q, solution(q))).toBe(q);
    const oll = LESSONS.oll[0];
    expect(reviewPosition(oll, 'R').focus).toEqual({ wings: ['w'] });
    expect(reviewPosition(oll, 'U')).toBe(oll);
    const back = reviewPosition(oll, solution(oll) + " R' U R");
    expect(back.angle).toBe('backRight');
    expect(back.focus?.wings).toContain('bo');
  });

  it('requires correct side colours, allows equivalent solutions and never combines unrelated halves', () => {
    expect(checkTurns(LESSONS.cross[0], 'R R').correct).toBe(true);
    expect(checkTurns(LESSONS.cross[0], "R2'").correct).toBe(true);
    expect(checkTurns(LESSONS.cross[0], 'R2 D').correct).toBe(false);
    for (const [id, level] of Object.entries({ zero: 0.5, 'one-half': 1.5, 'two-halves': 2.5, 'three-half': 3.5 })) {
      const q = LESSONS.slot.find(item => item.id === id)!;
      expect(measure(q.setup), id).toMatchObject({ crossEdges: 4, level });
    }
  });
});

describe('teacher assignment boundaries', () => {
  it('preserves existing prediction links and scopes classroom topics to their own activity', () => {
    const config = { schemaVersion: 1, speedTrack: 'pairs' } as const;
    expect(parseTrainingToolConfigForActivity('predict', 'prediction', config)).toEqual(config);
    expect(() => parseTrainingToolConfigForActivity('timer', 'solve', config)).toThrow();
    expect(() => parseTrainingToolConfigForActivity('predict', 'prediction', { ...config, speedTrack: 'unknown' })).toThrow();
    expect(trainingToolHref('predict', 'school', 'a')).toBe('/predict?trainingOrg=school&trainingAssignment=a');
    expect(trainingToolHref('predict', 'school', 'a', config)).toBe('/speed-training?trainingOrg=school&trainingAssignment=a&track=pairs');
    expect(trainingToolHref('predict', 'school', 'a', { ...config, speedMode: 'turn', questionIds: ['hide', 'far'] }))
      .toBe('/speed-training?trainingOrg=school&trainingAssignment=a&track=pairs&trainingMode=turn&list=hide%2Cfar');
  });

  it('keeps observation, input intervals and blind execution separate', () => {
    const payload = { speedTrack: 'cross', questionId: 'chain', hinted: false, correct: true, choice: null,
      moves: "R R U F'", moveTimes: [6240, 6400, 8200, 8430], blind: true };
    const parsed = readSpeedAttempt(payload)!;
    expect(inputRhythm(parsed)).toMatchObject({ htmCount: 3, firstMoveLatencyMs: 6240, at: 2,
      before: 'R', after: 'U', longestPauseMs: 1800 });
    expect(readSpeedAttempt({ ...payload, moveTimes: [0, 1, -1, 2] })).toBeNull();
    expect(readSpeedAttempt({ ...payload, moveTimes: [1, 1, 3, 0] })).toBeNull();
    expect(readSpeedAttempt({ ...payload, moveTimes: [] })).toBeNull();
    expect(readSpeedAttempt({ ...payload, choice: 0, moves: '' })).toBeNull();
    const event = { schemaVersion: 1, source: 'predict', activity: 'prediction', sourceEventId: 'predict:rhythm',
      occurredAt: '2026-12-15T09:57:00Z', durationMs: 8500, metrics: { success: true }, payloadVersion: 1, payload };
    expect(parseTrainingEvidenceV1(event).payload).toEqual(payload);
    expect(() => parseTrainingEvidenceV1({ ...event, durationMs: 2000 })).toThrow();
  });

  it('does not count a hint as independent success or return arbitrary student text', () => {
    const payload = { speedTrack: 'cross', questionId: 'down', hinted: true, choice: 0, moves: '', correct: true };
    expect(readSpeedAttempt({ ...payload, extra: 'private' })).toEqual(payload);
    expect(readSpeedAttempt({ ...payload, choice: null, moves: 'private' })).toBeNull();
    const event = { schemaVersion: 1, source: 'predict', activity: 'prediction', sourceEventId: 'predict:class',
      occurredAt: '2026-12-15T09:57:00Z', metrics: { success: false }, payloadVersion: 1, payload };
    expect(parseTrainingEvidenceV1(event).payload).toEqual(payload);
    expect(() => parseTrainingEvidenceV1({ ...event, metrics: { success: true } })).toThrow();
  });
});
