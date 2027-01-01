// 死图守卫:仓库内 raster 图片只许落在各 public/ 资产目录。
// AI 产出的截图 / 调试图一律去 .tmp/png/(已 gitignore),禁 commit 进 core/ 任何非 public/ 路径。
//
// 分层:写入即拦(机器本地全局 hook block-repo-image-write.ps1 / redirect-screenshot.ps1)是第一层,
// .gitignore 的 /core/*.png 等模式挡 git add 是第二层,这条 CI 守卫是仓库常驻兜底 —— 对所有贡献者 / AI
// 生效,无论图是怎么进来的,只要 commit 进了 core/ 非 public/ 位置就红。
//
// 已清零,用硬断言 toEqual([]);真要随仓库带的图片资产请放 public/ 下,或加进 ALLOWLIST。
import { describe, it, expect } from 'vitest';
import { execSync } from 'node:child_process';
import archivedWechat from '@/lib/chat-wechat.json';

const RASTER = /\.(png|jpe?g|webp|gif|bmp|avif)$/i;
const ANDROID_GENERATED_RESOURCE =
  /^core\/apps\/mobile\/android\/app\/src\/main\/res\/(?:drawable(?:-land|-port)?-(?:mdpi|hdpi|xhdpi|xxhdpi|xxxhdpi)\/splash|drawable\/splash|drawable(?:-night)?\/splash_icon|drawable-(?:ldpi|mdpi|hdpi|xhdpi|xxhdpi|xxxhdpi)\/push(?:_small)?|mipmap-(?:mdpi|hdpi|xhdpi|xxhdpi|xxxhdpi)\/ic_launcher(?:_foreground|_round)?)\.png$/;
const IOS_ASSET_CATALOG_RESOURCE =
  /^core\/apps\/mobile\/ios\/App\/(?:App|CubeRootWatch)\/Assets\.xcassets\/[^/]+\.(?:appiconset|imageset)\/[^/]+\.(?:png|jpe?g|webp|gif|bmp|avif)$/i;
const MINIPROGRAM_RUNTIME_ASSET =
  /^core\/apps\/miniprogram\/(?:src\/)?assets\/.+\.(?:png|jpe?g|webp|gif|bmp|avif)$/i;
const DESKTOP_NATIVE_ICON = /^core\/apps\/desktop\/src-tauri\/icons\/.+\.png$/i;
const HARMONY_NATIVE_RESOURCE = /^core\/apps\/harmony\/(?:AppScope|entry\/src\/main)\/resources\/base\/media\/.+\.png$/i;
const DEV_WORKBENCH_LINK_LOGO = /^core\/scripts\/dev-workbench\/link-logos\/[^/]+\.(?:png|jpe?g|webp)$/i;

// 整路径豁免(跨端品牌图标的生成源,由 core/scripts/gen-brand-assets.mjs 统一维护)。
const ALLOWLIST = new Set<string>([
  // Imported by TimerImportSettings through new URL for both Web and installed bundles.
  'core/packages/timer-ui/src/assets/cstimer.png',
  'core/packages/timer-ui/src/assets/dctimer-android.png',
  'core/packages/timer-ui/src/assets/dctimer-ios.png',
  // Shipped with the CubeRoot Dev native device map by 安装 CubeRoot Dev.command.
  'core/assets/dev/alienware-input.webp',
  'core/assets/dev/macbook-input.webp',
  'core/assets/brand/apple-touch-icon.png',
  'core/assets/brand/icon-192.png',
  'core/assets/brand/icon-512.png',
  'core/assets/brand/icon-maskable-512.png',
  // The standalone local workbench serves this branded icon from its own loopback server.
  'core/scripts/dev-workbench/icon.png',
  // render-pet.mjs builds this four-pose atlas for the local workbench's pet-portrait.ts.
  'core/scripts/dev-workbench/office/worker-b2.png',
  // Shared 3D RootBeast center-tab icon bundled by @cuberoot/app-ui and macOS desktop navigation.
  'core/packages/app-ui/src/chat-navigation.png',
]);

// Preserve the owner's withheld originals outside public; only this versioned
// manifest is exempt, not arbitrary images elsewhere in withheld/.
const WITHHELD_WECHAT_ASSETS = new Set(
  archivedWechat.map((item) => `core/packages/client/withheld${item.src}`),
);

function trackedFiles(): string[] {
  // git ls-files 读 index(全部已跟踪路径),CI sparse-checkout 下也能拿到 core/ 全量;
  // 只看路径不读内容,故不依赖工作树是否实际 checkout 了该文件。
  const top = execSync('git rev-parse --show-toplevel', { encoding: 'utf8' }).trim();
  return execSync('git ls-files', { cwd: top, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

describe('No stray raster images under core/ (debug-image guard)', () => {
  const files = trackedFiles();

  it('git ls-files returned a meaningful tree', () => {
    expect(files.length).toBeGreaterThan(100);
  });

  it('limits the withheld exception to the archived WeChat pack, outside public', () => {
    expect(WITHHELD_WECHAT_ASSETS.size).toBe(109);
    for (const file of WITHHELD_WECHAT_ASSETS) {
      expect(file).toMatch(/^core\/packages\/client\/withheld\/chat\/wechat-58b70fb\/(?:0\d{2}|10[0-8])\.png$/);
      expect(files).toContain(file);
      expect(files).not.toContain(file.replace('/withheld/', '/public/'));
    }
  });

  it('every tracked raster under core/ lives in a public/ dir', () => {
    const offenders = files.filter(
      (f) =>
        f.startsWith('core/') &&
        RASTER.test(f) &&
        !f.includes('/public/') &&
        !ANDROID_GENERATED_RESOURCE.test(f) &&
        !IOS_ASSET_CATALOG_RESOURCE.test(f) &&
        !MINIPROGRAM_RUNTIME_ASSET.test(f) &&
        !DESKTOP_NATIVE_ICON.test(f) &&
        !HARMONY_NATIVE_RESOURCE.test(f) &&
        !DEV_WORKBENCH_LINK_LOGO.test(f) &&
        !WITHHELD_WECHAT_ASSETS.has(f) &&
        !ALLOWLIST.has(f),
    );
    expect(
      offenders,
      '发现 core/ 下非 public/ 的 raster 图片(疑似 AI / 调试产出)。\n' +
        'AI 截图 / 调试图请落 .tmp/png/(已 gitignore);合法图片资产放各 public/ 下。\n' +
        '若确为必须随仓库的图片资产,移到 public/ 或加进本测试的 ALLOWLIST。\n命中:\n' +
        offenders.join('\n'),
    ).toEqual([]);
  });
});
