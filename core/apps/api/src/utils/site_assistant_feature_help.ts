// Product behaviour from docs/product/{community/draw,timer/{multi-smart-cube-training,
// training-statistics},collaboration/meet-scheduling}. Keep the entries scoped:
// a title or a destination alone is insufficient evidence for an answer.
import type { AssistantAnswer } from '@cuberoot/shared/site-assistant';

import { backupHelp, sheetHelp, watchHelp, type SupportFeature as Feature } from './site_assistant_feature_data.js';

import { catalogHelp } from './site_assistant_catalog_help.js';
import { clarifiedReceiptId, receiptClarificationIds, watchScenario, type WatchCheckpoint } from './site_assistant_feature_scenarios.js';

const draw: Feature = {
  name: '抽奖使用说明', doc: 'community/draw', topic: /抽奖|抽签工具|盲拧词卡|lucky-draw/i,
  facts: [
    [/名字一样|同名|重名|去重|编号|参赛号|报名序号|原始号码|每一行|原号|名单格式|怎么录入/, '名单一行一项。要保留参赛号，可写成「#12 姓名」。同名的两行是两张不同票。若有重复提示，由你选择是否去重。'],
    [/放回|重复|下一轮|单批|一次.{0,8}抽|批量|连抽/, '普通抽奖单批最多抽 100 张票，每批不重复。同一人若有多张票，仍可能在同批中多次中奖。默认中奖票退出候选池；打开「允许重复」才会在批次之间放回。'],
    [/卡片|词卡|球面|球上|画面|卡池|显示十|后半本|显示几张|词库.*截断/, '普通抽奖的球面最多显示 24 张卡，盲拧卡池最多显示 16 张。这个展示上限不限制实际抽取，整个候选池都有机会。'],
    [/随机|位置选/, '抽取使用浏览器的 crypto.getRandomValues 随机源，卡片在画面上的位置只用于展示。'],
    [/名单.*(?:全|耗尽)|全抽完|抽完了|按不动/, '候选票耗尽后会禁用抽取按钮。要用原名单再来一轮，选择「重开」。'],
    [/名单.{0,8}(?:没拉|未取|失败)|导入|追加|替换|报名|预览|先看一眼|选手|WCA\s*ID/i, '导入的是比赛公开的已接受报名名单，包括没有 WCA ID 的选手。先预览，再选「追加」保留原名单，或选「替换」换掉名单。导入失败会保留原名单。'],
    [/搜不到|目录|搜.*比赛|比赛.*来源/, '比赛搜索使用粗饼的可导入报名目录，只列有相应来源的比赛。'],
    [/刷新|换.*(?:手机|电脑)|电脑|同步|保存.*名单/, '名单和抽取进度保存在当前网页的浏览器本地。刷新可恢复；换设备或浏览器不会通过账号自动同步。'],
    [/发给|群里|手抄|下载|保存文件|复制|下载|导出/, '可以直接复制抽奖结果发给别人，也可以通过导出下载文件。'],
    [/小程序|WebView|哪里进去/i, '小程序从「工具」里的抽奖入口进入，通过 WebView 使用同一个网页。'],
    [/减少动态|静态|晕动/, '开启减少动态效果后保留静态布局，仍可正常抽取。'],
    [/联想词|自定义词|自己的词/, '可以输入自定义字母对和联想词，每行按「KP = 联想词」填写。'],
    [/打分|不会的词|最后一次|标会|判错|参考词|标.*不会|评级|打分|自动扣分|复习名单|想的词/, '揭晓后自己评「会」或「不会」，参考词只供联想。复习筛选看每张词卡的最新评级。'],
    [/揭晓|动画.*(?:多久|完成|结束)|历史.*赢家/, '普通模式动画约 1.5 秒，盲拧模式约 0.85 秒。动画结束后才揭晓结果并显示本轮历史。'],
  ],
};

