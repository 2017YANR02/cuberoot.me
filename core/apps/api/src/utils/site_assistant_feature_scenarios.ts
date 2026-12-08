import type { QueryScope } from './site_assistant_context.js';

export interface WatchCheckpoint {
  previous?: Extract<QueryScope, {kind: 'watch'}>;
  next?: Extract<QueryScope, {kind: 'watch'}>;
}

// These are user-supplied examples, never live account, device or permission state.
type Role = 'viewer' | 'commenter' | 'editor';
const roles: Role[] = ['viewer', 'commenter', 'editor'];

function statedRole(text: string): Role | undefined {
  // A transition names both the previous and the next role. Only its destination applies.
  text = text.split(/(?:切|拨|调|改|升|降|退|提)(?:回|为|至|成|到)|提高(?:一级)?到/).at(-1)!;
  if (/评论|批注|留言|能评|可评/.test(text)) return 'commenter';
  if (/(?:公开|通用)查看链接|只读|能看不能写|只让读|允许查看|到查看|(?:公众|链接|通用).{0,6}(?:给了|的)查看|查看者|仅供查看|只(?:给|允许)(?:查看|看)|为查看|^查看$|可看|可查看|只能读|只能看|仅查看|浏览|只让看|只给管理员看/.test(text)) return 'viewer';
  if (/编辑|能改|能写|可写|能填|可以填|改内容|允许修改|可以修改|开放填写|允许写/.test(text)) return 'editor';
}

export function sheetScenario(q: string, prior: string[]): string | undefined {
  if (!/表格|通用|链接|成员|授权|权限|受限|编辑|只读|评论|邀请|移除|管理员|导出|下载|身份|角色|填|格子|外链|分享|地址|资格|网址|访问|档位|备注|能读|写入|修改|改数字|批注|能.{0,8}(?:访问|看|读|保存)|这时呢/.test(q)) return;
  // Maintain distinct general and member grants. A later change to one cannot erase the other.
  let audience: 'public' | 'restricted' | 'admins' | undefined;
  let general: Role | undefined, member: Role | null | undefined;
  let admin: boolean | undefined, download: boolean | undefined;
  let lastGrant: 'link' | 'member' | undefined;
  for (const turn of [...prior, q]) {
    for (const part of turn.split(/[，,。；;？?]|(?=随后|再单独|再撤去|紧接着|但个人|并关闭)/)) {
      // Canonicalize setting names before applying grants in the order stated.
      let clause = part.replace(/一般访问|公开访问|外链|公共链接|对外分享|网页分享|分享方式|分享档位|公开档(?:位)?|知道网址|公共访问/g, '公开链接')
        .replace(/专属邀请|独立(?:的)?资格|独立的/g, '单独授权').replace(/私下邀请/g, '个人邀请');
      // A subject-only clause can introduce the following setting (“只动外链，从…降到…”).
      if (/^(?:只动|只改|调整)(?:公开)?链接$/.test(clause)) lastGrant = 'link';
      // Asking what the link permits is a read of the current role.
      if (/^(?:这个|这条|通用|公开)?链接(?:现在|还|仍)?(?:能|可|允许|是).*(?:吗|么|不)$/.test(clause)) continue;
      if (/^(?:那|现在|她|他|我)?(?:打开|拿到|使用|通过)(?:这个|该|旧|这条)?(?:链接|地址|网址)/.test(clause) && /吗|能否|可否|能不能/.test(clause)) continue;
      if (lastGrant === 'link' && /^(?:然后|再|又)?角色(?:为|是|改为|升为|降为)/.test(clause)) {
        general = statedRole(clause) ?? general;
        continue;
      }
      const inheritedSetting = /^(?:然后|紧接着|现在|再|又|只)?(?:把这项|角色|从|由|退回|降回|提到|调回|调为|调成|升为)/.test(clause);
      if (lastGrant && inheritedSetting && !/个人|通用|链接|单独/.test(clause)) {
        clause = (lastGrant === 'link' ? '公开链接' : '个人授权') + clause;
      }
      const explicitLink = /链接|通用|任何人|所有人|持网址/.test(clause);
      const explicitMember = /个人|单独|成员/.test(clause);
      if (!explicitLink && !explicitMember && /^(?:刚说的|紧接着|之后|又|再|从|由).{0,12}(?:改|降|升|切|提)(?:回|为|至|成|到)/.test(clause) && lastGrant) {
        clause = (lastGrant === 'link' ? '公开链接' : '个人授权') + clause;
      }
      if (/^不撤|没改|(?:还是|究竟|分别).*[吗？]/.test(clause)) continue;
      if (/(?:只读|评论|编辑|可写).{0,6}还是.{0,4}(?:查看|编辑|评论|可写|只读)/.test(clause) && !/(?:切|调|改|升|降)(?:回|为|至|成|到)/.test(clause)) continue;
      if (/撤去.{0,5}管理员|普通(?:成员|账号)|卸任|离开管理员|失去管理员|不(?:再)?是管理员/.test(clause)) admin = false;
      else if (/授予管理员|任命为管理员|(?:现在|本人)是管理员/.test(clause)) admin = true;
      if (/(?:查看者|评论者|只读者).{0,6}(?:导出|下载)/.test(clause) || download !== undefined && /这个导出开关/.test(clause)) {
        if (/关(?:闭|了|掉|着)|是关的|禁止|不允许/.test(clause)) download = false;
        else if (/打开|允许|开启/.test(clause)) download = true;
      }
      const restriction = /(?:通用|公开)?链接暂停对外|(?:关闭|收回)(?:这个)?通用(?:编辑)?链接|公开链接关掉|受限|受邀者才|仅受邀|仅限受邀|仅限成员|仅成员可用|(?:关(?:闭|掉)?|取消|收起|只撤掉?)(?:了)?公开链接|(?:通用|公开)?链接.{0,3}(?:仍关|关闭|关了|关掉)/;
      if (!/(?:没(?:有)?|未|别|不)(?:关(?:闭|掉)?|收回|撤销)(?:了)?(?:这个)?(?:公开|通用)?链接/.test(clause) && restriction.test(clause.replace(/(?:从|由)受限(?:改|切)(?:为|成|回)/g, ''))) { audience = 'restricted'; lastGrant = 'link'; }
      else if (/仅管理员|只给管理员|管理员通过链接|管理员链接/.test(clause)) {
        audience = 'admins';
        lastGrant = 'link';
        general = statedRole(clause) ?? (/查看|链接看/.test(clause) ? 'viewer' : general);
      } else {
        const link = clause.match(/(?:有地址就能|链接|人人|任何人|所有人|公众|持链接的人|通用(?:访问|角色)?|公开(?:链接)?|链接改(?:成|为)|链接给的(?:是)?|只读链接)(.{0,24})/);
        if (link && !/没动|原样|没对所有人开放/.test(clause) && !/不(?:再)?公开/.test(clause)) {
          const role = statedRole(link[0]) ?? (!explicitMember && /的(?:通用|公开)?链接$/.test(clause)
            ? statedRole(clause.slice(0, link.index)) : undefined);
          if (role) { audience = 'public'; general = role; lastGrant = 'link'; }
        }
      }
      // Only interpret an explicit grant or removal; mentions of an unopened invitation are not edits.
      if (/不给.{0,8}个人(?:权限|授权)|(?:去掉|删掉|回收|收回|撤回|撤掉|撤销|取消).{0,12}(?:成员|单独|个人|邀请|编辑资格)|(?:单独|个人).{0,10}(?:撤销|撤掉|取消|收回)|名单.{0,6}(?:划掉|删了)|撤了.{0,8}成员|单独授权.{0,5}收回|单独撤掉|没有单独身份|还没加回成员|没.{0,3}邀请她|没.{0,3}邀请他|没有别的授权|没有.{0,5}(?:单独|个人|成员|其他).*授权|(?:未|没)被(?:单独)?邀请|没(?:有)?个人邀请|(?:^|已|先)移除(?!.{0,8}吗)|不是成员|一项单独授权也没有|没个人邀请|(?:移除|删掉|撤掉|取消).{0,18}(?:成员|邀请|身份|授权|权限|个人那条)|(?:成员|邀请|授权).{0,8}(?:移除|删掉|取消|被撤(?:了|回|销)|收走|也没有了)|从成员(?:里|中)移除/u.test(clause)) member = null;
      else {
        const grant = clause.match(/(?:单独(?:邀请|授权)?|个人(?:授权)?|成员(?:授权)?|只邀请|另有单独的)[^，。？]{0,10}(编辑|查看者|查看|只读|只能看|评论者?)/);
        if (grant) {
          member = statedRole(clause.slice(grant.index)) ?? 'viewer';
          lastGrant = 'member';
        }
      }
    }
  }
  if (/其他.{0,4}继续改|保留.{0,8}其他.*编辑/.test(q)) return '把通用链接调为只读，给需改表的人单独保留编辑授权；该成员只保留查看权。若改为受限，需再单独给他查看权。';
  if (/管成员|导出开关.*控制|以前下载|离线文件|存过一份|远程|硬盘|本机的文件|倒回去|旧修改|手上的|另一份|所有者|编辑者共享/.test(q) && !/网页还能|还能打开|在线能|在线还/.test(q)) return;
  const linkRole = audience === 'public' || (audience === 'admins' && admin === true) ? general : undefined;
  const effective = roles.filter(r => member === r || linkRole === r).at(-1);
  if (!effective) {
    if ((audience === 'restricted' || (audience === 'admins' && admin === false)) && (member === null || /没有|也没|不是管理员/.test(q))) {
      const reason = audience === 'restricted' ? '受限链接不给非成员访问权。'
        : '链接仅管理员可用。失去管理员资格或原本就是普通账号，且没有单独邀请时，普通账号不能读；同步时会重新核验。';
      return reason + '当前无其他授权，不能再读取这张表，也不能写入或从网页导出。收藏的旧网址和导出开关都不授予权限。';
    }
    return;
  }
  const basis = member && member === effective ? '仍按单独的' + ({editor:'编辑', viewer:'查看', commenter:'评论'} as const)[member] + '授权。'
    : audience === 'admins' ? '可以按管理员链接指定的角色查看。'
    : '通用链接仍授予' + ({editor:'编辑', viewer:'查看', commenter:'评论'} as const)[effective] + '权。';
  const result = basis + {
    editor: '现在有效角色是编辑者，仍能编辑单元格，也能查看和评论。' +
      (linkRole === 'editor' ? '该链接已允许填写，无需另外邀请。只撤销或降低单独授权不能阻止通用编辑权。' : '关闭通用链接不会撤销仍有效的单独编辑授权。'),
    commenter: '现在是评论者：能看表和留评论，不能填写或修改单元格。',
    viewer: '现在是查看者，此人可读表，不能改格子，也不能评论；原编辑权限不会自行恢复。',
  }[effective];
  if (download !== undefined && effective !== 'editor' && /下载|导出/.test(q)) {
    return result + (download ? '查看者导出已开启，可以从网页下载。' : '查看者导出已关闭，不能从网页下载。');
  }
  return result;
}

