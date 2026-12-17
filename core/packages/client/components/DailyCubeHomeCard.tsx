'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Clock, Flame, Star } from '@app-foundation/icons/lucide';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import Link from '@/components/AppLink';
import DailyCube3D from '@/components/DailyCube3D';
import { trFor } from '@/i18n/tr';
import {
  FACE_COLORS,
  getDailyChallenge,
  moveFace,
  SOLVED_STATE,
} from '@/lib/daily-cube-engine';
import {
  computeDailyStats,
  countDayCleared,
  useDailyCubeStore,
} from '@/lib/daily-cube-store';
import './daily-home-card.css';

const DEFAULT_SSR_DATE = '2026-12-17';

function formatCountdown(now: Date): string {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const sec = Math.max(0, Math.floor((next.getTime() - now.getTime()) / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function DailyCubeHomeCard({ lang }: { lang: 'zh' | 'en' }) {
  const tr = trFor(lang);
  const store = useDailyCubeStore();
  const [todayIso, setTodayIso] = useState<string>(DEFAULT_SSR_DATE);
  const [countdown, setCountdown] = useState<string>('');

  useEffect(() => {
    const sync = () => {
      const now = new Date();
      setTodayIso(toLocalIsoDate(now));
      setCountdown(formatCountdown(now));
    };
    sync();
    const timer = window.setInterval(sync, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const challenge = useMemo(() => getDailyChallenge(todayIso), [todayIso]);
  const dayRecord = store.days[todayIso];
  const clearedCount = countDayCleared(dayRecord);
  const stats = useMemo(() => computeDailyStats(store, todayIso), [store, todayIso]);

  // Display the next unfinished stage's real cube state (or solved cube when all 3 are done).
  const targetStage = useMemo(() => {
    for (const stage of challenge.stages) {
      if (!dayRecord?.stages[stage.id]) return stage;
    }
    return challenge.stages[2];
  }, [challenge.stages, dayRecord]);

  const previewState = clearedCount === 3 ? SOLVED_STATE : targetStage.initialState;
  const ctaHref = clearedCount === 3 ? '/daily' : `/daily?stage=${targetStage.id}`;
  const ctaLabel = clearedCount === 0
    ? tr({ zh: '开始今日挑战', en: 'Play today' })
    : clearedCount < 3
      ? tr({ zh: `继续挑战 (${clearedCount}/3)`, en: `Continue (${clearedCount}/3)` })
      : tr({ zh: '查看今日战绩', en: 'View results' });

  return (
    <section
      className="daily-home-wrap"
      aria-label={tr({ zh: '每日一魔挑战', en: 'Daily Cube challenge' })}
    >
      <div className="daily-home-card af-glass-surface" data-site-surface="panel">
        <div className="daily-home-visual">
          <DailyCube3D
            cubeState={previewState}
            mode="preview"
            showHalo
            ariaLabel={tr({ zh: '今日三阶魔方实时预览', en: "Live 3D preview of today's 3x3 cube" })}
          />
        </div>

        <div className="daily-home-body">
          <div className="daily-home-eyebrow">
            <span className="daily-home-title">{tr({ zh: '每日一魔', en: 'Daily Cube' })}</span>
            <span className="daily-home-edition">#{challenge.edition}</span>
            <span className="daily-home-date">{todayIso}</span>
            {stats.currentStreak > 0 && (
              <span className="daily-home-streak">
                <Flame size={13} aria-hidden="true" />
                <span>{tr({ zh: `连续 ${stats.currentStreak} 天`, en: `${stats.currentStreak}-day streak` })}</span>
              </span>
            )}
          </div>

          <p className="daily-home-desc">
            {tr({
              zh: '全球同题的三关标准杆三阶挑战：拖拽 3D 魔方逆推打乱状态，最少步还原并生成无剧透色块战绩。',
              en: "One shared three-stage Par-move 3x3 challenge for cubers worldwide. Turn the live 3D cube to unwind today's scramble.",
            })}
          </p>

          <div className="daily-home-stages">
            {challenge.stages.map(stage => {
              const done = dayRecord?.stages[stage.id];
              return (
                <Link
                  key={stage.id}
                  href={`/daily?stage=${stage.id}`}
                  prefetch={false}
                  className={`daily-home-stage-pill${done ? ' is-done' : ''}`}
                >
                  <span className="daily-home-stage-label">{tr(stage.label)}</span>
                  {done ? (
                    <span className={`daily-home-stage-stat${done.medal === 'optimal' ? ' is-optimal' : ''}`}>
                      {done.medal === 'optimal' ? <Star size={12} aria-hidden="true" /> : <Check size={12} aria-hidden="true" />}
                      <span>{done.moveCount}/{stage.par}</span>
                    </span>
                  ) : (
                    <span className="daily-home-stage-par">
                      {tr({ zh: `${stage.par} 步`, en: `Par ${stage.par}` })}
                    </span>
                  )}
                  {done && (
                    <span className="daily-home-stage-dots" aria-hidden="true">
                      {done.moves.slice(0, 6).map((m, idx) => (
                        <i key={idx} style={{ background: FACE_COLORS[moveFace(m)] }} />
                      ))}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="daily-home-cta">
          <Link href={ctaHref} prefetch={false} className="btn-primary daily-home-cta-btn">
            <span>{ctaLabel}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          {countdown && (
            <span className="daily-home-countdown">
              <Clock size={12} aria-hidden="true" />
              <span>{tr({ zh: `明日刷新 ${countdown}`, en: `Resets in ${countdown}` })}</span>
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
