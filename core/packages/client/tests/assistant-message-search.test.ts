import { describe, expect, it } from 'vitest';
import { findAssistantMessages } from '@/lib/assistant-message-search';

describe('loaded chat message search', () => {
  it('preserves the exact row and role for repeated matches in legacy turns', () => {
    const turns = [
      { createdAt: 1, question: 'Learn C++?', result: { answer: 'Practise **C++** here.', sources: [] } },
      { createdAt: 1, question: 'C++ again?' },
    ];
    const hits = findAssistantMessages(turns, 'c++');
    expect(hits.map(h => [h.index, h.role, h.match])).toEqual([
      [0, 'user', 'C++'], [0, 'assistant', 'C++'], [1, 'user', 'C++'],
    ]);
    expect(hits[1]).toMatchObject({ before: 'Practise ', after: ' here.' });
  });

  it('matches displayed link text across line breaks and excludes link destinations', () => {
    const turns = [{ question: '学习', result: { answer: '复习 [first\nstep](/private-route)', sources: [] } }];
    expect(findAssistantMessages(turns, 'first step')).toHaveLength(1);
    expect(findAssistantMessages(turns, 'private-route')).toEqual([]);
    expect(findAssistantMessages(turns, ' ')).toEqual([]);
  });
});

it('filters loaded messages by role, attachment and stable answer key with or without a search term',()=>{
  const result={answer:'三阶成绩',sources:[]};
  const turns=[{messageId:'plain',question:'三阶单次',result},{messageId:'photo',question:'这是什么？',imagesExpired:true,result}];
  expect(findAssistantMessages(turns,'三阶','user').map(h=>h.key)).toEqual(['plain']);
  expect(findAssistantMessages(turns,'','images').map(h=>h.key)).toEqual(['photo']);
  expect(findAssistantMessages(turns,'三阶','assistant')).toHaveLength(2);
  expect(findAssistantMessages(turns,'','saved',['photo'])).toMatchObject([{key:'photo',role:'assistant',index:1,after:'三阶成绩'}]);
  expect(findAssistantMessages(turns,'无关','saved',['plain'])).toEqual([]);
});
