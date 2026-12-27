import { isNumericColumn, repeatsProfileTable } from './assistant-reply-layout';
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

type TableNode = {type?:string;tagName?:string;value?:string;children?:TableNode[];properties?:{href?:unknown; dataAssistantPerson?:unknown;className?:string[]}};

/** Upgrade simple GFM result grids using the same verified identities as tool tables.
 * Rich cells stay with Markdown so formatting and citations survive intact. */
export function markdownResultsTable(node:TableNode | undefined, result:AssistantAnswer, shared=false):AssistantTable | null | undefined {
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
  const headerLinks=cellLinks.shift();
  if (!columns?.length || !rows.length) return;
  if (!cellLinks.some(row=>row.some(Boolean)) && repeatsProfileTable(columns,rows,result.artifacts)) return null;
  const columnKinds=columns.map((col,j)=> /^(?:国家或地区|国家|代表国家或地区|Country(?: or region)?|Representing)$/i.test(col) &&
    rows.every(row=>!row[j] || /^[A-Z]{2}$/.test(row[j])) ? 'country' as const : /^(?:日期|Date)$/i.test(col) ? 'date' as const : 'text' as const);
  const table=linkAssistantTable({kind:'table', title:'', columns, rows, columnKinds, cellLinks},result.sources);
  if (table.cellLinks?.flat().some(h=>h?.startsWith('/wca/persons/') || h?.startsWith('/wca/comp/'))) return table;
  // Plain numeric Markdown and structured results share the same column layout.
  if (!headerLinks?.some(Boolean) && !cellLinks.some(row=>row.some(Boolean)) && columns.every((_,j)=>isNumericColumn(table,j))) return table;
}

