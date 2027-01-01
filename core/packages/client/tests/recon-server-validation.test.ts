import { cleanForPlayer, findIllegalNotationChars } from '@/lib/recon-alg-utils';
import { describe, it, expect } from 'vitest';
import { pathToFileURL } from 'node:url';
import { workspaceFixturePath } from './workspace-fixture-path';

type ReconUser = { wcaId: string; name?: string; isAdmin: boolean };
type VisibilityFilter = { clause: string; params: string[] };
type ReconHelpersModule = {
  assertReconWriteText: (fields: Record<string, unknown>) => void;
  jsonToRow: (json: Record<string, unknown>) => Record<string, unknown>;
  rowToJson: (row: Record<string, unknown>) => Record<string, unknown>;
  validateRow: (row: Record<string, unknown>) => string[];
  visibilityDiscoverFilter: (me: ReconUser | null, visCol?: string) => VisibilityFilter;
  visibilityOwnerFilter: (me: ReconUser | null, visCol?: string, ownerCol?: string) => VisibilityFilter;
  ADMIN_WCA_IDS: readonly string[];
};

const {
  jsonToRow, rowToJson, validateRow, visibilityDiscoverFilter, visibilityOwnerFilter, ADMIN_WCA_IDS, assertReconWriteText,
} = await import(pathToFileURL(
  workspaceFixturePath('@cuberoot/server', 'src', 'utils', 'recon_helpers.ts'),
).href) as ReconHelpersModule;

describe('recon write validation before normalization', () => {
  it('rejects the retired combined text field before column filtering', () => {
    expect(() => assertReconWriteText({ recon: 'R U', solution: 'R' })).toThrow('solution');
  });

  it('checks embedded alternative solutions too', () => {
    const alternatives = [{ solution: '25STM\nR U' }];
    expect(() => assertReconWriteText({ alternatives })).toThrow('solution');
    expect(() => assertReconWriteText({ alternatives: JSON.stringify(alternatives) })).toThrow('solution');
  });

  it.each(['25STM', '71STM, 10.14TPS', '  26STM /3.69=7.05TPS', '12QTM /1.24=9.70QTPS', 'STM /=TPS'])(
    'rejects a pasted summary line %s while allowing a comment', header => {
      expect(() => assertReconWriteText({ solution: header + '\nR U\nU\' R\'' })).toThrow('solution');
      expect(() => assertReconWriteText({ solution: 'R U // ' + header })).not.toThrow();
    },
  );
  it('accepts the byte boundary and rejects oversized UTF-8 input', () => {
    expect(() => assertReconWriteText({ solution: 'R'.repeat(65_535) })).not.toThrow();
    expect(() => assertReconWriteText({ solution: 'R'.repeat(65_536) })).toThrow('65,535');
    expect(() => assertReconWriteText({ scramble: '中'.repeat(21_846) })).toThrow('65,535');
    expect(() => assertReconWriteText({ wca_scramble: 'R'.repeat(65_536) })).toThrow('65,535');
  });
});

describe('recon notation validation parity', () => {
  it.each(['↑｜↑', '↓｜↓', '↑｜↓', '↑|↓', '↑↑｜↓↓', '↑', '↓', '·', '⅓', '⅔', '\u200b', '\u200c', '\u200d', '\ufeff'])(
    'accepts %s in a solution or scramble and plays only its moves',
    mark => {
      const text = `R ${mark}U // 中文`;
      expect(findIllegalNotationChars(text)).toEqual([]);
      expect(cleanForPlayer(text)).toBe('R U');
      for (const column of ['solution', 'scramble', 'optimal_scramble', 'wca_scramble']) {
        expect(validateRow({ [column]: text })).toEqual([]);
      }
    },
  );

  it.each(['｜', '↑｜', '｜↓', '中文', '😅'])('rejects %s outside comments on both sides', bad => {
    const text = `R // ok\nU ${bad}`;
    expect(findIllegalNotationChars(text)).toMatchObject([{ line: 2 }]);
    expect(validateRow({ solution: text })).toContain('solution line 2 has non-ASCII characters outside // comments');
  });
});

// 功能验证:后端 validateRow 真的放行带 regrip 箭头(↑)的解法(2026-06 "Validation failed" 的根因),
// 但真正的中文等非装饰非 ASCII 仍被拒。对应真实样例 HuanggangOpen2026 / 2024LIZH03。
describe('server validateRow accepts cosmetic chars outside comments', () => {
  const SOLUTION = [
    "y' // insp",
    "↑D B U R2' U' R L F' L' DU' // Y xcross (RG)",
    "L U2 L' U' L...U L' // BR",
    "(U U') r...U R' U' r' F R F' U // ZBLL-T17 (0.530+0.710)",
  ].join('\n');

  it('solution with regrip arrows (↑) passes', () => {
    const errs = validateRow({ solution: SOLUTION });
    expect(errs.filter(e => e.includes('non-ASCII'))).toEqual([]);
  });

  it('real non-ASCII text (中文) is still rejected', () => {
    const errs = validateRow({ solution: "R U 中文 // ok" });
    expect(errs.some(e => e.includes('non-ASCII'))).toBe(true);
  });
});

