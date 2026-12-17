// CI 守卫:保证每个 upcoming 比赛城市在中文界面下都有中文译名,不回退成拉丁原文
// (如「Eagan, Minnesota」「Sollentuna」)。覆盖全部国家(大中华区走 CN_PLACE_ZH,
// 其余走 shared 中生成的全球字典)。
//
// 触发场景:WCA 新办了一场比赛,落在某个生成字典还没收录的城市(以前没办过比赛)。
// 每日赛历刷新后预警，每周 CI 严格检查。本地可指定 CITY_TRANSLATION_DATA 来复现同一份快照。
//
// 判定:中文化后整串含 CJK 即视为已覆盖(逐段译,城市段译出即够;纯数字邮编段例外)。
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { localizeCity } from '@/lib/city-localize';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'); // packages/client
const DATA = process.env.CITY_TRANSLATION_DATA || join(ROOT, '..', '..', '..', 'stats', 'all_upcoming_comps.json');

describe('city-localize administrative suffixes', () => {
  it('preserves already translated city names and distinguishes states from their capitals', () => {
    expect(localizeCity('首尔', true, 'KR')).toBe('首尔');
    expect(localizeCity('Babylon, New York', true, 'US')).toBe('巴比伦，纽约州');
    expect(localizeCity('Bayan Lepas, Penang', true, 'MY')).toBe('峇六拜，槟城');
  });
  it('reuses the base city translation when a Swiss canton code is appended', () => {
    expect(localizeCity('La Tour-de-Peilz (VD)', true, 'CH')).toBe('拉图尔德佩勒');
  });
  it('covers new venues by country without changing English or namesakes elsewhere', () => {
    expect(localizeCity('Lahore', true, 'PK')).toBe('拉合尔');
    expect(localizeCity('Gödöllő', true, 'HU')).toBe('格德勒');
    expect(localizeCity('S-chanf (GR)', true, 'CH')).toBe('什钱夫');
    expect(localizeCity('Flitwick, Bedfordshire', true, 'GB')).toBe('弗利特威克，贝德福德郡');
    expect(localizeCity('Flitwick, Bedfordshire', false, 'GB')).toBe('Flitwick, Bedfordshire');
    expect(localizeCity('Kingstown', true, 'VC')).toBe('金斯敦');
    expect(localizeCity('Kingstown', true, 'ZZ')).toBe('Kingstown');
  });
});

const hasCjk = (s: string) => /[㐀-鿿]/.test(s);
// 纯数字 / 符号城市段(WCA 个别数据把邮编填进城市)无中文可译,豁免。
const isUntranslatable = (s: string) => !/[A-Za-z㐀-鿿]/.test(s);

interface RawComp { id: string; city?: string; country?: string }

describe.runIf(process.env.CHECK_CITY_TRANSLATION_COVERAGE === '1')('city-localize coverage (all countries)', () => {
  it('每个 upcoming 比赛城市在中文下都有中文译名', () => {
    const comps = JSON.parse(readFileSync(DATA, 'utf8')) as RawComp[];
    expect(comps.some(c => c.city && c.country), '赛历快照中没有可检查的城市').toBe(true);

    const missing = new Map<string, { raw: string; country: string; id: string }>();
    for (const c of comps) {
      if (!c.city || !c.country) continue;
      if (isUntranslatable(c.city)) continue;
      const zh = localizeCity(c.city, true, c.country);
      if (!hasCjk(zh)) {
        const key = `${c.country}|${c.city}`;
        if (!missing.has(key)) missing.set(key, { raw: c.city, country: c.country, id: c.id });
      }
    }

    const hint = [...missing.values()]
      .map((v) => `  [${v.country}] "${v.raw}"  e.g. ${v.id}`)
      .join('\n');
    expect(
      missing.size,
      missing.size === 0
        ? ''
        : `以下比赛城市缺中文译名，请在 packages/shared/src/city_localize.ts 按国家补充地名。\n${hint}`,
    ).toBe(0);
  });
});
