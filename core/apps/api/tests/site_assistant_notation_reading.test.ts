import { describe, expect, it } from 'vitest';
import { notationReadingAnswer as read } from '../src/utils/site_assistant_notation_reading.js';

const first="甲式（晨练）为「r U2' R' U2 r'」，倒数第二手是什么？";
const second="乙式（复习）是 `R U' U' F2`。半转一共有多少个？只写数字。";
const history=(...questions:string[])=>questions.flatMap(content=>[{role:'user',content},{role:'assistant',content:'U U U U'}]);

describe('explicit move sequence reading',()=>{
  it('retains original move tokens, half-turn notation and letter case',()=>{
    expect(read(first,[])).toBe('U2');
    expect(read('甲式的第2至3手，首尾都算，只贴动作。',history(first))).toBe("U2' R'");
    expect(read('完全等于「r」的有几个？只给数字。',history(first))).toBe('1');
    expect(read('逆时针的四分之一转有几次？只给数字。',history(first))).toBe('2');
  });
  it('binds standalone titles, a signed comparison and an explicitly switched operand',()=>{
    const context=history(first,second);
    expect(read('晨练里倒数第一手是什么？',context)).toBe("r'");
    expect(read('乙式半转数减甲式半转数，给我差值，只回数字。',context)).toBe('-1');
    expect(read('乙式里完全等于「U\'」的是第几步？只给编号。',context)).toBe('2,3');
    expect(read('回到甲式，倒数第三个动作是什么？',context)).toBe("R'");
  });
  it('reads a declaration from the visitor even if the assistant later quoted a different string',()=>{
    expect(read('倒数第二手是什么？',history("手顺是 `B D L'`。"))).toBe('D');
  });
  it.each([
    '丙式里倒数第2步是什么？只贴动作。',
    '甲式（复习）倒数第2步是什么？只贴动作。',
    '甲式从第2步到结尾，只贴动作。',
    '从倒数第2手到倒数第1手，只贴动作。',
    '把开头2手和末尾3手原样抄出来，只给动作。',
    '截取最后0步，只给手顺。',
    '截取最后200步，只给手顺。',
    '甲式开头3步适合怎么练？',
    '甲式：R U ? F。抄前2手，只贴动作。',
    '丙式：R U F。截取最后2手，只给动作。',
    '按半转个数，同时解释哪一个最省力，只给结果。',
    '甲式里倒数第22手是什么？只给动作。',
    '把甲式改为 `R U @ F`。有多少个半转？只给数字。',
  ])('defers ambiguous or unsupported requests: %s',q=>{
    expect(read(q,history(first,second))).toBeUndefined();
  });
  it('counts only inside the selected window and preserves rotations and wide turns', () => {
    expect(read('甲式前两步里有多少个半转？只给数字。', history(first, second))).toBe('1');
    const seq = "乙式：y r R2' U' L D2。开头3手原样抄出来。";
    expect(read(seq, [])).toBe("y r R2'");
    expect(read('结尾的三步里，顺时针90度有几个？只写数字。', history(seq))).toBe('1');
    expect(read('末尾的三步里，逆时针90度有几个？只写数字。', history(seq))).toBe('1');
  });

  it('resolves ordinal references in declaration order and endpoints against the whole source', () => {
    const a = "乙式：x F B' D U2。原样抄开头2手。";
    const b = '甲式：L2 M U R F。抄出第2步到倒数第2步，只给动作。';
    expect(read(b, history(a))).toBe('M U R');
    expect(read('回第一条，原样抄尾部2手。', history(a, b))).toBe('D U2');
    expect(read('第二条的开头2步原样给我。', history(a, b))).toBe('L2 M');
  });

  it('does not borrow stale moves across a topic switch',()=>{
    expect(read('倒数第二手是什么？',history(first,'我刚才报名了哪场比赛？'))).toBeUndefined();
  });
});
