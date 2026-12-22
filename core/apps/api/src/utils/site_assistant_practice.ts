import {assistantPhraseWords, type AssistantMessage, type AssistantAnswer} from '@cuberoot/shared/site-assistant';
import {squareOnePractice} from './site_assistant_cubing_help.js';

type Lang = 'zh'|'en';
type Drill = {name: RegExp; zh: [string,string,string]; en: [string,string,string]; motion?: Record<Lang,[string,string]>};

// Route, first exercise, and its observable completion criterion stay together.
const drills: Drill[] = [
  {name:/方一|正方一号|方块一号|\bsq(?:uare)?[ -]?(?:1|one)\b/i,
   zh:['先从对齐切口与复形开始，再练分色、角块排列和棱块排列。','只练复形：固定一组上下层形状，按打乱摆好，每次先找到可斜切的切口，再把上下层恢复为正方形。','上下层从上方看都是完整的正方形，切口对齐后可以顺畅斜切；这个阶段不用把颜色拼好。'],
   en:['Start with legal slices and cube shape, then practise layer orientation and permutation.','Practise just cube shape. Set up one pair of layer shapes and locate a legal cut before each slice until both layers are square.','Both layers should be square, and the aligned slice should clear every piece. Colours need not be solved yet.']},
  {name:/二阶|2\s*[x×]\s*2/i,
   zh:['二阶全是角块。先学拼完整的第一层，再练顶层角块朝向和排列。','只拼第一层：从打乱状态选定底色，把四枚带底色的角按相邻颜色插好，完成就停。','底面四格同色，并且四个侧面的底排各自两格同色。二阶没有可用来对色的中心块。'],
   en:['A 2×2 has only corners. Build a full first layer, then learn last-layer corner orientation and permutation.','On one scramble, choose a bottom colour and insert its four corners in matching order. Stop after that layer.','All four bottom stickers should match, and the two stickers on each bottom side row must match one another. There are no visible centres.']},
  {name:/四阶|4\s*[x×]\s*4/i,
   zh:['四阶先拼六个 2×2 中心，注意六面配色，再把同色的两枚翼棱配成一组。配好十二组后按三阶还原，遇到特殊翻棱或排列时再单练。','只练一个中心：找四枚同色中心块，先拼出两条同色短条，再把它们并成 2×2 色块。','检查目标面正中央的四格：两条短条应拼成同色正方形；做这个单项时不要求棱已配好。'],
   en:['On 4×4, build six 2×2 centres in the correct colour scheme, pair the wings into twelve edges, then solve as a 3×3 and learn parity as needed.','Build one centre only. Find four centre pieces of one colour, form two bars, and join them into a 2×2 square.','Check the central four stickers of the target face form one solid square. Edge pairing is outside this drill.']},
  {name:/五阶|5\s*[x×]\s*5/i,
   zh:['五阶用固定中心定色，先拼六个 3×3 中心，再把两枚翼棱配到对应的中棱上；十二组棱配好后按三阶还原。','只练一面中心：选一枚固定中心，用它的颜色做三格长条，逐条并入，直到中心九格同色。','看所选面的中央九格，应该围绕固定中心拼成完整同色的 3×3 方块；外圈不用复原。'],
   en:['On 5×5 the fixed middle centre determines each face colour. Build the six 3×3 centres, match both wings to each middle edge, then solve the reduced cube as a 3×3.','Build one centre only. Choose a fixed centre, make three-sticker bars of its colour, and join them around it.','Inspect the middle nine stickers of that face: they should form a solid 3×3 square around the fixed centre. Ignore the outer ring.']},
  {name:/金字塔|\bpyraminx\b/i,
   zh:['金字塔先区分可独立转动的小尖和主体转动。先选一色摆好三个轴块，插入三条棱完成首层，再学最后三棱，最后检查小尖。','只练第一层：选一种颜色，对好三个轴块，逐一找出带该颜色的三条棱，按侧面颜色插入。','选定面主体应同色，三条棱朝相邻侧面的贴纸也应和各自轴块匹配。小尖可以独立对齐。'],
   en:['On Pyraminx, distinguish tip turns from main turns. Align three centres of one colour, insert that layer’s three edges, then learn the last three edges and align the tips.','Build just one layer: line up three centres of one colour and insert its three edges, matching their side colours.','The body of the chosen face should be one colour and the three side edge stickers should match the adjacent centres. Tips turn independently.']},
  {name:/斜转(?:魔方)?|\bskewb\b/i,
   motion:{
     zh:['从还原状态开始，沿斜转的一条角轴把半边转 120°，到位后沿同一轴反向转回。只练这一来一回。','正转时应绕同一条角轴完整转过一档，反向一档后六面回到起始配色，切缝重新对齐。'],
     en:['From solved, turn one half of the Skewb 120° about a corner axis. Undo the turn on the same axis. Practise only this pair.','Check that the first turn reaches the next aligned position and that the reverse turn restores all six colours and aligns the cuts.'],
   },
   zh:['斜转绕角轴转动。先围绕一个中心拼好第一层四个角，再练余下角块和中心块的调整。','只练首层：选一个中心作底，把四个带底色的角依次放到它周围，边做边核对侧面顺序。','底面中心和四角的底色一致，四个侧面各自紧邻底边的两枚角贴也要同色。'],
   en:['Skewb turns around corner axes. Build a layer around a centre, then learn to finish the remaining corners and centres.','Build just the first layer. Choose a bottom centre and insert the four corners around it in matching side-colour order.','The bottom centre and all four bottom corner stickers must match. The two adjacent bottom corner stickers on each side must also match one another.']},
  {name:/五魔(?:方)?|\bmegaminx\b/i,
   zh:['五魔方先围绕一个中心拼五角星，再按相邻颜色补角棱、逐圈往上，最后分开练顶层朝向和排列。','只拼五角星：选底色，找到带该色的五条棱，逐条插到目标中心周围，同时核对每条棱的另一种颜色。','底色中心周围五条棱都朝底，五个侧面上每条棱的侧色都和对应中心一致。'],
   en:['Start Megaminx with a five-edge star, then insert neighbouring corners and edges layer by layer before learning the last layer.','Build the star only: choose one base colour and insert its five edges around the centre, matching each side colour.','All five base edge stickers match the base centre and each edge’s side sticker matches its neighbouring centre.']},
  {name:/魔表|\b(?:rubik.s )?clock\b/i,
   zh:['魔表先认识四个按钮和四角拨轮，练习预测哪些表针会联动。再用固定顺序练单面、翻面和双面归十二点。','只练一次联动：先记住当前指针位置，固定一种按钮组合，选一个拨轮转一格，观察哪些针动了，再原路退一格。','保持按钮位置不动，退回一格后两面的指针都应回到起点。再正转一格，核对实际移动的表盘是否和预测一致。'],
   en:['Learn how the four pins couple the corner wheels and dials. Practise one face, the flip, then bringing both faces to twelve.','Keep one pin configuration, note the starting dials, turn one wheel a single tick and reverse it. Predict which dials move.','Without changing the pins, reversing one tick must restore the original dials on both faces. Check which dials moved against your prediction.']},
  {name:/(?:三阶)?单手|\bone[ -]handed\b/i,
   zh:['三阶单手先用同一只手托稳并推拨顶层，再在稳定握持下做熟悉的短公式，最后串回完整还原。','只练 U 和 U′ 回位：从还原状态开始，只用一只手握方、拨顶层四分之一圈，再用同一只手反向拨回。','前后六面应恢复原色，每次转动都对齐；握持和拨动由同一只手完成。'],
   en:['On 3×3 one-handed, learn a stable one-hand grip and top turns, then try familiar short sequences and full solves.','Use one hand to hold a solved cube and make a U quarter turn, then undo it with the same hand.','All six faces should return to their original state and align cleanly, using the same hand for both holding and turning.']},
  {name:/(?:三阶的?)?(?:底层)?十字|\b(?:3x3 )?cross\b/i,
   motion:{
     zh:['只练把一条十字棱插回底层。先从还原状态把前面转半圈，观察原来的底前棱到了顶前位，再把前面转半圈送回去。','看刚插入的底前棱：底色朝下，前侧贴纸和前中心同色。如果已经拼出整个十字，再逐条检查四条棱的侧色是否都对上各自的中心。'],
     en:['Practise inserting one cross edge. From solved, make a front half-turn to put the bottom-front edge at top-front, then turn the front face halfway again to insert it.','The inserted edge should match the bottom and front centres. For a complete cross, all four side stickers must match their side centres.'],
   },
   zh:['三阶十字先练对色，再练观察时预想一到两条棱的路线，最后把四条串起来。','只练一个十字：选定底色，先看清每条底棱的侧色，把四条棱插到对应中心旁再停。','底面出现十字只完成了一半检查。四条棱的侧色还必须分别对上四个侧面中心。'],
   en:['For the 3×3 cross, learn side-colour alignment first. Plan one or two edges during inspection before linking all four.','Solve only the cross. Choose a bottom colour and place its four edges next to the matching side centres.','A cross on the bottom alone is insufficient. Each of the four side stickers must also match its side centre.']},
];

