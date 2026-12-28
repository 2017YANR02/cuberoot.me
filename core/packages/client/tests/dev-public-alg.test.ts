import {SITE_READER_HEADERS} from '@/lib/api-base';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
import {devPublicAlg,publicTrainingSet} from '@/lib/dev-public-alg';
import {proxy} from '../proxy';

const file={puzzle:'3x3',set:'f2l',cases:[{id:42,name:'FR',algs:[[{alg:"R U R'"}]]}]};
const network=vi.fn();
const request=(suffix='',method='GET')=>proxy(new NextRequest('http://localhost:3000/v1/alg/sets/3x3/f2l'+suffix,{method}));
beforeEach(()=>{
  vi.stubEnv('NODE_ENV','development');
  vi.stubEnv('CUBEROOT_LOCAL_DB','0');
  vi.stubEnv('LOCAL_DOMAINS','');
  vi.stubEnv('NEXT_PUBLIC_API_ORIGIN','');
  vi.stubGlobal('fetch',network);
});
afterEach(()=>{vi.resetAllMocks();vi.unstubAllGlobals();vi.unstubAllEnvs();});

it('keeps the live library authoritative and merges overlapping public reads',async()=>{
  const current={...file,cases:[{...file.cases[0],id:76}]};
  network.mockResolvedValue(Response.json(current));
  const [a,b]=await Promise.all([devPublicAlg('f2l'),devPublicAlg('f2l')]);
  expect(network).toHaveBeenCalledTimes(1);
  expect(a?.headers.get('x-cuberoot-alg-source')).toBe('live');
  expect(await a?.json()).toEqual(current);
  expect(await b?.json()).toEqual(current);
});
it('never replaces a refusal with stale data and accepts subsequent live recovery',async()=>{
  network.mockResolvedValueOnce(new Response('',{status:403,headers:{'X-CubeRoot-Crawl':'bulk'}}))
    .mockResolvedValueOnce(Response.json(file));
  expect((await request())?.headers.get('x-cuberoot-alg-source')).toBeNull();
  const result=await request();
  expect(result?.headers.get('x-cuberoot-alg-source')).toBe('live');
  expect(result?.headers.get('cache-control')).toBe('private, no-store');
  expect(await result?.json()).toEqual(file);
  expect(network.mock.calls[1][1].headers).toEqual(SITE_READER_HEADERS);
});
it('allows missing angle variants when a case has playable moves',()=>{
  expect(publicTrainingSet({...file,cases:[{...file.cases[0],algs:[[],...file.cases[0].algs]}]},'f2l')).toBe(true);
});
it.each([401,403,404,429])('does not replace an upstream %i with stored data',async status=>{
  network.mockResolvedValue(new Response('',{status}));
  expect(await devPublicAlg('f2l')).toBeUndefined();
});
it('ignores invalid files, wrong sets, empty algorithms, duplicate ids and paths',async()=>{
  expect(publicTrainingSet({...file,set:'pll'},'pll')).toBe(false);
  expect(publicTrainingSet({...file,cases:[file.cases[0],file.cases[0]]},'f2l')).toBe(false);
  expect(publicTrainingSet({...file,cases:[{...file.cases[0],algs:[[]]}]},'f2l')).toBe(false);
  expect(await devPublicAlg('../pll')).toBeUndefined();
  network.mockResolvedValueOnce(Response.json({...file,set:'oll'}));
  expect(await devPublicAlg('f2l')).toBeUndefined();
});
it('keeps writes, fresh reads, custom API origins, local DB mode and production on normal routing',async()=>{
  for(const method of ['POST','PUT','DELETE'])await request('',method);
  await request('?_=123');
  vi.stubEnv('LOCAL_DOMAINS','site-assistant, alg');await request();
  vi.stubEnv('LOCAL_DOMAINS','');vi.stubEnv('CUBEROOT_LOCAL_DB','1');await request();
  vi.stubEnv('CUBEROOT_LOCAL_DB','0');vi.stubEnv('NEXT_PUBLIC_API_ORIGIN','http://localhost:3001');await request();
  vi.stubEnv('NEXT_PUBLIC_API_ORIGIN','');vi.stubEnv('NODE_ENV','production');await request();
  expect(network).not.toHaveBeenCalled();
});
