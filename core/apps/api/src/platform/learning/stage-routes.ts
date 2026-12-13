import type { Hono } from 'hono';
import { assessmentStages, isStageAssessment, stageFromAo5, type StageAssessment } from '@cuberoot/shared/timer/stage-assessment';
import { requirePlatformActor } from '../auth.js';
import { platformDb, platformQuery } from '../db.js';
import { badRequest } from '../errors.js';
import { privateNoStore } from '../http.js';
import { booleanField, enumField, readJsonObject } from '../validation.js';

async function readStage(userId: number | null) {
  const rows = await platformQuery<{ stage: string; assessment: StageAssessment | null }>(platformDb(),
    'SELECT stage, assessment FROM platform_learning_stage_preferences WHERE user_id = $1', [userId]);
  return rows[0] ?? { stage: null, assessment: null };
}

export function registerStageRoutes(platformLearningRoutes: Hono) {
  platformLearningRoutes.get('/me/learning-stage', async c => {
    privateNoStore(c);
    const actor = await requirePlatformActor(c);
    return c.json(await readStage(actor.userId));
  });
  platformLearningRoutes.put('/me/learning-stage', async c => {
    privateNoStore(c);
    const actor = await requirePlatformActor(c);
    const body = await readJsonObject(c);
    const stage = enumField(body, 'stage', assessmentStages, { required: true });
    const initialize = booleanField(body, 'initializeOnly');
    const manual = booleanField(body, 'manual');
    if (manual && (initialize || body.assessment !== undefined)) {
      return badRequest('A manual stage selection cannot initialize or submit an assessment');
    }
    if (body.assessment !== undefined) {
      if (!isStageAssessment(body.assessment) || stage !== stageFromAo5(body.assessment.ao5Ms)
        || Date.parse(body.assessment.measuredAt) > Date.now() + 300000) {
        return badRequest('Invalid stage assessment');
      }
      const { ao5Ms, solves, measuredAt } = body.assessment;
      await platformQuery(platformDb(), `
        INSERT INTO platform_learning_stage_preferences (user_id, stage, assessment) VALUES ($1, $2, $3::jsonb)
        ON CONFLICT (user_id) DO UPDATE SET stage = EXCLUDED.stage, assessment = EXCLUDED.assessment
        WHERE platform_learning_stage_preferences.assessment IS NULL
          OR platform_learning_stage_preferences.assessment->>'measuredAt' < EXCLUDED.assessment->>'measuredAt'
      `, [actor.userId, stage, { ao5Ms, solves: solves.map(({ ms, penalty }) => ({ ms, penalty })), measuredAt }]);
    } else {
      // Only an explicit choice can override an assessed stage. Keep the five
      // solves and timestamp so replaying the same assessment cannot undo it.
      const onConflict = initialize ? 'DO NOTHING'
        : manual ? 'DO UPDATE SET stage = EXCLUDED.stage'
        : 'DO UPDATE SET stage = EXCLUDED.stage WHERE platform_learning_stage_preferences.assessment IS NULL';
      await platformQuery(platformDb(), `
        INSERT INTO platform_learning_stage_preferences (user_id, stage) VALUES ($1, $2)
        ON CONFLICT (user_id) ${onConflict}
      `, [actor.userId, stage]);
    }
    return c.json(await readStage(actor.userId));
  });
}
