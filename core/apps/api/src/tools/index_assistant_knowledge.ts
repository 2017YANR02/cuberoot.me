import { startAssistantMonitor } from '../utils/site_assistant_monitor.js';
/** Offline worker. Only the fixed public build artifact is sent to the embedding provider. */
import { createCompetitionProof, COMPETITION_SERVICE_HEADER } from '@cuberoot/shared/competition-access';
import { automationFetch } from '@cuberoot/shared/site-automation';
import { assistantEmbeddingConfig, embedKnowledge } from '../utils/site_assistant_embedding.js';
import { readKnowledgeIndex } from '../utils/site_assistant_knowledge.js';
import { knowledgeDatabase, indexKnowledge, knowledgeIndexStatus, rollbackKnowledge } from '../utils/site_assistant_knowledge_db.js';

let phase='configuration';
async function main() {
  const argument=(name:string)=>process.argv.find(value=>value.startsWith(`--${name}=`))?.slice(name.length+3);
  const rollbackFrom=argument('rollback-from'),rollbackTo=argument('rollback-to');
  if(rollbackFrom || rollbackTo) {
    phase='rollback';
    if(process.platform!=='linux')throw new Error('Run operational rollback on the Linux server; local fixtures use rollbackKnowledge directly');
    if(!/^[a-f0-9]{64}$/.test(rollbackFrom ?? '') || !/^[a-f0-9]{64}$/.test(rollbackTo ?? ''))throw new Error('Explicit current and target generation hashes are required');
    const db=knowledgeDatabase();
    try {console.log(JSON.stringify({event:'assistant_knowledge_rollback',...await rollbackKnowledge(db,rollbackFrom!,rollbackTo!)}));}
    finally {await db.end({timeout:0});}
    return;
  }
  if (process.env.SITE_ASSISTANT_KNOWLEDGE_ENABLED === '0') { console.log('Assistant knowledge indexing disabled'); return; }
  const config = assistantEmbeddingConfig();
  if (!config) throw new Error('Embedding configuration is missing');
  // Full indexing runs on the remote Linux server under the bounded systemd unit.
  // The maintainer's local Mac still permits only small development fixtures.
  phase='server_preflight';
  if (process.platform !== 'linux') throw new Error('Run full knowledge indexing on the remote Linux server; local computer swap restrictions still apply');
  phase='public_artifact';
  const signal = AbortSignal.timeout(15 * 60 * 1000);
  const headers: Record<string,string> = { Accept: 'application/json', 'Cache-Control': 'no-cache' };
  if (process.env.COMPETITION_ACCESS_SECRET) headers[COMPETITION_SERVICE_HEADER] = await createCompetitionProof(process.env.COMPETITION_ACCESS_SECRET, 'service', '/assistant/pages.json');
  const response = await automationFetch('assistant-index', 'https://next.cuberoot.me/assistant/pages.json', { headers, redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) });
  const index = await readKnowledgeIndex(response);
  if(index.version !== 2 && index.version !== 3) throw new Error('Deploy a supported version 2 or 3 public content index before enabling knowledge indexing');
  if (process.argv.includes('--status')) {
    const db = knowledgeDatabase();
    try {
      const [state] = await db`SELECT generation, release_id, chunk_version, chunk_count, published_at FROM site_assistant_knowledge_state WHERE singleton`;
      console.log(JSON.stringify({event:'assistant_knowledge_status', sourceUpdated:index.updated,
        indexedAt:state?.published_at, ...knowledgeIndexStatus(index,config.identity,state)}));
    } finally { await db.end({timeout:0}); }
    return;
  }
  let embedded=0;
  const budget=Number(process.env.SITE_ASSISTANT_EMBEDDING_JOB_LIMIT || 2000);
  if(!Number.isSafeInteger(budget) || budget<1 || budget>30000) throw new Error('Invalid embedding job budget');
  const db=knowledgeDatabase();
  const monitor = await startAssistantMonitor({ uid: null, question: '', lang: 'en', model: config.model, streaming: false, imageCount: 0, historyCount: 0, scope: 'index' });
  try {
    phase='index';
    const result=await monitor.run(() => indexKnowledge(db,index,config.identity,signal,async(texts,requestSignal)=>{
      embedded+=texts.length;
      if(embedded>budget) throw new Error('Embedding job budget reached; completed batches are reusable on the next run');
      return embedKnowledge(texts,requestSignal,fetch,{timeoutMs:30000,maxRetries:2});
    }));
    await monitor.finish('success');
    console.log(JSON.stringify({event:'assistant_knowledge_index',...result}));
  } catch (error) { await monitor.finish('error', 'index_failed'); throw error; } finally { await db.end({timeout:0}); }
}
main().catch(error=>{ console.error(JSON.stringify({event:'assistant_knowledge_index_failed',phase,code:error?.name ?? 'Error'}));process.exitCode=1; });
