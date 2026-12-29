'use client';

// NOTE: 模拟按钮 + win count badge + ⓘ 信息弹窗
// 从 app.js#289-293, #624-795, index.html#36-104 1:1 迁移
// 功能：🎯 A/🎯 B 单选手模拟 + ⚔️ Race 对决 + rand-fill + Clear + ⓘ 弹窗

import { useState, useCallback, useRef, type ReactNode } from 'react';
import { useCalcStore, isMo3ForEvent, isMbfForEvent } from '../stores/calc_store';
import { sampleOneSolve, simulateForPlayer, simulateRace, type SimResult } from '../engine/sim_engine';
import { tr } from '@/i18n/tr';
import { useDialogMotion, useModalDismiss } from '@/hooks/useModalDismiss';
import { useT } from '@/hooks/useT';

// NOTE: 格式化计数徽章文本
// 'geo' 模式：×N (p=X%)
// 'winrate' 模式：62.3%
function formatBadge(count: number, mode: 'geo' | 'winrate', prob?: number): string {
  if (mode === 'winrate') {
    const pct = count * 100;
    return pct >= 1 ? pct.toFixed(1) + '%' : pct.toFixed(2) + '%';
  }
  let text = '×' + count.toLocaleString();
  if (prob !== undefined && prob > 0) {
    const pct2 = prob * 100;
    const pStr = pct2 >= 1 ? pct2.toFixed(1) : pct2.toFixed(2);
    text += ' (p=' + pStr + '%)';
  }
  return text;
}

