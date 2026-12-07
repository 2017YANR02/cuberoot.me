import { expect, it } from 'vitest';
import { assistantAnswerHistory, assistantAnswerText, type AssistantAnswer } from '@cuberoot/shared/site-assistant';
import { bilingualCardTerm, quotedTableReply } from '../src/utils/site_assistant_quoted_table.js';
import { isPerformanceRequest } from '../src/utils/site_assistant_performance.js';

const ranking: AssistantAnswer = {answer:'历史榜单',sources:[],artifacts:[{kind:'table',title:'排名',
  columns:['名次','选手','成绩'],rows:[['3','陈勇','4.50'],['2','王艺衡','4.21']],
  cellLinks:[[null,'/wca/persons/2007YONG03',null],[null,'/wca/persons/2019WANY36',null]]}]};
it.each([assistantAnswerText,assistantAnswerHistory])('reads the requested fields from either chat representation', exportAnswer => {
  const quote = exportAnswer(ranking,'https://cuberoot.me');
  expect(quotedTableReply('上表第二名是谁？只要姓名和成绩。',quote)).toBe('王艺衡，4.21。');
  expect(quotedTableReply('上表第一行的名字和编号是什么？',quote)).toBe('陈勇，2007YONG03。');
  expect(quotedTableReply('上表第一名的姓名和成绩是什么？',quote)).toBeUndefined();
  expect(quotedTableReply('上表第二名的姓名和成绩，还有他参加过多少比赛？',quote)).toBeUndefined();
  expect(quotedTableReply('上表第二名的姓名和成绩及出生日期？',quote)).toBeUndefined();
  expect(quotedTableReply('上表第二名的姓名和成绩？',quote+'\n\n'+quote)).toBeUndefined();
});
it('reads tied ranks only with an unambiguous ordinal',()=>{
  const quote='UI row\t名次\t选手\t成绩\n1\t2\t甲\t4.20\n2\t2\t乙\t4.20';
  expect(quotedTableReply('上表第二名的姓名和成绩',quote)).toBeUndefined();
  expect(quotedTableReply('上表第二行的姓名和成绩',quote)).toBe('乙，4.20。');
});
it('formats only the requested glossary definition',()=>{
  expect(bilingualCardTerm("请把 God's Number 写成一行双语词卡，英文名、中文名和一句释义。")).toBe("God's Number");
  expect(bilingualCardTerm('把 AoX 和 Mo3 写成一行双语词卡，英文名、中文名和释义。')).toBeUndefined();
  expect(bilingualCardTerm('把 AoX 写成一行，英文名、中文名、释义和历史。')).toBeUndefined();
});
it('keeps supported profile-link presentation while preserving additional lookup requirements',()=>{
  const base='比较杜昱方与杜宇生在2025年的三阶平均，谁的最快平均好，快几秒？各有几轮有效成绩？';
  expect(isPerformanceRequest(base+'请让表格里的姓名可以直接打开主页。',[])).toBe(true);
  expect(isPerformanceRequest(base+'请给出两人的冠军次数。',[])).toBe(false);
});

it('uses the chosen complete reply at the worker gate and ignores incomplete quotes', async()=>{
  const {canReadPublicResult}=await import('../src/utils/site_assistant.js');
  const selectedText=assistantAnswerText(ranking,'https://cuberoot.me');
  const input={question:'上表第二名的姓名和成绩',history:[],references:[
    {messageId:'old',messageVersion:1,role:'assistant' as const,sourceStatus:'complete' as const,selectedText}]};
  expect(canReadPublicResult(input)).toBe(true);
  expect(canReadPublicResult({...input,references:[{...input.references[0],sourceStatus:'partial'}]})).toBe(false);
});

it('keeps supplied row order distinct from placement and checks scope', async()=>{
  const {transcribeRanking}=await import('../src/utils/site_assistant_quoted_table.js');
  const task='2020年末美国三阶平均（名次、选手、成绩秒）：2、乙、6.03；1、甲、5.92。按原顺序整理成表，不要按名次重排。';
  const table=transcribeRanking(task);
  expect(table?.rows).toEqual([['2','乙','6.03'],['1','甲','5.92']]);
  const content=assistantAnswerHistory({answer:'',sources:[],artifacts:[table!]},'https://cuberoot.me');
  expect(quotedTableReply('2020年末这张三阶表我只取实际亚军。请给姓名和用时。',content)).toBe('乙，6.03 秒。');
  expect(quotedTableReply('刚才那份美国三阶平均表，念一下显示的第二行的名字和秒数。',content)).toBe('甲，5.92 秒。');
  expect(quotedTableReply('从上面2022年的表中摘出实际亚军：谁，成绩多少？',content)).toBeUndefined();
  expect(transcribeRanking(task+'另外给我现世界纪录。')).toBeUndefined();
});

it('resolves a comparison only when the selected identity and requested metrics are established',()=>{
  const history=[{role:'assistant' as const,content:'选定的选手\nReferenced destinations:\n甲 (/wca/persons/2019WANY36)'}];
  const q='换成对照表吧：杜宇生在前，我选的他在后。取2024年三阶各自最快一轮平均，列有效轮数和秒差。';
  expect(isPerformanceRequest(q,history)).toBe(true);
  expect(isPerformanceRequest(q+'也列出所有比赛名称。',history)).toBe(false);
  expect(isPerformanceRequest(q,[])).toBe(false);
});

it('keeps the confirmed homophone as the second operand even if the other person has the only result',async()=>{
  const {performanceAnswer}=await import('../src/utils/site_assistant_performance.js');
  const selected='2025WANY02', opponent='2015DUYU01';
  const history=[{role:'assistant' as const,content:'选定的选手\nReferenced destinations:\n王译衡 (/wca/persons/'+selected+')'}];
  const result=await performanceAnswer('换成对照表吧：杜宇生在前，我选的他在后。取2023年三阶各自最快一轮平均，列有效轮数和秒差。',
    history,'2026-12-07',async subject=>{
      expect(['杜宇生',selected]).toContain(subject);
      return [{name:subject===selected?'王译衡':'杜宇生',wcaId:subject===selected?selected:opponent,country:'CN',match:'id'}];
    },async <T>(_sql:string,values?:unknown[])=>{
      expect(values).toEqual([opponent,selected,'2023-01-01','2024-01-01']);
      return [{id:opponent,best:623,rounds:2}] as T[];
    });
  expect(result?.artifacts?.[0]).toMatchObject({links:['/wca/persons/'+opponent,'/wca/persons/'+selected],rows:[['杜宇生','6.23','2'],['王译衡','—','0']]});
  expect(result?.answer).toContain('不足以比较');
});

it('accepts the completed phonetic directory while its snapshot is still loading',async()=>{
  const {resolveDirectoryPeople}=await import('../src/utils/site_assistant_people.js');
  const candidates=[{name:'乙',wcaId:'2019WANY36',country:'CN',match:'pinyin' as const}];
  expect(await resolveDirectoryPeople(()=>new Promise(()=>{}),async()=>candidates)).toEqual(candidates);
  expect(await resolveDirectoryPeople(async()=>candidates,async()=>{throw Error('incomplete spelling search')})).toEqual(candidates);
});
