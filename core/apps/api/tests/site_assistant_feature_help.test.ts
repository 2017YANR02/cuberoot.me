import { watchScenario, type WatchCheckpoint } from '../src/utils/site_assistant_feature_scenarios.js';
import { describe, expect, it } from 'vitest';
import { assistantAnswerHistory } from '@cuberoot/shared/site-assistant';
import { featureHelp } from '../src/utils/site_assistant_feature_help';

describe('documented feature support', () => {
  it('resolves a follow-up only against the last displayed feature', () => {
    const question = '抽奖导入已有名单时能追加吗？';
    const answer = featureHelp(question, [])!;
    expect(answer.answer).toContain('预览');
    const history = [
      {role: 'user', content: question},
      {role: 'assistant', content: assistantAnswerHistory(answer, 'https://cuberoot.me')},
    ];
    expect(featureHelp('那换电脑后名单会同步吗？', history)?.answer).toContain('不会通过账号自动同步');
    expect(featureHelp('那换电脑后名单会同步吗？', [...history, {role: 'assistant', content:'话题已切换'}])).toBeUndefined();
  });

  it('keeps separate effect and condition together', () => {
    const result = featureHelp('站内会议取消预约后，原来上课的人会被踢出吗？', []);
    expect(result?.answer).toContain('停止签发');
    expect(result?.answer).toContain('不会被强制踢出');
  });

  it.each([
    '请打开站内预约会议', '预测训练统计怎么分组？顺便告诉我最近哪场比赛可以报名？',
    '四阶纪录现在是多少？', '帮我取消站内会议', '腾讯会议的日程也能这样预约吗？',
    '抽奖能生成 PDF 海报吗？', '站内会议标题的上限是多少？另外能用来代收学费吗？',
  ])('defers unsupported facts, actions and independent questions: %s', q => {
    expect(featureHelp(q, [])).toBeUndefined();
  });
});

describe('feature-specific answers outside the training catalog', () => {
  it.each([
    ['拍照查公式找不到共同解，能不能直接挑个候选？', '每个候选', 'cube-photo-lookup'],
    ['拍照查公式时顶面已经完成，如果角还没归位呢？', 'CMLL', 'cube-photo-lookup'],
    ['分组获奖解析上游失败，会影响原先保存的结果吗？', '保留旧快照', 'competition-group-awards'],
    ['根号兽可以做舞步时一共要多少 XP？', '270 XP', 'pet-experience'],
    ['音乐播放器刷新之后还会记住音量吗？', '音量', 'music-player-tracker'],
    ['音乐曲库上传到一半中断能接上吗？', '不支持断点续传', 'music-player-tracker'],
  ])('answers %s from the corresponding product source', (q, fact, doc) => {
    const result = featureHelp(q, []);
    expect(result?.answer).toContain(fact);
    expect(result?.sources[0].href).toContain(doc);
  });

  it.each([
    '带我去拍照查公式', '分组获奖的冠军是谁？', '帮我下架音乐曲库的歌',
    '音乐播放器刷新时怎么让 Spotify 换设备？',
    '分组获奖多久刷新？另外告诉我下周的天气？',
  ])('defers actions and unsupported details: %s', q => {
    expect(featureHelp(q, [])).toBeUndefined();
  });
});

describe('training statistics and the published catalog', () => {
  it('identifies the product even when a question mentions generating or refreshing', async () => {
    const { requestedAssistantEvidence } = await import('../src/utils/site_assistant');
    for (const q of ['三盲打乱列表的训练统计会把生成的十条都算十次完成吗？', '训练统计在同一个浏览器开两个标签页，记录要刷新才能更新吗？']) {
      expect(requestedAssistantEvidence(q)).not.toBe('statistics_metadata');
      expect(featureHelp(q, [])?.sources[0].href).toContain('training-statistics.md');
    }
    expect(requestedAssistantEvidence('训练统计和公开榜单的更新成本分别是多少？')).toBe('statistics_metadata');
  });
});

