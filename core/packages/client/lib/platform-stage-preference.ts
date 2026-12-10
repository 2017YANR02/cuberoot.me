import type { AssessmentStage, StageAssessment } from '@cuberoot/shared/timer/stage-assessment';
import { apiUrl } from './api-base';
import { authHeaders, handleApi } from './admin-api';
import { sessionFetch } from './session-fetch';
import type { AccountStage } from './platform-stage-assessment';

export async function accountLearningStage(signal: AbortSignal, stage?: AssessmentStage, initializeOnly = false, assessment?: StageAssessment) {
  const response = await sessionFetch(apiUrl('/v1/platform/me/learning-stage'), {
    method: stage === undefined ? 'GET' : 'PUT',
    headers: authHeaders(stage !== undefined), signal, cache: 'no-store',
    body: stage === undefined ? undefined : JSON.stringify({ stage, initializeOnly, assessment }),
  });
  return handleApi<AccountStage>(response);
}