const guideWords = `
 我 我是 一颗 一个 新手 初学者 入门 刚收到 刚上手 刚开始 第一天 第一次 碰 想 学 从 换到 换成 换个项目
 改练 换 入手 起 做 转回去 练 练习 训练 练法 学法 也 的 了 如果 现在 的话 平时 建议 有什么 适合 给我 一条 帮忙 请问 请 指点 一下 刚入坑 小白 初次 接触 起步 路线
 是 什么 怎么 怎样 如何 应该 该 要 能 些 先 哪 哪一步 哪里 开始 呢 吧 啊 比较 合适 十二面体
 i have a new how do should can would start practising practicing practice train training on as beginner and instead switching to cube from
`;
const followWords = `
 只 一个 一项 一件事 小 动作 练习 练法 其中 第一 步 这 那 个 刚才 的 给 我 能 可以 请 让 挑 选 哪个 怎样 怎么 什么
 样 就 来 如何 要 做 拆成 先 别 不用 不想 不 看 不计时 计时 掐表 跑 整把 整套 集中 单独 慢慢 今天 上手 排 有 办法 具体 做法 吗 呢 了
 好 对 真 的 完成 做到 过关 就算 算 达标 判断 检查 核对 确认 有没有 是否 轮 这一步 练完 后 相邻 几 面 对齐
 知道 验证 哪些 块 自己 而不是 速度 底面 十字 有了 成功 这个 练 实际 一下 结果 把 想 还 能不能 是不是 才 怎样才 合格 标准 自检 验收 达到 才算 这项
 give me just one untimed drill from that what single should i try first on puzzle how can check whether did right
 is there a way to verify the result by looking at pieces
`;

