// 魔方术语错译黑名单(termbase 守卫):AI 写双语文案时按通用语感直译魔方黑话,
// 产出"语法对但术语错"的中文 —— typecheck / lint 全测不出。
//
// 权威译法单一源 = app/[lang]/wiki/glossary.json(从 Wiki 数据库导出)。
// 写文案规范(先查 termbase + 高频陷阱表)见 skill i18n「魔方术语」节。
//
// 本测试只锁**已确认修过的错译**(高精度黑名单,不做模糊判定):
//   - 每条 = zh 错译 pattern → 正确译法。发现并修掉新错译后,把它加进 RULES 防回归。
//   - 《…》书名号内为外部作品原标题(如 b23 视频名),原文照录不算错译,匹配前剥除。
//   - 个别行确需豁免:行内注释 `allow-cubing-term: <理由>`。
// guard-registry: tracked at /dev/guards (app/[lang]/dev/guards/_guards.ts)
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { workspaceFixturePath } from './workspace-fixture-path';

import { CUBING_TERMS } from '@cuberoot/shared/site-directory';
import { wikiSlug } from '../lib/wiki-slug';
import glossary from '../app/[lang]/wiki/glossary.json';
import legacySlugs from '../app/[lang]/wiki/legacy-slugs.json';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'); // packages/client
const SRC_DIRS = [
  ...['app', 'components', 'lib', 'hooks'].map(d => join(ROOT, d)),
  ...['@cuberoot/shared', '@cuberoot/timer-ui', '@cuberoot/app-ui'].map(pkg => workspaceFixturePath(pkg, 'src')),
];
const SEXY_BAN = /\u6027\u611f/;

interface Rule {
  /** en 术语(报错信息用) */
  term: string;
  /** zh 错译 pattern(按行匹配,《…》已剥除) */
  ban: RegExp;
  /** 社区标准译法 */
  fix: string;
}

// Official organization names, independent of the community glossary.
// Current generated translations are checked too; archived versions stay intact.
const WCA_RULES: Rule[] = [
  { term: 'WCA Integrity Committee', ban: /(?:诚信|廉正)委员会/, fix: '廉政委员会' },
  { term: 'WCA Communication Team', ban: /WCA\s*(?:沟通|传播|宣传)团队/, fix: 'WCA 通讯组' },
  { term: 'WCA Competition Announcement Team', ban: /WCA\s*比赛(?:公告|公示)团队/, fix: 'WCA 比赛公示组' },
  { term: 'WCA Marketing Team', ban: /WCA\s*市场(?:推广)?团队/, fix: 'WCA 市场营销组' },
  { term: 'WCA organization names', ban: /WCA\s*(?:档案团队|软件团队|成绩团队|大型锦标赛团队|执行助理团队|行政助理团队|质量保障委员会)/, fix: '按 WCA 翻译参考中的官方机构名称表' },
];

