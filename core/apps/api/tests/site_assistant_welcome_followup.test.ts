import {describe,expect,it} from 'vitest';
import {assistantAnswerHistory,assistantOpenTarget,type AssistantMessage} from '@cuberoot/shared/site-assistant';
import {assistantNavigationRequest} from '../src/utils/site_assistant_navigation.js';
import {compareChartReadings,findCardMove,correctedAo5} from '../src/utils/site_assistant_calculation.js';
import {conversationRuling} from '../src/utils/site_assistant_regulations.js';
import {personalSeasonRequest} from '../src/utils/site_assistant_tools.js';

describe('follow-ups from the new chat suggestions',()=>{
  it('indexes the order actually shown and requires explicit open intent',()=>{
    const q='二步 PLL 和二步 OLL 的链接按这个顺序给我。';
    const menu=assistantNavigationRequest(q,[],'zh')!;
    expect(menu.actions?.map(item=>item.href)).toEqual(['/alg/3x3/2-look-pll','/alg/3x3/2-look-oll']);
    const history:AssistantMessage[]=[{role:'user',content:q},{role:'assistant',content:assistantAnswerHistory(menu,'https://cuberoot.me')}];
    expect(assistantNavigationRequest('我先去第二个看看。',history,'zh')).toMatchObject({navigation:'open',actions:[{href:'/alg/3x3/2-look-oll'}]});
    expect(assistantOpenTarget('这回只给第二项的网址，不用开。')).toBeUndefined();
    expect(assistantOpenTarget('为什么我要打开刚才那个？')).toBeUndefined();
  });
  it('counts only attempts in the requested year and resets on a change of subject',()=>{
    const first='2024 年我在 WCA 三阶一共实际试了几把，其中 DNF 的占比呢？';
    const h:AssistantMessage[]=[{role:'user',content:first},{role:'assistant',content:'reply'}];
    expect(personalSeasonRequest('2025 呢？分母也麻烦写清。','2026-12-02',h)).toMatchObject({years:[2025],kind:'dnf'});
    expect(personalSeasonRequest('他的呢？','2026-12-02',h)).toBeUndefined();
  });
  it('keeps ordinary inspection separate from different incidents',()=>{
    const h=[{role:'user',content:'普通三阶观察 14.98 秒就起表，光看观察时间会罚吗？'}];
    expect(conversationRuling('那要是正好 15 秒才启动？',h).current).toEqual({kind:'standard',times:[15]});
    expect(conversationRuling('如果碰到魔方才启动？',h).current).toBeUndefined();
  });
  it('drops the sole DNF and checks the leading comparison against its arithmetic',()=>{
    expect(correctedAo5('最后那把其实是 DNF，平均有变化吗？',[{role:'user',content:'三阶五次 7、8、9、10、11，请算 ao5。'}],'zh')).toContain('平均不变。7, 8, 9, 10, DNF → Ao5 = 9.00');
    expect(compareChartReadings( '[["a",38],["b",34],["c",33]]','intervals','zh' )).toContain('第一段降幅更大，两段相差 3 秒');
    expect(compareChartReadings( '[["a",12],["b",12],["c",12]]','intervals','en' )).toContain('equal');
    expect(compareChartReadings('[["w1",10],["w2",15],["w3",12]]','trend','zh')).toContain('最后慢了 2 秒');
    expect(findCardMove('[["A","F2 U R2"],["B","B2 U2"]]','F2','en')).toBe('A · F2 U R2 (F2)');
    expect(compareChartReadings('null','intervals','en')).toBeUndefined();
  });
});
