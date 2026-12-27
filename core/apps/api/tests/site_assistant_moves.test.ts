import { describe, expect, it, vi } from 'vitest';
import { answerSiteQuestion } from '../src/utils/site_assistant.js';
import type { AssistantMessage } from '@cuberoot/shared/site-assistant';
import { assistantAnswerContext } from '../src/utils/site_assistant_context.js';
import { inverseMoveAnswer, formulaConversationRequest, formulaHistoryScope, suppliedFormulaRequest, requestsCubeMoveVerification, verifyAssistantCubeMoves } from '../src/utils/site_assistant_moves.js';
import { modelResponse } from './fixtures/site_assistant_model.js';

const signal = () => AbortSignal.timeout(5000);
const config = { key: 'fixture', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-flash' };
const tool = 'verify_cube_moves' as const;

describe('assistant verification of supplied 3×3 moves', () => {
  it('simulates both sequences from the same setup and gives independently playable links', async () => {
    const call = { tool, setup: 'F', algorithm: 'Rw Rw', comparison: 'r2′' };
    const question = '请比较起始局面 `F` 下，转法 `Rw Rw` 和 `r2′` 的最终状态是否相同。';
    expect(requestsCubeMoveVerification(question)).toBe(true);
    const result = await verifyAssistantCubeMoves(call, question, 'zh', signal());
    expect(result?.answer).toContain('最终状态相同');
    const links = result?.actions?.map(action => new URL(action.href, 'https://cuberoot.me'));
    expect(links?.map(url => [url.pathname, url.searchParams.get('setup'), url.searchParams.get('alg')])).toEqual([
      ['/sim', 'F', 'Rw Rw'], ['/sim', 'F', "r2'"],
    ]);
    expect(links?.every(url => url.searchParams.get('anchor') === 'start')).toBe(true);
  });

  it('distinguishes solving from a scramble, a different result, and whole-cube orientation', async () => {
    const inverse = await verifyAssistantCubeMoves({ tool, setup: 'R U', algorithm: "U' R'" },
      "Does U' R' solve the 3x3 from setup R U?", 'en', signal());
    expect(inverse?.answer).toContain('solves the cube');
    const unequal = await verifyAssistantCubeMoves({ tool, algorithm: 'R', comparison: 'U' },
      'Compare `R` and `U`: do these moves give the same final state?', 'en', signal());
    expect(unequal?.answer).toContain('different final states');
    const rotated = await verifyAssistantCubeMoves({ tool, algorithm: 'x' },
      'Does the algorithm `x` end in the solved state?', 'en', signal());
    expect(rotated?.answer).toContain('differs from the solved state');
  });

  it('rejects substituted, truncated, omitted, or unsupported sequences', async () => {
    expect(await verifyAssistantCubeMoves({ tool, algorithm: 'R' },
      'Does `R U` solve the 3x3?', 'en', signal())).toBeUndefined();
    expect(await verifyAssistantCubeMoves({ tool, algorithm: 'R' },
      'Does `R` solve after setup `U`?', 'en', signal())).toBeUndefined();
    expect(await verifyAssistantCubeMoves({ tool, algorithm: 'R' },
      'Does `R` solve after setup `(U)2`?', 'en', signal())).toBeUndefined();
    expect(await verifyAssistantCubeMoves({ tool, algorithm: 'R', comparison: 'R' },
      'Compare `R` with `(R U)2`: same state?', 'en', signal())).toBeUndefined();
    expect(await verifyAssistantCubeMoves({ tool, setup: 'R', algorithm: 'F', comparison: 'R' },
      'Compare `R` and `R` from setup `F`: same state?', 'en', signal())).toBeUndefined();
    expect(await verifyAssistantCubeMoves({ tool, algorithm: 'R' },
      'Does `R` solve the 5x5?', 'en', signal())).toBeUndefined();
  });

  it('verifies complete input at the normal assistant entry without a model rewrite', async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await answerSiteQuestion("Does `RR'` solve a 3x3 cube?", 'en', config, signal(), fetcher);
    expect(result.answer).toContain('solves the cube');
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('compares final-state equality from a shared starting setup without a source lookup', async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await answerSiteQuestion(
      "Use `D' F2` as the common 3x3 starting setup. Compare `U L L' U'` with `R2 R2` for final-state equality and give a playback link for each.",
      'en', config, signal(), fetcher);
    expect(result.answer).toContain('same final state');
    const links = result.actions?.map(action => new URL(action.href, 'https://cuberoot.me').searchParams);
    expect(links?.map(link=>[link.get('setup'),link.get('alg'),link.get('anchor')])).toEqual([
      ["D' F2","U L L' U'",'start'], ["D' F2",'R2 R2','start'],
    ]);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('does not expose verification for ordinary queries or let a model claim verification without running it', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => modelResponse({ answerKind: 'general', answer: 'Hello.' }));
    expect((await answerSiteQuestion('Give me a friendly greeting for a new teammate.', 'en', config, signal(), fetcher)).answer).toBe('Hello.');
    const wire = JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(wire.tools).not.toContainEqual(expect.objectContaining({ function: expect.objectContaining({ name: tool }) }));
    expect((await answerSiteQuestion('Can you verify whether `(U′ R)2` and `L` are equivalent?', 'en', config, signal(), fetcher)).answer)
      .toContain('different final states');
  });

  it('preserves the exact playback setup, moves and anchor after parsing natural-language requests', async () => {
    const fetcher = vi.fn<typeof fetch>();
    const compare = await answerSiteQuestion('起始局面为 `B2`。比较 `R U U′ R′` 和 `M M′` 的终态是否一致。给两条可以从同一局面播放的模拟器入口。','zh',config,signal(),fetcher);
    const inverse = await answerSiteQuestion("With setup `L2 D' R`, does `R' D L2` solve the 3x3 in its original orientation? Give me a simulator link that starts from this setup.",'en',config,signal(),fetcher);
    const unequal = await answerSiteQuestion('Compare `R U` and `U R` on a solved 3x3. Do the two algorithms produce the same final state? Let me open each in the simulator.','en',config,signal(),fetcher);
    const orientation = await answerSiteQuestion('从复原态做 `z2` 是否能回到原朝向的复原状态？使用固定朝向比较，不允许把整体转过的朝向视作相同。','zh',config,signal(),fetcher);
    expect(compare.answer).toContain('最终状态相同');
    expect(inverse.answer).toContain('solves the cube');
    expect(unequal.answer).toContain('different final states');
    expect(orientation.answer).toContain('方块相对中心仍是复原的');
    const links=[compare,inverse,unequal,orientation].flatMap(result=>result.actions ?? []).map(action=>new URL(action.href,'https://cuberoot.me'));
    expect(links.map(url=>[url.pathname,url.searchParams.get('puzzle'),url.searchParams.get('anchor'),url.searchParams.get('setup'),url.searchParams.get('alg')])).toEqual([
      ['/sim','3','start','B2',"R U U' R'"], ['/sim','3','start','B2',"M M'"],
      ['/sim','3','start',"L2 D' R","R' D L2"], ['/sim','3','start',null,'R U'],
      ['/sim','3','start',null,'U R'], ['/sim','3','start',null,'z2'],
    ]);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('keeps the supplied setup distinct from ordered natural-language turns', async () => {
    const fetcher = vi.fn<typeof fetch>();
    const compare = await answerSiteQuestion("我已经把三阶转到 F R2 了。继续做 S2 S2 和 B′ B，分别算一下最后的状态是否一样，并给两个播放入口。",'zh',config,signal(),fetcher);
    const inverse = await answerSiteQuestion("Can you test if R2 B' L takes my 3x3 back to solved from L' B R2? Please give me a simulator replay.",'en',config,signal(),fetcher);
    const noncommuting = await answerSiteQuestion('With the 3×3 solved, do U then F. Compare that with F then U. Is the result identical?','en',config,signal(),fetcher);
    const commutator = await answerSiteQuestion('Can you verify [R,U] gives the same stickers as R U R′ U′ on a 3×3?','en',config,signal(),fetcher);
    expect(compare.answer).toContain('最终状态相同');
    expect(inverse.answer).toContain('solves the cube');
    expect(noncommuting.answer).toContain('different final states');
    expect(commutator.answer).toContain('same final state');
    expect(commutator.actions).toHaveLength(2);
    const links=[compare,inverse,noncommuting].flatMap(result=>result.actions ?? []).map(action=>new URL(action.href,'https://cuberoot.me'));
    expect(links.map(url=>[url.searchParams.get('setup'),url.searchParams.get('alg')])).toEqual([
      ['F R2','S2 S2'], ['F R2',"B' B"], ["L' B R2","R2 B' L"], [null,'U F'], [null,'F U'],
    ]);
    expect(fetcher).not.toHaveBeenCalled();
  });
});

it.each([
  ["二阶从复原态比较 `Rw` 和 `x`，两套转法的终态是否相同？", '2', undefined, ['Rw', 'x']],
  ["四阶起始局面为 `U2`。比较 `2R` 和 `Rw R′`，转法的终态是否相同？", '4', 'U2', ['2R', "Rw R'"]],
] as const)('compares both complete sequences in the specified puzzle and plays from the same setup', async (question, order, setup, algorithms) => {
  const fetcher = vi.fn<typeof fetch>();
  const result = await answerSiteQuestion(question, 'zh', null, signal(), fetcher);
  expect(result.answer).toContain('最终状态相同');
  expect(result.actions?.map(action => new URL(action.href, 'https://cuberoot.me').searchParams)).toEqual(
    algorithms.map(alg => new URLSearchParams({ puzzle: order, anchor: 'start', ...(setup ? { setup } : {}), alg })),
  );
  expect(fetcher).not.toHaveBeenCalled();
});

it.each([
  ['Does `x` return the 2x2 to the solved state in the original orientation?', 'differs from the solved state'],
  ['Does `M R` solve the 2x2?', 'each complete 2×2 sequence'],
  ['Does 5Rw R solve the 4x4?', 'each complete 4×4 sequence'],
] as const)('keeps fixed orientation and rejects unsupported layers: %s', async (question, expected) => {
  const result = await answerSiteQuestion(question, 'en', null, signal(), vi.fn());
  expect(result.answer).toContain(expected);
  if (expected.includes('complete')) expect(result.actions).toBeUndefined();
});

it.each([
  ['三阶求逆 `B2 L F2`。另外，按面转计数和四分之一转计数，原动作各有几步？请把两个数都写出来。',"F2 L' B2",3,5],
  ['Invert `D2 U2 R2 L` and give both HTM and QTM counts.',"L' R2 U2 D2",4,7],
])('gives verified inverse playback and both requested counts',async(question,inverse,htm,qtm)=>{
  const {inverseMoveAnswer}=await import('../src/utils/site_assistant_moves.js');
  const result=await inverseMoveAnswer(String(question),'zh',AbortSignal.timeout(2000));
  expect(result?.answer).toContain(inverse);expect(result?.answer).toContain('HTM '+htm);
  expect(result?.answer).toContain('QTM '+qtm);expect(result?.actions).toHaveLength(2);
});

it('expands nested conjugates and repeated compact moves from the supplied setup',async()=>{
  const fetcher=vi.fn<typeof fetch>();
  const question="从 `B2` 开始，比较 [F:[R,U]] 和 `F R U R' U' F'` 的最终状态是否相同？分别展开并给第一串的 HTM 步数。";
  const result=await answerSiteQuestion(question,'zh',config,signal(),fetcher);
  expect(result.answer).toContain('最终状态相同');
  expect(result.answer).toContain('HTM 6 步');
  expect(result.actions?.map(a=>new URL(a.href,'https://cuberoot.me').searchParams.get('setup'))).toEqual(['B2','B2']);
  const grouped=await answerSiteQuestion("验证 (RU)2 和 `R U R U` 的最终状态是否相同？",'zh',config,signal(),fetcher);
  expect(grouped.answer).toContain('最终状态相同');
  const counts=await answerSiteQuestion('验证 (R)2 和 `R2` 的最终状态是否相同？分别给两串的 HTM 步数。','zh',config,signal(),fetcher);
  expect(counts.answer).toContain('HTM 2 / 1 步');
  expect(fetcher).not.toHaveBeenCalled();
});

it.each(['(R U]2','(R U)100000000','[Q,U]','(R U','[R,]','((R)120)120','((R)0)999999','（R U）2'])('does not verify a fragment of %s',async input=>{
  const result=await answerSiteQuestion('三阶：验证 '+input+' 和 `U` 的最终状态是否相同。','zh',config,signal(),vi.fn());
  expect(result.actions).toBeUndefined();
  expect(result.answer).not.toContain('已从复原态验证');
});

it('honors the original or inverse end turn, one-line format, and extra tasks',async()=>{
  const {inverseMoveAnswer}=await import('../src/utils/site_assistant_moves.js');
  const direct=await inverseMoveAnswer("三阶求逆 `D2 F R'`，再告诉我原动作第一步转的是哪个面、转多少度。只写一行。",'zh',signal());
  expect(direct?.answer).toMatch(/^R F' D2[^\n]*底面[^\n]*180°$/);
  const edited=await inverseMoveAnswer("Invert `F2 D B` and describe the inverse first move's face and angle, in one line.",'en',signal());
  expect(edited?.answer).toMatch(/^B' D' F2.*back face 90° counterclockwise/);
  const seed=vi.fn();
  expect(await inverseMoveAnswer('求逆 `F U`，并设计一个练习表。','zh',signal(),[],seed)).toBeUndefined();
  expect(await inverseMoveAnswer('求逆 `F U`，并说明这段转法影响了哪些角块。','zh',signal(),[],seed)).toBeUndefined();
  expect(seed).toHaveBeenCalledWith(expect.stringContaining("U' F'"));
  const fetcher=vi.fn<typeof fetch>().mockImplementation(async()=>modelResponse({answerKind:'general',answer:"U' F'"}));
  await answerSiteQuestion('求逆 `F U`，并说明这段转法影响了哪些角块。','zh',config,signal(),fetcher);
  const wire=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
  expect(JSON.stringify(wire.messages)).toContain("verified the inverse of F U as U' F'");

});

describe('explicit calculations on one supplied 3×3 sequence', () => {
  it.each([
    ["给我 `R U F'` 的上下镜像怎么写？", "R' D' F"],
    ["把 `R U2 U2 R' F2` 的相邻同面动作合并。", '合并后为 `F2`'],
    ["三阶 `R U R' U'` 的角块和棱块周期分别是多少？", '角块首次全部复原需要 6 遍，棱块需要 3 遍'],
    ["从复原态做 `F2`，有几个角块和棱块移位？", '4 个角块、4 个棱块'],
    ["`R2` 的角块和棱块循环长度分别是多少？", '角块循环长度：2、2。棱块循环长度：2、2'],
    ["`R R'` 的角块和棱块循环长度？", '角块循环长度：无。棱块循环长度：无'],
  ])('%s', async (question, expected) => {
    const fetcher = vi.fn<typeof fetch>();
    const response = await answerSiteQuestion(question, 'zh', null, signal(), fetcher);
    expect(response.answer).toContain(expected);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it.each([
    "四阶手顺 `R U R'` 的左右镜像？", "请说明 `R Q F` 的左右镜像。",
    "求 `R` 和 `F` 各自的左右镜像。", "公式 `U` 连做两遍，几个角块和棱块移位？",
    "给我 `R U` 的左右镜像，顺便求逆。", "列出 `F` 的角块和棱块循环长度以及周期。",
    "带我去模拟器。", "PLL的左右镜像是什么意思？",
  ])('leaves compound, ambiguous or unsupported request to the planner: %s', question => {
    expect(suppliedFormulaRequest(question)).toBeUndefined();
  });
});

describe('formula follow-ups', () => {
  it('updates the input, plane and requested measures independently across turns', async () => {
    let context: ReturnType<typeof assistantAnswerContext>;
    const history: AssistantMessage[] = [];
    const fetcher = vi.fn<typeof fetch>();
    async function turn(question: string) {
      const answer = await answerSiteQuestion(question, 'zh', null, signal(), fetcher, history, undefined,
        undefined, 'UTC', [], 'auto', {}, context);
      history.push({role:'user',content:question},{role:'assistant',content:answer.answer});
      context = assistantAnswerContext(answer);
      expect(context?.queryScope?.kind).toBe('formula');
      return answer.answer;
    }
    expect(await turn("做 `F R` 的左右镜像。")).toContain("`F' L'`");
    expect(await turn('镜面换到前后。')).toContain("`B' R'`");
    expect(await turn("换成 `R U`，条件不变。")).toContain("`R' U'`");
    expect(await turn('新原式的上下和左右镜像各写一条。')).toBe("上下镜像 → `R' D'`\n左右镜像 → `L' U'`");
    await turn("换成 `R2`，角棱复原周期分别多少？");
    const detail = await turn('那一次移位多少？也列出各自的循环长度。');
    expect(detail).toContain('4 个角块、4 个棱块');
    expect(detail).toContain('角块循环长度：2、2。棱块循环长度：2、2');
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('distinguishes a source formula from the explicitly requested preceding output', () => {
    const scope = formulaConversationRequest("把 `F R` 做左右镜像。");
    expect(formulaConversationRequest('用刚才的镜像结果做前后镜像。', scope))
      .toEqual({kind:'formula',alg:"F' L'",originalAlg:"F R",operations:['S']});
    expect(formulaConversationRequest('改为上下班通勤怎么走？',scope)).toBeUndefined();
    expect(formulaConversationRequest('改用 `Q R`，其余相同。',scope)).toBeUndefined();
    expect(formulaConversationRequest('左右镜像还是上下镜像更好？',scope)).toBeUndefined();
  });

  it('restores stateless dialogue only through consecutive completed formula answers', () => {
    const history: AssistantMessage[] = [{role:'user',content:"`F R` 的左右镜像？"},{role:'assistant',content:"左右镜像 → `F' L'`"}];
    expect(formulaHistoryScope(history)?.alg).toBe('F R');
    history.push({role:'user',content:'计时器入口？'},{role:'assistant',content:'计时器'});
    expect(formulaHistoryScope(history)).toBeUndefined();
  });
});

describe('formula operands across chained mirrors and measurements', () => {
  const original = formulaConversationRequest("将 `R2 F U` 左右镜像。")!;
  it('uses the prior emitted mirror, and distinguishes a request for a new mirror', () => {
    const next = formulaConversationRequest('把上一条答复里的公式作为输入，再做上下镜像。', original)!;
    expect(next).toMatchObject({alg:"L2 F' U'", operations:['E']});
    expect(formulaConversationRequest('给我一个上下镜像版本。', original))
      .toMatchObject({alg:'R2 F U', operations:['E']});
    expect(formulaConversationRequest('不用上次的镜像结果，仍按原式做上下镜像。', original))
      .toMatchObject({alg:'R2 F U', operations:['E']});
    expect(formulaConversationRequest('用上次的镜像结果做前后镜像。', {...original,operations:['E','M']}))
      .toBeUndefined();
  });
  it('retains an unambiguous mirror through a measurement, then discards it on replacement', () => {
    const read = formulaConversationRequest('对刚才的输入，角和棱复原周期各是多少？', original)!;
    expect(formulaConversationRequest('拿上次的镜像结果再做上下镜像。', read)?.alg).toBe("L2 F' U'");
    const changed = formulaConversationRequest('公式替换成 `D F`，口径照旧。', read)!;
    expect(changed).toMatchObject({alg:'D F',operations:['period']});
    expect(formulaConversationRequest('拿上次的镜像结果再做上下镜像。', changed)).toBeUndefined();
    expect(formulaConversationRequest('发薪周期是多久？', read)).toBeUndefined();
  });
  it('answers the requested quantities and does not revive a cancelled period', () => {
    const first = formulaConversationRequest("把 `F2 D` 的角块和棱块复原周期分开算。");
    const measures = formulaConversationRequest('不看周期了，只想知道这一遍移了多少角棱，以及各有几元循环。',first)!;
    expect(measures.operations).toEqual(['moved','cycles']);
    expect(formulaConversationRequest("同一口径换 `B2 U`。", measures))
      .toMatchObject({alg:'B2 U',operations:['moved','cycles']});
  });
});

describe('original input and most recent mirror are separate references', () => {
  it('switches back to the typed input, preserves the last mirror through a read, and resets on replacement', () => {
    const a = formulaConversationRequest("沿左右镜像 `R U`。")!;
    const b = formulaConversationRequest('把刚返回的镜像成品沿上下再翻一次。', a)!;
    expect(b).toMatchObject({alg:"L' U'",originalAlg:'R U',operations:['E']});
    const read = formulaConversationRequest('请对我的原稿分开求角棱周期。', b)!;
    expect(read).toMatchObject({alg:'R U',operations:['period']});
    expect(formulaConversationRequest('利用最近的镜像输出做前后镜像。', read))
      .toMatchObject({alg:'L D',originalAlg:'R U',operations:['S']});
    const stats = formulaConversationRequest('原版的角棱移位数、循环长度呢？', read)!;
    const next = formulaConversationRequest("把对象改算成 `D B`，指标保留。", stats)!;
    expect(next).toMatchObject({alg:'D B',originalAlg:'D B',operations:['moved','cycles']});
    expect(next.lastMirror).toBeUndefined();
  });

  it('retains a pair of metrics through a period question, and applies just that pair to the replacement', () => {
    const pair = formulaConversationRequest("给 `R U` 做前后镜像，并报角棱移位数和循环长度。")!;
    const period = formulaConversationRequest('镜像后的那一版，角棱复原周期各是多少？', pair)!;
    expect(period).toMatchObject({alg:"R' U'", operations:['period']});
    const next = formulaConversationRequest("新串 `F D` 只填之前的两栏，略过后来问的周期。", period)!;
    expect(next).toMatchObject({alg:'F D', originalAlg:'F D', operations:['moved','cycles']});
    expect(next.lastMirror).toBeUndefined();
    expect(formulaConversationRequest("换成 `B L`，只求角棱周期。", period))
      .toMatchObject({alg:'B L', operations:['period']});
  });

  it('does not read the axis in a mirror request as a reference to a later user input', () => {
    const previous = formulaConversationRequest("把 `F U` 做左右镜像。")!;
    expect(formulaConversationRequest('已经翻好的那条，按前后镜面再写一遍？', previous))
      .toMatchObject({alg:"F' U'", operations:['S']});
  });

  it('recovers explicit statistics on a new operand without a usable prior answer', () => {
    expect(formulaConversationRequest("换成 `F U`，只看移位数和循环长度，不要重做镜像。"))
      .toMatchObject({alg:'F U', operations:['moved','cycles']});
    expect(formulaConversationRequest("换成 `F U`，只看之前那两栏。")).toBeUndefined();
  });

  it('accepts trailing result references and exclusions without creating another mirror operation', () => {
    const seed = formulaConversationRequest("给 `F U` 做左右镜像，并报角棱移位数、循环长度。")!;
    const read = formulaConversationRequest('角棱回原样的遍数是多少？我说的是最后那次镜射的结果。', seed)!;
    expect(read).toMatchObject({alg:"F' U'", operations:['period']});
    expect(formulaConversationRequest("上回分两列报的结果。新手顺是 `D R`，镜面步骤先省掉。",read))
      .toMatchObject({alg:'D R', operations:['moved','cycles']});
    expect(formulaConversationRequest('用没照镜子之前的原式算角棱移位数和循环长度。',read))
      .toMatchObject({alg:'F U', operations:['moved','cycles']});
  });

  it('distinguishes the product of a mirror from a correction to its direction', () => {
    const mirror = formulaConversationRequest("把 `U F` 做前后镜像。")!;
    expect(formulaConversationRequest('按刚才镜像所得，数角棱移位数和循环长度。', mirror))
      .toMatchObject({alg:"U' B'", operations:['moved','cycles']});
    expect(formulaConversationRequest('上次镜像方向换成上下。', mirror))
      .toMatchObject({alg:'U F', operations:['E']});
    expect(formulaConversationRequest('把你的成品和我贴的原稿分别做左右镜像。', mirror)).toBeUndefined();
  });

  it('carries both statistics to a new operand but does not inherit them for an unrelated question', () => {
    const both = formulaConversationRequest("对 `U F` 求角棱移位数和循环长度。")!;
    expect(formulaConversationRequest("给 `D F` 也出一份一样的统计。", both))
      .toMatchObject({alg:'D F', operations:['moved','cycles']});
    expect(formulaConversationRequest("这条公式 `D F` 有什么问题？", both)).toBeUndefined();
  });

  it('inherits just the measurements when a replacement explicitly cancels the previous mirror', () => {
    const prior = formulaConversationRequest("做 `R U` 的上下镜像，并报角棱移位数、循环长度。")!;
    expect(prior.operations).toEqual(['E','moved','cycles']);
    const next = formulaConversationRequest("给 `F D` 本身也算这两列，不用给它做镜像。", prior)!;
    expect(next).toMatchObject({alg:'F D',originalAlg:'F D',operations:['moved','cycles']});
    expect(next.lastMirror).toBeUndefined();
  });

  it('resolves the sender of a referenced formula after reading the original period', () => {
    const first = formulaConversationRequest("把 `R F` 做左右镜像。")!;
    const period = formulaConversationRequest('读原串的角棱复原周期。', first)!;
    expect(formulaConversationRequest('接你整理好的手顺，再按上下镜像。', period))
      .toMatchObject({alg:"L' F'",operations:['E']});
    expect(formulaConversationRequest('按上次的公式求角棱移位数。', period))
      .toMatchObject({alg:'R F',operations:['moved']});
    expect(formulaConversationRequest('按我给你的源公式，做上下镜像。', period))
      .toMatchObject({alg:'R F',operations:['E']});
  });

  it('recovers a legacy original only if the visible history reproduces its saved selection', () => {
    const old = {kind:'formula' as const,alg:"L' U'",operations:['E' as const]};
    const hist: AssistantMessage[]=[
      {role:'user',content:"镜像 `R U`，方向左右。"}, {role:'assistant',content:"左右镜像 → `L' U'`"},
      {role:'user',content:'拿上一轮的镜像输出做上下镜像。'}, {role:'assistant',content:'上下镜像 → `L D`'},
    ];
    expect(formulaHistoryScope(hist,old)?.originalAlg).toBe('R U');
    expect(formulaConversationRequest('用我原稿做前后镜像。',formulaHistoryScope([],old))).toBeUndefined();
  });
});

it('keeps the verified inverse when the user asks for executable order', async()=>{
 const res=await answerSiteQuestion("把 F R2 D' 整条求逆，按可执行的顺序写。",'zh',null,AbortSignal.timeout(3000));
 expect(res?.answer).toContain("D R2 F'");
});

it('binds one complete operand across speech acts and refuses extra goals',async()=>{
  const {inverseMoveAnswer}=await import('../src/utils/site_assistant_moves.js');
  for(const prefix of ['能否列出','接着计算','再来一组，求','帮我写出','这回换用']){
    for(const subject of ['这一组操作','下面这段手顺','输入序列']){
      const out=await inverseMoveAnswer(prefix+subject+"的逆公式：B D2 U F' L2",'zh',signal());
      expect(out?.answer).toContain("L2 F U' D2 B'");
    }
  }
  for(const other of ['请别给逆公式','求逆并换成左手镜像','求逆再解释难点','求逆并求周期']){
    expect(await inverseMoveAnswer(other+"：U2 L R'",'zh',signal())).toBeUndefined();
  }
});

it('keeps a verified inverse when the requested format is standard spaced notation',async()=>{
  const q="请用标准魔方记号写出L' U2 R的逆公式，用空格分隔。";
  const output=await inverseMoveAnswer(q,'zh',signal());
  expect(output?.answer).toContain("R' U2 L");
  expect(await inverseMoveAnswer(q.replace('用空格分隔','保留空格并解释为什么'), 'zh',signal())).toBeUndefined();
});
