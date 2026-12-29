import type { Member, OfficeAction, WorkState, JobState } from './contract.ts';
import type { RadioAction } from './radio-model.ts';
import { toLocalIsoDate, toLocalIsoDateTime } from '@cuberoot/shared/iso-date';

// This is a standalone Dev surface. Keep translations independent of the Next
// router and of the website's storage and account settings.
export const lang = localStorage.getItem('office.lang') === 'en' ? 'en' : 'zh';
document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hans';
export function tr<T>(msg: { zh: T; en: T }) {
  return msg[lang];
}
document.title = tr({ zh: 'AI 办公室', en: 'AI Office' }) + ' — CubeRoot Dev';
export function toggleLanguage() {
  localStorage.setItem('office.lang', lang === 'en' ? 'zh' : 'en');
  location.reload();
}

const session = document.querySelector<HTMLMetaElement>('meta[name=office-session]')!.content;
async function call(project: string, path: string, body?: OfficeAction | RadioAction, signal?: AbortSignal) {
  const result = await fetch('/api/' + project + '/' + path, {
    headers: { 'X-Office-Session': session, 'Content-Type': 'application/json' },
    method: body ? 'POST' : 'GET',
    body: body ? JSON.stringify(body) : undefined,
    signal: signal ?? AbortSignal.timeout(body ? 65000 : 12000),
    mode: 'same-origin',
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
  });
  if (!result.ok) throw Error((await result.json()).error);
  return result;
}
export async function request<T>(
  project: string,
  path: string,
  body?: OfficeAction | RadioAction,
  signal?: AbortSignal
): Promise<T> {
  return (await call(project, path, body, signal)).json();
}
export async function fetchImage(project: string, id: string, ordinal: number, signal: AbortSignal, small = false) {
  const file = await call(project, (small ? 'screen/' : 'image/') + id + '/' + ordinal, undefined, signal);
  return file.blob();
}

