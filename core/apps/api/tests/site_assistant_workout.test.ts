import { describe, expect, it } from 'vitest';
import { workoutAnswer } from '../src/utils/site_assistant_workout.js';

describe('user-supplied training calculations', () => {
  const initial = '训练五把是10、8、9、12、11秒。求 Ao5？';
  const history = [{role:'user',content:initial},{role:'assistant',content:'上条回答可能抄错为 90 秒。'}];
  it('edits the actual input attempt before discarding extremes', () => {
    expect(workoutAnswer('第3把改成20秒，Ao5是多少？',history)).toContain('11.00 秒');
  });
  it('keeps the specified number format and never trims a moves mean', () => {
    expect(workoutAnswer('最少步成绩为10、20、33步。三次平均多少？',[])).toContain('21.00 步');
  });
  it('rounds the exact quotient and distinguishes a missing move from an extra move', () => {
    const first = '记录201步，计时200秒，TPS是多少？';
    expect(workoutAnswer(first,[])).toBe('1.01 步/秒。');
    expect(workoutAnswer('多记了1步，TPS是多少？',[{role:'user',content:first}])).toBe('1.00 步/秒。');
  });
  it('keeps tied times and the supplied results column together', () => {
    expect(workoutAnswer('按单次/平均：二阶 2/4；金字塔 2/6。单次最快的是哪个项目？',[])).toBe('二阶、金字塔，2.00 秒。');
  });
  it('preserves equal attempts at an inclusive threshold', () => {
    const first='三把是7、8、8秒，低于8秒有多少把？';
    expect(workoutAnswer(first,[])).toBe('1 把。');
    expect(workoutAnswer('不超过8秒有几把？',[{role:'user',content:first}])).toBe('3 把。');
  });
  it.each(['第2把改成20秒，第4把改成7秒，Ao5是多少？','成绩是10、11、12、13、14秒，如果每把快1秒，Ao5是多少？','查今年官方成绩中低于4秒的有几把？','第2把改成DNF，Ao5是多少？','给出表格并解释过程'])('defers unsupported requests: %s',q=>{
    expect(workoutAnswer(q,history)).toBeUndefined();
  });
  it('does not reach past a change of subject',()=>{
    expect(workoutAnswer('第2把改成20秒，Ao5是多少？',[...history,{role:'user',content:'上周哪里办比赛？'}])).toBeUndefined();
  });
});

it('distinguishes place by time and row in entry order with unspaced names', () => {
  const q='训练表按录入顺序为小林11秒、阿青8秒、阿明9秒。若按耗时从短到长排，第二名是谁？';
  expect(workoutAnswer(q,[])).toBe('阿明');
  expect(workoutAnswer('原来的第二行是谁？',[{role:'user',content:q}])).toBe('阿青');
  expect(workoutAnswer(q.replace('从短到长','从慢到快'),[])).toBeUndefined();
  expect(workoutAnswer(q.replace('9秒','8秒'),[])).toBeUndefined();
});
