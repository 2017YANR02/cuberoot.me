// Keep this entry, CSS and worker entrypoints in package.json sideEffects.
// Other modules can be dropped when unused: importing one shared hook must
// not eagerly load online video, statistics or reconstruction workspaces.
import './timing-surface.css';
export { useLiveSmartCubeAttempt, TimerLiveSolutionPanel } from './live-smart-cube-attempt';
import './timer-chrome.css';
import './timer-stage-layout.css';
import './timer-battle-layout.css';
import './timer-battle-player.css';
import './timer-room.css';
export { TimerRoomLayout } from './TimerRoomLayout';
export { TimerRoomToolbar, type TimerRoomToolbarProps } from './TimerRoomToolbar';
export { TimerRoomDialog, type TimerRoomDialogProps } from './TimerRoomDialog';
export { TimerRoomLobby, type TimerRoomLobbyProps } from './TimerRoomLobby';
export { TimerNetBattleSettings, type TimerNetBattleSettingsProps } from './TimerNetBattleSettings';
export { useNetRecentRooms } from './useNetRecentRooms';
export { TimerRoomRoundStatus, type TimerRoomRoundStatusProps } from './TimerRoomRoundStatus';
export { TimerRoomIdentity, type TimerRoomIdentityProps } from './TimerRoomIdentity';
export { TimerRoomAdmin, type TimerRoomAdminProps } from './TimerRoomAdmin';
export { TimerRoomHistory, type TimerRoomHistoryProps } from './TimerRoomHistory';
export { TimerRoomPlayers, timerRoomPlayerName } from './TimerRoomPlayers';
export type { TimerRoomPlayersProps } from './TimerRoomPlayers';
export { TimerBattlePlayer, battlePlayerLabel } from './TimerBattlePlayer';
export { TimerBattleHistory, type TimerBattleHistoryProps } from './TimerBattleHistory';
export { TimerBattleSettings, TimerBattleKeyBindings, type TimerBattleSettingsProps } from './TimerBattleSettings';
export { TimerBattleToolbar, type TimerBattleToolbarProps } from './TimerBattleToolbar';
export { TimerBattleCubeControls, type TimerBattleCubeControlsProps } from './TimerBattleCubeControls';
export type { TimerBattlePlayerProps } from './TimerBattlePlayer';
export { TimerBattleLayout, TimerBattleLayoutControls, useTimerBattleOrientation } from './TimerBattleLayout';
export type { TimerBattleLayoutProps, TimerBattleCell } from './TimerBattleLayout';
import './timer-penalty-actions.css';
export { TimerPenaltyActions } from './TimerPenaltyActions';
export type { TimerPenaltyActionsProps } from './TimerPenaltyActions';
import './puzzle-picker.css';
import './manual-scramble-queue.css';
import './scramble-source-select.css';
import './scramble-222-config.css';
import './wca-source-config.css';
import './wca-difficulty-config.css';
import './range-slider.css';
import './by-steps-config.css';
import './date-input.css';
import './manual-entry.css';
import './country-flag.css';
import './session-switcher.css';
import './small-puzzle-hints.css';
import './more-menu.css';
import './compact-select.css';
import './stats-panel.css';
import './gesture-wheel.css';
import './history-row.css';
import './history-columns.css';
import './history-compare.css';
import './history-tags.css';
import './attempt-splits.css';
import './solve-detail.css';
import './info-toast.css';
import './scramble-strip.css';
import './room-qr-modal.css';
import './timer-print-document.css';
import './drill-picker.css';
import './color-subset-picker.css';
import './random-difficulty-config.css';
import './random-difficulty-case.css';
import './smart-cube-device-modal.css';