const multi: Feature = {
  name: '多智能魔方训练说明', doc: 'timer/multi-smart-cube-training',
  topic: /多(?:颗|个|台)?(?:智能)?魔方|[两二三四多2-9]颗(?:智能)?魔方|智能魔方.{0,8}(?:轮换|轮流)/,
  facts: [
    [/同时|各记|几个人|两个人|双人|各自占|几个计时位|计时位.*(?:几个|多少)/, '这是一个选手、一个计时位的轮换训练。每颗魔方独立校验打乱，准备好的魔方排队，一次只记录一局。'],
    [/上限|最多|几颗|第三颗|蓝牙能力/, '没有固定两颗或三颗的上限，实际可连接数量取决于宿主设备的蓝牙能力。'],
    [/按钮|连接操作|怎么连|如何连|接回来|接入|再连|连第二|加一颗|添加设备/, '连接第一颗后在连接面板点「连接下一个」添加或重连；重连会沿用同一设备的身份。'],
    [/重置|校准|姿态/, '在面板里选中要调整的设备，再点「重置」。姿态校准独立生效，其他魔方的预览保持原姿态。'],
    [/一屏|窄屏|预览.*(?:顺序|怎么排)/, '预览按连接顺序从左向右排列，一屏放不下时可横向滚动。'],
    [/插到|摆好|先准备|先就绪|先.*打乱|抢|排队|观察时间|交出计时位|自己的观察|在观察|提前上计时位|待练队列|谁先上|首次打乱/, '首次打乱按连接顺序分配，待练设备按校验完成顺序排队。它不会抢占当前设备；当前局结束并接管计时位时才开始计算自己的观察时间，排队时间不计入。'],
    [/哪.*打乱|复盘.*打乱|锁定|打乱了一半|原.*打乱|原始打乱|同伴.{0,12}目标|另一个设备.{0,14}(?:待练|任务)|(?:另一|旁边那|第二)颗.*打乱/, '成绩与复盘使用计时设备已锁定的原始打乱。它停表不会替换另一颗的任务，另一颗继续完成原打乱。'],
    [/候场.{0,16}(?:转|拧|碰)|转错|等候.{0,12}拧|误拨|误转|碰乱|随手拧|旁人拧|误拧|等待.*(?:转动|动了)|待练.*被.{0,6}(?:拧|转|碰)/, '待练设备被误转会退出队列，保留原目标，重新校验通过后才能排队。'],
    [/断连|掉线|断线|断开|断了|重连/, '正在计时才断线会保留该局，等待重连；也可按 Esc 取消并记 DNF。尚未开始就断线会释放计时位，让下一颗已就绪的设备接管。'],
    [/切换专项|新配置|更换.*(?:专项|出题)|切换.*来源/, '切换配置会作废待练任务，正在计时的一局先完成，然后才分配新配置的任务。'],
    [/重载.{0,4}(?:页|待练)|重新载入.{0,4}网页|网页重新载入|重开网页|新开.{0,3}网页|关页重开|关了网页|刷新(?:之?后|网页|页面)|重新进网页|旧.*ready|恢复.*队列/i, '刷新后要重新连接设备，不恢复旧的待练队列或 ready 状态。'],
    [/打乱提示|抢屏|打乱区|负责打乱的|手动看|复盘侧栏|弹出复盘|弹出.*解法|强行弹|哪里看|隐藏界面/, '多魔方训练保留打乱区和每颗预览，不自动弹出复盘。成绩正常保存，停表后可手动查看复盘。'],
    [/正式比赛|小程序|网页支持|只支持|哪.*模式|支持.*专项/, '此功能用于网页计时器的完整三阶与三阶专项训练。正式比赛模式和小程序单设备桥不启用多设备轮换。'],
    [/断开.*(?:选中|列表|预览)|列表.*挂着/, '断开的设备从列表和预览移除，选中项切换到仍连接的设备。'],
    [/占计时位|未占|结束本局|其他设备的动作/, '只有占用计时位的设备可以开始、记录动作或结束当前局。'],
    [/补发|历史动作|状态包/, '状态包和断线后补发的历史动作不会自动起表。'],
    [/完整三阶.*(?:开始计时|起表|停表)|何时停表/, '完整三阶由首转起表，完整还原停表。'],
    [/手动开始|自己按开始|开表选项|专项.*起表/, '专项保留首转开始、打乱完成后自动开始、手动开始三种设置。'],
  ],
};

