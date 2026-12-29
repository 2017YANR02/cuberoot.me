// guard-registry: tracked at /dev/guards (app/[lang]/dev/guards/_guards.ts)
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const client = fileURLToPath(new URL('../', import.meta.url));

function focusRings(css: string) {
  const found: string[] = [];
  for (const [, selector, rules] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/:focus\b/.test(selector)) continue;
    for (const declaration of rules.split(';')) {
      const match = /^\s*(outline(?:-style|-width)?|box-shadow)\s*:\s*(.*)$/is.exec(declaration);
      if (match && !/^(?:none|0(?:px)?)\s*(?:!important)?\s*$/i.test(match[2])) {
        found.push(selector.trim() + ' { ' + declaration.trim() + ' }');
      }
    }
  }
  return found;
}

describe('keyboard focus without extra frames', () => {
  it('checks wrappers, pseudo-elements and nested media rules without blocking selection states', () => {
    expect(focusRings(`
      @media (width < 700px) { .plan:has(:focus-visible) { outline: 2px solid currentColor; } }
      a:focus-visible::after { box-shadow: 0 0 0 2px red; }
      .photo[data-selected] { outline: 1px solid orange; }
      button:focus-visible { outline: none !important; color: var(--accent); }
    `)).toHaveLength(2);
  });

  it.each(['app/[lang]/membership', 'app/[lang]/learn', 'components/platform'])('%s uses text or icon color for focus', root => {
    const dir = join(client, root);
    const files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter(file => file.endsWith('.css'));
    expect(files.length).toBeGreaterThan(0);
    const violations = files.flatMap(file => focusRings(readFileSync(join(dir, file), 'utf8')).map(rule => file + ': ' + rule));
    expect(violations).toEqual([]);
  });
});
