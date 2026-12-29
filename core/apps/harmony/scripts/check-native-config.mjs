import { readFileSync } from 'node:fs';
import ts from 'typescript';

const app = JSON.parse(readFileSync(new URL('../AppScope/app.json5', import.meta.url), 'utf8')).app;
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const backup = JSON.parse(readFileSync(
  new URL('../entry/src/main/resources/base/profile/backup_config.json', import.meta.url),
  'utf8',
));
const secureStore = readFileSync(
  new URL('../entry/src/main/ets/bridge/SecureAuthStore.ets', import.meta.url),
  'utf8',
);
const rawfileResponder = readFileSync(
  new URL('../entry/src/main/ets/web/RawfileResponder.ets', import.meta.url),
  'utf8',
);
const [major, minor, patch] = pkg.version.split('.').map(Number);

if (app.versionName !== pkg.version || app.versionCode !== major * 1_000_000 + minor * 1_000 + patch) {
  throw new Error('Harmony native version must match package.json');
}
if (app.vendor !== 'CubeRoot') throw new Error('Harmony vendor must be CubeRoot');
// Check the strings actually referenced by the permission prompts, in both locales.
const manifest = ts.parseConfigFileTextToJson('module.json5', readFileSync(
  new URL('../entry/src/main/module.json5', import.meta.url), 'utf8',
));
if (manifest.error) throw new Error(ts.flattenDiagnosticMessageText(manifest.error.messageText, '\n'));
const { requestPermissions } = manifest.config.module;
for (const [locale, uses] of Object.entries({
  base: { ACCESS_BLUETOOTH: [/smart cube/i, /timer/i], CAMERA: [/review/i, /match|battle/i] },
  zh_CN: { ACCESS_BLUETOOTH: [/智能魔方/, /计时器/], CAMERA: [/复盘/, /对战/] },
})) {
  const strings = JSON.parse(readFileSync(
    new URL(`../entry/src/main/resources/${locale}/element/string.json`, import.meta.url), 'utf8',
  )).string;
  for (const [permission, patterns] of Object.entries(uses)) {
    const reason = requestPermissions.find(entry => entry.name === `ohos.permission.${permission}`)?.reason;
    const text = strings.find(entry => `$string:${entry.name}` === reason)?.value;
    if (!text || !patterns.every(pattern => pattern.test(text))) {
      throw new Error(`${locale} ${permission} prompt is missing a usage scenario`);
    }
  }
}
if (backup.allowToBackupRestore !== false) throw new Error('Harmony app backup must remain disabled');
if (!secureStore.includes('asset.Accessibility.DEVICE_UNLOCKED')
  || secureStore.includes('asset.Accessibility.DEVICE_FIRST_UNLOCKED')) {
  throw new Error('Harmony secrets must be available only while the device is unlocked');
}
if (!rawfileResponder.includes("const CUBING_WORKER_PREFIX = 'https://localhost/cubing-chunks/'")
  || !rawfileResponder.includes('path = `cubing-chunks/${url.substring(CUBING_WORKER_PREFIX.length)}`')) {
  throw new Error('Harmony must map the shared cubing worker root URL into app rawfiles');
}
const index = readFileSync(new URL('../entry/src/main/ets/pages/Index.ets', import.meta.url), 'utf8');
if (!index.includes('readAppRawfileText(context, \'embedded-layout.js\')')) {
  throw new Error('Harmony must inject the shared embedded layout script into cuberoot.me frames');
}
const viteConfig = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
if (!viteConfig.includes("target: 'chrome103'") || !viteConfig.includes("cssTarget: ['chrome103', 'safari15', 'ios15']")) {
  throw new Error('Harmony Vite config must keep chrome103/safari15/ios15 build targets');
}
if (!viteConfig.includes("'@cuberoot/timer-ui/typography-system.css'")) {
  throw new Error('Harmony Vite config must alias typography.css to system fonts to avoid bundling PingFang/SF fonts');
}