const stats: Feature = {
  name: '训练统计说明', doc: 'timer/training-statistics', topic: /训练统计|训练.{0,5}计分|统计面板|训练正确率/,
  facts: [
    [/50\s*条|五十条|最近记录|明细|累积|累计|清零/, '面板最多展示最近 50 条，累计次数和成绩不受这个上限影响。'],
    [/没给(?:正确或错误|正误)|只给了?用时|没标对错|没记正误|只计时|不评分|没计时|平均耗时|没有正确与否|没记耗时|只有秒数|没有对错|没评对错|只有对错|只有时间|平均时间|没(?:有)?记录秒数|零秒|平均秒数|只有用时|正确率.*分母|没有耗时|没有用时|平均用时|老记录|拉低平均/, '没有对错判定的记录不计入正确率；没有耗时的记录不计入平均用时。'],
    [/打开.*页面|访问|交答案|生成题目/, '只有实际提交作答、自评或停表的事件才记录，访问页面或只生成题目不计数。'],
    [/浏览器|存储失败|本地存储|同步|标签页/, '新增训练统计保存在当前浏览器，不会随账号跨浏览器同步。同浏览器的其他标签页会收到更新通知。存储失败会提示，本次访问仍可记录。'],
    [/观察|自评.*用时|哪里起算|智能魔方|用时止|算到改对|首次答错/, '自评用时从题目出现到评分，包含观察和操作；智能魔方从首个还原动作计时。答错题的用时截止首次错误提交。'],
    [/预测|回看|看了过程|播放过程|一下已经答错/, '预测训练首次答错就记错。只有全部目标答对且未查看或播放过程才记对；同一题回看不重复计数。'],
    [/配色|侧面顺序|顶色/, '配色训练每题只记第一次提交，侧面顺序按顶色分组。'],
    [/十字.*(?:猜步数|最优解)|猜步数/, '十字训练中猜步数和智能魔方模式自动判定，最优解模式由你自评。'],
    [/记号|notation/i, '记号训练按拼图和模式分组，只记录首次作答，改对也不会覆盖原结果。'],
    [/开停表|斜转|skewb|纯计时|三盲计时/i, '停表记录次数和用时，此模式没有自动判定对错，因此不会计入正确率。'],
    [/SQ.?1.*(?:公式|形状)/i, 'SQ1 公式和形状练习靠自评记录，只生成新打乱或查看答案不计数。'],
    [/奇偶/, 'SQ1 奇偶训练每题只记首次作答，之后再错或改对都不重复计数。'],
    [/三盲记忆|回想|干扰|分心|多输入编码/, '只练角块或只练棱块时填一组，两者都练时填两组，先角后棱。提交回想后才记一轮，全部编码（含多输入编码）都正确才算对。用时为记忆加回想，不含干扰任务。'],
    [/三盲打乱|打乱列表/, '三盲打乱列表逐条自评，生成若干条打乱本身不算完成。'],
    [/Roux|追踪训练|分析器/i, 'Roux 各训练模式自评，追踪按模式和步数分组；分析器不记录训练次数。'],
    [/旧版|旧十字|临时取消/, '旧版训练在包装页面开始记录并自评，中途取消不计数。'],
    [/重置|清一组/, '支持按组重置，操作时要确认，只影响所选分组。'],
  ],
};

