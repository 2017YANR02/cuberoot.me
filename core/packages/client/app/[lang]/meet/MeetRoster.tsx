'use client';

import { Hand, X, Mic, MicOff, Video, VideoOff } from '@app-foundation/icons/lucide';
import { ConnectionQualityIndicator, useParticipants } from '@livekit/components-react';

import { tr } from '@/i18n/tr';

export interface MeetRosterProps {
  raised: boolean;
  remote: Set<string>;
  onClose: () => void;
}

export default function MeetRoster({ raised, remote, onClose }: MeetRosterProps) {
  const participants = useParticipants();

  return (
    <div className="meet-roster" data-site-surface="panel">
      <div className="lk-chat-header">
        {tr({ zh: `参与者 ${participants.length}`, en: `People (${participants.length})` })}
        <button
          type="button"
          className="lk-button lk-close-button"
          aria-label={tr({ zh: '关闭参与者列表', en: 'Close people panel' })}
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </div>

      <ul className="lk-list meet-roster-list">
        {participants.map((p) => (
          <li key={p.identity} className="meet-roster-row">
            {(p.isLocal ? raised : remote.has(p.identity)) && <Hand className="meet-hand" size={18} aria-label={tr({ zh: '已举手', en: 'Hand raised' })} />}
            <span className="meet-roster-name">
              {p.name || p.identity}
              {p.isLocal && <span className="meet-roster-me">{tr({ zh: '(我)', en: '(you)' })}</span>}
            </span>
            <span
              className="meet-roster-state"
              data-off={!p.isMicrophoneEnabled || undefined}
              role="img" aria-label={p.isMicrophoneEnabled ? tr({ zh: '麦克风开启', en: 'Mic on' }) : tr({ zh: '已静音', en: 'Muted' })}
            >
              {p.isMicrophoneEnabled ? <Mic size={14} /> : <MicOff size={14} />}
            </span>
            <span
              className="meet-roster-state"
              data-off={!p.isCameraEnabled || undefined}
              role="img" aria-label={p.isCameraEnabled ? tr({ zh: '摄像头开启', en: 'Camera on' }) : tr({ zh: '摄像头关闭', en: 'Camera off' })}
            >
              {p.isCameraEnabled ? <Video size={14} /> : <VideoOff size={14} />}
            </span>
            <ConnectionQualityIndicator participant={p} />
          </li>
        ))}
      </ul>
    </div>
  );
}
