import type { AssistantAnswer, AssistantArtifact, AssistantChart, AssistantTable } from '@cuberoot/shared/site-assistant';
import { EVENT_DISPLAY_EN, EVENT_DISPLAY_ZH, WCA_TIMED_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import { progressChartHeading } from './assistant-chart-heading';

type ResultGroup = {artifact: AssistantArtifact; index: number; alternate?: AssistantChart};

function paired(a: AssistantChart, b: AssistantChart) {
  return a.event === b.event && a.metric !== b.metric && a.points[0]?.person &&
    a.points[0].person === b.points[0]?.person &&
    /^(单次|平均|Single|Average)$/i.test(progressChartHeading(a,b)) &&
    /^(单次|平均|Single|Average)$/i.test(progressChartHeading(b,a));
}

// A model can request single, average and combined PRs in separate calls.
// Only combine matching identities, event rows, ranking scopes and values.
function mergeProfile(a: AssistantTable, b: AssistantTable): AssistantTable | undefined {
  if (a.titleHref!==b.titleHref || a.title!==b.title || a.rows.length!==1 || b.rows.length!==1 ||
    a.rows[0][0]!==b.rows[0][0] || a.columns[0]!==b.columns[0]) return;
  const left=profileMetrics(a), right=profileMetrics(b);
  if (!left || !right) return;
  const columns=[a.columns[0]], row=[a.rows[0][0]];
  const values=new Map<string,string[]>();
  let ranking: string | undefined;
  for (const [table, metrics] of [[a,left],[b,right]] as const) {
    for (const {column,rank} of metrics) {
      const label=table.columns[column], rankName=rank ? table.columns[rank] : '';
      if (ranking!==undefined && ranking!==rankName) return;
      ranking=rankName;
      const data=table.rows[0].slice(column,(rank ?? column)+1);
      const prior=values.get(label);
      if (prior && prior.some((v,i)=>data[i]!==v)) return;
      values.set(label,data);
    }
  }
  for (const [label,data] of values) {
    columns.push(label);
    if (ranking) columns.push(ranking);
    row.push(...data);
  }
  const standings=a.standings && b.standings && a.standings.initial===b.standings.initial
    ? {initial:a.standings.initial,ranks:{...a.standings.ranks,...b.standings.ranks}} : a.standings ?? b.standings;
  return {...a,columns,rows:[row],...(standings ? {standings} : {})};
}

export function groupAssistantResults(artifacts: AssistantArtifact[] = []) {
  const groups: ResultGroup[]=[];
  artifacts.forEach((artifact,index)=>{
    const last=groups.at(-1);
    if (artifact.kind==='table') {
      const prior=last?.artifact.kind==='progress' && last.artifact.points[0]?.person===artifact.title ? groups.at(-2) : last;
      if (prior?.artifact.kind==='table') {
        const merged=mergeProfile(prior.artifact,artifact);
        if (merged) { prior.artifact=merged; return; }
      }
    }
    if (artifact.kind==='progress' && last?.artifact.kind==='progress' && !last.alternate && paired(last.artifact,artifact)) {
      last.alternate=artifact;
      return;
    }
    groups.push({artifact,index});
  });
  return groups;
}

export function isNumericColumn(table: AssistantTable, column: number) {
  const kind = table.columnKinds?.[column];
  return kind !== 'date' && kind !== 'country' &&
    table.rows.every(row => /^(?:[+-]?[0-9][0-9,.:]*%?|DNF|DNS|—|-|)$/.test(row[column] ?? '')) &&
    table.rows.some(row => /[0-9]/.test(row[column] ?? ''));
}

export function profileMetrics(table: AssistantTable) {
  if (!/^\/wca\/persons\/\d{4}[A-Z]{4}\d{2}$/.test(table.titleHref ?? '') ||
    !/^(项目|Event)$/i.test(table.columns[0]) || !table.rows.length || table.rows.some(row => row.length !== table.columns.length)
    || table.links?.some(Boolean) || table.cellLinks?.some(row => row.some(Boolean))) return;
  const metrics: {column: number; rank?: number}[] = [];
  for (let column = 1; column < table.columns.length; column++) {
    if (!/^(单次|平均|Single|Average)$/i.test(table.columns[column])) return;
    const metric = column;
    const ranked = /^(世界排名|全国排名|World rank|National rank)$/i.test(table.columns[column+1]);
    metrics.push({column: metric, rank: ranked ? ++column : undefined});
  }
  if (metrics.length===1 || (metrics.length===2 && table.columns[metrics[0].column]!==table.columns[metrics[1].column])) return metrics;
}

export function profileUnit(event: string, value: string) {
  if (!/^\d+(?:\.\d+)?$/.test(value)) return;
  const is = (id: string) => event === EVENT_DISPLAY_ZH[id] || event === EVENT_DISPLAY_EN[id];
  if (is('333fm')) return {zh:'步', en:'moves'};
  if (WCA_TIMED_EVENT_ORDER.some(is)) return {zh:'秒', en:'s'};
}

function sameValue(cell:string, value:string, event:string, rank:boolean) {
  if (cell === value) return true;
  if (value==='—') {
    // Only equivalent missing-data labels. In particular DNF and DNS are
    // results, not synonyms for an absent result.
    const note=cell.replace(/^[—–-]?\s*[（(]?|[）)]$/g,'').trim();
    return /^(?:暂无|无|未公布|没有)(?:有效)?(?:单次|平均)?(?:有效)?(?:成绩|排名|记录)?$/.test(note)
      || /^(?:n\/a|no (?:valid )?(?:result|average|single|rank))$/i.test(note) || /^[–-]$/.test(cell);
  }
  if (rank) return /^\d+$/.test(value) && cell.replace(/^(?:第\s*|#)|\s*名$/g,'')===value;
  const unit=profileUnit(event,value);
  if (!unit || !cell.startsWith(value)) return false;
  const suffix=cell.slice(value.length).trim();
  return suffix===unit.zh || suffix===unit.en || (unit.en==='s' && suffix==='seconds');
}

// A model may restate the structured PR grid with longer headings. Do not
// remove subsets, different scopes, links or annotations in the Markdown.
export function repeatsProfileTable(header: string[], rows: string[][], artifacts: AssistantArtifact[] = []) {
  return artifacts.some(table => {
    if (table.kind !== 'table') return false;
    const metrics = profileMetrics(table);
    if (!metrics || header.length !== table.columns.length ||
      table.rows.length !== rows.length || header[0] !== table.columns[0]) return false;
    // Model output can order events differently. Compare by unique event,
    // keeping both tables whenever either one has ambiguous rows.
    const eventName=(row:string[])=>row[0]?.replace(/^三阶(?=单手$|最少步$)/,'');
    const byEvent=new Map(table.rows.map(row=>[eventName(row),row]));
    if (byEvent.size!==rows.length || new Set(rows.map(eventName)).size!==rows.length) return false;
    return header.every((cell, j) => {
      const label=table.columns[j], metric=table.columns[j-1];
      if (cell===label) return true;
      if (metrics.some(m=>m.column===j)) {
        const name=cell.replace(/^(?:个人)?最[好佳]|最[好佳]$|^(?:personal )?best\s+/gi,'');
        return name.toLowerCase()===label.toLowerCase();
      }
      return metrics.some(m=>m.rank===j) && cell.replace(/\s/g,'').toLowerCase()===(metric+label).replace(/\s/g,'').toLowerCase();
    }) && rows.every(row=>{
      const event=eventName(row), original=byEvent.get(event);
      return original && row.length===header.length && row.every((cell,j)=> j===0 ||
        sameValue(cell,original[j],event,metrics.some(m=>m.rank===j)));
    });
  });
}

// Text clients need the full answer. Collapse only exact adapter-generated
// summaries whose figures are already available in the interactive result.
export function compactResultSummary(result:AssistantAnswer, prose:string) {
  const {artifacts=[],sources}=result;
  const source=sources[0];
  if(sources.length!==1 || !source.read || !/^\/wca\/persons\/\d{4}[A-Z]{4}\d{2}$/.test(source.href)) return prose;
  const [first,second]=artifacts;
  const marker='[['+source.id+']]';
  const text=prose.trim().replace(/\s*\[\[[^\]]+\]\]$/, '');
  if(artifacts.length===2 && first.kind==='progress' && second.kind==='progress' && paired(first,second)
    && source.title===first.points[0].person) {
    const endpoints=[first,second].map(a=>a.title+' '+a.points[0].label+' → '+a.points.at(-1)!.label);
    if(text===endpoints.join('\n')) return marker;
  }
  if(artifacts.length!==1 || first.kind!=='table' || source.href!==first.titleHref ||
    first.standings?.initial!=='world' || first.rows.length!==1 || profileMetrics(first)?.length!==2) return prose;
  const [event,single,rank,average,averageRank]=first.rows[0];
  if(![rank,averageRank].every(v=>/^[1-9]\d*$/.test(v)))return prose;
  if(text===event+'个人最佳成绩：单次 '+single+'（世界第 '+rank+' 名），平均 '+average+'（世界第 '+averageRank+' 名）。'
    || text===event+' personal bests: single '+single+' (world rank '+rank+'), average '+average+' (world rank '+averageRank+').') return '';
  return prose;
}
