import { describe, expect, it } from 'vitest';
import { FOOTER_ENTRIES, PRIMARY_CARDS, SEARCH_CARDS, SECTIONS, applyLandingCardOrder, isLandingSearchCardVisible } from '@/lib/landing-sections';
import { applyHomeSectionOrder } from '@/lib/home-section-order';

describe('homepage card order', () => {
  it('ranks measured entries without dropping unknown entries or changing the input', () => {
    const cards = [{ id: 'unknown-a' }, { id: 'memo' }, { id: 'unknown-b' }, { id: 'cstimer' }];
    expect(applyHomeSectionOrder('train', cards, []).map(card => card.id)).toEqual(['cstimer', 'memo', 'unknown-a', 'unknown-b']);
    expect(cards.map(card => card.id)).toEqual(['unknown-a', 'memo', 'unknown-b', 'cstimer']);
    expect(applyHomeSectionOrder('main', cards, [])).toEqual(cards);
  });

  it('migrates only the exact previous saved section order and preserves new manual choices', () => {
    const cards = SECTIONS.find(section => section.id === 'tool')!.cards;
    const compCards = SECTIONS.find(section => section.id === 'comp')!.cards;
    expect(compCards.find(card => card.id === 'online-competitions')?.href).toBe('/competitions');
    const previous = ['contests', 'online-competitions', 'comp-sim', 'frame-count', 'solver', 'mosaic', 'space', 'paper-odyssey', 'paint', 'icon', 'timezone', 'calendar'];
    const ranked = applyHomeSectionOrder('tool', cards, previous);
    expect(ranked.slice(0, 4).map(card => card.id)).toEqual(['calendar', 'mosaic', 'solver', 'space']);
    expect(new Set(ranked.map(card => card.id))).toEqual(new Set(cards.map(card => card.id)));
    const manual = ['timezone', ...previous.filter(id => id !== 'timezone')];
    expect(applyHomeSectionOrder('tool', cards, manual)[0]?.id).toBe('timezone');
  });

  it.each(['platform', 'teaching-management', 'learning-center'])('keeps %s visible but locked for non-admins and searchable only by admins', (id) => {
    const card = SECTIONS.find((section) => section.id === 'learn')?.cards.find((entry) => entry.id === id);
    const searchCard = SEARCH_CARDS.find((entry) => entry.id === id)!;
    expect(card?.lockedForNonAdmin).toBe(true);
    expect(card?.adminOnly).toBeUndefined();
    expect(card?.comingSoon).toBeUndefined();
    expect(searchCard.lockedForNonAdmin).toBe(true);
    expect(isLandingSearchCardVisible(searchCard, false)).toBe(false);
    expect(isLandingSearchCardVisible(searchCard, true)).toBe(true);
  });

  it('applies saved known ids once and appends new cards in source order', () => {
    const cards = SECTIONS.find(({ id }) => id === 'tool')!.cards;
    const ordered = applyLandingCardOrder(cards, ['timezone', 'missing', 'timezone', 'mosaic']);

    expect(ordered.map(({ id }) => id)).toEqual([
      'timezone',
      'mosaic',
      ...cards.map(({ id }) => id).filter((id) => id !== 'timezone' && id !== 'mosaic'),
    ]);
  });

  it('organizes five navigation sections with primary and secondary tiers', () => {
    expect(SECTIONS.map(({ id }) => id)).toEqual(['train', 'comp', 'tool', 'learn', 'other']);
    const compCards = SECTIONS.find(({ id }) => id === 'comp')?.cards;
    const toolCards = SECTIONS.find(({ id }) => id === 'tool')?.cards;
    const learnCards = SECTIONS.find(({ id }) => id === 'learn')?.cards;
    const trainingCards = SECTIONS.find(({ id }) => id === 'train')?.cards;

    expect(PRIMARY_CARDS.some(({ id }) => id === 'comp-sim')).toBe(false);
    expect(compCards?.filter((card) => !card.secondary).map(({ id }) => id)).toEqual([
      'online-competitions',
      'contests',
      'wb',
    ]);
    expect(compCards?.filter((card) => card.secondary).map(({ id }) => id)).toEqual([
      'prediction',
    ]);
    expect(toolCards?.filter((card) => !card.secondary).map(({ id }) => id)).toEqual([
      'frame-count',
      'puzzle-solver',
      'calc',
      'space',
    ]);
    expect(toolCards?.filter((card) => card.secondaryGroup === 'creative').map(({ id }) => id)).toEqual([
      'mosaic',
      'lettering',
      'pattern',
      'draw',
    ]);
    expect(toolCards?.filter((card) => card.secondaryGroup === 'general').map(({ id }) => id)).toEqual([
      'solver',
      'paint',
      'documents',
      'meet',
      'drive',
      'timezone',
      'icon',
      'calendar',
    ]);
    expect(learnCards?.filter((card) => !card.secondary).map(({ id }) => id)).toEqual([
      'regulation',
      'math-hub',
      'cube-history',
      'notation',
    ]);
    expect(learnCards?.filter((card) => card.secondaryGroup === 'guides').map(({ id }) => id)).toEqual([
      'wiki',
      'quiz',
      'why-cube',
    ]);
    expect(learnCards?.filter((card) => card.secondaryGroup === 'courses').map(({ id }) => id)).toEqual([
      'platform',
      'teaching-management',
      'learning-center',
      'teachers',
    ]);
    expect(trainingCards?.filter((card) => !card.secondary).map(({ id }) => id)).toEqual([
      'alg-training',
      'cross-training',
      'f2l-orientation',
      'recognize',
      'predict',
      'comp-sim',
      'lsll-training',
      'time-attack',
      'bld-training',
      'memo',
      'mirror-cross',
      'roux-training',
    ]);
    expect(trainingCards?.filter((card) => card.secondary).map(({ id }) => id)).toEqual([
      'cubing-lab',
      'color-test',
      'blddb',
      'trainer',
      'cstimer',
    ]);
  });

  it('links the knowledge section to the complete notation guide', () => {
    const learnCards = SECTIONS.find(({ id }) => id === 'learn')?.cards;

    expect(learnCards).toContainEqual(expect.objectContaining({
      id: 'notation',
      href: '/notation',
      internal: true,
    }));
  });

  it('moves contact to the footer and keeps community focused without About duplicates', () => {
    const otherCards = SECTIONS.find(({ id }) => id === 'other')?.cards;

    expect(FOOTER_ENTRIES).toContainEqual(expect.objectContaining({
      id: 'contact',
      href: '/contact',
      internal: true,
    }));
    expect(otherCards?.map(({ id }) => id)).toEqual(expect.arrayContaining(['forum', 'site', 'dev', 'feedback', 'music', 'blog']));
    expect(otherCards?.some(({ id }) => ['achievements', 'creator', 'contact'].includes(id))).toBe(false);
  });
});
