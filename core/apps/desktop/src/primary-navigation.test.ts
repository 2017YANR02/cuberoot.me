import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const source = readFileSync(new URL('../src-tauri/src/primary_navigation.m', import.meta.url), 'utf8');

describe('macOS native glass primary navigation presentation states', () => {
  it('hides the native glass tab bar and search capsule when presentation is covered', () => {
    expect(source).toContain('NSString *presentation = [state[@"presentation"] isKindOfClass:NSString.class] ? state[@"presentation"] : nil;');
    expect(source).toContain('BOOL covered = [presentation isEqualToString:@"covered"];');
    expect(source).toContain('self.tabGroup.hidden = covered;');
    expect(source).toContain('self.searchCapsule.hidden = covered || search == nil;');
    expect(source).not.toContain('self.tabGroup.hidden = NO;');
  });

  it('disables hit-testing, controls, and accessibility when presentation is inactive', () => {
    expect(source).toContain('BOOL inactive = [presentation isEqualToString:@"inactive"];');
    expect(source).toContain('BOOL interactive = !covered && !inactive;');
    expect(source).toMatch(/@implementation CubeRootNavigationGroup[\s\S]*?- \(NSView \*\)hitTest:\(NSPoint\)point \{ return self\.interactive \? \[super hitTest:point\] : nil; \}/);
    expect(source).toMatch(/@implementation CubeRootNavigationCapsule[\s\S]*?- \(NSView \*\)hitTest:\(NSPoint\)point \{ return self\.interactive \? \[super hitTest:point\] : nil; \}/);
    expect(source).toContain('tab.enabled = interactive && ![item[@"disabled"] isEqual:@YES];');
    expect(source).toContain('self.searchButton.enabled = interactive && search != nil;');
    expect(source).toContain('self.tabGroup.interactive = interactive;');
    expect(source).toContain('self.searchCapsule.interactive = interactive && search != nil;');
    expect(source).toMatch(/- \(void\)pressTab:\(NSButton \*\)sender \{\s*if \(!self\.tabGroup\.interactive\) return;/);
    expect(source).toMatch(/- \(void\)switchTab:\(NSButton \*\)sender \{\s*if \(!self\.tabGroup\.interactive\) return;/);
    expect(source).toMatch(/- \(void\)toggleSearch:\(NSButton \*\)sender \{\s*if \(!self\.searchCapsule\.interactive \|\| !sender\.enabled\) return;/);
  });
});
