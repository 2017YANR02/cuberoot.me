import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const source = readFileSync(new URL('../src-tauri/src/primary_navigation.m', import.meta.url), 'utf8');

describe('macOS primary navigation presentation states', () => {
  it('hides the native tab group and search button when presentation is covered', () => {
    expect(source).toContain('BOOL covered = [presentation isEqualToString:@"covered"];');
    expect(source).toContain('self.background.hidden = covered;');
    expect(source).toContain('self.searchButton.hidden = covered || search == nil;');
  });

  it('disables hit-testing, controls, and accessibility when presentation is inactive', () => {
    expect(source).toContain('BOOL inactive = [presentation isEqualToString:@"inactive"];');
    expect(source).toContain('BOOL interactive = !covered && !inactive;');
    expect(source).toContain('return self.interactive ? [super hitTest:point] : nil;');
    expect(source).toContain('return self.enabled ? [super hitTest:point] : nil;');
    expect(source).toContain('self.background.interactive = interactive;');
    expect(source).toContain('self.background.accessibilityHidden = !interactive;');
    expect(source).toContain('self.tabGroup.enabled = interactive;');
    expect(source).toContain('setEnabled:interactive && ![item[@"disabled"] isEqual:@YES] forSegment:index');
    expect(source).toContain('self.searchButton.enabled = interactive && search != nil;');
    expect(source).toContain('self.searchButton.accessibilityHidden = !self.searchButton.enabled;');
    expect(source).toMatch(/- \(void\)switchTab:\(NSSegmentedControl \*\)sender [^}]*!sender\.enabled[^}]*!\[sender isEnabledForSegment:index\]\) return;/);
    expect(source).toMatch(/- \(void\)toggleSearch:\(NSButton \*\)sender \{\s*if \(!sender\.enabled\) return;/);
  });
});
