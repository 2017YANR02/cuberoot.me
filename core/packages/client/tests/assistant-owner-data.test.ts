// @vitest-environment jsdom
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {afterEach,expect,it,vi} from 'vitest';
import AssistantOwnerView from '@/components/AssistantOwnerView';
import {readOwnerRows,collectOwnerPages} from '@/lib/assistant-owner-data';
import {ACCOUNT_LOCATION_CHANGED} from '@/lib/account-locations';
import {PlatformPermissionError} from '@/lib/platform-gateway';

const mocks=vi.hoisted(()=>({account:{uid:1},profile:vi.fn(),shipping:vi.fn(),load:vi.fn(),zh:(zh:string)=>zh}));
vi.mock('@/lib/account-api',()=>({fetchAccountBasicProfile:mocks.profile}));
vi.mock('@/lib/platform-gateway',()=>({PlatformPermissionError:class extends Error{},loadPlatformShippingAddresses:mocks.shipping,
  loadPlatformResource:mocks.load,localizePlatformEntity:(i:unknown)=>i}));
vi.mock('@/lib/auth-store',()=>({getRolePreview:()=>null,getAuthUser:()=>mocks.account,useAuthUser:()=>mocks.account}));
vi.mock('@/hooks/useT',()=>({useT:()=>mocks.zh}));
vi.mock('@/components/AppLink',()=>({default:'a'}));
const signal=new AbortController().signal;
afterEach(()=>{localStorage.clear();vi.unstubAllGlobals();vi.resetAllMocks();mocks.account={uid:1};});

it('uses the same Chinese city labels as the settings page and returns requested fields only',async()=>{
  mocks.profile.mockResolvedValue({fullName:'private',countryIso2:'CN',regionCode:'CN-JS',cityName:'Nanjing'});
  vi.stubGlobal('fetch',vi.fn(async()=>Response.json([{code:'CN-JS',name:'Jiangsu',nameZh:'江苏',cities:['Nanjing'],cityNamesZh:{Nanjing:'南京'}}])));
  expect(await readOwnerRows({key:'profile',fields:['regionCode','cityName']},mocks.zh,signal,1)).toEqual([['省或地区','江苏'],['城市','南京']]);
});
it('does not expose the recipient, alternate address, or phone in a default address query',async()=>{
  mocks.shipping.mockResolvedValue({items:[{data:{addressLine1:'alternate',city:'Su'}},
    {data:{addressLine1:'Home',city:'NJ',phone:'private',recipient:'someone',isDefault:true}}]});
  expect(await readOwnerRows({key:'shipping-addresses',selection:'default'},mocks.zh,signal,1)).toEqual([['默认','NJ','Home']]);
});
it('reads all pages, rejects overlaps and prevents partial counts',async()=>{
  const one={title:'First',id:'first'},two={title:'Second',id:'second'};
  mocks.load.mockResolvedValueOnce({items:[one],total:2,page:1}).mockResolvedValueOnce({items:[two],total:2,page:2});
  expect(await readOwnerRows({key:'account-favorites',count:true},mocks.zh,signal,1)).toEqual([['共','2']]);
  await expect(collectOwnerPages(async()=>({items:[one],total:2}),signal)).rejects.toThrow('Overlapping');
  await expect(collectOwnerPages(async()=>({items:[],total:2}),signal)).rejects.toThrow('Incomplete');
  await expect(collectOwnerPages(async()=>({items:[one],page:1,pageSize:1}),signal)).rejects.toThrow('Missing collection total');
  await expect(collectOwnerPages(async()=>({items:[],nextCursor:'next'}),signal)).rejects.toThrow();
  await expect(collectOwnerPages(async()=>({items:[]}),AbortSignal.abort())).rejects.toThrow();
});
it('reads device times without initializing storage and calculates Ao5 with the timer',async()=>{
  const raw=JSON.stringify({version:2,byEvent:{'333':[10000,11000,12000,13000,14000].map((timeMs,i)=>({id:'t'+i,event:'333',timeMs,ts:i+1,penalty:'ok',scramble:'R U'}))}});
  localStorage.setItem('cuberoot-timer.v2',raw);
  const rows=await readOwnerRows({key:'timer',events:['333']},mocks.zh,signal,1);
  expect(rows[0]).toEqual(expect.arrayContaining(['5/5','Ao5','12.00']));
  expect(localStorage.getItem('cuberoot-timer.v2')).toBe(raw);
  expect(localStorage.getItem('cuberoot-timer.v3')).toBeNull();
});
it('hides stale results after edits, revocation and account changes, even if the old response arrives last',async()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  const host=document.createElement('div'),root=createRoot(host);
  const request={key:'profile',fields:['cityName']} as const;
  const render=()=>act(async()=>root.render(createElement(AssistantOwnerView,{request:{...request,fields:['cityName']},latest:true})));
  let late!:(value:unknown)=>void;
  mocks.profile.mockResolvedValueOnce({cityName:'A'}).mockResolvedValueOnce({cityName:'B'}).mockRejectedValueOnce(new PlatformPermissionError(403))
   .mockImplementationOnce(()=>new Promise(resolve=>{late=resolve;}));
  try {
    await render();
    expect(host.textContent).toContain('A');
    mocks.account={uid:1};
    await render();
    expect(host.textContent).toContain('B');
    await act(async()=>{window.dispatchEvent(new Event(ACCOUNT_LOCATION_CHANGED));});
    expect(host.textContent).toContain('无权');
    expect(host.textContent).not.toContain('A');
    await act(async()=>{window.dispatchEvent(new Event(ACCOUNT_LOCATION_CHANGED));});
    mocks.account={uid:2};
    await render();
    await act(async()=>{late({cityName:'private'});});
    expect(host.textContent).toBe('');
  }finally{await act(async()=>root.unmount());}
});

