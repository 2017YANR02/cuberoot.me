import { hideMarkdownPersonIds, linkAssistantTable } from '@cuberoot/shared/site-assistant-competition-table';
import { isAssistantSourceHref, type AssistantAnswer, type AssistantTable } from '@cuberoot/shared/site-assistant';

type Destination = { id: string; title: string; href: string };
type MarkdownNode = { type: string; value?: string; url?: string; children?: MarkdownNode[] };

// Language prefixes are presentation-only; query strings and fragments remain exact.
const linkKey = (href: string) => href.replace(/^\/(?:zh|en)(?=\/|$)/, '') || '/';

export function assistantAnswerLinks(result: AssistantAnswer) {
  const destinations = new Map<string, Destination>();
  for (const item of [...result.sources, ...(result.actions ?? [])]) {
    if (isAssistantSourceHref(item.href)) destinations.set(linkKey(item.href), item);
  }
  return (href: string) => destinations.get(linkKey(href));
}

/** Link plain addresses only when this answer's retrieval metadata verifies them. */
export function remarkAssistantLinks(resolve: ReturnType<typeof assistantAnswerLinks>) {
  return () => (tree: MarkdownNode) => {
    function walk(node: MarkdownNode) {
      // Never rewrite existing links, inline code, code blocks, or their contents.
      if (['link', 'linkReference', 'code', 'inlineCode'].includes(node.type) || !node.children) return;
      node.children = node.children.flatMap(child => {
        if (child.type !== 'text' || !child.value) { walk(child); return [child]; }
        const value = child.value, parts: MarkdownNode[] = [];
        const addresses = /https?:\/\/[^\s<>「」『』（）。，；！？、"']+|\/[A-Za-z0-9][A-Za-z0-9/_?&=.%#~+:-]*/g;
        let end = 0;
        for (const match of value.matchAll(addresses)) {
          const start = match.index;
          if (start > 0 && /[A-Za-z0-9/:_.-]/.test(value[start - 1])) continue;
          const address = match[0].replace(/[.,;!?:)\]]+$/, '');
          const destination = resolve(address);
          if (!destination) continue;
          if (start > end) parts.push({ type: 'text', value: value.slice(end, start) });
          parts.push({ type: 'link', url: destination.href, children: [{ type: 'text', value: address }] });
          end = start + address.length;
        }
        if (!end) return [child];
        if (end < value.length) parts.push({ type: 'text', value: value.slice(end) });
        return parts;
      });
    }
    hideMarkdownPersonIds(tree);
    walk(tree);
  };
}

type TableNode = {tagName?:string;value?:string;children?:TableNode[];properties?:{href?:unknown; dataAssistantPerson?:unknown}};

/** Upgrade simple GFM result grids using the same verified identities as tool tables.
 * Rich cells stay with Markdown so formatting and citations survive intact. */
export function markdownResultsTable(node:TableNode | undefined, result:AssistantAnswer, shared=false):AssistantTable | undefined {
  if (!node) return;
  const rows:string[][] = [];
  const cellLinks:Array<Array<string|null>> = [];
  const resolve = assistantAnswerLinks(result);
  for (const group of node.children ?? []) {
    for (const tr of group.children ?? []) {
      if (tr.tagName !== 'tr') continue;
      const values:string[] = [], urls:Array<string|null> = [];
      for (const td of tr.children ?? []) {
        if (td.tagName !== 'th' && td.tagName !== 'td') continue;
        const nodes=td.children ?? [];
        if (nodes.some(n=>n.tagName)) {
          const a=nodes[0];
          if (nodes.length!==1 || a.tagName!=='a' || a.children?.some(n=>n.tagName)) return;
          const address=a.properties?.href;
          if (typeof address!=='string') return;
          let href=resolve(address)?.href;
          if (a.properties?.dataAssistantPerson && address === '/wca/persons/'+a.properties.dataAssistantPerson) href=address;
          if (!href && shared && isAssistantSourceHref(address)) {
            const url=new URL(address,'https://cuberoot.me');
            const path=linkKey(url.pathname);
            const local=['cuberoot.me','www.cuberoot.me'].includes(url.hostname) || (typeof window!=='undefined' && url.origin===window.location.origin);
            if (local && /^\/wca\/(?:persons\/\d{4}[A-Z]{4}\d{2}|comp\/[\w-]+)$/.test(path) && !url.search && !url.hash) href=path;
          }
          if (!href) return;
          values.push((a.children ?? []).map(n=>n.value).join(''));
          urls.push(href);
        } else {
          values.push(nodes.map(n=>n.value).join(''));
          urls.push(null);
        }
      }
      rows.push(values);
      cellLinks.push(urls);
    }
  }
  const columns=rows.shift();
  cellLinks.shift();
  if (!columns?.length || !rows.length) return;
  const columnKinds=columns.map((col,j)=> /^(?:国家或地区|国家|代表国家或地区|Country(?: or region)?|Representing)$/i.test(col) &&
    rows.every(row=>!row[j] || /^[A-Z]{2}$/.test(row[j])) ? 'country' as const : /^(?:日期|Date)$/i.test(col) ? 'date' as const : 'text' as const);
  const table=linkAssistantTable({kind:'table', title:'', columns, rows, columnKinds, cellLinks},result.sources);
  return table.cellLinks?.flat().some(h=>h?.startsWith('/wca/persons/') || h?.startsWith('/wca/comp/')) ? table : undefined;
}
