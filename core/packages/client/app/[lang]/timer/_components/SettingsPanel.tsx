'use client';

import { usesStackmatPads, STACKMAT_PAD_HOLD_MS } from '@/components/stackmat-catalog';
import { embeddedInspectionSec } from '../_shell/assessmentInspection';
import { assessmentSettings, fixedAssessmentSetting } from '../_shell/assessmentSettings';
import TimerReadout from './TimerReadout';
import TimerDisplayModeSetting from './TimerDisplayModeSetting';
import MoreToggle from '@/components/MoreToggle';
import { useDouyinToolSurface } from '@/lib/douyin-content';
import { TimerSyncSeedSettings, TimerRankSettings, TimerBackupSettings, TimerImportSettings, timerUndoCopy, TimerSoloAppearanceSections, TimerSoloResultSettings, TimerSoundSettings, TimerMetronomeSettings } from '@cuberoot/timer-ui';

/**
 * Settings panel — modal launched from the topbar gear button.
 */

import { useEffect, useRef, useState } from 'react';
import { ChevronRight } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import type { MoreMenuItem } from './MoreMenu';
import { getSettings, resetSettings, updateSettings, useSettings } from '../_lib/settings';
import { TimerKeymapSettings, TimerGoalSettings, TimerRoundSettings, TimerSettingsPanel, useTimerConfirm } from '@cuberoot/timer-ui';
import { warmupSound, play, playInspectionBeep } from '../_lib/sound';
import { isVoiceAvailable } from '../_lib/sound/voice';
import { resetTimerSyncSeed } from '@cuberoot/shared/timer/sync-seed';
import { reanalyzeAll } from '../_lib/storage/reanalyze';
import { flushTimerWrites, exportJson, exportSpeedstacks, restoreTimerJson, inspectImportJson, listBackups, migrateSessions, currentTimerDatabase, timerUndoAction, undoTimerImport, loadAll, pushBackup, restoreBackup } from '../_lib/storage/db';



import { exportCstimerJson } from '../_lib/storage/export_cstimer';
import { exportSolvesCsv } from '../_lib/storage/export_csv';
import { uploadBackup, restoreFromCloud, fetchBackupMeta } from '../_lib/storage/cloud';
import { getSessionToken, useIsAdmin, useAuthUser, authActions } from '@/lib/auth-store';
import { useRankCountry } from '../_shared/use-rank-country';
import { type EventId } from '../_lib/types';

import {
  timerSettingFieldContract,
  timerSettingFieldStates,
  timerWcaScrambleEventId,
  timerWcaSupportsOptimal,
  type TimerSettingCategoryId,
  type TimerSettingFieldId,
} from '@cuberoot/shared/timer';
import { TimerAttemptSplitSettings, TimerBooleanSettingRow, TimerTimingSettingsSections, TimerSmartCubeSettingsFields, type TimerBooleanControlProps } from '@cuberoot/timer-ui';
import { canUseRandomOptimal333 } from '../_lib/scramble/optimal333_pool';
import { TimerPreScrambleSettings, TimerColorNeutralSetting } from '@cuberoot/timer-ui';
import { useMetronome, setMetronome, tapTempo } from '@/lib/metronome';
import { CountryInput } from '@/components/CountryInput';

import SharedBoolToggle from '@/components/BoolToggle';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { TIMER_REANALYZE_SETTING_FIELD_IDS, TimerReanalyzeSettings, TimerResetSettings, TimerExportSettings, type TimerExportFormat } from '@cuberoot/timer-ui';
import { tr } from '@/i18n/tr';


// .settings-row* 原语来自 wca-source.css(现已提取到共享 components/)—— 以前靠
// WcaSourceConfig 顺带 import 进来,「打乱来源」那节移出后这里得自己 import,否则每个 Row 掉样式。
import '@/components/wca-source.css';

