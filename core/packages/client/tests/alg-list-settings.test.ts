import { workspaceFixturePath } from './workspace-fixture-path';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

describe('shared algorithm list settings', () => {
  it('keeps the view and numeric-ID preferences in the shared settings popover', () => {
    const settings = read('components/AlgListSettings.tsx');
    const shared = readFileSync(workspaceFixturePath('@cuberoot/timer-ui','src','practice','TrainingSettings.tsx'), 'utf8');

    expect(settings).toContain("const ALG_CASE_NUMBERS_KEY = 'alg-show-case-numbers'");
    expect(settings).toContain('useSyncExternalStore');
    expect(settings).toContain('<SettingsPopover');
    expect(shared).toContain('export function SettingsPopover');
    expect(shared).toContain('usePopoverPosition({ open: open && !modal, panelRef, triggerRef');
    expect(shared).toContain('popover="manual"');
    expect(shared).toContain('usePopoverDismiss(open && !modal, () => setOpen(false), rootRef, triggerRef)');
    expect(settings).toContain("value={view === 'full'}");
    expect(settings).toContain("onChange={show => onViewChange(show ? 'full' : 'cards')}");
    expect(settings).toContain("label={tr({ zh: '公式展开', en: 'Expand algorithms' })}");
    expect(settings).toContain('<AlgNotationStyleSelect value={notationStyle} onChange={onNotationStyleChange} />');
    expect(settings).toContain("localStorage.getItem(ALG_CASE_NUMBERS_KEY) === 'true'");
    expect(settings).toContain("label={tr({ zh: '数字编号', en: 'Numeric IDs' })}");
  });

  it('reuses the same anchored popover in the trainer instead of rebuilding it', () => {
    const trainer = readFileSync(workspaceFixturePath('@cuberoot/timer-ui','src','practice','StandardTrainer.tsx'), 'utf8');

    expect(trainer).toContain('<SettingsPopover');
    expect(trainer).toContain('panelClassName="trainer-opts-panel"');
    expect(trainer).not.toContain("import usePanelClamp from '@/hooks/usePanelClamp'");
    expect(trainer).not.toContain('<Settings size={22}');
  });

  it('uses the shared settings on regular and generated case lists', () => {
    const category = read('components/AlgCategoryView.tsx');
    const lsll = read('app/[lang]/alg/lsll/[group]/LsllGroupClient.tsx');

    expect(category).toContain('<AlgListSettings');
    expect(category).toContain('showCaseNumbers && c.number != null');
    expect(lsll).toContain('<AlgListSettings');
    expect(lsll).toContain('showCaseNumbers && <span className="lsll-case-label">');
  });
});
