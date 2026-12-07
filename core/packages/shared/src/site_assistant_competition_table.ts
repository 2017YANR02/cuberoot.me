import { localizeCity, resolveCnProvince } from './city_localize';
import { countryName } from './country-name';
import type { AssistantTable, AssistantSource } from './site_assistant';

export function assistantEntityHref(href: string) {
  const match = /^https:\/\/www\.worldcubeassociation\.org\/(persons|competitions)\/([A-Za-z0-9_-]+)\/?$/.exec(href);
  return match ? '/wca/' + (match[1] === 'persons' ? 'persons/' : 'comp/') + match[2] : href;
}

/** A published statistic may contain multiple independently linked people or venues in one cell. */
export function assistantEntityParts(cell: string) {
  const parts: Array<{text:string;href?:string}> = [];
  if (typeof cell !== 'string' || !cell.includes('](')) return parts;
  let end = 0;
  for (const match of cell.matchAll(/\[([^\]\n]+)\]\((https:\/\/www\.worldcubeassociation\.org\/(?:persons\/\d{4}[A-Z]{4}\d{2}|competitions\/[\w-]+)\/?)\)/g)) {
    if (match.index > end) parts.push({text:cell.slice(end,match.index)});
    parts.push({text:match[1],href:assistantEntityHref(match[2])});
    end=match.index+match[0].length;
  }
  if (end && end<cell.length) parts.push({text:cell.slice(end)});
  return parts;
}

export function isAssistantPersonIdColumn(label: string) {
  return /^(?:(?:选手)?WCAID|WCA(?:选手)?编号|(?:选手|competitor|person)ID)$/i.test(
    label.normalize('NFKC').replace(/[\s_-]/g, ''),
  );
}

const personLabel = /^(?:选手(?:姓名)?|姓名|运动员|Person|Name|Competitor(?: name)?)$/i;

/** Resolve profile links before removing their source column, including in saved replies. */
export function visibleAssistantTable(table: AssistantTable, sources?: AssistantSource[]): AssistantTable {
  const linked = linkAssistantTable(table, sources);
  if (!linked.columns.some(isAssistantPersonIdColumn)) return linked;
  const keep = linked.columns.map(label => !isAssistantPersonIdColumn(label));
  const visible = <T,>(cells: T[]) => cells.filter((_, index) => keep[index]);
  return {
    ...linked,
    columns: visible(linked.columns),
    rows: linked.rows.map(visible),
    columnKinds: linked.columnKinds && visible(linked.columnKinds),
    cellLinks: linked.cellLinks?.map(visible),
    links: keep[0] ? linked.links : undefined,
  };
}

type MarkdownNode = { type: string; value?: string; url?: string; children?: MarkdownNode[]; align?: unknown[]; data?: object };

function linkableName(node: MarkdownNode): boolean {
  return node.type === 'text' || (['strong', 'emphasis', 'delete', 'inlineCode'].includes(node.type) &&
    (node.children ?? []).every(linkableName));
}

function nodeText(node: MarkdownNode): string {
  return node.value ?? node.children?.map(nodeText).join('') ?? '';
}

/** Project GFM tables in the parsed tree so formatting, escaped pipes and code samples survive. */
export function hideMarkdownPersonIds(parent: MarkdownNode): void {
  if (!parent.children) return;
  parent.children = parent.children.filter(node => {
    if (node.type !== 'table') {
      hideMarkdownPersonIds(node);
      return true;
    }
    const columns = node.children?.[0]?.children?.map(nodeText) ?? [];
    const id = columns.findIndex(isAssistantPersonIdColumn);
    if (id < 0) return true;
    const keep = columns.map(label => !isAssistantPersonIdColumn(label));
    if (!keep.some(Boolean)) return false;
    const name = columns.findIndex(label => personLabel.test(label.trim()));
    node.children?.forEach((row, index) => {
      const cells = row.children ?? [];
      const cell = cells[name];
      const wcaId = cells[id] && nodeText(cells[id]).trim();
      if (index && cell?.children?.length && cell.children.every(linkableName) &&
          wcaId && /^\d{4}[A-Z]{4}\d{2}$/.test(wcaId) && nodeText(cell).trim()) {
        cell.children = [{type:'link', url:'/wca/persons/' + wcaId, children:cell.children,
          data:{hProperties:{dataAssistantPerson:wcaId}}}];
      }
      row.children = cells.filter((_, j) => keep[j]);
    });
    if (node.align) node.align = node.align.filter((_, j) => keep[j]);
    return true;
  });
}

