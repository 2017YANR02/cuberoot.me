import type { AssistantAlgorithmCard } from '@cuberoot/shared/site-assistant';
import { toMoveStringStrict } from '@cuberoot/shared/alg-notation';
import { buildSimQuery } from './sim-recon-link';
import { algorithmOverviewCards, algorithmOverviewSets, createAssistantAlgorithmLoader } from '@cuberoot/shared/site-assistant-algorithms';
import type { AlgCatalogSnapshot, AlgFile } from '@cuberoot/shared/alg-types';
import type { AssistantTurn } from '@/components/SiteAssistantDialog';
import { apiUrl } from './api-base';

/** Older completed replies can contain just the explanation, including on restore. */
export function missingOverviewExamples(turn: AssistantTurn, lang: 'zh'|'en') {
  const result = turn.result;
  if (!result?.answer || result.navigation || turn.partial || turn.images?.length || turn.references?.length ||
      (turn.endState && turn.endState !== 'complete') || (turn.deliveryState && turn.deliveryState !== 'completed')) return;
  const targets = algorithmOverviewSets(turn.question).filter(({puzzle,set}) =>
    !result.artifacts?.some(a => (a.kind === 'algorithms' && a.puzzle === puzzle && a.set === set) ||
      (a.kind === 'table' && a.links?.some(link => link?.startsWith(`/alg/${puzzle}/${set}/`)))));
  if (!targets.length) return;
  return algorithmOverviewCards(targets, lang, async puzzle => {
    const { readAlgLibrary } = await import('./alg-library-cache');
    return readAlgLibrary<AlgCatalogSnapshot>(`assistant-overview:${puzzle}`, async () => {
      const response = await fetch(apiUrl(`/v1/alg/sets/${puzzle}/catalog`), {signal:AbortSignal.timeout(5000)});
      if (!response.ok) throw new Error('Algorithm catalog unavailable');
      const catalog: AlgCatalogSnapshot = await response.json();
      if (catalog.puzzle !== puzzle || !Array.isArray(catalog.sets)) throw new Error('Invalid algorithm catalog');
      return catalog;
    });
  });
}

export function assistantAlgorithmDiagramOptions(puzzle: AssistantAlgorithmCard['puzzle']) {
  return { fullState: puzzle === '5x5' || puzzle === '6x6' || puzzle === 'sq1', sq1SideBySide: puzzle === 'sq1' };
}

// Read the same public snapshot used by the assistant tool, without model calls.
export const loadNextAssistantAlgorithm = createAssistantAlgorithmLoader(async (puzzle, set) => {
  const response = await fetch(apiUrl(`/v1/alg/sets/${encodeURIComponent(puzzle)}/${encodeURIComponent(set)}`), {signal: AbortSignal.timeout(10000)});
  if (!response.ok) throw new Error('Algorithm library unavailable');
  return await response.json() as AlgFile;
});

/** A diagram with an explicit setup starts there. Otherwise the selected
 * solution defines the case by its inverse, just as in the thumbnail. */
export function assistantCardPlayback(card: AssistantAlgorithmCard): string | undefined {
  if (card.puzzle !== '3x3') return;
  // Check repetition sizes before expanding stored annotations during rendering.
  if ([card.alg, card.setup ?? ''].some(text => text.length > 1200 || /\)\d{2}|\([^()]*\(/.test(text))) return;
  try {
    const moves = toMoveStringStrict(card.alg);
    const setup = card.setup ? toMoveStringStrict(card.setup) : '';
    if (!moves || (card.setup && !setup)) return;
    const params = new URLSearchParams(buildSimQuery('3', setup, moves));
    if (setup) params.set('anchor', 'start');
    return '/sim?' + params.toString();
  } catch {
    return;
  }
}
