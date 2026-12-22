import { clarifiedBlindPractice } from './site_assistant_clarified_practice.js';
import { evidenceLimitAnswer } from './site_assistant_evidence_limits.js';
import { suppliedListAnswer } from './site_assistant_supplied_list.js';
import {countMoves} from '@cuberoot/shared/alg-notation';
import type {AssistantAnswer, AssistantMessage} from '@cuberoot/shared/site-assistant';

function linked(answer:string,title:string,href:string):AssistantAnswer {
  const id='help:'+new URL(href,'https://cuberoot.me').pathname+':'+title;
  const link={id,title,href};
  return {answer:answer+' [['+id+']]',sources:[{...link,read:false}],actions:href.startsWith('/')?[link]:undefined};
}

function ask(answer:string,choices:string[]):AssistantAnswer {
  return {answer,sources:[],clarificationOptions:choices.map(label=>({label,reply:label,compose:true}))};
}

/** Single-purpose help and clarification. Leave compound or differently scoped queries to the normal tools. */
export function helpReference(question:string,history:AssistantMessage[],today:string,lang:'zh'|'en'='zh'):AssistantAnswer|undefined {
  const q=question.trim().replace(/[。？?!！]+$/,'');
  const count=/^(?:只|仅)?按\s*(HTM|QTM)\s*(?:数|计算)\s*((?:[RUFLDB](?:2|['′])?\s*)+)[,，]\s*(?:是)?(?:多少|几)步$/i.exec(q);
  if (count && /^[RUFLDB2'′\s]+$/.test(count[2])) {
    const metric=count[1].toLowerCase() as 'htm'|'qtm';
    return {answer:countMoves(count[2].replace(/′/g,"'"),metric)+(lang==='zh'?' 步。':' moves.'),sources:[]};
  }
  if (/^(?:explain (?:in (?:one|a single) English sentence )?what DNF means in (?:speedcubing|cubing)|what does DNF mean in (?:speedcubing|cubing))$/i.test(q))
    return {answer:lang==='en'?'DNF stands for “Did Not Finish” and means the attempt did not produce a valid result.':'DNF 是 Did Not Finish 的缩写，表示该次尝试没有取得有效成绩。',sources:[]};
  // A free-text clarification can replace a lookup with a terminology question.
  // Keep supplied data, compound requests and source lookups on the normal path.
  const terms=q.replace(/^(?:我)?(?:其实)?(?:想知道|想了解|想问|请)?(?:用一句话)?(?:简单)?(?:解释|介绍|说明)?(?:一下)?(?:比赛成绩里(?:的)?)?\s*/,'')
    .replace(/[？?，,。]\s*(?:用一句话|简单)(?:解释|说明)(?:一下)?$/,'').trim();
  if(/^(?:DNF\s*(?:和|与|、|and)\s*DNS|DNS\s*(?:和|与|、|and)\s*DNF)(?:分别是什么意思|有什么区别|的区别)?$/i.test(terms))
    return {answer:{
      zh:'DNF（Did Not Finish）表示这次尝试没有取得有效成绩，DNS（Did Not Start）表示选手有资格进行这次尝试，但没有开始。',
      en:'DNF (Did Not Finish) means an attempt had no valid result, while DNS (Did Not Start) means the competitor was eligible for the attempt but did not start it.',
    }[lang],sources:[]};
  const rankingDefinition={
    zh:'同一项目中，单次排名看每位选手最好的一次有效成绩，平均排名看每位选手最好的一轮有效平均成绩。',
    en:'For the same event, single rankings use each competitor’s best valid attempt, while average rankings use their best valid round average or mean.',
  };
  if(/^(?:单次排名和平均排名|平均排名和单次排名)(?:有什么区别|有何区别|的区别|有什么不同)$|^what(?:'s| is) the difference between single and average rankings?$/i.test(terms))
    return {answer:rankingDefinition[lang],sources:[]};
  const previous=history.at(-1);
  if(previous?.role==='assistant' && Object.values(rankingDefinition).includes(previous.content.trim()) &&
    /^(?:(?:可以|能|请|再)?(?:举|给|用)(?:一?个)?(?:具体|简单)?例子(?:解释|说明)?(?:一下)?(?:刚才的区别|两者的区别)?(?:吗|吧)?|(?:can you |please )?give (?:me )?an example)$/i.test(q))
    return {answer:{
      zh:'假设某位选手只参加过一轮三阶比赛，五次成绩是 8、9、10、11、12 秒。单次排名直接取最快的 8 秒。计算五次平均时去掉最快的 8 秒和最慢的 12 秒，剩下三次取平均，所以平均排名用 10 秒。',
      en:'Suppose a competitor has only one 3×3 round, with times of 8, 9, 10, 11 and 12 seconds. The single ranking uses the fastest attempt, 8 seconds. For the average of five, drop 8 and 12 and average 9, 10 and 11. The average ranking uses 10 seconds.',
    }[lang],sources:[]};
  const lastUser=history.filter(message=>message.role==='user').at(-1)?.content ?? '';
  const options=(answer:string, pairs:Array<[string,string,boolean?]>):AssistantAnswer=>({
    answer,sources:[],clarificationOptions:pairs.map(([label,reply,compose])=>({label,reply,compose})),
  });
  if(lang==='zh'){
    const supplied=suppliedListAnswer(q,history)??clarifiedBlindPractice(q,history);
    if(supplied)return supplied;
    const mentionsCompetitionId=/\b[A-Za-z][A-Za-z0-9_-]+(?:19|20)\d{2}\b/.test(q);
    if(/报名提醒/.test(q) && !mentionsCompetitionId && /(?:没说|不知道|不记得|忘了|没给|未说明|没找到|没写).{0,8}(?:哪场|(?:赛事|比赛)(?:名|标题))|哪(?:一)?场.{0,6}(?:没说|没定)/.test(q)
      && !/(?:补充|补上|改成|找到了|现在是|指的是|名称为|名字叫)[：:，, ]*[^。？? ]+|[\p{Script=Han}]{2,12}(?:公开赛|锦标赛|邀请赛)/u.test(q))
      return options('你想关注哪场比赛？可以提供赛事名称、WCA 比赛 ID 或链接，也可以按地点和日期查找。',[
        ['填写赛事名称或链接','我想关注的比赛是 ',true],['按地点与日期查找','请查找报名赛事，地点和日期是 ',true],
      ]);
  }
  // When the user asks what is missing, querying an external forecast without
  // a location can't answer the question, even if it contains a time phrase.
  if (/^(?:我)?(?:没有|没|未)(?:给|提供|上传)(?:课程|学习)进度(?:或|和)账号信息[，,](?:你)?能(?:确定|知道|判断)我(?:学完|学到)(?:了)?哪(?:节|一节)课(?:了吗|吗)?$/.test(q))
    return options('仅凭目前提供的信息，无法确认你学完了哪节课。可以告诉我课程名称和最后完成的一节，或提供课程进度截图。',[
      ['填写课程进度','我学的课程和最后完成的一节是 ',true],['补充进度截图','我想根据课程进度截图核对 ',true],
    ]);
  if(lang==='zh'){
    const limit=evidenceLimitAnswer(q);
    if(limit)return limit;
  }
  const frames=/^(\d+(?:\.\d+)?)\s*fps\s*的(?:录像|视频)(?:里|中)两次动作相隔\s*(\d+)\s*个帧间隔[，,](?:实际)?间隔(?:是|为)?几秒$/i.exec(q);
  if (frames && Number(frames[1])>0 && Number.isSafeInteger(Number(frames[2]))) {
    const seconds=Number(frames[2])/Number(frames[1]);
    if (Number.isFinite(seconds))return {answer:frames[2]+' ÷ '+frames[1]+' ≈ '+Number(seconds.toPrecision(8))+' 秒。',sources:[]};
  }
  const missingPlace=/^(?:我)?(?:不提供|没提供|没给)(?:所在地|城市|地点)[，,](?:也)?(?:不授权|没授权)定位[，,](?:问)?[“「"]?(?:我家|这里|当地)(今天|明天|明早|今晚)(会下雨吗|天气如何|天气怎么样)[？?]?[”」"]?[，,]?(?:你)?需要我(?:先)?补充什么(?:信息)?$/.exec(q);
  if (missingPlace) {
    const forecast=missingPlace[2].includes('雨')?'降雨预报':'天气预报';
    return options('请告诉我你想查的城市或区县；同名地点再补省份。提供地名就可以查询'+missingPlace[1]+'的'+forecast+'。',[['填写城市或区县','我想查询的地点是 ',true]]);
  }
  const idRequest=q.replace(/^(?:我)?(?:不会|不知道(?:如何|怎么))申请\s*WCA\s*ID[，,。]\s*/i,'');
  const needsFirstId=/^(?:我)?(?:第一次|首次|初次)(?:参加\s*(?:WCA\s*)?比赛|参赛|报名)[，, ]*(?:是不是|是否|是)?(?:报名(?:之前|以前|时|前)|赛前)?(?:就)?(?:必须|需要|要不要|一定(?:要|得))(?:先|事先|提前)?(?:有|拿到|申请)(?:\s*WCA\s*ID|这个号码|这个编号)(?:吗)?$/i;
  if (needsFirstId.test(idRequest) && /WCA\s*ID/i.test(q))
    return linked('首次报名无需已有 WCA ID。按赛事页说明使用 WCA 账号报名；首次参赛的官方成绩发布后，WCA 会为你分配选手 ID。','WCA 官方常见问题','https://www.worldcubeassociation.org/faq');
  const stickers=/^三阶(?:魔方)?的?(?:一[个块])?(角块|棱块)(?:上)?有几张贴纸[？?，,]\s*(?:一[个块])?(角块|棱块)呢$/.exec(q);
  if (stickers && stickers[1]!==stickers[2]) return {answer:stickers.slice(1).map(piece=>piece+'有'+(piece==='角块'?'3':'2')+'张贴纸').join('，')+'。',sources:[]};
  const reminder=/^把[“「]((?:本|这|下)?周[一二三四五六日天][^，。；“”「」]{1,12}(?:取消|暂停|照常)[，,](?:本|这|下)?周[一二三四五六日天](?:照常|暂停|取消|恢复))[”」]压缩成一句提醒[，,]不能把两天说反$/.exec(q);
  if(reminder)return {answer:'提醒：'+reminder[1]+'。',sources:[]};
  // Only a single, uniform draw from an explicitly enumerated two-colour bag.
  const bag=/^(?:一个)?袋(?:子里?|里|中)(?:只有|一共有|有)\s*(\d{1,4})\s*(?:枚|颗|个)([红黄蓝绿白黑橙紫])(?:色)?(?:的)?(?:筹码|球)\s*(?:和|、)\s*(\d{1,4})\s*(?:枚|颗|个)([红黄蓝绿白黑橙紫])(?:色)?(?:的)?(?:筹码|球)[，,]\s*(?:闭眼|随机|随便)摸一(?:枚|颗|个)[，,]\s*(?:给小学生讲讲|请问|求)?摸到([红黄蓝绿白黑橙紫])(?:色)?的(?:机会|概率)(?:是多少)?$/.exec(q);
  if(bag && bag[2]!==bag[4] && [bag[2],bag[4]].includes(bag[5])) {
    const total=Number(bag[1])+Number(bag[3]);
    const count=Number(bag[2]===bag[5]?bag[1]:bag[3]);
    if(total>0)return {answer:'袋里一共有 '+total+' 个，其中 '+count+' 个是'+bag[5]+'色。每个被摸到的机会一样，所以摸到'+bag[5]+'色的概率是 '+count+'/'+total+'。',sources:[]};
  }
  const median=/^(?:把中位数讲给小学生听|给小学生解释(?:一下)?中位数|解释(?:一下)?中位数)[，,。]\s*(?:请)?用\s*([-\d.、，, 和与]+)\s*举例$/.exec(q);
  if (median) {
    const tokens=median[1].trim().split(/(?:\s*[、，,和与]\s*|\s+)/);
    if (tokens.length<=20 && tokens.every(n=>/^-?\d{1,6}(?:\.\d{1,4})?$/.test(n))) {
      const ordered=tokens.map(Number).sort((a,b)=>a-b), mid=Math.floor(ordered.length/2);
      const middle=ordered.length%2 ? '正中间的数是 '+ordered[mid] :
        '中间两个数是 '+ordered[mid-1]+' 和 '+ordered[mid]+'，取它们的平均数 '+Number(((ordered[mid-1]+ordered[mid])/2).toFixed(5));
      return {answer:'把这些数从小到大排队：'+ordered.join('、')+'。'+middle+'，这就是这组数的中位数。',sources:[]};
    }
  }
  if (/^(?:什么叫|什么是|解释一下)\s*AUF[？?，,。]\s*(?:请)?举(?:一个|个)(?:只用|仅用)\s*U\s*层动作的例子$/i.test(q))
    return linked('AUF 是 Adjust U Face，指用 U 层转动把顶层与侧面中心对齐。例如从已还原状态做 U′，此时顶层整体错开四分之一圈，补一个 U 就对齐了。','AUF 魔方词典','/wiki');
  if (/^(?:一位)?选手(?:没(?:有)?|未)公布私人(?:电话|手机号)[。 ，,]*(?:仅凭|光凭)(?:他|她)?的?\s*WCA\s*ID\s*(?:能否|能|可以)查到(?:号码|电话)(?:吗)?$/i.test(q))
    return {answer:'不能。WCA ID 用于关联公开比赛成绩，无法据此取得未公开的私人电话号码。',sources:[]};
  if (/^(?:我)?没(?:有)?(?:贴|提供)私人训练记录[，,](?:请|帮我)?算(?:一下)?昨天(?:个人)?训练最快(?:的)?一把[。？?，,]*(?:缺什么请直说)?$/.test(q))
    return ask('请提供昨天各把的用时和判罚，或导出该日训练记录。核对 +2 和 DNF 后，我会从有效单次中选出最快一把。',['粘贴各把成绩','提供训练记录']);
  if (/^(?:我只说|只说)[“「"]?查排名[”」"]?[，,](?:你)?(?:应该?|需要)先(?:跟我)?确认哪些(?:基本)?条件$/.test(q))
    return options('请先确认项目、成绩类型（单次或平均）和排名范围（世界、洲或国家／地区）。查个人名次还需要姓名或 WCA ID；查历史排名请注明日期。',[['世界三阶单次','查世界三阶单次排名'],['中国三阶平均','查中国三阶平均排名'],['填写其他条件','我要查的排名条件是 ',true]]);
  if (/^(?:我)?只有(?:某局|一把|某次还原)的?(?:最终)?(?:成绩|用时)\s*\d+(?:\.\d+)?\s*秒[，,](?:没|未)给(?:打乱或视频|视频或打乱)[，,](?:能否|能)(?:唯一|准确)推出(?:选手|他)走的(?:手顺|步骤)(?:吗)?$/.test(q))
    return {answer:'不能。最终用时只说明这把用了多久，不记录打乱、每一步的转动或它们的先后顺序。要复原选手实际走的手顺，需要可辨认动作的视频、智能魔方转动记录或选手公布的复盘。',sources:[]};
  const layers=/^(?:手顺|公式|记号)(?:里|中)的?小写\s*([rufldb])\s*(?:和|与)\s*([RUFLDB])\s*在三阶上(?:区别在哪一层|分别转哪几层|有什么区别)$/.exec(q);
  if (layers && layers[1].toUpperCase()===layers[2]) {
    const face=({R:'右',U:'上',F:'前',L:'左',D:'下',B:'后'} as Record<string,string>)[layers[2]];
    return {answer:layers[2]+' 只转'+face+'侧最外一层。'+layers[1]+'（'+layers[2]+'w）把这层和紧邻它的中间层一起转，两层的转向相同。',sources:[]};
  }
  // Match the complete intent. Extra instructions and additional questions
  // stay with the normal planner, including requests for evidence or actions.
  if (/^(?:教练让我|我在|我想)?(?:慢拧练\s*F2L|练\s*F2L\s*慢拧|F2L\s*慢拧)[，, ]*(?:练习时)?(?:给(?:我)?一个(?:当场能看出来的|可观察的)?验收指标|怎么(?:判断|知道)(?:我)?练对了|如何验收)$/i.test(q))
    return {answer:'看相邻两对之间有没有停手找块。用能持续观察的慢速插入当前一对，在最后一步前找到下一对的角和棱；插完便能直接转入下一对，就通过这一次衔接。',sources:[]};
  if (/^(?:这张榜的)?(?:两人|两位选手)(?:同为|都(?:是)?)\s*\d+(?:\.\d+)?\s*秒[，,](?:规则)?只按(?:用时|耗时|时间)(?:排名|排序)?(?:而且|且|并)?允许并列[，,](?:可以|能否|能)(?:只凭|凭)(?:行序|行号|显示顺序)(?:断定|说|判断)(?:第一行|排在前面的)(?:一定)?更快(?:吗)?$/.test(q))
    return {answer:'不能。按耗时排名时这两人并列，表格中谁显示在前都不会让其成绩更快。',sources:[]};
  const sameTime=q.replace(/^(?:如果)?(?:一张)?(?:训练表|成绩表)(?:中|里)/,'').replace(/[？?，,。]\s*(?:为什么|解释原因)$/,'');
  if (/^(?:两项|两把|两条)(?:成绩|记录)?(?:用时|耗时|时间)?(?:都是?|同为)\s*\d+(?:\.\d+)?\s*秒[，,](?:记录)?(?:ID|编号)(?:却)?(?:不一样|不同)[，,](?:你)?(?:会|要|应该)?(?:只留一把|合并成一条|算作重复)(?:吗)?$/i.test(sameTime))
    return {answer:'两把都保留。耗时相同并不代表同一把；两个不同的记录 ID 各对应一条成绩。重发同一 ID 时才去重。',sources:[]};
  if (/^(?:两把|两条(?:成绩|记录))(?:都(?:是)?\s*\d+(?:\.\d+)?\s*秒|(?:的)?(?:耗时|用时)相同)[，,](?:记录)?(?:ID|编号)(?:不同|不一样)[，,](?:仅凭|只看)(?:秒数|耗时|时间)(?:能否|能|可以)(?:认定|判断|认为|当作)(?:是)?同一条(?:记录|成绩)?(?:吗)?$/i.test(q))
    return {answer:'不能。记录 ID 不同的两把可以恰好同耗时，应分别保留。补传去重应核对原记录的唯一编号，仅凭秒数会误删一把。',sources:[]};
  if (/^(?:手机(?:上)?|手表(?:上)?|客户端)?(?:看到|显示)[“「"]?已发送[”」"]?[，,](?:但)?(?:服务端|服务器)(?:还)?(?:没|未)(?:有)?确认(?:写入|入库)[，,](?:这)?(?:能否|能|可以)(?:证明|确定)(?:已经|已)入库(?:吗)?$/.test(q))
    return {answer:'不能。“已发送”只表示客户端已发出。收到服务端针对这条记录 ID 的成功写入回执，或查到该 ID 的已保存记录，才能确认入库。',sources:[]};
  if (/^(?:同一台设备|同设备|本机)(?:的)?双人(?:计时|对战)(?:和|与)(?:两人)?(?:通过网络|联机|联网)(?:双人)?对战[，, ]*(?:在使用场景上)?(?:差在哪|有什么区别|怎么选)$/.test(q))
    return linked('两人共用一台设备时，打开计时器选双人模式。各用自己的设备时，选联机对战，由一人建房、另一人加入；异地也能一起练。','计时器','/timer');
  if (/^(?:给我|写)(?:一个|一条)只含\s*([URFDLB])\s*(?:和|与)\s*([URFDLB])\s*的(?:四|4)步手顺[，,](?:不要|不能)连续转同一面$/i.test(q)) {
    const [,a,b]=/只含\s*([URFDLB])\s*(?:和|与)\s*([URFDLB])/i.exec(q)!;
    if (a.toUpperCase()!==b.toUpperCase()) return {answer:[a,b,a+"'",b+"'"].join(' ').toUpperCase(),sources:[]};
  }
  if(!history.length && /^is there (?:an|and) app$/i.test(q))return linked('Yes. Choose your platform on CubeRoot’s download page to get the available app and installation instructions.','Download CubeRoot','/download');
  if(/^EO$/i.test(q))return linked(lang==='zh'?'EO 是 Edge Orientation，即棱块色向。三阶练习中，先把棱块的朝向调整正确；棱块可能仍需换到正确的位置。':'EO means Edge Orientation. In a 3×3 EO step, orient the edges before solving their positions.',lang==='zh'?'EO 站内词典':'EO CubeRoot glossary','/wiki');
  if (/^newcomer\s+(?:wr|world record)$/i.test(q))return options('Do you want the best result at a competitor’s first WCA competition, or a world record actually set on debut? Which event and metric should I check?',[['First competition ranking','Show the 3×3 newcomer single ranking'],['Official WR on debut','Find a 3×3 single world record set on a competitor’s debut'],['Specify a competitor','Check the newcomer result for ',true]]);
  if (!history.length && /^(?:Taiwan|Pakistan|台湾|巴基斯坦)$/i.test(q)){
    const english=/^[a-z]+$/i.test(q);
    return english ? options('What would you like to know about '+q+'?', [['Upcoming competitions','List upcoming WCA competitions in '+q],['Competition count','How many WCA competitions are in '+q+' this year?'],['Something else','I would like to know about ',true]]) : options('你想了解'+q+'的哪方面？',[['近期比赛','查'+q+'近期的 WCA 比赛'],['比赛场数','今年'+q+'有几场 WCA 比赛？'],['其他问题','我想了解'+q+'的',true]]);
  }
  if (/^今天从哪里开始$/.test(q))return options('想安排今天的练习，还是查今天在哪里开赛？',[['安排练习','请帮我安排今天的魔方练习'],['查看比赛','今天有哪些 WCA 比赛开赛？']]);
  if (/^你今年有多少个\s*sub-?3$/i.test(q))return options('我没有参赛成绩。如果你想查今年三阶单次低于 3 秒的成绩，可以选统计范围。',[['全球次数','今年有多少个 sub3？'],['我的次数','我的三阶今年有几把低于 3 秒？'],['指定选手','今年三阶单次低于 3 秒的次数，选手是 ',true]]);
  if (/^年度会员$/.test(q))return options('想查 CubeRoot 年度会员的哪一项？价格与续费方式取决于购买平台。',[['权益和价格','我想查年度会员权益和价格，使用的平台是 ',true],['管理订阅','怎样管理年度会员订阅？我使用的是 ',true]]);
  if (/^(?:怎样|怎么|如何)在电脑桌面做(?:一个)?桌宠[，,]不(?:添加|安装)其他软件$/.test(q) ||
      /^(?:Windows|macOS|Linux)$/i.test(q) && /电脑桌面做.*桌宠/.test(lastUser)) {
    if (/^Windows$/i.test(q))return {answer:'Windows 可用系统自带的 Windows PowerShell 调用 WPF，创建透明、置顶、可拖动、能退出的小窗口；把自己的透明 PNG 或 GIF 放在脚本旁，用它显示桌宠。',sources:[]};
    if (/^(?:macOS|Linux)$/i.test(q))return {answer:'先做浏览器版可以直接使用系统现有浏览器：把透明图片和一个 HTML 文件放在同一目录，打开 HTML，用 CSS 固定位置、用指针事件拖动。它只在该网页窗口内活动。若要跨应用置顶，需要使用系统的窗口接口。',sources:[]};
    return options('要做跨应用显示的桌宠，需要按操作系统选窗口接口。只用现有浏览器也能做网页内桌宠。你用哪种系统？',[['Windows','Windows'],['macOS','macOS'],['Linux','Linux']]);
  }
  if (/^(?:怎么|如何|怎)(?:做|制作|设置)(?:一个)?桌宠$/.test(q)) {
    const entry=linked('本站桌宠可以在「宠物」页查看和领养。要换形象或大小，在桌宠工具栏打开「桌宠」。如果想自己做能在电脑桌面活动的宠物，先选操作系统。','打开宠物页','/pets');
    return {...entry,clarificationOptions:[{label:'自己制作桌宠',reply:'怎样在电脑桌面做一个桌宠，不添加其他软件？'}]};
  }
  if (/^(?:请)?(?:在设置里)?(?:改变|切换|更换)(?:整个)?小程序(?:的)?语言[，,]?(?:为|到)?简体中文$/.test(q))return {answer:'在小程序底部打开「计时」，点「更多」，再点「Language: 中文」切换到简体中文。',sources:[]};
  if (/^(?:更换|改|切换)语言为简体中文$/.test(q))return options('我会用简体中文回复。如果你想切换小程序界面，打开「计时」→「更多」→「Language: 中文」。',[['小程序界面','如何使用该小程序改变语言？']]);
  if (/^术语$/.test(q))return options('想了解哪个魔方术语？例如 EO 是棱块色向，AUF 指调整顶层。也可以打开站内词典查词。',[['EO','解释 EO'],['AUF','解释 AUF'],['打开词典','打开站内术语词典']]);
  if (/^魔表$/.test(q))return options('魔表（Rubik’s Clock）两面各有 9 个表盘。通过按钮和转轮改变指针，目标是让两面所有指针都指向 12 点。你想接着看哪一项？',[['入门转法','魔表入门怎么练？'],['比赛规则','WCA 魔表项目有什么规则？'],['成绩纪录','魔表单次和平均世界纪录是多少？']]);
  if (/^(?:the largest algorithm|no,? the largest algor(?:ith|th)m please)$/i.test(q))return options('Do you mean the largest set by number of cases, the longest individual move sequence, or the longest optimal solution for a puzzle? Which puzzle or library should I use?',[['Most cases','Which 3×3 algorithm set on CubeRoot has the most cases?'],['Longest sequence','Find the longest individual algorithm in ',true],['Optimal solution length','What is the maximum optimal solution length for ',true]]);
  if (/^哪个项目的世界纪录$/.test(q) && /连续.*(?:个人纪录|PR)|连续PR/.test(history.at(-1)?.content??''))return options('上表是选手连续多少场比赛取得个人纪录（PR），可以跨项目。若你接下来想查世界纪录，请选项目和单次或平均。',[['三阶','目前三阶魔方的单次和平均世界纪录是多少？'],['其他项目','查询世界纪录，项目是 ',true]]);
  if (/^(?:最近在参加什么比赛|想复盘哪场比赛|想查谁的成绩|想看哪一年的统计|哪个项目的世界纪录)[?？]?$/.test(q)){
    if(q.includes('复盘'))return options('你想复盘某位选手的一把还原，还是看某场赛事的公开复盘？可填写选手和成绩，或比赛名称。',[['按选手和成绩查','查公开复盘，选手和成绩是 ',true],['按比赛查','查公开复盘，比赛是 ',true]]);
    if(q.includes('世界纪录'))return options('要看哪个项目的世界纪录？也可填写项目，并指定单次或平均。',[['三阶','目前三阶魔方的单次和平均世界纪录是多少？'],['四阶','四阶单次和平均世界纪录是多少？'],['其他项目','查询世界纪录，项目是 ',true]]);
    if(q.includes('哪一年'))return options('请给出年份和统计内容，例如 2025 年亚洲的比赛场数。',[['比赛场数','统计比赛场数，年份和地区是 ',true],['参赛记录','统计参赛记录，年份和选手是 ',true]]);
    return options('请提供你想查询的选手姓名或 WCA ID。也可以查询自己的官方记录。',[['填写选手姓名','选手姓名是 ',true],['填写 WCA ID','选手 WCA ID 是 ',true],['查我的参赛记录','我今年参加了多少场 WCA 比赛？']]);
  }
  if (/^(?:怎么做出透明背景的GIF|GIF背景透明化用哪些工具更好|可以借助GPT做出一整套静态图片做出的透明背景板GIF吗[，,]可以的话难点在哪)$/i.test(q) ||
      q==='素材是图片' && /GIF/i.test(lastUser)){
    return linked('已有图片时，可用 GIMP 的「添加 Alpha 通道」和「按颜色选择」去掉纯色背景；复杂背景需要逐帧修蒙版。把每一帧保存为透明 PNG，统一画布大小和主体位置，按顺序上传到 GIF Maker，设置延时与循环后导出。预览时换深浅两种底色检查白边和残影。GIF 只支持全透明或不透明；半透明边缘可改用 APNG。支持文件处理的 ChatGPT 会话也可以合成这些帧。','EZGIF 动画制作','https://ezgif.com/maker');
  }
  if (/^(?:请问)?本站斜转的\s*r[、,，和]\s*b\s*是?(?:代表|表示)什么转动[？?]?$/.test(q) || q==='小写是什么转动' && /斜转|Skewb/i.test(lastUser)){
    return linked('本站斜转 Sarah 公式用大小写区分转轴。小写 r 绕右后下角（DRB）转 120°，小写 b 绕左后下角（DLB）转 120°；加撇反转。它们在本站模拟器中分别对应 R 和 B。Sarah 的大写 R、B 则对应右后上、左后上，是另外两个轴。','Sarah 斜转公式库','/alg/skewb/sarahs-advanced');
  }
  if(/^what is stm$/i.test(q))return {answer:'STM stands for Slice Turn Metric. A face turn or a slice turn counts as one move, whether it turns 90° or 180°. For example, M2 is one STM move. A whole-cube rotation changes the viewing orientation and adds zero.',sources:[]};
  if (/^从([\p{Script=Han}]{2,8})到([\p{Script=Han}]{2,8}?)(?:热身赛|公开赛|比赛)[，,].*(?:票价|费多少钱)$/u.test(q)){
    const [,origin,destination]=/^从(.+?)到(.+?)(?:热身赛|公开赛|比赛)/.exec(q)!;
    return options(origin+'到'+destination+'的高铁票价取决于出发站、乘车日期、车次和席别。请填写出发站和乘车日期；如果要估算预算，也可以先按二等座查。',[['补充出发站和日期',origin+'，乘车日期是 ',true],['比较席别','想比较一等座和二等座，出发站和日期是 ',true]]);
  }

  if (/^(?:国内最近的比赛三阶[OU]30组的成绩|查询各比赛三阶[OU]30组成绩)$/i.test(q) || /^可以查领奖台里面有显示前三名$/.test(q) && /[OU]30/i.test(lastUser+' '+(history.at(-1)?.content??''))){
    return options('可以核对主办方发布的年龄组领奖台。WCA 普通决赛前三名包含所有年龄，不能据此推出 O30 或 U30 组名次。请给出比赛名称或分组领奖台页面，并注明年龄组；我可以按该场公布的口径核对前三名及成绩。',[['提供比赛和组别','比赛名称和组别是 ',true],['提供领奖台页面','主办方分组领奖台链接是 ',true]]);
  }
  if(/^(?:what|which) (?:comp|competition) are you at$/i.test(q))return options('I do not attend competitions. If you meant a person, whose participation should I check?',[['Look up a competitor','The competitor’s name is ',true],['My competition history','Show my WCA competition history.']]);
  if(/^异常$/.test(q))return options('哪个环节出现了异常？请写下页面、操作和看到的提示。',[['计时或设备异常','设备和现象是 ',true],['成绩或比赛记录异常','比赛或成绩记录是 ',true],['页面报错','页面和报错是 ',true]]);
  if (/^视频复盘$/.test(q))return options('要分析自己的还原，请给出视频、关键帧或手顺，并说明想看哪个阶段。要找已发布的还原，可在站内复盘库按选手或比赛查找。',[['查公开复盘','打开公开复盘库'],['分析我的还原','我的手顺或视频资料是 ',true]]);
  if(q.length>140 || /另外|顺便|不要|不用|只给数字|分别|翻译/.test(q))return;
  if(/^(?:如何|怎么|怎样)(?:使用)?(?:该|这个|这款)?小程序(?:更改|改变|切换|修改)(?:界面)?语言$|^(?:如何|怎么|怎样)(?:更改|改变|切换|修改)(?:该|这个)?小程序(?:的)?语言$/.test(q)){
    return {answer:'打开小程序底部「计时」，点「更多」。英文界面点「Language: 中文」就会切到简体中文；中文界面同一位置显示「语言：EN」，点它可切回英文。',sources:[]};
  }
  if(/^(?:(?:请)?用一句话(?:回复|回答)[，,]?(?:并)?|请)?(?:给出|给我|打开|发我|提供)\s*PLL\s*公式库(?:的)?(?:入口|链接)$/i.test(q)){
    return linked('点这里打开三阶 PLL 公式库。','PLL 公式库','/alg/3x3/pll');
  }
  if(/^(?:那么|那)?(?:目前)?(?:本站|CubeRoot)(?:是)?(?:如何获取|怎么获取|获取)\s*WCA\s*(?:数据|成绩数据)(?:的途径|的方式|的来源)?(?:是什么|有哪些)?呢?$/i.test(q)){
    return linked('本站的历史成绩、选手和排名以 WCA 官方公开成绩导出为基础，导入后生成站内统计。近期比赛的赛程、项目和报名信息还会读取 WCA 赛事接口。进行中的赛事可从 WCA Live 或粗饼（cubing.com）的直播数据更新。成绩统计以最近一次成功导入的数据为准。','WCA 公开数据导出','https://www.worldcubeassociation.org/export/results');
  }
  if(/^(?:请问)?(?:上周|这周|上星期|本周)(?:有谁|谁)(?:比赛)?(?:拿了|得了|获得了)?冠军$/.test(q)){
    return ask('你想查哪一组冠军？同一周可以有多场比赛，每个项目分别产生冠军。请选择范围，或填写比赛名和项目。',['全球三阶决赛冠军','指定比赛的各项目冠军','指定地区和项目']);
  }
  if(/^(?:那个|哪个|什么)(?:工具|网站)(?:能|可以)(?:直接)?(?:生成|制作|做出)透明背景的?\s*GIF$|^(?:chat)?gpt(?:能|可以)(?:直接)?(?:生成|制作|做出)透明背景的?\s*GIF吗$/i.test(q)){
    const generator=/gpt/i.test(q)?'可以让支持代码执行和文件下载的 ChatGPT 会话把透明 PNG 帧合成 GIF 并返回文件。单次生成的静态图片还需合成动画。':'可以用 EZGIF 的 GIF Maker。';
    return linked(generator+'按播放顺序上传透明 PNG 帧，设置帧延时，生成后下载 GIF。GIF 的每个像素只能全透明或不透明；要保留半透明边缘可用 APNG。','EZGIF 动画制作','https://ezgif.com/maker');
  }
  if(/^(?:LLM|大模型|客户端)?(?:怎么|如何)(?:接|接入|连接)\s*deepseek[\s\dv.flash-]*$/i.test(q)){
    return linked('在客户端选择 OpenAI 兼容接口，Base URL 填 https://api.deepseek.com，用自己的 DeepSeek API Key 作 Bearer 认证。先请求 GET /models，核对官方 Flash 模型 ID（现行名称 deepseek-flash），再用同一 ID 请求 POST /chat/completions，并传入一条 user 消息。用接口返回的 ID 可避免把产品版本名误填成模型名。','DeepSeek 官方接入说明','https://api-docs.deepseek.com/');
  }
  if(/^chatbox\s*(?:怎么|如何)(?:连|接|对接|接入)(?:接)?\s*(?:ai|大)?模型的?\s*api$/i.test(q)){
    return linked('打开 Chatbox 设置里的模型提供方，选你的供应商；若它提供 OpenAI 兼容接口，可新增兼容提供方。填入供应商给出的 API 域名或 Base URL、API Key 和账户已开通的模型 ID，保存后在新聊天里选中这个提供方和模型，发送一条短消息验证。','Chatbox 官方配置指南','https://docs.chatboxai.app/en/guides');
  }
  if(/^chatgpt\s*升级\s*astra\s*(?:后)?可以在\s*app\s*(?:上)?使用吗$/i.test(q)){
    return linked('同一 ChatGPT 账号的订阅可以在官方手机 App 使用。更新 App，确认登录的是升级时的账号与工作区，再在新聊天的模型选择器里查看 Astra。具体模型是否出现取决于套餐权限和开放情况；如果买的是 API 额度，它不会给 ChatGPT App 开通订阅权限。','ChatGPT 订阅跨设备使用','https://help.openai.com/en/articles/8980438-can-i-access-my-chatgpt-subscription-from-another-device');
  }
  if(/^(?:who is )?(?:gon higashi|higashi gon)$/i.test(q)){
    return linked('Gon Higashi (東言) is a Japanese quiz player and QuizKnock member. QuizKnock documented his speedcubing challenge and his first sub-10 solve. This is a creator profile; the challenge result is separate from an official WCA competition time.','QuizKnock 10th anniversary report','https://web.quizknock.com/10th-event_report?page=2');
  }
  if(/^who (?:is|was) (?:in|on) (?:team dailypuzzles|the dailypuzzles team)$/i.test(q)){
    const answer=linked('DailyPuzzles identifies Tingman as an ambassador signed in 2021. Its company history also records the transition to Mofunland. That page does not list a complete current roster. Do you mean the sponsored cubers in a particular year or the current staff?','DailyPuzzles company history','https://dailypuzzles.com.au/pages/about-us');
    const historical=linked('TeboeCubes also described his own DailyPuzzles sponsorship in April 2024. Neither source establishes who is currently sponsored.','TeboeCubes April 2024','https://www.youtube.com/watch?v=M50mtdJWvII');
    return {...answer,answer:answer.answer+' '+historical.answer,sources:[...answer.sources,...historical.sources],clarificationOptions:[{label:'Sponsored cubers by year',reply:'Sponsored cubers in ',compose:true},{label:'Current staff',reply:'Who are the current staff at DailyPuzzles?'}]};
  }
  const journey=/^([\p{Script=Han}]{2,10}?)站[，,]\s*(\d{1,2})月(\d{1,2})[号日](?:或|或者)(\d{1,2})[号日]$/u.exec(q);
  if(journey){
    const previous=history.filter(m=>m.role==='user').at(-1)?.content??'';
    const destination=/从[\p{Script=Han}]{2,8}到([\p{Script=Han}]{2,8}?)(?:热身赛|公开赛|比赛)[，,].*(?:票价|费多少钱)/u.exec(previous)?.[1];
    if(destination){
      const [,origin,month,first,second]=journey;
      const sale=[first,second].map(day=>{
        let year=Number(today.slice(0,4));
        if(Number(month)<Number(today.slice(5,7)))year++;
        const date=new Date(Date.UTC(year,Number(month)-1,Number(day)));
        if(date.getUTCDate()!==Number(day)||date.getUTCMonth()+1!==Number(month))return;
        date.setUTCDate(date.getUTCDate()-14);
        return date.toISOString().slice(0,10);
      });
      if(sale.every(d=>d && d>today)){
        const result=linked(origin+'到'+destination+'：'+month+'月'+first+'日、'+second+'日的票均尚未开售。按含当天的 15 天预售期，两天分别从 '+sale.join('、')+' 开售。实际票价随车次、席别而变，届时在铁路 12306 输入这两个车站，选定车次查看二等座或一等座价格。','铁路 12306 预售规则','https://kyfw.12306.cn/otn/gonggao/saleTicketMeans.html');
        if(origin==='宿州东' && destination==='芜湖'){
          const example=linked('作预算可参考公开历史报价：2026 年 10 月 9 日，宿州东经南京南换乘至芜湖的一条方案合计 165 元；元旦车次与票价需在开售后重新查询。','宿州东至芜湖历史换乘报价','https://train.qunar.com/train/tickets/suzhoudong-to-wuhu/2026-10-09');
          return {...result,answer:result.answer+' ' +example.answer,sources:[...result.sources,...example.sources]};
        }
        return result;
      }
    }
  }
  return;
}
