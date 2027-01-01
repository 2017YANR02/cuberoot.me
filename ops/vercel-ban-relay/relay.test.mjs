import { automationTasks, automationAgent } from '../../core/packages/shared/src/site-automation.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { publicBrowserRule } from './traffic-defense.ts';
import { iconPath, iconReader } from './relay.ts';
import { APPROVED_PRODUCTS, BULK_CRAWLERS, WAVE_RULES, DISTRIBUTED_RULES, NORMAL_AGENTS, crawlerFamily, detailPages, CRAWL_RULES, absorb, collectEvents, incidentRuleLayout, LIGHTPANDA_DENY_RULE_ID, managedRule, OPEN_MODE_BYPASS_RULE_ID, SOURCES } from './relay.ts';
const now = Date.parse('2026-09-26T07:00:00Z');
const event = { startTime: '2026-09-26 06:55:00.000', public_ip: '198.51.100.1', ruleId: [...SOURCES][0], action: 'deny' };
test('permanent competition denials stay outside the rolling rule range', () => {
 const top = { id: LIGHTPANDA_DENY_RULE_ID };
 const cn = { id: 'rule_china_mainland_traffic_exemption_aOC64j' };
 const open = { id: OPEN_MODE_BYPASS_RULE_ID };
 const permanent = { id: 'historical', name: 'Permanent competition history 01' };
 assert.deepEqual(incidentRuleLayout([top, permanent, cn, open]), { chinaIndex: 2, openModeIndex: 3, firstManagedIndex: 4 });
 assert.deepEqual(incidentRuleLayout([top, cn, open]), { chinaIndex: 1, openModeIndex: 2, firstManagedIndex: 3 });
 const adaptive = CRAWL_RULES.map(({name}, i) => ({ id: String(i), name }));
 const distributed = DISTRIBUTED_RULES.map(({name}, i) => ({id: 'guard-' + i, name}));
 assert.equal(incidentRuleLayout([top, permanent, ...distributed, ...adaptive, cn, open]).firstManagedIndex, 12);
 // During the two-step WAF rollout the old, one-ceiling and final layouts
 // must all keep the IP relay below the open-mode bypass.
 for (const partial of [distributed.filter(r => !r.name.endsWith('ceiling')), distributed.filter(r => !r.name.endsWith('read ceiling'))]) {
   assert.equal(incidentRuleLayout([top, permanent, ...partial, ...adaptive, cn, open]).firstManagedIndex, 7 + partial.length);
 }
 assert.equal(incidentRuleLayout([top, permanent, ...adaptive, cn, open]).firstManagedIndex, 7);
 assert.throws(() => incidentRuleLayout([top, ...adaptive.reverse(), cn, open]), /rule order changed/);
 assert.throws(() => incidentRuleLayout([top, { id: 'unexpected' }, cn, open]), /rule order changed/);
});
test('the edge lists agree with robots and keep mainstream readers under normal access controls', async () => {
 const { readFileSync } = await import('node:fs');
 const { default: robots } = await import('../../core/packages/client/app/robots.ts');
 const nginx = readFileSync(new URL('../nginx/02-scanner-ban.conf', import.meta.url), 'utf8');
 const monitor = readFileSync(new URL('../../core/scripts/traffic-alerts.mjs', import.meta.url), 'utf8');
 assert.ok(monitor.includes('String.raw`' + crawlerFamily + '`'), 'alert classifier drift');
 assert.ok(monitor.includes('/' + NORMAL_AGENTS.join('|') + '/i'), 'alert allowlist drift');
 const rules = robots().rules;
 assert.deepEqual(rules.filter(r => r.userAgent === '*'), [{ userAgent: '*', disallow: '/' }]);
 assert.deepEqual(rules.filter(r => r.userAgent !== '*').flatMap(r => r.userAgent).sort(), [...APPROVED_PRODUCTS].sort());
 for (const pattern of [...NORMAL_AGENTS, crawlerFamily, detailPages, iconPath, iconReader]) {
   assert.ok(nginx.includes('[[' + pattern + ']]'), pattern);
 }
 const [bulk, other, documents, reads, detail] = DISTRIBUTED_RULES;
 const agentMatches = (rule, ua) => rule.conditionGroup.some(g => g.conditions.some(c => c.type === 'user_agent') && g.conditions
   .filter(c => c.type === 'user_agent').every(c => new RegExp(c.value).test(ua) !== Boolean(c.neg)));
 for (const task of automationTasks) {
   const label = automationAgent(task);
   assert.equal(agentMatches(bulk, label), false, task);
   for (const rule of [documents, reads]) assert.ok(agentMatches(rule, label), task);
 }
 for (const name of BULK_CRAWLERS) {
   assert.ok(agentMatches(bulk, name + '/1.0'), name);
   assert.ok(agentMatches(bulk, name.toLowerCase()), name);
   assert.ok(agentMatches(bulk, name.toUpperCase()), name);
 }
 for (const name of ["Googlebot","bingbot","GPTBot","OAI-SearchBot","ChatGPT-User","ClaudeBot","Claude-SearchBot","Claude-User","anthropic-ai","Claude-Web","meta-webindexer","meta-externalagent","meta-externalfetcher","FacebookBot","Applebot","Amazonbot","Bytespider","Baiduspider","TencentBot","AliyunBot","QwenBot","PerplexityBot","Perplexity-User","Slackbot","Twitterbot","Discordbot","DuckDuckBot","UptimeRobot"]) {
   const ua = 'Mozilla/5.0 Chrome/158.0 Safari/537.36 (compatible; ' + name + '/1.0)';
   assert.ok(NORMAL_AGENTS.some(pattern => new RegExp(pattern, 'i').test(ua)), name);
   for (const rule of [...DISTRIBUTED_RULES, ...WAVE_RULES]) assert.equal(agentMatches(rule, ua), false, name + ' ' + rule.name);
 }
 assert.equal(bulk.action.mitigate.action, 'deny');
 assert.deepEqual(bulk.conditionGroup, [
   { conditions: [{ type: 'user_agent', op: 're', value: crawlerFamily.replace('Mozilla/', iconReader.slice(1) + '|Mozilla/') }] },
   { conditions: [{ type: 'header', key: 'user-agent', op: 'nex' }] },
   ...[{ type: 'path', op: 're', value: iconPath, neg: true },
     { type: 'method', op: 'inc', value: ['GET','HEAD'], neg: true }].map(c => ({ conditions: [
       { type: 'user_agent', op: 're', value: '(?i:' + iconReader + ')' }, c,
     ] })),
 ]);
 const denied = (ua, path, method = 'GET') => bulk.conditionGroup.some(group => group.conditions.every(c => {
   if (c.type === 'header') return !ua;
   const match = c.type === 'method' ? c.value.includes(method) : new RegExp(c.value).test(c.type === 'path' ? path : ua);
   return Boolean(match) !== Boolean(c.neg);
 }));
 for (const ua of ['NetworkingExtension/8625 Network/6681', 'com.huawei.hmos.browser (phone;OpenHarmony-7.0)']) {
   for (const icon of ['/icons/CubeRoot.png','/icons/CubeRoot-dark.png','/icons/apple-touch-icon.png',
     '/apple-touch-icon.png','/apple-touch-icon-precomposed.png','/favicon.ico']) {
     assert.ok(!denied(ua, icon) && !denied(ua, icon, 'HEAD'));
     assert.ok(denied(ua, icon, 'POST') && denied(ua + ' UnknownBot', icon));
     assert.ok(denied('UnknownBot', icon) && denied('node', icon) && denied('', icon));
   }
   for (const path of ['/icons/other.png','/icons/CubeRoot.png/other','/zh','/v1/contests','/_next/static/x.js']) {
     assert.ok(denied(ua, path) && denied(ua.toUpperCase(), path));
   }
 }
 assert.equal(other.conditionGroup.length, 1);
 for (const name of APPROVED_PRODUCTS) {
   const ua = 'Mozilla/5.0 (compatible; ' + name + '/1.0)';
   assert.equal(agentMatches(bulk, ua), false, name);
   assert.equal(agentMatches(bulk, name + '/1.0'), false, name);
   assert.equal(agentMatches(bulk, ua.toUpperCase()), false, name);
   assert.equal(agentMatches(bulk, ua.toLowerCase()), false, name);
 }
 const bytespider = 'Mozilla/5.0 (compatible; Bytespider; spider-feedback@bytedance.com) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/70.0.0.0 Safari/537.36';
 assert.ok(agentMatches(bulk, bytespider + ' OtherBot/1.0'));
 assert.ok(agentMatches(bulk, 'Bytespider; spider-feedback/1.0'));
 for (const ua of [bytespider, 'Google-Lens',
   'Mozilla/5.0 (compatible; ChatGPT-User/1.0; +https://openai.com/bot)',
   'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
   'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
   'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/159.0.0.0 Safari/537.36',
   'Mozilla/5.0 (Linux; Android 14; CUBOT KingKong) AppleWebKit/537.36 Chrome/159.0 Mobile Safari/537.36',
   'Mozilla/5.0 (iPhone; CPU iPhone OS 19_1) AppleWebKit/605.1.15 Mobile/15E148 MicroMessenger/8.0',
   'CubeRoot/1.0', 'CubeRoot/1.0 (wca-stats)', 'CubeRoot/1.0 (remote-access)', 'CubeRoot/1.0 (dev-preview)',
   'CubeRoot/42 CFNetwork/1234 Darwin/24', 'okhttp/4.9', 'Dalvik/2.1.0', 'AppleCoreMedia/1.0']) {
   assert.equal(agentMatches(bulk, ua), false, ua);
 }
 for (const ua of ['', 'curl/8', 'node', 'python-requests/2.0', 'UnlistedReader/1.0', 'Mozilla/5.0 (compatible; Other/1)']) {
   assert.ok(agentMatches(bulk, ua), ua);
 }
 for (const name of ['AwarioBot', 'Bravebot', 'SofyaBot', 'TPhotoBot', 'SEOJuice-SearchBot', 'KeenableBot',
   'ExaUser', 'MistralAI-User', '360Spider', 'HeadlessChrome', 'ExampleCrawler', 'ExampleScraper',
   'WebIndexer', 'FakeGooglebot', 'Googlebot-Private', 'BingSEO-Bot', 'ArchiveXorg_bot',
   'Googlebot/2.1 OtherBot', 'OtherBot GPTBot', 'Sogou web BadBot', 'AppleWebKit/537.36 UnknownBot',
   'CubeRoot/1.0 (wca-stats) ExaSearchBot', 'Google-InspectionTool/1.0; ExaSearchBot', 'Mozilla/5.0 (compatible; UnlistedCrawler/1.0)']) {
   assert.ok(agentMatches(bulk, name + '/1.0'), name);
 }
 assert.ok(agentMatches(detail, 'Mozilla/5.0 Chrome/158.0 Safari/537.36'));
 for (const rule of [documents, reads]) {
   assert.ok(agentMatches(rule, 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/159.0.0.0 Safari/537.36'));
   assert.ok(agentMatches(rule, 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/158.0.0.0'));
   assert.ok(agentMatches(rule, 'ExampleCrawler/1.0'));
   for (const name of NORMAL_AGENTS.flatMap(s => s.slice(5,-3).split('|'))) {
     assert.equal(agentMatches(rule, 'Mozilla/5.0 (' + name.toLowerCase() + '/1.0)'), false, name);
   }
 }
 for (const rule of [other, detail]) assert.deepEqual(rule.action.mitigate.rateLimit.keys, ['ja4']);
 assert.equal(detail.action.mitigate.rateLimit.action, 'challenge');
 assert.ok(detail.conditionGroup[0].conditions.some(c => c.key === 'rsc' && c.op === 'nex'));
 assert.ok(detail.conditionGroup[0].conditions.some(c => c.key === 'cookie' && c.op === 'nex'));
 for (const path of ['/api/comp/Test', '/account', '/timer', '/competition-verify', '/_next/static/chunks/a.js']) {
   assert.equal(new RegExp(detailPages).test(path), false);
 }
});
test('deny the observed pool and keep a separate cross-network budget for direct reads', () => {
 const cn = {id:'rule_china_mainland_traffic_exemption_aOC64j'};
 const rules = [...DISTRIBUTED_RULES,...WAVE_RULES,...CRAWL_RULES];
 assert.equal(incidentRuleLayout([...rules,cn]).chinaIndex,9);
 assert.equal(incidentRuleLayout([...WAVE_RULES,...DISTRIBUTED_RULES,...CRAWL_RULES,cn]).chinaIndex,9);
 assert.equal(incidentRuleLayout([...DISTRIBUTED_RULES,{name:'Pool assets'},...CRAWL_RULES,cn]).chinaIndex,9);
 const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';
 const direct = DISTRIBUTED_RULES[1], pool = WAVE_RULES[0];
 for (const r of [direct, pool]) {
   const conditions = r.conditionGroup.at(-1).conditions;
   const path = new RegExp(conditions.find(c => c.type === 'path').value);
   assert.equal(path.test('/_origin/_next/static/chunks/x.js'),r===pool);
   for (const p of ['/wca/comp/Event','/zh/contests/persons/A','/alg/Test','/api/comp/Test']) assert.ok(path.test(p));
   for (const p of ['/timer','/account','/api/comp/access','/robots.txt']) assert.equal(path.test(p), false);
   const browser = new RegExp(conditions.find(c => c.type === 'user_agent').value);
   assert.ok(browser.test(ua));
   assert.ok(browser.test(ua.replace('158','163').replace('Windows NT 10.0; Win64; x64','X11; Linux x86_64')));
   assert.equal(browser.test(ua+' Googlebot/2.1'),false);
 }
 assert.deepEqual(pool.conditionGroup[0].conditions.find(c=>c.type==='ip_address').value,['39.101.88.0/24','39.101.92.0/22']);
 assert.equal(pool.action.mitigate.action,'deny');
 const filters=direct.conditionGroup[0].conditions;
 assert.equal(filters.some(c=>c.type==='ip_address'||c.key==='cookie'),false);
 assert.deepEqual(filters.filter(c=>c.type==='header' && c.op==='nex').map(c=>c.key),['referer','rsc']);
 assert.deepEqual(direct.action.mitigate.rateLimit,{keys:['ja4'],action:'rate_limit',limit:12,window:60,algo:'fixed_window'});
});
test('enabled limits stay within the measured production metadata budget', () => {
 // Include the actual description bytes in the same metadata budget.
 // v452 also stored 31+97+97 bytes on the per-IP rules and 3 x 116 on
 // the managed slots. Reuse that space without changing any IP limits.
 const descriptions = [...CRAWL_RULES, ...[0,1,2].map(i => managedRule([], i))]
   .reduce((n, rule) => n + Buffer.byteLength(rule.description ?? ''), 0);
 const previousDescriptions = 31 + 97 + 97 + 3 * 116;
 // The direct desktop branch was excluded from this subtotal before
 // migrating the old reader allowance. It now occupies its own rule.
 const core = DISTRIBUTED_RULES.map(rule => ({
   ...rule, conditionGroup: rule.conditionGroup.filter(group => !group.conditions.some(c => c.key === 'referer')),
 }));
 assert.ok(Buffer.byteLength(JSON.stringify(core)) + descriptions <= 4300 + previousDescriptions);
 const bytes = Buffer.byteLength(JSON.stringify([...DISTRIBUTED_RULES,...WAVE_RULES]));
 assert.ok(bytes + descriptions <= 5248 + previousDescriptions, String(bytes + descriptions));
});
test('hard limits precede the challenge and survive cookies, source rotation and alternate data reads', () => {
 const [, , documents, reads, challenge] = DISTRIBUTED_RULES;
 for (const path of ['/wca/comp/Winter_Open-2026','/zh/alg/case-2','/recon/3','/timer','/api/comp/access']) {
   for (const r of [documents, challenge]) {
     assert.equal(new RegExp(r.conditionGroup[0].conditions.find(c=>c.type==='path').value).test(path),
       new RegExp(detailPages).test(path));
   }
 }
 assert.match(challenge.name, /detail pages/);
 const poolPath = new RegExp(WAVE_RULES[0].conditionGroup[0].conditions.find(c => c.type === 'path').value);
 for (const shell of ['/zh/contests', '/contests', '/en/contests/']) assert.ok(poolPath.test(shell));
 const dataPath = new RegExp(reads.conditionGroup[0].conditions.find(c => c.type === 'path').value);
 for (const path of ['/v1/wca/person-page','/v1/wca/comp/Event/schedule','/v1/competition-info/Event',
   '/v1/cubing-live-stream/Event','/v1/cubing-live/Event/round/333/1','/stats/comp/Event.json',
   '/v1/alg/sets/333/pll','/v1/recon/123','/v1/contests','/v1/wca/sum-of-ranks','/v1/wca/teachers']) {
   assert.ok(poolPath.test(path) && dataPath.test(path),path);
   assert.ok(!new RegExp(detailPages).test(path));
 }
 for (const path of ['/v1/timer','/v1/auth/me','/v1/competition-access/check','/v1/wca/scrambles','/v1/wca/person-avatar','/v1/recon/video']) {
   assert.ok(!poolPath.test(path) && !dataPath.test(path),path);
 }
 const matches = (rule, path, headers = {}, method = 'GET') => rule.conditionGroup.some(group =>
   group.conditions.every(c => {
     if (c.type === 'method') return c.op === 'inc' && c.value.includes(method);
     if (c.type === 'path') return new RegExp(c.value).test(path);
     if (c.type === 'user_agent') return new RegExp(c.value).test('Mozilla/5.0 Chrome/159.0.0.0');
     if (c.type === 'header') return c.op === 'nex' && !(c.key in headers);
     assert.fail(c.type);
   }));
 for (const [rule,limit] of [[documents,48],[reads,180]]) {
   assert.deepEqual(rule.action.mitigate.rateLimit, {action:'rate_limit',algo:'fixed_window',keys:['ja4'],limit,window:300});
   for (const path of ['/wca/persons/A','/zh/contests/persons/B','/en/wca/comp/C/result/333','/alg/3x3','/recon/4']) {
     assert.ok(matches(rule,path,{cookie:'proof=verified'}));
     assert.ok(matches(rule,path,{},'HEAD'));
     assert.ok(!matches(rule,path,{},'POST'));
   }
   for (const path of ['/api/comp/access','/account','/zh/timer','/competition-verify','/robots.txt','/_next/static/chunks/a.js']) {
     assert.ok(!matches(rule,path),path);
   }
 }
 for (const [path,headers] of [['/api/comp/Event',{}],['/wca/persons/A',{rsc:'1'}],['/wca/persons/A',{'next-router-prefetch':'1'}]]) {
   assert.ok(!matches(documents,path,headers));
   assert.ok(matches(reads,path,headers));
 }
});
test('global budgets separate documents, RSC, detail JSON and bundles without regional filters', () => {
 const matches = (path, rsc = false) => CRAWL_RULES.filter(rule => rule.conditionGroup.some(group =>
   group.conditions.every(c => {
     switch (c.type) {
       case 'method': return c.op === 'eq' && c.value === 'GET';
       case 'ip_address': return c.op === 'neq' && c.value !== '198.51.100.5';
       case 'path': return new RegExp(c.value).test(path);
       case 'header': return c.key === 'rsc' && c.op === (rsc ? 'ex' : 'nex');
       default: assert.fail('unexpected filter ' + c.type);
     }
   })
 )).map(rule => rule.action.mitigate.rateLimit.limit);
 for (const path of ['/zh/wca/comp/Test', '/forum', '/en/wiki/Test']) {
   assert.deepEqual(matches(path), [120]);
   assert.deepEqual(matches(path, true), [240]);
 }
 for (const path of ['/_next/static/a.js', '/_origin/_next/static/b.js']) assert.deepEqual(matches(path), [2000]);
 assert.deepEqual(matches('/api/comp/Test'), [240]);
 for (const path of ['/api/comp/access', '/api/comp/access/check', '/zh/competition-verify', '/timer', '/account', '/v1/cubing-live-stream/A', '/forum/photo.png']) {
   assert.deepEqual(matches(path), []);
 }
});
test('30-day expiry, repeated events do not extend, expiry is removed', () => {
 const s = absorb({ cursor: now, bans: {} }, [event], now);
 assert.equal(s.bans[event.public_ip], Date.parse('2026-10-26T06:55:00Z'));
 absorb(s, [{...event,startTime:'2026-09-27 06:55:00.000'}], now+86400000);
 assert.equal(s.bans[event.public_ip], Date.parse('2026-10-26T06:55:00Z'));
 absorb(s, [], Date.parse('2026-10-26T06:55:00Z')); assert.deepEqual(s.bans, {});
});
test('ignore unrelated rules, non-deny events, invalid IPs and future timestamps', () => {
 const invalid = [{...event,ruleId:'unrelated'}, {...event, action:'challenge'}, {...event,public_ip:'bad'}, {...event,startTime:'invalid'}, {...event,startTime:'2027-01-01 00:00:00'}];
 assert.deepEqual(absorb({cursor:now,bans:{}}, invalid, now).bans, {});
});
test('CN excluded, exact IPs only, empty lists disabled and bounded', () => {
 const r=managedRule(['198.51.100.1']); assert.equal(r.action.mitigate.actionDuration,null);
 assert.deepEqual(r.conditionGroup[0].conditions[1],{type:'geo_country',op:'neq',value:'CN'});
 assert.equal(managedRule([]).active,false); assert.throws(()=>managedRule(Array(1876).fill('198.51.100.1')));
});

test('IP lists fit Vercel 75 values and 25 groups limits without widening addresses', () => {
 const ips=Array.from({length:1875},(_,i)=>`10.0.${Math.floor(i/250)}.${i%250+1}`);
 const r=managedRule(ips);assert.equal(r.conditionGroup.length,25);
 assert.ok(r.conditionGroup.every(g=>g.conditions[0].value.length<=75 && g.conditions[1].value==='CN'));
 assert.deepEqual(r.conditionGroup.flatMap(g=>g.conditions[0].value),ips);
 assert.equal(managedRule([],1).name,'Rolling 30-day incident IP bans 2');
});

test('relay publishes chunked rules, verifies order, avoids redundant writes and retains events on write failure', async () => {
 const {mkdtempSync,writeFileSync,readFileSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');const {join}=await import('node:path');const {run}=await import('./relay.ts');
 const dir=mkdtempSync(join(tmpdir(),'cuberoot-relay-test-'));const config=join(dir,'config.json');
 writeFileSync(config,JSON.stringify({projectId:'test',teamId:'test',token:'test-only'}));
 const previousConfig=process.env.CUBEROOT_BAN_CONFIG,previousState=process.env.CUBEROOT_BAN_STATE_DIR,fetchBefore=global.fetch;
 process.env.CUBEROOT_BAN_CONFIG=config;process.env.CUBEROOT_BAN_STATE_DIR=dir;
 const current=Date.now(),source=[...SOURCES][0];
 const events=Array.from({length:1900},(_,i)=>({startTime:new Date(current-60000).toISOString(),public_ip:`10.1.${Math.floor(i/250)}.${i%250+1}`,ruleId:source,action:'deny'}));
 const incidentRules = [
  {id: LIGHTPANDA_DENY_RULE_ID, name: 'Lightpanda', valid: true, active: true},
  {id: 'rule_china_mainland_traffic_exemption_aOC64j', name: 'CN', valid: true, active: true, action: {mitigate: {action: 'bypass'}}, conditionGroup: [{conditions: [{type: 'geo_country', op: 'eq', value: 'CN'}]}]},
  {id: OPEN_MODE_BYPASS_RULE_ID, name: 'Open mode', valid: true, active: false},
 ];
 let rules = [...incidentRules];
 let writes = 0, fail = false;
 global.fetch=async(url,init)=>{
  const u=new URL(url);let result={};
  if(u.pathname.endsWith('/events')) result={actions:events.filter((_,i)=>i%20===Math.floor(Number(u.searchParams.get('startTimestamp'))/60000)%20)};
  else if(init.method==='PATCH') {
   writes++; if(fail)return Response.json({error:'simulated'},{status:500});
   const body=JSON.parse(init.body);
   if(body.value?.conditionGroup) for(const g of body.value.conditionGroup)assert.ok(g.conditions[0].value.length<=75);
   if(body.action==='rules.insert')rules.push({...body.value,id:'managed-'+rules.length,valid:true});
   else if(body.action==='rules.update') rules=rules.map(r=>r.id===body.id?{...body.value,id:body.id,valid:true}:r);
   else if(body.action==='rules.priority'){const index=rules.findIndex(r=>r.id===body.id);const [r]=rules.splice(index,1);rules.splice(body.value,0,r);}
  } else result={rules};
  return Response.json(result);
 };
 try {
  writeFileSync(join(dir,'state.json'),JSON.stringify({cursor:current-22*60000,bans:{}}));
  await run();
  const first = JSON.parse(readFileSync(join(dir, 'state.json')));
  assert.equal(Object.keys(first.bans).length, 1900);
  assert.equal(rules.length, 5);
  assert.deepEqual(rules.slice(0, 3).map(rule => rule.id), incidentRules.map(rule => rule.id));
  assert.equal(rules[3].name, MANAGED_NAME_FOR_TEST());
  assert.deepEqual(rules[1].conditionGroup[1].conditions[0].value, ['154.44.14.212']);
  const written=writes;await run();assert.equal(writes,written);assert.deepEqual(JSON.parse(readFileSync(join(dir,'state.json'))).bans,first.bans);
  events.push({...events[0],public_ip:'203.0.113.199'});fail=true;
  // Force inclusion in one of the upcoming overlap windows.
  const s=JSON.parse(readFileSync(join(dir,'state.json')));s.cursor=current-22*60000;writeFileSync(join(dir,'state.json'),JSON.stringify(s));
  await assert.rejects(run(),/HTTP 500/);assert.ok(JSON.parse(readFileSync(join(dir,'state.json'))).bans['203.0.113.199']);
 } finally {global.fetch=fetchBefore;if(previousConfig===undefined)delete process.env.CUBEROOT_BAN_CONFIG;else process.env.CUBEROOT_BAN_CONFIG=previousConfig;if(previousState===undefined)delete process.env.CUBEROOT_BAN_STATE_DIR;else process.env.CUBEROOT_BAN_STATE_DIR=previousState;}
});
function MANAGED_NAME_FOR_TEST(){return 'Rolling 30-day incident IP bans';}

test('dense event windows split without skipping events and resume after a request budget', async () => {
 const state={cursor:now-180000,bans:{}};
 const events=Array.from({length:2400},(_,i)=>({...event,startTime:new Date(now-60000+i*20).toISOString(),public_ip:`10.3.${Math.floor(i/250)}.${i%250+1}`}));
 const read=async(start,end)=>events.filter(e=>Date.parse(e.startTime)>=start&&Date.parse(e.startTime)<end).slice(0,1000);
 await collectEvents(state,now,read,5);
 assert.ok(state.cursor<now);
 await collectEvents(state,now,read,30);
 assert.equal(state.cursor,now);assert.equal(Object.keys(state.bans).length,2400);
});

test('an incomplete or failed event window cannot advance the cursor past unobserved data', async () => {
 const state={cursor:now-60000,bans:{}};let calls=0;
 await assert.rejects(collectEvents(state,now,async()=>{if(++calls===3)throw new Error('network down');return [];}),/network down/);
 assert.equal(state.cursor,now-60000);
 const saturated={cursor:now-1,bans:{}};
 await assert.rejects(collectEvents(saturated,now,async()=>Array(1000).fill(event),30),/millisecond/);
 assert.equal(saturated.cursor,now-1);
 assert.ok(saturated.bans[event.public_ip]);
});

test('capacity follows actual slots, reserves two rules, and queues without dropping records', async () => {
 const {planCapacity}=await import('./relay.ts');const ips=Array.from({length:67847},(_,i)=>String(i));
 const plan=planCapacity(ips,10,13,52500);assert.equal(plan.count,28);assert.equal(plan.capacity,52500);assert.equal(plan.admitted.length,52500);assert.equal(plan.pending,15347);assert.equal(ips.length,67847);
 assert.deepEqual(plan.admitted,ips.slice(0,52500));
 assert.equal(planCapacity([],10,13).count,13);
 assert.equal(planCapacity(ips,10,30,56250).capacity,56250);
 assert.throws(()=>planCapacity(ips,40,0),/No custom/);
 assert.throws(()=>planCapacity(ips,40,1),/capacity exceeded/);
 const production=planCapacity(ips,10,13);assert.equal(production.capacity,20000);assert.equal(production.count,13);assert.equal(production.pending,47847);assert.deepEqual(production.admitted,ips.slice(0,20000));
 assert.throws(()=>planCapacity(ips,10,13,0),/Invalid managed/);
 assert.throws(()=>planCapacity(ips,10,13,NaN),/Invalid managed/);
});

test('a full queue still publishes admitted IPs and removes expired bans on the next sync', async () => {
 const {mkdtempSync,writeFileSync,readFileSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');const {run}=await import('./relay.ts');
 const dir=mkdtempSync(join(tmpdir(),'cuberoot-capacity-test-'));const config=join(dir,'config.json');writeFileSync(config,JSON.stringify({projectId:'test',teamId:'test',token:'test-only'}));
 const previous={config:process.env.CUBEROOT_BAN_CONFIG,state:process.env.CUBEROOT_BAN_STATE_DIR,bark:process.env.BARK_KEY,fetch:global.fetch};
 process.env.CUBEROOT_BAN_CONFIG=config;process.env.CUBEROOT_BAN_STATE_DIR=dir;delete process.env.BARK_KEY;
 const now=Date.now(),ips=Array.from({length:4000},(_,i)=>`10.2.${Math.floor(i/250)}.${i%250+1}`);const bans=Object.fromEntries(ips.map(ip=>[ip,now+86400000]));
 let rules=[{id:'rule_china_mainland_traffic_exemption_aOC64j',name:'CN',valid:true,active:true,action:{mitigate:{action:'bypass'}},conditionGroup:[{conditions:[{type:'geo_country',op:'eq',value:'CN'}]}]},...Array.from({length:36},(_,i)=>({id:'other-'+i,name:'Other '+i,valid:true}))];
 global.fetch=async(url,init)=>{const u=new URL(url);if(u.pathname.endsWith('/events'))return Response.json({actions:[]});if(init.method==='PATCH'){const b=JSON.parse(init.body);if(b.action==='rules.insert')rules.push({...b.value,id:'managed',valid:true});if(b.action==='rules.update')rules=rules.map(r=>r.id===b.id?{...b.value,id:b.id,valid:true}:r);if(b.action==='rules.priority'){const [r]=rules.splice(rules.findIndex(r=>r.id===b.id),1);rules.splice(b.value,0,r);}return Response.json({});}return Response.json({rules});};
 const installed=()=>rules[1].conditionGroup.flatMap(g=>g.conditions[0].value);
 try {writeFileSync(join(dir,'state.json'),JSON.stringify({cursor:now,bans}));await run();assert.equal(rules.length,38);assert.deepEqual(installed(),ips.slice(0,1875));let state=JSON.parse(readFileSync(join(dir,'state.json')));assert.equal(Object.keys(state.bans).length,4000);assert.ok(state.lastSyncedAt);
 const workingFetch=global.fetch;global.fetch=async(url,init)=>new URL(url).pathname.endsWith('/events')?Response.json({error:'temporary'},{status:503}):workingFetch(url,init);
 for(const ip of ips.slice(0,10))state.bans[ip]=now-1;writeFileSync(join(dir,'state.json'),JSON.stringify(state));await run();assert.deepEqual(installed(),ips.slice(10,1885));assert.equal(Object.keys(JSON.parse(readFileSync(join(dir,'state.json'))).bans).length,3990);
 }finally{global.fetch=previous.fetch;for(const [key,value] of [['CUBEROOT_BAN_CONFIG',previous.config],['CUBEROOT_BAN_STATE_DIR',previous.state],['BARK_KEY',previous.bark]]){if(value===undefined)delete process.env[key];else process.env[key]=value;}}
});

test('owner IP is removed from persisted bans and ignored in new events', () => {
 const s = absorb({cursor: now, bans: {'154.44.14.212': now + 86400000}}, [{...event, public_ip:'154.44.14.212'}, event], now);
 assert.equal(s.bans['154.44.14.212'], undefined);
 assert.ok(s.bans[event.public_ip] > now);
});

test('remove only the desktop OS branch while preserving bot and exact-source denials', () => {
  const condition = (type, op, value, neg = false) => ({ type, op, value, ...(neg && { neg }) });
  const bot = { conditions: [condition('user_agent', 'sub', 'Lightpanda')] };
  const linux = { conditions: [condition('user_agent', 'sub', 'Linux'), condition('user_agent', 'sub', 'Android', true),
    condition('ip_address', 'inc', ['192.0.2.10'], true)] };
  const listed = { conditions: [condition('ip_address', 'inc', ['192.0.2.20']), condition('path', 'pre', '/api/comp/')] };
  const primary = { id: LIGHTPANDA_DENY_RULE_ID, active: true, valid: true, action: { mitigate: { action: 'deny' } },
    conditionGroup: [bot, linux, listed] };
  const next = publicBrowserRule(primary);
  assert.deepEqual(next.conditionGroup.slice(0, -1), [bot, listed]);
  const [named] = next.conditionGroup.at(-1).conditions;
  assert.deepEqual(next.conditionGroup.at(-1).conditions, [condition('user_agent', 're', named.value)]);
  const tool = new RegExp(named.value);
  for (const product of ['Lightpanda', 'ReflectionBot', 'SERankingBacklinksBot', 'seranking-backlinks']) {
    for (const name of [product, product.toUpperCase(), product.toLowerCase()]) {
      assert.ok(tool.test('Mozilla/5.0 (compatible; ' + name + '/1.0)'), name);
    }
  }
  for (const pattern of NORMAL_AGENTS) {
    for (const name of pattern.slice(5, -3).split('|')) assert.ok(!tool.test(name + '/1.0'), name);
  }
  // Upgrading the existing policy must replace its old tool branch in place.
  const previous = String.raw`\b(?:[Ss][Cc][Rr][Aa][Pp][Yy]|[Hh][Tt][Tt][Rr][Aa][Cc][Kk])(?:/|\s+[0-9])|\b[Ss][Ii][Tt][Ee][Ss][Uu][Cc][Kk][Ee][Rr]\b`;
  const oldTools = { conditions: [condition('user_agent', 're', previous)] };
  assert.deepEqual(publicBrowserRule({ ...primary, conditionGroup: [bot, listed, oldTools] }), next);
  for (const agent of ['SiteSucker for macOS/5.4.6', 'sitesucker/5', 'Scrapy/2.13', 'Mozilla/4.5 (compatible; HTTrack 3.0x; Windows 98)']) assert.ok(tool.test(agent));
  for (const agent of ['NotSiteSucker/5', 'UnexpectedScrapy/2', 'Linux; Android', 'Googlebot/2.1', 'Google-InspectionTool/1.0']) assert.ok(!tool.test(agent));
  assert.equal(publicBrowserRule({ ...primary, ...next }), null);
  assert.throws(() => publicBrowserRule({ ...primary, conditionGroup: [bot, { conditions: [...linux.conditions, ...listed.conditions] }] }));
});
