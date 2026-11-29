import type { ComponentProps, CSSProperties, ReactNode, RefObject } from 'react';
import { TimerBattleHistory } from './TimerBattleHistory';
import { TimerBattleLayout } from './TimerBattleLayout';
import { TimerBattlePlayer, battlePlayerLabel } from './TimerBattlePlayer';
import { TimerBattleSettings } from './TimerBattleSettings';
import { TimerBattleToolbar } from './TimerBattleToolbar';
import { TimerPenaltyActions, type TimerPenaltyActionsProps } from './TimerPenaltyActions';
import { TimerSoloLayoutEditor } from './TimerSoloLayoutEditor';
import { TimerStageLayout } from './TimerStageLayout';
import TimingSurface from './TimingSurface';

export interface TimerLocalBattlePageProps {
  className?: string;
  ariaLabel?: string;
  surfaceRef?: RefObject<HTMLElement | null>;
  layoutEditor?: Omit<ComponentProps<typeof TimerSoloLayoutEditor>, 'surfaceRef' | 'language'> & {
    editing: boolean;
    disabled?: boolean;
    onToggle(): void;
  };
  layout: Omit<ComponentProps<typeof TimerBattleLayout>, 'middle'>;
  toolbar: ComponentProps<typeof TimerBattleToolbar>;
  settings?: ComponentProps<typeof TimerBattleSettings> | false;
  history?: ComponentProps<typeof TimerBattleHistory> | false;
  feedback?: ReactNode;
  error?: string | null;
}
/** One page tree for local multiplayer; stores and native event subscriptions stay in adapters. */
export function TimerLocalBattlePage({ className, ariaLabel, surfaceRef, layoutEditor, layout, toolbar, settings, history, feedback, error }: TimerLocalBattlePageProps) {
  const content = layoutEditor?.getSettings().soloLayout;
  const style = content && {
    '--battle-scramble-gap': `${content.scrambleGap}px`,
    '--battle-source-gap': `${content.sourceGap}px`,
    '--battle-timer-gap': `${content.timerGap}px`,
    '--battle-cube-gap': `${content.cubeGap}px`,
    '--battle-source-scale': content.sourceScale,
    '--battle-cube-scale': content.cubeScale,
  } as CSSProperties;
  return <section ref={surfaceRef} style={style} data-layout-editing={layoutEditor?.editing || undefined}
    className={`timer-no-selection timer-local-battle-page${className ? ` ${className}` : ''}`} aria-label={ariaLabel}>
    <TimerStageLayout>
      <TimerBattleLayout {...layout} middle={<TimerBattleToolbar {...toolbar} layoutControl={layoutEditor} />} />
    </TimerStageLayout>
    {settings && <TimerBattleSettings {...settings} />}
    {history && <TimerBattleHistory {...history} />}
    {feedback}
    {layoutEditor?.editing && surfaceRef && <TimerSoloLayoutEditor {...layoutEditor} surfaceRef={surfaceRef} language={toolbar.language} />}
    {error && <p role="alert">{error}</p>}
  </section>;
}

export function TimerLocalBattlePlayer({ player, timing, average, penalty, timerFontScale }: {
  player: Omit<ComponentProps<typeof TimerBattlePlayer>, 'actions' | 'children' | 'hideHeader'>;
  timing: Omit<ComponentProps<typeof TimingSurface>, 'layout' | 'readoutLabel' | 'children' | 'fontSize' | 'fontScale'>;
  average?: ReactNode;
  penalty?: Pick<TimerPenaltyActionsProps, 'value' | 'onChange'>;
  timerFontScale: number;
}) {
  const label = battlePlayerLabel(player.playerNumber, player.language);
  return <TimerBattlePlayer {...player} hideHeader
    actions={penalty && <TimerPenaltyActions {...penalty} language={player.language} toggleOnly />}>
    <TimingSurface {...timing} layout="local" fontSize={`calc(clamp(2.5rem, 12vw, 5rem) * ${timerFontScale})`}
      readoutLabel={<strong className="battle-readout-label">{label}<span className="battle-readout-score" aria-label={{ en: 'Score', zh: '得分' }[player.language]}>{player.score}</span></strong>}>
      {average}
    </TimingSurface>
  </TimerBattlePlayer>;
}
