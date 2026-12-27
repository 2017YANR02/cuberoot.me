// @vitest-environment jsdom
import {it,expect,vi,afterEach} from 'vitest';
import {cachedPersonMisc,fetchWcaPersonMisc} from '../lib/wca-person-api';
import {localMiscAnswer} from '../lib/assistant-misc-snapshot';
import {buildRegionStats} from '../components/persons/logic/person-misc-region';
import {type AssistantAnswer} from '@cuberoot/shared/site-assistant';

const wcaId='2019LIUZ14',key='wca:misc:v3:'+wcaId;
const data={myComps:75,totalMet:1,closest:[{wcaId:'2023CAOQ01',name:'Qixian Cao (曹岂娴)',iso2:'CN',shared:68}],
  distribution:[{shared:68,cubers:1}],recordStreak:{current:[],longest:[]}};
const fallback:AssistantAnswer={answer:'unavailable',sources:[],miscSnapshot:{wcaId,selection:{metric:'closest'}}};
const put=(v:unknown,age=0)=>localStorage.setItem(key,JSON.stringify({t:Date.now()-age,v}));
afterEach(()=>{localStorage.clear();vi.unstubAllGlobals()});
it('uses the same public v3 page cache, with a scope-safe name link and no outbound traffic',async()=>{
  put(data);
  const network=vi.fn();
  vi.stubGlobal('fetch',network);
  const result=localMiscAnswer(fallback,'zh');
  expect(result?.answer).toContain('曹岂娴');
  expect(result?.answer).toContain('68');
  expect(result?.artifacts?.[0]).toMatchObject({cellLinks:[[null,'/wca/persons/2023CAOQ01',null]]});
  expect(result?.sources[0]?.href).toBe('/wca/persons/'+wcaId+'?tab=misc');
  expect(await fetchWcaPersonMisc(wcaId)).toEqual({...data,wcaId});
  expect(network).not.toHaveBeenCalled();
  expect(fallback.answer).toBe('unavailable');
});
it('rejects stale, incomplete, cross-subject and incompatible cached statistics',async()=>{
  for(const v of [{...data,wcaId:'2000FAKE01'},{...data,closest:[]},{...data,distribution:[]},{...data,myComps:0},{...data,closest:[{...data.closest[0],wcaId}]}]){
    put(v);
    expect(cachedPersonMisc(wcaId)).toBeNull();
  }
  put(data,300001);
  expect(localMiscAnswer(fallback,'zh')).toBeUndefined();
  put(data);
  expect(localMiscAnswer({...fallback,miscSnapshot:{wcaId,selection:{metric:'closest',year:2026}}},'zh')).toBeUndefined();
  localStorage.clear();
  vi.stubGlobal('fetch',vi.fn(async()=>Response.json({wcaId})));
  await expect(fetchWcaPersonMisc(wcaId)).rejects.toThrow();
  expect(localStorage.getItem(key)).toBeNull();
});
it('counts cities in the same province together',()=>{
 const rows=buildRegionStats(['Dongguan','Shenzhen'].map(city=>({city:city+', Guangdong',country_iso2:'CN'})) as Parameters<typeof buildRegionStats>[0],true);
 expect(rows).toMatchObject([{count:2,label:'中国广东'}]);
});