const device = /桌面电脑|笔记本(?:电脑)?|台式(?:电脑|机)|手机|平板(?:电脑)?|电脑|[A-Z甲乙丙]机/gi;
const unknownOrder = /谁(?:最后|先|后).{0,10}(?:不清楚|不知道|不确定)|(?:报错|失败).{0,15}(?:不知|不确定).{0,5}哪(?:台|一?端)|(?:顺序|先后).{0,3}(?:未知|不明)|(?:不知道|不清楚|不确定|不知).{0,15}(?:顺序|先后|最后写入|谁最后|谁先|谁后|哪(?:台|一?端)(?:失败|报错))|保证.*赢|仅凭.{0,5}(?:按键|点击)/;
const swap = /前后对调|(?:次序|顺序|先后)翻过来|倒个顺序|最后传的改成第一个传|反着排|从(?:末尾|后)往前(?:传|写|排)|前后翻转|先后对调|先后换|倒序|倒个次序|前后换|先后调回|对换|反过来|相反顺序|倒转|反转(?:先后|顺序|次序)|调换|颠倒|倒过来|掉个头|互换|交换|排在后面的那台先/;
const failure = /没成功|失败|报错|没写进去|没(?:有)?传(?:成|成功)|未成功|没写成/;

export function backupScenario(q: string, prior: string[]): string | undefined {
  if (unknownOrder.test(q)) return '不能确定哪台最后留在云端。需要知道服务端成功写入的顺序，点击上传的先后不足以判断。';
  if (/乙账号.*覆盖/.test(q)) return '不会覆盖乙账号。先后顺序只影响同一账号的云快照，两个账号各自独立。';
  if (/只看|条数|不点恢复|保住|保留两边|不想丢|修改时间|优先权|抢回优先/.test(q) && !swap.test(q)) return;
  let order: string[] = [], last: string | undefined;
  const includes = new Map<string, boolean>();
  const outcome = new Map<string, boolean>();
  for (const input of [...prior, q]) {
    // Normalize references to the two write slots separately from device names.
    const turn = input.replace(/本机/g, '本地').replace(/首笔/g, '第一笔').replace(/写失败/g, '失败').replace(/(?:没有写成功|没成功|回滚)/g, '失败')
      .replace(/最后写入的那台|最后写的那台/g, '第二笔')
      .replace(/前一台(?=成功|失败)|先写入的那台/g, '第一笔')
      .replace(/(?:唯一的)?失败换给/g, '失败方换为')
      .replace(/(?:顺位)?靠后的那笔|后传的那端/g, '第二笔')
      .replace(/排前面的|先传的那端/g, '第一笔')
      .replace(/(?:把)?报错分给(第一笔|第二笔)/g, '$1失败')
      .replace(/原来成功那台这次失败[、，,]原来失败那台成功|交换成功方和失败方|交换(?:两台|两端)(?:各自)?的成败/g, '成败互换')
      .replace(/后写那台|后者|后一个|排尾那个|后写的|最后写的/g, '第二笔')
      .replace(/前写那台|前者|前一个|排头那个|先写的|最先写的|开头那笔/g, '第一笔')
      .replace(/(?:失败|报错)(?:落到|转给)(第一笔|第二笔)/g, '$1失败')
      .replace(/报错的从/g, '失败从').replace(/(?:两端|两台)全部成功/g, '两端都成功')
      .replace(/末笔|最后一笔|排末位那台|排第二的那(?:端|台)|后面的(?:那端|那台)?(?=失败|成功)/g, '第二笔')
      .replace(/排第一的那(?:端|台)|前面的(?:那端|那台)?(?=失败|成功)/g, '第一笔')
      .replace(/排在?后面(?:的上传|的一笔)|最后上传的一笔|后来的那笔/g, '第二笔')
      .replace(/排在?前面(?:的上传|的一笔)|前一笔/g, '第一笔')
      .replace(/没写成|没写进去/g, '失败').replace(/写成/g, '成功');
    if (/甲账号.{0,10}乙账号|A\s*账号.{0,10}B\s*账号/i.test(turn)) { order = []; last = undefined; outcome.clear(); continue; }
    // Order and outcomes are separate axes: changing the failing party does not reverse the order.
    const outcomeSwap = /(?:原来|刚刚|刚才|之前)成功的.{0,6}失败[，、,](?:原来|刚刚|刚才|之前)失败的.{0,6}成功|(?:交换|对调)(?:成功的和失败的|失败的和成功的)|(?:成败)(?:也)?(?:反过来|掉个头)|只换成败|成败两边换(?:一下)?|(?:成功方和失败方|失败方和成功方)(?:对调|互换)|(?:成败|成功和失败|成功与失败|失败与成功)(?:的设备|彼此)?(?:对调|互换|交换|调个个儿?)|(?:对调|对换|掉换|交换)(?:这两端的成败|两笔的结果|成败|成功和失败|成功与失败)/;
    const reverse = swap.test(turn.replace(outcomeSwap, '').replace(/(?:不再|不)(?:调换|交换|对换|颠倒)(?:两台)?顺序/g, '')) && !/(?:沿用|还是|仍是).{0,4}(?:倒序|倒转后)/.test(turn);
    const wasFailed = order.filter(name => outcome.get(name) === false);
    if (outcomeSwap.test(turn)) for (const name of order) outcome.set(name, !outcome.get(name));
    if (reverse) order.reverse();
    const events: string[] = [];
    const positions = new Map<string, number>();
    for (const clause of turn.split(/[，,；;。？?、：:]/)) {
      const mentions = [...clause.matchAll(device)];
      for (let j = 0; j < mentions.length; j++) {
        const hit = mentions[j], name = hit[0];
        const after = clause.slice(hit.index! + name.length, mentions[j+1]?.index);
        const before = clause.slice(0, hit.index);
        if (/^(?:是|排)?在?前|^先(?:传|提交|写|上传|成功)/.test(after.trim())) positions.set(name, 0);
        if (/^(?:是|排)?在?后|^后(?:传|提交|写|上传|成功)/.test(after.trim())) positions.set(name, 1);
        if (/^里?没有(?:[，。；、]|$)|没有那把|版本没有|不含那把|已删掉那把/.test(after)) includes.set(name, false);
        else if (/有它|含有那把|有那[把条]|保留那把|版本保留/.test(after)) includes.set(name, true);
        if (/之前留的是$|原先是$|原来存的是$|开始前已经保存的$/.test(before)) { last = name; continue; }
        const failedByName = /失败(?:的|方)(?:仍是|是|换成|换为)$/.test(before);
        const transfer = /先[上传写]|后[上传写]|成功|重试|重传|发起上传|失败|报错|没传成|在前|在后/.test(after) ||
          /(?:先|再|然后)(?:成功)?(?:上传|传)$|才轮到$/.test(before);
        const shared = mentions.length === 2 && /和|与/.test(clause) && /都|均/.test(clause) && /上传|写入/.test(clause);
        if (failedByName || transfer || shared) {
          events.push(name);
          if (failedByName && /换(?:成|为)$/.test(before) && wasFailed.length === 1) outcome.set(wasFailed[0], true);
          // Reaffirming a device's slot must not overwrite the outcome just assigned to it.
          if (failedByName || failure.test(after) || shared && /(?:均|都)(?:失败|报错)/.test(clause)) outcome.set(name, false);
          else if (/成功/.test(after) || !outcome.has(name) || /提交|上传|传了|写入/.test(after) && !outcomeSwap.test(turn)) outcome.set(name, true);
        }
      }
    }
    const changedFailure = turn.match(/(?:把)?失败(?:也|方|的)?(?:从|由)(.+?)(?:改|换)(?:成|到|为)(.+?)(?:[。；，？]|$)/);
    if (changedFailure) {
      const old = changedFailure[1].match(device)?.[0], next = changedFailure[2].match(device)?.[0];
      if (old && next) { outcome.set(old, true); outcome.set(next, false); }
    }
    const retryFailed = /(?:失败|报错|没成功)的(?:那(?:台|端)|设备)/.test(turn) &&
      /(?:重试|重传|补传|再(?:上)?传).{0,12}成功/.test(turn) && wasFailed.length === 1;
    if (retryFailed) { outcome.set(wasFailed[0], true); events.push(wasFailed[0]); }
    const statusesOnly = reverse || !!changedFailure || outcomeSwap.test(turn) || /顺序不动|次序照旧|仍按这个顺序|顺序还是|保持刚才的设备顺序|失败方/.test(turn);
    const participants = [...new Set(events)];
    if (participants.length === 2 && (!statusesOnly || !order.length)) {
      order = participants;
      if (positions.get(order[0]) === 1 || positions.get(order[1]) === 0) order.reverse();
    }
    const bothSucceeded = /都写入成功|两份都成功|(?:两(?:端|边|份|次|台).{0,3}都|都是?|均已)(?:写入?|提交)?成功/.test(turn);
    const bothFailed = /(?:两个端?|两端|两边|两台|两次)(?:全|都)(?:写入?)?(?:报错|失败|没传成)|全(?:都)?失败|均失败|双方.{0,6}都失败|谁都失败|谁都没(?:写成|成功)|两(?:笔|端|台)都(?:报错|失败)/.test(turn);
    if (bothSucceeded || bothFailed) for (const name of order) outcome.set(name, !bothFailed);
    const slotPattern = /(第一|第二|最后|最先|后上传)(?:笔|份|台|的?那台|那份)(?:上传|写入|改为|改成|也|没|这次|照旧|仍|已|都)*(失败|报错|没写进去|没传成|未成功|成功)/g;
    const slots = [...turn.matchAll(slotPattern)];
    const movedFailure = turn.match(/失败从(第一|最先|最后|第二)一?笔(?:挪|换|移)到(第一|最先|最后|第二)一?笔/);
    if (movedFailure && order.length === 2) {
      const next = /第一|最先/.test(movedFailure[2]) ? 0 : 1;
      outcome.set(order[next], false);
      outcome.set(order[1 - next], true);
    }
    const bySlot = turn.match(/(?:排(?:在)?|把)?(最后|第一|最先)(?:写入)?的?那?台[^，。；？]{0,12}?(失败|没传成功|成功)|把失败改为排在(第一|最后)台/);
    if (bySlot && order.length === 2) {
      const slot = (bySlot[1] ?? bySlot[3]) === '最后' ? 1 : 0;
      outcome.set(order[slot], bySlot[2] === '成功');
      if (/另一台成功|另一台已成功|排最后的那台成功/.test(turn) && !bothFailed) outcome.set(order[1-slot], true);
    }
    if (order.length === 2) for (const hit of slots) {
      outcome.set(order[/第一|最先/.test(hit[1]) ? 0 : 1], hit[2] === '成功');
    }
    const replay = !retryFailed && (positions.size > 0 && participants.length === 2 || reverse || statusesOnly || bothFailed || bothSucceeded || !!bySlot || !!movedFailure || !!slots.length);
    const attempts = replay && order.length === 2 ? order : events;
    for (const name of attempts) if (outcome.get(name)) last = name;
  }
  if (!last || !/哪|谁|来源|包含|什么设备|赢家|结果呢|剩|合并|合进|赢|接替|先后|互换|答案|采用|选用|保留|能.*查到|出现|顺序|为准|这次呢|成功.*呢|颠倒|反过来|本地|本机|状态/.test(q)) return;
  const content = includes.get(last);
  let result = `云端最后留下的是${last}的整份快照，按最后一次成功写入决定。失败的上传不会替换它，也不会把两端的修改逐字段合并。`;
  if (order.length === 2 && (swap.test(q) || /失败.{0,5}排在|排最后/.test(q))) {
    result += '按题设的写入顺序，' + order.map(name => name + (outcome.get(name) ? '成功' : '失败')).join('在先，') + '在后。';
  }
  if (content !== undefined) result += content ? '这份快照里有那把成绩，所以云端会包含它。' : '这份快照不含那把成绩，所以云端不会保留它。';
  if (/本地|本机|还没做恢复/.test(q)) result += '上传不会自动改写另一端的本地记录，只有在该设备执行恢复才会替换。';
  return result;
}