function InfoDialog({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const t = useT();
  const { motionRef, close } = useDialogMotion(onClose);
  const backdrop = useModalDismiss(close);
  return (
    <div className="info-modal-overlay visible" ref={motionRef} {...backdrop}>
      <div className="info-modal" role="dialog" aria-modal="true" aria-label={t('模拟说明', 'Simulation help')}>
        <button type="button" autoFocus className="info-modal-close calc-btn" aria-label={t('关闭', 'Close')} onClick={close}
          onKeyDown={event => {
            // 说明框只有这一个可聚焦控件。
            if (event.key === 'Tab') event.preventDefault();
          }}
        >&times;</button>
        <div className="info-modal-body">{children}</div>
      </div>
    </div>
  );
}

export function SimButtons({ onError }: { onError: (message: string) => void }) {
  const state = useCalcStore();
  const t = useT();
  const isMbf = isMbfForEvent(state.event);
  const isMo3 = isMo3ForEvent(state.event);
  const format = isMo3 ? 'Mo3' : 'Ao5';

  // NOTE: 徽章状态 — 每个按钮旁的计数/胜率显示
  const [badgeA, setBadgeA] = useState<{ text: string; color: string } | null>(null);
  const [badgeB, setBadgeB] = useState<{ text: string; color: string } | null>(null);
  const [badgeRace, setBadgeRace] = useState<{ text: string; color: string } | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const infoButton = useRef<HTMLButtonElement>(null);

  // NOTE: 隐藏所有徽章
  const hideBadges = useCallback(() => {
    setBadgeA(null);
    setBadgeB(null);
    setBadgeRace(null);
  }, []);

  // NOTE: rand-fill — 只填空格，全满时覆盖所有
  const handleRandFill = useCallback(() => {
    state.fillAttempts(sampleOneSolve);
    state.saveToUrl();
  }, [state]);

  // NOTE: 🎯 A / 🎯 B — 单选手模拟
  const handleSimPlayer = useCallback((p: number) => {
    hideBadges();
    const result: SimResult = simulateForPlayer(p);
    if (result.error) {
      onError(tr(result.error));
      return;
    }
    state.saveToUrl();
    // NOTE: 显示徽章
    if (p === 0 && result.countA !== undefined) {
      setBadgeA({ text: formatBadge(result.countA, 'geo', result.probA), color: '#555' });
    }
    if (p === 1 && result.countB !== undefined) {
      setBadgeB({ text: formatBadge(result.countB, 'geo', result.probB), color: '#555' });
    }
  }, [state, hideBadges, onError]);

  // NOTE: ⚔️ Race — 100K 对决
  const handleRace = useCallback(() => {
    hideBadges();
    const result: SimResult = simulateRace();
    if (result.error) {
      onError(tr(result.error));
      return;
    }
    state.saveToUrl();
    if (result.countA !== undefined) {
      setBadgeA({
        text: formatBadge(result.countA, 'winrate'),
        color: result.winnerA ? '#006400' : '#999',
      });
    }
    if (result.countB !== undefined) {
      setBadgeB({
        text: formatBadge(result.countB, 'winrate'),
        color: result.winnerB ? '#006400' : '#999',
      });
    }
  }, [state, hideBadges, onError]);

  // NOTE: 清空当前 seed 对（原版 app.js#210-223）
  const clearAll = useCallback(() => {
    state.updatePair(() => 0);
    state.clearTargetAvgs();
    state.saveToUrl();
    hideBadges();
  }, [state, hideBadges]);

  return (
    <>
      <div className="controls">
        {/* NOTE: 隐藏 rand-fill 按钮 — numpad Rand 和此处都触发 */}
        <button id="rand-fill" className="controls-btn calc-btn" style={{ display: 'none' }} onClick={handleRandFill}>{tr({ zh: '随机', en: 'Rand'
        })}</button>
        {/* NOTE: 隐藏 clear-all 按钮 — Numpad 长按 ⌫ 联动触发 */}
        <button id="clear-all" className="controls-btn calc-btn" style={{ display: 'none' }} onClick={clearAll}>{tr({ zh: '清空', en: 'Clear' })}</button>

        {state.playerEnabled[0] && (
          <>
            <button className="sim-btn sim-a controls-btn calc-btn" onClick={() => handleSimPlayer(0)}>
              🎯 A
            </button>
            {badgeA && (
              <span className="sim-count visible" style={{ color: badgeA.color }}>{badgeA.text}</span>
            )}
          </>
        )}

        {state.playerEnabled[1] && (
          <>
            <button className="sim-btn sim-b controls-btn calc-btn" onClick={() => handleSimPlayer(1)}>
              🎯 B
            </button>
            {badgeB && (
              <span className="sim-count visible" style={{ color: badgeB.color }}>{badgeB.text}</span>
            )}
          </>
        )}

        {state.playerEnabled[0] && state.playerEnabled[1] && (
          <>
            <button className="sim-btn sim-race controls-btn calc-btn" onClick={handleRace}>
              ⚔️ Race
            </button>
            {badgeRace && (
              <span className="sim-count visible" style={{ color: badgeRace.color }}>{badgeRace.text}</span>
            )}
          </>
        )}

        {/* NOTE: ⓘ 信息按钮 — 原版 index.html#45 */}
        <button ref={infoButton} type="button" className="rand-info" aria-label={t('模拟说明', 'Simulation help')} onClick={() => setShowInfo(true)}>ⓘ</button>
      </div>

      {/* NOTE: ⓘ 方法说明弹窗 — 原版 index.html#48-104 */}
      {showInfo && (
        <InfoDialog onClose={() => {
          setShowInfo(false);
          infoButton.current?.focus({ preventScroll: true });
        }}>
          {!isMo3 && (
            <p><strong>{t('📊 PA 竖条', '📊 PA bar')}</strong> — {t(
              '输入四次成绩后，右侧竖条显示最好可能平均（底部 BPA）到最差可能平均（顶部 WPA）的范围。拖动任一端可反推最后一次需要的成绩。',
              'After four solves, the bar on the right shows the best possible average (BPA) at the bottom and the worst (WPA) at the top. Drag either end to see what you need on the last solve.',
            )}</p>
          )}

          <p><strong>{t('🎲 随机', '🎲 Rand')}</strong> — {t(
            '随机填入空格，全部填满后再点会替换所有成绩。',
            'Fill empty cells with random results. If all cells are full, Rand replaces every result.',
          )} {isMbf
            ? t('每次随机取 10 到 59 分之间的整数，各分数概率相同。选手数据和进步滑杆不影响多盲分数。',
              'Each score is a random whole number from 10 to 59 points. All scores are equally likely. Player data and the sliders have no effect on these scores.')
            : <>
              {t('用核密度估计（KDE）对选手近期的官方单次成绩采样并加入高斯扰动。数据不足时改用对数正态分布。带宽按 Silverman 法则计算。',
                "The simulator uses kernel density estimation (KDE) to sample recent official results with Gaussian noise. With fewer than 10 results, it uses a log-normal distribution. Silverman's rule sets the KDE bandwidth.")}
              {' '}h = 0.9 × min(σ, IQR/1.34) × n<sup>−0.2</sup>
            </>}</p>

          <p><strong>🎯 A / 🎯 B</strong> — {isMbf
            ? t('本模拟器每轮取三次分数的均值（Mo3），等于或高于目标即达标。',
              'In this simulation, each round uses the mean of three scores (Mo3). A mean at or above the target counts as a success.')
            : isMo3
              ? t('每轮取三次成绩的均值（Mo3），等于或低于目标即达标。',
                'Each round uses the mean of three results (Mo3). A mean at or below the target counts as a success.')
              : t('每轮去掉最好和最差成绩，取其余三次的平均（Ao5），等于或低于目标即达标。',
                'Each round uses an average of five solves (Ao5), dropping the best and worst times. An average at or below the target counts as a success.')}
          </p>
          <p>
            <strong>p</strong> = P({format} {isMbf ? '≥' : '≤'} {t('目标', 'target')}) — {t(
              '用 10 万轮模拟中达标的比例估计单轮达标概率。',
              'The estimated chance of success in one round, based on 100,000 simulated rounds.',
            )}<br />
            <strong>×N</strong> — {t('首次达标所需轮数的中位数，按几何分布计算。',
              'The median number of rounds until the first success, calculated from the geometric distribution.')} <span style={{ whiteSpace: 'nowrap' }}>N = ⌈−ln(2) / ln(1−p)⌉</span><br />
            {t('另行模拟一轮达标成绩，填入对应行。', 'The simulator runs additional rounds to show an example that meets the target.')}
          </p>

          <p><strong>⚔️ Race</strong> — {t(
            `启用两位选手后，模拟 10 万轮 ${format} 对决。`,
            `Enable both players to simulate 100,000 head-to-head ${format} rounds.`,
          )} {isMbf
            ? t('每轮平均分较高者获胜。', 'The higher mean score wins each round.')
            : t(`每轮 ${format} 较低者获胜。`, `The lower ${format} wins each round.`)} {t(
              '胜率不计平局，胜率较高的一方显示为绿色。',
              'Win rates exclude ties. The higher win rate appears in green.',
            )}</p>

          {!isMbf && (
            <>
              <p><strong>{t('📈 进步滑杆（A / B）', '📈 Improvement sliders (A / B)')}</strong> — {t(
                '0% 保持原水平。有 Ao100 和目标时，正值按比例向目标靠近。负值按比例增大模拟成绩。',
                'At 0%, results stay at the current level. With an Ao100 and a target, positive values move the baseline toward the target. Negative values increase the results by that percentage.',
              )}</p>

              <p><strong>{t('👤 头像', '👤 Avatars')}</strong> — {t(
                '点击头像，按姓名或 WCA ID 搜索选手。加载最近最多 100 次官方单次成绩用于采样。如有官方平均个人纪录，将其设为目标。',
                'Click an avatar to search for a player by name or WCA ID. The simulator loads up to 100 recent official results and sets the target to their official average PR when available.',
              )}</p>
            </>
          )}

          <p><strong>⌫</strong> — {t('长按可清空所有成绩和目标。', 'Press and hold to clear all results and targets.')}</p>
        </InfoDialog>
      )}
    </>
  );
}

export default SimButtons;