const meet: Feature = {
  name: '站内会议说明', doc: 'collaboration/meet-scheduling', topic: /站内(?:视频|预约)?会议|预约会议|视频会议|会议码|会议日程|会议室预约|CubeRoot.{0,4}会议/i,
  facts: [
    [/前.{0,3}个零|补零|前导|前面的?\s*0|只输(?:入)?|前面.{0,4}省|缩短为|缩写成|几位|四位|字母|会议码.*(?:格式|末位)/, '会议码是四位数字，前导零必须保留。例如 0427 要完整输入。'],
    [/粘|参数|路径.{0,4}数字|那个参数|贴进输入框|完整贴|普通网页|路径里|路径末尾|路径后面/, '可粘贴完整邀请链接，页面从 room 参数读取会议码。没有该参数的普通链接不会从路径里提取数字。'],
    [/每周|每月|每年|重复|周期|另外建日程|夏令时/, '选择预约会议，设置开始时间、时区和重复规则。支持每天、每周、每月、每年或自定义周期。按预约时区的当地时间重复，所以每周当地九点的课跨夏令时仍是当地九点。'],
    [/改(?:了)?(?:起始|开始)(?:时间|时刻)|整串预约|整个系列|系列.{0,8}(?:时间|预约).{0,4}(?:推迟|提前|改)|改系列|取消(?:了)?这?一?系列|取消这个预约|时刻改|预约取消|会的人|新凭证|调晚|改.*一次|改期|整组|改整|编辑时间|修改开始时间|取消整个系列|以后都取消|取消(?:预约|日程|后|以后|它|吗)|修改(?:预约|日程|系列)/, '编辑或取消作用于整个系列。取消后停止签发新的入会凭证，已在会中的人不会被强制踢出；已签发的短期凭证也不会被立即撤销。'],
    [/会议码.{0,20}(?:分给|发给|给其他|再分配)|老房号|房号.*(?:分给|发给|转给)|旧链接|旧的会议码|重新分给|旧码|另.*(?:一场|会议室)|重用|复用/, '预约或取消过的会议码仍保留，不会再分配给另一场会议。'],
    [/列表.*(?:公用|大家|看到)|所有日程|整个预约列表|私有预约列表|别人.*(?:日程|修改)|私有/, '日程列表是私有的，只有创建人能查看和修改自己的预约或取消它。'],
    [/邀请.{0,2}发出去|入会邀请|邀请复制|复制(?:入会|会议)?邀请|邀请里|分享邀请|邀请发给|邀请.*带上|免登录|直接进会|怎么加入/, '复制的邀请包括标题、该次会议时间和链接。受邀者登录后凭会议码加入，分享链接不会公开创建人的私有日程。'],
    [/摄像头|扬声器|摄像机/, '入会前摄像头默认关闭。扬声器可以在入会前关闭，也可在会议中切换。'],
    [/一直转圈|等多久|延迟返回|等待时取消|取消加入|凭证.*多久/, '入会凭证请求最多等待 20 秒。等待时可以取消，迟到的响应不会让你自动进入房间。'],
    [/日期分组|本地日期|按.*日期/, '日程按查看者自己的本地日期分组显示。'],
    [/出席|出勤|签到/, '过去的预约只表示排过这场会，不能证明你实际出席。'],
    [/预留|位置|容量|坐满/, '预约不预留位置，实际加入时才检查容量和入会资格。'],
    [/快速|即时|约时间/, '快速会议用于立即开会；预约会议可先设定标题、开始时间、时长、时区及重复规则。'],
    [/最多.*(?:日程|预约)|保存多少/, '每位创建人最多保存 100 个预约日程。'],
    [/标题.*(?:字|长度|上限)/, '会议标题去掉首尾空白后不能为空，上限是 120 个字符，121 个字符会被拒绝。'],
    [/结束时间|最长多久|后天|最长.*小时|时长限制/, '结束时间必须晚于开始时间，单次预约时长最多 24 小时。'],
  ],
};

const features = [draw, multi, stats, meet, sheetHelp, watchHelp, backupHelp, ...catalogHelp];

function sourceHref(feature: Feature): string {
  const path = feature.path ?? `docs/product/${feature.doc}.md`;
  return `https://github.com/2017YANR02/cuberoot.me/blob/main/${path}`;
}

