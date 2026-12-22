import { assistantEntityHref, assistantEntityParts, assistantTableHrefs, compactCompetitionProse, isCompetitionDirectoryTable, linkAssistantTable, visibleAssistantTable } from './site_assistant_competition_table';
import { assistantAlgorithmsText, isAssistantSourceHref, SITE_ASSISTANT_HISTORY_MESSAGE_MAX_LENGTH, type AssistantAnswer, type AssistantArtifact, type AssistantTable } from './site_assistant';
import { countryName } from './country-name';
import { formatWcaResult } from './wca_format_result';

function assistantArtifactText(a: AssistantArtifact, origin: string, context = false): string {
  if (a.kind === 'algorithms') return context ? assistantAlgorithmsText(a) : [a.title, ...a.cards.map(c=>a.display==='image' ? c.name : `${c.name}\n${c.alg}`)].join('\n\n');
  if (a.kind === 'table') return [a.title,
    ...(context ? ['[UI row is the 1-based position in this displayed table, not a performance rank. An unqualified ordinal such as "the second person" refers to this table order, unless the user explicitly refers to a ranking in the prose.]'] : []),
    [...(context ? ['UI row'] : []), ...a.columns].join('\t'), ...a.rows.map((row, index) => {
    const cells = row.map((cell, column) => {
      const href = a.cellLinks?.[index]?.[column] ?? (column === 0 ? a.links?.[index] : undefined);
      return context && href && isAssistantSourceHref(href) ? `${cell} (${href})` : cell;
    });
    return [...(context ? [String(index + 1)] : []), ...cells].join('\t');
  })].join('\n');
  if (a.kind === 'cube-photo') return [a.title, a.status === 'partial' ? 'The complete state is ambiguous; displayed algorithms work for every compatible state.' : a.status === 'corners-only' ? 'Only last-layer corners are known; edges and the M slice are not reconstructed.' : 'Assumes solved F2L and standard colors. Each algorithm is independent and includes AUF.',
    ...(a.recognition?.status === 'ok' || a.recognition?.status === 'corners-only' ? [(['U','F','R'] as const).map(face => `${face}: ${(a.recognition!.candidates[0] ?? a.recognition!.cornerCandidates![0]).frame[face]}`).join(' ')] : [a.status]),
    ...a.results.map(r => r.match ? `${r.set.toUpperCase()} [${r.match.name}](${new URL(r.match.href, origin).href})\n${r.match.alg}` : `${r.set.toUpperCase()}: ${r.status}`)].join('\n');
  return [a.title, ...a.points.map(p => [p.date, formatWcaResult(p.value, a.event, a.metric), ...(context ? [p.person, p.label] : [])].join('\t'))].join('\n');
}

