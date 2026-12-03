import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = resolve(root, 'core/packages/client/app/[lang]/about/introduction.json');
const start = '<!-- about:start (node scripts/sync-readme-about.mjs) -->';
const end = '<!-- about:end -->';

function syncReadmes(check = false) {
  const introduction = JSON.parse(readFileSync(source, 'utf8'));
  const updates = [];
  for (const [lang, filename] of [['en', 'README.md'], ['zh', 'README.zh-CN.md']]) {
    const path = resolve(root, filename);
    const content = readFileSync(path, 'utf8');
    const from = content.indexOf(start);
    const to = content.indexOf(end);
    if (from < 0 || to < from || from !== content.lastIndexOf(start) || to !== content.lastIndexOf(end)) {
      throw new Error(`Expected one About section in ${filename}`);
    }
    const paragraph = introduction[lang];
    if (typeof paragraph !== 'string' || !paragraph.trim()) throw new Error(`Missing ${lang} introduction`);
    const updated = content.slice(0, from + start.length) + '\n' + paragraph + '\n' + content.slice(to);
    if (updated !== content) updates.push({ filename, path, updated });
  }
  for (const { filename, path, updated } of updates) {
    if (check) {
      console.error(`${filename} is out of date. Run node scripts/sync-readme-about.mjs`);
      process.exitCode = 1;
    } else {
      writeFileSync(path, updated);
    }
  }
}

syncReadmes(process.argv.includes('--check'));