const RULES: Rule[] = [
  // 教程和训练文案引出实际应用时的句首用语。保留引文及描述实体魔方操作的其他用法。
  { term: 'in practice', ban: /(?:(?:\bt\(|\bzh\s*[:=])\s*['"`]|[。！？>])实拧时[，,]/, fix: '实战中' },
  ...WCA_RULES,
  { term: 'cycle break', ban: /['"](?:Borrow order|(?:Edge|Corner) keep hue)['"]/i, fix: 'Cycle break order / preserve orientation' },
  { term: 'recognition', ban: /['"]观察['"]\s*,?\s*(?:en\s*[:=]\s*)?['"]Recognition['"]/i, fix: '识别' },
  { term: 'frame count', ban: /['"]Framecount['"]/, fix: 'Frame Count' },
  { term: 'PB', ban: /['"](?:PB[（(]个人纪录[）)]|个人纪录[（(]PB[）)])['"]/, fix: '个人最好成绩 (PB)' },
  // FM 词头用于独立标签，正文可以用普通英语解释步数下界。
  { term: 'FM', ban: /['"](?:minimum moves|fewest move)['"]/i, fix: 'Fewest Moves' },
  // 只匹配明确描述魔方状态的搭配，保留一般中文语境。
  { term: 'cube state / position', ban: /(?:魔方|合法|可达)局面/, fix: '状态' },
  // trangium MCC:同一手指连续使用要等它回位 —— 社区叫「复用」,不是劳累义的直译
  { term: 'overwork', ban: /过劳/, fix: '复用' },
  // glossary: Finger Trick 指法
  { term: 'finger trick', ban: /手指技巧/, fix: '指法' },
  // glossary: Comm (Commutator) 换位子(math/group 群论章节同款)
  { term: 'commutator', ban: /交换子/, fix: '换位子' },
  // glossary: Corner Cutting 容错(硬件容错角度,不是几何切角)
  { term: 'corner cutting', ban: /(?:corner.{0,3}cutting.{0,30}切角|切角.{0,30}corner.{0,3}cutting)/i, fix: '容错' },
  // 用户定名:sexy 是魔方公式英文名,全站不翻译。
  { term: 'sexy', ban: SEXY_BAN, fix: 'sexy' },
  // 用户定名:Roux = 桥式,FB = 左桥,SB = 右桥(禁直译"第一/二块")
  { term: 'Roux FB/SB', ban: /Roux[^,。;:]{0,6}第[一二]块/, fix: '左桥 / 右桥' },
  // 用户定名:extra scrambles 在 UI 文案统一简称「备打」。只查文案行
  // (t( / tr( / zh: / label),注释与官方规则条文(json 数据)不受限。
  { term: 'extra scrambles', ban: /(?:\bt\(|\btr\(|zh\s*[:=]|[aA]riaLabel|label)[^\n]*备用打乱/, fix: '备打' },
];

function sourceFiles(): string[] {
  const out = ['en', 'zh'].map(lang => join(ROOT, 'i18n', lang + '.json'));
  for (const d of SRC_DIRS) {
    for (const e of readdirSync(d, { recursive: true, withFileTypes: true })) {
      if (!e.isFile() || !/\.tsx?$/.test(e.name) || /\.test\./.test(e.name)) continue;
      out.push(join(e.parentPath, e.name));
    }
  }
  return out;
}

function sexyDataFiles(): string[] {
  const out = [join(ROOT, 'app/[lang]/wiki/glossary.json')];
  const algBuild = workspaceFixturePath('@cuberoot/alg-build');
  for (const e of readdirSync(algBuild, { recursive: true, withFileTypes: true })) {
    if (!e.isFile() || !/\.(?:mts|json)$/.test(e.name) || e.parentPath.includes('node_modules')) continue;
    out.push(join(e.parentPath, e.name));
  }
  return out;
}

describe('魔方术语错译黑名单(termbase = wiki/glossary.json)', () => {
  it('校对后的基础词条双语完整，旧链接仍能定位到独立词条', () => {
    const entries = glossary.sections.flatMap(section => section.entries).filter(e => e.source === 'seed');
    const slugs = new Set(entries.map(e => wikiSlug(e.head)));
    expect(slugs.size).toBe(entries.length);
    expect(slugs.has('')).toBe(false);
    expect(entries.filter(e => ![e.headEn, e.headZh, e.bodyEn, e.bodyZh].every(v => v.trim()))).toEqual([]);
    expect(Object.entries(legacySlugs).filter(([old, current]) => slugs.has(old) || !slugs.has(current))).toEqual([]);
    for (const { en, zh } of Object.values(CUBING_TERMS)) {
      expect(entries.filter(e => e.headEn === en).map(e => e.headZh), en).toEqual([zh]);
    }
  });

  it('已修正的错译不再出现', () => {
    const violations: string[] = [];
    for (const p of sourceFiles()) {
      const text = readFileSync(p, 'utf8');
      const lines = text.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('allow-cubing-term:')) continue;
        const line = lines[i].replace(/《[^》]*》/g, '《》'); // 外部作品原标题豁免
        for (const r of RULES) {
          if (r.ban.test(line)) {
            violations.push(`${p}:${i + 1} [${r.term}] 应作「${r.fix}」: ${lines[i].trim().slice(0, 120)}`);
          }
        }
      }
    }
    for (const p of sexyDataFiles()) {
      const lines = readFileSync(p, 'utf8').split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (SEXY_BAN.test(lines[i])) {
          violations.push(`${p}:${i + 1} [sexy] 应作「sexy」: ${lines[i].trim().slice(0, 120)}`);
        }
      }
    }
    for (const name of ['posts.json', 'posts-index.json', 'logs.json']) {
      const p = join(ROOT, 'app/[lang]/regulation/_data', name);
      const text = readFileSync(p, 'utf8');
      for (const rule of WCA_RULES) {
        if (rule.ban.test(text)) violations.push(`${p} [${rule.term}] 应作「${rule.fix}」`);
      }
    }
    expect(
      violations,
      `发现魔方术语错译(权威译法查 app/[lang]/wiki/glossary.json,规范见 skill i18n):\n${violations.join('\n')}`,
    ).toEqual([]);
  });
});