describe('permissions and durable data support', () => {
  function exchange(q: string, history: {role: string; content: string}[]) {
    const answer = featureHelp(q, history);
    expect(answer?.sources[0].read).toBe(true);
    history.push({role:'user', content:q}, {role:'assistant', content:assistantAnswerHistory(answer!, 'https://cuberoot.me')});
    return answer!.answer;
  }
  it('changes a permission condition across turns', () => {
    const history: {role:string;content:string}[] = [];
    expect(exchange('共享表格是受限的，移除这个成员后他还能读吗？', history)).toContain('不能再读取');
    expect(exchange('那改为任何人可查看，他不是成员还能看吗？', history)).toContain('此人可读表');
    expect(exchange('再把通用访问切回受限呢？', history)).toContain('不能再读取');
  });
  it('tracks order reversals and does not name a winner with an unknown order', () => {
    const history: {role:string;content:string}[] = [];
    exchange('计时器云备份先传电脑然后传手机，最后是哪份？', history);
    expect(exchange('反过来上传呢？',history)).toContain('是电脑的整份');
    expect(exchange('再颠倒一次顺序呢？',history)).toContain('是手机的整份');
    expect(exchange('不知道最后写入谁在后面呢？',history)).toContain('不能确定');
  });
  it('distinguishes a duplicate from another solve with the same time', () => {
    const result = featureHelp('手表离线成绩补传，是同样的时间就只算一次吗？', []);
    expect(result?.answer).toContain('不同 ID 也各算一把');
  });
  it('keeps unrelated navigation and account data requests out of how-to answers', () => {
    const history: {role:string;content:string}[] = [];
    exchange('计时器云备份怎么恢复？',history);
    expect(featureHelp('世界纪录的更新时间是什么时候？',history)).toBeUndefined();
    expect(featureHelp('打开共享表格',history)).toBeUndefined();
    expect(featureHelp('我的云备份有多少条？',history)).toBeUndefined();
    expect(featureHelp('网页计时器连多颗魔方，手机一屏放不下怎么办？', [])?.answer).toContain('横向滚动');
  });
});

describe('ordered product scenarios', () => {
  function conversation(questions: string[]) {
    const history: {role:string; content:string}[] = [];
    return questions.map(q => {
      const result = featureHelp(q, history);
      history.push({role:'user',content:q}, {role:'assistant',content:result ? assistantAnswerHistory(result,'https://cuberoot.me') : ''});
      return result?.answer;
    });
  }
  it('retains a personal grant when the public one is withdrawn, then applies its removal', () => {
    const result = conversation(['协作表格公开可查看，给教练单独邀请为编辑。只关公开链接还能编辑吗？',
      '然后把他从成员中移除，旧链接现在还能看吗？','改成任何人可评论，能写数值吗？']);
    expect(result[0]).toContain('有效角色是编辑者');
    expect(result[1]).toContain('不能再读取');
    expect(result[2]).toContain('不能填写');
  });
  it('counts independent identities and repeated deletion only once', () => {
    const result = conversation(['手表补传三条同时间不同ID的成绩，一共有几条？',
      '删除甲再重传，合计几把？','如果再删除甲又重传，还是几条？']);
    expect(result.map(answer => answer?.match(/共有 (\d+) 把/)?.[1])).toEqual(['3','2','2']);
  });
  it('does not count a failed upload as the winner', () => {
    const result = conversation(['计时器云备份平板先上传成功，手机后上传失败，哪份保存了？',
      '手机重试并成功，现在哪份？']);
    expect(result[0]).toContain('是平板的整份');
    expect(result[1]).toContain('是手机的整份');
  });
});

