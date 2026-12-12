import type { AssistantProvider } from '@cuberoot/shared/site-assistant';
import { assistantOpenAIRegionAllowed } from '@cuberoot/shared/site-assistant-openai';

// Only Qwen is available in mainland China or if GeoIP is inconclusive.
// All other providers require the same confirmed non-mainland region.
export function assistantProviderAllowed(provider: AssistantProvider, country?: string | null) {
  return provider === 'bailian' || assistantOpenAIRegionAllowed(country);
}
