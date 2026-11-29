export interface TimerBattleCubeControlsProps {
  language: 'en' | 'zh';
  holder: number;
  players: readonly { id: number; disabled?: boolean }[];
  onHolderChange(id: number): void;
}
const COPY = {
  en: { holder: 'Now up', player: 'Player' },
  zh: { holder: '轮到', player: '玩家' },
};
export function TimerBattleCubeControls({ language, holder, players, onHolderChange }: TimerBattleCubeControlsProps) {
  const copy = COPY[language];
  return <div className="timer-room-actions" role="group" aria-label={copy.holder}>
    {players.map(player => <button type="button" key={player.id} aria-pressed={holder === player.id}
      disabled={player.disabled} onClick={() => onHolderChange(player.id)}>{copy.player} {player.id + 1}</button>)}
  </div>;
}
