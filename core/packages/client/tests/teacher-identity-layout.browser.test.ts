import { expect as browserExpect, chromium, type Page } from '@playwright/test';
import { mkdir, readFile, readdir, unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { identityLayoutSpec, tileSize } from '@cuberoot/shared/platform';

const base = process.env.IDENTITY_LAYOUT_URL;
const userAgent = 'CubeRoot/1.0 (teacher-layout)';
const formats = [
  [2, .5], [1, 1], [2, 1], [1, 1.5], [1, 2], [2, 1.5], [2, 2],
  [2, 1, 'cover'], [2, 1.5, 'cover'], [2, 2, 'cover'],
  [2, 1, 'editorial'], [2, 1.5, 'editorial'], [2, 2, 'editorial'],
] as const;
const variants = ['light', 'dark'] as const;
const devices = ['desktop', 'mobile'] as const;
type MatrixCase = { format: typeof formats[number]; complete: boolean; theme: typeof variants[number]; device: typeof devices[number] };
const photo = { id: 8101, url: '/images/overview/cubing-cover-v1.webp', kind: 'portrait', captionZh: '', captionEn: '' };
const artifactPath = resolve(process.cwd(), '../../../.tmp/png/identity-sizes');
const fixtureName = (complete: boolean) => complete ? '林晓明' : '周明';
const fileName = ({ format: [w, h, variant], complete, theme, device }: MatrixCase) =>
  `${variant ?? 'auto'}-${w}x${h}-${complete ? 'A' : 'B'}-${theme}-${device}.png`;

function withFixture(flight: string, { format: [w, h, variant], complete }: MatrixCase) {
  const grid = { x: 0, y: 0, w, h };
  const { slot } = identityLayoutSpec(tileSize(grid), { kind: 'identity', variant }).photo;
  const profilePatch = {
    nameZh: fixtureName(complete), nameEn: complete ? 'Alex Lin' : '',
    locationZh: complete ? '上海' : '', locationEn: complete ? 'Shanghai' : '',
    teachingMode: 'both',
    specialtiesZh: complete ? ['三阶', '单手', '盲拧', '速拧入门', '比赛准备'] : ['三阶'],
    specialtiesEn: complete ? ['3×3', 'One-handed', 'Blindfolded', 'Beginners', 'Competition preparation'] : ['3×3'],
    descriptionZh: complete ? '我在上海教魔方，帮助零基础学员建立复原思路，也陪伴进阶选手找到更稳定的练习节奏。\n\n我会按学员目标制定练习计划，从基本指法、观察和连贯性开始，并结合比赛模拟复盘。线上课程提供练习记录和逐步讲解，线下课堂也会演示不同解法的取舍。' : '',
    descriptionEn: '', website: complete ? 'https://cuberoot.me' : '', wcaId: complete ? '2017YANR02' : '',
    contacts: complete ? { email: 'teacher@example.test' } : {}, images: complete ? [photo] : [],
    instructorStatus: complete ? 'active' : undefined,
    profileLayout: { version: 1, template: 'bento', blocks: [
      { kind: 'identity', variant, grid, mobileGrid: { ...grid, w: Math.min(w, 2) },
        ...(complete && { stylePhotos: { [slot]: photo.id } }) },
      ...(complete ? ['about', 'contact'].map(kind => ({ kind })) : []),
    ] },
  };
  return flight.replace(/"profile":(\{"id":1,"kind":"teacher".*?"updatedAt":"[^"]+"\}),"courses":(\[.*?\]),"scripts":/g,
    (_, profile: string, courses: string) => '"profile":' + JSON.stringify({ ...JSON.parse(profile), ...profilePatch })
      + ',"courses":' + (complete ? courses : '[]') + ',"scripts":');
}

async function inspectCard(page: Page) {
  return page.locator('#identity .identity-card-frame').evaluate(card => {
    const bounds = card.getBoundingClientRect();
    const copy = card.querySelector('.identity-card-copy')!;
    const visible = [...card.querySelectorAll<HTMLElement>('[data-identity-field]')].filter(node => node.getClientRects().length);
    const textFields = visible.filter(node => node.dataset.identityField !== 'photo');
    const overlap: string[] = [];
    const textBoxes = textFields.map(node => node.getBoundingClientRect());
    for (const [i, a] of textBoxes.entries()) for (const [j, b] of textBoxes.entries()) {
      if (j <= i) continue;
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
          Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
        overlap.push(`${textFields[i].dataset.identityField}/${textFields[j].dataset.identityField}`);
      }
    }
    const overflow: string[] = [];
    const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const element = node.parentElement!;
      if (!node.textContent?.trim() || element.closest('[aria-hidden=true], .identity-fill-probe') || !element.getClientRects().length) continue;
      const range = new Range();
      range.selectNodeContents(node);
      const clamp = element.closest('.identity-intro');
      const clipBottom = clamp?.getBoundingClientRect().bottom ?? bounds.bottom;
      for (const rect of range.getClientRects()) {
        if (clamp && rect.top >= clipBottom - 1) continue;
        if (rect.top < bounds.top - 1 || rect.bottom > clipBottom + 1 || rect.bottom > bounds.bottom + 1) {
          overflow.push(node.textContent.trim().slice(0, 50));
        }
      }
    }
    const region = card.querySelector('.identity-card-photo');
    const photo = region?.getBoundingClientRect();
    const emptyPhoto = region?.getAttribute('data-empty') === 'true';
    const photoArea = photo ? [photo.width / bounds.width, photo.height / bounds.height] : [];
    const photoEdge = card.getAttribute('data-photo-edge');
    const topFlush = !!photo && Math.max(Math.abs(photo.top - bounds.top),
      Math.abs(photo.left - bounds.left), Math.abs(photo.right - bounds.right)) < 1;
    const photoFits = Boolean(photo && photo.left >= bounds.left - 1 && photo.top >= bounds.top - 1 &&
      photo.right <= bounds.right + 1 && photo.bottom <= bounds.bottom + 1);
    if (photo && photoEdge !== 'full' && textBoxes.some(box =>
      Math.min(photo.right, box.right) - Math.max(photo.left, box.left) > 1 &&
      Math.min(photo.bottom, box.bottom) - Math.max(photo.top, box.top) > 1)) overlap.push('photo/text');
    const img = card.querySelector<HTMLImageElement>('.identity-card-photo img');
    const mark = card.querySelector('.identity-photo-monogram')?.getBoundingClientRect();
    const markFits = Boolean(photo && mark && mark.width > 0 && mark.height > 0 &&
      mark.left >= photo.left + 2 && mark.right <= photo.right - 2 &&
      mark.top >= photo.top + 2 && mark.bottom <= photo.bottom - 2);
    const intro = card.querySelector('.identity-fill > .identity-intro');
    const introBox = intro?.getBoundingClientRect();
    const objectPosition = img && getComputedStyle(img).objectPosition;
    const storyBox = card.querySelector('.identity-fill')!.getBoundingClientRect();
    const introLines = intro && introBox ? Math.round(introBox.height / parseFloat(getComputedStyle(intro).lineHeight)) : 0;
    const introCentered = !introBox || Math.abs((introBox.top + introBox.bottom - storyBox.top - storyBox.bottom) / 2) < 1;
    const footer = card.querySelector('.identity-footer')!.getBoundingClientRect();
    const compactAnchored = Boolean(photo && Math.abs(photo.top - bounds.top - parseFloat(getComputedStyle(copy).paddingBottom)) < 1 &&
      Math.abs(bounds.bottom - footer.bottom - parseFloat(getComputedStyle(copy).paddingBottom)) < 1);
    const badge = card.querySelector('.identity-byline');
    const nameElement = card.querySelector('h1')!;
    const name = nameElement.getBoundingClientRect();
    const { fontWeight, fontSynthesisWeight } = getComputedStyle(nameElement);
    const badgeBox = badge?.getBoundingClientRect();
    const iconAligned = card.getAttribute('data-badge') !== 'icon' || !badgeBox ||
      badgeBox.left >= name.right && Math.abs((badgeBox.top + badgeBox.bottom - name.top - name.bottom) / 2) < 1;
    let coverContrast: number | undefined;
    if (card.getAttribute('data-photo-edge') === 'full') {
      const canvas = document.createElement('canvas').getContext('2d')!;
      const luminance = (color: string) => {
        canvas.fillStyle = 'white';
        canvas.fillRect(0, 0, 1, 1);
        canvas.fillStyle = color;
        canvas.fillRect(0, 0, 1, 1);
        const channels = Array.from(canvas.getImageData(0, 0, 1, 1).data.slice(0, 3), value => value / 255)
          .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
        return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
      };
      const colors = getComputedStyle(copy);
      // The upper text edge sits at or below the lightest stop that protects the copy.
      const scrim = getComputedStyle(copy, '::before');
      const stops = scrim.backgroundImage.match(/color\(srgb [^)]+\)/g) ?? [];
      const protectedTop = copy.getBoundingClientRect().top + parseFloat(colors.paddingTop);
      if (stops.length < 3 || name.top < protectedTop - 1) throw new Error('Cover text escapes the protected scrim');
      const brightness = [luminance(colors.color), luminance(stops[1])].sort((a, b) => b - a);
      coverContrast = (brightness[0] + .05) / (brightness[1] + .05);
    }
    return { overflow, overlap, iconAligned, markFits, emptyPhoto, photoArea, photoEdge, topFlush, photoFits, introLines, introCentered, compactAnchored, objectPosition, introText: intro?.textContent, fontWeight, fontSynthesisWeight, imageLoaded: Boolean(img?.naturalWidth), fields: [...new Set(visible.map(node => node.dataset.identityField))],
      leftFlush: !!photo && Math.max(Math.abs(photo.left - bounds.left),
        Math.abs(photo.top - bounds.top), Math.abs(photo.bottom - bounds.bottom)) < 1,
      coverContrast, chips: card.querySelectorAll('.identity-fill [data-chip]').length };
  });
}

