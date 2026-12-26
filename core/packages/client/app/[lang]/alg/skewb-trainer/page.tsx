'use client';

import LiquidGlassChips from '@/components/LiquidGlassChips';
import PageHeading from '@/components/PageHeading';
import TrainingStatsPanel from '@/components/TrainingStatsPanel';

// SkewbSkills trainer — orchestrator.
// Port of annikastein.github.io/SkewbPage/SkewbSkills. Three modes
// (First Layer / L2L Alg / One-Looking) share a timer + keyboard shortcuts.
// Engine logic lives in _lib; this file wires mode switch, layout, timer,
// and the mode-aware keydown handler (Enter=generate, Space=start/stop, R=reset).

import { useEffect, useRef } from 'react';
import Link from '@/components/AppLink';
import { useTranslation } from 'react-i18next';
import { Layers, RotateCcw, Eye, TimerReset, ArrowRight } from '@app-foundation/icons/lucide';
import AlgPuzzlePicker from '@/components/AlgPuzzlePicker';
import { useSkewbTrainer, type SkewbMode } from './_lib/useSkewbTrainer';
import FirstLayerPanel from './_components/FirstLayerPanel';
import AlgPanel from './_components/AlgPanel';
import OneLookPanel from './_components/OneLookPanel';
import '@/app/[lang]/alg/_trainer/trainer.css';
import './skewb.css';
import { tr } from '@/i18n/tr';
import { useTrainingHost } from '@/lib/training-host';

export default function SkewbTrainerPage() {
  const host = useTrainingHost();
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  const lang = (i18n.language.startsWith('zh') ? 'zh' : 'en');

  const t = useSkewbTrainer();
  const trainerRef = useRef(t);
  trainerRef.current = t;

  // Mode-aware global keyboard shortcuts. Ignore repeats, modifier chords, and interactive controls.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target;
      if (el instanceof HTMLElement && (
        el.tagName === 'INPUT'
        || el.tagName === 'TEXTAREA'
        || el.tagName === 'SELECT'
        || el.tagName === 'BUTTON'
        || el.tagName === 'A'
        || el.isContentEditable
        || Boolean(el.closest('button, select, input, textarea, a, [contenteditable="true"], [role="button"], [role="switch"]'))
      )) {
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        trainerRef.current.generate();
      } else if (e.key === ' ') {
        e.preventDefault();
        trainerRef.current.toggleTimer();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        trainerRef.current.resetTimer();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const modes: { key: SkewbMode; en: string; zh: string; icon: React.ReactNode
 }[] = [
    { key: 'flt', en: 'First Layer', zh: '第一层', icon: <Layers size={15} />
    },
    { key: 'alg', en: 'L2L Alg', zh: 'L2L 公式', icon: <RotateCcw size={15} /> },
    { key: 'ol', en: 'One-Looking', zh: '一步看穿', icon: <Eye size={15} /> },
  ];

  return (
    <div className="trainer-root">
      {!host && <div className="trainer-topbar">
        <AlgPuzzlePicker
          current="skewb"
          linkFor={(id) => ({ href: `/alg/${id}` })}
          isZh={isZh}
        />
      </div>}
      <div className="sk-root">
        <PageHeading backHref="/alg" titleClassName="sk-title">{tr({ zh: 'Skewb 技巧训练', en: 'Skewb Skills'
        })}</PageHeading>
        <p className="sk-subtitle">
          {tr({ zh: '三种训练模式:第一层、L2L 公式、一步看穿。', en: 'Three training modes: First Layer, L2L Algs, and One-Looking.'
        })}
        </p>

        <Link href={`/${lang}/alg/skewb/sarahs-advanced/select`} className="sk-altlink">
          {tr({ zh: "练习 Sarah's Advanced 公式集", en: "Practise Sarah's Advanced algorithms" })}
          <ArrowRight size={14} />
        </Link>

        {/* mode switcher */}
        <LiquidGlassChips
          ariaLabel={tr({ zh: '训练模式', en: 'Training mode' })}
          items={modes.map((m) => ({ value: m.key, label: <>{m.icon}{tr(m)}</> }))}
          value={t.mode}
          onChange={t.setMode}
        />

        <div className="sk-body">
          {t.mode === 'flt' ? (
            <FirstLayerPanel
              isZh={isZh}
              flt={t.flt}
              scramble={t.fltScramble}
              colour={t.fltColour}
              onGenerate={t.generate}
              onLength={t.setFltLength}
              onShuffle={t.setFltShuffle}
              onAnyColour={t.setFltAnyColour}
              onShowImg={t.setFltShowImg}
            />
          ) : t.mode === 'alg' ? (
            <AlgPanel
              isZh={isZh}
              view={t.algView}
              onView={t.setAlgView}
              selectedCategories={t.selectedCategories}
              selectedIds={t.selectedIds}
              onToggleCategory={t.toggleCategory}
              onToggleId={t.toggleId}
              onToggleAll={t.toggleAll}
              onTogglePi={t.togglePi}
              onTogglePeanut={t.togglePeanut}
              onToggleL={t.toggleL}
              showImg={t.algShowImg}
              onShowImg={t.setAlgShowImg}
              scramble={t.algScramble}
              currentCase={t.currentCase}
              hasSelection={t.hasAlgSelection}
              onGenerate={t.generate}
            />
          ) : (
            <OneLookPanel
              isZh={isZh}
              ol={t.ol}
              scramble={t.olScramble}
              onGenerate={t.generate}
              onExtra={t.setOlExtra}
              onShowImg={t.setOlShowImg}
            />
          )}
        </div>

        {/* shared timer */}
        <div className="sk-timer-wrap">
          <div className={t.timerState === 'running' ? 'sk-timer is-running' : 'sk-timer is-stopped'}>
            {t.timeText}
          </div>
          <div className="sk-timer-actions">
            <button type="button" className="sk-timer-btn" onClick={t.toggleTimer}>
              {t.timerState === 'running'
                ? tr({ zh: '停止', en: 'Stop' })
                : tr({ zh: '开始', en: 'Start'
                })}
            </button>
            <button type="button" className="sk-timer-btn" onClick={t.resetTimer}>
              <TimerReset size={15} />
              {tr({ zh: '重置', en: 'Reset' })}
            </button>
          </div>

          {t.mode === 'alg' && t.pbText ? (
            <div className={t.isPB ? 'sk-timer-pb is-new' : 'sk-timer-pb'}>
              {t.isPB ? (
                tr({ zh: '本案例新纪录!', en: "That's a PB!" })
              ) : (
                <>
                  {tr({ zh: '本案例最好:', en: 'Best for this case: ' })}
                  <span className="sk-pb-value">{t.pbText}</span>
                </>
              )}
            </div>
          ) : null}

          <div className="sk-kbd-hint">
            <span className="sk-kbd">Enter</span> {tr({ zh: '新打乱', en: 'new scramble'
            })}
            {'  '}
            <span className="sk-kbd">Space</span> {tr({ zh: '开始/停止', en: 'start/stop'
            })}
            {'  '}
            <span className="sk-kbd">R</span> {tr({ zh: '重置', en: 'reset' })}
          </div>
        </div>
        <TrainingStatsPanel group={`skewb:${t.mode}`} />
      </div>
    </div>
  );
}