export const states: Record<WorkState, string> = tr({
  zh: {
    idle: '待接单',
    active: '工作中',
    waiting: '等待输入',
    completed: '已完成',
    failed: '出错',
    interrupted: '已中断',
    stale: '暂无更新',
    unknown: '状态未知',
  },
  en: {
    idle: 'Available',
    active: 'Working',
    waiting: 'Needs input',
    completed: 'Complete',
    failed: 'Error',
    interrupted: 'Interrupted',
    stale: 'No updates',
    unknown: 'Unknown',
  },
});
export const jobStates: Record<JobState, string> = tr({
  zh: {
    pending: '待派发',
    approval: '等你确认',
    starting: '正在派发',
    running: '执行中',
    stopping: '正在停止',
    queued: '已入原会话队列',
    received: '原会话已收到',
    completed: '回合已完成',
    failed: '失败',
    cancelled: '已取消',
    blocked: '前序任务未完成',
    uncertain: '待核对',
    dismissed: '已停止跟踪',
  },
  en: {
    pending: 'Pending',
    approval: 'Review required',
    starting: 'Sending',
    running: 'Running',
    stopping: 'Stopping',
    queued: 'Queued in Codex',
    received: 'Received by Codex',
    completed: 'Turn complete',
    failed: 'Failed',
    cancelled: 'Cancelled',
    blocked: 'Blocked',
    uncertain: 'Check delivery',
    dismissed: 'Tracking ended',
  },
});
export const issues: Record<string, string> = tr({
  zh: {
    discussion_empty: '没有可传递的公开发言，后续讨论已暂停。',
    discussion_relay: '目前无法核验子代理的转达通道，请检查与会名单或选择负责人。',
    chat_paused: '已暂停派发，请先在任务中恢复。',
    off_duty: '有员工已下班。请选择其他人，或在「任务」的「常驻员工」中让其上班。',
    nudge_pending: '这个工位已有一次催促待接收，请先核对投递状态。',
    chat_unanswered: '主会话已结束本轮，尚未匹配到本人回复。可在主会话核对。',
    badge_conflict: '该座位已变动或已固定，请重新选择。',
    revision: '记录已在另一个窗口更新，请重新打开。',
    in_workflow: '这位员工仍在流程中，请先替换流程中的负责人。',
    workflow_name: '已有同名流程。',
    workflow_delegate: '临时子任务无法固定到流程中，请直接选择团队负责人或常驻员工。',
    invalid: '请检查任务内容和负责人。',
    missing: '找不到该会话或任务。请刷新名单。',
    duplicate: '这个任务编号已存在。请到任务列表确认。',
    duplicate_name: '该员工已存在，请直接选择或改名。',
    private_input: '任务里可能有凭证，请移除敏感信息后再分配。',
    dependency: '请选择有效的前序任务。',
    storage: '未能写入本机记录，已暂停派发。',
    forbidden: '本机连接已更换，请刷新页面。',
    codex_busy: '该会话正被占用，或上次执行还没有结束。',
    codex_access: '当前会话或项目权限不符，已停止派发。',
    codex_queue_missing: '消息已离开队列，请查看原会话确认。',
    codex_unavailable: '无法启动本机 Codex。',
    codex_protocol: 'Codex 未接受请求，请核对客户端版本和会话状态。',
    codex_timeout: 'Codex 响应超时。',
    codex_auth: '请在本机 Codex 重新登录。',
    codex_uncertain: '暂时无法确认执行状态。为避免重复派发，请先查看原会话。',
    codex_failed: 'Codex 结束了这次任务，请查看原会话。',
    codex_limit: 'Codex 达到用量或速率限制。',
    unavailable: '暂时无法读取本机 Codex 工作记录。',
    offline: '本机服务未连接。可在终端运行 ai-office --reuse。',
  },
  en: {
    discussion_empty: 'No public response to share. Later rounds are blocked.',
    discussion_relay: 'The relay to a subagent could not be verified. Check the guest list or invite their lead.',
    chat_paused: 'Dispatch paused. Resume in Tasks.',
    off_duty: 'An employee is off duty. Choose someone else or clock them in under Tasks → Employees.',
    nudge_pending: 'A nudge is already pending at this desk. Check its delivery first.',
    chat_unanswered: 'The lead finished without a matching reply. Check the lead thread.',
    badge_conflict: 'This seat has changed or is pinned. Choose another seat.',
    revision: 'This record has changed. Reopen it.',
    in_workflow: 'Reassign this employee’s workflow steps first.',
    workflow_name: 'This workflow name is taken.',
    workflow_delegate: 'Choose a lead or an employee. Temporary subagents can’t be saved in a workflow.',
    invalid: 'Check the assignment and recipient.',
    missing: 'Thread or task unavailable. Refresh the list.',
    duplicate: 'This task ID already exists. Check Tasks.',
    duplicate_name: 'Choose the existing employee or a new name.',
    private_input: 'Remove possible credentials before assigning.',
    dependency: 'Select a valid prerequisite.',
    storage: 'Local storage unavailable. Dispatch paused.',
    forbidden: 'The local session changed. Reload this page.',
    codex_busy: 'The conversation is in use or its last turn is still open.',
    codex_access: 'The conversation or project permissions do not match.',
    codex_queue_missing: 'The message left the queue. Check the conversation.',
    codex_unavailable: 'Could not start Codex.',
    codex_protocol: 'Codex rejected the request. Check the client version and thread.',
    codex_timeout: 'Codex timed out.',
    codex_auth: 'Sign in to Codex on this computer.',
    codex_uncertain: 'Delivery is uncertain. Check the conversation before assigning again.',
    codex_failed: 'Codex stopped the task. Open the conversation for details.',
    codex_limit: 'Codex usage or rate limit reached.',
    unavailable: 'Local Codex activity unavailable.',
    offline: 'Disconnected. Run ai-office --reuse in Terminal.',
  },
});
export function explain(err: unknown) {
  return (err instanceof Error && issues[err.message]) || issues.offline;
}
export function clockTime(time: number) {
  const date = toLocalIsoDateTime(time);
  return date.startsWith(toLocalIsoDate()) ? date.slice(11) : date;
}
export function age(stamp: number, now: number) {
  const seconds = Math.max(0, Math.floor((now - stamp) / 1000));
  if (seconds < 8) return tr({ zh: '刚刚', en: 'Now' });
  if (seconds < 60) return tr({ zh: seconds + ' 秒前', en: seconds + 's ago' });
  if (seconds < 3600) return tr({ zh: Math.floor(seconds / 60) + ' 分钟前', en: Math.floor(seconds / 60) + 'm ago' });
  return clockTime(stamp);
}

export const display = (m: Member) => m.badge?.alias || m.nickname || m.name;
export const called = (m: Member) => m.badge?.alias || m.roomName || m.nickname || m.name;
export { seatCode } from './contract.ts';
export const isLead = (m: Member) => m.id === m.rootId;
export function cleanTitle(m: Member) {
  return (
    m.roomName ||
    m.name
      .replace(/^(?:wip\s+|制作|开发)/i, '')
      .replace(/\s+blender$/i, '')
      .trim() ||
    m.name
  );
}
export function threadURL(id: string) {
  return 'codex://threads/' + encodeURIComponent(id);
}
