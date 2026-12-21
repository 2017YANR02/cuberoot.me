import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { ACCOUNT_CARD_IDS } from '@cuberoot/shared/site-directory';
import { applyCardOrder } from '@/lib/card-order';

describe('shared card order', () => {
  it('keeps visible account cards in the saved order contract, including legacy IDs', () => {
    const source = readFileSync(new URL('../components/account/AccountSettings.tsx', import.meta.url), 'utf8');
    const keys = [...source.matchAll(/key: '([^']+)'/g)].map(match => match[1]);
    const custom = [...source.matchAll(/\bid: '([^']+)',\s*content:/g)].map(match => match[1]);
    expect(source).toContain('<PetAccountCard />');
    expect(custom).toEqual(['trail-film']);
    const active = [...custom, ...keys];
    expect(ACCOUNT_CARD_IDS.filter(id => active.includes(id)).sort()).toEqual(active.sort());
    expect(ACCOUNT_CARD_IDS.filter(id => !active.includes(id))).toEqual(['pet', 'onboarding', 'team', 'enterprise', 'mcp', 'submissions']);
  });
  const cards = [{ id: 'pet' }, { id: 'wca' }, { id: 'progress' }];
  it('uses source order without saved preferences and handles an empty grid', () => {
    expect(applyCardOrder(cards, [])).toEqual(cards);
    expect(applyCardOrder([], ['pet'])).toEqual([]);
  });
  it('ignores unavailable and duplicate cards while appending newly visible cards', () => {
    expect(applyCardOrder(cards, ['progress', 'admin', 'progress', 'pet']).map(card => card.id))
      .toEqual(['progress', 'pet', 'wca']);
    expect(applyCardOrder(cards.filter(card => card.id !== 'wca'), ['wca', 'progress', 'pet']).map(card => card.id))
      .toEqual(['progress', 'pet']);
    expect(cards.map(card => card.id)).toEqual(['pet', 'wca', 'progress']);
  });
});