/** Drop a standalone recital only when its entity and every stated value belong to the same row. */
function compactIdentityRows(body: string, tables: AssistantTable[]) {
  if (/^ {0,3}(?:```|~~~)/m.test(body)) return body;
  const citations = new Set<string>();
  const kept = body.split('\n').filter(original => {
    const line=original.replace(/(?:\s*\[\[[^\]\n]+\]\])+\s*$/u,'').trim();
    const duplicate=tables.some(table => table.rows.some((row, i) => {
      const entity = row.some((cell, j) => {
        const link = table.cellLinks?.[i]?.[j] ?? (j === 0 ? table.links?.[i] : '');
        return cell && link?.startsWith('/wca/') && line.includes(cell);
      });
      if (!entity) return false;
      // Keep labels bound to their values: swapping the single and average is
      // different information, even though both numbers occur in the same row.
      const normalize=(value:string)=>value.trim().replace(/^[-*•]\s+/,'').replace(/[。.]$/,'').replace(/[：:，,、（）()\s]+/gu,' ').trim();
      const identity=row.findIndex((_,j)=>(table.cellLinks?.[i]?.[j] ?? (j===0?table.links?.[i]:''))?.startsWith('/wca/persons/'));
      const forms=[row.join(' ')];
      // The historical record adapter emits type, value, holder, event and date
      // in that order; the optional ID column provides its link in the table.
      if (table.columns.join('|')==='类型|成绩|选手|WCA ID|比赛|日期' || table.columns.join('|')==='Type|Result|Person|WCA ID|Competition|Date') {
        const [kind,value,person,,competition,date]=row;
        forms.push([kind,value,person,competition,date].join(' '),[kind,value,'秒',person,competition,date].join(' '));
      }
      if (identity>=0) {
        const stats=row.flatMap((cell,j)=>j===identity || !cell || cell==='—' || /^WCA ID$/i.test(table.columns[j]) ? [] : [table.columns[j]+' '+cell]);
        if (stats.length) forms.push(row[identity]+' '+stats.join(' '));
      }
      return forms.some(form=>form && normalize(form)===normalize(line));
    }));
    if (duplicate) for (const marker of original.matchAll(/\[\[[^\]\n]+\]\]/gu)) citations.add(marker[0]);
    return !duplicate;
  }).join('\n').trim();
  return [kept,...[...citations].filter(marker=>!kept.includes(marker))].filter(Boolean).join(' ');
}

/** Only discard Markdown rows when every cell is already present in a structured table. */
export function assistantTableProse(result: AssistantAnswer): string {
  const tables=(result.artifacts ?? []).filter(a=>a.kind==='table').map(a=>linkAssistantTable(a,result.sources));
  if (!tables.length) return result.answer;
  const links=new Set(tables.flatMap(assistantTableHrefs));
  let body=result.answer.replace(/(?:\s*\[\[[^\]\n]+\]\])+\s*$/u, suffix=>suffix.replace(/\[\[([^\]\n]+)\]\]/gu,(marker,id)=>{
    const source=result.sources.find(source=>source.id===id);
    return source && links.has(assistantEntityHref(source.href)) ? '' : marker;
  })).trimEnd();
  // Drop a parenthetical ID annotation beside a name when its profile
  // is already linked in the table. Preserve explicit ID answers and URLs.
  if (!body.includes('`')) {
    body = body.replace(/([（(][^（）()\n,，]+)[，,]\s*WCA[ _-]*ID[：:\s]+(\d{4}[A-Z]{4}\d{2})([）)])/gi,
      (annotation, name, id, close) => links.has('/wca/persons/'+id) ? name+close : annotation);
  }
  const options=result.clarificationOptions;
  if(options?.length && tables.some(t=>t.rows.length===options.length && t.columns.includes('WCA ID'))) {
    const list=options.map((option,i)=>(i+1)+'. '+option.label).join('\n');
    if(body.endsWith('\n'+list))body=body.slice(0,-list.length).trimEnd();
  }
  const directories = tables.filter(isCompetitionDirectoryTable);
  if (directories.length && !/^(?: {0,3})(?:```|~~~)/m.test(body)) {
    const linked = new Set(directories.flatMap(table=>table.links ?? []));
    const rowIds = new Set(result.sources.filter(source=>linked.has(source.href)).map(source=>source.id));
    body = body.replace(/[ \t]*\[\[([^\]\n]+)\]\]/gu,(marker,id)=>rowIds.has(id) ? '' : marker);
    for (const table of directories) body = compactCompetitionProse(body,table,table.columns[1]==='城市'?'zh':'en');
  }
  if (body.includes('|') && !/^(?: {0,3})(?:```|~~~)/m.test(body)) {
    body=body.replace(/(?:^\|[^\n]*\|[ \t]*(?:\n|$))+/gm, block=>{
      const grid=block.trim().split('\n').map(line=>line.trim().slice(1,-1).split('|').map(cell=>cell.trim()));
      if (grid.length<3 || !grid[1].every(cell=>/^:?-{3,}:?$/.test(cell))) return block;
      const [header,,...rows]=grid;
      const same=(cells:string[],other:string[])=>cells.length===other.length && cells.every((cell,i)=>cell===other[i]);
      return tables.some(t=>same(header,t.columns) && rows.length===t.rows.length &&
        rows.every((row,i)=>same(row,t.rows[i]))) ? '' : block;
    }).trim();
  }
  body = compactIdentityRows(body,tables);
  return tables.some(table=>table.title===body) ? '' : body;
}

function linkedTableText(table: AssistantTable, origin: string) {
  const escape=(value:string)=>value.replace(/[\\|`*_\[\]<>]/g,'\\$&').replace(/\s*\n\s*/g,' ');
  const line=(cells:string[])=>'| '+cells.join(' | ')+' |';
  const zh=table.columns.some(column=>/[\u3400-\u9fff]/u.test(column));
  const title = table.titleHref && isAssistantSourceHref(table.titleHref) ? `[${escape(table.title)}](<${new URL(table.titleHref,origin).href}>)` : table.title;
  return [title,'',line(table.columns.map(escape)),line(table.columns.map(()=>'---')),
    ...table.rows.map((row,i)=>line(row.map((cell,j)=>{
      const parts=assistantEntityParts(cell);
      if (parts.length) return parts.map(p=>p.href ? `[${escape(p.text)}](<${new URL(p.href,origin).href}>)` : escape(p.text)).join('');
      const label=escape(table.columnKinds?.[j]==='country' ? countryName(cell,zh) : cell);
      const href=table.cellLinks?.[i]?.[j] ?? (j===0 ? table.links?.[i] : undefined);
      return href && isAssistantSourceHref(href) ? `[${label}](<${new URL(href,origin).href}>)` : label;
    })))].join('\n');
}

/** Export a single answer, including its citations and structured results. */
export function assistantAnswerText(result: AssistantAnswer, origin: string) {
  const text = assistantTableProse(result).replace(/\[\[([^\]\n]+)\]\]/g, (_marker, id: string) => {
    const source = result.sources.find(s => s.id === id && isAssistantSourceHref(s.href));
    return source ? `[${source.title}](${new URL(source.href, origin).href})` : '';
  });
  const tables = (result.artifacts ?? []).map(a => {
    if (a.kind !== 'table') return assistantArtifactText(a,origin);
    const table=visibleAssistantTable(a,result.sources);
    if (!table.columns.length) return '';
    return assistantTableHrefs(table).length ? linkedTableText(table,origin) : assistantArtifactText(table,origin);
  });
  return [text, ...tables].filter(Boolean).join('\n\n');
}

/** Preserve what the visitor actually saw so "the second person" has a subject. */
export function assistantAnswerHistory(result: AssistantAnswer, origin: string): string {
  const omitted = '\n[Earlier answer context truncated; omitted rows are unavailable.]';
  const bounded = (text: string, limit: number) => text.length <= limit ? text : text.slice(0, limit - omitted.length) + omitted;
  const destinations = [...new Map([...result.sources, ...(result.actions ?? [])]
    .filter(source => isAssistantSourceHref(source.href))
    .map(source => [source.href, `${source.title} (${source.href})`])).values()];
  const hasContext = !!result.artifacts?.length || destinations.length > 0;
  const text = assistantAnswerText({...result, artifacts: []}, origin);
  if (!hasContext) {
    // Preserve the order the user saw, including when the server reordered model suggestions.
    // Only labels belong in history, never hidden replies or editable prefixes.
    const choices=result.clarificationOptions;
    const list=choices && choices.length>1 && choices.every(o=>!o.compose && o.reply===o.label) && !/^\s*\d+[.)、]\s+/m.test(text)
      ? choices.map((option,index)=>`\n${index+1}. ${option.label}`).join('') : '';
    return bounded(text+list, SITE_ASSISTANT_HISTORY_MESSAGE_MAX_LENGTH);
  }
  const header = '[Previous displayed answer and results, for conversation context only; reverify facts with tools.]';
  // A planner can present registered training links inline without setting a
  // navigation mode. Keep their displayed order for a subsequent explicit command.
  const actions=result.actions??[];
  const inlinePaths:string[]=[];
  if(!result.navigation && !result.artifacts?.length && actions.length) {
    for(const match of result.answer.matchAll(/\[\[([^\]]+)\]\]/g)) {
      const action=actions.find(a=>a.id===match[1]);
      if(action && /^(?:page|alg|train|nav):/.test(action.id) && isAssistantSourceHref(action.href) &&
          !inlinePaths.includes(action.href))inlinePaths.push(action.href);
    }
  }
  const listed=result.navigation?actions.map(a=>a.href):inlinePaths.length===actions.length?inlinePaths:[];
  const context = [
    (result.navigation==='link' || result.navigation==='open' || !result.navigation) && listed.length===1 && isAssistantSourceHref(listed[0])
      ? 'Navigation destination: '+listed[0] : '',
    (result.navigation==='choose' || listed.length>1) && listed.length && listed.every(isAssistantSourceHref)
      ? 'Navigation choices: '+JSON.stringify(listed) : '',
    // Keep the exact public query scope with its displayed attendance table, including on restored chats.
    ...(result.artifacts?.some(a => a.kind === 'table' && /^(参赛国家和地区|Countries and regions competed in|参赛地点明细|Competition location details)$/.test(a.title))
      ? result.sources.filter(s => s.read && /^(?:person|person-countries):/.test(s.id) && isAssistantSourceHref(s.href)).map(s => 'Attendance source: ' + s.id) : []),
    destinations.length ? 'Referenced destinations:\n' + bounded(destinations.join('\n'), 2000) : '',
    ...(result.artifacts ?? []).map(a => assistantArtifactText(a, origin, true)),
  ].filter(Boolean).join('\n\n');
  // Preserve full prose whenever it fits. Only share the budget when tables or
  // charts would otherwise disappear behind a maximum-length earlier answer.
  const textBudget = Math.max(4000, SITE_ASSISTANT_HISTORY_MESSAGE_MAX_LENGTH - header.length - context.length - 4);
  return bounded([
    header, bounded(text, textBudget), context,
  ].filter(Boolean).join('\n\n'), SITE_ASSISTANT_HISTORY_MESSAGE_MAX_LENGTH);
}

export function assistantSpokenText(text: string) {
  return text.replace(/^\|(?:\s*:?-{3,}:?\s*\|)+[ \t]*$/gm, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, '')
    .replace(/[*_`#>|]/g, '').trim();
}