interface Props {
  migrate?: boolean;
  onViewGroup: (id: string, event: EventId) => Promise<void>;
  assessment?: boolean;
  layoutAction: NonNullable<React.ComponentProps<typeof TimerSettingsPanel>['layoutAction']>;
  liveShare?: React.ReactNode;
  onClose: () => void;
  actions: readonly MoreMenuItem[];
  presenceControl?: React.ReactNode;
  playersControl?: React.ReactNode;
  /** Current event — target-time setting applies to this event. */
  event: EventId;
  mergeSlotRef: (element: HTMLDivElement | null) => void;
  /** Called after the local DB is wholesale-replaced (cloud restore) so the host can refresh. */
  onDataReplaced?: () => void;
  reanalyzeBusy: boolean;
  setReanalyzeBusy: (busy: boolean) => void;
  onStagesUpdated: () => void;
}

interface SettingsSectionProps {
  category: TimerSettingCategoryId;
  activeCategory: TimerSettingCategoryId;
  title?: string;
  children: React.ReactNode;
  headerControl?: React.ReactNode;
}

function SettingsSection({ category, activeCategory, title, children, headerControl }: SettingsSectionProps) {
  if (category !== activeCategory) return null;
  return (
    <section className="settings-section">
      {(title || headerControl) && (
        <div className="settings-section-head">
          {title && <h4>{title}</h4>}
          {headerControl}
        </div>
      )}
      {children}
    </section>
  );
}

