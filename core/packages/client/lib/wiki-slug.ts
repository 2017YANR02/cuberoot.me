/** Keep homepage glossary results and the Wiki's share links in sync. */
export function wikiSlug(head: string): string {
  return head.toLowerCase().replace(/[^a-z0-9一-龥]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}

/** An exact headword or abbreviation takes priority over mentions in a definition. */
export function wikiHeadingRank(
  entry: { head: string; headEn?: string | null; headZh?: string | null },
  query: string,
): number {
  const en = entry.headEn?.toLowerCase();
  const zh = entry.headZh?.toLowerCase();
  if (en === query || zh === query || en?.startsWith(query + ' (') || zh?.startsWith(query + '（')) return 0;
  return entry.head.toLowerCase().includes(query) ? 1 : 2;
}
