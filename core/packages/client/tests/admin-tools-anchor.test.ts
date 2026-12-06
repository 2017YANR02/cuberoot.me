import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const source = readFileSync('components/AuthTokenRefresher.tsx', 'utf8');

it('keeps the environment anchor fixed and animates only a separate surface', () => {
  const anchor = source.slice(source.indexOf('return <aside'), source.indexOf('<style>'));
  expect(anchor).toContain("transform: 'translateX(-21px)'");
  expect(anchor).toContain('width: 42');
  expect(anchor).not.toContain('expanded ?');
  expect(source).toContain('left: -toggleLeft, width: surfaceWidth');
  expect(source).toContain('scaleX(${42 / surfaceWidth})');
  expect(source).not.toMatch(/transition:[^;}]*\b(?:width|left)\s/);
  const toggle = source.slice(source.indexOf('<a ref={toggleRef}'), source.indexOf('</a>', source.indexOf('<a ref={toggleRef}')));
  expect(toggle).not.toContain('transform');
  expect(source).not.toContain('toggleOffset');
});

it('leaves both pet position axes under DeskPet control', () => {
  const toolbar = source.slice(source.indexOf('export function AdminTools'));
  expect(toolbar).not.toMatch(/root\.style\.(?:bottom|right|top|left)\s*=/);
  expect(toolbar).not.toContain('new MutationObserver');
  expect(toolbar).toContain('max-width:calc(100vw - 42px)');
});

it('uses the shared popover surface independently of homepage glass', () => {
  const css = readFileSync('app/[lang]/home-background.css', 'utf8');
  expect(css).not.toMatch(/\.admin-tools\b/);
  for (const shape of ['circle', 'capsule']) {
    expect(source).toContain(`className="admin-tools-surface admin-tools-${shape}" data-site-surface="popover"`);
  }
  expect(source).toMatch(/\.admin-tools-surface\s*\{\s*position:\s*absolute\b/);
});