export { default as TimingSurface } from './TimingSurface';
export type { TimingSurfaceProps } from './TimingSurface';
export { TimerStageLayout } from './TimerStageLayout';
export type { TimerStageLayoutProps } from './TimerStageLayout';
export { SegmentTime } from './SegmentTime';
export { TimerAttemptMoveMetrics, TimerLiveMoveMetrics } from './TimerLiveMoveMetrics';
export { ClearButton } from './ClearButton';
export type { ClearButtonProps } from './ClearButton';
export { DateInput } from './DateInput';
export type { DateInputLabels, DateInputProps } from './DateInput';
export { DateRangeInput } from './DateRangeInput';
export type { DateRangeInputLabels, DateRangeInputProps } from './DateRangeInput';
export { TimerManualInput, TimerManualEntryModal } from './TimerManualEntryModal';
export type {
  TimerManualEntryLabels,
  TimerManualEntryModalProps,
} from './TimerManualEntryModal';
export { usePopoverDismiss } from './usePopoverDismiss';
export type { PopoverDismissReason } from './usePopoverDismiss';
export { CompactSelect } from './CompactSelect';
export type { CompactSelectItem, CompactSelectProps } from './CompactSelect';
export { ManualScrambleQueueEditor, focusManualScrambleEditor } from './ManualScrambleQueueEditor';
export type { ManualScrambleQueueEditorProps } from './ManualScrambleQueueEditor';
export { TimerResultsSessionBar, TimerSessionSwitcher, timerSessionSwitcherLabels } from './TimerSessionSwitcher';
export { TIMER_OVERLAY_IDS } from './timer-overlay-control';
export type {
  TimerOverlayControlProps,
  TimerOverlayId,
  TimerOverlayOpenChangeDetails,
  TimerOverlayOpenReason,
} from './timer-overlay-control';
export type {
  TimerSessionOperation,
  TimerSessionSwitcherHost,
  TimerSessionSwitcherLabels,
  TimerSessionSwitcherProps,
} from './TimerSessionSwitcher';
export { TimerSmallPuzzleHints } from './TimerSmallPuzzleHints';
export type { TimerSmallPuzzleHintsProps } from './TimerSmallPuzzleHints';
export { GestureWheel } from './GestureWheel';
export type { GestureWheelHandle, GestureWheelProps } from './GestureWheel';
export {
  shouldIgnoreTimerTarget,
  timerKeyboardTargetContext,
  useGestureWheel,
} from './useGestureWheel';
export type { UseGestureWheelOptions } from './useGestureWheel';
export { TimerMoreMenu } from './TimerMoreMenu';
export type {
  TimerMoreMenuItem,
  TimerMoreMenuLinkRenderProps,
  TimerMoreMenuProps,
} from './TimerMoreMenu';
export { TimerRollingStatsPicker } from './TimerRollingStatsPicker';
export type {
  TimerRollingStatsPickerLabels,
  TimerRollingStatsPickerProps,
} from './TimerRollingStatsPicker';
export { TimerStatsPanel } from './TimerStatsPanel';
export type {
  TimerStatsPanelLabels,
  TimerStatsPanelProps,
  TimerStatsPrBadgeContext,
} from './TimerStatsPanel';
export { TimerHistoryCommentEditor, TimerHistoryRow } from './TimerHistoryRow';
export type {
  TimerHistoryCommentEditorProps,
  TimerHistoryQuickMenuActions,
  TimerHistoryQuickMenuLabels,
  TimerHistoryQuickMenuVariant,
  TimerHistoryRowProps,
  TimerHistoryRowQuickMenu,
  TimerHistorySelectionMode,
} from './TimerHistoryRow';
export {
  TimerHistoryColumnsHeader,
  TimerHistoryDayDivider,
  TimerHistoryRollingCells,
} from './TimerHistoryColumns';
export type {
  TimerHistoryColumnsHeaderProps,
  TimerHistoryDayDividerProps,
  TimerHistoryRollingCellsProps,
} from './TimerHistoryColumns';
export {
  TimerHistoryCompareActions,
  TimerHistoryCompareModal,
  TimerHistoryCompareStatus,
} from './TimerHistoryCompare';
export type { TimerHistoryCompareLabels } from './TimerHistoryCompare';
export { TimerHistoryTagBadges, TimerHistoryTagFilter } from './TimerHistoryTags';
export type {
  TimerHistoryTagBadgesProps,
  TimerHistoryTagFilterProps,
  TimerHistoryTagLanguage,
} from './TimerHistoryTags';
export { TimerAttemptSplitSettings, TimerAttemptSplitStatus } from './TimerAttemptSplits';
export type {
  TimerAttemptSplitBooleanControlProps,
  TimerAttemptSplitSettingsProps,
  TimerAttemptSplitStatusProps,
} from './TimerAttemptSplits';
export { TimerSolveDetailModal } from './TimerSolveDetailModal';
export type { TimerSolveDetailModalProps } from './TimerSolveDetailModal';
export { TimerReconstructMetrics } from './TimerReconstructMetrics';
export type { TimerReconstructMetricsProps } from './TimerReconstructMetrics';
export { TimerCubePreview, timerCubePreviewAspect } from './TimerCubePreview';
export type { TimerCubePreviewProps } from './TimerCubePreview';
export { TimerScramblePreview } from './TimerScramblePreview';
export type { TimerScramblePreviewProps } from './TimerScramblePreview';
export { TimerInfoToast } from './TimerInfoToast';
export type { TimerInfoToastProps } from './TimerInfoToast';
export { TimerScrambleHintText, TimerScrambleStatus, TimerScrambleStrip } from './TimerScrambleStrip';
export type {
  TimerScrambleHint,
  TimerScrambleHintTextProps,
  TimerScrambleNonOptimalLabel,
  TimerScrambleStripProps,
  TimerScrambleStatusProps,
  TimerScrambleVerificationLabels,
} from './TimerScrambleStrip';
export { TimerWcaScrambleSource } from './TimerWcaScrambleSource';
export type { TimerWcaScrambleSourceProps } from './TimerWcaScrambleSource';
export { TimerWcaScrambleProgress } from './TimerWcaScrambleProgress';
export type {
  TimerWcaScrambleMark,
  TimerWcaScrambleProgressLabels,
  TimerWcaScrambleProgressProps,
} from './TimerWcaScrambleProgress';
export type { TimerPrintDocumentProps } from './TimerPrintDocument';
export { RoomQrModal } from './RoomQrModal';
export type { RoomQrModalLabels, RoomQrModalProps } from './RoomQrModal';
export { TimerPrintController } from './TimerPrintController';
export type {
  TimerPrintControllerHandle,
  TimerPrintControllerProps,
} from './TimerPrintController';
export { browserPrintTransport } from './browser-print';
export { useAutoReady, type AutoReadyOpts } from './useAutoReady';
export { TimerSmartCubeSettingsFields, TIMER_SMART_CUBE_SETTING_FIELD_IDS, type TimerSmartCubeSettingsFieldsProps } from './TimerSmartCubeSettingsFields';
export { browserClipboardTransport } from './browser-clipboard';
export {
  TIMER_TIMING_SETTING_FIELD_IDS,
  TimerBooleanSettingRow,
  TimerSettingRow,
  TimerTimingSettingsSections,
} from './TimerTimingSettingsSections';
export type {
  TimerBooleanControlProps,
  TimerTimingSettingsSectionsProps,
} from './TimerTimingSettingsSections';
export { TimerScrambleClickActionSetting } from './TimerScrambleClickActionSetting';
export type {
  TimerScrambleClickActionSettingProps,
} from './TimerScrambleClickActionSetting';
export {
  TIMER_SCRAMBLE_PREVIEW_SETTING_FIELD_IDS,
  TimerScramblePreviewSettings,
} from './TimerScramblePreviewSettings';
export type { TimerScramblePreviewSettingsProps } from './TimerScramblePreviewSettings';
export type { DifficultyHost } from './NativeDifficultyDialog';
export { TimerMenuHighlights } from './TimerMenuSurface';
export { NativeTimerMenuContext, type NativeTimerMenu, type TimerMenuChoice } from './native-timer-menu';
export { TimerPuzzlePicker } from './TimerPuzzlePicker';
export type {
  TimerPuzzlePickerGroup,
  TimerPuzzlePickerItem,
  TimerPuzzlePickerProps,
} from './TimerPuzzlePicker';
export { TimerScrambleSourceSelect } from './TimerScrambleSourceSelect';
export type {
  TimerScrambleSourceLabels,
  TimerScrambleSourceRealValue,
  TimerScrambleSourceSelectProps,
  TimerScrambleSourceValue,
} from './TimerScrambleSourceSelect';
export { TimerScramble222Config } from './TimerScramble222Config';
export type {
  TimerScramble222ConfigProps,
  TimerScramble222Labels,
} from './TimerScramble222Config';
export { TimerByStepsConfig } from './TimerByStepsConfig';
export type {
  TimerByStepsConfigProps,
  TimerByStepsLabels,
} from './TimerByStepsConfig';
export { TimerPillToggle } from './TimerPillToggle';
export type { TimerPillToggleProps } from './TimerPillToggle';
export { TimerRangeSlider, orderedDragRange } from './TimerRangeSlider';
export type { TimerRangeSliderProps } from './TimerRangeSlider';
export { TimerDeviceActions, TimerPlayersSelect, TimerStatRail, TimerTopbar } from './TimerChrome';
export type {
  TimerDeviceActionsProps,
  TimerPlayersSelectProps,
  TimerPlayersValue,
  TimerStatItem,
  TimerStatRailProps,
  TimerTopbarProps,
} from './TimerChrome';
export { TimerDeviceCenter, TIMER_DEVICE_CENTER_LABELS } from './TimerDeviceCenter';
export type { TimerDeviceCenterItem, TimerDeviceCenterProps } from './TimerDeviceCenter';
export { BatteryLevelIcon, TimerSmartCubeDeviceModal } from './TimerSmartCubeDeviceModal';
export type {
  TimerSmartCubeAvailableDevice,
  TimerSmartCubeConnectionPhase,
  TimerSmartCubeDeviceModalProps,
  TimerSmartCubeDeviceSnapshot,
} from './TimerSmartCubeDeviceModal';
export { TimerWcaSourceConfig } from './TimerWcaSourceConfig';
export type {
  TimerWcaDateRangeRenderProps,
  TimerWcaSourceConfigProps,
  TimerWcaSourceDataAdapter,
  TimerWcaSourceLabels,
} from './TimerWcaSourceConfig';
export { TimerWcaDifficultyConfig } from './TimerWcaDifficultyConfig';
export type {
  TimerWcaDifficultyConfigProps,
  TimerWcaDifficultyLabels,
} from './TimerWcaDifficultyConfig';
export { TimerDrillPicker } from './TimerDrillPicker';
export type { TimerDrillPickerProps } from './TimerDrillPicker';
export {
  COLOR_HEX,
  COLOR_LETTERS,
  COLOR_NAME,
  DUAL_PAIRS,
  fillColorsForSubset,
  GRADIENT_ORDER,
  subsetKeyFromLetters,
  subsetOptionsFor,
  SubsetColorPicker,
  SubsetSwatch,
  useSubsetSelection,
  useUrlSubsetSelection,
} from './TimerColorSubsetPicker';
export type {
  ColorLetter,
  ColorMode,
  SubsetOption,
  SubsetSelection,
  TimerUiLanguage,
} from './TimerColorSubsetPicker';
export { usePanelClamp } from './usePanelClamp';
export { TimerRandomDifficultyConfig } from './TimerRandomDifficultyConfig';
export type { TimerRandomDifficultyConfigProps } from './TimerRandomDifficultyConfig';
export { TimerRandomDifficultyCaseBar } from './TimerRandomDifficultyCaseBar';
export type {
  TimerRandomDifficultyCaseBarProps,
  TimerRandomDifficultySolution,
} from './TimerRandomDifficultyCaseBar';
export type { TimerDrillTarget, TimerDrillType } from '@cuberoot/shared/timer';
export {
  CHINESE_TAIPEI_FLAG_PATH,
  Flag,
  flagHtml,
  flagInfo,
} from './CountryFlag';
export type { FlagHtmlOpts, FlagInfo, FlagProps } from './CountryFlag';

