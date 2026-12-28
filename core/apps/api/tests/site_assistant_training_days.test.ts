import {singleDrill,drillAnswer,drillFallback} from '../src/utils/site_assistant_drill.js';
import {expect,it} from 'vitest';
import {quantityProjection} from '../src/utils/site_assistant_quantity_projection.js';
import {unknownPracticeDuration} from '../src/utils/site_assistant_inference.js';

it('keeps zero rest possible when only total time is known',()=>{
  for(const total of ['25分钟','2.5小时','120秒']){
    expect(unknownPracticeDuration('训练用时一共是'+total+'，但没说休息多久，可以精确算出实际拧魔方的时间吗？')?.answer)
      .toContain('最多为'+total);
  }
  expect(unknownPracticeDuration('我练习了45分钟，休息了5分钟，实际练习时间是多少？')).toBeUndefined();
  expect(unknownPracticeDuration('练习时间共45分钟，没说休息多久，能确定实际练习时间吗？再给我个计划。')).toBeUndefined();
});

it('compares a named day to the original ledger, independent of the previous view',()=>{
  for(const unit of ['分钟','次','把']){
    const days=[`周三练习了23${unit}，周四练习了21${unit}，两天加起来多少${unit}？`,`周五又练了76${unit}，三天合计多少${unit}？`];
    for(const prefix of ['统计一下这三天','这三天合起来','这段时间','之前三天','前三天','这三个训练日']){
      const mean=[...days,prefix+'平均一天训练了多少'+unit+'？'];
      expect(quantityProjection(mean)?.value).toBe('40 '+unit+'。');
      for(const ref of ['三个训练日','3个练习日','几日','段时间','三天']){
        const diff=(date:string,op:string)=>quantityProjection([...mean,'周'+date+'比这'+ref+'的每天的平均值'+op+'练了多少'+unit+'？']);
        expect(diff('五','多')?.value).toBe('36 '+unit+'。');
        expect(diff('四','少')?.value).toBe('19 '+unit+'。');
        expect(diff('六','多')).toBeUndefined();
      }
      expect(quantityProjection([...mean,'周五比这两个训练日的日均多练多少'+unit+'？'])).toBeUndefined();
      expect(quantityProjection([...mean,'周五比这三个训练日的日均多练多少小时？'])).toBeUndefined();
    }
  }
});

it('retains the corrected measurements across range and median views',()=>{
  for(const range of ['重新核对后','完成修正后','本次调整后','按最新记录','修正之后']){
    const turns=['我在计时器里看到27秒、31秒、33秒，中间那档成绩是多少秒？',
      '将33秒这条修改为44秒，三次平均用时是多少秒？',range+'，这组记录的极差值有几秒？'];
    expect(quantityProjection(turns)?.value).toBe('17 秒。');
    for(const variant of ['重新记录的','按新数据计算，','修正之后，','调整过的','本次修正后的']){
      expect(quantityProjection([...turns,variant+'三条计时的中位数是多少秒？'])?.value).toBe('31 秒。');
    }
    expect(quantityProjection([...turns,'重新记录的四条计时的中位数是多少秒？'])).toBeUndefined();
    expect(quantityProjection([...turns,'按最新记录，先去掉最快再求平均用时是多少秒？'])).toBeUndefined();
  }
});

it('distinguishes membership from the converse and declines extra conditions',async()=>{
  const {membershipInference}=await import('../src/utils/site_assistant_inference.js');
  expect(membershipInference('已知所有学员都通过测验，小贝是学员，能推出小贝也通过测验吗？')?.state.forward).toBe(true);
  expect(membershipInference('所有学员都通过测验，小贝通过测验，能推出小贝是学员吗？')?.state.forward).toBe(false);
  expect(membershipInference('所有学员都通过测验，小贝通过测验，能推出小安是学员吗？')).toBeUndefined();
  expect(membershipInference('只有学员能通过测验，小贝通过测验，能推出小贝是学员吗？')).toBeUndefined();
});

it('keeps a single beat-count exercise in one unit',()=>{
  const drill=singleDrill('我想练习控制转速，每天只有12分钟，给一条能立即照做的练法，只用一句话。')!;
  const answer=drillFallback(drill)!;
  expect(answer).toContain('每拍');
  expect(drillAnswer(answer,12,drill.skill)).toBe(answer);
  for(const draft of ['倒序抄写打乱后每拍复原，记录漏拍次数。','按打乱每拍复原，记录失拍次数和时长的平均值。']){
    expect(drillAnswer(draft,12,drill.skill)).toBeUndefined();
  }
});

it('preserves group size and completed rounds across a reminder about a fixed goal',()=>{
  const start=['今天训练12轮，每轮做10把，一共多少把？','到休息时练完了4轮，共练了多少把？'];
  const cost='如果每把耗时30秒，练完剩下的需几分钟？';
  for(const plan of ['要完成今天的总量','按前面定下的目标','按照原先的训练计划','对照一开始制定的总目标','根据之前的安排']){
    const rows=[...start,plan+'，剩下多少把？'];
    expect(quantityProjection(rows)?.value).toBe('80 把。');
    expect(quantityProjection([...rows,cost])?.value).toBe('40 分钟。');
  }
  for(const q of ['按新的计划，剩下多少把？','按20轮的目标，剩下多少把？','按原定总量，剩下多少次？']){
    expect(quantityProjection([...start,q,cost])).toBeUndefined();
  }
});

it('distinguishes a single layer from the hand doing the drill',()=>{
  for(const skill of ['单手转动','左手指法','右手指法']){
    const drill=singleDrill('我想改善'+skill+'，今天能练10分钟，给一条能立即照做的练法，只用一句话。')!;
    expect(drillAnswer('一次只拨动一个单层，记录连带转动的次数。',10,skill)).toBeUndefined();
    const answer=drillFallback(drill)!;
    expect(answer).toContain(skill==='单手转动'?'同一只手':skill.slice(0,2));
    expect(drillAnswer(answer,10,skill)).toBe(answer);
  }
});

it('checks recall against the original position rather than inferring memory from pauses',()=>{
  const drill=singleDrill('我想改善盲拧记忆，课后可用11分钟，给一条能立即照做的练法，只用一句话。')!;
  expect(drillAnswer('闭眼复原后比较平均停顿，停顿减少说明记忆更连贯。',11,drill.skill)).toBeUndefined();
  const answer=drillFallback(drill)!;
  expect(answer).toContain('原局面');
  expect(drillAnswer(answer,11,drill.skill)).toBe(answer);
});

it('distinguishes a solved starting state from a physically impossible invariant',()=>{
  const drill=singleDrill('我想练习左手指法，今天能练8分钟，给一条能立即照做的练法，只用一句话。')!;
  expect(drillAnswer('把魔方保持为已复原状态，只用左手轮流拨动同一层。',8,drill.skill)).toBeUndefined();
  const good='从复原状态开始，用左手转动顶层后反向拨回，检查是否复原。';
  expect(drillAnswer(good,8,drill.skill)).toBe(good);
  expect(drillFallback(drill)).toContain('反向拨回');
});
