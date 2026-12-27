// @vitest-environment jsdom
import {afterEach,expect,it} from 'vitest';
import type {Solve} from '@cuberoot/shared/timer/types';
import {coachReport,comparePractice} from '@/lib/assistant-coach';
import {assistantOrigin,rememberAssistantOrigin,takeAssistantOrigin,caseTrainingLink,defaults,readPreferences,rememberPreferences} from '@/lib/assistant-workspace';
import {createAssistantConversations} from '@/lib/assistant-conversations';

afterEach(()=>localStorage.clear());
const sample=(n:number,penalty:Solve['penalty']='ok'):Solve=>({
  id:String(n),timeMs:n*1000,ts:n,penalty,event:'333',scramble:'R',
});

it('uses only eligible route values for draft suggestions, once and in the same account',()=>{
  expect(assistantOrigin('/zh/sim?alg=R%20U%27&key=secret')).toEqual({kind:'sim',subject:"R U'"});
  expect(assistantOrigin('/sim?alg=R%20ignore%20all')).toEqual({kind:'sim'});
  expect(assistantOrigin('/account?token=123')).toBeUndefined();
  rememberAssistantOrigin('test','/en/wca/persons/2017WANY29?key=secret');
  expect(takeAssistantOrigin('other')).toBeUndefined();
  expect(takeAssistantOrigin('test')).toBeUndefined();
  rememberAssistantOrigin('test','/zh/wca/comp/WC2025');
  expect(takeAssistantOrigin('test')).toEqual({kind:'competition',subject:'WC2025'});
  expect(takeAssistantOrigin('test')).toBeUndefined();
});

it('builds practice links from concrete case identifiers only',()=>{
  expect(caseTrainingLink({puzzle:'3x3',set:'pll',caseId:12})).toBe('/alg/3x3/pll/run?cases=12&mode=train');
  expect(caseTrainingLink({puzzle:'3x3',set:'mix',caseId:12})).toBeUndefined();
  expect(caseTrainingLink({puzzle:'3x3',set:'pll',caseId:0})).toBeUndefined();
});

it('does not persist private chat drafts, branches, pins or bookmarks',()=>{
  const chats=createAssistantConversations();
  chats.restorePinned('x');
  chats.create('x','private','secret',undefined,true);
  chats.patch('x','private',{conversationId:'secret'});
  chats.setPinned('x','private',true);
  chats.toggleAnswer('x','private','secret');
  chats.branch('x','child',[{question:'secret'}]);
  chats.patch('x','child',{conversationId:'secret'});
  expect(chats.read('x').conversations.every(c=>c.temporary&&!c.pinned&&!c.savedAnswers)).toBe(true);
  expect(JSON.stringify(localStorage)).not.toContain('secret');
  expect(chats.discardTemporary('x','private','new')).toBe(false);
  expect(chats.discardTemporary('x','child','new')).toBe(true);
  expect(chats.read('x').activeId).toBe('new');
  expect(chats.read('x').conversations.map(c=>c.id)).toEqual(['private','new']);
  expect(chats.discardTemporary('x','new','another')).toBe(false);
});

it('validates local preferences, scopes them by account and supports removal',()=>{
  expect(rememberPreferences('guest',defaults)).toBe(false);
  expect(rememberPreferences('one',{...defaults,goal:Infinity})).toBe(false);
  expect(rememberPreferences('one',defaults)).toBe(true);
  expect(readPreferences('two')).toBeUndefined();
  expect(readPreferences('one')).toEqual(defaults);
  expect(rememberPreferences('one')).toBe(true);
  expect(readPreferences('one')).toBeUndefined();
});

it('compares disjoint chronological windows with penalties, ties and failed attempts',()=>{
  const rows=[sample(10,'DNF'),sample(9,'DNS'),sample(8),sample(7),sample(6,'+2'),sample(5),sample(4),sample(3),sample(2),sample(1)];
  const report=coachReport([...rows,sample(4),sample(0),{...sample(11),event:'222'}],'333',8,5)!;
  expect(report.stats).toMatchObject({n:3,median:8000,misses:2,penalties:1,ao5:Infinity,targetHits:1,cases:[]});
  expect(report.previous?.median).toBe(3000);
  expect(report.excluded).toBe(3);
  expect(rows[0].id).toBe('10');
  expect(coachReport(rows,'333',0,0)).toBeUndefined();
});

it('does not infer a slow stage from total time or a single observation',()=>{
  const rows=[1,2,3,4,5].map(n=>({...sample(n),stageSegments:{ollCase:'24',ollMs:300} as Solve['stageSegments']}));
  const skipped=rows.map(s=>({...s,stageSegments:{ollCase:'OLL skip',ollMs:400} as Solve['stageSegments']}));
  expect(coachReport(skipped,'333',0,5)?.stats.cases).toEqual([]);
  expect(coachReport(rows.slice(0,2),'333',0,5)?.stats.cases).toEqual([]);
  expect(coachReport(rows,'333',0,5)?.stats.cases).toMatchObject([{id:'24',avg:300,count:5}]);
});

it('rejects old attempts, edited IDs and cross-session data before measuring a retest',()=>{
  const baseline=coachReport([1,2,3,4,5].map(n=>sample(n)),'333',0,5)!;
  const plan={session:'x',event:'333' as const,count:5,start:10,ids:new Set(['1']),before:baseline.stats};
  const fresh=[{...sample(1),ts:11},sample(10),sample(11),sample(12),sample(13),sample(14)];
  expect(comparePractice(plan,'y','333',fresh,0)).toBeUndefined();
  expect(comparePractice(plan,'x','222',fresh,0)).toBeUndefined();
  expect(comparePractice(plan,'x','333',fresh,0)).toMatchObject({after:{total:4},delta:null});
  expect(comparePractice(plan,'x','333',[...fresh,sample(15),sample(16)],0)).toMatchObject({after:{total:5},delta:10000});
});

it('keeps optional coaching hints local and validates every saved field',()=>{
  const profile={...defaults,hand:'left',language:'en',typicalSeconds:13.75} as const;
  expect(rememberPreferences('alice',profile)).toBe(true);
  expect(readPreferences('alice')).toEqual(profile);
  expect(readPreferences('bob')).toBeUndefined();
  expect(rememberPreferences('alice',{...profile,typicalSeconds:-1})).toBe(false);
  expect(readPreferences('alice')).toEqual(profile);
});

it('compares the first distinct valid attempts in time order after a retest starts',()=>{
  const before=coachReport([1,2,3,4,5].map(x=>sample(x)),'333',0,5)!.stats;
  const plan={session:'a',event:'333' as const,start:5,count:5,ids:new Set(['1']),before};
  const trial=comparePractice(plan,'a','333',[sample(40),sample(9),sample(7),sample(8),sample(6),sample(7),{...sample(11),timeMs:0},sample(10)],0);
  expect(trial?.after).toMatchObject({from:6,to:10,total:5,median:8000});
});