export { TimerTypographySettings, TIMER_TYPOGRAPHY_SETTING_FIELD_IDS } from './TimerTypographySettings';

export { TimerWorkspace, useTimerWideLayout, TIMER_WIDE_QUERY } from './TimerWorkspace';

export { TimerSettingsPanel } from './TimerSettingsPanel';

export { TimerTrainingSolution } from './TimerTrainingSolution';
export { TimerGoalSettings, TimerRoundSettings, TimerTrainingTimingStatus, TIMER_TRAINING_SETTING_FIELD_IDS } from './TimerTrainingSettings';
export { TimerGoalProgress } from './TimerGoalProgress';
export { TimerRoundPanel, type RoundPanelProps } from './TimerRoundPanel';
export { TimerTargetTime, useTimerTargetFeedback } from './TimerTargetTime';
export { useTimerRound } from './useTimerRound';
export { TimerKeymapSettings, TIMER_KEYMAP_SETTING_FIELD_IDS } from './TimerKeymapSettings';

export * from './TimerDisplaySettings';
export { TimerSoloAppearanceSections, TimerSoloResultSettings } from './TimerSoloSettingsSections';
export { default as CubeOrientationSelect } from './CubeOrientationSelect';
export * from './TimerPreScrambleSettings';
export * from './TimerColorNeutralSetting';
export * from './timer-sound';
export * from './useTimerSoundFeedback';
export * from './TimerSoundSettings';
export * from './TimerMetronomeSettings';
export { ResetDefaultsButton, TimerResetSettings, TIMER_RESET_SETTING_FIELD_IDS } from './ResetDefaultsButton';
export { TimerExportSettings, TIMER_EXPORT_SETTING_FIELD_IDS, type TimerExportFormat } from './TimerExportSettings';

