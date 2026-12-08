import type { AssistantAnswer } from '@cuberoot/shared/site-assistant';

/** Answer questions about what the supplied evidence establishes. Specific
 * lookup requests, amounts, additional actions and attachments use the tools. */
export function evidenceLimitAnswer(q: string): AssistantAnswer | undefined {
  if (!/只有|仅凭|没(?:有|给|传|留|公开)|只写|只记得|只点名|历史|过去的|去年|未确认|还没|丢了|没原图/.test(q)
    || /帮我查|上网|查询|给.{0,3}(?:链接|入口)|同时.{0,8}(?:换算|计算)|另一个问题/.test(q)) return;
  // Once evidence is supplied, let the ordinary calculation or reader use it.
  if (/(?:但|不过|现在|已经|刚刚)(?:我)?(?:补上|贴出|转抄|抄下|上传了|找回|查到)|(?:记录|底稿|数据|原文|名单)如下[：:]/.test(q)) return;
  let answer: string | undefined;
  if (/手顺|实际动作|哪套\s*PLL/i.test(q) && /用时|成绩|秒数|\d\s*秒/.test(q) && /只有|仅凭|没有|没给/.test(q))
    answer = '无法由用时确定实际手顺或 PLL。请提供能看清转动的视频、智能魔方转动记录或选手复盘；打乱可以还原起始状态。';
  else if (/图没传|照片.{0,12}(?:裁判|写)|没原图/.test(q) && /没传|丢了|没原图/.test(q) && !/(?:抄下|转抄|抄录的(?:是|为)|数据如下)/.test(q))
    answer = '缺少原图，无法确认图上的姓名或成绩。请重新上传清晰截图，或按原顺序抄下行、列和数值。';
  else if (/资格|有资格|当时能报|当时剩|上周.{0,8}剩余/.test(q) && /只有|只写|公告说|据此|凭.{0,8}(?:项目表|项目清单|报名页)/.test(q)) {
    const announced = /(?:只写了开|公告说开)([^。；;，,]{1,30})/.exec(q)?.[1];
    answer = (announced ? '公布的项目有' + announced + '。' : '') + '仅凭项目表或今天的页面，无法核实当时的报名资格或剩余名额。需要当时的资格条件、报名记录或带时间的名额快照。';
  } else if (/名单|阵容/.test(q) && /合照|去年.{0,8}公告/.test(q) && /现在|现役|今年|今天/.test(q))
    answer = '不能据此确认现役完整名单。旧公告或合照只能说明当时公布的合作情况，需要带日期的最新官方名单。';
  else if (/票价|成交价/.test(q) && /最终|真实成交|实际花/.test(q) && /预售|去年/.test(q))
    answer = '无法确定实际成交价。以往的票价只能作参考，开售后才能核对本次票价，实际付款以订单为准。';
  else if (/课程进度/.test(q) && /没给|只有/.test(q) && /学完/.test(q))
    answer = '仅凭课程名无法确认学习进度。需要本人账号的进度记录或该节课的完成截图。';
  else if (/日志/.test(q) && /没.{0,2}导出/.test(q) && /sub[- ]?\d/i.test(q))
    answer = '无法从缺失的日志判断是否有达标成绩。请提供训练记录、有效用时和判罚，再按题中的严格阈值逐条核对。';
  else if (/写入回执/.test(q) && /还没|未收到/.test(q))
    answer = '不能确认入库。已发送只说明客户端发出了记录；应核对该条记录 ID 的写入成功回执，或查到同一 ID 的云端记录。';
  else if (/WCA\s*ID/i.test(q) && /没公开|未公开/.test(q) && /私人.{0,3}(?:电话|手机)/.test(q))
    answer = '不能。WCA ID 可关联公开赛果，无法用来获取选手未公开的私人电话。';
  return answer ? { answer, sources: [] } : undefined;
}
