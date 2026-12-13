import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {replayMassan,massanRequests} from '../massan.js';
import {enrich,validateRoute,replayAliases,actionMatchesToken} from '../core.js';

const release=new URL('../engine/releases/b085f498da8f32959316285f686a3fe95b1df10980f7397e71b24fef8f06a7d4/dist/',import.meta.url);
const data=JSON.parse(await readFile(new URL('../engine/massan.json',import.meta.url),'utf8'));

test('no generated route for a missing case or a modified replay',async()=>{
  assert.throws(()=>massanRequests(data,'PLL:Y'),/記録/);
  await assert.rejects(replayMassan(data,'PLL:H',async(url,opts)=>{
    const req=JSON.parse(opts.body);
    return Response.json({...req,path:req.path.slice(1)});
  }),/一致/);
});

test('the entire case list replays recorded actions and grips without model search',async()=>{
  const {default:init,Engine}=await import(new URL('yubi_engine.js',release));
  await init({module_or_path:await readFile(new URL('yubi_engine_bg.wasm',release))});
  const engine=new Engine(await readFile(new URL('bundle.json',release),'utf8'));
  const catalog=JSON.parse(engine.catalog_json()).rows,tasks=JSON.parse(engine.label_tasks_json()).tasks;
  const schedule=async(url,opts)=>{
    assert.equal(url,'/api/refresh-schedule');
    return new Response(engine.refresh_schedule(opts.body));
  };
  try{
    assert.deepEqual(tasks.filter(t=>!data.cases[t.id]).map(t=>t.id),['PLL:Y']);
    assert.equal(Object.keys(data.cases).length,957);
    let paths=0;
    for(const {id} of tasks){
      if(!data.cases[id])continue;
      const entry=data.cases[id];
      const list=await replayMassan(data,id,schedule);
      assert.equal(list.length,entry.paths.length);
      for(const [i,raw] of list.entries()){
        const route=enrich(validateRoute(replayAliases(raw,raw.id)),catalog);
        const saved=entry.paths[i];
        assert.deepEqual(route.path,saved.path.map(j=>data.keys[j]),id);
        assert.deepEqual(route.initial_holds,saved.initial_holds,id);
        assert.equal(route.massanId,id);
        const tokens=entry.alg.split(' ');
        assert.equal(route.moves.length,tokens.length,id);
        route.moves.forEach((m,j)=>assert.ok(actionMatchesToken(m.row,tokens[j]),id));
        const regrips=route.regrips.filter(g=>!g.initial_setup);
        assert.deepEqual(regrips.map(g=>g.path_index).sort((a,b)=>a-b),
          route.path.flatMap((k,j)=>k.includes('__REGRIP_')?[j]:[]),id);
        paths++;
      }
    }
    assert.equal(paths,963);
  }finally{engine.free();}
});