export { TimerDifficultyHelp } from './TimerDifficultyHelp';

export { createNetOutboxStorage } from './net-outbox-storage';
export { TimerNetOutboxNotice } from './TimerNetOutboxNotice';
export * from './TimerBattleSourceSettings';
export { TimerBattlePracticeControls, type TimerBattlePracticeControlsProps } from './TimerBattlePracticeControls';
export * from './TimerBattleAppearanceSettings';

export type { TimerHistoryWorkspaceProps, TimerHistoryWorkspaceHandle } from './TimerHistoryWorkspace';
export type { TimerStatisticsWorkspaceProps } from './TimerStatisticsWorkspace';
export { timerStatsPanelLabels } from './workspace/stats-labels';

export * from './TimerReplayImportModal';
export * from './TimerReanalyzeSettings';
export * from './TimerImportSettings';
export * from './TimerBackupSettings';
export * from './TimerSync';

export { TimerRankSettings, TIMER_RANK_SETTING_FIELD_IDS } from './TimerRankSettings';

export { TimerSyncSeedSettings, TIMER_SYNC_SEED_SETTING_FIELD_IDS } from './TimerSyncSeedSettings';

export { TimerTrainerSubsetModal } from './TimerTrainerSubsetModal';
export { TimerLocalBattlePage, TimerLocalBattlePlayer, type TimerLocalBattlePageProps } from './TimerLocalBattlePage';
export { TimerNetBattlePage, TimerNetBattleStage, TimerNetBattleEvent, type TimerNetBattlePageProps, type TimerNetBattleStageProps } from './TimerNetBattlePage';