describe('support examples after changing one condition', () => {
  function replay(questions: string[]) {
    const history: {role: string; content: string}[] = [];
    return questions.map(content => {
      const answer = featureHelp(content, history);
      history.push({ role: 'user', content }, { role: 'assistant', content: answer ? assistantAnswerHistory(answer, 'https://cuberoot.me') : '' });
      return answer?.answer;
    });
  }
  it('keeps receipts and later unrelated arrivals when correcting a deletion', () => {
    const replies = replay(['手表回传的 ID 为 P27、F31，耗时一样。剩几个编号？', '删除 P27，随后收到新号 D84。剩哪几个编号？',
      '改为删除 F31，重传 P27 和 F31 后留下哪些编号？']);
    expect(replies[1]).toContain('F31、D84');
    expect(replies[2]?.split('。')[0].match(/[A-Z]\d+/g)?.sort()).toEqual(['D84','P27']);
  });
  it('attaches failure to a device across a reversal and preserves the cloud on total failure', () => {
    const replies = replay(['计时器云备份，A机先上传成功，B机后上传失败。最后是哪台？',
      '交换顺序，但两边的成功情况不变，哪台？','然后两端都失败，云里还是谁？']);
    for (const reply of replies) expect(reply).toContain('是A机的整份');
  });
  it('changes the link role without reinstating an invitation', () => {
    const result = replay(['共享表格把成员从名单划掉，外链可编辑。现在有权限吗？',
      '外链改成可以留言，能改格子吗？', '最后关闭外链，旧地址还能读吗？']);
    expect(result[0]).toContain('有效角色是编辑者');
    expect(result[1]).toContain('不能填写');
    expect(result[2]).toContain('不能再读取');
  });
  it('uses the written order even when the last writer is mentioned first', () => {
    const replies = replay(['计时器云备份，电脑在后、手机在前，两台都成功。哪台的？',
      '前后换一下，只有第一笔成功，第二笔失败，剩哪端？',
      '次序照旧，成败互换，云上是谁？']);
    expect(replies[0]).toContain('是电脑的整份');
    expect(replies[1]).toContain('是电脑的整份');
    expect(replies[2]).toContain('是手机的整份');
  });
  it('commits an initially failed ID only on successful retry', () => {
    const replies = replay(['手表离线成绩 COPPER 和 TIN 耗时一致，成功接收 COPPER，TIN 入库失败，库里是谁？',
      '重试 TIN 并提交成功，名单呢？','删除 COPPER 再补传 COPPER，现在剩哪个编号？']);
    expect(replies[0]).toContain('现存编号为 COPPER。');
    expect(replies[1]).toContain('现存编号为 COPPER、TIN。');
    expect(replies[2]).toContain('现存编号为 TIN。');
  });
  it('keeps the administrator scope when a visitor asks whether the link allows writing', () => {
    const answers = replay(['共享表格外链仅管理员可用，角色为编辑。普通账号没有个人授权。',
      '打开这个链接能写吗？', '把管理员链接降为只读，普通账号能读吗？']);
    expect(answers[1]).toContain('不能再读取');
    expect(answers[2]).toContain('不能再读取');
  });
  it('keeps failed writes pending until the retry succeeds', () => {
    const answers = replay(['手表返传同耗时的 D71 和 U52，写入两笔都失败。库里有谁？',
      'D71 重试成功，U52 仍未提交。哪条在库里？', '库里那条删掉，失败的那个再试一次并入库成功，最终谁留下？']);
    expect(answers[0]).toContain('共有 0 把');
    expect(answers[1]).toContain('现存编号为 D71。');
    expect(answers[2]).toContain('现存编号为 U52。');
  });
  it('applies each retry outcome to the pending record independently of elapsed time', () => {
    const answers = replay(['手表成绩编号 SUN7 和 SUN8 相同耗时，SUN7 入库成功，SUN8 事务回滚。库里有谁？',
      '没进库的那条重试还是失败。库里有谁？', '删除 SUN7，没进库的那条重试成功。现在剩谁？']);
    expect(answers.map(a => a?.split('。')[0])).toEqual([
      '现存编号为 SUN7', '现存编号为 SUN7', '现存编号为 SUN8',
    ]);
  });
  it('reading a link role does not change it or restore a revoked member grant', () => {
    const answers = replay(['共享表格通用链接可编辑，另有个人评论授权。她能改吗？',
      '撤销个人邀请，链接退回只读。谁给了她现在的权限？', '链接现在能编辑吗？']);
    for (const answer of answers.slice(1)) {
      expect(answer).toContain('通用链接仍授予查看权');
      expect(answer).not.toContain('单独的评论授权');
    }
  });
  it('swapping the failing device preserves the write order', () => {
    const answers = replay(['计时器云备份手机先上传失败，平板后上传成功。云上是谁？',
      '两台反着排，哪份留下？', '失败方换为平板。云端哪份？', '这回谁都没成功写入，云端是谁的？']);
    expect(answers.map(a => a?.match(/是(.+?)的整份/)?.[1])).toEqual(['平板','平板','手机','手机']);
  });
  it('keeps retry outcomes separate from questions about the failed IDs', () => {
    const answers = replay(['手表离线成绩 P61 成功、P62 入库失败。失败号有哪些？',
      '新号 P63 入库失败，P62 没重试。本轮新增和待重试呢？',
      'P63 重试失败，随后又一次提交成功；已删除 P61 后它的旧包再发。当前编号和本轮新增呢？']);
    expect(answers[0]).toContain('本轮新增 1 把。尚待重试的编号为 P62。');
    expect(answers[1]).toContain('本轮新增 0 把。尚待重试的编号为 P62、P63。');
    expect(answers[2]).toContain('现存编号为 P63。');
    expect(answers[2]).toContain('本轮新增 1 把。尚待重试的编号为 P62。');
  });
  it('applies a positional failure to the reversed order, then moves it to the opposite writer', () => {
    for (const [first, last] of [['手机','平板'], ['平板','手机']]) {
      const answers = replay([`计时器云备份，${first}先写入成功，${last}后写入成功。云端留谁？`,
        '两台前后对调，后者失败，云端谁留下？', '把两端的成败互换，现在哪份保留？']);
      expect(answers.map(a => a?.match(/是(.+?)的整份/)?.[1])).toEqual([last,last,first]);
    }
  });
  it('retains inverted outcomes when the same question also reaffirms a device position', () => {
    const [, answer] = replay([
      '计时器云备份，电脑先写入成功，手机后写入失败。恢复用哪份？',
      '只把成败反过来，电脑仍在前。最后是谁的？',
    ]);
    expect(answer).toContain('是手机的整份快照');
    expect(answer).toContain('电脑失败在先，手机成功在后');
  });
  it('applies a partial retry to the chosen identities and keeps deleted receipts', () => {
    const ids = ['J81','J82','J83'];
    for (const deleted of ids) {
      const failed = ids.filter(id => id !== deleted);
      for (const retried of failed) {
        const waiting = failed.find(id => id !== retried);
        const answers = replay([
          `手表成绩 ${ids.join('、')} 同耗时，只有 ${deleted} 成功，其余两把都没入库。请列三栏。`,
          `手机删除 ${deleted}，再次收到 ${deleted}。只重试 ${retried}，成功了。现在三项呢？`,
        ]);
        expect(answers[0]).toContain('现存编号为 ' + deleted + '。');
        expect(answers[1]).toContain('现存编号为 ' + retried + '。');
        expect(answers[1]).toContain('本轮新增 1 把。尚待重试的编号为 ' + waiting + '。');
      }
    }
  });
  it('retains the full batch when a two-ID subset succeeds', () => {
    const answers = replay(['苹果手表收到 K61、K62、K63，只有 K62、K63 成功，其余那条回滚。报告三项。']);
    expect(answers[0]).toContain('现存编号为 K62、K63。');
    expect(answers[0]).toContain('本轮新增 2 把。尚待重试的编号为 K61。');
  });
  it('resumes unconfirmed writes while retaining deleted receipts outside the history window', () => {
    let previous: WatchCheckpoint['previous'];
    const history: {role: string; content: string}[] = [];
    function turn(q: string) {
      const checkpoint: WatchCheckpoint = {previous};
      const r = featureHelp(q, history.slice(-2), checkpoint);
      previous = checkpoint.next;
      history.push({role:'user', content:q}, {role:'assistant', content:r ? assistantAnswerHistory(r,'https://cuberoot.me') : ''});
      return r?.answer ?? '';
    }
    turn('手表成绩的 F81 已入库，F82 和 F83 入库失败。三栏呢？');
    turn('删除 F81，旧 F81 也重新送达。现存编号呢？');
    expect(turn('只重试 F82 和 F83，结果待确认。报三项。')).toContain('本轮新增 0 把');
    expect(turn('刚收到消息，成功了。现在三栏呢？')).toContain('请说明哪个编号');
    const partial = turn('第二笔已经入库，前一笔还在等。跟上轮比三栏有什么变化？');
    expect(partial).toContain('现存名单加入 F83');
    expect(partial).toContain('待重试名单移出 F83');
    expect(partial).toContain('待确认名单移出 F83');
    expect(partial).toContain('新增数从 0 把变为 1 把');
    expect(partial).toContain('结果待确认的编号为 F82');
    expect(turn('再核对第二笔：成功。现在三栏呢？')).toContain('结果待确认的编号为 F82');
    expect(turn('第三笔成功了。现在三栏呢？')).toContain('核对这次发出的编号及顺序');
    const resolved = turn('这次 F82 失败。现存编号呢？');
    expect(resolved).toContain('现存编号为 F83。');
    expect(resolved).toContain('本轮新增 0 把。尚待重试的编号为 F82');
    expect(turn('又收到 F81 的旧包，三栏里哪一项变了？')).toContain('这三项均未变化');
    expect(turn('我只重试 F82。三栏呢？')).toContain('结果待确认的编号为 F82');
    expect(turn('确认成功。现在的三栏呢？')).toContain('本轮新增 1 把。目前没有待重试的编号');
    const replayed = turn('删除 F82 后收到旧 F82。只讲这轮的变化和新增的前后值。');
    expect(replayed).toContain('现存名单移出 F82');
    expect(replayed).toContain('新增数从 1 把变为 0 把');
    expect(replayed).not.toContain('现存编号为');
    const start = turn('重试 F84 和 F85，结果待确认。接下来只讲变动。');
    expect(start).toContain('待确认名单加入 F84、F85');
    const receipt = turn('第二张发出去的确认成功。');
    expect(receipt).toContain('待确认名单移出 F85');
    expect(receipt).not.toContain('结果待确认的编号为');
    const full = turn('F84 也确认成功。恢复完整四栏。');
    expect(full).toContain('现存编号为 F83、F85、F84');
    expect(full).toContain('目前没有等待确认的编号');
    const duplicate = turn('F85 的旧包又到了。只讲变化。');
    expect(duplicate).toContain('三个名单都没有编号进出');
    expect(duplicate).toContain('新增数从 1 把变为 0 把');
    turn('R21 和 R22 初次入库失败。请列四栏。');
    turn('发送顺序是 R22、R21，尚无回音。现在四栏呢？');
    const firstReceipt = turn('第二个发的确认成功，另一笔还悬着。只讲变化。');
    expect(firstReceipt).toContain('待确认名单移出 R21');
    expect(firstReceipt).not.toContain('R22');
    expect(firstReceipt).toContain('新增数从 0 把变为 1 把');
    const lastReceipt = turn('排头那笔也收到失败回执。只报这轮差异。');
    expect(lastReceipt).toContain('待确认名单移出 R22');
    expect(lastReceipt).not.toContain('待重试名单移出');
  });
  it.each([['004', '007'], ['007', '004']])('keeps numeric labels distinct from measurements and dispatch order: %s, %s', (first, second) => {
    let previous: WatchCheckpoint['previous'];
    const history: {role: string; content: string}[] = [];
    function turn(q: string) {
      const checkpoint: WatchCheckpoint = {previous};
      const r = featureHelp(q, history.slice(-2), checkpoint);
      previous = checkpoint.next;
      if (!r) throw Error('missing watch response');
      history.push({role:'user',content:q},{role:'assistant',content:assistantAnswerHistory(r,'https://cuberoot.me')});
      return r.answer;
    }
    turn(`苹果手表离线的数字编号 ${first}、${second} 都发送成功。用时 8.72 秒。报四栏。`);
    expect(previous?.active).toEqual([]);
    expect(previous?.awaiting).toEqual([first,second]);
    expect(previous?.declared).toEqual([first,second]);
    turn('后发的确认成功。只讲这步变动和新增前后。');
    expect(previous?.active).toEqual([second]);
    expect(previous?.awaiting).toEqual([first]);
    const resolved = turn('先发的确认失败。只讲变动，哪张名单变空也说明。');
    expect(resolved).toContain('待确认名单现已为空');
    expect(previous?.pending).toEqual([first]);
    expect(previous?.lastAdded).toBe(0);
  });
  it.each([['0012', '12'], ['12', '0012']])('resolves a nameless receipt against its exact label %s', (first, second) => {
    let previous: WatchCheckpoint['previous'];
    const history: {role: string; content: string}[] = [];
    function ask(question: string) {
      const checkpoint: WatchCheckpoint = { previous };
      const response = featureHelp(question, history.slice(-2), checkpoint);
      if (!response) throw Error('Expected a watch answer');
      previous = checkpoint.next;
      history.push({role: 'user', content: question}, {role: 'assistant', content: assistantAnswerHistory(response, 'https://cuberoot.me')});
      return response.answer;
    }
    ask(`手表记录号分别为「${first}」和「${second}」，两笔都发送成功。耗时都是 12 秒。列四栏。`);
    expect(previous?.awaiting).toEqual([first, second]);
    expect(previous?.seen).toEqual([]);
    expect(ask('收到一张成功回执，没写编号。')).toContain('请说明哪个编号');
    expect(previous?.active).toEqual([]);
    const restored:WatchCheckpoint={};
    const restoredAnswer=featureHelp(second, history, restored);
    expect(restoredAnswer?.answer).toContain(second);
    expect(restored.next?.active).toEqual([second]);
    expect(restored.next?.awaiting).toEqual([first]);
    ask(second);
    expect(previous?.active).toEqual([second]);
    expect(previous?.awaiting).toEqual([first]);
    const changes = ask(`删除 ${second} 又收到了旧 ${second}。只报变动。`);
    expect(changes).toContain('现存名单移出 ' + second);
    expect(changes).toContain('新增数从 1 把变为 0 把');
    expect(previous?.awaiting).toEqual([first]);
  });
  it.each(['成功', '失败'])('keeps the %s receipt attached to its original dispatch', (outcome) => {
    const state = (q: string, prev?: WatchCheckpoint['previous']) => {
      const watch: WatchCheckpoint = {previous: prev};
      const answer = watchScenario(q, [], watch);
      expect(answer).toBeTruthy();
      return watch.next;
    };
    const initial = state('手表记录号 08、8 都已发送成功，等回执。请列四栏。');
    const anonymous = state(`一张写入${outcome}的回执到了，没显示编号。`, initial);
    expect(anonymous?.receiptCandidates).toEqual(['08', '8']);
    const later = state('又来一个新编号 008，只有发送成功的通知。四栏呢？', anonymous);
    expect(later?.receiptCandidates).toEqual(['08', '8']);
    const identity = outcome === '成功' ? '回的是先送出去的 08' : '回执上面是 08';
    const identified = state(identity + '。只讲变动。', later);
    expect(identified?.awaiting).toEqual(['8', '008']);
    expect(identified?.active).toEqual(outcome === '成功' ? ['08'] : []);
    expect(identified?.pending).toEqual(outcome === '失败' ? ['08'] : []);
    expect(identified?.receiptCandidates).toBeUndefined();
  });
  it('can recover the product after an empty reply but cannot inherit an unrelated request', () => {
    const history = [{role:'user',content:'手表回传两条不同 ID 的成绩。'}, {role:'assistant', content:''}];
    expect(featureHelp('重传同号会重复吗？',history)?.answer).toContain('不会重复记账');
    expect(featureHelp('今年三阶世界排名呢？',history)).toBeUndefined();
  });
});

