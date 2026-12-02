import { tr, type Msg } from '@/i18n/tr';

const messages: Record<string, Msg> = {
  'Competition not found': { zh: '找不到这场比赛。', en: 'Competition not found.' },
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
};

export function competitionErrorMessage(error: unknown, fallback: string) {
  const detail = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  const reasons = detail.split('; ');
  if (!reasons.every(reason => Object.hasOwn(messages, reason))) return fallback;
  return reasons.map(reason => tr(messages[reason])).join(' ');
}