// Output selection is independent of receipt processing. "Only retry A" selects
// an operation, whereas "only list the changes" selects the shape of the reply.
function requestedWatchReport(question: string): 'changes' | 'full' | undefined {
  const skipsTable = /(?:不要|不必|不用|别|不重复|省略|省掉)(?:复述|再|给|重列|抄|列|给当前|再列)?(?:整张|完整|当前|存量)?(?:全表|四栏|库存|清单|表|账)/;
  const onlyReport = /(?:只|仅|单)(?:要|给|谈|对比|说|讲|写|列|看|报|汇报|告诉我|改了)[^，。；？]{0,22}(?:变化|变动|变更|变了|改了|改动|改变|移动|不同|差[值额异别]|增减|进出|前后)|(?:比|和|较)上.{0,4}只改了什么/;
  if (skipsTable.test(question) || onlyReport.test(question) || /(?:差[额值异]|变动)(?:就好|就行|即可)|只(?:给|报|说|对比).{0,20}(?:进谁出|谁进谁出)/.test(question)) return 'changes';
  if (/(?:完整|整份|整张|四栏(?:是什么|呢|都|结果)|当前四(?:项|栏)|报全|列全|现值|当前值|全报|全列|各报一次|各列一遍|空.{0,4}(?:写|点明))/.test(question)) return 'full';
}

