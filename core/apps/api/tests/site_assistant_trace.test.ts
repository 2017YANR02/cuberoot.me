import { describe, expect, it, vi } from 'vitest';
import { assistantTrace } from '../src/utils/site_assistant_trace.js';
import { startAssistantMonitor, recordAssistantModel } from '../src/utils/site_assistant_monitor.js';
import { assistantStage } from '../src/utils/site_assistant_diagnostics.js';
import { createAdminAssistantRoutes } from '../src/routes/admin_assistant.js';
import { answerSiteQuestion } from '../src/utils/site_assistant.js';

describe('assistant request breakdown', () => {
  it('measures interval unions including unfinished calls without double counting nested reads', () => {
    let now=10;
    const trace=assistantTrace(0,()=>now);
    const first=trace.begin('data');
    now=15;
    const next=trace.begin('data');
    now=20;
    const model=trace.begin('provider');
    now=30;
    first(); first();
    now=35;
    next();
    now=40;
    expect(trace.snapshot()).toMatchObject({measuredMs:30,unattributedMs:10,phases:{
      data:{calls:2,ms:25,inFlight:0},provider:{calls:1,ms:20,inFlight:1},
    }});
    model();
    now=45;
    expect(trace.snapshot().unattributedMs).toBe(15);
  });
  it('persists failed and direct turns independently with no user content in stage names', async () => {
    const db=vi.fn().mockResolvedValue([]);
    const input={uid:null,question:'secret',lang:'zh',model:'test',streaming:true,imageCount:0,historyCount:0};
    const failed=await startAssistantMonitor(input,db);
    const local=await startAssistantMonitor(input,db);
    const [error,answer]=await Promise.allSettled([
      failed.run(()=>assistantStage('model',async()=>{
        const call=recordAssistantModel('test',true);
        call(undefined,{reason:'aborted'});
        throw new Error('secret');
      })),
      local.run(()=>answerSiteQuestion('计算 ao5：9、10、11、12、13 秒','zh',null,AbortSignal.timeout(2000))),
    ]);
    expect(error.status).toBe('rejected');
    if(answer.status==='rejected')throw answer.reason;
    await failed.finish('error','timeout');
    await local.finish('success',undefined,answer.value);
    const [a,b]=db.mock.calls.filter(([sql])=>sql.startsWith('UPDATE')).map(([,args])=>args[7]);
    expect(a.trace.phases).toMatchObject({provider:{calls:1,inFlight:0},model:{calls:1,inFlight:0}});
    expect(JSON.stringify(a.trace)).not.toContain('secret');
    expect(b.trace.phases).toMatchObject({interpret:{calls:1},assemble:{calls:1},dispatch:{inFlight:0}});
    expect(b.turn).toEqual({operation:'request',to:'ao5',outcome:'answered'});
    expect(b.models).toEqual([]);
    expect(b.trace.phases.provider).toBeUndefined();
  });
  it('reports visible and server times separately, retaining failures and isolating retries',async()=>{
    const runQuery=vi.fn().mockResolvedValue([]);
    const app=createAdminAssistantRoutes({runQuery,authorize:async()=>{}});
    const response=await app.request('/admin/assistant/latency?v=3&days=7');
    expect(await response.json()).toEqual({targetMs:5000,days:7,groups:[]});
    const [[sql,args]]=runQuery.mock.calls;
    expect(args).toEqual([7,5000,5000]);
    for (const part of ['GROUP BY release,mode,level,follow_up,retry','wasHidden','timeouts','missing_visible','unpriced_calls','provider_p95_ms','firstVisibleAnswerMs']) expect(sql).toContain(part);
  });
});

it('separates task transitions in the opt-in latency report',async()=>{
  const runQuery=vi.fn().mockResolvedValue([]);
  const app=createAdminAssistantRoutes({runQuery,authorize:async()=>{}});
  const response=await app.request('/admin/assistant/latency?v=4&days=7');
  expect(response.status).toBe(200);
  const [[sql,args]]=runQuery.mock.calls;
  expect(args).toEqual([7,5000,5000]);
  expect(sql).toContain('GROUP BY release,mode,level,follow_up,retry,intent,prior_scope,next_scope,operation,outcome');
  expect(sql).toContain('visible_p99_ms');
  expect(sql).toContain('first_p99_ms');
  expect(sql).toContain("outcome IN ('answered','clarification')");
});