/** Only attach an identity from this row or an unambiguous, verified source. */
export function linkAssistantTable(table: AssistantTable, sources: AssistantSource[] = []): AssistantTable {
  if ([...(table.links ?? []), ...(table.cellLinks?.flat() ?? [])].some(href => href && href !== assistantEntityHref(href))) {
    table = {...table, links:table.links?.map(assistantEntityHref), cellLinks:table.cellLinks?.map(row => row.map(href => href && assistantEntityHref(href)))};
  }
  if (table.title && !table.titleHref) {
    const matches=new Set(sources.filter(s=>s.title===table.title).map(s=>assistantEntityHref(s.href))
      .filter(href=>/^\/wca\/(?:persons\/\d{4}[A-Z]{4}\d{2}|comp\/[\w-]+)$/.test(href)));
    if (matches.size===1) table={...table,titleHref:[...matches][0]};
  }
  const personColumn = table.columns.findIndex(label => personLabel.test(label.trim()));
  const idColumn = table.columns.findIndex(isAssistantPersonIdColumn);
  const compColumn = table.columns.findIndex(label => /^(?:比赛|赛事|比赛或场景|Competition|Competition or setting)$/i.test(label));
  if (personColumn < 0 && compColumn < 0 && idColumn < 0) return table;
  let changed = false;
  let moveRowLinks = false;
  const cellLinks = table.rows.map((row,i) => {
    const cells = row.map((_,j) => table.cellLinks?.[i]?.[j] ?? null);
    for (const [column, prefix] of [[personColumn,'/wca/persons/'],[compColumn,'/wca/comp/']] as const) {
      if (column < 0 || !row[column] || row[column] === '—') continue;
      const rowHref = table.links?.[i];
      let href = cells[column] || (rowHref?.startsWith(prefix) ? rowHref : null);
      if (!href && column === personColumn && /^\d{4}[A-Z]{4}\d{2}$/.test(row[column])) href = prefix + row[column];
      if (!href && column === personColumn && /^\d{4}[A-Z]{4}\d{2}$/.test(row[idColumn] ?? '')) href = prefix + row[idColumn];
      if (!href) {
        const candidates = new Set(sources.filter(source => assistantEntityHref(source.href).startsWith(prefix) && source.title === row[column]).map(source=>assistantEntityHref(source.href)));
        if (candidates.size === 1) href = [...candidates][0];
      }
      if (href && cells[column] !== href && !(column === 0 && rowHref === href)) { cells[column] = href; changed = true; }
      if (href && column !== 0 && rowHref === href) moveRowLinks = true;
    }
    if (idColumn >= 0 && /^\d{4}[A-Z]{4}\d{2}$/.test(row[idColumn]) && !cells[idColumn]) {
      cells[idColumn] = '/wca/persons/' + row[idColumn]; changed = true;
    }
    return cells;
  });
  if (!changed && !moveRowLinks) return table;
  if (moveRowLinks) cellLinks.forEach((cells,i)=>{
    const link = table.links?.[i];
    if (link && !cells.includes(link)) cells[0] ??= link;
  });
  return {...table, ...(moveRowLinks ? {links:undefined} : {}), cellLinks};
}

export function assistantTableHrefs(table:AssistantTable) {
  return [table.titleHref,...table.links ?? [],...table.cellLinks?.flat() ?? [],
    ...table.rows.flatMap(row=>row.flatMap(cell=>assistantEntityParts(cell).map(p=>p.href)))]
    .filter((href):href is string=>!!href).map(assistantEntityHref);
}

export function competitionPlace(city:string, country:string, lang:'zh'|'en', localized?:string) {
  const label = (lang === 'zh' && localized) || (lang === 'zh' ? localizeCity(city,true,country) : city);
  if (!/^(CN|China)$/i.test(country)) return label;
  const province = resolveCnProvince(city)?.[lang];
  if (!province || label.toLowerCase().includes(province.toLowerCase())) return label;
  return lang === 'zh' ? province + ' · ' + label : label + ', ' + province;
}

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
      i === 1 ? competitionPlace(value, row[country], lang) : value))),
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
