import { workspaceFixturePath } from './workspace-fixture-path';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';

describe('MoreToggle disclosure semantics', () => {
  it('keeps the original chevron direction and position for specialized triggers', () => {
    const html = renderToStaticMarkup(createElement(MoreToggle, {
      as: 'summary', chevron: 'right', chevronFirst: true,
    }, 'History'));
    expect(html).toContain('data-direction="right"');
    expect(html).toContain('</svg>History</summary>');
    expect(html.match(/<svg/g)).toHaveLength(1);
  });
  it('reserves raw summaries for action popovers', () => {
    const unexpected: string[] = [];
    for (const [dir, base] of [['app',resolve(import.meta.dirname,'../app')], ['components',resolve(import.meta.dirname,'../components')], ['app-ui',workspaceFixturePath('@cuberoot/app-ui','src')], ['timer-ui',workspaceFixturePath('@cuberoot/timer-ui','src')]]) {
      for (const name of readdirSync(base, { recursive: true, encoding: 'utf8' })) {
        if (!name.endsWith('.tsx')) continue;
        const file = `${dir}/${name.replaceAll('\\', '/')}`;
        if (file === 'timer-ui/MoreToggle.tsx') continue;
        const source = readFileSync(resolve(base, name), 'utf8');
        for (const [line] of source.matchAll(/<summary\b[^\n]*/g)) {
          if (file.endsWith('/music/page.tsx') && line.includes('<MoreHorizontal ')) continue;
          if (file.endsWith('/TeacherDirectoryEditor.tsx') && line.includes('className="platform-button"')) continue;
          unexpected.push(file);
        }
      }
    }
    expect(unexpected).toEqual([]);
  });
  it('keeps summary as a direct native details child without a nested button', () => {
    const html = renderToStaticMarkup(createElement('details', { open: true },
      createElement(MoreToggle, { as: 'summary', className: 'section-title' }, 'Advanced'),
      createElement('p', null, 'Content')));
    expect(html).toContain('<details open=""><summary data-animate="true" class="more-toggle-summary section-title">');
    expect(html).not.toContain('<button');
    expect(html.match(/<svg/g)).toHaveLength(1);
    expect(html).not.toContain('aria-expanded'); // Native details owns the state.
  });
  it.each([false, true])('preserves controlled state and button attributes (%s)', expanded => {
    const html = renderToStaticMarkup(createElement(MoreToggle, {
      expanded, disabled: true, 'aria-controls': 'panel', className: 'section-title',
    }, 'Advanced'));
    expect(html).toContain(`aria-expanded="${expanded}"`);
    expect(html).toContain('aria-controls="panel"');
    expect(html).toContain('disabled=""');
    expect(html).toContain('type="button"');
    expect(html.match(/<svg/g)).toHaveLength(1);
  });
  it('does not add default visible text to an icon-only labelled trigger', () => {
    const html = renderToStaticMarkup(createElement(MoreToggle, { expanded: false, 'aria-label': 'Advanced' }));
    expect(html).toContain('aria-label="Advanced"');
    expect(html).not.toContain('More</');
  });
  it('supports disabling motion without leaking a React-only prop to the DOM', () => {
    const html = renderToStaticMarkup(createElement(MoreToggle, { as: 'summary', animate: false }, 'Details'));
    expect(html).toContain('data-animate="false"');
    expect(html).not.toContain(' animate=');
  });
  it('keeps closed controlled content inert and supports eager mounting', () => {
    const lazy = renderToStaticMarkup(createElement(MoreTogglePanel, { expanded: false }, 'Panel content'));
    const eager = renderToStaticMarkup(createElement(MoreTogglePanel, { expanded: false, keepMounted: true }, 'Panel content'));
    expect(lazy).not.toContain('Panel content');
    expect(eager).toContain('Panel content');
    expect(eager).toContain('inert=""');
    expect(eager).toContain('aria-hidden="true"');
  });
});
