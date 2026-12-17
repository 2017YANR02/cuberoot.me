'use client';

import { useEffect, useRef, useState } from 'react';
import { useRoomContext } from '@livekit/components-react';
import { RoomEvent, type RemoteParticipant, type DataPacket_Kind } from 'livekit-client';
import { tr } from '@/i18n/tr';

const topic = 'cuberoot.meet.hand';
const lower = 0, raise = 1, requestState = 2;

export function useRaisedHands(onError: (message: string) => void) {
  const room = useRoomContext();
  const [raised, setRaised] = useState(false);
  const [pending, setPending] = useState(false);
  const [remote, setRemote] = useState<Set<string>>(new Set());
  const local = useRef(false);

  useEffect(() => {
    function update(identity: string, up: boolean) {
      setRemote(prev => {
        if (prev.has(identity) === up) return prev;
        const next = new Set(prev);
        if (up) next.add(identity);
        else next.delete(identity);
        return next;
      });
    }
    function sync() {
      setRemote(new Set());
      void room.localParticipant.publishData(new Uint8Array([requestState]), { reliable: true, topic }).catch(() => {});
    }
    // A new peer may send its first data packet before LiveKit has delivered
    // its identity to us. Announce again when the participant becomes known.
    function announce(to: RemoteParticipant) {
      if (!local.current) return;
      void room.localParticipant.publishData(new Uint8Array([raise]), {
        reliable: true, topic, destinationIdentities: [to.identity],
      }).catch(() => {});
    }
    function receive(data: Uint8Array, from?: RemoteParticipant, _kind?: DataPacket_Kind, channel?: string) {
      // Trust only the SDK sender, never an identity supplied in the payload.
      if (!from || channel !== topic || data.length !== 1) return;
      if (data[0] === requestState) announce(from);
      else if (data[0] === lower || data[0] === raise) update(from.identity, data[0] === raise);
    }
    const remove = (participant: RemoteParticipant) => update(participant.identity, false);
    room.on(RoomEvent.DataReceived, receive).on(RoomEvent.ParticipantDisconnected, remove)
      .on(RoomEvent.ParticipantConnected, announce)
      .on(RoomEvent.Connected, sync).on(RoomEvent.Reconnected, sync);
    return () => {
      room.off(RoomEvent.DataReceived, receive).off(RoomEvent.ParticipantDisconnected, remove)
        .off(RoomEvent.ParticipantConnected, announce)
        .off(RoomEvent.Connected, sync).off(RoomEvent.Reconnected, sync);
    };
  }, [room]);

  async function toggle() {
    if (pending) return;
    setPending(true);
    try {
      await room.localParticipant.publishData(new Uint8Array([raised ? lower : raise]), { reliable: true, topic });
      local.current = !raised;
      setRaised(!raised);
    } catch {
      onError(tr({ zh: '举手状态未发送，请重试。', en: 'Could not update your hand. Try again.' }));
    } finally {
      setPending(false);
    }
  }
  return { raised, pending, remote, toggle };
}
