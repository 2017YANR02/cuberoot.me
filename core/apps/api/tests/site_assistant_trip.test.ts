import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { assistantAnswerHistory } from '@cuberoot/shared/site-assistant';
import { answerSiteQuestion } from '../src/utils/site_assistant.js';
import { competitionTrip } from '../src/utils/site_assistant_trip.js';

const id = 'DongguanDecade2026';
const question = '请规划参赛出行（DongguanDecade2026），结合赛程比较往返路线。我从这里出发：';
const read = async (url:string) => {
  if (url.endsWith('all_upcoming_comps.json')) return [{id,country:'CN',city:'Dongguan',name:'Dongguan Decade 2026',start_date:'2026-12-20'}];
  if (url.endsWith('comp_names_zh.json')) return {'Dongguan Decade 2026':'2026WCA东莞十年魔方赛'};
  if (url.endsWith('/'+id)) return {id, name:'Dongguan Decade 2026', country_iso2:'CN', city:'Dongguan',
    start_date:'2026-12-20',end_date:'2026-12-20',use_wca_registration:false,
    external_registration_page:'https://cubing.com/competition/Dongguan-Decade-2026/registration?k=private'};
  if (url.endsWith('/schedule')) return [{id:4,competitionId:1,venueId:3,venue:{id:3,competitionLocationId:2,name:'Stage'},
    scheduleType:'event',eventId:'333',round:{eventId:'333',roundNumber:4},startTime:'2026-12-20T09:45:00Z',endTime:'2026-12-20T10:05:00Z'}];
  if (url.endsWith('/Dongguan-Decade-2026')) return {id:1,alias:'Dongguan-Decade-2026',wcaCompetitionId:id,status:'active',
    locations:[{id:2,regionIso2:'CN',venueZh:'厚街酒店'}],events:[{eventId:'333',roundCount:4}],
    firstScheduleStartTime:'2026-12-20T00:00:00Z',lastScheduleEndTime:'2026-12-20T10:40:00Z',
    i18nAttributes:[{key:'travel',locale:'zh',value:'<h3>虎门火车站</h3><p>约 25-30 分钟</p><h3>深圳宝安国际机场</h3><p>全程约70分钟</p>'}]};
  throw new Error('not found');
};
function row(code:string, from:string, to:string, departure:string, arrival:string) {
  return `<div class="rail-direct-top"><span class="rail-direct-train-code">${code}</span>
    <span class="rail-direct-station">${from}</span><span class="rail-direct-station">${to}</span>
    <time class="train-depart-time" datetime="2026-12-${departure}:00+08:00"></time>
    <time class="train-arrive-time" datetime="2026-12-${arrival}:00+08:00"></time></div>`;
}
const rail = vi.fn(async (input:RequestInfo|URL) => {
  const url = String(input);
  const body = url.includes('humen-to-shanghai') ? row('D933','虎门','上海虹桥','20T19:38','21T06:47')
    : row('D931','上海虹桥','虎门','19T20:00','20T06:44') + row('D913','上海虹桥','东莞南','19T20:09','20T06:45')
      + row('G999','上海虹桥','虎门','18T20:20','20T06:45');
  return new Response('<link rel="canonical" href="'+url+'">'+body,{headers:{'content-type':'text/html'}});
});
const decide = vi.fn(async () => ({origin:'上海',rail:'虎门火车站',airport:'深圳宝安国际机场'}));
const signal = new AbortController().signal;
beforeEach(() => { vi.useFakeTimers({toFake:['Date']}); vi.setSystemTime(new Date('2026-12-12T08:00:00Z')); });
afterEach(() => { vi.useRealTimers(); vi.clearAllMocks(); });

