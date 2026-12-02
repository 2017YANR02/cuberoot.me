import {describe, expect, it} from 'vitest';
import {assistantAnswerHistory, assistantOpenTarget, type AssistantMessage} from '@cuberoot/shared/site-assistant';
import {eventPracticeAnswer} from '../src/utils/site_assistant_practice.js';
import {assistantNavigationRequest} from '../src/utils/site_assistant_navigation.js';

describe('event-specific practice conversations', () => {
  it('switches from skewb corners to one-hand grip and checks the chosen drill', () => {
    const history: AssistantMessage[] = [];
    function ask(q: string) {
      const answer = eventPracticeAnswer(q, 'zh', history)!;
      history.push({role: 'user', content: q}, {role: 'assistant', content: assistantAnswerHistory(answer, 'https://cuberoot.me')});
      return answer.answer;
    }
    expect(ask('斜转新手怎样起步练习？')).toContain('角');
    expect(ask('换成三阶单手，怎么练？')).toContain('同一只手');
    expect(ask('只给我一个小练习')).toContain('同一只手');
    expect(ask('这项练习怎么验收？')).toContain('同一只手');
  });
  it('preserves the selected motor drill when the next turn asks for its success criterion', () => {
    const exercise = eventPracticeAnswer('换成斜转，给我一个动作练习。','zh',[])!;
    expect(exercise.answer).toContain('120°');
    const history:AssistantMessage[] = [{role:'assistant',content:exercise.answer}];
    expect(eventPracticeAnswer('练完怎么自检？','zh',history)?.answer).toContain('反向一档');
    expect(eventPracticeAnswer('换成五阶，只练一项','zh',history)?.answer).toContain('一面中心');
    expect(eventPracticeAnswer('换成五阶，只练一项，每天限时30秒','zh',history)).toBeUndefined();
  });
  it.each(['四阶和五阶哪个更适合我练？','二阶训练给我一个20分钟计划','我想知道单手练习的比赛规则'])('preserves other constraints in %s', q => {
    expect(eventPracticeAnswer(q,'zh',[])).toBeUndefined();
  });
  it('checks the exercise from the new puzzle after the old puzzle is put away', () => {
    const first = eventPracticeAnswer('五魔方刚上手，能讲讲入门路线吗？', 'zh', [])!;
    const exercise = eventPracticeAnswer('把五魔方先放下，斜转给我一个入门练习。', 'zh',
      [{role:'assistant', content:assistantAnswerHistory(first,'https://cuberoot.me')}])!;
    expect(exercise.answer).toContain('只练首层');
    expect(exercise.answer).not.toContain('余下角块');
    const check = eventPracticeAnswer('刚才那项达标需要检查哪几面？', 'zh',
      [{role:'assistant', content:assistantAnswerHistory(exercise,'https://cuberoot.me')}]);
    expect(check?.answer).toContain('四个侧面');
  });
  it('opens the latest offered training link after replacing the first one', () => {
    const history: AssistantMessage[] = [];
    for (const question of ['只想收藏斜转技巧训练，给下网址。', '接着贴一下上下层形状组合的地址。']) {
      const link = assistantNavigationRequest(question,history,'zh')!;
      expect(link.navigation).toBe('link');
      history.push({role:'user',content:question},{role:'assistant',content:assistantAnswerHistory(link,'https://cuberoot.me')});
    }
    const open = '开一下最后那个，我现在就练。';
    expect(assistantNavigationRequest(open,history,'zh')).toMatchObject({navigation:'open',actions:[{href:'/alg/sq1/train'}]});
    expect(assistantOpenTarget(open)).toBeTruthy();
  });
  it('separates asking where to open a trainer from opening the linked trainer', () => {
    const q = '斜转训练在哪打开？';
    const first = assistantNavigationRequest(q, [], 'zh')!;
    expect(first.navigation).toBe('link');
    expect(assistantOpenTarget('我不想打开刚才那个斜转训练器')).toBeUndefined();
    expect(assistantOpenTarget('斜转训练，先别带我进去，只给网址')).toBeUndefined();
    expect(assistantOpenTarget(q)).toBeUndefined();
    const history: AssistantMessage[] = [{role:'assistant',content:assistantAnswerHistory(first,'https://cuberoot.me')}];
    const open = '请打开刚才那个训练器';
    expect(assistantNavigationRequest(open,history,'zh')).toMatchObject({navigation:'open',actions:[{href:'/alg/skewb-trainer'}]});
    expect(assistantOpenTarget(open)).toBeTruthy();
    expect(assistantNavigationRequest('打开那个小游戏',history,'zh')?.navigation).toBeUndefined();
  });
});