// The slot belongs to the original dispatch, not the shortened list of unanswered writes.
function receiptSlot(clause: string, size: number): number | undefined {
  const ordinal = clause.match(/第\s*([一二三四五六七八九]|[1-9]\d*)\s*(?:笔|张|条|个(?=发|送|提交|的回执|的那))/);
  if (ordinal) {
    const number = Number(ordinal[1]) || '一二三四五六七八九'.indexOf(ordinal[1]) + 1;
    return number - 1;
  }
  if (/排头那|队首|前一笔|先(?:提交|[发送])的|前面那[笔张]/.test(clause)) return 0;
  if (/队尾|排尾那|后一笔|后(?:提交|发出去|[发送])的|后面那[张笔]|最后[发送]的|(?:排在?|在)?最后那笔/.test(clause)) return size - 1;
  if (size % 2 === 1 && /中间(?:发的)?那笔/.test(clause)) return Math.floor(size / 2);
}

export function receiptClarificationIds(prompt: string): string[] {
  const list=/^请说明哪个编号成功或失败[：:]\s*([\w-]+(?:、[\w-]+)+)。?(?:$|\s)/m.exec(prompt.trim());
  return list ? [...new Set(list[1].split('、'))] : [];
}

// An answer to “which ID?” can be a bare label or a short identification.
// Do not consume the saved receipt for a time, a proposed ID, or an unrelated action.
export function clarifiedReceiptId(part: string, awaiting: readonly string[]): string | undefined {
  const labels = [...part.matchAll(/\b[\w-]+\b/g)].filter(match => awaiting.includes(match[0]));
  if (labels.length !== 1 || /吗|么|是否|是不是|可能|还是|假如|如果|删|重发/.test(part)) return;
  const [match] = labels;
  const before = part.slice(0, match.index).trim();
  const after = part.slice(match.index + match[0].length).trim();
  if (/^(?:秒|毫秒|分钟|把|条|笔|个|[.]\d)/.test(after)) return;
  if ((!before && !after) || /^(?:是|就是|回的是|说的是|指的是)|(?:对应|编号|标号|写着|写的是|上面是|确认为|属于)\s*$/.test(before)) return match[0];
}