it('resolves a Chinese competition, checks dated stations, computes an overnight trip and re-evaluates a final', async () => {
  const q = '我从上海去东莞十年赛怎么走？';
  const answer = await competitionTrip(q,[],'zh',read,rail,signal,decide);
  expect(decide).toHaveBeenCalledTimes(1);
  expect(rail.mock.calls.length).toBeLessThanOrEqual(3);
  expect(answer?.answer).toContain('D931');
  expect(answer?.answer).toContain('07:24');
  expect(answer?.answer).not.toMatch(/D913|G999/);
  expect(answer?.answer).toContain('少 12 分钟');
  expect(answer?.answer).toContain('22:00');
  expect(JSON.stringify(answer)).not.toContain('private');
  const follow = await competitionTrip('三阶决赛结束就走',[
    {role:'user',content:q},{role:'assistant',content:assistantAnswerHistory(answer!,'https://cuberoot.me')},
  ],'zh',read,rail,signal,decide);
  expect(follow?.answer).toContain('18:15');
  expect(follow?.answer).toContain('多 23 分钟');
});
it('answers the Shanghai menu draft from published facts without any model, review or web search', async () => {
  const q = '请规划参赛出行（DongguanDecade2026），结合赛程比较往返路线。我从上海出发。';
  const requests: string[] = [];
  const fetcher: typeof fetch = async input => {
    const url = String(input);
    requests.push(url);
    if (url.startsWith('https://train.qunar.com/')) return rail(input);
    const data = await read(url);
    if ('i18nAttributes' in data && data.i18nAttributes) {
      data.i18nAttributes[0].value = '<h3>🚄 东莞火车站</h3><p>约 45-50 分钟</p>'
        + '<h3>城轨虎门北站</h3><p>约 20 分钟</p>'
        + '<h3>广州白云国际机场</h3><p>全程约120分钟</p>' + data.i18nAttributes[0].value;
    }
    return Response.json(data);
  };
  const answer = await answerSiteQuestion(q, 'zh', { key: 'fixture', model: 'test', baseUrl: 'https://model.invalid' }, signal, fetcher);
  expect(answer.answer).toContain('上海 ⇄ 虎门');
  expect(answer.answer).toContain('深圳宝安国际机场');
  expect(answer.answer).toContain('D931');
  expect(answer.answer).toContain('少 12 分钟');
  expect(requests.filter(url => !url.startsWith('https://train.qunar.com/'))).toEqual([
    'https://www.worldcubeassociation.org/api/v0/competitions/' + id,
    'https://api.cubing.com/competitions/Dongguan-Decade-2026',
  ]);
  for (const [, ref] of answer.answer.matchAll(/\[\[([^\]]+)\]\]/g)) {
    expect(answer.sources.some(source => source.id === ref)).toBe(true);
  }
});

it('keeps custom timing and airport-only instructions on the intent path', async () => {
  const q = '请规划参赛出行（DongguanDecade2026），结合赛程比较往返路线。我从上海出发。周五下班再走，只坐飞机。';
  const intent = vi.fn(async () => ({ origin: '上海', mode: 'air', airport: '深圳宝安国际机场' }));
  const response = await competitionTrip(q, [], 'zh', read, rail, signal, intent);
  expect(intent).toHaveBeenCalledOnce();
  expect(response?.answer).toContain('深圳宝安国际机场');
  expect(rail).not.toHaveBeenCalled();
});

it('retries a reset timetable connection once within the same deadline and preserves the rest on failure', async () => {
  const q = '请规划参赛出行（DongguanDecade2026），结合赛程比较往返路线。我从上海出发。';
  const deadlines: Array<AbortSignal | null | undefined> = [];
  const interrupted: typeof fetch = async (input, opts) => {
    if (String(input).endsWith('/2026-12-19')) {
      deadlines.push(opts?.signal);
      if (deadlines.length === 1) throw new TypeError('fetch failed', { cause: { code: 'ECONNRESET' } });
      return new Response(null, { status: 503 });
    }
    return rail(input);
  };
  const response = await competitionTrip(q, [], 'zh', read, interrupted, signal, decide);
  expect(deadlines).toHaveLength(2);
  expect(deadlines[0]).toBe(deadlines[1]);
  expect(response?.answer).toContain('去程时刻表暂时无法读取');
  expect(response?.answer).toContain('D933');
  expect(decide).not.toHaveBeenCalled();
});

it('asks for the origin from the actual menu prompt without a model or tickets', async () => {
  const response = await answerSiteQuestion(question,'zh',null,signal,async url => Response.json(await read(String(url))));
  expect(response.answer).toContain('哪个城市');
  expect(response.clarificationOptions?.[0]?.compose).toBe(true);
  const follow = await competitionTrip('上海',[{role:'user',content:question},{role:'assistant',content:assistantAnswerHistory(response,'https://cuberoot.me')}],'zh',read,rail,signal,decide);
  expect(follow?.answer).toContain('D931');
});
it('does not send guessed locations to a timetable host or intercept unrelated questions',async () => {
  expect(await competitionTrip('东莞十年赛的赛程？',[],'zh',read,rail,signal,decide)).toBeUndefined();
  const answer = await competitionTrip(question+'杭州',[],'zh',read,rail,signal,decide);
  expect(answer?.answer).toContain('哪个城市');
  expect(rail).not.toHaveBeenCalled();
});

it('falls back to the published schedule without inventing connections when the guide is offline', async () => {
  const offline = async (url:string) => {
    if (url.includes('api.cubing.com')) throw new Error('offline');
    if (url.includes('api.cuberoot.me')) return {schedule:{startDate:'2026-12-20',venues:[],rounds:{},
      activities:[{startTime:'2026-12-20T00:30:00Z',endTime:'2026-12-20T10:40:00Z',activityCode:'other-misc'}]}};
    return read(url);
  };
  const answer = await competitionTrip(question+'上海',[],'zh',offline,rail,signal,decide);
  expect(answer?.answer).toContain('08:00');
  expect(answer?.answer).not.toMatch(/虎门|深圳|D931|D933/);
  expect(answer?.sources.some(s => s.href === '/wca/comp/'+id+'?view=schedule')).toBe(true);
});