// Recognise the requested operation separately from the selected event. Only
// consume vocabulary belonging to these beginner exercises: additional goals,
// time constraints, specific techniques and tool requests go to the planner.
const beginnerVocabulary = guideWords + followWords + `
  想要 入坑 从头 开始 零基础 新人 准备 新买 拆封 玩 还不熟 最 基础 拧 点 啥 求 讲讲 讲起 建议 顺序 安排 能带 带 点儿
  今天 改学 放下 先放 放一放 先不练了 不做 拿 换回 只教 教 教我 只安排 只布置 布置 小任务 任务 环节 单 给 就好 就行
  刚做 这项 做好 做完 以后 观察 对不对 到什么样子 停 是不是 拼到 位置 才能 确定 真的 拼对 要是 同色 也
  非得 颜色 复原 一面 侧面 几格 具体 还要 有要求 地方 说 只说 简单 简短 再 一遍 提醒 步骤 目标 来着
  改成 刚 已经 出来 没有 做错 上 子 才能 停 还是 不熟 零 我该 要看 布置 秒表 你 上面 上一条 刚选 选的 那项 做的 做啥 哪些 些 讲 呢 一个动作 秒表 项目 先放下 算完成 一次
  i'm new where begin switch pick just drill today me to exercise for what look at tell if went right
  remind do that how should i only single one the again please a
  刚到手 说说 从哪部分 练手 推荐 第一个异形 是我第一个异形 该怎么 起头 求个 刚接触 换个玩具 手上 明天 那要是
  基本转动 只留 只做 小动作 即可 单项 先让我 再换 先练 能马上 马上 告诉我 告诉 试试 先试 基本 还是 到 拿起 单独 一个入门 小任务 完 这样 这样子 呗 改玩 改拿 搁一边 和 会 第一项 练动作 单练 最先 收到
  help could you walk first-time solver through getting started let's put big aside this time and leave make it
`;
const practiceWords = assistantPhraseWords(beginnerVocabulary + ' 仍然 仍旧 还是 依旧 换成 换到 改练 改成 自己 做对了 那我');
const checkWords = assistantPhraseWords(beginnerVocabulary + ` 自己 那我 做对了
  需要 哪几 底层 拼出 不是 棱 拨 轴 棱块 首层 棱贴 底排 一层 到 练到 刚做的 正转 反向 退 回去 确实 做对 现象 变化 杆 匹配 插好 插好的 核查 完成了 查 朝向 排列 插入 真正 对了 不只是 怎样才 中央 那块 中心 也要 拼好 拼 外圈 哪几面 凭 完整套 看出 时候 一 凭什么 现象 练对 这次 任务 那一下 做标准 自查 几种 底下 颜色 够了 就够 那条棱 刚送下去 摆对 停手 什么样
  拼成 一来一回 转到位 拨回来 拨轮 轮 倒 哪面 上下层 长 外边 还原 区域 这一步 轮廓 哪几种
  that layer actually correct which stickers tell me finished exactly inspect centre center done undid move correctly the my
`);
const checkIntent = /核对|自查|练对|到位|停手|长什么样|就够|哪面|摆对|做标准|哪一步算|怎么查|能停|tell (?:that|me)|which stickers|检查|过关|验证|判断|确认|知道|成功|达标|合格|标准|自检|验收|对不对|拼对|才算对|算完成|可以停|同色|还要看|有要求|check|verify|tell if/i;
const singleIntent = /只|单独|单给|单项|单练|一项|一件事|(?<!第)一个[^，。！？,!?]{0,16}(?:练习|任务|动作|环节)|给一个练动作|\b(?:one|single)(?: untimed)? (?:drill|exercise)\b/i;
const repeatIntent = /再.{0,12}(?:一遍|提醒|说)|来着|remind me/i;

