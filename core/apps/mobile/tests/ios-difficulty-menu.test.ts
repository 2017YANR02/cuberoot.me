import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const swift = readFileSync(new URL('../ios/App/App/TimerDifficultyPlugin.swift', import.meta.url), 'utf8');

it('aligns Chinese and English palette labels to the widest Dynamic Type title without clipping', () => {
  const palette = swift.slice(swift.indexOf('private func showColors('), swift.indexOf('private func showOverlay('));
  expect(palette).toContain('label.text = group');
  expect(palette).toContain('label.adjustsFontForContentSizeCategory = true');
  expect(palette).toContain('label.setContentCompressionResistancePriority(.required, for: .horizontal)');
  expect(palette).toContain('label.widthAnchor.constraint(equalTo: firstLabel.widthAnchor)');
  expect(palette).not.toContain('label.widthAnchor.constraint(equalToConstant:');
  expect(swift).toContain('container.contentSize = fitted');
});

// The client suite checks the serialized tree. Keep the UIKit end of the
// bridge recursive and ordered even when only Swift changes in this job.
it('passes the full difficulty tree to UIKit and keeps direct actions selectable', () => {
  expect(swift).toMatch(/button\.menu\s*=\s*UIMenu\(children:\s*menuElements\(options,/);
  const renderer = swift.slice(swift.indexOf('private func menuElements(')).split('private func actionRow')[0];
  expect(renderer).toMatch(/options\.compactMap\s*\{\s*option in/);
  expect(renderer).toMatch(/option\["children"\][^\n]+!children\.isEmpty\s*\{\s*return UIMenu\(title:\s*label,\s*children:\s*menuElements\(children,/);
  expect(renderer).toContain('return UIAction.timerChoice(title: label');
  expect(renderer).toContain('selected: id == selected');
  expect(renderer).toContain('"value": id');
});

it('resizes the existing native controls without dropping a draft or the active palette', () => {
  const configure = swift.slice(swift.indexOf('func configure('), swift.indexOf('private func fieldRow('));
  const content = configure.match(/let content: NSDictionary = (.+)/)?.[1];
  expect(content).toContain('"rows": rows');
  expect(content).not.toMatch(/viewport|swatchLayout|sourceRect/);
  const [layout, rebuild] = configure.split('guard rendered != content else { return }');
  expect(layout).toContain('defer { resize(to: viewport) }');
  expect(layout).not.toMatch(/removeFromSuperview|low =|high =/);
  expect(rebuild).toContain('overlay?.removeFromSuperview()');
  expect(rebuild).toContain('low = steps.firstIndex');
  const overlay = swift.slice(swift.indexOf('class DifficultyOverlay:'));
  expect(overlay).toMatch(/layoutSubviews\(\)[\s\S]*?anchor.convert\(anchor.bounds, to: self\)[\s\S]*?frost.frame = container.frame/);
});

it('retains the latest reopen request until UIKit finishes dismissing and drops abandoned sessions', () => {
  const update = swift.slice(swift.indexOf('private func applyUpdate'), swift.indexOf('@objc func dismiss'));
  expect(update).toMatch(/if self.dismissing \{\s*self.pendingUpdate\?\.resolve\(\)\s*self.pendingUpdate = call\s*return/);
  expect(update.indexOf('if self.dismissing')).toBeLessThan(update.indexOf('parent.presentedViewController'));
  const dismiss = swift.slice(swift.indexOf('@objc func dismiss'), swift.indexOf('func presentationControllerDidDismiss'));
  expect(dismiss).toContain('pending.getString("session") == call.getString("session")');
  expect(dismiss).toMatch(/self.dismissing = true[\s\S]*?editor.dismiss\(animated: true\) \{\s*self.dismissing = false[\s\S]*?self.pendingUpdate = nil\s*self.applyUpdate\(pending\)/);
});

it('presents rare step help on demand, keeping the localized hint separate from the explanation', () => {
  const notice = swift.slice(swift.indexOf('case "notice":'), swift.indexOf('case "range":'));
  expect(notice).toContain('label.text = row["text"] as? String');
  expect(notice).not.toContain('.joined(');
  expect(notice).toContain('UIImage(systemName: "questionmark.circle")');
  expect(notice).toContain('button.accessibilityLabel = help["label"]');
  expect(notice).toMatch(/button.addAction\([\s\S]*?explanation.text = text[\s\S]*?self.showOverlay\([\s\S]*?for: .touchUpInside/);
});
