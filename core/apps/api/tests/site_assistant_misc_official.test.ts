import {it,expect,vi} from 'vitest';
import {officialPersonMisc,peerWindow} from '@cuberoot/shared/site-assistant';

const id='2020TEST01';
const meet={id:'Open2025',name:'Open 2025',start_date:'2025-04-02',results_posted_at:'2025-04-03'};
const row={competition_id:meet.id,event_id:'333',best:710,average:800,wca_id:id,name:'Test',country_iso2:'CN'};
const other={...row,wca_id:'2020TEST02'};
function source(rows:unknown[],list=[meet],subject=id){
 return vi.fn(async(url:string)=>url.endsWith('/results')?rows:url.endsWith('/competitions')?list:
   {person:{wca_id:subject},competition_count:list.length});
}
const signal=new AbortController().signal;
it('counts each shared competition once and does not rank all-DNF competitors',async()=>{
 const read=source([row,other,{...other,event_id:'222'},{...other,wca_id:'2020TEST03',best:-1,average:0}]);
 expect(await officialPersonMisc(id,read,signal)).toMatchObject({myComps:1,totalMet:1,closest:[{wcaId:other.wca_id,shared:1}]});
 expect(await officialPersonMisc(id,read,signal,2026)).toMatchObject({year:2026,myComps:0,totalMet:0});
 expect(read).toHaveBeenCalledTimes(5);
});
it('rejects mismatched, truncated, duplicate and oversized public data',async()=>{
 for(const read of [source([other]),source([row],[meet],other.wca_id),source([row],[meet,meet]),
   source([row,{...other,competition_id:'Another2025'}]),source([row],Array.from({length:9},(_,i)=>({...meet,id:'Open'+i})))])
   await expect(officialPersonMisc(id,read,signal)).rejects.toThrow();
});
it('preserves actual ranks and the full histogram across page boundaries',()=>{
 const rows=Array.from({length:25},(_,i)=>({wcaId:String(i),shared:i<19?3:2}));
 expect(peerWindow(rows,21)).toMatchObject({top:Array(5).fill({shared:2,place:20}),
   distribution:[{shared:2,cubers:6},{shared:3,cubers:19}]});
});
