/**
 * 导出 wiki 术语表 DB → client 的 glossary.json(结构化双语活镜像)。
 *
 * 背景:glossary.json 曾是「一次性种子」(0009 导入后就冻结、会与线上 /wiki 漂移),
 * 但它其实是**活的搜索索引**——首页全站搜索(lib/site-search.ts)运行时 import 它。
 * 本脚本把它从死种子改成「随时可从 DB 重生成」的镜像:改完 /wiki 词条后跑一次,
 * 首页搜索 + termbase 参照即与线上一致。
 *
 * 形状(加字段不删字段,site-search 与 /wiki slug 仍用 combined head/body):
 *   { sections: [ { letter, entries: [ { head, body, headEn, headZh, bodyEn, bodyZh, source } ] } ] }
 *
 * 跑法:pnpm --filter @cuberoot/server gen-glossary
 * PG 连接走 src/db/connection.ts 同套 env(DB_HOST/PORT/USER/PASS/NAME)。
 */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { query, sql } from '../src/db/connection.js';
import { resolveWorkspacePath } from '../../../scripts/resolve-workspace-path.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const CORE_ROOT = join(HERE, '../../..');
const OUT = join(CORE_ROOT, resolveWorkspacePath('@cuberoot/client'), 'app/[lang]/wiki/glossary.json');
const LABELS = join(CORE_ROOT, resolveWorkspacePath('@cuberoot/shared'), 'src/cubing-terms.generated.json');

interface Row {
  letter: string;
  position: number;
  head: string;
  body: string;
  head_en: string | null;
  head_zh: string | null;
  body_en: string | null;
  body_zh: string | null;
  source: string;
}

async function main() {
  const rows = await query<Row>(
    `SELECT letter, position, head, body, head_en, head_zh, body_en, body_zh, source
     FROM wiki_terms
     WHERE deleted_at IS NULL
     ORDER BY letter, position, id`,
  );

  // 未迁移的旧行(结构化列为 null)兜底:combined 塞进 EN 侧,避免 termbase 出现 null
  const structured = (r: Row) => {
    const migrated = r.head_en != null || r.head_zh != null || r.body_en != null || r.body_zh != null;
    return migrated
      ? { headEn: r.head_en ?? '', headZh: r.head_zh ?? '', bodyEn: r.body_en ?? '', bodyZh: r.body_zh ?? '' }
      : { headEn: r.head, headZh: '', bodyEn: r.body, bodyZh: '' };
  };

  const sectionsMap = new Map<string, Array<Record<string, string>>>();
  for (const r of rows) {
    const arr = sectionsMap.get(r.letter) ?? [];
    arr.push({ head: r.head, body: r.body, ...structured(r), source: r.source });
    sectionsMap.set(r.letter, arr);
  }
  const sections = Array.from(sectionsMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([letter, entries]) => ({ letter, entries }));

  // Only ship the short labels used by shared UI. Resolve by concept, never
  // by an ambiguous Chinese headword or by a database-specific row number.
  const terms = { lookahead: 'Lookahead', recognition: 'Recognition', inspection: 'Inspection',
    frameCount: 'Frame Count', scramble: 'Scramble' };
  const labels = Object.fromEntries(Object.entries(terms).map(([key, en]) => {
    const matches = rows.filter(row => row.source === 'seed' && row.head_en === en);
    if (matches.length !== 1 || !matches[0]?.head_zh?.trim()) {
      throw new Error(`Expected one bilingual Wiki seed for ${en}. Check the glossary migration and UI label mapping.`);
    }
    return [key, { en, zh: matches[0].head_zh }];
  }));
  await writeFile(LABELS, JSON.stringify(labels, null, 2) + '\n', 'utf8');
  await writeFile(OUT, JSON.stringify({ sections }, null, 2) + '\n', 'utf8');
  console.log(`✓ 导出 ${rows.length} 条 → ${OUT}`);
  await sql.end({ timeout: 5 });
}

main().catch((e) => { console.error(e); process.exit(1); });
