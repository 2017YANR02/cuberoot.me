import {it,expect,vi} from 'vitest';
import postgres from 'postgres';
import { wcaStatsExtraRoutes } from '../src/routes/wca_stats_extra';
import { getAccountBasicProfile } from '../src/utils/account';
import { ownerDataAnswer } from '../src/utils/site_assistant_owner_data';
import { answerSiteQuestion } from '../src/utils/site_assistant';
import {wcaFunStatsRoutes} from '../src/routes/wca_fun_stats';
import { FUN_STATS, funStatsPath, personDataPath } from '@cuberoot/shared/site-assistant';

// Use a disposable socket or the dedicated CI database. One connection keeps all fixtures
// in pg_temp, out of the deployment schema and completely isolated from users.
let pg:ReturnType<typeof postgres>;
vi.mock('../src/db/connection',async original=>({
  ...await original<typeof import('../src/db/connection')>(),
  query:(sql:string,params:string[])=>{
    let n=0;
    return pg.unsafe(sql.replace(/\?/g,()=>'$'+(++n)),params);
  },
}));
const path=process.env.ASSISTANT_PARITY_PG_SOCKET;
const ci=process.env.ASSISTANT_ANALYSIS_PG_TEST==='1'&&process.env.DB_NAME==='assistant_monitor_test'&&process.env.DB_HOST==='127.0.0.1';
it.skipIf(!path&&!ci)('uses the page SQL, observes updates and isolates each account',async()=>{
  if(path&&!path.startsWith('/'))throw Error('Use an absolute socket path');
  // Match connection.ts. PostgreSQL DATE is a competition day, not an instant.
  const options=path?{path,user:'postgres',database:'postgres'}:
    {host:'127.0.0.1',port:Number(process.env.DB_PORT),user:process.env.DB_USER,password:process.env.DB_PASS,database:'assistant_monitor_test'};
  pg=postgres({...options,max:1,types:{date:{to:1082,from:[1082],serialize:(day:string)=>day,parse:(day:string)=>day}}});
  try{
    await pg.unsafe(`
      SET search_path=pg_temp;
      CREATE TEMP TABLE wca_person_aka(wca_id text,former_detail jsonb);
      INSERT INTO wca_person_aka VALUES ('2001ABCD01','[{"name":"Old Name","iso2":"CN"}]');
      CREATE TEMP TABLE app_users(id int,full_name text,birth_date date,gender text,country_iso2 text,region_code text,city_name text,wca_id text,forum_banned boolean);
      CREATE TEMP TABLE wca_persons(wca_id text,gender text);
      CREATE TEMP TABLE forum_posts(author_id text,created_at timestamptz);
      INSERT INTO app_users(id,full_name,city_name,country_iso2) VALUES (1,'Private A','Nanjing','CN'),(2,'Private B','SuZhou','CN');
    `);
    const id='2001ABCD01',signal=new AbortController().signal;
    const page=(p:string)=>wcaStatsExtraRoutes.request(p.replace(/^\/v1/,''));
    const route:typeof fetch=async url=>{
      const {pathname,search}=new URL(String(url));
      return page(pathname+search);
    };
    for(const expected of ['Old Name','New Name']){
      const data=await (await page(personDataPath('former',id))).json();
      expect(data.former[0].name).toBe(expected);
      const result=await answerSiteQuestion(id+'的曾用名','zh',null,signal,route,[],id,undefined,'UTC',[],'auto',{viewerUserId:1});
      expect(result.artifacts?.[0]).toMatchObject({rows:[[expected,'CN']]});
      await pg.unsafe(`UPDATE wca_person_aka SET former_detail='[{"name":"New Name","iso2":"CN"}]'`);
    }
    await pg.unsafe(`
      CREATE TEMP TABLE wca_person_results(wca_id text,comp_id text);
      CREATE TEMP TABLE wca_live_person_results(wca_id text,comp_id text,comp_name text,comp_date date,
        event_id text,round_type_id text,format_id text,pos int,best int,average int,attempts int[],source text);
      INSERT INTO wca_live_person_results VALUES
        ('2001ABCD01','Test2099','Test Open',NULL,'333','1','a',1,602,0,'{602,-1,0}','cubing');
    `);
    const live=()=>answerSiteQuestion(id+'的直播成绩','zh',null,signal,route,[],id,undefined,'UTC',[],'auto',{viewerUserId:1});
    expect(JSON.stringify((await live()).artifacts)).toContain('6.02, DNF, —');
    await pg.unsafe("INSERT INTO wca_person_results VALUES ('2001ABCD01','Test2099')");
    expect((await live()).artifacts).toEqual([]);
    const directory=async (url:string)=>url.includes('comp_names')?{}:['Nanjing','SuZhou'].map(city=>({
      city:city+', Jiangsu',name:city,country:'CN',id:city+'2099',start_date:'2099-05-01',end_date:'2099-05-01'}));
    const ambiguous=await ownerDataAnswer('我所在城市有哪些比赛','zh',2,undefined,directory,'UTC',signal);
    expect(ambiguous?.result.answer).toContain('请补充省份');
    expect(ambiguous?.result.sources).toEqual([]);
    await pg.unsafe("UPDATE app_users SET region_code='JS'");
    for(const id of [1,2,1]){
      const account=await getAccountBasicProfile(id);
      const result=await ownerDataAnswer('我所在城市有哪些比赛','zh',id,undefined,directory,'UTC',signal);
      expect(result?.result.sources.map(s=>s.href)).toEqual(['/wca/comp/'+account!.cityName+'2099']);
      expect(JSON.stringify(result)).not.toContain('Private');
      if(id===2)await pg.unsafe("UPDATE app_users SET city_name='SuZhou' WHERE id=1");
    }
    await pg.unsafe(`
      ALTER TABLE wca_persons ADD COLUMN country_id text, ADD COLUMN name text;
      CREATE TEMP TABLE wca_countries(id text, iso2 text);
      CREATE TEMP TABLE wca_fs_medals(wca_id text,country_id text,event_id text,gold int,silver int,bronze int);
      INSERT INTO wca_countries VALUES ('China','CN'),('Japan','JP');
      INSERT INTO wca_persons VALUES ('2001AAAA01','m','Japan','A'),('2002BBBB02','f','China','B');
      INSERT INTO wca_fs_medals VALUES ('2001AAAA01','China','333',3,2,1),('2001AAAA01','Japan','333',3,4,5),
        ('2002BBBB02','China','333',5,0,0),('2002BBBB02','China','222',100,0,0);
    `);
    const response=await answerSiteQuestion('三阶奖牌榜','zh',null,signal,route);
    const board=response.funBoard!;
    const stat=FUN_STATS.find(s=>s.id===board.id)!;
    const request=funStatsPath(stat,{...board,size:100,selEvents:new Set(),availableEvents:new Set()});
    const ranking=await wcaFunStatsRoutes.request(request.slice(3));
    expect(await ranking.json()).toEqual({scope:'world',type:'event',event:'333',page:1,size:100,total:2,rows:[
      {rank:1,wcaId:'2001AAAA01',countryId:'Japan',name:'A',iso2:'JP',gold:6,silver:6,bronze:6,sum:18},
      {rank:2,wcaId:'2002BBBB02',countryId:'China',name:'B',iso2:'CN',gold:5,silver:0,bronze:0,sum:5},
    ]});
    await pg.unsafe(`
      CREATE TEMP TABLE wca_results_flat(wca_id text,comp_id text,comp_date date);
      CREATE TEMP TABLE wca_competitions(id text,name text,start_date date);
      ALTER TABLE wca_person_results ADD COLUMN comp_date date,ADD COLUMN event_id text,
        ADD COLUMN best int, ADD COLUMN average int, ADD COLUMN round_type_id text;
      DELETE FROM wca_person_results;
      INSERT INTO wca_competitions VALUES ('C2','Open 2024','2024-01-01'),('C1','Open 2025','2025-01-01');
      INSERT INTO wca_person_results VALUES
        ('2001ABCD01','C1','2025-01-01','333',900,1000,'f'),
        ('2001ABCD01','C2','2024-01-01','333',950,1010,'f');
      INSERT INTO wca_results_flat SELECT who,'C'||n,make_date(2024+n%2,1,1)
        FROM generate_series(1,68) n CROSS JOIN (VALUES ('2001ABCD01'),('2001AAAA01')) p(who);
      INSERT INTO wca_results_flat SELECT '2002BBBB02','C'||n,'2024-01-01' FROM generate_series(1,62) n;
      INSERT INTO wca_results_flat SELECT * FROM wca_results_flat;
    `);
    const misc=await (await page(personDataPath('peers',id))).json();
    expect(misc.recordStreak.current.map((c:{date:string})=>c.date)).toEqual(['2024-01-01','2025-01-01']);
    expect(misc.closest.map((p:{shared:number})=>p.shared)).toEqual([68,62]);
    const peers=await answerSiteQuestion('我最亲密的魔友是谁？','zh',null,signal,route,[],id);
    expect(peers.answer).toContain('68');
    expect(peers.artifacts?.[0]).toMatchObject({rows:[['1','A','68'],['2','B','62']]});
    const yearly=await (await page(personDataPath('peers',id,{year:2024}))).json();
    expect(yearly.myComps).toBe(34);
    expect(yearly.closest[0].shared).toBe(34);
    expect((await page(personDataPath('peers',id)+'&year=invalid')).status).toBe(400);
    expect((await page(personDataPath('peers','2001NONE01'))).status).toBe(404);
  }finally{await pg.end();}
});
