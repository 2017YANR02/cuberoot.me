import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

function iosSource(name: string) {
  return readFileSync(new URL(`../ios/App/App/${name}`, import.meta.url), 'utf8');
}

it('leaves external displays to UIKit mirroring instead of assigning the app scene delegate', () => {
  const manifest = iosSource('Info.plist');
  expect(manifest).toMatch(/<key>UIWindowSceneSessionRoleApplication<\/key>/);
  expect(manifest).not.toMatch(/<key>UIWindowSceneSessionRoleExternalDisplay\w*<\/key>/);
  // The plist is the source of scene configuration. A runtime override used
  // to attach the main storyboard and timer to every role, including the TV.
  expect(iosSource('AppDelegate.swift')).not.toMatch(/\bconfigurationForConnecting\s+\w+\s*:/);
});

it('detaches restored non-application scenes before opening the app window', () => {
  const connect = iosSource('SceneDelegate.swift').match(/func scene\(\s*_ scene: UIScene,\s*willConnectTo\b[\s\S]*?(?=\n    func |\n})/)?.[0];
  expect(connect).toBeDefined();
  const beforeWindowCreation = connect!.split(/\b(?:UIWindow|CubeRootBridgeViewController)\s*\(/, 1)[0];
  expect(beforeWindowCreation).toMatch(/guard\s+session\.role\s*==\s*\.windowApplication\s+else\s*\{[^}]*window\?\.windowScene\s*=\s*nil[^}]*\breturn\b[^}]*\}/);
});
