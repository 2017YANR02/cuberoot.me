import { localizeCity } from './city_localize';
import { countryName } from './country-name';
import type { AssistantTable } from './site_assistant';

export function isCompetitionDirectoryTable(table: AssistantTable) {
  return ['城市', 'City'].includes(table.columns[1]) && table.columnKinds?.includes('date') === true
    && !!table.rows.length && table.rows.every((_, i) => /^\/wca\/comp\/[\w-]+$/.test(table.links?.[i] ?? ''));
}

/** Also used when opening a conversation saved with the old four-column table. */
export function presentCompetitionTable(table: AssistantTable, lang: 'zh' | 'en'): AssistantTable {
  const country = table.columnKinds?.indexOf('country') ?? -1;
  if (!isCompetitionDirectoryTable(table) || country < 0) return table;
  const host = table.rows[0][country];
  const singleHost = !!host && table.rows.every(row => row[country] === host);
  const visible = <T,>(cells: T[]) => singleHost ? cells.filter((_, i) => i !== country) : cells;
  const zh = lang === 'zh';
  return {
    ...table,
    title: singleHost ? table.title + ' · ' + countryName(host, zh) : table.title,
    columns: visible(table.columns),
    columnKinds: visible(table.columnKinds!),
    ...(table.cellLinks && { cellLinks: table.cellLinks.map(visible) }),
    rows: table.rows.map(row => visible(row.map((value, i) =>
      i === 1 && zh ? localizeCity(value, true, row[country]) : value))),
  };
}

// Older directory answers sometimes repeated the rows as a dated list above the table.
// Remove only lines accounted for by the linked rows. Keep free text such as registration limits.
export function compactCompetitionProse(text: string, table: AssistantTable, lang: 'zh' | 'en') {
  if (!isCompetitionDirectoryTable(table)) return text;
  const country = table.columnKinds?.indexOf('country') ?? -1;
  const date = table.columnKinds!.indexOf('date');
  // A model may put the date interpretation, several dated groups, and a
  // registration caveat in one paragraph. Test each group against the rows.
  const lines = text.match(/[^\n。；;]*[。；;]|[^\n。；;]+/gu) ?? [];
  let removed = false;
  const kept = lines.filter(line => {
    let rest = line.trim().replace(/^(?:[-*•]|\d+[.)、])\s+/u, '');
    const named = table.rows.filter(row => row[0] && rest.includes(row[0]));
    if (!named.length) return true;
    for (const row of named) {
      rest = rest.replaceAll(row[0], '');
      const city = localizeCity(row[1], lang === 'zh', row[country]);
      for (const part of [row[1], city, ...row[1].split(/[,，]/), ...city.split(/[,，]/)].filter(Boolean)) rest = rest.replaceAll(part.trim(), '');
      rest = rest.replace(/(\d)\s*([年月日])\s*/gu,'$1$2');
      const [start, last] = row[date].split('~');
      rest = rest.replaceAll(row[date], '');
      for (const day of [start, last && start.slice(0, start.length-last.length)+last]) {
        const iso = day && /^(\d{4})-(\d\d)-(\d\d)$/.exec(day);
        if (iso) {
          const md = Number(iso[2])+'月'+Number(iso[3])+'日';
          for (const value of [day, iso[1]+'年'+md, md]) rest = rest.replaceAll(value, '');
        }
      }
    }
    rest = rest.replace(/^(?:已查到的|查到的|已公布的)?(?:近期|最近|接下来)?(?:赛事|比赛)(?:包括|有)[：:]/u,'')
      .replace(/(?:以及|还有|举办的赛事|举办的比赛|[和的在于])/gu,'');
    if (rest.replace(/[\s.,:：；;，、·。()（）~～至–—-]/gu,'')) return true;
    removed = true;
    return false;
  });
  if (!removed) return text;
  return kept.filter(line => !/^(?:(?:接下来|即将)在.{1,24}(?:举行|举办)的比赛有[：:]|以上是当前赛事目录中列出的后续比赛。)$/u.test(line.trim())).join('\n').trim();
}
