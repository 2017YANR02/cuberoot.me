// guard-registry: tracked at /dev/guards (app/[lang]/dev/guards/_guards.ts)
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanModalDismiss, violationsFromHookPayload } from '../scripts/hook-detect-modal-dismiss.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : path.endsWith('.tsx') ? [path] : [];
  });
}

describe('modal backdrop dismissal guard', () => {
  it('detects missing wiring, including native dialog layers', () => {
    for (const cls of ['modal-backdrop', 'sim-mask-admin-scrim', 'wca-teacher-dialog-layer']) {
      expect(scanModalDismiss(`<div className="${cls}"><dialog open /></div>`)).toHaveLength(1);
    }
    expect(scanModalDismiss('<div className="foo-overlay"><section role="dialog" /></div>')).toHaveLength(1);
    expect(scanModalDismiss('<div className="modal-backdrop" onClick={undefined} />')).toHaveLength(1);
    expect(scanModalDismiss('<div className="modal-backdrop" {...unrelated} />')).toHaveLength(1);
  });
  it('accepts shared wiring or press handlers and rejects bare clicks', () => {
    for (const hook of ['useModalDismiss', 'useModalBackdrop']) {
      expect(scanModalDismiss(`const props = ${hook}(close, busy); <div className="modal-backdrop" {...props} />`)).toEqual([]);
    }
    expect(scanModalDismiss('<div className="modal-backdrop" onClick={close} />')).toHaveLength(1);
    expect(scanModalDismiss('<dialog onCancel={close} />')).toHaveLength(1);
    expect(scanModalDismiss('<dialog onClick={close} />')).toHaveLength(1);
    expect(scanModalDismiss('const props = useNativeDialogBackdrop(close); <dialog {...props} />')).toEqual([]);
    expect(scanModalDismiss('const props = useModalBackdrop(close); <dialog {...props} onClick={close} />')).toHaveLength(1);
    expect(scanModalDismiss('const props = useModalBackdrop(close); <dialog><div {...props}><section /></div></dialog>')).toEqual([]);
    expect(scanModalDismiss('<div className="modal-backdrop" onPointerDown={close} />')).toEqual([]);
    expect(scanModalDismiss('<div className="modal-backdrop" onMouseDown={close} />')).toEqual([]);
  });
  it('leaves non-modal loading, video and canvas layers alone', () => {
    expect(scanModalDismiss('<><div className="loading-overlay" role="status" /><canvas className="canvas-overlay" /><div className="sim-image-overlay" /></>')).toEqual([]);
  });
  it('accepts embedded modal wiring only when the overlay and shared props use the same branch', () => {
    const binding = 'const backdropProps = useModalDismiss(close, busy); ';
    for (const spread of ['!embedded ? backdropProps : {}', 'embedded ? {} : backdropProps']) {
      expect(scanModalDismiss(`${binding}<div className={embedded ? undefined : "fb-overlay"} {...(${spread})} role={embedded ? undefined : "dialog"} aria-modal={embedded ? undefined : true} />`)).toEqual([]);
    }
    expect(scanModalDismiss(`${binding}<div className={!embedded ? "modal-backdrop" : null} {...(embedded ? {} : backdropProps)} />`)).toEqual([]);
    for (const spread of ['embedded ? backdropProps : {}', '!other ? backdropProps : {}', '!embedded ? unrelated : {}']) {
      expect(scanModalDismiss(`${binding}<div className={embedded ? undefined : "modal-backdrop"} {...(${spread})} />`)).toHaveLength(1);
    }
    expect(scanModalDismiss(`${binding}<div className="modal-backdrop" {...(!embedded ? backdropProps : {})} />`)).toHaveLength(1);
    expect(scanModalDismiss(`${binding}<div className={embedded ? "other-backdrop" : "modal-backdrop"} {...(!embedded ? backdropProps : {})} />`)).toHaveLength(1);
  });
  it('checks reconstructed edits and keeps unrelated paths out of scope', () => {
    const file = 'D:/cube/cuberoot.me/core/packages/client/components/Demo.tsx';
    const source = '<div className="modal-backdrop" onPointerDown={close} />';
    expect(violationsFromHookPayload({ tool_input: { file_path: file, old_string: ' onPointerDown={close}', new_string: '' } }, () => source)).toHaveLength(1);
    expect(violationsFromHookPayload({ tool_input: { file_path: file.replace('/components/', '/tests/'), content: source.replace(' onClick={close}', '') } }, () => '')).toEqual([]);
  });
  it('allows no new unguarded backdrops in any client page or component', () => {
    // Existing screens outside the learning/payment scope, pinned by path, handler
    // kind and class. The hook still scans each one; a second occurrence fails CI.
    const existing = new Set([
      'native app/[lang]/space/cybercab/CybercabWorkshop.tsx cab-workshop',
      'native components/OnboardingGuideModal.tsx onboarding-guide-layer',
      'bare-click app/[lang]/alg/3bld/_components/AlgVideoModal.tsx bld-db-video-backdrop',
      'bare-click app/[lang]/alg/_roux/_components/ui.tsx roux-modal-overlay',
      'bare-click app/[lang]/alg/skewb-trainer/_components/HintModal.tsx sk-modal-overlay',
      'bare-click app/[lang]/music/page.tsx music-dialog',
      'bare-click app/[lang]/scramble/pattern/page.tsx pat-modal-overlay',
      'bare-click app/[lang]/site/SiteEditor.tsx site-editor-backdrop',
      'bare-click app/[lang]/support/SupportContent.tsx sponsor-editor-backdrop',
      'bare-click app/[lang]/tutorial-legacy/_components/CfopTutorialView.tsx cfop-toc-scrim',
      'bare-click components/AdminSubmissionsPanel.tsx alg-subnotify-backdrop',
      'bare-click components/AlgDeleteConfirm.tsx alg-admin-modal-backdrop alg-del-backdrop',
      'bare-click components/InfoTooltip/InfoTooltip.tsx info-modal-overlay',
      'bare-click components/persons/sections/PersonHero.tsx wp-member-dialog',
      'bare-click components/persons/sections/results/ResultChangeEditor.tsx wp-rce-overlay',
    ]);
    const hits = ['app', 'components'].flatMap(dir => walk(join(root, dir))).flatMap(file =>
      scanModalDismiss(readFileSync(file, 'utf8'), file).filter(hit =>
        !existing.delete(`${hit.kind} ${relative(root, file).replaceAll('\\', '/')} ${hit.className.replaceAll('"', '')}`))
        .map(hit => `${relative(root, file)}:${hit.line} ${hit.className}`));
    expect(hits).toEqual([]);
  });
  it('is registered in both Codex command variants', () => {
    const config = JSON.parse(readFileSync(join(root, '../../../.codex/hooks.json'), 'utf8'));
    const hook = config.hooks.PreToolUse.find((entry: { matcher: string }) => entry.matcher === 'apply_patch').hooks[0];
    for (const field of ['command', 'commandWindows']) expect(hook[field]).toContain('hook-detect-modal-dismiss.mjs');
  });
});
