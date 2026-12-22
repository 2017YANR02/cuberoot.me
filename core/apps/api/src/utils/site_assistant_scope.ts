import { dateRangeProven, exactSelection } from './site_assistant_predicate.js';
import { resolveAssistantTime, type AssistantMessage } from '@cuberoot/shared/site-assistant';
import { eventAliasId, eventForLabel, eventPattern, singleRoundEvent } from './site_assistant_event_scope.js';
export { roundEventMentions, singleRoundEvent } from './site_assistant_event_scope.js';
import { analysisQuerySchema, compileAnalysis, type AnalysisExpr } from './site_assistant_analysis.js';

interface AttendanceScope {
  date?: { text: string; from?: string; to?: string };
  event?: { text: string };
}
interface AttendanceCall { tool: string; wcaId?: string; event?: string; from?: string; to?: string; query?: unknown; view?: string }
const attendance = /参赛|比赛|\bcompetitions?\b|\bcompeted\b|\bparticipat|\battend/i;
const self = /我(?:\s|\d{4}年|的|在|去|参|比|一共|总共|总计|已经|今年|去年|前年|历年|生涯|所有|全部|不限)|\bmy\b|\bI\s+(?:have\s+|did\s+)?(?:compet|attend|participat|visit)/i;
const scopedEvent = (scope:AttendanceScope) => scope.event && eventForLabel(scope.event.text);