function namedWatchScenario(q: string, prior: string[], checkpoint?: WatchCheckpoint): string | undefined {
  // Receipts survive deletions. Replay only the explicitly named example records.
  const saved = checkpoint?.previous;
  const declared = [...(saved?.declared ?? [])];
  // Bare numbers are ambiguous with times and counts. Admit them only after a
  // user explicitly declares them as IDs, and preserve spelling (including 0s).
  const numericIds = new Set(declared.filter(id => /^\d+$/.test(id)));
  for (const turn of saved ? [q] : [...prior, q]) {
    const text = turn.replace(/[」』”"’]\s*(?=[「『“"‘])/g, '、').replace(/[「『“"‘」』”’]/g, '');
    const lists = [
      /(?:编号|标号|记录号|标签|\bIDs?)\s*(?:分别)?\s*(?:写作|为|是|[:：#])?\s*(\d+(?:\s*(?:[、,，]|和|与)\s*\d+)*)/gi,
      /(\d+(?:\s*(?:[、,，]|和|与)\s*\d+)+)\s*(?:作为?|当|为|是).{0,8}(?:编号|记录号|标签|ID)/gi,
    ];
    for (const pattern of lists) for (const match of text.matchAll(pattern)) {
      for (const id of match[1].match(/\d+/g) ?? []) numericIds.add(id);
    }
  }
  function identifiers(text: string) {
    const tokens = text.matchAll(/\b(?:[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}|[a-zA-Z][\w-]*\d[\w-]*|[A-Z]{2,}|\d+)\b/g);
    return [...tokens].filter(({0:id, index}) => {
      if (!/^\d+$/.test(id)) return !/^(?:ID|UUID|DNF|DNS|OK|WCA|APP|ACK)$/.test(id);
      return numericIds.has(id) && !/[.\d第]$/.test(text.slice(0, index)) &&
        !/^(?:\.\d|\s*(?:秒|毫秒|分钟|把|笔|条|个))/.test(text.slice(index + id.length));
    }).map(match => match[0]);
  }
  const seen = new Set(saved?.seen), active = new Set(saved?.active);
  let lastRemoved = [...(saved?.lastRemoved ?? [])];
  const pending = new Set(saved?.pending), awaiting = new Set(saved?.awaiting);
  let dispatchOrder = saved?.dispatchOrder ?? [...awaiting];
  let unassignedReceipt = saved?.unassignedReceipt;
  const receiptCandidates = saved?.receiptCandidates ?? saved?.awaiting ?? [];
  const requestedReport = requestedWatchReport(q);
  const setsDefault = /接下来|从现在起|以后|之后都|后面都|往后|一律|改回|回到|恢复完整/.test(q);
  const preferDelta = requestedReport && setsDefault ? requestedReport === 'changes' : saved?.preferDelta ?? false;
  const repeatsFormat = /沿用|照旧|接着|还是|继续|仍然|格式|原口径/.test(q);
  const deltaOnly = requestedReport ? requestedReport === 'changes' : repeatsFormat ? saved?.deltaOnly ?? preferDelta : preferDelta;
  const requestsReceiptStatus = /四(?:个)?(?:字段|项|栏|现值|当前值)|待重试和确认|(?:尚等|等|待)(?:确认|回执|回信)/;
  const showReceipts = saved?.showReceipts || requestsReceiptStatus.test(q);
  const asksForChanges = /差值|改动|变更|完整.{0,6}差异|对[比照账]|比较|相[较比对]|前后|变动|变[到化]|异同|差[别额异]|增减|出入|进出|怎么变|谁进谁出|从几|原值|从上轮|哪.{0,5}[栏项].{0,8}(?:不同|动|变)|[和比与跟](?:上|前|刚才|之前)|上[一步轮次条回].{0,12}(?:差|动|变|现在)/;
  const awaitingResult = /还没反馈|没消息|先不确认|(?:仍|还)在路上|(?:只|仅)(?:看到|显示).{0,2}已发送|(?:写入)?结果还不知道|没得到回执|悬着|(?:还|尚)(?:没到|无回音|无回话)|(?:回[执单]|结果)(?:都)?(?:还)?没(?:有|回)|(?:确认|回[单执]).{0,5}(?:没回来|没到)|^(?:还|暂时)?没结果|(?:另|又|但)没结果|(?:只知道|只收到)(?:发了|发送提示)|没(?:有)?(?:收到)?回执|(?:确认单|回执)(?:都)?(?:没到|没回来)|(?:没|未)(?:有|见到|收到)?(?:回信|确认)|在等(?:提交|写入)?(?:结果|回执)|(?:回执|结果)(?:还没来|待回)|(?:仍|继续|一样)等|还挂着|暂无消息|仍无结果|(?:拿不到|没出|未知|尚未确认|暂未收到)(?:结果|回执)?|(?:没|无)回执|回执(?:下次|还在路上)|先别下结论|仍在等.{0,4}回执|(?:还|暂时|尚)?没(?:有|拿到)(?:提交|写入|入库)?结果|待确认|结果(?:还没|下一|待|还不|尚未)|(?:不知道|还没拿到|尚未知道|不知)(?:是否落库|写入结果|结果)|先别判成败/;
  const pendingReference = /(?:失败|(?:没|未)(?:进库|写进去|提交|成功))的?那/;
  // A reference to a failed attempt identifies a record; its retry has its own outcome.
  const currentAttempt = (clause: string) => clause.replace(pendingReference, '该').replace(/失败的(?:[两二三四几]笔|记录)/g, '待重试记录')
    .replace(/从未(?:进库|入库|接收)的/g, '首次到达的')
    .replace(/(?:从|在)(?:上轮|之前|刚才)?失败的(?:里头|里面|记录中)/g, '');
  const writeFailed = /失败|回滚|报错|(?:未|没)成功|(?:没|未)(?:有)?(?:进库|入库|写入|写进去|存上|提交)/;
  const writeSucceeded = /写进去了|(?:已|已经)(?:进|入)库|成功|通过|已存|成了/;
  const resultOnly = /^(?:手机|服务端|这次|本次|第一次|首次|最初|但是|却|但|这回|结果|随后|然后|终于|最终|再次|又|一次|[一二三四两几0-9]+(?:笔|条|个|次)|全|都|均|是|说|显示|事务|数据库|写入|提交|入库|重试|再试|还是|依然|仍然?|也)*(?:没写进去|没入库|没写入成功|未提交|没提交|没成功|成功|失败|回滚|报错|通过|成了)了?$/;
  const asksAboutOutcome = /哪些|哪个|多少|几[把条个]|是否|会不会|(?:先)?(?:别|不要|不能|不可)(?:先)?(?:算|当|判|认|计|记)|假如|假设|如果/;
  const confirmedWrite = /提交成功|成功(?:接收|入库|补传)|入库成功|(?:重试|重传)(?:通过|成功)/;
  let newlyReceived = 0;
  const dialogue = saved ? [q] : [...prior, q];
  const start = saved ? 0 : dialogue.findIndex(turn => identifiers(turn).length > 0);
  const turns = dialogue.slice(start);
  if (start < 0) return;
  if (!awaiting.size && !identifiers(q).length && !asksForChanges.test(q) && !/[三四][项栏]|四个(?:字段|现值|当前值)|三个数|在库|待重试|列表|编号|ID|号|几[把条]|多少|名单|留|重发|剩|余数|现存|重送|补传|库里|谁|其中|哪|复活|回滚|罚时|备注|数量|条数/i.test(q)) return;
  for (const turn of turns) {
    newlyReceived = 0;
    // A correction changes the earlier operation, without treating delivery of an old packet as a new solve.
    if (/改为删|改成删|应(?:该)?删/.test(turn)) {
      for (const id of lastRemoved) active.add(id);
    }
    // A transport acknowledgement does not confirm the database transaction.
    const clauses = turn.replace(/(?:尚不明确|(?:还在等|没显示)是否(?:成功)?(?:写库|落库|写进库)|(?:落库|入库)(?:情况)?未知|还没回写入结果|还没收到数据库的确认|没收数据库回执)/g, '结果待确认')
      .replace(/(?:成功送达|成功发出|发送完成|(?:只确认)?传到手机|(?:都)?送到了|已送达)/g, '已发出')
      .replace(/(?<=\S)\s*(?=并保留|不删\s|再重发|后投\s|再补投|又收到了旧)/g, '，')
      .replace(/(?:发送|传输|投递)成功/g, '已发出').replace(/(?:抹掉|清除)(?=\s*[A-Za-z])/g, '删掉').split(/[。；;，,？?：:]|(?<=成功|失败|通过|回滚|入库)、|(?=再重传|并收到|后点\s*[A-Za-z])/).filter(Boolean);
    // Qualify a named action with a following anonymous result. A subsequent retry
    // is a distinct action even when the user omits the ID a second time.
    const attempts: string[] = [];
    const outstandingAtStart = [...awaiting];
    const sentThisTurn = new Set<string>();
    let previousIds: string[] = [];
    let selection = -1;
    let batchIds: string[] = [];
    for (const part of clauses) {
      // Listing a field in a question never changes the preceding transaction.
      if (!identifiers(part).length && /(?:待确认|待回执|等回信)/.test(part) &&
          /(?:待补|待试|待重试|本轮|清单|名单|哪|几|分别|列|之间|前后|异同)/.test(part)) continue;
      if (/不动|先别动|未发|没参与|暂时不发/.test(part) && !/成功|失败|回滚/.test(part)) continue;
      if (/^(?:并保留|别把|别的还等|其余状态都照旧)|暂时不再发|要留$/.test(part.trim())) continue;
      let clause = part;
      let ids = identifiers(clause);
      // A later message can supply the transaction outcome without repeating the IDs.
      const slot = /不(?:能|确定)|没法/.test(part) ? undefined : receiptSlot(part, dispatchOrder.length);
      const statesOutcome = writeFailed.test(currentAttempt(part)) || writeSucceeded.test(part);
      const statedCount = part.match(/([两二三四]|[2-9])(?:笔|把)/)?.[1];
      const count = statedCount ? ({两:2, 二:2, 三:3, 四:4}[statedCount] ?? Number(statedCount)) : undefined;
      const wholeBatch = /都|全部|全体|均|两把|两笔/.test(part) && (count === undefined || count === outstandingAtStart.length);
      // A delivery notice can qualify a preceding list or several ordered sends.
      if (!ids.length && /已发出/.test(part) && previousIds.length && selection >= 0) {
        const collective = /都|两个包|两次/.test(part);
        for (let i = selection; i >= 0; i--) {
          const send = attempts[i];
          if (!identifiers(send).length || /删|移除/.test(send) || writeFailed.test(send) || writeSucceeded.test(send)) break;
          if (i !== selection && (!collective || !/发送|重发|补|投|送/.test(send))) break;
          attempts[i] += '已发出';
        }
        continue;
      }
      // Bind a clarification only to a single outstanding ID named as the
      // subject. A bare label and a descriptive reply use the same checkpoint.
      const supplied = unassignedReceipt && clarifiedReceiptId(part, receiptCandidates.filter(id => awaiting.has(id)));
      if (supplied) {
        if (!statesOutcome) clause += unassignedReceipt === 'success' ? '提交成功' : '提交失败';
        unassignedReceipt = undefined;
      }
      if (!ids.length && outstandingAtStart.length && slot !== undefined) {
        // Keep an ordinal subject for a receipt that comes in the following clause.
        const selected = dispatchOrder[slot];
        if (!selected) {
          if (turn !== q) continue;
          if (checkpoint && saved) checkpoint.next = saved;
          return '请核对这次发出的编号及顺序：' + dispatchOrder.join('、') + '。';
        }
        previousIds = [selected];
        if (statesOutcome && !asksAboutOutcome.test(part)) {
          ids = [selected];
          const outcome = writeFailed.test(currentAttempt(part)) ? 'failure' : 'success';
          if (unassignedReceipt === outcome && receiptCandidates.includes(selected)) unassignedReceipt = undefined;
        } else if (unassignedReceipt && receiptCandidates.includes(selected) && awaiting.has(selected) && /(?:指的|回的|说的)?是(?:最|第|先|后)/.test(part) && !awaitingResult.test(part) && !/[吗么]/.test(part)) {
          ids = [selected];
          clause += unassignedReceipt === 'success' ? '提交成功' : '提交失败';
          unassignedReceipt = undefined;
        } else continue;
      } else if (!ids.length && outstandingAtStart.length && !previousIds.length && statesOutcome &&
          !awaitingResult.test(part) && !asksAboutOutcome.test(part) && !part.includes('谁')) {
        if (outstandingAtStart.length === 1 || wholeBatch) ids = outstandingAtStart;
        else if (turn === q) {
          if (checkpoint && saved) checkpoint.next = {...saved, receiptCandidates:outstandingAtStart, unassignedReceipt: writeFailed.test(currentAttempt(part)) ? 'failure' : 'success'};
          return '请说明哪个编号成功或失败：' + outstandingAtStart.join('、') + '。 未标编号的回执不能确定对应哪一笔。';
        }
      }
      if (!ids.length && previousIds.length && statesOutcome && !asksAboutOutcome.test(part) &&
          (!attempts.length || /^(?:它|该笔|这一笔|这条)(?:这次|已经|最终|确认|已)/.test(part))) ids = previousIds;
      if (!ids.length && /(?:失败的|待重试的).{0,6}(?:都|全).{0,8}(?:重试|补发|补传)/.test(part)) {
        ids = [...pending];
      }
      if (ids.length && !identifiers(part).length) clause = ids.join('、') + clause;
      if (awaitingResult.test(part) && !ids.length && selection >= 0) {
        // A wait qualified by another sender is not the outcome of the selected ID.
        if (!/^(?:另一|其余|其他|剩下|还有一|(?:先发|后发|末发)(?:和|与))/.test(part) &&
            !writeSucceeded.test(currentAttempt(attempts[selection]))) {
          attempts[selection] += '结果待确认';
        }
        continue;
      }
      if (ids.length) {
        previousIds = ids;
        selection = attempts.length;
        // “只有 A、C 成功，其余失败” selects two out of the earlier roster.
        if (ids.length > 1 && !ids.every(id => batchIds.includes(id))) batchIds = ids;
      }
      // A complement refers to the declared batch minus the just-named subset.
      if (!ids.length && /^(?:其余|另(?:外)?[两二三四][条笔把]|剩余|剩下的|其他)/.test(part) && (writeFailed.test(part) || writeSucceeded.test(part))) {
        const remainder = batchIds.filter(id => !previousIds.includes(id));
        if (remainder.length) {
          attempts.push(remainder.join('、') + part);
          previousIds = remainder;
          continue;
        }
      }
      if (!ids.length && previousIds.length && resultOnly.test(part) && attempts.length) {
        if (selection < 0 || awaitingResult.test(attempts[selection]) || /随后|然后|再次|又一次/.test(part)) {
          attempts.push(previousIds.join('、') + part);
          selection = attempts.length - 1;
        } else attempts[selection] += part;
      } else attempts.push(clause);
    }
    // An opening roster can name records before their individual outcomes.
    // Only use a deferred outcome for a declaration, never for an earlier completed write.
    const failedIds = new Set(attempts.filter(c => !awaitingResult.test(c) && writeFailed.test(currentAttempt(c)) && !/哪些|哪个|谁|几[条把个]/.test(c))
      .flatMap(identifiers));
    for (const [index, clause] of attempts.entries()) {
      // In a correction the text before “改为删” describes the retracted operation.
      const target = clause.replace(/^.*?(?=改为删|改成删)/, '').split(/而不是|而非/)[0];
      const ids = identifiers(target);
      // A sentence between the action and its result can mention an untouched
      // ID. Resolve the receipt against outstanding writes, not the last noun.
      if (!ids.length && awaiting.size && !awaitingResult.test(target) &&
          !asksAboutOutcome.test(target) &&
          (writeSucceeded.test(target) || writeFailed.test(currentAttempt(target)))) {
        if (awaiting.size === 1 || /都|两笔|两把|全部/.test(target)) ids.push(...awaiting);
      }
      if (!ids.length && pendingReference.test(target) && /再试|重试|补传/.test(turn)) {
        if (pending.size > 1) {
          if (turn === q) return '有多条记录尚未成功入库。请说明这次重试的是哪个编号：' + [...pending].join('、') + '。';
          continue;
        }
        ids.push(...pending);
      }
      if (!ids.length && active.size === 1 && /库里那条|剩下那条/.test(target) && /删|移除/.test(target)) ids.push(...active);
      const deliveryOnly = /已发出/.test(clause) && !writeSucceeded.test(clause) && !writeFailed.test(currentAttempt(clause));
      if ((deliveryOnly || awaitingResult.test(clause)) && ids.length) {
        for (const id of ids) {
          if (!declared.includes(id)) declared.push(id);
          if (seen.has(id)) continue;
          awaiting.add(id);
          if (!outstandingAtStart.includes(id) || /重试|再试|补[传发]/.test(clause)) sentThisTurn.add(id);
        }
        continue;
      }
      for (const id of ids) if (!declared.includes(id)) declared.push(id);
      if (!ids.length && /删|移除|去掉/.test(target)) {
        const ordinal = target.match(/(第一|第二|第三|中间|最后)(?:那|一)?条/);
        const list = /当前列表|现存列表/.test(target) ? [...active] : declared;
        let index = ['第一','第二','第三'].indexOf(ordinal?.[1] ?? '');
        if (ordinal?.[1] === '最后') index = list.length - 1;
        if (ordinal?.[1] === '中间' && list.length % 2 === 1) index = Math.floor(list.length / 2);
        if (list[index]) ids.push(list[index]);
      }
      const removeAll = /(?:(?:整个)?恢复组|这(?:两|几|三)条(?:记录)?|全部记录).{0,5}(?:清空|全(?:部)?删|都删)|整个恢复组.{0,4}删|这(?:两|几|三)条.{0,3}删/.test(clause);
      if (removeAll) {
        lastRemoved = [...active];
        active.clear();
        continue;
      }
      if (!ids.length || /不删|没删|会跟着|会不会|是否|(?:留|放|推迟)到(?:明天|下次|以后)|暂时放着|(?:没|未|不)(?:有)?(?:再)?(?:重试|补传|重发|发|补)/.test(clause)) continue;
      if (/删|移走|移除|去掉/.test(target)) {
        lastRemoved = ids.filter(id => active.has(id));
        for (const id of lastRemoved) active.delete(id);
      } else if (!saved && turn === turns[0] || (/(?:先|再|后)点|提交|接收|重试|再试|来|到|新|收|送|投|发|入库|传|补/.test(clause) || writeFailed.test(clause) || writeSucceeded.test(clause) || /第.{1,3}笔/.test(clause) && /首次到达|首次收到/.test(turn))) {
        for (const id of ids) {
          const openingRoster = !saved && turn === turns[0] && !confirmedWrite.test(clause) && !/成功|已存/.test(clause);
          // A batch header (“retry A and B”) may precede one result per ID.
          // A later retry is a separate action; its failure must not undo a completed write.
          if (!writeSucceeded.test(clause) && !writeFailed.test(clause) && failedIds.has(id) &&
              attempts.slice(index + 1).some(later => identifiers(later).includes(id) &&
                writeFailed.test(currentAttempt(later)) && !/再(?:次|传|发|试|提交)|重试|重发/.test(later))) continue;
          if (pending.has(id) && /发送|重送|补投|补发|重试|再试|补传|再发|轮到|(?:先|后|再)投|(?:先|又|再|只)补|重发|发了|(?:先|再|后|最后|重新)(?:发送|提交|发|送|点)/.test(clause) &&
              !writeFailed.test(currentAttempt(clause)) && !writeSucceeded.test(clause)) {
            awaiting.add(id);
            sentThisTurn.add(id);
            continue;
          }
          // Naming a submitted record does not acknowledge it. Only a stated result settles it.
          if (awaiting.has(id) && !writeFailed.test(currentAttempt(clause)) && !writeSucceeded.test(clause)) continue;
          awaiting.delete(id);
          if (writeFailed.test(currentAttempt(clause)) || openingRoster && failedIds.has(id)) {
            if (!seen.has(id)) pending.add(id);
            continue;
          }
          pending.delete(id);
          if (!seen.has(id)) { active.add(id); newlyReceived++; }
          seen.add(id);
        }
      }
    }
    if (sentThisTurn.size) dispatchOrder = [...sentThisTurn];
  }
  if (!seen.size && !pending.size && !awaiting.size) return;
  const unresolved = unassignedReceipt ? receiptCandidates.filter(id => awaiting.has(id)) : [];
  if (checkpoint) checkpoint.next = {kind:'watch', declared, seen:[...seen], active:[...active],
    pending:[...pending], awaiting:[...awaiting], unassignedReceipt: unresolved.length ? unassignedReceipt : undefined,
    receiptCandidates: unresolved.length ? unresolved : undefined, dispatchOrder, showReceipts, deltaOnly, preferDelta, lastRemoved, lastAdded:newlyReceived};
  const list = active.size ? '现存编号为 ' + [...active].join('、') + '。' : '现存列表为空。';
  const delta = '本轮新增 ' + newlyReceived + ' 把。';
  const outstanding = pending.size ? '尚待重试的编号为 ' + [...pending].join('、') + '。' : '目前没有待重试的编号。';
  if (!awaiting.size && /只(?:报|列|说)[^。？]*?(?:新入库|新增)[^。？]*重试/.test(q) && !/现存|剩余|罚时|备注|原组/.test(q)) return delta + outstanding;
  let result = list + '共有 ' + active.size + ' 把。重复投递只核对接收凭据，已删除的旧编号不会重新出现。' + delta + outstanding;
  if (saved && (deltaOnly || (asksForChanges.test(q) && !/(?:不要|不用|不必|别)(?:再)?(?:比较|对比|讲变动)/.test(q)))) {
    const changes: string[] = [];
    function compareIds(label: string, previous: string[], current: Set<string>) {
      const added = [...current].filter(id => !previous.includes(id));
      const removed = previous.filter(id => !current.has(id));
      if (added.length) changes.push(label + '加入 ' + added.join('、'));
      if (removed.length) changes.push(label + '移出 ' + removed.join('、'));
      if (removed.length && !current.size && /空/.test(q)) changes.push(label + '现已为空');
    }
    compareIds('现存名单', saved.active, active);
    compareIds('待重试名单', saved.pending, pending);
    if (!deltaOnly && !changes.length && newlyReceived === saved.lastAdded) {
      changes.push('现存、待重试和本轮新增这三项均未变化');
    }
    compareIds('待确认名单', saved.awaiting, awaiting);
    if (deltaOnly && !changes.length) changes.push('三个名单都没有编号进出');
    if (saved.lastAdded !== undefined) {
      changes.push(newlyReceived === saved.lastAdded
        ? `新增数从 ${saved.lastAdded} 把到 ${newlyReceived} 把，持平`
        : `新增数从 ${saved.lastAdded} 把变为 ${newlyReceived} 把`);
    }
    if (/(?:待回执|待确认)(?:名单|清单)?.{0,10}前后值/.test(q)) {
      const previous = saved.awaiting.join('、') || '空';
      const current = [...awaiting].join('、') || '空';
      changes.push(`待回执名单上一轮为 ${previous}，本轮为 ${current}`);
    }
    if (changes.length) {
      const comparison = '与上一轮相比，' + changes.join('，') + '。';
      if (deltaOnly) return comparison;
      result += comparison;
    }
  }
  if (awaiting.size) result += '结果待确认的编号为 ' + [...awaiting].join('、') + '。本轮新增只统计已确认入库的成绩，结果未定的重试沿用上次已确认的状态。';
  else if (showReceipts) result += '目前没有等待确认的编号。';
  if (/罚时|备注/.test(q)) result += '手机上保存的罚时或备注保持原值。';
  if (active.size && /(?:手机(?:给|把).{0,24}加了?|手机.{0,12}改为|在手机.{0,12}加了?)\s*\+2/.test(q)) result += '手机已加的 +2 仍然有效。';
  if (/原组|原分组|恢复组/.test(q)) result += '原分组已删除时，首次收到的新编号会建立或使用「已恢复 · 原分组名」。';
  return result;
}

export function watchScenario(q: string, prior: string[], checkpoint?: WatchCheckpoint): string | undefined {
  const named = namedWatchScenario(q, prior, checkpoint);
  if (named) return named;
  if (!/(?:几把|几条|一把还是两把|两条吗|两把吗|两笔|合成一条|两条不同|一条还是|只算一次|算回两条|挡住|不同呢)/i.test(q)) return;
  let count: number | undefined;
  const deleted = new Set<string>();
  for (const turn of [...prior, q]) {
    const distinct = turn.match(/([0-9]+|[一二两三四五六七八九十])(?:把|条|个).{0,36}(?:不同\s*(?:ID|编号|记录号)|两个不同|一个是.{1,5}一个是)/i);
    if (distinct) count = Number(distinct[1]) || ('一二三四五六七八九十'.indexOf(distinct[1].replace('两', '二')) + 1);
    else if (/仅.{0,3}一把|只做了一把|同一把|同一个(?:成绩|记录)号|同号的一份|手表.{0,12}刚停表|身份相同/.test(turn) && count === undefined) count = 1;
    if (/又有一把|另做一把|(?:ID|编号)\s*不同呢|换成新编号/i.test(turn)) count = count === undefined ? undefined : count + 1;
    const removal = turn.match(/(?:删掉|删除)(前一条|第一条|后一条|第二条|[甲乙丙丁])/);
    if (removal && count !== undefined) {
      const key = removal[1].replace('前一条','第一条').replace('后一条','第二条');
      if (!deleted.has(key)) count--;
      deleted.add(key);
    }
  }
  if (count === undefined || count < 0) return;
  return `按题中这些记录计算，目前共有 ${count} 把。核对的是成绩 ID 和接收凭据：同 ID 重传不重复记账，不会覆盖手机编辑或复活已删除成绩；不同 ID 即使耗时完全一样也各算一把。`;
}
