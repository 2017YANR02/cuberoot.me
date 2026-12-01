import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import type { WbDataset } from './types.js';

const [beforePath, afterPath, reportPath] = process.argv.slice(2);
const load = (path: string): WbDataset => JSON.parse(readFileSync(path, 'utf8'));
const before = load(beforePath);
const after = load(afterPath);
if (JSON.stringify(before.tabs) !== JSON.stringify(after.tabs)) {
  const events = (snapshot: WbDataset) => snapshot.tabs.flatMap(tab => tab.categories.flatMap(category => category.events));
  const previousNames = new Set(events(before).map(event => event.name));
  const current = events(after);
  const added = [...new Set(current.map(event => event.name).filter(name => !previousNames.has(name)))].sort();
  const fingerprint = createHash('sha256').update(JSON.stringify(after.tabs)).digest('hex');
  const records = current.reduce((sum, event) => sum + event.records.length, 0);
  const lines = [
    `<!-- drift-source ${fingerprint} -->`,
    `WB 数据已更新，共 ${current.length} 个项目条目、${records} 条纪录。`,
    '[公开数据](https://static.cuberoot.me/stats/world_bests.json)',
  ];
  if (added.length) {
    lines.push('', '请核对下列上游新增项目的中文名称。', '', ...added.map(name => '    ' + name.replace(/\s+/g, ' ')));
  }
  writeFileSync(reportPath, lines.join('\n') + '\n');
}
