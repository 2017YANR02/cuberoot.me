import {assistantPhraseWords} from '@cuberoot/shared/site-assistant';

const invitationWords=assistantPhraseWords(`帮我 请 写 一段 一条 介绍 校园 魔方社团 魔方社 社团 的 招新 招募 文案 消息 语气 自然 一点 欢迎 零基础 要让 不会 复原 的 人 也 敢 来 同学 新手 给 写个 简短 友好 write a warm short welcoming introduction invitation for recruiting members to cubing cube club students who have never solved one beginner friendly`);
/** Common single-turn requests. Extra instructions or a personalised brief go to the writer. */
export function introductoryAdvice(question:string,lang:'zh'|'en'):string|undefined {
  const q=question.normalize('NFKC').trim().replace(/[.!?。！？]+$/u,'');
  const zh=lang==='zh';
  const invitation=/招新|招募|invitation|recruiting/i.test(q) && /魔方社|cub(?:e|ing) club/i.test(q);
  if(invitation && invitationWords(q.toLowerCase()))return zh
    ? '想试试亲手还原一个魔方吗？欢迎来魔方社！第一次拿起魔方也可以来，喜欢琢磨手顺、想找人交流的同学也欢迎。带上你最好奇的那个问题，我们一起拧拧看。'
    : 'Ever turned a cube a few times and wondered how anyone gets it back together? Come say hello at our cubing club. Whether you’re curious about your first solve or want to swap a favourite trick, you’re welcome here.';
  if (/^compare the advantages and disadvantages of focused practice and spaced practice$/i.test(q))
    return zh?'专注练习是把注意力放在一个技能上，容易发现具体错误，但反复做熟悉案例也可能掩盖不足。间隔练习把复习分散在不同日子，有助于检验记忆，但每次可能要重新热身。两者可以结合：今天专心练一条手顺，过几天再凭记忆做一遍。':'Focused practice means giving one skill your full attention. It helps you notice and correct a specific mistake, though repeating one familiar case can hide gaps. Spaced practice means returning to a skill across sessions. It tests recall and helps retention, though each session may need a warm-up. They can be combined: practise one tricky case attentively today, then try it from memory later in the week.';
  if (/^每周一三五晚上各学半小时,帮我分配新学、练习和复习$/.test(q))
    return zh?'周一学新内容 15 分钟、做练习 10 分钟、合上资料回忆 5 分钟。周三先复习 10 分钟，再练 15 分钟，最后用 5 分钟补一个知识点。周五用 5 分钟看新例子、15 分钟独立应用、10 分钟重做本周错过的地方。每晚合计 30 分钟。':'Monday: 15 minutes learning, 10 practising and 5 recalling. Wednesday: 10 minutes reviewing, 15 practising and 5 learning. Friday: 5 minutes on a new example, 15 applying it independently and 10 reviewing difficulties. Each evening totals 30 minutes.';
  const draw=/^袋里有([一二三四五六七八九]|\d{1,3})红([一二三四五六七八九]|\d{1,3})蓝,随便摸一颗,(红|蓝)色的概率怎么讲给新手$/.exec(q);
  if(draw) {
    const count=(v:string)=>/^\d+$/.test(v)?Number(v):'零一二三四五六七八九'.indexOf(v);
    const red=count(draw[1]),blue=count(draw[2]),total=red+blue;
    if(total>0) {
      const hits=draw[3]==='红'?red:blue;
      return zh ? `袋子里一共 ${total} 颗球，其中 ${hits} 颗是${draw[3]}色。如果每颗被摸到的机会相同，摸到${draw[3]}球的概率就是 ${hits}/${total}。分子数符合条件的球，分母数所有的球。` : `There are ${total} balls, including ${hits} ${draw[3]==='红'?'red':'blue'} ones. With an equally likely draw, the probability is ${hits}/${total}.`;
    }
  }
  if (/^(?:我每周有\s*(?:3|三)\s*个晚上可以学习,帮我制定一个循序渐进的学习计划|I have three evenings each week to study[.] Help me create a gradual learning plan)$/i.test(q))
    return zh?'每周把三个晚上分给新学、应用和复习。第一晚选一个小目标，学完后合上资料，用自己的话解释。第二晚先回忆，再独立完成一道相关练习，记下卡住的地方。第三晚重做错题，并用一个新例子检验自己。第一周从基础开始；第二周加入一个新知识点；第三周把两周的内容混合练；第四周用同难度的新任务复测。能独立完成再提高难度。':'Use the three evenings for learning, practice and review. On night one, learn one small idea and explain it from memory. On night two, use it on a new task and note what stopped you. On night three, revisit the difficulty and try another example unaided. Start with fundamentals in week one, add a new idea in week two, mix the two in week three and test yourself on unfamiliar material in week four. Increase difficulty once you can work independently.';
}
