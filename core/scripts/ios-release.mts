import { spawnSync } from 'node:child_process';
import { constants, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { exportWithAppleCloud } from './apple-cloud-export.mjs';
import { appleAscCommand } from './apple-asc.mjs';

const core = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mobile = join(core, 'apps/mobile');
const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  'build-number': { type: 'string' }, dir: { type: 'string' },
  profile: { type: 'string' }, help: { type: 'boolean' },
} });
const command = positionals[0] ?? 'plan';
const app = 'me.cuberoot.app';
const version = JSON.parse(readFileSync(join(mobile, 'package.json'), 'utf8')).version;
const profile = values.profile ? ['--profile', values.profile] : [];
const scratch = join(core, '../.tmp/scratch');
const project = join(mobile, 'ios/App/App.xcodeproj');
const archiveSettings = ['-project', project, '-scheme', 'App', '-configuration', 'Release', '-destination', 'generic/platform=iOS'];
const watchApp = 'Watch/CubeRootWatch.app';

function run(bin: string, args: string[], capture = false, env?: NodeJS.ProcessEnv): string {
  const result = spawnSync(bin, args, { cwd: core, encoding: 'utf8', env,
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${bin} failed (${result.status ?? result.signal}).`);
  return result.stdout?.trim() ?? '';
}
function asc(args: string[], capture = false) {
  const command = appleAscCommand([...profile, ...args]);
  return run('asc', command.args, capture, command.env);
}
function sha256(path: string) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function readPlist(path: string) {
  return JSON.parse(run('/usr/bin/plutil', ['-convert', 'json', '-o', '-', path], true));
}

function prepareUnsignedArchive(archive: string, settings: Record<string, string>) {
  const parent = dirname(archive);
  const appBundle = join(archive, 'Products/Applications/App.app');
  const team = settings.DEVELOPMENT_TEAM;
  const template = resolve(settings.SRCROOT, settings.CODE_SIGN_ENTITLEMENTS);
  for (const bundle of [join(appBundle, watchApp), appBundle]) {
    const info = readPlist(join(bundle, 'Info.plist'));
    const entitlements = bundle === appBundle ? readPlist(template) : {};
    if (bundle === appBundle) entitlements['aps-environment'] = settings.APNS_ENVIRONMENT;
    entitlements['application-identifier'] = `${team}.${info.CFBundleIdentifier}`;
    entitlements['com.apple.developer.team-identifier'] = team;
    const plist = JSON.stringify(entitlements);
    if (plist.includes('$(')) throw new Error('Unresolved build setting in iOS archive entitlements.');
    const path = join(parent, `${info.CFBundleIdentifier}.entitlements`);
    const xml = spawnSync('/usr/bin/plutil', ['-convert', 'xml1', '-o', '-', '-'], { input: plist });
    if (xml.status !== 0) throw new Error('Could not prepare iOS archive entitlements.');
    writeFileSync(path, xml.stdout);
    const frameworks = join(bundle, 'Frameworks');
    if (existsSync(frameworks)) {
      for (const framework of readdirSync(frameworks)) {
        run('/usr/bin/codesign', ['--force', '--sign', '-', join(frameworks, framework)]);
      }
    }
    run('/usr/bin/codesign', ['--force', '--sign', '-', '--identifier', info.CFBundleIdentifier, '--entitlements', path, bundle]);
  }
  run('/usr/libexec/PlistBuddy', ['-c', `Set :ApplicationProperties:Team ${team}`,
    '-c', 'Set :ApplicationProperties:SigningIdentity -', join(archive, 'Info.plist')]);
}

// Check the exact exported payload, including bundled web assets and frameworks.
function validateIpaFonts(ipa: string, verifySignature = false, archiveTeam?: string) {
  mkdirSync(scratch, { recursive: true });
  const extracted = mkdtempSync(join(scratch, 'ios-release-fonts-'));
  try {
    run('/usr/bin/ditto', ['-x', '-k', ipa, extracted]);
    const appBundle = join(extracted, 'Payload/App.app');
    if (!existsSync(join(appBundle, 'Info.plist'))) throw new Error('Missing Payload/App.app in exported IPA.');
    if (verifySignature) run('/usr/bin/codesign', ['--verify', '--deep', '--strict', appBundle]);
    if (archiveTeam) {
      for (const bundle of [appBundle, join(appBundle, watchApp)]) {
        const id = readPlist(join(bundle, 'Info.plist')).CFBundleIdentifier;
        const entitlements = run('/usr/bin/codesign', ['-d', '--entitlements', ':-', bundle], true);
        const parsed = spawnSync('/usr/bin/plutil', ['-convert', 'json', '-o', '-', '-'], { input: entitlements, encoding: 'utf8' });
        if (parsed.status !== 0) throw new Error(`Could not read signed entitlements for ${id}.`);
        const signed = JSON.parse(parsed.stdout);
        if (signed['application-identifier'] !== `${archiveTeam}.${id}` || signed['get-task-allow'] !== false
          || (bundle === appBundle && signed['aps-environment'] !== 'production')) {
          throw new Error(`Unexpected distribution entitlements for ${id}.`);
        }
      }
    }
    run('/System/Library/Frameworks/ApplicationServices.framework/Frameworks/ATS.framework/Support/FontValidator', [
      '-platform', 'iOS', '-level', 'minimum', '-appleFonts', '-reportType', 'detailed',
      '-quiet', '-relativePath', '-onlyFailures', appBundle,
    ]);
  } finally {
    rmSync(extracted, { recursive: true, force: true });
  }
}

function exportRelease(dir: string) {
  const archive = join(dir, 'App.xcarchive');
  const ipa = join(dir, 'App.ipa');
  const receiptPath = join(dir, 'release.json');
  if (existsSync(ipa) || existsSync(receiptPath)) throw new Error('This release directory already has an IPA or receipt.');
  const receipt = JSON.parse(readFileSync(join(dir, 'source.json'), 'utf8'));
  if (receipt.app !== app || !existsSync(archive)) throw new Error('Expected a CubeRoot source receipt and Xcode archive.');
  run('/usr/bin/codesign', ['--verify', '--deep', '--strict', join(archive, 'Products/Applications/App.app')]);
  const attempt = mkdtempSync(join(dir, 'export-'));
  const exportDir = join(attempt, 'output');
  const certificate = exportWithAppleCloud(archive, exportDir, 'App.ipa', receipt.archiveTeam);
  const exportedIpa = join(exportDir, 'App.ipa');
  const ipaInfo = asc(['ipa-info', '--path', exportedIpa, '--output', 'json'], true);
  const identity = JSON.parse(ipaInfo);
  if (identity.bundleId !== receipt.app || identity.version !== receipt.version || identity.buildNumber !== receipt.build) {
    throw new Error('Exported IPA bundle ID, version or build number does not match the release. Nothing uploaded.');
  }
  validateIpaFonts(exportedIpa, true, receipt.archiveTeam);
  const ipaSha256 = sha256(exportedIpa);
  copyFileSync(exportedIpa, ipa, constants.COPYFILE_EXCL);
  rmSync(exportedIpa);
  writeFileSync(join(dir, 'ipa-info.json'), ipaInfo + '\n', { mode: 0o600 });
  writeFileSync(receiptPath, JSON.stringify({ ...receipt, ipaSha256, appleFontsValidated: true, signing: certificate }, null, 2),
    { mode: 0o600, flag: 'wx' });
  console.log(`Archive and cloud-signed IPA saved to ${dir}. Nothing uploaded.`);
}

try {
  if (values.help) {
    console.log('ios:release [plan|status|archive|export|upload] [--build-number N] [--dir PATH] [--profile NAME]\n'
      + 'Default plan is offline. archive builds and exports using Apple cloud signing. export retries an existing archive. upload sends the recorded IPA to Apple.');
  } else if (positionals.length > 1 || !['plan', 'status', 'archive', 'export', 'upload'].includes(command)) {
    throw new Error('Unknown command. Use --help.');
  } else if (command === 'status') {
    asc(['--read-only', 'status', '--app', app, '--platform', 'IOS', '--output', 'table']);
  } else if (command === 'plan') {
    console.log(JSON.stringify({ app, version, steps: [
      'asc auth login (system Keychain); ios:release status',
      'ios:release archive --build-number <unused number> [--dir <new directory>] (Apple cloud signing)',
      'Review archive, privacy report and release.json; complete device acceptance',
      'ios:release upload --dir <same directory> [--profile <name>]',
    ], notes: 'Upload waits for Apple processing; it does not assign testers, answer compliance, or submit App Review.' }, null, 2));
  } else if (command === 'archive') {
    if (process.env.CUBEROOT_PUSH_ACCEPTANCE === '1') throw new Error('Push acceptance mode cannot be archived for release.');
    if (process.platform !== 'darwin') throw new Error('Archive requires macOS and Xcode.');
    const build = values['build-number'];
    if (!build || !/^[1-9]\d{0,3}(?:\.\d{1,2}){0,2}$/.test(build)) {
      throw new Error('Supply an unused Apple build number with --build-number (up to 4.2.2 digits).');
    }
    const dir = resolve(values.dir ?? join(homedir(), 'Library/Developer/CubeRootReleases', `ios-${version}-${build}`));
    if (existsSync(dir)) throw new Error('Release directory already exists; choose a new --dir. Existing artifacts are preserved.');
    run('node', [join(core, 'scripts/mobile-ios-toolchain.mjs'), 'doctor']);
    asc(['version']);
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const settings = JSON.parse(run('/usr/bin/xcodebuild', [...archiveSettings, '-showBuildSettings', '-json'], true))
      .find(entry => entry.target === 'App')?.buildSettings;
    if (!settings?.DEVELOPMENT_TEAM || !settings.CODE_SIGN_ENTITLEMENTS || settings.APNS_ENVIRONMENT !== 'production') {
      throw new Error('The App Release scheme needs a signing team and production APNs entitlements.');
    }
    const receipt = { app, version, build, sourceCommit: run('git', ['rev-parse', 'HEAD'], true),
      sourceStatus: run('git', ['status', '--porcelain'], true), createdAt: new Date().toISOString(), archiveTeam: settings.DEVELOPMENT_TEAM };
    writeFileSync(join(dir, 'source.json'), JSON.stringify(receipt, null, 2), { mode: 0o600 });
    run('pnpm', ['--filter', '@cuberoot/mobile', 'cap:sync:ios']);
    if (existsSync(join(mobile, 'ios/App/App/public/push-acceptance.json'))) throw new Error('Push acceptance assets cannot be archived.');
    const archive = join(dir, 'App.xcarchive');
    run('/usr/bin/xcodebuild', ['archive', ...archiveSettings, '-archivePath', archive,
      `CURRENT_PROJECT_VERSION=${build}`, 'CODE_SIGNING_ALLOWED=NO']);
    prepareUnsignedArchive(archive, settings);
    exportRelease(dir);
  } else if (command === 'export') {
    if (!values.dir) throw new Error('export requires --dir from a completed Xcode archive.');
    exportRelease(resolve(values.dir));
  } else {
    if (!values.dir) throw new Error('upload requires --dir from a completed archive.');
    const dir = resolve(values.dir);
    const ipa = join(dir, 'App.ipa');
    const receipt = JSON.parse(readFileSync(join(dir, 'release.json'), 'utf8'));
    if (receipt.app !== app || receipt.ipaSha256 !== sha256(ipa)) throw new Error('Release identity or IPA checksum mismatch.');
    // Older release receipts predate the archive-time font check.
    if (receipt.appleFontsValidated !== true) validateIpaFonts(ipa);
    const upload = asc(['builds', 'upload', '--app', app, '--ipa', ipa, '--wait', '--output', 'json'], true);
    writeFileSync(join(dir, 'upload.json'), upload + '\n', { mode: 0o600 });
    console.log(upload);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
