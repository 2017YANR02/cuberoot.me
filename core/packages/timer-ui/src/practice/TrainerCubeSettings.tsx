'use client';

import { TimerPreScrambleSettings, TimerSmartCubeSettingsFields } from '@cuberoot/timer-ui';
import type { TimerSmartCubeSettings, TimerPreScrambleSettings as OrientationSettings } from '@cuberoot/shared/timer';
import type { CubeStep } from '@cuberoot/shared/timer/reconstruct/steps';
import type { TrainerCubePracticeMode, TrainerCubeView } from './cube-preferences';
import { tr } from './messages';
import BoolToggle from './BoolToggle';
import TrainerCubeViewPicker from './TrainerCubeViewPicker';
import '../timer-settings-panel.css';

/** What each finish line is called, in the words the alg library already uses. */
function stepLabel(step: CubeStep): string {
  switch (step) {
    case 'solved': return tr({ zh: '整体还原', en: 'a full solve' });
    case 'oll': return tr({ zh: '顶层全部朝上', en: 'the last layer oriented' });
    case 'ocll': return tr({ zh: '顶层角块朝上', en: 'the last-layer corners oriented' });
    case 'eoll': return tr({ zh: '顶层棱块朝上', en: 'the last-layer edges oriented' });
    case 'cpll': return tr({ zh: '顶层角块归位', en: 'the last-layer corners placed' });
    case 'f2l': return tr({ zh: '前两层完成', en: 'the first two layers' });
    case 'f2l-3slots': return tr({ zh: '十字和至少三组 F2L 完成', en: 'the cross and at least three F2L pairs' });
    case 'psf2l-extra': return tr({ zh: '十字保留且伪槽目标角和棱归位', en: 'the cross and target pseudo-slot pieces solved' });
    case 'cross': return tr({ zh: '十字完成', en: 'the cross' });
    case 'fb': return tr({ zh: '第一块完成', en: 'the first block' });
    case 'sb': return tr({ zh: '第二块完成', en: 'the second block' });
    case 'cll': return tr({ zh: 'CLL 完成', en: 'CLL' });
    case 'roux-ocll': return tr({ zh: '两侧桥块完整且顶层角块朝上', en: 'oriented corners with both blocks intact' });
    case 'eo4a': return tr({ zh: '剩余六棱朝向完成', en: 'orientation of the last six edges' });
    case 'lse-eolr': return tr({ zh: 'EOLR 完成', en: 'EOLR' });
    case 'cmll': return tr({ zh: 'CMLL 完成', en: 'CMLL' });
  }
}

export function TrainerCubeSettings({ state, settings, updateSettings, externalTimerActive }: {
  state: {
    practiceMode: TrainerCubePracticeMode; setPracticeMode(mode: TrainerCubePracticeMode): void;
    view: TrainerCubeView; setView(view: TrainerCubeView): void;
    stopStep: CubeStep | null; reason: string; cube: { status: { connected: boolean } };
  };
  settings: TimerSmartCubeSettings & OrientationSettings;
  updateSettings(patch: Partial<TimerSmartCubeSettings & OrientationSettings>): void;
  externalTimerActive: boolean;
}) {
  const { practiceMode, view, setView, reason, cube, stopStep } = state;
  const trainerControls = <>
    <div className="settings-row">
      <span>{tr({ zh: '打乱方式', en: 'Scramble mode' })}</span>
      <select className="settings-row-control-select" aria-label={tr({ zh: '智能魔方打乱方式', en: 'Smart cube scramble mode' })}
        value={practiceMode} disabled={reason === 'running'}
        onChange={event => state.setPracticeMode(event.target.value === 'virtual' ? 'virtual' : 'manual')}>
        <option value="manual">{tr({ zh: '手动打乱', en: 'Manual scramble' })}</option>
        <option value="virtual">{tr({ zh: '免打乱', en: 'Virtual scramble' })}</option>
      </select>
    </div>
    <div className="settings-row">
      <span>{tr({ zh: '训练视图', en: 'Training view' })}</span>
      <TrainerCubeViewPicker value={view} onChange={setView} />
    </div>
    {!externalTimerActive && cube.status.connected && <div className="trainer-opts-help">
      {tr({
        zh: `第一下转动开始计时，${stepLabel(stopStep ?? 'solved')}后停表`,
        en: `The first turn starts the clock. It stops at ${stepLabel(stopStep ?? 'solved')}.`,
      })}
    </div>}
  </>;
  return <TimerSmartCubeSettingsFields trainerControls={trainerControls} value={settings} localize={tr}
      onChange={patch => {
        if (patch.liveCubeView !== undefined || patch.liveCubeFinish !== undefined) setView('timer');
        updateSettings(patch);
      }}
      renderBooleanControl={({ value, onChange, label, disabled }) =>
        <BoolToggle value={value} onChange={onChange} label={label} disabled={disabled} />}
      orientationControl={<TimerPreScrambleSettings only="training" value={settings} onChange={updateSettings} localize={tr} />}
    />;
}