export default function SettingsPanel({ migrate, onViewGroup, assessment, layoutAction, onClose, event, actions, presenceControl, playersControl, mergeSlotRef, onDataReplaced, reanalyzeBusy, setReanalyzeBusy, onStagesUpdated, liveShare }: Props) {
  const preferences = useSettings();
  const s = assessment ? assessmentSettings(preferences) : preferences;
  const fixedInspection = assessment ? embeddedInspectionSec() : undefined;
  const renderTimingBooleanControl = (props: TimerBooleanControlProps) => {
    const path = timerSettingFieldContract(props.settingId).storagePath;
    if (fixedInspection !== undefined && path === 'inspectionSec') {
      return renderBoolToggle({ ...props, value: fixedInspection > 0, disabled: true });
    }
    return renderBoolToggle(assessment && fixedAssessmentSetting(path) ? { ...props, disabled: true } : props);
  };
  const douyin = useDouyinToolSurface();
  const optimalUser = useAuthUser();
  const metro = useMetronome();
  const [activeCategory, setActiveCategory] = useState<TimerSettingCategoryId>(migrate ? 'data' : 'timer');
  const [undoAction, setUndoAction] = useState(timerUndoAction);
  const undo = undoAction && timerUndoCopy(undoAction, tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh');
  async function reanalyzeStages() {
    setReanalyzeBusy(true);
    try {
      const result = await reanalyzeAll();
      if (result.updated) {
        await flushTimerWrites();
        setUndoAction(timerUndoAction());
        onStagesUpdated();
      }
      return result;
    } finally {
      setReanalyzeBusy(false);
    }
  }
  const [undoFailed, setUndoFailed] = useState(false);
  const dataReplaced = () => {
    setUndoAction(timerUndoAction());
    setUndoFailed(false);
    onDataReplaced?.();
  };
  // Keep draft in sync when the active seed changes externally (e.g. settings reset).

  // WCA 真题沿用各项目既有的同态最优能力；随机状态只接三阶云端最优表。
  // 偏好本身不清空，切回可用来源/项目时自动恢复。
  const wev = timerWcaScrambleEventId(event);
  const hasOptimal = timerWcaSupportsOptimal(wev);
  const optimalAvailable = s.scrambleSource === 'wca'
    ? hasOptimal
    : canUseRandomOptimal333(event, s.scrambleSource, !!optimalUser, s.syncSeed);
  // ── Import / export status ──
  const [ioMsg, setIoMsg] = useState<string | null>(null);
  const ioMsgTimerRef = useRef<number | null>(null);

  // ── Cloud backup state ──
  const isAdmin = useIsAdmin();
  const user = useAuthUser();
  const { accountCountry: rankAccountCountry } = useRankCountry();
  const login = authActions.login;
  useEffect(() => {
    return () => {
      if (ioMsgTimerRef.current !== null) window.clearTimeout(ioMsgTimerRef.current);
    };
  }, []);

  function flashIoMsg(msg: string): void {
    setIoMsg(msg);
    if (ioMsgTimerRef.current !== null) window.clearTimeout(ioMsgTimerRef.current);
    ioMsgTimerRef.current = window.setTimeout(() => {
      setIoMsg(null);
      ioMsgTimerRef.current = null;
    }, 2000);
  }

  function downloadText(contents: string, mime: string, fileName: string): void {
    const blob = new Blob([contents], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    try { a.click(); }
    finally { window.setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }

  async function onExport(format: TimerExportFormat): Promise<void> {
    try {
      const date = toLocalIsoDate();
      if (format === 'cuberoot') {
        downloadText(exportJson(), 'application/json', `cuberoot-timer-${date}.json`);
        flashIoMsg(tr({ zh: 'CubeRoot 备份已导出', en: 'CubeRoot backup exported' }));
        return;
      }
      if (format === 'speedstacks') {
        const solves = loadAll()[event] ?? [];
        if (!solves.length) {
          flashIoMsg(tr({ zh: '当前项目没有可导出的成绩。', en: 'No solves to export for this event.' }));
          return;
        }
        downloadText(exportSpeedstacks(solves), 'text/plain;charset=utf-8', `cuberoot-timer-${event}-${date}.ss.txt`);
        flashIoMsg(tr({
          zh: `已导出当前项目的 ${solves.length} 条成绩`,
          en: `Exported ${solves.length} ${solves.length === 1 ? 'solve' : 'solves'} from this event`,
        }));
        return;
      }
      const result = format === 'cstimer' ? await exportCstimerJson() : exportSolvesCsv();
      const { solveCount } = result;
      if (!solveCount) {
        flashIoMsg(tr({ zh: '当前没有可导出的成绩。', en: 'No solves to export.' }));
        return;
      }
      if ('json' in result) {
        const { sessionCount } = result;
        downloadText(result.json, 'application/json', `cuberoot-export-${date}.json`);
        flashIoMsg(tr({
          zh: `已导出 ${solveCount} 条成绩（${sessionCount} 个分组）`,
          en: `Exported ${solveCount} ${solveCount === 1 ? 'solve' : 'solves'} from ${sessionCount} ${sessionCount === 1 ? 'session' : 'sessions'}`,
        }));
      } else {
        downloadText(result.csv, 'text/csv;charset=utf-8', `cuberoot-solves-${date}.csv`);
        flashIoMsg(tr({
          zh: `已导出 ${solveCount} 条成绩`,
          en: `Exported ${solveCount} ${solveCount === 1 ? 'solve' : 'solves'}`,
        }));
      }
    } catch {
      flashIoMsg(tr({ zh: '导出失败。', en: 'Export failed.' }));
    }
  }

  const settingStates = timerSettingFieldStates({
    event,
    source: s.scrambleSource,
    development: process.env.NODE_ENV !== 'production',
    admin: isAdmin,
    signedIn: !!user,
    optimalAvailable,
    roundEnabled: s.round.on,
    rankEnabled: s.rankScopes.some((scope) => scope === 'NR' || scope === 'CR'),
    rankAccountCountry,
    showCubePreview: s.showCubePreview,
    soundsEnabled: s.soundsEnabled,
    voiceAvailable: isVoiceAvailable(),
    metronomeEnabled: s.metronomeOn,
    localBackupsExpanded: false,
    stagedImport: false,
    importUnresolved: false,
    cloudBusy: false,
    importBusy: false,
    reanalyzeBusy,
    syncSeedDraft: s.syncSeed ?? '',
    activeSyncSeed: s.syncSeed,
  });
  const confirmDialog = useTimerConfirm();
  function settingState(id: TimerSettingFieldId) {
    const state = settingStates.find((field) => field.id === id);
    if (!state) throw new Error(`Missing timer setting state: ${id}`);
    return state;
  }

  return (
    <TimerSettingsPanel categories={assessment ? ['timer', 'smart-cube', 'appearance', 'sound'] : douyin ? ['timer', 'smart-cube', 'appearance', 'sound', 'data', 'advanced'] : undefined} language={tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh'}
      layoutAction={layoutAction} actions={actions} renderActionLink={props => <AppLink {...props} prefetch={false} />}
      playersControl={playersControl}
      presenceControl={presenceControl}
      resetControl={!assessment && <TimerResetSettings onReset={resetSettings} localize={tr} />}
      activeCategory={activeCategory} onCategoryChange={setActiveCategory} onClose={onClose}>
        <TimerTimingSettingsSections
          timingRequired={assessment}
          liveShare={liveShare}
          active={activeCategory === 'timer'}
          fixedHoldMs={usesStackmatPads(s) ? STACKMAT_PAD_HOLD_MS : undefined}
          localize={tr}
          onChange={updateSettings}
          renderBooleanControl={renderTimingBooleanControl}
          value={s}
        />
        {activeCategory === 'timer' && <TimerSoloResultSettings language={tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh'}
          columns={s.statsRollingColumns} onColumnsChange={statsRollingColumns => updateSettings({ statsRollingColumns })} />}

        {activeCategory === 'smart-cube' && <>
          <TimerSmartCubeSettingsFields value={s} localize={tr} onChange={updateSettings} renderBooleanControl={renderTimingBooleanControl}
            orientationControl={<TimerPreScrambleSettings only="training" value={s} onChange={updateSettings} localize={tr} />} />
          <div className="timer-settings-actions">
            <AppLink className="timer-settings-action" href="/timer/accuracy" prefetch={false} onClick={onClose}>
              <span>{tr({ zh: '计时精度与基准测试', en: 'Timing accuracy and benchmarks' })}</span>
              <ChevronRight size={16} aria-hidden="true" />
            </AppLink>
          </div>
          {settingState('settings.smart-cube.fake-cube').visible && (
            <section className="settings-section">
            <details className="settings-disclosure">
              <MoreToggle as="summary">{tr({ zh: '开发调试', en: 'Developer tools' })}</MoreToggle>
            <BooleanSettingRow
              id="settings.smart-cube.fake-cube"
              value={s.showAdminFakeCube}
              onChange={(v) => updateSettings({ showAdminFakeCube: v })}
            />
            </details>
            </section>
          )}
        </>}

        <SettingsSection
          category="training"
          activeCategory={activeCategory}
          title={tr({ zh: '目标与分段', en: 'Goals and splits' })}
        >
          <TimerAttemptSplitSettings
            bldVisible={settingState('settings.training.bld-memo-split').visible}
            localize={tr}
            onChange={updateSettings}
            renderBooleanControl={({ label, onChange, value }) => (
              <SharedBoolToggle label={label} onChange={onChange} value={value} />
            )}
            stageVisible={settingState('settings.training.stage-splits').visible}
            value={s}
          />
          <TimerGoalSettings value={s} event={event} onChange={updateSettings} localize={tr} trainingTiming />
        </SettingsSection>

        <SettingsSection
          category="scramble"
          activeCategory={activeCategory}
          title={tr({ zh: '规则与朝向', en: 'Rules and orientation' })}
        >
          {/* 2x2 的「最优」已挪到打乱条上的口径 picker(Scramble222ModePicker,随机状态与真题统一)。
              其余项目保留同一行：当前来源不支持时置灰，切项目后布局不会跳。 */}
          {settingState('settings.scramble.optimal').visible && (
            <TimerBooleanSettingRow
              field={timerSettingFieldContract('settings.scramble.optimal')}
              label={settingLabel('settings.scramble.optimal')}
              value={optimalAvailable ? s.wcaUseOptimal : false}
              onChange={(v) => updateSettings({ wcaUseOptimal: v })}
              disabled={settingState('settings.scramble.optimal').disabled}
              hint={s.scrambleSource === 'random' && event === '333' && !optimalUser
                ? tr({ zh: '登录后可用', en: 'Sign in to use' })
                : s.scrambleSource === 'random' && event === '333' && !!optimalUser && !!s.syncSeed
                  ? tr({ zh: '同步种子开启时不可用', en: 'Unavailable with a sync seed' })
                  : !optimalAvailable ? tr({ zh: '当前项目或出题来源不支持', en: 'Unavailable for this event or scramble source' }) : undefined}
              renderBooleanControl={renderTimingBooleanControl}
            />
          )}
          {settingState('settings.scramble.auto-mark-wca').visible && (
            <BooleanSettingRow
              id="settings.scramble.auto-mark-wca"
              value={s.autoMarkWcaScramble}
              onChange={(v) => updateSettings({ autoMarkWcaScramble: v })}
            />
          )}
          <div ref={mergeSlotRef} />
          <TimerPreScrambleSettings only="normal" value={s} onChange={updateSettings} localize={tr} />
          <TimerColorNeutralSetting event={event} value={s.cnMode} onChange={cnMode => updateSettings({ cnMode })} localize={tr} />
        </SettingsSection>

        {activeCategory === 'sound' && (
          <>
            <TimerSoundSettings value={s} onChange={updateSettings} localize={tr} voiceAvailable={isVoiceAvailable()} onWarmup={warmupSound} onPreview={() => play('start')} />
            <TimerMetronomeSettings value={s} bpm={metro.bpm} onChange={updateSettings} onBpmChange={bpm => setMetronome({ bpm })} onTap={tapTempo} onWarmup={warmupSound} onPreviewBeep={playInspectionBeep} localize={tr} />
          </>
        )}

        <SettingsSection
          category="data"
          activeCategory={activeCategory}
          title={tr({ zh: '导入与导出', en: 'Import and export'
        })}
        >
          <TimerImportSettings web disabled={reanalyzeBusy} onViewGroup={onViewGroup} database={activeCategory === 'data' ? currentTimerDatabase() : undefined} language={tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh'} importSessions={async (sessions, canCommit) => {
            const saved = await migrateSessions(sessions, canCommit);
            dataReplaced();
            return saved;
          }} importBackup={async (text, canCommit) => {
            const preview = inspectImportJson(text);
            if (!preview) throw new Error('Invalid backup');
            if (!await confirmDialog({
              message: tr({ en: 'Restore this CubeRoot backup and replace all solves on this device?', zh: '恢复这个 CubeRoot 备份并替换本机已有的全部成绩？' }),
              destructive: true,
              confirmLabel: tr({ zh: '恢复', en: 'Restore' }),
            })) return false;
            if (!await restoreTimerJson(text, canCommit)) throw new Error('Import failed');
            dataReplaced();
            return true;
          }} />
          {undo && <button className="hint-btn" type="button" disabled={reanalyzeBusy} onClick={async () => {
            if (!await confirmDialog({
              message: undo.message,
              destructive: true,
              confirmLabel: undo.label,
            })) return;
            try { await undoTimerImport(); dataReplaced(); }
            catch { setUndoFailed(true); }
          }}>{undo.label}</button>}
          {undoFailed && <p role="alert">{tr({zh:'撤销失败，已保留原记录。',en:'Undo failed. Your data was kept.'})}</p>}
          <TimerExportSettings localize={tr} onExport={onExport} />
          {ioMsg !== null && (
            <p className="hint" role="status" aria-live="polite">{ioMsg}</p>
          )}
        </SettingsSection>
        {activeCategory === 'data' && <TimerBackupSettings disabled={reanalyzeBusy} language={tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh'} every={s.autoBackupEvery} onEveryChange={autoBackupEvery => updateSettings({ autoBackupEvery })}
          uid={user?.uid} owner={getSessionToken()} login={login} local={{ create: pushBackup, list: listBackups, restore: async (key, canCommit) => {
            if (!await restoreBackup(key, canCommit)) throw new Error('Restore failed'); dataReplaced();
          } }} cloud={{ meta: fetchBackupMeta, upload: uploadBackup, restore: async canCommit => {
            const result = await restoreFromCloud(canCommit);
            if (result === 'invalid') throw new Error('Invalid backup');
            if (result === 'ok') { dataReplaced(); }
            return result === 'ok';
          } }} />}

        {/* Keep the result available when switching categories during a write. */}
        <TimerReanalyzeSettings active={activeCategory === 'data'} language={tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh'}
          running={settingState(TIMER_REANALYZE_SETTING_FIELD_IDS[0]).disabled} run={reanalyzeStages} />

        {activeCategory === 'appearance' && (
          <TimerSoloAppearanceSections language={tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh'}
            value={s} onChange={updateSettings} renderBooleanControl={renderTimingBooleanControl}
            renderReadout={text => <TimerReadout text={text} />} displayMode={!assessment && <TimerDisplayModeSetting />}
            rankings={<TimerRankSettings language={tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh'} scopes={s.rankScopes} country={s.rankCountry ?? ''} accountCountry={rankAccountCountry} onScopes={rankScopes => updateSettings({ rankScopes })} onCountry={rankCountry => updateSettings({ rankCountry })} renderCountry={() => <CountryInput value={(s.rankCountry ?? '').toLowerCase()} onChange={iso2 => updateSettings({ rankCountry: iso2.toUpperCase() })} placeholder="" />} login={!user ? login : undefined} />}
          />
        )}

        {activeCategory === 'training' && <TimerRoundSettings value={s} onChange={patch => updateSettings({ round: { ...getSettings().round, ...patch } })} localize={tr} />}

        <SettingsSection
          category="advanced"
          activeCategory={activeCategory}
          title={tr({ zh: '快捷键与手势', en: 'Shortcuts and gestures' })}
        >
          <TimerKeymapSettings value={s.keymap} onChange={update => updateSettings({ keymap: update(getSettings().keymap) })} localize={tr} />
        </SettingsSection>
        <SettingsSection
          category="advanced"
          activeCategory={activeCategory}
        >
          <details className="settings-disclosure">
            <MoreToggle as="summary">{tr({ zh: '同步种子（生成相同打乱）', en: 'Sync seed (matching scrambles)' })}</MoreToggle>
          <TimerSyncSeedSettings value={s} language={tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh'} onReset={seed => updateSettings(resetTimerSyncSeed(getSettings(), seed))} />
          </details>
        </SettingsSection>

    </TimerSettingsPanel>
  );
}

function settingLabel(id: TimerSettingFieldId): string {
  return tr(timerSettingFieldContract(id).copy);
}

/** Keeps the canonical site-wide switch DOM while shared timer-ui owns the setting row. */
function renderBoolToggle({
  disabled,
  label,
  onChange,
  value,
}: TimerBooleanControlProps) {
  return (
    <SharedBoolToggle
      disabled={disabled}
      label={label}
      onChange={onChange}
      value={value}
    />
  );
}

function BooleanSettingRow({
  id,
  value,
  onChange,
  children,
  disabled,
}: {
  id: TimerSettingFieldId;
  value: boolean;
  onChange: (value: boolean) => void;
  children?: React.ReactNode;
  disabled?: boolean;
}) {
  const label = settingLabel(id);
  return (
    <div className="settings-row settings-row-boolean" data-setting-id={id}>
      <span className="settings-row-label">{label}</span>
      <span className="settings-row-control">
        <SharedBoolToggle value={value} onChange={onChange} label={label} disabled={disabled} />
        {children}
      </span>
    </div>
  );
}
