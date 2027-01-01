import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join } from 'node:path';
import sharp from 'sharp';

const require = createRequire(import.meta.url);
const projectIconSources = [
  ['event', '333.svg', ''],
  ['unofficial', 'ivy.svg', 'unofficial-'],
  ['puzzle', 'sphere.svg', 'puzzle-'],
].flatMap(([kind, sample, prefix]) => {
  const directory = dirname(require.resolve(`@cuberoot/event-icon/svg/${kind}/${sample}`));
  return readdirSync(directory).filter(filename => filename.endsWith('.svg')).map(filename => ({
    name: `${prefix}${basename(filename, '.svg')}`,
    path: require.resolve(`@cuberoot/event-icon/svg/${kind}/${filename}`),
  }));
});
export const TIMER_PROJECT_ICONS = projectIconSources.map(({ path }) => path);
const iconsByPage = new Map([
  ['pages/alg-library/index', 'layers'],
  ['pages/players/index', 'user-round-search'],
  ['pages/records/index', 'trophy'],
  ['pages/glossary/index', 'book-open'],
  ['pages/assistant/index', 'message-circle'],
  ['pages/timer/index', 'timer-navigation'],
  ['pages/chat/index', 'chat-navigation'],
  ['pages/competition/index', 'competition-navigation'],
  ['pages/tools/index', 'tools-navigation'],
  ['pages/training/index', 'graduation-cap'],
  ['pages/account/index', 'user-round'],
]);

function tabArtwork(icon) {
  if (icon === 'chat-navigation') return readFile(require.resolve('@cuberoot/app-ui/chat-navigation.png'));
  if (icon === 'timer-navigation' || icon === 'competition-navigation') {
    return readFile(require.resolve(`@cuberoot/app-ui/${icon}.svg`), 'utf8');
  }
  const source = icon === 'tools-navigation' ? '@cuberoot/shared/timer/tools-navigation.svg' : `lucide-static/icons/${icon}.svg`;
  return readFile(require.resolve(source), 'utf8');
}

/** Both native tab bars use local PNGs generated from the same artwork. */
export async function buildTabIcons(outputRoot, tabBar, suffix = '') {
  const directory = join(outputRoot, 'assets', 'tabbar');
  await mkdir(directory, { recursive: true });
  await copyFile(require.resolve('lucide-static/LICENSE'), join(directory, 'LICENSE.txt'));
  return Promise.all(tabBar.list.map(async (tab) => {
    const icon = iconsByPage.get(tab.pagePath);
    if (!icon) throw new Error(`Missing tab icon: ${tab.pagePath}`);
    const artwork = await tabArtwork(icon);
    const iconPath = `assets/tabbar/${icon}${suffix}.png`;
    const selectedIconPath = `assets/tabbar/${icon}${suffix}-selected.png`;
    for (const [path, color] of [[iconPath, tabBar.color], [selectedIconPath, tabBar.selectedColor]]) {
      if (!/^#[\da-f]{6}$/i.test(color)) throw new Error(`Invalid resolved tab color: ${color}`);
      // Keep the mascot full-color and the wide timer uncropped in a square tab icon.
      if (Buffer.isBuffer(artwork)) {
        await sharp(artwork).resize(81, 81).png().toFile(join(outputRoot, path));
      } else if (icon === 'timer-navigation' || icon === 'competition-navigation') {
        // Match the App's CSS masks, including paths with implicit SVG fills.
        const rgb = [1, 3, 5].map(start => parseInt(color.slice(start, start + 2), 16));
        await sharp(Buffer.from(artwork), { density: 243 })
          .resize(81, 81, { fit: 'contain', background: 'transparent' })
          .ensureAlpha().linear([0, 0, 0, 1], [...rgb, 0]).png().toFile(join(outputRoot, path));
      } else {
        await sharp(Buffer.from(artwork.replaceAll('currentColor', color)), { density: 243 })
          .resize(81, 81).png().toFile(join(outputRoot, path));
      }
    }
    return { ...tab, iconPath, selectedIconPath };
  }));
}

export async function buildAccountIcons(outputRoot) {
  const directory = join(outputRoot, 'assets', 'tabbar');
  for (const icon of ['clock-3', 'tools-navigation', 'user-round', 'shield', 'settings', 'log-out', 'chevron-left', 'chevron-right', 'arrow-left', 'monitor', 'moon', 'sun', 'check']) {
    const svg = await tabArtwork(icon);
    for (const [scheme, color] of [['light', '#171717'], ['dark', '#f5f5f5']]) {
      await sharp(Buffer.from(svg.replaceAll('currentColor', color)), { density: 243 })
        .resize(81, 81).png().toFile(join(directory, `${icon}-${scheme}.png`));
    }
  }
}

export async function buildDouyinTimerIcons(outputRoot, selectedColor) {
  const directory = join(outputRoot, 'assets', 'tabbar');
  if (!/^#[\da-f]{6}$/i.test(selectedColor)) throw new Error('Invalid resolved icon color');
  await Promise.all(projectIconSources.map(async ({ name, path }) => {
    const svg = await readFile(path, 'utf8');
    const tinted = svg.replaceAll('currentColor', selectedColor).replace(/<svg\b([^>]*)>/, (tag, attributes) => (
      /\sfill\s*=/.test(attributes) ? tag : `<svg fill="${selectedColor}"${attributes}>`
    ));
    await sharp(Buffer.from(tinted)).resize(81, 81).png().toFile(join(directory, `project-${name}.png`));
  }));
  const toolbarColors = { bluetooth: '#0082fc', 'chevron-left': selectedColor, 'chevron-right': selectedColor };
  for (const icon of ['lightbulb', 'layout-template', 'grip-horizontal', 'move-diagonal-2', 'rotate-ccw',
    'layout-dashboard', 'calendar-days', 'bar-chart-3', 'layers', 'x', 'chevron-down', 'bluetooth', 'timer', 'mic', 'arrow-right', 'pencil', 'eraser', 'trash-2', 'sliders-horizontal', 'skip-back', 'skip-forward', 'play', 'pause',
    'dices', 'trophy', 'palette', 'volume-2', 'database', 'keyboard', 'download', 'info', 'circle-help', 'copy', 'target', 'circle-check', 'flame', 'arrow-right-left',
    'search', 'ellipsis', 'refresh-cw', 'loader-circle']) {
    toolbarColors[`${icon}-light`] = '#171717';
    toolbarColors[`${icon}-dark`] = '#f5f5f5';
  }
  for (const [name, color] of Object.entries(toolbarColors)) {
    const icon = name.replace(/-(light|dark)$/, '');
    const svg = await readFile(require.resolve(`lucide-static/icons/${icon}.svg`), 'utf8');
    await sharp(Buffer.from(svg.replaceAll('currentColor', color)), { density: 243 })
      .resize(81, 81).png().toFile(join(directory, `${name}.png`));
  }
}
