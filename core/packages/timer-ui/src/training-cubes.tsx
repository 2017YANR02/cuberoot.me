import { BadgeCheck, Check, LoaderCircle, Plus } from 'lucide-react';
import { BatteryLevelIcon } from './TimerSmartCubeDeviceModal';
import './training-cubes.css';

export * from './multi-cube-training';
export * from './training-cube-status';

export interface CubeConnectionItem {
  id: string;
  name: string;
  battery: number | null;
  status: string;
  statusLabel: string;
}

interface ConnectionControls {
  language: 'zh' | 'en';
  connecting?: boolean;
  connectingNext?: boolean;
}

export function TrainingCubeSelector({ language, connections, selectedConnectionId, onSelectConnection,
  connecting, connectingNext, resetSucceeded, scramblers }: ConnectionControls & {
  connections: readonly CubeConnectionItem[];
  selectedConnectionId?: string;
  onSelectConnection(id: string): void;
  resetSucceeded: boolean;
  scramblers?: { count: number; onChange(count: number): void };
}) {
  const tr = (text: Record<'zh' | 'en', string>) => text[language];
  return <><ol className="bt-cube-list" aria-label={tr({ zh: '智能魔方连接顺序', en: 'Smart cubes in connection order' })}>
    {connections.map((connection, index) => <li key={connection.id}>
      <button type="button" className="bt-cube-option" aria-pressed={selectedConnectionId === connection.id}
        aria-busy={connecting && selectedConnectionId === connection.id}
        disabled={connecting || connectingNext} onClick={() => onSelectConnection(connection.id)}>
        <span className="bt-cube-number">{index + 1}</span>
        <span className="bt-cube-info">
          <strong className="bt-cube-name">{connection.name || tr({ zh: '智能魔方', en: 'Smart cube' })}</strong>
          <span className="bt-cube-meta">
            <span className="training-cube-status" data-status={connection.status}>
              {connecting && selectedConnectionId === connection.id
                ? tr({ zh: '连接中…', en: 'Connecting…' }) : connection.statusLabel}
            </span>
            {connection.status !== 'disconnected' && connection.battery !== null && <span className="bt-cube-battery"
              data-low={connection.battery <= 20} aria-label={tr({ zh: `电量 ${connection.battery}%`, en: `Battery ${connection.battery}%` })}>
              <BatteryLevelIcon level={connection.battery} width={18} height={12} />{connection.battery}%
            </span>}
          </span>
        </span>
        {resetSucceeded && selectedConnectionId === connection.id
          ? <BadgeCheck className="bt-cube-selected" size={16} aria-hidden="true" />
          : <Check className="bt-cube-selected" size={16} aria-hidden="true" />}
      </button>
    </li>)}
  </ol>
  {scramblers && connections.length >= 3 && <label className="bt-scrambler-count">
    {tr({ zh: '陪练人数', en: 'Scramblers' })}
    <select value={scramblers.count} onChange={e => scramblers.onChange(Number(e.target.value))}>
      {connections.slice(1).map((_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
    </select>
  </label>}
  </>;
}

export function ConnectNextCube({ language, connecting, connectingNext, onClick }: ConnectionControls & { onClick(): void }) {
  const tr = (text: Record<'zh' | 'en', string>) => text[language];
  return <button type="button" className="timer-smart-cube-device__connect bt-connect-btn bt-cube-add" disabled={connectingNext || connecting} aria-busy={connectingNext}
    onClick={onClick}>
    {connectingNext ? <LoaderCircle className="bt-cube-connecting" size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
    {connectingNext ? tr({ zh: '连接中…', en: 'Connecting…' })
      : tr({ zh: '连接下一个', en: 'Connect next' })}
  </button>;
}