// Keep Markdown structure and code intact. Only presentation nodes are changed,
// so copied text, conversation history and streaming receipts stay identical.
export function remarkAnswerLayout(sources: AssistantAnswer['sources'], linked: Set<string>) {
  return () => (tree: MarkdownNode) => {
    const seen = new Set(Array.from(linked, linkKey));
    const profiles = new Set(sources.filter(s=>seen.has(linkKey(s.href)) && /^\/wca\/persons\//.test(linkKey(s.href))).map(s=>s.title));
    function prune(node: MarkdownNode) {
      if (!node.children || ['code','inlineCode','link','linkReference','table'].includes(node.type)) return;
      let sourceLine=false;
      node.children = node.children.filter((child,i)=>{
        if (node.type==='paragraph' && child.type==='text' && /(?:来源|sources?)\s*[:：]/i.test(child.value ?? '')) sourceLine=true;
        if (child.type==='link' && child.url && !child.url.startsWith('#')) {
          const path=linkKey(child.url);
          // In a source note the model sometimes appends the literal profile
          // path after its label. Preserve normal inline links and named links.
          const before=node.children?.[i-1], after=node.children?.[i+1];
          if (seen.has(path) && child.children?.[0]?.value===child.url && before?.type==='text' && before.value &&
            (sourceLine || (linked.has(path) && /^\/wca\/persons\//.test(path)))) {
            const bracket=before.value.match(/([（(])\s*$/)?.[1];
            const close=bracket==='（' ? '）' : ')';
            if (bracket && after?.type==='text' && after.value?.startsWith(close)) {
              before.value=before.value.slice(0,before.value.lastIndexOf(bracket)).trimEnd();
              after.value=after.value.slice(1);
              return false;
            }
            if (/[\p{L}\p{N}]\s*$/u.test(before.value)) {
              before.value=before.value.trimEnd();
              return false;
            }
          }
          seen.add(path);
          return true;
        }
        const match = child.type==='link' && /^#assistant-source-(\d+)$/.exec(child.url ?? '');
        const source = match && sources[Number(match[1])];
        if (!source || source.id.startsWith('photo:')) {
          prune(child);
          return true;
        }
        const key = linkKey(source.href);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }
    tree.children = tree.children?.flatMap(node=>{
      if (node.type !== 'paragraph') { prune(node); return [node]; }
      const count = node.children?.length;
      prune(node);
      const parts = node.children ?? [];
      // assistantTableProse may already have removed the last citation.
      // Drop only a plain attribution to the same linked profile.
      const removed=count!==parts.length;
      if ((removed || profiles.size) && parts.every(p=>p.type==='text')) {
        const raw=parts.map(p=>p.value).join('');
        const text=removed ? raw.replace(/[ \t]+(?=[，。！？、；：）])/g,'') : raw;
        const note=/(^|[。！？])\s*(?:数据)?来源(?:的页面)?\s*[:：为是]\s*(?:本站中?|魔方根（CubeRoot）网站)?\s*([^。，、；：\n]{1,100}?)\s*。?\s*$/.exec(text);
        const name=note?.[2].replace(/\s*的?\s*(?:WCA\s*)?(?:个人主页|个人页面?|选手页面?|选手档案|档案)$/,'');
        const value=note && name && profiles.has(name) ? text.slice(0,note.index)+note[1] : text;
        if (!value.trim() || (removed && /^(?:(?:数据)?来源|参考资料|sources?)?\s*[:：。.]?$/i.test(value.trim()))) return [];
        if (value!==raw) node.children=[{type:'text',value}];
      }
      return [node];
    });
  };
}

// Only annotate unformatted prose, never a code sample, link, or data cell.
// Keep dates on one line and give explicit results in the lead more weight.
function facts(part:TableNode, lead:boolean):TableNode[] {
  if (part.type!=='text' || !part.value) return [part];
  const pattern=/\b\d{4}-\d{2}-\d{2}\b|世界第\s*\d+(?:\s*名)?|\b(?:\d{1,3}:)?\d{1,5}(?:\.\d{1,3})?[ \t]*(?:秒|场|步|seconds?\b|competitions?\b)/g;
  const out:TableNode[]=[];
  let start=0;
  for (const match of part.value.matchAll(pattern)) {
    const date=match[0].includes('-');
    if (!lead && !date) continue;
    if (match.index>start) out.push({type:'text',value:part.value.slice(start,match.index)});
    out.push({type:'element',tagName:date?'span':'strong',properties:{className:['assistant-fact']},
      children:[{type:'text',value:match[0]}]});
    start=match.index+match[0].length;
  }
  return start ? [...out,{type:'text',value:part.value.slice(start)}] : [part];
}

// Work on the rendered paragraph tree, keeping all inline formatting, marker
// placement, and the original text content (including spaces) intact.
export function rehypeAssistantParagraphs() {
  return (tree: TableNode) => {
    tree.children=tree.children?.flatMap(node=>{
      const parts=node.children ?? [];
      if (node.tagName!=='p' || parts.some(p=>p.tagName==='br'||p.value?.includes('\n'))) return [node];
      const text=parts.map(p=>p.value).join('');
      const limit=/[。！？]/.test(text) ? 125 : 360;
      if (text.length<limit) return [node];
      const paragraphs:TableNode[]=[];
      let group:TableNode[]=[], size=0, split=false;
      for (const part of parts) {
        if (part.tagName || !part.value) {group.push(part);continue;}
        let start=0;
        const cuts=Array.from(part.value.matchAll(/[。！？]|[.!?](?=\s|$)/g),m=>m.index+1);
        for (const end of [...cuts,part.value.length]) {
          if (end===start) continue;
          const sentence=part.value.slice(start,end);
          if (split && sentence.trim() && !/^[，。！？、；：）”]/.test(sentence)) {
            paragraphs.push({...node,children:group});
            group=[];size=0;split=false;
          }
          group.push({...part,value:sentence});
          size+=sentence.length;
          split=size>=limit/2 && end<=(cuts.at(-1) ?? 0);
          start=end;
        }
      }
      return [...paragraphs,{...node,children:group}];
    });
    tree.children?.forEach((node,i)=>{
      function annotate(container: TableNode) {
        if (!['p','li','ol','ul','blockquote'].includes(container.tagName ?? '')) return;
        container.children=container.children?.flatMap(part=>{
          if (part.tagName) annotate(part);
          return facts(part,i===0 && node.tagName==='p');
        });
      }
      annotate(node);
    });
  };
}
