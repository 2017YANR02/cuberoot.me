import { assistantExecutionBoundary } from './site_assistant_execution.js';
import type { AssistantErrorCode, AssistantProgress } from '@cuberoot/shared/site-assistant';
import { currentDiagnosticRequestId, diagnosticLog } from '../observability/request.js';
import { recordAssistantStage, startAssistantPhase } from './site_assistant_monitor.js';
import { startAssistantProgress } from './site_assistant_progress.js';

import { AssistantFailure, assistantFailureCode } from './site_assistant_deadline.js';
export { AssistantFailure, assistantDeadline, assistantFailureCode, type AssistantModelDiagnostic } from './site_assistant_deadline.js';

/** Never log questions, identities, URLs, evidence, provider bodies or credentials. */
export async function assistantStage<T>(stage: 'auth' | 'quota' | 'model' | 'review' | 'data' | 'page' | 'tool' | 'total', run: () => Promise<T>, round?: number, tool?: string, activity?: AssistantProgress['activity'], toolArgs?:unknown): Promise<T> {
  if(['tool','model','review'].includes(stage))await assistantExecutionBoundary();
  const started = performance.now();
  const requestId = currentDiagnosticRequestId();
  diagnosticLog('site_assistant_stage', { requestId, stage, phase: 'start', round });
  let code: AssistantErrorCode | undefined;
  let upstreamStatus: number | undefined;
  const progress = await startAssistantProgress(stage, tool, activity, toolArgs);
  const end = startAssistantPhase(stage);
  let result: T | undefined;
  try { result = await run(); return result; }
  catch (error) { code = assistantFailureCode(error); upstreamStatus=error instanceof AssistantFailure?error.upstreamStatus:undefined; throw error; }
  finally {
    end?.();
    const durationMs = Math.round(performance.now() - started);
    recordAssistantStage(stage, durationMs, !!code, tool);
    diagnosticLog('site_assistant_stage', { requestId, stage, phase: 'end', round, durationMs, code: code ?? 'ok', upstreamStatus }, !!code);
    await progress?.(!!code, result);
  }
}

export function checkAssistantResponse(response: Response, source: 'model' | 'source') {
  const location = response.headers.get('location') ?? '';
  if (response.headers.get('x-cuberoot-verification-required') === '1' || /\/(?:zh\/|en\/)?competition-verify(?:[/?]|$)/.test(location) || (source === 'source' && [401, 403].includes(response.status))) {
    throw new AssistantFailure('source_verification_required',response.status);
  }
  if (!response.ok) {
    const retryAfter = response.headers.get('retry-after');
    const retryAfterMs = retryAfter === null ? undefined : /^\d+(?:\.\d+)?$/.test(retryAfter)
      ? Number(retryAfter) * 1000 : Math.max(0, Date.parse(retryAfter) - Date.now());
    throw new AssistantFailure(source === 'model' ? response.status === 429 ? 'model_rate_limited' : 'model_unavailable' : 'source_unavailable', response.status,
      source === 'model' ? { reason: 'http_error' } : undefined,
      Number.isFinite(retryAfterMs) ? retryAfterMs : undefined);
  }
}
