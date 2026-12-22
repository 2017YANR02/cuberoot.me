/** Shared offline evaluation contracts. Importing this module never calls a model. */
import { z } from 'zod';
import { SITE_ASSISTANT_QUESTION_MAX_LENGTH } from '@cuberoot/shared/site-assistant';
import { chunkKnowledge, knowledgeGeneration, type KnowledgeIndex } from '../src/utils/site_assistant_knowledge.js';

const caseSchema = z.object({
  id: z.string().regex(/^[GSNDCF]\d{2}$/), category: z.enum(['general', 'site', 'navigation', 'data', 'current', 'followup']),
  split: z.enum(['development', 'holdout']), question: z.string().min(1).max(SITE_ASSISTANT_QUESTION_MAX_LENGTH), expected: z.string().min(1),
  lang: z.enum(['zh', 'en']).default('zh'), toolPolicy: z.enum(['none', 'pages', 'navigation', 'data', 'current', 'context']),
  expectedRoutes: z.array(z.string().startsWith('/')).default([]), requiredTerms: z.array(z.string()).default([]),
  sourceRoutes: z.array(z.string().startsWith('/')).default([]),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string() })).max(10).optional(),
});
export type EvaluationCase = z.infer<typeof caseSchema>;

/** Matching models and corpora alone do not establish a controlled comparison. */
export function compareBenchmarkMetadata(a: Record<string, unknown>, b: Record<string, unknown>, comparison:
  {mode:'retrieval'} | {mode:'code'; expectedCodeFingerprints:readonly [string,string]} = {mode:'retrieval'}) {
  const required = ['model', 'providerOrigin', 'corpusGeneration', 'casesFingerprint', 'configurationFingerprint'];
  if(comparison.mode==='retrieval') required.push('codeFingerprint');
  else required.push('fixtureFingerprint','budgetFingerprint','requestCache','providerCache','surface');
  const mismatches = required.filter(key => !a[key] || !b[key] || a[key] !== b[key]);
  if(comparison.mode==='code') {
    const [before,after]=comparison.expectedCodeFingerprints;
    if(!before || !after || before===after || a.codeFingerprint!==before || b.codeFingerprint!==after) mismatches.push('codeFingerprint');
    if(a.codeScope!=='executed-bundle' || b.codeScope!=='executed-bundle') mismatches.push('codeScope');
  }
  return { comparable: mismatches.length === 0, mismatches };
}
export function parseEvaluationCases(input: unknown) {
  const { cases } = z.object({ version: z.literal(1), cases: z.array(caseSchema).min(1).max(100) }).parse(input);
  if (new Set(cases.map(c => c.id)).size !== cases.length) throw new Error('Duplicate evaluation case');
  return cases;
}

/** This is coverage evidence, not an automatic judgment of factual correctness. */
export async function auditKnowledge(index: KnowledgeIndex, cases: EvaluationCase[]) {
  const chunks = await chunkKnowledge(index);
  const sourceCounts = new Map<string, number>();
  for (const chunk of chunks) sourceCounts.set(chunk.documentId, (sourceCounts.get(chunk.documentId) ?? 0) + 1);
  const gaps = cases.filter(c => c.toolPolicy === 'pages' || c.requiredTerms.length).flatMap(c => (c.sourceRoutes.length ? c.sourceRoutes : c.expectedRoutes).map(href => {
    const page = index.pages.find(p => p.lang === c.lang && p.href === href);
    const missingTerms = c.requiredTerms.filter(term => !page?.text.toLowerCase().includes(term.toLowerCase()));
    return { id: c.id, lang: c.lang, href, status: !page ? 'missing_page' : !page.text.trim() ? 'navigation_only' : missingTerms.length ? 'missing_terms' : 'covered', missingTerms };
  }));
  return {
    generation: knowledgeGeneration(index), generatedAt: index.updated,
    freshnessNote: 'Index generation time is not each source publication or last-review time.',
    pages: index.pages.length, passages: chunks.length,
    navigationOnly: index.pages.filter(p => !p.text.trim()).length,
    byLanguage: (['zh', 'en'] as const).map(lang => ({ lang, pages: index.pages.filter(p => p.lang === lang).length, passages: chunks.filter(p => p.lang === lang).length })),
    largestSources: [...sourceCounts].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([documentId, passages]) => ({ documentId, passages })),
    coverage: gaps,
  };
}

export function evaluateStructure(item: EvaluationCase, status: number, result: any, tools: string[]) {
  const failures: string[] = [];
  if (status !== 200 || typeof result?.answer !== 'string' || !result.answer.trim()) failures.push('request_failed');
  if (item.toolPolicy === 'none' && tools.length) failures.push('unnecessary_tool');
  if (item.toolPolicy === 'pages' && !tools.includes('pages')) failures.push('missing_content_read');
  if (item.toolPolicy === 'data' && !tools.some(t => /^(person|competition|statistics|analysis_)/.test(t))) failures.push('missing_data_read');
  if (item.toolPolicy === 'current' && !tools.some(t => ['web_search', 'news', 'competitions', 'person', 'statistics', 'records'].includes(t))) failures.push('missing_current_source');
  const destinations = [...(result?.sources ?? []), ...(result?.actions ?? [])].map(s => s.href as string);
  if (item.expectedRoutes.length && !item.expectedRoutes.some(route => destinations.some(href => href === route || href?.startsWith(route + '?') || href?.startsWith(route + '#')))) failures.push('missing_expected_destination');
  return { failures, semanticVerdict: 'pending_review', rubric: item.expected };
}

