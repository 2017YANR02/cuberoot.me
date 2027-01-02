'use client';
import { useState } from 'react';
import { RoomCodeInput as SharedRoomCodeInput, type RoomCodeInputProps } from '@cuberoot/timer-ui/room-code-input';
import { tr } from './messages';
export { ROOM_CODE_LENGTH, normalizeRoomCode } from '@cuberoot/timer-ui/room-code-input';
export function RoomCodeInput(props: Omit<RoomCodeInputProps, 'label'>) {
  return <SharedRoomCodeInput {...props} label={tr({ en: 'Room code', zh: '房间码' })} />;
}

export function RoomEntry({ busy, onCreate, onJoin }: {
  busy: boolean;
  onCreate: () => void;
  onJoin: (code: string) => void;
}) {
  const [code, setCode] = useState('');
  return (
    <>
      <button type="button" className="trainer-opts-btn" disabled={busy} onClick={onCreate}>
        {tr({ zh: '创建房间', en: 'Create room' })}
      </button>
      <span className="trainer-opts-label">{tr({ zh: '或', en: 'or' })}</span>
      <RoomCodeInput className="trainer-coop-code" value={code} onValueChange={setCode}
        onComplete={onJoin} disabled={busy} />
    </>
  );
}
