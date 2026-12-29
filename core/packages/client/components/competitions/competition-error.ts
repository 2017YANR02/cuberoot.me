import { COMPETITION_PAID_BRACKET_LEAD_MS } from '@cuberoot/shared/timer';
import { tr, type Msg } from '@/i18n/tr';

const leadMinutes = COMPETITION_PAID_BRACKET_LEAD_MS / 60_000;
const messages: Record<string, Msg> = {
  'The result exceeds the time since the attempt was issued': {
    zh: '成绩超过了本把打乱发出后的实际时长，请核对用时。', en: 'The time entered exceeds the time since this scramble was issued. Check your result.',
  },
  'Official competition authorization is required': { zh: '请从正式比赛官网发起操作。', en: 'Open the competition on the official website to continue.' },
  'Official competition session required. Refresh this page or sign in again.': {
    zh: '请刷新官网页面或重新登录，再继续比赛。', en: 'Refresh the official competition page or sign in again to continue.',
  },
  'Invalid or expired competition authorization': { zh: '比赛请求已失效，请重试。', en: 'Competition authorization expired. Retry the request.' },
  'Competition signing is unavailable': { zh: '比赛服务暂时不可用。', en: 'The competition service is temporarily unavailable.' },
  'An active non-competing chief judge is required': { zh: '请先安排一位未参赛的机构所有者或管理员担任主裁。', en: 'Keep a non-competing owner or administrator available as chief judge.' },
  'In-person Ao5 only supports standard cubes': { zh: '线下 Ao5 仅支持普通魔方。', en: 'In-person Ao5 only supports standard cubes.' },
  [`Paid elimination registration must close at least ${leadMinutes} minutes before the competition starts`]: {
    zh: `收费双败须至少提前 ${leadMinutes} 分钟截止报名。`, en: `Close paid double elimination registration at least ${leadMinutes} minutes before the start.`,
  },
  'The host organization needs an active referee': { zh: '主办机构至少需要一名有监督权限的有效成员。', en: 'The host organization needs at least one active member with referee permissions.' },
  'Only eligible referees from the host organization may claim supervision': { zh: '领取监督任务需要主办机构的监督权限，且本场未报名参赛。', en: 'Claiming requires referee access in the host organization and no entry in this event.' },
  'Finish or release your current supervision assignment first': { zh: '请先完成或释放当前监督任务。', en: 'Finish or release your current assignment first.' },
  'Only an unstarted assignment may be released': { zh: '这项任务已开赛，无法退回队列。', en: 'This assignment has started and cannot be returned to the queue.' },
  'Competition not found': { zh: '找不到这场比赛。', en: 'Competition not found.' },
  'An organizer application is already awaiting review': {
    zh: '已有一份主办申请待审核。申请已保留，请等待审核结果。',
    en: 'You already have an organizer application awaiting review. It has been saved.',
  },
  'This application was already reviewed': {
    zh: '这份申请已审核。请刷新审核队列。',
    en: 'This application has already been reviewed. Refresh the review queue.',
  },
  'Organizer application must be approved before competition publication': {
    zh: '主办资格审核通过后才能发布比赛。', en: 'Your organizer application must be approved before publication.',
  },
  'Registration window has ended': { zh: '报名时间已过，请调整报名截止时间。', en: 'Registration has ended. Set a later registration deadline.' },
  'Registration must close before the competition starts': {
    zh: '报名截止时间须早于或等于开赛时间。', en: 'Registration must close at or before the competition starts.',
  },
  'Add at least one project': { zh: '请至少添加一个项目。', en: 'Add at least one event.' },
  'Configure sessions after registration closes and assign or request supervision': {
    zh: '请将场次安排在报名截止后，并指定监督员或申请协助。', en: 'Schedule sessions after registration closes and assign or request supervisors.',
  },
  'An offline venue is required': { zh: '请填写线下比赛的城市和场馆地址。', en: 'Enter the city and venue address for the in-person competition.' },
  'Recording policy is required': {
    zh: '请填写成绩申诉说明。', en: 'Enter the result appeal policy.',
  },
  'Refund and recording policies are required': {
    zh: '请填写退款规则和成绩申诉说明。', en: 'Enter the refund and result appeal policies.',
  },
  'Configure commission and settlement terms before paid publication': {
    zh: '请填写平台费率和结算条款，再发布收费比赛。', en: 'Set the platform fee and settlement terms before publishing a paid competition.',
  },
  'Platform payment collection is not configured': {
    zh: '平台尚未开通收款，暂时无法发布收费比赛。', en: 'Payments are not configured, so paid competitions cannot be published yet.',
  },
  'Only the registered participant can check in': { zh: '请用报名时的账号检录。', en: 'Check in with the account you used to register.' },
  'Turn on your camera in the arena to check in': {
    zh: '请在赛场开启摄像头，连接成功后会自动重试检录。', en: 'Turn on your camera in the arena. Check-in retries once it connects.',
  },
  'Check-in requires an active online registration during the competition': {
    zh: '请确认已报名，并在检录时间内重试。', en: 'Confirm your registration and try again during check-in.',
  },
  'Finish the currently supervised attempt before starting another entrant': {
    zh: '请先完成当前选手的计时。', en: 'Finish the current attempt before starting another competitor.',
  },
  'Finalization requires a finished competition with all disputes resolved': {
    zh: '比赛结束且所有申诉处理完毕后，才能定稿。', en: 'Finish the competition and resolve all appeals before finalizing.',
  },
  'Close ended sessions and review their results before finalization': {
    zh: '请先处理未完赛的场次，并复核成绩。', en: 'Close unfinished sessions and review their results before finalizing.',
  },
  'Complete the outstanding result reviews before finalization': {
    zh: '先处理待复核的成绩，再定稿。', en: 'Resolve pending result reviews before finalizing.',
  },
  'Self-service elimination competitions require a smart cube': {
    zh: '线上自助双败赛仅支持智能三阶。', en: 'Self-service double elimination requires a smart 3×3 cube.',
  },
  'This seat changed. Refresh before making a ruling': {
    zh: '这个席位的成绩已更新，请重新核对后裁决。', en: 'This seat has changed. Check the updated result before ruling.',
  },
  'The judge and this entrant must be connected by video. If the recording needs review, place the result on hold': {
    zh: '裁判和该选手须接入同一桌视频。需要回看录像时，请暂挂成绩。', en: 'The judge and this entrant must be in the same video room. Hold the result if a recording needs review.',
  },
};

export function competitionErrorMessage(error: unknown, fallback: string) {
  const detail = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  const reasons = detail.split('; ');
  if (!reasons.every(reason => Object.hasOwn(messages, reason))) return fallback;
  return reasons.map(reason => tr(messages[reason])).join(' ');
}