describe('training, workspace and shop guides', () => {
  it.each([
    ['双底 ZBLL 的全库有多少个有序配对？', '243,049'],
    ['十字随机难度用完预算，是否能证明不存在？', '只有证明组合为空'],
    ['排期甘特图复制以后还用原表的编号吗？', '新 ID'],
    ['站内周边店的报价会因换收货地址而失效吗？', '原报价失效'],
  ])('answers documented behaviour for %s', (question, fact) => {
    expect(featureHelp(question, [])?.answer).toContain(fact);
  });

  it.each([
    '替我复制工作台总排期到下周',
    '周边商店替我提交订单并前往支付页',
    '周边商店这个图案现在库存还剩多少？',
  ])('leaves actions and live account data to the regular route: %s', question => {
    expect(featureHelp(question, [])).toBeUndefined();
  });

  it('keeps local cache questions out of the maintenance route', async () => {
    const { requestedAssistantEvidence } = await import('../src/utils/site_assistant.js');
    for (const question of ['双底 ZBLL 清理本站浏览器数据以后，原先的离线包还在吗？', '双底 ZBLL 打乱是每次现求解还是离线查题库？']) {
      expect(requestedAssistantEvidence(question)).not.toBe('statistics_metadata');
      expect(featureHelp(question, [])?.answer).toContain('重新缓存');
    }
    expect(requestedAssistantEvidence('双底 ZBLL 离线包的生成耗时是多少？')).toBe('statistics_metadata');
  });
});