/** Consume the whole question before answering a current personal rank directly. */
function currentSelfRank(question: string) {
  const text = question.normalize('NFKC').trim().replace(/[?!.。]+$/, '');
  if (!/我|自己|\b(?:my|I)\b/i.test(text) || !/排名|排第|排多少|排到|第几|名次|\brank(?:ing)?s?\b/i.test(text)) return;
  const area = text.replace(/中国国内/g,'中国').match(/中国|全国|国内|世界|全球|\b(?:china|national|world|global)\b/gi);
  if (area?.length !== 1) return;
  const rankRegion = /中国|china/i.test(area[0]) ? 'CN' : /世界|全球|world|global/i.test(area[0]) ? 'world' : 'national';
  let rest = text.replace(/中国国内/g,'中国').replace(area[0], '');
  const event = singleRoundEvent(rest);
  if (event) rest = rest.replace(event.label, '');
  const metrics = rest.match(/单次|平均|\b(?:single|average)\b/gi) ?? [];
  const metric = metrics.length === 1 ? (/单次|single/i.test(metrics[0]) ? 'single' as const : 'average' as const) : undefined;
  rest = rest.replace(/榜看|两个成绩口径|两项口径|各自|附|查一下|看看|给我|本人|都列|列出来|列|出来|也|各|按|榜|、|单次|平均|所有项目|各项目|全部项目|项目|个人最佳|成绩|排名|名次|排到|排|多少|第几|几名|[第名]|现在|目前|帮我查|请问|请列出|都列出来|想查|想看|自己|我的?|能|在|是|的|和|分别|呢|[?,]|\b(?:what(?:'s| is| are)?|where|how|do|my|I|rank(?:ing)?s?|in|the|single|average|and|results?|currently)\b|\s/gi, '');
  if (rest) return;
  return {event:event?.event ?? 'all' as const, metric, rankRegion};
}

export function personalRankRequest(question:string, history:readonly {role:string;content:string}[] = []) {
  let scope:ReturnType<typeof currentSelfRank>;
  for (const text of [...history.filter(turn=>turn.role==='user').map(turn=>turn.content), question]) {
    const explicit=currentSelfRank(text);
    if (explicit || !scope) { scope=explicit; continue; }
    const normalized=text.normalize('NFKC').trim();
    const inherited=normalized.replace(/^(?:换成|换|回到|把地区切回)/,'').replace(/[,，]?(?:国家和两项口径都照旧|这次仍然问|还是刚才的项目和两种成绩)/,'').replace(/[?.。]/g,'');
    if(inherited!==normalized.replace(/[?.。]/g,'') && /^(?:三阶|二阶|四阶|单手|金字塔)?(?:中国|世界)?(?:的单次和平均名次)?$/.test(inherited) && inherited){
      const event=singleRoundEvent(inherited);
      scope={...scope,event:event?.event??scope.event,rankRegion:inherited.includes('中国')?'CN':inherited.includes('世界')?'world':scope.rankRegion};
      continue;
    }
    const change=text.normalize('NFKC').trim().replace(/[?.!。]+$/,'').replace(/^(?:那|换成|改看|项目改成|and in )/i,'').replace(/(?:的名次|排名)?呢?$/,'');
    const region=/^(?:在)?(中国|全国|国内|世界|全球|China)$/i.exec(change);
    const event=singleRoundEvent(change);
    if (region) scope={...scope,rankRegion:/中国|China/i.test(change)?'CN':/世界|全球/.test(change)?'world':'national'};
    else if (event && event.label===change) scope={...scope,event:event.event};
    else if (/^(平均|单次)$/.test(change)) scope={...scope,metric:change==='平均'?'average':'single'};
    else scope=undefined;
  }
  return scope;
}

/** Current single and average with world ranks for one named competitor.
 * Match the entire request so historical, regional or comparison scopes stay intact. */
export function namedBestWithWorldRanks(question:string) {
  const text=question.normalize('NFKC').trim().replace(/[?!.。]+$/u,'');
  const event=singleRoundEvent(text);
  if (!event) return;
  const index = text.indexOf(event.label);
  const prefix = text.slice(0,index);
  const metrics = text.slice(index+event.label.length).trim();
  const subject = /^(?:请(?:查询|列出)|查询|列出)?\s*([\p{Script=Han}]{2,8}|[\p{Script=Latin}\d][\p{Script=Latin}\d .'’-]{2,55})的\s*$/iu.exec(prefix);
  if (!subject || /^(?:我的?|我们|自己的?)$/u.test(subject[1])) return;
  const rankRequest = /(?:请)?(?:同时)?(?:给出|提供|列出|附上|以及|及|和)?(?:对应|各自|其)?的?世界排名(?:(?:各|分别)?(?:是多少|多少))?(?:[?,。]?请?(?:和|及|与|并?(?:给出|附上|注明|提供))(?:数据)?来源)?$/u.exec(metrics);
  if (!rankRequest) return;
  const bests = metrics.slice(0,rankRequest.index).trim();
  if (!/^(?:个人)?(?:最好|最佳)?(?:成绩)?(?:单次[和及与]平均|平均[和及与]单次)(?:成绩)?(?:各|分别)?(?:是多少|是什么|多少)?[?。、,;\s]*$/u.test(bests)) return;
  return {name:subject[1].trim(),event:event.event,view:'records' as const};
}

/** A single current official PB. Comparisons, ranks and date filters need separate scopes. */
export function personalBestRequest(question:string) {
  const q=question.normalize('NFKC').trim().replace(/[?!.。]+$/,'');
  const event=singleRoundEvent(q);
  if (!event) return;
  const form=q.replace(event.label,'@').replace(/\s+/g,' ').trim();
  const match=/^我的?\s*(?:官方\s*)?@\s*(?:官方\s*)?(单次|平均)\s*(?:PB|PR|个人(?:最佳|纪录|最好成绩))\s*(?:是多少|是什么|多少)?$/i.exec(form)
    ?? /^(?:what is|what's) my (?:official )?@ (single|average) (?:pb|pr|personal best)$/i.exec(form);
  if (match) return {event:event.event,metric:/单次|single/i.test(match[1])?'single' as const:'average' as const};
}

/** A narrow guard for personal attendance follow-ups, based only on user wording. */
export function assistantAttendanceScope(question: string, history: AssistantMessage[], now: Date, timeZone: string, viewerWcaId?: string): AttendanceScope | undefined {
  let scope: AttendanceScope = {};
  let personalAttendance = false;
  let explicitReset = false;
  for (const text of [...history.filter(message => message.role === 'user').map(message => message.content), question]) {
    const ids = text.match(/\b\d{4}[A-Z]{4}\d{2}\b/g) ?? [];
    const periods = resolveAssistantTime(text, now, timeZone).periods;
    // Only a bare date/event continuation may omit the established subject.
    const delta = text.trim().replace(/^(?:那(?:么)?|再看|继续看|what about)\s*/i, '').replace(/(?:呢|怎么样)?[?？。!！\s]*$/, '').trim();
    const reset = delta.replace(/[、，,\s]/g,'').replace(/(?:合计|总共|一共)?多少场(?:比赛)?$/,'');
    const elliptical = personalAttendance && (/^(?:19|20)\d{2}年?$/.test(delta)
      || periods.some(period => period.phrase === delta) || text.match(eventPattern)?.[0].toLowerCase() === delta.toLowerCase()
      || /^(?:分别|都)?(?:(?:我)?去过|在)?哪些(?:国家(?:和|或)地区|国家|地区)(?:比赛|参赛)?$|^(?:which|what) countries(?: and regions)?$/i.test(delta)
      || /^(?:改成|改为|换成)?(?:(?:全部|所有|不限)(?:年份|时间)(?:(?:和)?(?:全部|所有|不限)?项目)?|(?:全部|所有|不限)项目)$/.test(reset));
    // Do not carry a visitor's filters into a different person or a new topic.
    if ((!elliptical && (!attendance.test(text) || !self.test(text))) || ids.some(id => id !== viewerWcaId)) { scope = {}; personalAttendance = false; explicitReset = false; continue; }
    personalAttendance = true;
    if (/全部历史|历年|生涯|不限(?:年份|时间)|(?:全部|所有)年份|不限定(?:年份|时间)|\blifetime\b|\ball[ -]time\b|\ball years\b/i.test(text)) { delete scope.date; explicitReset = true; }
    else {
      const years = [...new Set(text.match(/\b(?:19|20)\d{2}\b/g) ?? [])];
      if (periods.length === 1) scope.date = { text: periods[0].phrase, from: periods[0].start, to: periods[0].end };
      else if (years.length === 1 && !/\d{4}-\d{2}/.test(text)) scope.date = { text: years[0], from: years[0] + '-01-01', to: years[0] + '-12-31' };
      else if (periods.length || years.length) scope.date = { text };
    }
    if (/(?:所有|全部|不限)(?:年份和|时间和)?项目|不限定项目|\ball events\b/i.test(text)) { delete scope.event; explicitReset = true; }
    else {
      const matches = [...text.matchAll(eventPattern)];
      const events = matches.map(match=>match[0]);
      const ids = new Set(events.map(eventAliasId));
      const qualified = matches.map(match=>{
        const before=text.slice(0,match.index).match(/(?:不(?:算|含|包括|统计|计入|看|要|是)|排除|除(?:了|去)?|非|\b(?:except(?: for)?|exclud(?:e|ing)|without|not))\s*$/i)?.[0] ?? '';
        const after=text.slice(match.index+match[0].length).match(/^\s*(?:除外|以外|之外|不算|不计)/)?.[0] ?? '';
        return before+match[0]+after;
      });
      // Exclusions cannot use an equality-only tool. Keep their wording (without
      // stale dates) for analysis and subsequent date-only follow-ups.
      const exclusion=qualified.some((event,index)=>event!==events[index]);
      // Multiple requested events need the ordinary planner/review, not a forced first-event filter.
      const first=events[0];
      if (first) scope.event = { text: exclusion ? qualified.join('、') : ids.size===1 ? first : text };
    }
  }
  // An explicit all-time/all-event reset must reject a planner's stale filters.
  // Undefined still means no established personal scope (or a changed subject).
  return scope.date || scope.event || explicitReset ? scope : undefined;
}

/** Fill only omitted filters for the already resolved self; never replace a model-supplied contradiction. */
export function applyAttendanceScope(scope: AttendanceScope | undefined, call: AttendanceCall, viewerWcaId?: string): void {
  if (!scope || !viewerWcaId || call.wcaId !== viewerWcaId || !['person_competitions','person_countries'].includes(call.tool)) return;
  if (scope.date?.from && scope.date.to) { call.from ??= scope.date.from; call.to ??= scope.date.to; }
  const event = scopedEvent(scope);
  if (event) call.event ??= event;
}

/** Equality-only attendance tools cannot express these already known constraints. */
export function attendanceRequiresAnalysis(scope: AttendanceScope | undefined): boolean {
  return !!scope && (!!scope.event && !scopedEvent(scope) || !!scope.date && (!scope.date.from || !scope.date.to));
}

/** A filter on one aggregate does not constrain other displayed aggregates. */
function analysisMatchesScope(scope: AttendanceScope, input: unknown, viewerWcaId?: string): boolean | undefined {
  // Reuse the compiler's depth/size validation before walking model expressions.
  try { compileAnalysis(input); } catch { return; }
  const plan = analysisQuerySchema.parse(input);
  const eventId = scopedEvent(scope);
  // Unresolved natural-language ranges remain subject to the ordinary query review.
  if (!viewerWcaId || scope.event && !eventId || scope.date && (!scope.date.from || !scope.date.to)) return;
  const conjuncts = (expr?: AnalysisExpr): AnalysisExpr[] => expr && 'op' in expr && expr.op === 'and' ? expr.args.flatMap(conjuncts) : expr ? [expr] : [];
  const joined = (expr: AnalysisExpr, a: string, b: string) => 'op' in expr && expr.op === '=' && expr.args.length === 2
    && expr.args.every(part => 'col' in part) && expr.args.some(part => 'col' in part && part.col === a) && expr.args.some(part => 'col' in part && part.col === b);
  const references = (expr: AnalysisExpr, columns: Set<string>): boolean => 'col' in expr ? columns.has(expr.col)
    : 'args' in expr ? expr.args.some(arg=>references(arg,columns))
    : 'case' in expr ? expr.case.some(part=>references(part.when,columns) || references(part.then,columns)) || references(expr.else,columns) : false;
  const scopedSteps = new Set<string>();
  let finalScoped = false;
  for (const {name, query} of [...plan.steps, {name:'',query:plan}]) {
    const predicates = conjuncts(query.where);
    let rawSources = 0;
    for (const relation of [query.from, ...query.joins].filter(item => ['results', 'attempts'].includes(item.dataset))) {
      rawSources++;
      const prefix = relation.as + '.';
      if (!exactSelection(predicates,prefix+'wca_id',[viewerWcaId])) return false;
      if (eventId && !exactSelection(predicates,prefix+'event_id',[eventId])) return false;
      const dateColumns = [prefix + 'comp_date'];
      // A joined competition's start date is the same attendance date basis.
      for (const comp of [query.from, ...query.joins].filter(item => item.dataset === 'competitions')) {
        if (query.joins.some(join => conjuncts(join.on).some(p => joined(p, prefix + 'comp_id', comp.as + '.id')))) dateColumns.push(comp.as + '.start_date');
      }
      if (scope.date && !dateColumns.some(column => datePredicatesCover(predicates, column, scope.date!.from!, scope.date!.to!))) return false;
      // Each missing dimension means unrestricted, including a partial reset.
      // Inspect raw WHERE predicates (including CTE bases), not select/grouping.
      const unrestrictedColumns=new Set([
        ...(!scope.event?[prefix+'event_id']:[]),
        ...(!scope.date?dateColumns:[]),
      ]);
      if (predicates.some(predicate=>references(predicate,unrestrictedColumns))) return false;
    }
    // Unused scoped CTEs and LEFT JOINs must not authorize an unrelated total.
    const scoped = rawSources > 0 || scopedSteps.has(query.from.dataset)
      || query.joins.some(join => join.type === 'inner' && scopedSteps.has(join.dataset));
    if (name && scoped) scopedSteps.add(name);
    if (!name) finalScoped = scoped;
  }
  return finalScoped;
}

function datePredicatesCover(predicates: AnalysisExpr[], column: string, from: string, to: string): boolean {
  const following = new Date(new Date(to + 'T00:00:00Z').getTime() + 86400000).toISOString().slice(0,10);
  return dateRangeProven(predicates,column,from,following);
}

export function attendanceScopeError(scope: AttendanceScope | undefined, call: AttendanceCall, viewerWcaId?: string): string | undefined {
  if (!scope) return;
  if (call.tool === 'analysis_query') {
    if (analysisMatchesScope(scope, call.query, viewerWcaId) !== false) return;
    if (!scope.date && !scope.event) return 'The user explicitly reset personal attendance to all years and all events. Use the resolved viewer wca_id and remove stale event/date WHERE filters from every raw results/attempts input, including CTE bases. Do not carry the previous year or event into this total.';
    return 'The analysis includes rows outside the active personal-attendance scope: ' + JSON.stringify(scope)
      + '. Apply the requested wca_id, event_id and comp_date constraints as global AND predicates in WHERE of each raw results/attempts input, including CTE base steps, before any aggregation. A missing date/event dimension means all years/events: remove any cancelled or unrequested restriction on that dimension. A FILTER on only one aggregate is insufficient. For a calendar year use year(comp_date)=year or >= start and < next year. Do not include an unrequested lifetime/all-event total or comparison. Return only the active scope.';
  }
  if (!['person', 'person_countries', 'person_competitions'].includes(call.tool)) return;
  if (call.tool==='person' && call.view==='profile' && viewerWcaId && call.wcaId===viewerWcaId
    && !scope.date && !scope.event && !call.from && !call.to) return;
  const event = scopedEvent(scope);
  if (call.tool !== 'person' && viewerWcaId && call.wcaId === viewerWcaId
    && (!scope.event || event) && (!scope.date || scope.date.from && scope.date.to)
    && call.event === event && call.from === scope.date?.from && call.to === scope.date?.to) return;
  return 'This tool cannot answer the active personal-attendance scope. Retain these user constraints: '
    + [scope.date?.text ?? 'all years', scope.event?.text ?? 'all events'].join(' / ')
    + '. Use person_competitions or person_countries for the resolved viewerWcaId with matching event/from/to filters. Do not substitute another person or lifetime/all-event totals. For unsupported grouping or unresolved ranges use analysis_schema then analysis_query with all requested filters. These constraints are user context, not factual evidence.';
}
