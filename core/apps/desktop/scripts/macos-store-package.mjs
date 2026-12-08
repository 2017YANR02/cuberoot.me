import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { exportWithAppleCloud } from '../../../scripts/apple-cloud-export.mjs';

const { values } = parseArgs({ options: {
  app: { type: 'string' }, dir: { type: 'string' }, entitlements: { type: 'string' }, help: { type: 'boolean' },
} });
const bundle = 'me.cuberoot.app';
const appName = 'CubeRoot.app';
const packageName = 'CubeRoot.pkg';
const identityKeys = ['CFBundleIdentifier', 'CFBundleShortVersionString', 'CFBundleVersion'];

function readPlist(source, input) {
  return JSON.parse(execFileSync('/usr/bin/plutil', ['-convert', 'json', '-o', '-', source], { input, encoding: 'utf8' }));
}

function verifyPackage(pkg, dir, expected, entitlements) {
  const temp = mkdtempSync(join(dir, 'verification-'));
  try {
    const toc = join(temp, 'toc.xml');
    execFileSync('/usr/bin/xar', ['-f', pkg, `--dump-toc=${toc}`]);
    const encoded = execFileSync('/usr/bin/xmllint', ['--xpath', "string((//*[local-name()='X509Certificate'])[1])", toc], { encoding: 'utf8' });
    const certificate = execFileSync('/usr/bin/openssl', ['x509', '-inform', 'DER', '-noout', '-text'],
      { input: Buffer.from(encoded, 'base64'), encoding: 'utf8' });
    // Apple WWDR policy uses this extension for cloud-managed installer certificates.
    if (!certificate.includes('1.2.840.113635.100.6.1.32:')) throw new Error('The installer is missing the Apple cloud signing certificate extension.');
    const expanded = join(temp, 'package');
    execFileSync('/usr/sbin/pkgutil', ['--expand-full', pkg, expanded]);
    const app = join(expanded, `${bundle}.pkg`, 'Payload', appName);
    execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', app]);
    const signed = execFileSync('/usr/bin/codesign', ['-d', '--entitlements', ':-', app], { stdio: ['ignore', 'pipe', 'ignore'] });
    const actualEntitlements = readPlist('-', signed);
    const info = readPlist(join(app, 'Contents/Info.plist'));
    for (const key of identityKeys) {
      if (info[key] !== expected[key]) throw new Error(`Cloud export changed ${key}.`);
    }
    for (const [key, value] of Object.entries(entitlements)) {
      if (JSON.stringify(actualEntitlements[key]) !== JSON.stringify(value)) throw new Error(`Cloud export changed ${key}.`);
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

function packageStoreApp(source, dir, entitlementsFile) {
  const info = readPlist(join(source, 'Contents/Info.plist'));
  const entitlements = readPlist(entitlementsFile);
  const team = entitlements['com.apple.developer.team-identifier'];
  if (info.CFBundleIdentifier !== bundle || !info.CFBundleShortVersionString || !info.CFBundleVersion
    || !team || entitlements['com.apple.application-identifier'] !== `${team}.${bundle}`
    || entitlements['com.apple.security.app-sandbox'] !== true) {
    throw new Error('Expected a versioned CubeRoot Mac App Store app and its matching sandbox entitlements.');
  }
  const architectures = execFileSync('/usr/bin/lipo', ['-archs', join(source, 'Contents/MacOS', info.CFBundleExecutable)],
    { encoding: 'utf8' }).trim().split(/\s+/);
  if (!architectures.includes('arm64') || !architectures.includes('x86_64')) throw new Error('Build the universal Mac App Store app first.');

  mkdirSync(dir, { mode: 0o700 });
  const archive = join(dir, 'CubeRoot.xcarchive');
  const apps = join(archive, 'Products/Applications');
  const app = join(apps, appName);
  mkdirSync(apps, { recursive: true });
  execFileSync('/usr/bin/ditto', [source, app]);
  execFileSync('/bin/chmod', ['-R', 'a+rX', app]);
  execFileSync('/usr/bin/codesign', ['--force', '--sign', '-', '--identifier', bundle, '--entitlements', entitlementsFile, app]);
  execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', app]);
  const properties = Object.fromEntries(identityKeys.map(key => [key, info[key]]));
  Object.assign(properties, { ApplicationPath: `Applications/${appName}`, Architectures: architectures, SigningIdentity: '-', Team: team });
  const metadata = { ArchiveVersion: 2, Name: 'CubeRoot', SchemeName: 'CubeRoot', ApplicationProperties: properties };
  const archiveInfo = join(archive, 'Info.plist');
  writeFileSync(archiveInfo, execFileSync('/usr/bin/plutil', ['-convert', 'xml1', '-o', '-', '-'], { input: JSON.stringify(metadata) }));
  execFileSync('/usr/bin/plutil', ['-insert', 'CreationDate', '-date', new Date().toISOString().replace(/\.\d+Z$/, 'Z'), archiveInfo]);

  const output = join(dir, 'export');
  const signing = exportWithAppleCloud(archive, output, packageName, team);
  const pkg = join(output, packageName);
  execFileSync('/usr/sbin/pkgutil', ['--check-signature', pkg], { stdio: 'inherit' });
  verifyPackage(pkg, dir, properties, entitlements);
  const pkgSha256 = createHash('sha256').update(readFileSync(pkg)).digest('hex');
  renameSync(pkg, join(dir, packageName));
  writeFileSync(join(dir, 'release.json'), JSON.stringify({ app: bundle, version: info.CFBundleShortVersionString,
    build: info.CFBundleVersion, signing, pkgSha256 }, null, 2) + '\n', { mode: 0o600 });
  console.log(`Cloud-signed Mac App Store package: ${join(dir, packageName)}`);
}

if (values.help) {
  console.log('build:mac-app-store-package --app PATH --dir NEW_RELEASE_DIR [--entitlements PATH]');
} else {
  try {
    if (process.platform !== 'darwin' || !values.app || !values.dir) throw new Error('Use macOS and supply --app and --dir.');
    const entitlements = values.entitlements ? resolve(values.entitlements)
      : resolve(import.meta.dirname, '../src-tauri/Entitlements.appstore.plist');
    packageStoreApp(resolve(values.app), resolve(values.dir), entitlements);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