export function eventPracticeAnswer(question:string, lang:Lang, history:AssistantMessage[]):AssistantAnswer|undefined {
  const text = question.normalize('NFKC').trim().toLowerCase();
  if (text.length > 150 || /[;；\n]/.test(text)) return;
  if(drills[0].name.test(text) && /复形|回方形|回正方形/.test(text) && singleIntent.test(text) && checkIntent.test(text) &&
      !/步骤|公式|链接|入口|打乱|奇偶|比较|秒|分钟/.test(text))
    return {answer:drills[0][lang].slice(1).join('\n\n'),sources:[]};
  const previous = history.at(-1);
  const prior = previous?.role === 'assistant' ? drills.find(d => [...d.zh, ...d.en, ...Object.values(d.motion ?? {}).flat()].some(s => previous.content.includes(s))
    || (d === drills[0] && previous.content.includes('/alg/sq1/train') && previous.content.includes('/alg/sq1/algorithm-trainer'))) : undefined;
  const direct = squareOnePractice(question,lang,history);
  if (direct) return direct;

  const clauses = text.split(/[.,!?，。！？]+/).map(c => c.trim()).filter(Boolean);
  // Discard only an explicit departure clause, never another constraint.
  const departing = /^(?:(?:先)?放下.{1,12}|(?:先)?不练.{1,12}了|.{1,14}(?:先放下|先不练了|搁一边|放回去了|等会儿再说)|先不碰.{1,12}了|不做.{1,8}了|刚才的先放一放|let.s put .{1,20} aside)$/i;
  if (clauses.length > 1 && departing.test(clauses[0]) && drills.some(d => d.name.test(clauses.slice(1).join(' ')))) clauses.shift();
  const target = clauses.join(' ').replace(/^我从(?:三阶|二阶|四阶|五阶)换到了?/, '');
  const named = drills.filter(d => d.name.test(target));
  if (named.length > 1) return;
  const drill = named[0] ?? prior;
  if (!drill) return;
  const remainder = target.replace(drill.name, '');
  if(lang==='zh' && named.length===1 && /^我?对?\s*(?:魔方)?(?:很|还)?(?:陌生|不熟|不熟悉)\s*(?:请)?推荐一(?:个|项)新手练习(?:并|，)?(?:说明|解释)理由$/.test(remainder)){
    return {answer:drill.zh[1]+'这一步有明确的检查标准，适合先把一个目标练稳。'+drill.zh[2],sources:[]};
  }
  // Bind action and acceptance check to the same curated drill.
  if(lang==='zh' && named.length===1 && /(?:一项|一个|一种)/.test(target) &&
     /练习|练法|动作/.test(target) && /检查|验收|达标/.test(target) &&
     !remainder.replace(/(?:我想|我要|推荐|介绍|请|给我|不求快|不计时|一个|一项|一种|最|简单|基础|入门|基本|新手|初学|的|练习|练法|练|动作|并|及|和|再|说明|给出|附上|验收|检查|达标|标准|方法|条件|[ ]+)/g,'')){
    const pair=drill.motion && /动作|基础|基本/.test(target)?drill.motion.zh:drill.zh.slice(1);
    return {answer:pair.join('\n\n'),sources:[]};
  }
  if(lang==='zh' && prior && !named.length && /两句/.test(target) && /练法|做法|练习/.test(target) &&
    /检查|验收/.test(target) && !/换成|别|不要|公式|入口|链接|时间|分钟|第.{1,2}句.{0,3}(?:检查|验收).{1,12}练法/.test(target)){
    const pair=prior.motion?.zh.some(s=>previous?.content.includes(s)) ? prior.motion.zh : prior.zh.slice(1);
    return {answer:pair.map(line=>line.replace(/[。；]/g,'，').replace(/，$/,'。')).join(''),sources:[]};
  }
  if(lang==='zh' && prior && !named.length && /(?:做法|练习).{0,6}(?:检查|验收).{0,12}两句/.test(target) && !/公式|入口|链接|时间|分钟/.test(target))
    return {answer:drill.zh.slice(1).map(line=>line.replace(/[。；]/g,'，').replace(/，$/,'。')).join(''),sources:[]};
  // A bare request to practise a puzzle uses the verified training destinations.
  if (named.length && /^(?:我想|我要|想要|想)?(?:训练|练习)\s*$/.test(remainder.trim())) return;
  const checking = checkIntent.test(target);
  const exercise = clauses.some(clause => singleIntent.test(clause.replace(drill.name,'').replace(/\s+/g,' ')));
  if (!practiceWords(remainder) && !(checking && drill === prior && checkWords(remainder))) return;
  const checkingPrior = drill === prior && (!named.length || checking);
  const priorMotion = checkingPrior && previous?.role === 'assistant'
    && Object.values(drill.motion ?? {}).flat().some(s => previous.content.includes(s));
  const motion = /(?:基础|基本)(?:动作|转动)|(?:一个|小)动作|动作练习|single move/.test(target) || priorMotion ? drill.motion?.[lang] : undefined;
  const criterion = motion?.[1] ?? drill[lang][2];
  const repeat = repeatIntent.test(target);
  if (checking && (!named.length || drill === prior) && !/给.{0,6}(?:练习|动作)/.test(target)) return {answer:criterion,sources:[]};
  if (repeat || exercise && (prior || /练|任务|动作|drill|exercise/.test(target))) {
    const action = motion?.[0] ?? drill[lang][1];
    return {answer:checking ? action+'\n\n'+criterion : action, sources:[]};
  }
  if (!named.length || !/练|训|学|起步|入门|入坑|建议|practi|train|start/.test(target)) return;
  if (drill === drills[0]) return squareOnePractice('SQ1 怎么练习',lang,[]);
  return {answer:drill[lang].join('\n\n'),sources:[]};
}
