import type { AssessmentStage, StageAssessment } from '@cuberoot/shared/timer/stage-assessment';
import { apiUrl } from './api-base';
import { authHeaders, handleApi } from './admin-api';
import { sessionFetch } from './session-fetch';
import type { AccountStage } from './platform-stage-assessment';

export async function accountLearningStage(signal: AbortSignal, stage?: AssessmentStage, initializeOnly = false, assessment?: StageAssessment) {
  return stageRequest(signal, stage === undefined ? undefined : { stage, initializeOnly, assessment });
}

export function selectAccountStage(signal: AbortSignal, stage: AssessmentStage) {
  return stageRequest(signal, { stage, manual: true });
}

async function stageRequest(signal: AbortSignal, body?: { stage: AssessmentStage; initializeOnly?: boolean; assessment?: StageAssessment; manual?: true }) {
  const response = await sessionFetch(apiUrl('/v1/platform/me/learning-stage'), {
    method: body === undefined ? 'GET' : 'PUT',
    headers: authHeaders(body !== undefined), signal, cache: 'no-store',
    body: JSON.stringify(body),
  });
  return handleApi<AccountStage>(response);
}
