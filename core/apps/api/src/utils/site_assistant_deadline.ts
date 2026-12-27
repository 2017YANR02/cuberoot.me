import type {AssistantErrorCode} from '@cuberoot/shared/site-assistant';

export interface AssistantModelDiagnostic {
  reason: 'empty_output' | 'invalid_json' | 'invalid_schema' | 'output_truncated' | 'unexpected_tool_call' | 'http_error' | 'quota_exhausted' | 'network_error' | 'provider_error' | 'empty_body' | 'provider_cooldown' | 'response_too_large' | 'aborted';
  finishReason?: string;
  issues?: Array<{ path: string; code: string }>;
}

export class AssistantFailure extends Error {
  constructor(public readonly code: AssistantErrorCode, public readonly upstreamStatus?: number,
    public readonly diagnostic?: AssistantModelDiagnostic, public readonly retryAfterMs?: number) { super(code); }
}
export function assistantFailureCode(error: unknown): AssistantErrorCode {
  if (error instanceof AssistantFailure) return error.code;
  if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) return 'timeout';
  return 'unavailable';
}

/** Bound even a stalled quota/provider dependency; late completion cannot start new work. */
export function assistantDeadline<T>(run: () => Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => reject(new AssistantFailure('timeout'));
    if (signal.aborted) { abort(); return; }
    signal.addEventListener('abort', abort, { once: true });
    Promise.resolve().then(run).then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}
