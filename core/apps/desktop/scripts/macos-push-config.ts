// Print a Tauri override for a signed APNs-capable build. Only public signing
// entitlements are written; the provisioning profile stays at its original path.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const desktop = resolve(import.meta.dirname, '..');

export function pushEntitlements(channel: 'store' | 'direct', base: Record<string, unknown>, profile: Record<string, unknown>) {
  const apsKey = 'com.apple.developer.aps-environment';
  const appKey = 'com.apple.application-identifier';
  const teamKey = 'com.apple.developer.team-identifier';
  const bundle = channel === 'store' ? 'me.cuberoot.app' : 'me.cuberoot.desktop';
  if ((profile[apsKey] !== 'development' && profile[apsKey] !== 'production')
    || typeof profile[teamKey] !== 'string' || !profile[teamKey] || profile[appKey] !== profile[teamKey] + '.' + bundle
    || (base[appKey] !== undefined && base[appKey] !== profile[appKey])
    || (base[teamKey] !== undefined && base[teamKey] !== profile[teamKey])) {
    throw new Error('The profile must authorize this exact Mac signing identity and APNs environment.');
  }
  return { ...base, [appKey]: profile[appKey], [teamKey]: profile[teamKey], [apsKey]: profile[apsKey] };
}

function main(channel: string, source: string) {
  if ((channel !== 'store' && channel !== 'direct') || !source) {
    throw new Error('Usage: macos-push-config.ts store|direct /path/to/Mac.provisionprofile');
  }
  const profile = resolve(source);
  const decoded = execFileSync('security', ['cms', '-D', '-i', profile]);
  const entitlements = JSON.parse(execFileSync('plutil', ['-extract', 'Entitlements', 'json', '-o', '-', '-'],
    { input: decoded, encoding: 'utf8' }));
  const base = readFileSync(join(desktop, 'src-tauri', channel === 'store' ? 'Entitlements.appstore.plist' : 'Entitlements.plist'));
  const settings = JSON.parse(execFileSync('plutil', ['-convert', 'json', '-o', '-', '-'], { input: base, encoding: 'utf8' }));
  const combined = pushEntitlements(channel, settings, entitlements);
  const scratch = resolve(desktop, '../../../.tmp/scratch');
  mkdirSync(scratch, { recursive: true });
  const output = join(mkdtempSync(join(scratch, 'macos-desktop-push-')), 'Entitlements.plist');
  writeFileSync(output, execFileSync('plutil', ['-convert', 'xml1', '-o', '-', '-'], { input: JSON.stringify(combined) }));
  console.log(JSON.stringify({ bundle: { macOS: { entitlements: output, files: { 'embedded.provisionprofile': profile } } } }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv[2], process.argv[3]);
