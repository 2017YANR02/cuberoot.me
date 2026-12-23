import { REVIEW_ISSUES, type TimingReview } from '@cuberoot/shared/timing-review';
import type { Msg } from '@/i18n/tr';

type Issue = TimingReview['issues'][number];
type Rule = { code: string; penalty: '+2' | 'DNF' | null; detail: Msg };

export const issues = {
  slide: { zh: '滑表', en: 'Sliding start' },
  touch: { zh: '提前触碰', en: 'Early touch' },
  earlyStop: { zh: '未松手停表', en: 'Late release' },
  stopForm: { zh: '拍表动作', en: 'Stop technique' },
  move: { zh: '起表前转动', en: 'Pre-turn' },
  other: { zh: '其他', en: 'Other' },
} satisfies Record<Issue, Msg>;

// A4b and A6c changed on 2026-01-01. Use the competition's local date.
// https://www.worldcubeassociation.org/regulations/history
const standard: Record<Issue, Rule> = {
  slide: { code: 'A4b', penalty: '+2', detail: {
    zh: '起表时用手指接触凸起的感应区，掌心须基本朝下，位于计时器靠近选手的一侧。仅凭滑动不能判罚。',
    en: 'Start with fingers on the raised sensors and palms facing mostly down on the side nearest you. Sliding alone does not establish a violation.',
  } },
  touch: { code: 'A4b1', penalty: '+2', detail: {
    zh: '启动计时器时，身体任何部位都不得接触魔方。即使没有转动也罚 2 秒。若起表姿势也违反 A4b，两项合计罚 4 秒（A4e）。',
    en: 'Any contact with the puzzle while starting the timer costs 2 seconds, even without a move. A separate A4b violation brings the total to 4 seconds (A4e).',
  } },
  move: { code: 'A3c1', penalty: 'DNF', detail: {
    zh: '观察期间转动魔方或故意改变错位程度，判该次 DNF。允许在规定范围内对齐揭罩时已有的错位（A3c2）。SQ1 的例外见 A3c5。',
    en: 'A move or intentional change in alignment during inspection disqualifies the attempt. See A3c2 for correcting initial misalignment within limits and A3c5 for Square-1 exceptions.',
  } },
  earlyStop: { code: 'A6c', penalty: '+2', detail: {
    zh: '停表前必须完全松开魔方，否则罚 2 秒。若裁判无法判断从停表到松手之间是否有转动或错位变化，可判该次 DNF。',
    en: 'Stopping before fully releasing the puzzle costs 2 seconds. The judge may rule DNF if unsure whether a move or alignment change occurred between stopping and releasing.',
  } },
  stopForm: { code: 'A6d', penalty: '+2', detail: {
    zh: '停表时须双手掌心朝下，平放在感应区。仅用手腕或前臂拍表不符合要求。若同时违反 A6c 且两项均罚时，合计罚 4 秒（A6i）。',
    en: 'Stop with both hands flat on the sensors, palms down. Wrists or forearms alone do not qualify. If A6c and A6d both incur time penalties, the total is 4 seconds (A6i).',
  } },
  other: { code: '', penalty: null, detail: {
    zh: '其他情况没有固定判罚，不计入合计。还原完成前计时器跳停，按 A6b1 或 A6b2 判断，详见判罚说明。',
    en: 'Other cases have no fixed penalty and do not add time. For a timer that stops before the puzzle is solved, see A6b1 and A6b2 in the guide.',
  } },
};
const before2026: Record<Issue, Rule> = {
  ...standard,
  slide: { code: 'A4b', penalty: '+2', detail: {
    zh: '起表时用手指接触凸起的感应区，掌心须朝下，位于计时器靠近选手的一侧。仅凭滑动不能判罚。',
    en: 'Start with fingers on the raised sensors and palms facing down on the side nearest you. Sliding alone does not establish a violation.',
  } },
  earlyStop: { code: 'A6c', penalty: 'DNF', detail: {
    zh: '停表前未完全松开魔方，判该次 DNF。若停表到松手之间没有转动或错位变化，裁判可改判罚 2 秒。',
    en: 'Stopping before fully releasing the puzzle results in DNF. If no move or alignment change occurred before release, the judge may assign a 2-second penalty instead.',
  } },
};

export function rulesFor(date: string) {
  return date && date < '2026-01-01' ? before2026 : standard;
}

export function summarizeIssues(date: string, selected: readonly Issue[]) {
  const table = rulesFor(date);
  const entries = REVIEW_ISSUES.filter(key => selected.includes(key)).map(key => table[key]);
  const rules = entries.map(entry => entry.code).filter(Boolean).join(', ');
  const seconds = entries.filter(entry => entry.penalty === '+2').length * 2;
  const recommendation = entries.some(entry => entry.penalty === 'DNF') ? 'DNF' : seconds ? '+' + seconds : '';
  return { rules, recommendation };
}