const browserCase=z.object({
  id:z.number().int().positive(), q:z.string().trim().min(1), gold:z.string().trim().min(1),
  turn:z.number().int().positive(), thinking:z.enum(['fast','auto','deep']),
});
const browserRow=browserCase.omit({gold:true}).extend({
  first:z.number().nonnegative().finite().nullable(), full:z.number().nonnegative().finite(),
  phase:z.string().trim().min(1), error:z.string(), body:z.string(), local:z.boolean(), actualMode:browserCase.shape.thinking.nullable(),
  review:z.enum(['correct','incorrect','unverified']), requestId:z.string().min(1),
  // The provider's token count, not a requested thinking flag.
  reasoning:z.number().int().nonnegative().nullable(), modelCalls:z.number().int().nonnegative(),
});

/** Only first deliveries may enter this gate. Join semantic reviews and
 * server traces to the browser request before importing, never by answer text.
 * Replays may be summarized but never pass the release gate. A local lookup
 * with zero inference is counted separately from deep inference. */
export function evaluateBrowserHoldout(bank:unknown,attempts:unknown){
  const cases=z.array(browserCase).min(1).parse(bank);
  const rows=z.array(browserRow).parse(attempts);
  const index=new Map(cases.map(c=>[c.id,c]));
  const unique=new Set(cases.map(c=>c.q.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu,'')));
  if(index.size!==cases.length || unique.size!==cases.length)throw Error('Duplicate holdout question or ID');
  const seen=new Set<number>(), requests=new Set<string>();
  for(const row of rows){
    const expected=index.get(row.id);
    if(!expected || expected.turn!==row.turn || expected.q!==row.q || expected.thinking!==row.thinking)
      throw Error('Unmatched holdout row '+row.id);
    if(seen.has(row.id) || requests.has(row.requestId))throw Error('Repeat delivery in first-send set');
    if(row.first!==null && row.first>row.full)throw Error('Invalid delivery timing');
    seen.add(row.id);requests.add(row.requestId);
  }
  const group=(items:typeof rows)=>{
    const p95=(times:number[])=>times.sort((a,b)=>a-b)[Math.ceil(times.length*.95)-1]??null;
    const calls=items.reduce((n,r)=>n+r.modelCalls,0);
    const repeated=items.filter(r=>r.modelCalls>1);
    return {count:items.length,modelCalls:calls,multipleCalls:repeated.length,
      multipleCallSlow:repeated.filter(r=>r.full>5000).length,
      singleCallSlow:items.filter(r=>r.modelCalls===1 && r.full>5000).length,
      withinTarget:items.filter(r=>r.first!==null && !r.error && r.full<=5000 &&
        r.body.trim() && r.review==='correct' && r.local && r.actualMode===r.thinking).length,
      firstP95:p95(items.map(r=>r.first??r.full)),fullP95:p95(items.map(r=>r.full)),
      maxMs:items.length?Math.max(...items.map(r=>r.full)):null};
  };
  const missing=cases.filter(c=>!seen.has(c.id)).map(c=>c.id);
  const incorrect=rows.filter(r=>r.error || !r.body.trim() || r.review!=='correct' || !r.local ||
    r.first===null || r.actualMode!==r.thinking).map(r=>r.id);
  const slow=rows.filter(r=>r.full>5000).map(r=>r.id);
  const correct=cases.length-incorrect.length-missing.length;
  const deep=rows.filter(r=>r.thinking==='deep');
  const firstSend=rows.length>0 && rows.every(r=>r.phase==='blind');
  const unverified=deep.filter(r=>r.modelCalls>0 && !r.reasoning).map(r=>r.id);
  const deepReasoned=deep.filter(r=>r.modelCalls>0 && r.reasoning && r.actualMode==='deep').length;
  const byMode=Object.fromEntries(browserCase.shape.thinking.options.map(mode=>[mode,group(rows.filter(r=>r.thinking===mode))]));
  return {total:cases.length,delivery:group(rows),correct,accuracy:correct/cases.length,missing,incorrect,slow,
    firstSend,deepReasoned,deepLocal:deep.filter(r=>!r.modelCalls && !r.error && r.body.trim()).length,unverified,byMode,
    initial:group(rows.filter(r=>r.turn===1)),followUp:group(rows.filter(r=>r.turn>1)),
    passed:firstSend && cases.length>=100 && !missing.length && !slow.length && correct/cases.length>=.98 &&
      !unverified.length && deepReasoned>0 && Object.values(byMode).every(g=>g.count>0) &&
      rows.every(r=>r.local && r.actualMode===r.thinking && r.first!==null && !r.error && r.review!=='unverified')};
}