it.skipIf(!base)('checks all identity sizes in the real desktop and mobile visitor page', async () => {
  const url = new URL('/zh/platform/teachers/1', base).href;
  const directory = new URL('/zh/platform/teachers', base).href;
  const directoryResponse = await fetch(new URL('/v1/teachers?v=7', base), { headers: { 'User-Agent': userAgent } });
  expect(directoryResponse.ok).toBe(true);
  const directoryData = await directoryResponse.text();
  const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
  const cases: MatrixCase[] = formats.flatMap(format => [true, false].flatMap(complete =>
    variants.flatMap(theme => devices.map(device => ({ format, complete, theme, device })))));
  const results: Record<string, Awaited<ReturnType<typeof inspectCard>>> = {};
  try {
    await mkdir(artifactPath, { recursive: true });
    const oldFiles = await readdir(artifactPath, { withFileTypes: true });
    await Promise.all(oldFiles.filter(file => file.isFile() && file.name.endsWith('.png'))
      .map(file => unlink(resolve(artifactPath, file.name))));
    await Promise.all(Array.from({ length: 6 }, async () => {
      const page = await browser.newPage({ userAgent, reducedMotion: 'reduce' });
      try {
        for (let sample = cases.shift(); sample; sample = cases.shift()) {
          const width = sample.device === 'desktop' ? 1440 : 390;
          await page.setViewportSize({ width, height: sample.device === 'desktop' ? 900 : 844 });
          await page.emulateMedia({ colorScheme: sample.theme });
          await page.route(request => request.pathname === new URL(url).pathname, async route => {
            if (route.request().headers().rsc !== '1') return route.continue();
            const flight = await route.fetch();
            const body = await flight.text();
            await route.fulfill({ response: flight, body: withFixture(body, sample!) });
          });
          await page.route(request => request.pathname === '/v1/teachers' && !request.searchParams.has('id'),
            route => route.fulfill({ contentType: 'application/json', body: directoryData }));
          const entry = page.locator('a[href="/zh/platform/teachers/1"]').first();
          await browserExpect(async () => {
            await page.goto(directory, { waitUntil: 'domcontentloaded' });
            await entry.waitFor({ timeout: 6000 });
          }).toPass({ timeout: 24_000 });
          await entry.click();
          const card = page.locator('#identity.teacher-bento-tile');
          await browserExpect(card.locator('h1')).toHaveText(fixtureName(sample.complete));
          await browserExpect(card.locator('.identity-card-frame')).toHaveAttribute('data-fit-ready', 'true');
          await page.evaluate(async () => {
            await document.fonts.ready;
            await Promise.all([...document.querySelectorAll<HTMLImageElement>('#identity img')].map(img => img.decode().catch(() => {})));
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          });
          const file = fileName(sample);
          results[file] = await inspectCard(page);
          await card.screenshot({ path: resolve(artifactPath, file), animations: 'disabled' });
          await page.unrouteAll();
        }
      } finally {
        await page.close();
      }
    }));
    const overview = await browser.newPage({ userAgent, viewport: { width: 1920, height: 1600 }, deviceScaleFactor: 1 });
    const cells = await Promise.all(formats.flatMap(format => devices.map(async device => {
      const images = await Promise.all([true, false].flatMap(complete => variants.map(async theme => {
        const file = fileName({ format, complete, theme, device });
        const image = await readFile(resolve(artifactPath, file));
        return `<figure><img src="data:image/png;base64,${image.toString('base64')}"><figcaption>${complete ? 'A' : 'B'} / ${theme}</figcaption></figure>`;
      })));
      return `<section><h2>${format[0]} × ${format[1]} ${format[2] ?? ''} / ${device}</h2><div>${images.join('')}</div></section>`;
    })));
    await overview.setContent(`<style>
      body{font:15px system-ui;background:#ecebe8;color:#1d2123;margin:24px}
      main{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
      section{padding:10px;background:#fff}section>div{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
      h2{margin:0 0 8px;font-size:15px}figure{margin:0;display:grid;grid-template-rows:105px auto;justify-items:center}
      img{width:100%;height:100%;object-fit:contain}figcaption{font-size:11px;margin-top:4px}
      </style><main>${cells.join('')}</main>`, { waitUntil: 'load' });
    await overview.screenshot({ path: resolve(artifactPath, 'overview.png'), fullPage: true });
    await overview.close();
  } finally {
    await browser.close();
  }
  expect(Object.keys(results)).toHaveLength(formats.length * 8);
  expect((await readdir(artifactPath)).filter(name => name.endsWith('.png')).sort())
    .toEqual([...Object.keys(results), 'overview.png'].sort());
  for (const device of devices) for (const theme of variants) {
    const key = fileName({ format: [2, 1.5], complete: true, theme, device });
    expect(results[key].fields, key).toEqual(expect.arrayContaining(['verified', 'name', 'alternate', 'intro', 'specialties', 'location', 'teachingMode']));
    expect(results[key].chips, key).toBeGreaterThan(0);
    expect(results[key].leftFlush, key).toBe(true);
    const square = fileName({ format: [2, 2], complete: true, theme, device });
    expect(results[square].fields, square).toEqual(expect.arrayContaining(['intro', 'specialties', 'wcaId']));
    const portrait = fileName({ format: [1, 2], complete: true, theme, device });
    expect(results[portrait].introLines, portrait).toBeGreaterThanOrEqual(1);
    expect(results[portrait].introLines, portrait).toBeLessThanOrEqual(2);
    for (const complete of [true, false]) {
      const compact = fileName({ format: [1, 1], complete, theme, device });
      expect(results[compact].compactAnchored, compact).toBe(true);
    }
    for (const height of [1, 1.5, 2] as const) {
      const essay = fileName({ format: [2, height, 'editorial'], complete: true, theme, device });
      expect(results[essay].introCentered, essay).toBe(true);
      expect(results[essay].introLines, essay).toBeGreaterThanOrEqual(2);
      const paragraphBreak = height === 1 ? '\n' : '\n\n';
      expect(results[essay].introText, essay).toContain(`节奏。${paragraphBreak}我会`);
      const cover = fileName({ format: [2, height, 'cover'], complete: true, theme, device });
      expect(results[cover].objectPosition, cover).toBe('50% 18%');
    }
  }
  const contrast = Object.entries(results).filter(([, result]) => result.coverContrast !== undefined && result.coverContrast < 4.5);
  expect.soft(contrast, 'Cover text requires WCAG AA contrast').toEqual([]);
  for (const [key, result] of Object.entries(results)) {
    expect.soft(result.overflow, `${key}: clipped text rows`).toEqual([]);
    expect.soft(result.overlap, `${key}: overlapping fields`).toEqual([]);
    expect.soft(result.iconAligned, `${key}: icon alignment`).toBe(true);
    expect.soft(result.imageLoaded, `${key}: photo fallback`).toBe(key.includes('-A-'));
    expect.soft(result.photoFits, `${key}: photo region within the card`).toBe(true);
    if (key.includes('-B-')) {
      expect.soft(result.emptyPhoto, `${key}: blank photo region`).toBe(true);
      expect.soft(result.markFits, `${key}: monogram within the photo region`).toBe(true);
      const filled = results[key.replace('-B-', '-A-')];
      expect.soft(result.photoEdge, key).toBe(filled.photoEdge);
      expect.soft(result.photoArea[0], key).toBeCloseTo(filled.photoArea[0], 2);
      expect.soft(result.photoArea[1], key).toBeCloseTo(filled.photoArea[1], 2);
      if (result.photoEdge === 'left') expect.soft(result.leftFlush, key).toBe(true);
      if (result.photoEdge === 'top' || result.photoEdge === 'full') expect.soft(result.topFlush, key).toBe(true);
    }
    expect.soft([result.fontWeight, result.fontSynthesisWeight], `${key}: name font`).toEqual(['600', 'none']);
  }
}, 300_000);