vi.mock('@/lib/drive-api',()=>({fetchDrive:async()=>({allowed:true,quota:{limitBytes:4096,reservedBytes:1024,usedBytes:1024}})}));
vi.mock('@/lib/calendar-api',()=>({fetchEvents:async(from:number)=>{
  const example={id:1,title:'Practice',calendarId:1,guests:[],start:from+3600000,end:from+7200000,tz:'UTC',rrule:'FREQ=DAILY;COUNT=3',exdates:[]};
  return {events:[example,{...example,id:2,calendarId:2,title:'hidden'},
    {...example,id:3,title:'declined',guests:[{key:'u1',status:'declined'}]}]};
}}));
it('uses drive space reserved for pending uploads when computing free space',async()=>{
  const rows=await readOwnerRows({key:'drive'},mocks.zh,signal,1);
  expect(rows[0]).toEqual(['2.0 KB','/','4.0 KB','50.0%']);
  expect(rows[2]).toEqual(['剩余','2.0 KB']);
});
it('counts calendar occurrences with the same hidden and declined preferences as the calendar',async()=>{
  localStorage.setItem('cuberoot-calendar.hidden.v1','[2]');
  localStorage.setItem('cuberoot.display-time-zone','UTC');
  const rows=await readOwnerRows({key:'agenda',period:'本周'},mocks.zh,signal,1);
  expect(rows.map(row=>row.slice(1))).toEqual(Array(3).fill(['01:00–02:00','Practice']));
});
it('uses the authorized platform loader even when a role-only descriptor is replayed',async()=>{
  const denied=new PlatformPermissionError(403);
  mocks.load.mockRejectedValueOnce(denied);
  await expect(readOwnerRows({key:'admin-orders'},mocks.zh,signal,1)).rejects.toBe(denied);
  expect(mocks.load).toHaveBeenCalledWith('admin-orders',expect.objectContaining({params:{},page:1}));
});

vi.mock('@/lib/meeting-api',()=>({fetchMeetingPlans:async()=>{
  const plan={id:'x',code:'do-not-expose',title:'Class',tz:'UTC',start:Date.now()+3600000,end:Date.now()+7200000,rrule:'FREQ=DAILY;COUNT=3',cancelled:false};
  return [plan,{...plan,id:'y',cancelled:true,title:'Cancelled'}];
}}));
it('expands meeting schedules like the lobby without revealing room codes',async()=>{
  const result=await readOwnerRows({key:'my-meetings'},mocks.zh,signal,1);
  expect(result.map(r=>r.at(-1))).toEqual(['Class','Class','Class']);
  expect(JSON.stringify(result)).not.toContain('do-not-expose');
  expect(await readOwnerRows({key:'my-past-meetings'},mocks.zh,signal,1)).toEqual([]);
});

vi.mock('@/lib/recon-api',()=>({getReconFavorites:async()=>[
  {person:'Test',event:'333',value:'7.01',comp:'Open',date:'2026-01-02',addedById:'excluded'},
]}));
it('projects only saved reconstruction details available from the page client',async()=>{
  expect(await readOwnerRows({key:'my-recons'},mocks.zh,signal,1)).toEqual([['Test','333','7.01','Open','2026-01-02']]);
});

vi.mock('@/lib/alg-srs-store',()=>({loadSrsDashboard:vi.fn()}));
it('uses the learning page totals, excluding unknown puzzles and avoiding a sync write',async()=>{
  const {loadSrsDashboard}=await import('@/lib/alg-srs-store');
  const {emptySrsStat,dayKey}=await import('@/lib/alg-srs');
  const set={...emptySrsStat(),tracked:3,due:1,reviews:7,lapses:1,relearn:1,mature:2};
  vi.mocked(loadSrsDashboard).mockResolvedValue({fromCloud:false,daily:{[dayKey(Date.now())]:[2,0]},recs:{},
    overview:{'3x3/oll':set,'3x3/orphan':set,'unknown/oll':set}});
  const rows=await readOwnerRows({key:'srs'},mocks.zh,signal,1);
  expect(loadSrsDashboard).toHaveBeenCalledWith(expect.any(Number),{readOnly:true});
  expect(rows[0][0]).toContain('仅本机');
  expect(rows[1]).toEqual(['到期','2','练过','6']);
  expect(rows[2]).toEqual(['今日复习','2','连续天数','1']);
  expect(rows[3]).toEqual(['累计复习','14','遗忘','2']);
});
