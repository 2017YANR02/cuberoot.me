import { readFile, stat } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { buildInputFingerprint, normalizedRelativePath, outputFingerprint, readBuildState, restoreBuildGraphInputs, walkFiles } from './build-state.mjs';
import { validateNativePages } from './native-page-check.mjs';
import { isReleaseAuditTextFile } from './release-check-lib.mjs';
import { collectDouyinSensitiveApiAudit } from './douyin-audit-lib.mjs';

// Read-only local artifact checks. Platform configuration and device evidence
// cannot be inferred from these files or replaced with environment booleans.
const root = resolve(import.meta.dirname, '..');
const output = join(root, 'dist-douyin');
const failures = [];
async function check(label, action) {
  try { await action(); console.log(`PASS ${label}`); }
  catch (error) { failures.push(label); console.error(`FAIL ${label}: ${error.message}`); }
}
const json = async path => JSON.parse(await readFile(path, 'utf8'));
await check('正式 AppID 与域名校验', async () => {
  const local = await json(join(root, 'project.douyin.config.json'));
  const built = await json(join(output, 'project.config.json'));
  if (!/^tt[0-9a-f]{16,32}$/i.test(local.appid ?? '') || local.appid !== built.appid) throw new Error('缺少正式 AppID 或产物与本机配置不一致');
  if (built.setting?.urlCheck !== true) throw new Error('产物关闭了域名校验');
  if (built.douyinProjectType !== 'native') throw new Error('项目类型不是 native');
  const privatePath = join(output, 'project.private.config.json');
  try {
    const privateConfig = await json(privatePath);
    if (privateConfig.setting?.urlCheck === false) throw new Error('私有配置关闭了域名校验');
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
});
let buildState = null;
let currentSourceFingerprint = '';
let currentOutputFingerprint = '';
let graphInputFiles = [];
await check('源码与产物指纹', async () => {
  buildState = await readBuildState(root, 'douyin');
  if (!buildState) throw new Error('请先运行 build:douyin');
  graphInputFiles = restoreBuildGraphInputs(root, buildState.buildGraphInputs);
  currentSourceFingerprint = await buildInputFingerprint(root, graphInputFiles);
  currentOutputFingerprint = await outputFingerprint(root, output);
  if (buildState.sourceFingerprint !== currentSourceFingerprint
    || buildState.outputFingerprint !== currentOutputFingerprint) throw new Error('源码或产物发生变化，请重新构建');
});
await check('页面完整性与核心原生模板', async () => {
  const app = await json(join(output, 'app.json'));
  if (!Array.isArray(app.pages) || !app.pages.length) throw new Error('缺少页面');
  for (const page of app.pages) {
    if (!/^pages\/[a-z0-9-]+\/index$/.test(page)) throw new Error('无效页面路径');
    for (const extension of ['js', 'json', 'ttml', 'ttss']) await stat(join(output, `${page}.${extension}`));
  }
  const core = (await json(join(root, 'src/douyin/app.json'))).pages;
  const tabs = app.tabBar?.list.map(tab => tab.pagePath);
  if (JSON.stringify(app.pages) !== JSON.stringify(core) || JSON.stringify(tabs) !== JSON.stringify(core.filter(page => page !== 'pages/privacy/index'))) throw new Error('查询页面配置不匹配');
  if (app.workers || app.permission || (await walkFiles(output)).some(path => /\/(workers|pages\/timer)\//.test(path))) {
    throw new Error('查询版不应包含计时器、Worker 或额外权限');
  }
  await validateNativePages(output, core);
});
await check('上传包无源码映射', async () => {
  const files = await walkFiles(output);
  if (files.some(file => file.endsWith('.map'))) throw new Error('包含开发调试 sourcemap');
});
await check('全部登记页面原生', async () => {
  const app = await json(join(output, 'app.json'));
  await validateNativePages(output, app.pages);
});
let declaredCapabilities = [];
await check('敏感能力与隐私边界', async () => {
  const outputFiles = await walkFiles(output);
  const uploadFiles = await Promise.all(outputFiles.map(async (file) => {
    const path = normalizedRelativePath(output, file);
    return { path, source: isReleaseAuditTextFile(path) ? await readFile(file, 'utf8') : null };
  }));
  const sourceFiles = await Promise.all(graphInputFiles.map(async (file) => {
    const path = normalizedRelativePath(root, file);
    return { path, source: isReleaseAuditTextFile(path) ? await readFile(file, 'utf8') : null };
  }));
  const audit = collectDouyinSensitiveApiAudit({
    sourceFiles,
    uploadFiles,
    buildState,
    currentSourceFingerprint,
    currentOutputFingerprint,
  });
  declaredCapabilities = audit.declared;
  if (audit.failures.length) throw new Error(audit.failures.join('；'));
});
if (declaredCapabilities.length) {
  console.log('\n已登记敏感能力（提审前须在抖音后台隐私声明中如实勾选）：');
  for (const item of declaredCapabilities) {
    console.log(`- ${item.label}（${item.apiSummary}，产物：${item.paths.join('、')}）：${item.note}`);
  }
}
console.log('\n仍须人工验收：主体及服务类目、请求/业务域名、隐私声明与授权（含公式库自定义背景相册选图声明）、内容安全、审核账号、真实设备完整流程、反馈中心接收与回复。');
console.log('本检查不上传、不提审；本地检查通过不代表满足全部审核条件。');
if (failures.length) process.exitCode = 1;
