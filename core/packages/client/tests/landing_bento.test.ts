import { describe, expect, it } from 'vitest';
import {
  buildBentoSectionPlan,
  canSwapBentoCards,
  reorderWithinBentoTier,
} from '@/lib/landing-bento';
import { SECTIONS, WCA_CARDS } from '@/lib/landing-sections';

const sectionById = (id: string) => SECTIONS.find((section) => section.id === id)!;

describe('category overview bento layout and same-tier reordering', () => {
  it('allows reordering only within the same Bento tier and keeps other tiers invariant', () => {
    const ordered = [
      'alg-training',
      'cross-training',
      'comp-sim',
      'recognize',
      'predict',
      'lsll-training',
      'time-attack',
      'roux-training',
      'bld-training',
      'memo',
    ];

    expect(canSwapBentoCards('train', 'cross-training', 'predict')).toBe(true);
    expect(canSwapBentoCards('train', 'lsll-training', 'roux-training')).toBe(true);
    expect(canSwapBentoCards('train', 'alg-training', 'cross-training')).toBe(false);
    expect(canSwapBentoCards('train', 'cross-training', 'comp-sim')).toBe(false);
    expect(canSwapBentoCards('train', 'bld-training', 'lsll-training')).toBe(false);

    expect(reorderWithinBentoTier('train', ordered, 'alg-training', 'cross-training')).toBeNull();
    expect(reorderWithinBentoTier('train', ordered, 'cross-training', 'comp-sim')).toBeNull();

    const next = reorderWithinBentoTier('train', ordered, 'cross-training', 'predict')!;
    expect(next).not.toBeNull();
    expect(next.filter((id) => id === 'cross-training' || id === 'predict')).toEqual(['predict', 'cross-training']);
    expect(next.filter((id) => id === 'comp-sim' || id === 'recognize')).toEqual(['comp-sim', 'recognize']);
    expect(next.filter((id) => ['lsll-training', 'time-attack', 'roux-training'].includes(id))).toEqual([
      'lsll-training',
      'time-attack',
      'roux-training',
    ]);
  });

  it('marks only multi-card same-tier groups as draggable and keeps single-card tiers lock-only', () => {
    const train = sectionById('train');
    const plan = buildBentoSectionPlan({
      sectionId: 'train',
      leadingCards: [],
      primaryCards: train.cards.filter((card) => !card.secondary),
      secondaryGroups: [{ id: 'secondary', label: train.secondaryLabel, cards: train.cards.filter((card) => card.secondary), extraCards: [] }],
      editable: true,
    });

    // Hero card is alone in its tier: lock-only, not draggable.
    expect(plan.draggableIds.has('alg-training')).toBe(false);
    // Multi-card tiers are draggable within their tier.
    for (const id of ['cross-training', 'predict', 'comp-sim', 'recognize', 'lsll-training', 'time-attack', 'roux-training', 'bld-training', 'memo', 'color-test', 'cstimer']) {
      expect(plan.draggableIds.has(id)).toBe(true);
    }

    // If only one card in a tier remains visible, it becomes lock-only too.
    const reduced = buildBentoSectionPlan({
      sectionId: 'train',
      leadingCards: [],
      primaryCards: train.cards.filter((card) => !card.secondary && card.id !== 'predict'),
      secondaryGroups: [],
      editable: true,
    });
    expect(reduced.draggableIds.has('cross-training')).toBe(false);
  });

  it('balances desktop 12-column rows for tool primary (3 or 4 cards), comp, and learn courses', () => {
    const tool = sectionById('tool');
    const toolPrimaryAll = tool.cards.filter((card) => !card.secondary);
    const toolPrimaryThree = toolPrimaryAll.filter((card) => card.id !== 'space');

    const planThree = buildBentoSectionPlan({
      sectionId: 'tool',
      leadingCards: [],
      primaryCards: toolPrimaryThree,
      secondaryGroups: [],
      editable: true,
    });
    expect(planThree.primarySlots.map((slot) => slot.span)).toEqual([6, 3, 3]);
    expect(planThree.draggableIds.has('frame-count')).toBe(false);
    expect(planThree.draggableIds.has('puzzle-solver')).toBe(true);
    expect(planThree.draggableIds.has('calc')).toBe(true);

    const planFour = buildBentoSectionPlan({
      sectionId: 'tool',
      leadingCards: [],
      primaryCards: toolPrimaryAll,
      secondaryGroups: [],
      editable: true,
    });
    expect(planFour.primarySlots.map((slot) => slot.span)).toEqual([6, 6, 6, 6]);
    expect(planFour.draggableIds.has('frame-count')).toBe(false);
    expect(planFour.draggableIds.has('space')).toBe(true);

    const comp = sectionById('comp');
    const calcCard = tool.cards.find((card) => card.id === 'calc')!;
    const compPlan = buildBentoSectionPlan({
      sectionId: 'comp',
      leadingCards: WCA_CARDS,
      primaryCards: comp.cards.filter((card) => !card.secondary),
      secondaryGroups: [{ id: 'secondary', label: comp.secondaryLabel, cards: comp.cards.filter((card) => card.secondary), extraCards: [calcCard] }],
      editable: true,
    });
    expect(compPlan.primarySlots.map((slot) => ({ id: slot.card.id, span: slot.span, rowSpan: slot.rowSpan }))).toEqual([
      { id: 'competitions', span: 5, rowSpan: 2 },
      { id: 'wca-results', span: 7, rowSpan: undefined },
      { id: 'wca-stats', span: 7, rowSpan: undefined },
      { id: 'online-competitions', span: 4, rowSpan: undefined },
      { id: 'contests', span: 4, rowSpan: undefined },
      { id: 'wb', span: 4, rowSpan: undefined },
    ]);
    expect(compPlan.secondaryGroups[0]?.slots.map((slot) => slot.span)).toEqual([6, 6]);
    expect(compPlan.draggableIds.has('prediction')).toBe(false);
    expect(compPlan.draggableIds.has('online-competitions')).toBe(true);

    const learn = sectionById('learn');
    const teachersOnly = learn.cards.filter((card) => card.id === 'teachers');
    const learnPlan = buildBentoSectionPlan({
      sectionId: 'learn',
      leadingCards: [],
      primaryCards: learn.cards.filter((card) => !card.secondary),
      secondaryGroups: [{ id: 'courses', cards: teachersOnly, extraCards: [] }],
      editable: true,
    });
    expect(learnPlan.secondaryGroups[0]?.slots.map((slot) => slot.span)).toEqual([12]);
  });
});