export { TimerDifficultyDialog } from './TimerDifficultyDialog';
export { ReconCrossToggle } from './recon/ReconCrossToggle';
export { TimerSoloLayoutEditor, type TimerSoloLayoutSettings } from './TimerSoloLayoutEditor';
export { TimerResultsBody, TimerResultsTabs } from './TimerResultsTabs';
export { TimerQuickPractice } from './TimerQuickPractice';
export { TimerPracticeContentPicker } from './TimerPracticeContentPicker';
export { TimerPracticeMethodPicker, type TimerPracticeMethod, type TimerPracticeSource } from './TimerPracticeMethodPicker';
export { useTimerWcaCompetitionFilters } from './wca-competition-filters';
export { useNetBattleLiveCube, type UseNetBattleLiveCubeOptions, type NetBattleLiveCubePlayer } from './net-battle-live';
export { useNetBattleLiveView, type NetPkLock } from './net-battle-live-view';
export { TimerNetPkArena } from './TimerNetPkArena';
export { TimerRemoteLiveCube } from './TimerRemoteLiveCube';

export { timerTrainingSummaries, useTimerPracticeChoices } from './training-statistics';
export { getUsableViewport, singlePane, setHostViewportLayout, useHostViewportLayout, observeFoldFrame, type FoldFrame, type HostViewportLayout, type ViewportRect } from './host-viewport';
export {
  TimerConfirmContext,
  TimerConfirmDialog,
  TimerConfirmProvider,
  useTimerConfirm,
  useTimerConfirmOpen,
  useTimerConfirmController,
  type TimerConfirmDialogProps,
  type TimerConfirmFn,
  type TimerConfirmInput,
  type TimerConfirmOptions,
} from './TimerConfirmDialog';
import './timer-bottom-sheet.css';
export {
  useBottomSheetDrag,
  useIsMobileSheet,
  type BottomSheetDragOptions,
} from './useBottomSheetDrag';
export {
  TimerHapticContext,
  useTimerHaptic,
  type TimerHapticKind,
  type TimerHapticTrigger,
} from './timer-haptics';
