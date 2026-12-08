import { describe, expect, it } from 'vitest';
import { readScoreLines, ticketRequest } from '../src/utils/site_assistant_score_image.js';
import { scoreboardRequest } from '../src/utils/site_assistant_calculation.js';

describe('score sheets', () => {
  it('matches the named teams even when the image order changes', () => {
    const request=scoreboardRequest('附件里红队领先白队几分？只给数字。')!;
    expect(readScoreLines(['Final scores','WHITE 13','RED 8'],request)).toBe('-5');
    expect(readScoreLines(['Final scores','WHITE 8','RED 8'],request)).toBe('0');
    expect(readScoreLines(['Final scores','RED 10','RED 8'],request)).toBeUndefined();
    expect(readScoreLines(['Final scores','RED 10 8','WHITE 8'],request)).toBeUndefined();
  });
  it('reports all equal fastest times and refuses partially legible sheets', () => {
    const request=ticketRequest('看这张两行成绩图，最短成绩是哪一行？给名字和秒数。')!;
    const lines=['RESULTS','1 Ada 9.23 s','2 Kim 8.32 s','3 Eve 8.32 s'];
    expect(readScoreLines(lines,request)).toBe('第2行 Kim，8.32 秒；第3行 Eve，8.32 秒，并列最快。');
    expect(readScoreLines(lines,{row:1})).toBe('第1行 Ada，9.23 秒。');
    expect(readScoreLines([lines[0],lines[2]],request)).toBeUndefined();
    expect(readScoreLines([...lines,'4 Jo ??? s'],request)).toBeUndefined();
    expect(ticketRequest('看成绩表，最快成绩是哪一行？给名字和秒数，再算平均。')).toBeUndefined();
  });
});
