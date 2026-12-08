import { describe, expect, it, vi } from 'vitest';
import { helpReference } from '../src/utils/site_assistant_help_references.js';
import { clarifiedCompetition } from '../src/utils/site_assistant_catalog_request.js';
import { suppliedListAnswer } from '../src/utils/site_assistant_supplied_list.js';
import type { AssistantMessage } from '@cuberoot/shared/site-assistant';

const user = (content: string): AssistantMessage => ({ role: 'user', content });
const assistant = (content: string): AssistantMessage => ({ role: 'assistant', content });
const guide = (q: string, h: AssistantMessage[] = []) => helpReference(q, h, '2026-12-08');
const read = vi.fn(async () => ({ id: 'ExampleOpen2024', end_date: '2024-07-08', start_date: '2024-07-06', name: 'Example Open' }));

describe('reads completed conditions before requesting clarification', () => {
  it('uses the selected event and gives both the drill and its check', () => {
    const r = guide('我只练三盲，不练多盲，不用先问我。给我一个今天的记忆练习和一个验收标准。');
    expect(r?.clarificationOptions).toBeUndefined();
    expect(r?.answer).toMatch(/三盲.*记忆.*验收/);
    expect(r?.answer).not.toContain('多盲');
    expect(guide('练三盲还是多盲？先问我再给记忆练习。')?.clarificationOptions).toHaveLength(2);
  });
  it('uses the positively identified competition and verified end date', async () => {
    const q = '没说哪场，现在补上 ExampleOpen2024。报名提醒还有用吗？';
    const r = await clarifiedCompetition(q, '2026-12-08', read);
    expect(r?.answer).toContain('2024-07-08');
    expect(r?.sources[0].href).toMatch(/ExampleOpen2024$/);
    expect(await clarifiedCompetition(q, '2024-06-08', read)).toBeUndefined();
    expect(await clarifiedCompetition(q, '2026-12-08', async () => ({ id: 'Wrong2024' }))).toBeUndefined();
    expect(guide(q)?.clarificationOptions).toBeUndefined();
  });
  it('keeps an unnamed list in its supplied order, independently of the times', () => {
    expect(guide('我没有列表标题，但名单就在这里：阿南、阿北。第二个是哪个？只给姓名。')?.answer).toBe('阿北');
    const previous = '原表：小北 6 秒、小江 8 秒、小海 4 秒。第二行只要姓名。';
    const h = [user(previous), assistant('小江')];
    expect(suppliedListAnswer('之前问第二行，现在改为按耗时的第二名。', h)?.answer).toBe('小北');
    expect(suppliedListAnswer('那第二行呢？', [...h, user('北京天气怎么样？'), assistant('请给日期。')])).toBeUndefined();
  });
  it('resolves an option against its previous lists and skips pointless choices', () => {
    const q = '签到表：一帆、小亭。报名表：一帆、小雨。第二个姓名？';
    const r = guide(q);
    expect(r?.clarificationOptions?.map(o => o.label)).toEqual(['签到表', '报名表']);
    expect(guide(r!.clarificationOptions![1].reply, [user(q), assistant(r!.answer)])?.answer).toBe('小雨');
    expect(guide(q.replace('第二个', '第一个'))?.answer).toBe('一帆');
  });
  it('answers the supplied part of a historical question and identifies the missing evidence', () => {
    const r = guide('公告说开三阶、五阶；我没留报名时的截图。开哪些项目、当时剩几席，各答一句。');
    expect(r?.answer).toMatch(/三阶、五阶.*无法.*名额/);
    expect(r?.clarificationOptions).toBeUndefined();
  });
});

it('answers published events and qualifies historical individual availability', async () => {
  const read = vi.fn(async () => ({ id: 'ExampleOpen2024', event_ids: ['333', '222'], name: 'Example Open' }));
  const result = await clarifiedCompetition('ExampleOpen2024 开了哪些项目，我当时能报哪项？', '2026-12-08', read);
  expect(result?.answer).toMatch(/三阶.*二阶.*当时.*记录/);
  expect(result?.sources).toHaveLength(1);
});

it('leaves requests for more than the name or a second action with the planner', () => {
  const q = '原表：老金、阿水。第二个叫什么？另外给我比赛日程。';
  expect(suppliedListAnswer(q, [])).toBeUndefined();
});

it('separates excluded positions from the position requested by the user', () => {
  expect(guide('原表：星平 5 秒、夏橘 9 秒、闻溪 7 秒。不问第二名，只问第二行是谁。')?.answer).toBe('夏橘');
  expect(guide('名册没有取名，依次为红棉、碧树。第一行只回姓名。')?.answer).toBe('红棉');
});

it('uses the new selection after an earlier training choice and respects a check-only request', () => {
  expect(guide('上次练的是三盲，现在我选多盲。只给一个通过标准，怎么判断记忆正确？')?.answer).toMatch(/^多盲记忆验收/);
});

it('does not interpret a negated transcription as supplied results', () => {
  expect(guide('我没原图，也没抄成绩单，能告诉我第二行用时吗？')?.answer).toMatch(/缺少原图/);
});

it('accepts comma-separated names when a list introducer makes the delimiter clear', () => {
  expect(guide('名单是陈一，吴五，周六。请只给第二个姓名。')?.answer).toBe('吴五');
});

it('checks the trace itself when the user asks whether the memo is correct', () => {
  expect(guide('三盲的编码自查怎么做？')?.answer).toMatch(/同一打乱.*独立追踪/);
  expect(guide('三盲我只练记忆，给验收标准就行。')?.answer).toMatch(/^三盲记忆验收/);
  const fare = guide('票还没预售，我只有前年票价。能确认最终花费吗？')?.answer;
  expect(fare).toContain('实际成交价');
  expect(fare).not.toMatch(/去年|这趟车/);
});
