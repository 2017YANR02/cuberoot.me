import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const readSwift = (name: string) => readFileSync(new URL(`../ios/App/App/${name}`, import.meta.url), 'utf8');

describe('iOS native modal appearance override and manual entry sync', () => {
  it('applies overrideUserInterfaceStyle on the host window as well as the view controller', () => {
    const scene = readSwift('SceneDelegate.swift');
    expect(scene).toContain('let style: UIUserInterfaceStyle = dark ? .dark : .light');
    expect(scene).toContain('controller.overrideUserInterfaceStyle = style');
    expect(scene).toContain('controller.view.window?.overrideUserInterfaceStyle = style');
  });

  it('applies explicit appearance override, maxLength, and live scramblePlaceholder in TimerManualEntryPlugin', () => {
    const plugin = readSwift('TimerManualEntryPlugin.swift');
    expect(plugin).toContain('dark = call.getBool("dark")');
    expect(plugin).toContain('controller.overrideUserInterfaceStyle = style');
    expect(plugin).toContain('maxLength = (value["maxLength"] as? Int).flatMap { $0 > 0 ? $0 : nil }');
    expect(plugin).toContain('let value = maxLength.map { String(rawValue.prefix($0)) } ?? rawValue');
    expect(plugin).toContain('if let placeholder = call.getString("scramblePlaceholder")');
    expect(plugin).toContain('model.scramblePlaceholder = placeholder');
    expect(plugin).toContain('field.id == "scramble" ? (model.scramblePlaceholder ?? field.placeholder) : field.placeholder');
  });

  it('renders shared event-specific penalties and revokes save while validating changed input', () => {
    const plugin = readSwift('TimerManualEntryPlugin.swift');
    expect(plugin).toContain('call.getArray("penalties", String.self)');
    expect(plugin).toContain('ForEach(config.penalties, id: \\.self)');
    expect(plugin).toMatch(/self\.canSave = false\s+self\.input\[key\] = value/);
    expect(plugin).not.toContain('Text("+2")');
  });

  it('returns the timer menu choice only once the dismissal animation finishes', () => {
    const menu = readSwift('TimerMenuPlugin.swift');
    expect(menu).toContain('button.afterDismissal.append { call.resolve(["id": id]) }');
    expect(menu).toContain('animator.addCompletion(complete)');
  });

  it('exposes each device selection to VoiceOver while keeping the single-choice fallback', () => {
    const menu = readSwift('TimerMenuPlugin.swift');
    expect(menu).toContain('let checked = item["checked"] as? Bool ?? (selection == id)');
    expect(menu).toContain('disabled: disabled, selected: checked');
    expect(menu).toContain('if selected { action.accessibilityTraits.insert(.selected) }');
  });

  it('applies explicit appearance override on SmartCubePickerPlugin and TimerMenuPlugin custom NxN alert', () => {
    const picker = readSwift('SmartCubePickerPlugin.swift');
    expect(picker).toContain('controller.overrideUserInterfaceStyle = style');
    expect(picker).toContain('nav.overrideUserInterfaceStyle = style');

    const menu = readSwift('TimerMenuPlugin.swift');
    expect(menu).toContain('let darkOverride = call.getBool("dark")');
    expect(menu).toMatch(/let alert = UIAlertController\([\s\S]*?alert\.overrideUserInterfaceStyle = darkOverride/);
  });
});

describe('iOS 26 horizontal and sidebar navigation', () => {
  it('shares the appearance policy and preserves original images through sidebar rotation and selection', () => {
    const source = readSwift('PrimaryNavigationPlugin.swift');
    expect(source).toContain('search.image = UIImage(systemName: "magnifyingglass")');
    expect(source.slice(source.indexOf('private struct NavigationSearchButton: View'))).toContain('NavigationIcon(symbol: "magnifyingglass")');
    const regular = source.slice(source.indexOf('class StandardNavigationTabs'), source.indexOf('class SystemNavigationCapsule'));
    const sidebar = source.slice(source.indexOf('class SystemNavigationCapsule'), source.indexOf('private struct NavigationCapsule'));
    for (const host of [regular, sidebar]) {
      expect(host).toContain('item.tabImage(style: overrideUserInterfaceStyle');
      expect(host).toContain('!= overrideUserInterfaceStyle');
    }
    expect(source).toMatch(/control\.overrideUserInterfaceStyle = style\s+control\.apply\(items:/);
    expect(source).toContain('case "chat": return image?.withRenderingMode(.alwaysOriginal)');
    expect(source).toMatch(/case "competition":\s+return image\?\.withTintColor\(style == \.dark \? \.white : \.black, renderingMode: \.alwaysOriginal\)/);
    expect(source).toContain('guard usesAssetImage else { return UIImage(systemName: symbol, withConfiguration: configuration) }');
    expect(sidebar).toContain('image.renderingMode == .alwaysOriginal ? .alwaysOriginal : .alwaysTemplate');
    expect(sidebar).toContain('let preserveOriginal = displayIcon?.renderingMode == .alwaysOriginal');
    expect(sidebar).toContain('selectedImage: preserveOriginal ? displayIcon : nil');
  });
});
