import type { AssistantProvider } from '@cuberoot/shared/site-assistant';
import { assistantOpenAIRegionAllowed } from '@cuberoot/shared/site-assistant-openai';

// Only the dedicated loopback test runner loads the local owner's model
// preference. A browser request cannot select this policy. Never substitute
// a country for a loopback address or enable the OpenAI relay here.
function dailyDeepSeek() {
  return process.env.SITE_ASSISTANT_DAILY_DEEPSEEK === '1'
    && process.env.NODE_ENV !== 'production' && process.argv.includes('--daily')
    && /[\\/]scripts[\\/]dev-assistant\.ts$/.test(process.argv[1] ?? '')
    && process.env.CUBEROOT_LOCAL_DB === '1' && process.env.DB_HOST === '127.0.0.1'
    && process.env.DB_NAME === 'assistant_dev' && process.env.DB_USER === 'daily_assistant'
    && process.env.PORT === '3002' && process.env.SITE_ASSISTANT_PROVIDER === 'deepseek';
}

export function assistantProviderAllowed(provider: AssistantProvider, country?: string | null) {
  if (dailyDeepSeek() && (country == null || assistantOpenAIRegionAllowed(country))) {
    return provider === 'deepseek';
  }
  return provider === 'bailian' || assistantOpenAIRegionAllowed(country);
}
