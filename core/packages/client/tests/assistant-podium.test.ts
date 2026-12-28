import {describe,expect,it} from 'vitest';
import {computePodiumGroups, type PodiumSnapshot} from '@/lib/competition-podium';

export function snapshot(status=1, dual=false) {
  const row=(n:number,b:number,a:number,r='f')=>({n,b,a,r,i:n,c:1,e:'333',f:'a',v:[b],sr:'',ar:''});
  const rd=(i:string)=>({i,e:'333',f:'a',s:status,n:2,tl:0,co:0,rn:2,tt:5,name:i});
  return {slug:'Test2026',events:[{i:'333',name:'Cube',dual,rs:dual?[rd('1'),rd('f')]:[rd('f')]}],
    users:Object.fromEntries([1,2,3,4].map(n=>[n,{number:n,name:'Player '+n,wcaid:'',region:'CN'}])),
    resultsByRound:{'333:f':[row(1,210,405),row(2,240,400),row(3,240,400),row(4,200,-1)],
      '333:1':[row(4,200,320,'1')]}} satisfies PodiumSnapshot;
}
describe('shared page podium',()=>{
  it('never crowns a leader before the event is finished',()=>{
    for (const s of [0,2]) expect(computePodiumGroups(snapshot(s),2026,undefined)).toEqual([]);
  });
  it('uses ranking format, keeps ties and combines dual rounds',()=>{
    expect(computePodiumGroups(snapshot(),2026,undefined)[0].rows.map(r=>r.n)).toEqual([2,3,1]);
    expect(computePodiumGroups(snapshot(1,true),2026,undefined)[0].rows.map(r=>r.n)).toEqual([4,2,3]);
  });
});

import {projectPodium} from '@/lib/assistant-podium';
it('projects only the requested places, includes co-winners without IDs and never shows empty tables',()=>{
  const request={id:'Test2026',event:'333',title:'Test',limit:1 as const};
  const data=snapshot();
  data.users[2].wcaid='2020TEST01';
  const table=projectPodium(request,data,'zh',new Set()).table!;
  expect(table.rows).toEqual([['三阶','1','Player 2','2.40','4.00'],['三阶','1','Player 3','2.40','4.00']]);
  expect(table.cellLinks?.map(r=>r[2])).toEqual(['/wca/persons/2020TEST01',null]);
  expect(projectPodium(request,snapshot(2),'zh',new Set()).table).toBeUndefined();
  expect(()=>projectPodium({...request,id:'Other2026'},data,'zh',new Set())).toThrow();
  expect(projectPodium({...request,event:'222'},data,'zh',new Set()).absent).toBe(true);
});
import {personRoundChangeKey, type ResultChange} from '@/lib/result-watch-api';
it('matches approved corrections, never pending ones, without mutating the published snapshot',()=>{
  const data=snapshot();
  data.users[1].wcaid='2020TEST01';
  const request={id:data.slug,title:data.slug,event:'333',limit:1 as const};
  const project=(status:string)=>{
    const changes=new Map([[personRoundChangeKey(data.users[1].wcaid,'333','f'),
      [{status,fields:[{field:'average',new:390}]} as unknown as ResultChange]]]);
    return projectPodium(request,data,'zh',new Set(),changes).table!.rows[0];
  };
  expect(project('approved')).toEqual(['三阶','1','Player 1','2.10','3.90']);
  expect(project('pending')[2]).toBe('Player 2');
  expect(project('rejected')[2]).toBe('Player 2');
  expect(data.resultsByRound['333:f'][0].a).toBe(405);
});