const referencesByFeature: Record<string, RegExp> = {
  'timer/double-zbll-trainer': /(?:最后一转|完整状态|打乱匹配|上下两层|包含\s*PLL|覆盖进度|离线包|缓存失败)/i,
  'timer/cross-trainer-difficulty': /(?:标为空|采样预算|目标深度|最优槽|候选底色|难度档)/,
  'collaboration/workspace': /(?:泳道|阶段条|里程碑|首尾相邻|总览视图)/,
  'community/shop': /(?:网络断.{0,12}预览|款式预览|购物车|待定价|混合币种|旧报价|优惠码)/,
  'sheet/access': /授权|仅受邀|副本|一般访问|公开访问|还能看|档位|外链|分享|资格|地址|留言|读|格子|单独|下载|链接|成员|权限|邀请|单元格|表格|表数|编辑|评论|导出|管理员|批注|XLSX|CSV/i,
  'apps/apple-watch-timer': /手表|四个当前值|四栏|计时|收件箱|原组|恢复组|记录号|成绩号|待传|名单|几把|删|新号|号码|[A-Z]+[-_]?[0-9]+|剩|迟到|重试|名单|手机号|凭据|确认|编号|UUID|同号|原包|列表里|回执|队尾|排头|旧包|封包|差[额异]|回单|重传|秒数|事务|入库|落盘|收据|三[栏项]|上次|变动|改动|对照|对账|回信|那笔|回了|沿用上条格式|[先后前]面那[条张]|没带号|上一轮|[哪第]一?笔|先发的|后发的|结果|记录|一条|同样快/i,
  'timer/cloud-backup': /上传|云端|云上|快照|上传动作|顺序|先后|对换|互换|成功|账号|交换|两端|失败|报错|云备份|次序|重试|哪份|取回|成败|赢家|来源|前后|倒序|本地|较晚|成绩时间/i,
  'community/draw': /名字一样|参赛号|抽取|中签|卡池|放回|球面|一轮连抽|重复|盲拧训练|预览|导入|名单|奖票|球上|奖位|中奖|票号|开奖|批间|联想|评级|揭晓|得奖|字母对/,
  'timer/multi-smart-cube-training': /ready|刷新|重载|轮换|魔方|网页|那颗|断开|计时位|成绩对应|准备状态|排队|队伍|误拨|观察|掉线|蓝牙|打乱|复盘|一颗|两颗|第三颗|面板|那颗/i,
  'timer/training-statistics': /明细|累计|成功率|平均(?:耗时|时间)|浏览器|正确率|均值|平均用时|对错|老记录|分母|编码|回想|干扰|开停表|三盲(?:纯)?计时|训练用时/,
  'collaboration/meet-scheduling': /四位码|进会|房号|会议码|凭证|入会|房间|预约|邀请|系列|网址/,
};
const outsideSupport = /带我去|跳转|(?:请|直接)打开|帮我打开(?![吗么])|^(?:打开(?!允许重复|这(?:个|条)链接(?:能|可|是否))|进入|去往)|(?:给我|发送).{0,4}(?:链接|网址)|入口在哪|翻译|写.{0,4}(?:代码|脚本)|帮我(?:取消|创建|报名|抽出)|帮我查|(?:我的|我自己的).{0,20}(?:有哪些|有多少|是多少|第几|怎么样)|Zoom|腾讯会议|Teams|中奖概率|期望值|[多少几]钱|是否收费|收费吗|退款|购买|开奖公告|获奖名单|报名费/i;

// Short second clauses can ask for a detail already supplied by the matching fact.
const detailFields: [RegExp, RegExp][] = [
  [/角.{0,5}(?:没|未)归位/, /顶面完成.{0,32}角块尚未归位/],
  [/谁(?:成功|失败)|(?:确定|判断|认定).{0,6}(?:哪|谁)/, /请说明哪个编号/], [/候选池|参加.{0,6}抽取|没显示到的票/, /整个候选池/], [/展示几(?:个|条)|多少条记录/, /最近 50 条/], [/几组|顺序如何/, /一组.*两组.*先角后棱/],
  [/路径.*解析/, /路径.*提取数字/], [/下一批|下批/, /批次之间/], [/说下来源|哪个号|哪一笔/, /授权|通用链接|说明哪个编号/], [/停表.*正确/, /没有自动判定/], [/权来自哪里|谁给我什么权限|权从哪来/, /授权|链接/], [/远程收回|旧副本/, /不能远程收回/], [/上限|最长/, /上限|最多/], [/记几次|第[二三2-9]次提交/, /首次|第一次|只记/],
  [/算分母|平均时|跨浏览器/, /不计入|浏览器/], [/最多看得|抽的范围/, /候选池/], [/总次数|扣掉|更早的/, /累计/],
  [/我的日程|日程是否/, /不会公开/], [/新凭证|新同学|领到入会凭证/, /停止签发/], [/允许重复|下次.*抽回/, /批次之间/], [/哪两段|哪几段/, /记忆加回想/], [/会记正确|自动判断.{0,8}正确/, /没有自动判定/], [/整轮|这轮判对|分母/, /算对|不计入/], [/分组/, /分组/], [/词库|没展示的词/, /候选池/], [/再来一轮/, /重开/],
];

