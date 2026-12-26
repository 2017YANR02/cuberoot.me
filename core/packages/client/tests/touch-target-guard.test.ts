// guard-registry: tracked at /dev/guards (app/[lang]/dev/guards/_guards.ts)
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { workspaceFixturePath } from './workspace-fixture-path';

// Compact shared controls keep their visual size and get a 44x44 tap area on
// touch screens through the shared touch-target utility (Apple HIG Layout).
const HERE = dirname(fileURLToPath(import.meta.url));
const CLIENT = join(HERE, '..');
const TIMER_UI = workspaceFixturePath('@cuberoot/timer-ui', 'src');
const APP_UI = workspaceFixturePath('@cuberoot/app-ui', 'src');
const read = (path: string) => readFileSync(path, 'utf8');

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : walk(path);
    return entry.name.endsWith('.tsx') ? [path] : [];
  });
}

describe('touch-target on compact shared controls', () => {
  it('only expands the tap area on touch screens, without moving the control, across web and installed apps', () => {
    const css = read(join(TIMER_UI, 'touch-target.css'));
    expect(css).toContain('@media (pointer: coarse)');
    expect(css).toContain(':where(.touch-target)');
    expect(css).toMatch(/inset-block: min\(0px, \(100% - 44px\) \/ 2\)/);
    expect(css).toMatch(/inset-inline: min\(0px, \(100% - 44px\) \/ 2\)/);
    expect(read(join(CLIENT, 'app/globals.css'))).toContain('@import "@cuberoot/timer-ui/touch-target.css";');
    expect(read(join(APP_UI, 'app.css'))).toContain("@import '@cuberoot/timer-ui/touch-target.css';");
  });

  it.each([
    ['client/components/PageBackLink.tsx', join(CLIENT, 'components/PageBackLink.tsx'), "'back-home', 'touch-target'"],
    ['client/components/PuzzlePicker/PuzzlePicker.tsx', join(CLIENT, 'components/PuzzlePicker/PuzzlePicker.tsx'), 'pp-trigger touch-target'],
    ['client/components/AppearanceToggle.tsx', join(CLIENT, 'components/AppearanceToggle.tsx'), "'theme-toggle-inline', 'touch-target'"],
    ['client/components/LangToggle.tsx', join(CLIENT, 'components/LangToggle.tsx'), 'lang-toggle touch-target'],
    ['client/components/InfoTooltip/InfoTooltip.tsx', join(CLIENT, 'components/InfoTooltip/InfoTooltip.tsx'), 'info-tooltip-trigger touch-target'],
    ['client/components/InfoTooltip/InfoTooltip.tsx (modal close)', join(CLIENT, 'components/InfoTooltip/InfoTooltip.tsx'), 'info-modal-close touch-target'],
    ['timer-ui/src/ClearButton.tsx', join(TIMER_UI, 'ClearButton.tsx'), "'touch-target'"],
    ['timer-ui/src/MoreToggle.tsx', join(TIMER_UI, 'MoreToggle.tsx'), 'more-toggle touch-target'],
    ['timer-ui/src/practice/TrainingSettings.tsx', join(TIMER_UI, 'practice/TrainingSettings.tsx'), 'settings-popover-trigger touch-target'],
    ['timer-ui/src/BoolToggle.tsx', join(TIMER_UI, 'BoolToggle.tsx'), 'bool-toggle-label touch-target'],
    ['timer-ui/src/practice/PillToggle.tsx', join(TIMER_UI, 'practice/PillToggle.tsx'), 'pill-toggle--switch touch-target'],
    ['timer-ui/src/TimerPillToggle.tsx', join(TIMER_UI, 'TimerPillToggle.tsx'), 'timer-222-mode-toggle--switch touch-target'],
    ['timer-ui/src/TimerPuzzlePicker.tsx', join(TIMER_UI, 'TimerPuzzlePicker.tsx'), 'pp-trigger touch-target'],
    ['timer-ui/src/TimerPracticeMethodPicker.tsx', join(TIMER_UI, 'TimerPracticeMethodPicker.tsx'), 'pp-trigger touch-target'],
  ])('%s keeps the touch target', (_name, path, needle) => {
    expect(read(path)).toContain(needle);
  });

  it('gives every title help icon a touch target', () => {
    const offenders: string[] = [];
    for (const root of ['app', 'components']) {
      for (const file of walk(join(CLIENT, root))) {
        for (const match of read(file).matchAll(/className="([^"]*-title-help\b[^"]*)"/g)) {
          if (!match[1].split(/\s+/).includes('touch-target')) offenders.push(`${relative(CLIENT, file)}: ${match[1]}`);
        }
      }
    }
    expect(offenders, `Add touch-target to title help links:\n${offenders.join('\n')}`).toEqual([]);
  });
});
