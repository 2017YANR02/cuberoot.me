import type { AiProduction } from '@cuberoot/shared/forum-ai-metadata';

// GB 45438 Appendix E. A disclosure alone is not proof of the producer
// or origin. Only copy production fields read from the source file.
const platform = 'ShanghaiCubeRootTechnologyCo.,Ltd.';

export function propagationMetadata(
  source: AiProduction | null, declared: boolean, propagationId: string,
): string | null {
  if (!source && !declared) return null;
  return JSON.stringify({ AIGC: {
    Label: source?.Label ?? '2',
    ContentProducer: source?.ContentProducer ?? '',
    ProduceID: source?.ProduceID ?? '',
    ReservedCode1: source?.ReservedCode1 ?? '',
    ContentPropagator: platform,
    PropagateID: propagationId,
    ReservedCode2: '',
  } });
}