export function featureHelp(question: string, history: readonly {role: string; content: string}[], watch?: WatchCheckpoint): AssistantAnswer | undefined {
  const q = question.trim();
  if (!q || q.length > 240 || outsideSupport.test(q)) return;
  const explicit = features.filter(feature => feature.topic.test(q) &&
    (feature!==multi || !/借出|借走|分发|分组|上手时间|人均|每人分/.test(q) || /蓝牙|智能|连接|计时位/.test(q)));
  if (explicit.length > 1) return;
  // Recover a scoped question after a failed reply. An unrelated turn or a
  // substantive answer without a product source ends the chain.
  let priorFeature: Feature | undefined;
  const priorQuestions: string[] = [];
  for (let i = 1; i < history.length; i++) {
    const user = history[i - 1], reply = history[i];
    if (user.role !== 'user' || reply.role !== 'assistant') {
      if (reply.role !== 'user') { priorFeature = undefined; priorQuestions.length = 0; }
      continue;
    }
    let topic = features.find(item => reply.content.includes(`${item.name} (${sourceHref(item)})`));
    // Older chat exports preserve the source chip's title immediately before the
    // table, while newer exports retain its URL. Anchor both to the same topic.
    if (!topic && priorFeature===watchHelp && receiptClarificationIds(reply.content).length) topic=watchHelp;
    if (!topic && reply.content.includes(watchHelp.name+'\n |') &&
        (watchHelp.topic.test(user.content) || (priorFeature===watchHelp && referencesByFeature[watchHelp.doc].test(user.content)))) topic=watchHelp;
    if (!topic && (!reply.content.trim() || /^现有证据未能支持可靠结论[，,]暂时无法确认[。.]?$/.test(reply.content.trim())) &&
        !outsideSupport.test(user.content)) {
      const named = features.filter(item => item.topic.test(user.content));
      if (named.length === 1) topic = named[0];
      else if (!named.length && priorFeature && referencesByFeature[priorFeature.doc]?.test(user.content)) topic = priorFeature;
    }
    if (topic !== priorFeature) priorQuestions.length = 0;
    priorFeature = topic;
    if (topic?.contextual) priorQuestions.push(user.content);
  }
  if (history.at(-1)?.role !== 'assistant') priorFeature = undefined;
  const feature = explicit[0] ?? priorFeature;
  if (!feature || feature.exclude?.test(q)) return;
  // Product guides explain behaviour. A request about a particular person's
  // award, a specific track, or an account change still needs its normal tools.
  if (catalogHelp.includes(feature) && /(?:帮我|替我|给我)(?:直接)?(?:删除|领养|上传|下架|恢复|下载)|(?:是谁|谁得了|哪些人获奖|查一下我的)|网易云|Spotify|QQ音乐/i.test(q)) return;
  // An unrelated standalone question can contain a generic term like “位置” or “下载”.
  // Carry unlabelled requests only when their grammar points back to the previous answer.
  const continuation = /^(?:那|这|它|他|她|我|把|如果|要是|要确认|可以|能否|能不能|能依靠|有没有|是不是|会不会|原来|原始|刚才|再|换|还有|也|反过来|相反|两人|两边|两把|每人|同一|同账号|后来|后准备|只|已经|还没|中间|会|第[一二]|什么时候|怎么|练到|练完|压着|到了|对于|隔天|切换|复制|直接粘|手机收到|云端|不想|不知道|成绩随包|连同|想让|想真的|所以|另外|改成|离开|所有者|撤掉|在手机|以后)/;
  const waiting = feature === watchHelp ? watch?.previous : undefined;
  const candidates=waiting?.unassignedReceipt ? waiting.receiptCandidates ?? waiting.awaiting :
    feature===watchHelp ? receiptClarificationIds(history.at(-1)?.content ?? '') : [];
  const identifiesReceipt = candidates.length>0 && q.split(/[，,。；;：:！？!?]/)
    .some(part => clarifiedReceiptId(part, candidates));
  if (!explicit.length && ((!identifiesReceipt && !continuation.test(q) && !referencesByFeature[feature.doc]?.test(q)) ||
      /世界纪[录錄]|世界排名|最近.{0,4}比赛|微信聊天|我的账单|世界杯|Google Sheets|iCloud 备份/i.test(q))) return;
  const continuesExample = priorFeature === feature && !/(?:另举|换个|新的)(?:一个)?(?:算例|例子)/.test(q);
  const related = continuesExample ? priorQuestions : [];
  if (watch && !continuesExample) watch.previous = undefined;
  if (feature === watchHelp && watch && !watch.previous && related.length) {
    // A restored conversation may have the transcript but no structured checkpoint.
    // Rebuild turn boundaries so deltas compare with the immediately preceding turn.
    for (const turn of related) {
      const replay:WatchCheckpoint={previous:watch.previous};
      watchScenario(turn,[],replay);
      if (replay.next) watch.previous=replay.next;
    }
  }
  const context = feature === watchHelp ? watchScenario(q, related, watch) : feature.contextual?.(q, related);
  if (feature === watchHelp && context && receiptClarificationIds(context).length) {
    const ids = receiptClarificationIds(context);
    return {answer:context, sources:[{id:'help:'+feature.doc,title:feature.name,href:sourceHref(feature),read:true}],
      clarificationOptions:ids.slice(0,5).map(label=>({label,reply:label}))};
  }
  if (feature === watchHelp && watch?.next && !watch.next.unassignedReceipt) {
    const countOnly = /(?:只|仅)(?:给|写|报|填|输出)(?:一个)?(?:整数|数字|数值)/.test(q);
    const idOnly = /待重试.{0,12}编号.{0,6}(?:只|仅)(?:写|给|报|输出)(?:编号|原串)/.test(q);
    const answer = idOnly ? watch.next.pending.join('、') || '无'
      : countOnly && /(?:确认入库|现存|已入库).{0,12}(?:多少|几把)/.test(q) ? String(watch.next.active.length) : undefined;
    if (answer !== undefined) return {answer,sources:[]};
  }
  const hits = feature === watchHelp && (context?.startsWith('本轮新增') || context?.startsWith('与上一轮相比')) ? [] : feature.facts.filter(([when]) => when.test(q));
  if (!hits.length && !context) return;
  // Defer an independent, unsupported follow-up to the regular answer path.
  const clauses = q.split(/[?？；;]|[，,]\s*(?=另外|顺便|以及|再问)/).map(part => part.trim()).filter(Boolean);
  const scenarioDetail = feature === backupHelp ? /(?:确定来源|哪台|哪端|哪份|谁|本地|写成|排.{0,4}台.{0,3}成功|备份为底)/
    : feature === watchHelp ? /(?:谁留下|留下谁|谁进谁出|变动|变化|差异|进出|新增|剩|编号|几把|余数|回滚|重建|哪条|在不在|列表|新增|新添|待办号|[三四][项栏]|差额|前后值|格式|(?:全|整张)表|前值|原格式|变更|库存|当前值|只说.*增减|写入结果|清空|旧包|待确认|空名单|两轮|确认落库|比较|更新存量|按相同口径|现在确认|说的是我上一轮)/ : /(?:外链|写成|资格|从哪来|靠.{0,6}哪(?:边|一))/;
  const text = [context, ...hits.map(([, explanation]) => explanation)].filter(Boolean).join('\n\n');
  if (clauses.slice(1).some(part => !hits.some(([when]) => when.test(part)) &&
      !(context && /(?:能.*(?:填|评论|编辑|看|改|访问|下载|打开)|哪一|云端|需.*申请|哪些操作|外链|旧网址|回滚|哪台|手机备份|写成|条数|现存|余数|还在|重建|能读)/.test(part)) &&
      !(context && scenarioDetail.test(part)) &&
      !detailFields.some(([when, evidence]) => when.test(part) && evidence.test(text)))) return;
  const id = 'help:' + feature.doc;
  return {
    answer: `${text} [[${id}]]`,
    sources: [{id, title: feature.name, href: sourceHref(feature), read: true}],
  };
}
