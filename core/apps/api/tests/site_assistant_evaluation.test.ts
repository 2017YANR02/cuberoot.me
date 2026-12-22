import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseEvaluationCases, auditKnowledge, evaluateStructure, compareBenchmarkMetadata } from '../scripts/assistant-evaluation.js';
import { selectEvaluationCases } from '../scripts/benchmark-site-assistant.js';
const cases = parseEvaluationCases(JSON.parse(readFileSync(new URL('../../../../docs/product/assistant/benchmarks/assistant-phase1-cases.json', import.meta.url), 'utf8')));
describe('assistant evaluation boundaries', () => {
  it('allows only the predeclared code variable for frozen code A/B comparisons',()=>{
    const a={model:'model',providerOrigin:'https://fixture.example',corpusGeneration:'corpus',codeFingerprint:'before',codeScope:'executed-bundle',casesFingerprint:'cases',configurationFingerprint:'config',fixtureFingerprint:'fixture',budgetFingerprint:'budget',requestCache:'fresh',providerCache:'disabled',surface:'isolated fixture'};
    const b={...a,codeFingerprint:'after'};
    const contract={mode:'code' as const,expectedCodeFingerprints:['before','after'] as const};
    expect(compareBenchmarkMetadata(a,b).comparable).toBe(false);
    expect(compareBenchmarkMetadata(a,b,contract).comparable).toBe(true);
    expect(compareBenchmarkMetadata(a,{...b,codeFingerprint:'undeclared'},contract).mismatches).toContain('codeFingerprint');
    expect(compareBenchmarkMetadata(a,{...b,fixtureFingerprint:'changed'},contract).mismatches).toContain('fixtureFingerprint');
    expect(compareBenchmarkMetadata(a,{...b,codeScope:'unbundled-unverified'},contract).mismatches).toContain('codeScope');
  });
  it('rejects comparisons between different local code, cases or missing provenance', () => {
    const meta = { model: 'model', providerOrigin: 'https://provider.example', corpusGeneration: 'corpus', codeFingerprint: 'code', casesFingerprint: 'cases', configurationFingerprint: 'config' };
    expect(compareBenchmarkMetadata(meta, { ...meta })).toEqual({ comparable: true, mismatches: [] });
    expect(compareBenchmarkMetadata(meta, { ...meta, codeFingerprint: 'new-code' })).toEqual({ comparable: false, mismatches: ['codeFingerprint'] });
    expect(compareBenchmarkMetadata(meta, { ...meta, casesFingerprint: undefined }).comparable).toBe(false);
    expect(compareBenchmarkMetadata({}, {}).comparable).toBe(false);
  });
  it('keeps 20 held-out cases separate from 40 development cases', () => {
    expect(cases).toHaveLength(60);
    expect(selectEvaluationCases(cases)).toHaveLength(40);
    expect(selectEvaluationCases(cases, 'holdout')).toHaveLength(20);
    expect(() => selectEvaluationCases(cases, 'development', 'G10')).toThrow();
    expect(() => selectEvaluationCases(cases, 'all')).toThrow();
  });
  it('distinguishes missing, navigation-only and insufficient content', async () => {
    const report = await auditKnowledge({ updated: '2026-10-26T00:00:00.000Z', pages: [{ lang: 'zh', href: '/timer', title: 'Timer', text: '' }] }, cases);
    expect(report.navigationOnly).toBe(1);
    expect(report.passages).toBe(0);
    expect(report.coverage.find(c => c.id === 'S01')?.status).toBe('navigation_only');
    expect(report.coverage.find(c => c.id === 'S06')?.status).toBe('missing_page');
  });
  it('never calls a response semantically correct just because HTTP and links succeeded', () => {
    const item = cases.find(c => c.id === 'S01')!;
    expect(evaluateStructure(item, 200, { answer: 'invented instructions', sources: [{ href: '/timer' }] }, ['navigation'])).toMatchObject({ failures: ['missing_content_read'], semanticVerdict: 'pending_review' });
    expect(evaluateStructure(cases[0], 200, { answer: 'hello' }, ['pages']).failures).toEqual(['unnecessary_tool']);
  });
});

import {evaluateBrowserHoldout} from '../scripts/assistant-evaluation.js';

it('gates the full first-send bank on reviewed content, timeouts and provider reasoning',()=>{
  const bank=Array.from({length:100},(_,i)=>({id:i+1,q:'Q'+i,gold:'G'+i,turn:i%4+1,thinking:['fast','auto','deep'][i%3]}));
  const rows=bank.map(c=>({...c,phase:'blind',first:120,full:5000,body:c.gold,error:'',local:true,review:'correct',
    requestId:String(c.id),actualMode:c.thinking,reasoning:c.thinking==='deep'?18:0,modelCalls:1}));
  expect(evaluateBrowserHoldout(bank,rows)).toMatchObject({passed:true,correct:100,deepReasoned:33,initial:{count:25},followUp:{count:75}});
  expect(()=>evaluateBrowserHoldout(bank,[...rows,rows[0]])).toThrow(/Repeat/);
  expect(evaluateBrowserHoldout(bank,rows.slice(1))).toMatchObject({passed:false,missing:[1]});
  expect(evaluateBrowserHoldout(bank,rows.map(r=>({...r,reasoning:0})))).toMatchObject({passed:false,deepReasoned:0});
  expect(evaluateBrowserHoldout(bank,rows.map(r=>({...r,phase:'rerun'})))).toMatchObject({correct:100,passed:false,firstSend:false});
  expect(evaluateBrowserHoldout(bank,[...rows.slice(0,-1),{...rows.at(-1),phase:'repair'}]).passed).toBe(false);
  rows[0].review=rows[1].review='incorrect';
  expect(evaluateBrowserHoldout(bank,rows).passed).toBe(true);
  rows[2].review='incorrect';
  expect(evaluateBrowserHoldout(bank,rows).passed).toBe(false);
  const timeout={...rows[0],first:null,full:60000,error:'timeout'};
  expect(evaluateBrowserHoldout(bank,[timeout,...rows.slice(1)])).toMatchObject({passed:false,slow:[1],initial:{maxMs:60000}});
});
