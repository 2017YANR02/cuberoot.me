import { describe, expect, it, vi } from 'vitest';
import { competitionLocationAnswer, definitionSubject, resolveDefinitionSubject, requestedCandidateName, selectedDirectoryId, thresholdVerdict } from '../src/utils/site_assistant_catalog_request.js';
import { glossaryDefinitionExcerpt, runDataTool } from '../src/utils/site_assistant_tools.js';
import { interpretPerformanceFollowUp, isPerformanceRequest } from '../src/utils/site_assistant_performance.js';

describe('scoped catalog questions', () => {
  const comp = {id:'SampleOpen2024',name:'Sample Open 2024',country:'US',city:'Babylon, New York',
    start_date:'2024-03-02',end_date:'2024-03-03'};
  const read = vi.fn(async (url:string) => url.endsWith('comp_names_zh.json') ? {} : [comp]);
  it('keeps one exact venue link and yields when registration is also requested', async () => {
    const result = await competitionLocationAnswer('请查 Sample Open 2024 的日期和城市，给我比赛页。',read);
    expect(result?.artifacts?.[0]).toMatchObject({rows:[expect.arrayContaining(['巴比伦，纽约州'])],links:['/wca/comp/SampleOpen2024']});
    expect(await competitionLocationAnswer('Sample Open 2024 的城市、日期和报名费？',read)).toBeUndefined();
  });
  it('ends a name before a relative clause and preserves quoted homophones', () => {
    expect(requestedCandidateName('想找叫卢山的人，有同音或同名的先让我选')).toBe('卢山');
    expect(requestedCandidateName('只听到“陈晨”，请给候选')).toBe('陈晨');
    expect(requestedCandidateName('叫陈晨的人和另一位对比，先列同名')).toBeUndefined();
  });
  it('only confirms an ID selected for the same directory request', () => {
    const q='想找叫卢山的人，有同名的话先让我选。';
    const h=[{role:'user' as const,content:q},{role:'assistant' as const,content:'你说的「卢山」是哪位选手？\n1. Shan Lu (2009LUSH01)'}];
    expect(selectedDirectoryId(q.replace('卢山','2009LUSH01'),h)).toBe('2009LUSH01');
    expect(selectedDirectoryId(q.replace('卢山','2000TEST02'),h)).toBeUndefined();
    expect(selectedDirectoryId('比较2024年2009LUSH01和陈晨的三阶平均',h)).toBeUndefined();
    const profile='Referenced destinations:\n卢山 (/wca/persons/2009LUSH01)\n\n选定的选手';
    expect(isPerformanceRequest('比较2024年他和陈晨的三阶平均',[{role:'assistant',content:profile}])).toBe(true);
  });
  it('uses the last confirmed pair for a new year, never a candidate list', () => {
    const source = 'Referenced destinations:\n甲 (/wca/persons/2010AAAA01)\n乙 (/wca/persons/2010BBBB01)\n\n';
    const q = '这两位换到2023年，仍看三阶平均，谁快多少、有效轮数各是多少？';
    expect(isPerformanceRequest(q,[{role:'assistant',content:source+'2024 年三阶比赛平均成绩'}])).toBe(true);
    expect(isPerformanceRequest(q,[{role:'assistant',content:source+'候选选手'}])).toBe(false);
    expect(isPerformanceRequest(q+'另外各拿了几个冠军？',[{role:'assistant',content:source+'2024 年三阶比赛平均成绩'}])).toBe(false);
  });
  it('resolves unfamiliar comparison language without letting the interpreter select a different identity',async()=>{
    const h=[{role:'assistant' as const,content:'Referenced destinations:\n卢山 (/wca/persons/2009LUSH01)\n\n选定的选手'}];
    const q='按2023年的三阶均速，拿他同陈晨横向对照一下。';
    expect(await interpretPerformanceFollowUp(q,h,async()=>({operation:'selected',opponent:'陈晨'})))
      .toBe('对比2023年2009LUSH01和陈晨的三阶平均');
    expect(await interpretPerformanceFollowUp(q,h,async()=>({operation:'selected',opponent:'李晨'}))).toBeUndefined();
    const read=vi.fn();
    expect(await interpretPerformanceFollowUp(q+'还要查冠军。',h,read)).toBeUndefined();
    expect(read).not.toHaveBeenCalled();
  });
  it('binds a reversed pronoun to the chosen ID and preserves scope on a year change', () => {
    const selected = {role:'assistant' as const,content:'Referenced destinations:\n甲一 (/wca/persons/2010AAAA01)\n\n选定的选手'};
    const pair = {role:'assistant' as const,content:'Referenced destinations:\n乙二 (/wca/persons/2010BBBB01)\n甲一 (/wca/persons/2010AAAA01)\n\n2024 年三阶比赛平均成绩'};
    const h = [selected, {role:'user' as const,content:'查2024年'}, pair];
    expect(isPerformanceRequest('接着比较乙二跟他，2024年三阶最佳平均，谁快多少？',[selected])).toBe(true);
    expect(isPerformanceRequest('换到2025年，比较他和乙二的三阶平均，列下有效轮数。',h)).toBe(true);
    expect(isPerformanceRequest('换到2025年，比较他和丙三的三阶平均，列下有效轮数。',h)).toBe(false);
    expect(isPerformanceRequest('换到2025年，比较甲一和他的三阶平均。',h)).toBe(false);
    expect(isPerformanceRequest('换到2025年，比较他和乙二的三阶平均，再列单次。',h)).toBe(false);
  });
  it('verifies an unfamiliar glossary request while preserving extra requests',async()=>{
    const read=vi.fn(async()=>({complete:true}));
    expect(await resolveDefinitionSubject('术语 AUF 在这段旁白中指什么？',read)).toBe('AUF');
    expect(read).toHaveBeenCalledOnce();
    expect(await resolveDefinitionSubject('术语 AUF 指什么？举例说明。',read)).toBeUndefined();
    expect(read).toHaveBeenCalledOnce();
    expect(await resolveDefinitionSubject('术语 AUF 在这段旁白中指什么？',async()=>({complete:'true'}))).toBeUndefined();
  });
  it('only answers an unambiguous timed solve and treats equality as a miss', () => {
    expect(thresholdVerdict('三阶单次 12.00 秒算不算 sub12？')?.answer).toMatch(/^未达标/);
    expect(thresholdVerdict('三阶单次 11.99 秒算不算 sub12？')?.answer).toMatch(/^达标/);
    expect(thresholdVerdict('12 秒整能叫 sub-12 么？')?.answer).toMatch(/^未达标/);
    expect(thresholdVerdict('12 秒本身算 sub-13 吗？')?.answer).toMatch(/^达标/);
    expect(thresholdVerdict('三阶单次 -12 秒算不算 sub13？')).toBeUndefined();
    expect(thresholdVerdict('最少步 12 秒算不算 sub13？')).toBeUndefined();
  });
  it('gives the calculation for an abbreviated glossary heading', async () => {
    const entry = {id:36,head:'AoX (Average of X)',headEn:'AoX (Average of X)',headZh:'X次去尾平均',
      bodyZh:'用圆括号将最好和最坏的时间括起来.',bodyEn:'The best and worst times are bracketed.'};
    const data = await runDataTool({tool:'glossary',query:'AoX'},'zh', async()=>({sections:[{entries:[entry]}]}));
    expect(glossaryDefinitionExcerpt('AoX',data,'zh')?.answer).toMatch(/去掉最快和最慢.*剩下.*平均/);
  });
  it('preserves an alternate numbered definition and skips dated lists',async()=>{
    const entry={id:151,head:'Cyclic Shifts',headEn:'Cyclic Shifts',headZh:'循环移位',bodyZh:'定义1. 首步移到末尾。\n定义2. [A: B] [C: B]。'};
    const result=await runDataTool({tool:'glossary',query:entry.head},'zh',async()=>({sections:[{entries:[entry]}]}));
    expect(glossaryDefinitionExcerpt(entry.head,result,'zh')?.answer).toContain('定义2. [A: B] [C: B]');
    expect(glossaryDefinitionExcerpt(entry.head,result,'zh',true)?.answer).toContain('定义2：[A: B] [C: B]');
  });
  it('leaves additional operations to the normal question path', () => {
    expect(definitionSubject('魔友口中的 AUF 指什么？')).toBe('AUF');
    expect(definitionSubject('魔友口中的 AUF 指什么？给我训练入口')).toBeUndefined();
    expect(isPerformanceRequest('把王艺衡和耿暄一在2024年的三阶平均放一起，最好一轮、有效轮数及领先差距都要。',[])).toBe(true);
    expect(isPerformanceRequest('把王艺衡和耿暄一在2024年的三阶平均放一起，另列单次冠军次数。',[])).toBe(false);
  });
});