// 可见性(migrations/0085):public / unlisted / private 三值枚举;缺省(不带该字段)由 DB
// 默认 'public' 兜底,校验放行;非法值必须被拒,防绕过前端写入坏数据。
describe('server validateRow enforces visibility enum', () => {
  it('accepts the three valid values', () => {
    for (const v of ['public', 'unlisted', 'private']) {
      expect(validateRow({ visibility: v }).filter(e => e.includes('visibility'))).toEqual([]);
    }
  });

  it('accepts rows that omit visibility (DB default fills in)', () => {
    expect(validateRow({ event: '3x3' }).filter(e => e.includes('visibility'))).toEqual([]);
  });

  it('rejects an unknown visibility value', () => {
    expect(validateRow({ visibility: 'secret' }).some(e => e.includes('visibility'))).toBe(true);
  });
});

describe('reconstructor identity without a WCA ID', () => {
  it('keeps the name, stores a null ID, and passes server validation', () => {
    const row = jsonToRow({ reconer: '孙卓远', reconerId: '' });
    expect(row).toEqual({ reconer: '孙卓远', reconer_id: null });
    expect(validateRow(row)).toEqual([]);
  });
});

describe('solver identity without a WCA ID', () => {
  it('keeps a typed name through API storage mapping and validation', () => {
    const row = jsonToRow({ person: 'Weichen Cang', personId: '' });
    expect(row).toEqual({ person: 'Weichen Cang', person_id: null });
    expect(validateRow(row)).toEqual([]);
    expect(rowToJson(row).person).toBe('Weichen Cang');
  });
});

describe('generic reconstruction scramble persistence mapping', () => {
  it('keeps the same scramble key across client JSON and the SQL row', () => {
    expect(jsonToRow({ scramble: "R U R'" })).toEqual({ scramble: "R U R'" });
    expect(rowToJson({ scramble: "R U R'" })).toEqual({ scramble: "R U R'" });
  });
});

// 可见性读过滤(server routes/recon.ts 各读端点的鉴权核心):
//   · 发现面(社区总表 / 比赛页):管理员看全部,其余人(含内容所有者)只看 public;
//   · 定向面(个人页 / 按选手查):管理员看全部,所有者额外看自己添加的非公开,匿名只 public。
// 锁住 SQL 子句 + 参数,防回归把非公开泄露进公共发现流。
describe('visibility read filters (admin bypass / owner / anon)', () => {
  const adminId = ADMIN_WCA_IDS[0];
  const admin = adminId ? { wcaId: adminId, name: 'Admin', isAdmin: true } : null;
  const user = { wcaId: '2015ZZZZ01', name: 'User', isAdmin: false };

  it('discover: anon → public only', () => {
    expect(visibilityDiscoverFilter(null)).toEqual({ clause: "visibility = 'public'", params: [] });
  });
  it('discover: normal user → public only (own non-public never enters discovery)', () => {
    expect(visibilityDiscoverFilter(user)).toEqual({ clause: "visibility = 'public'", params: [] });
  });
  it('discover: admin → all rows', () => {
    if (!admin) return; // 无配置管理员时跳过(理论上 allowlist 至少一人)
    expect(visibilityDiscoverFilter(admin)).toEqual({ clause: '1=1', params: [] });
  });

  it('owner: anon → public only', () => {
    expect(visibilityOwnerFilter(null)).toEqual({ clause: "visibility = 'public'", params: [] });
  });
  it('owner: user → public OR own', () => {
    expect(visibilityOwnerFilter(user)).toEqual({
      clause: "(visibility = 'public' OR added_by_id = ?)", params: [user.wcaId],
    });
  });
  it('owner: admin → all rows', () => {
    if (!admin) return;
    expect(visibilityOwnerFilter(admin)).toEqual({ clause: '1=1', params: [] });
  });
  it('owner: honors table-prefixed columns for JOIN queries', () => {
    expect(visibilityOwnerFilter(user, 'recons.visibility', 'recons.added_by_id')).toEqual({
      clause: "(recons.visibility = 'public' OR recons.added_by_id = ?)", params: [user.wcaId],
    });
  });
});
