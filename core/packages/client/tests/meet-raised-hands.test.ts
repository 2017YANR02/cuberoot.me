// @vitest-environment jsdom
import { EventEmitter } from 'node:events';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { RoomEvent } from 'livekit-client';
import { expect, it, vi } from 'vitest';
import { useRaisedHands } from '@/app/[lang]/meet/useRaisedHands';

const send = vi.fn().mockResolvedValue(undefined);
const room = Object.assign(new EventEmitter(), { localParticipant: { publishData: send } });
vi.mock('@livekit/components-react', () => ({ useRoomContext: () => room }));
vi.mock('@/i18n/tr', () => ({ tr: ({ en }: { en: string }) => en }));

it('syncs hands with late arrivals, drops departed participants and cleans up listeners', async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const root = createRoot(document.createElement('div'));
  const onError = vi.fn();
  let hands!: ReturnType<typeof useRaisedHands>;
  function Observer() {
    hands = useRaisedHands(onError);
    return null;
  }
  const peer = { identity: 'late-arrival' };
  try {
    await act(async () => root.render(createElement(Observer)));
    await act(async () => hands.toggle());
    expect(hands.raised).toBe(true);
    const [payload, { topic }] = send.mock.calls[0]!;
    // The peer's initial packet can precede the server's participant list.
    await act(async () => { room.emit(RoomEvent.ParticipantConnected, peer); });
    expect(send).toHaveBeenLastCalledWith(payload, { topic, reliable: true, destinationIdentities: [peer.identity] });

    const receive = (channel: string) => act(async () => {
      room.emit(RoomEvent.DataReceived, payload, peer, undefined, channel);
    });
    await receive('unrelated');
    expect(hands.remote.size).toBe(0);
    await receive(topic);
    await receive(topic);
    expect([...hands.remote]).toEqual([peer.identity]);
    await act(async () => { room.emit(RoomEvent.ParticipantDisconnected, peer); });
    expect(hands.remote.size).toBe(0);

    send.mockRejectedValueOnce(new Error('offline'));
    await act(async () => hands.toggle());
    expect(onError).toHaveBeenCalledOnce();
    expect(hands.raised).toBe(true);
    await act(async () => hands.toggle());
    expect(hands.raised).toBe(false);
  } finally {
    await act(async () => root.unmount());
  }
  expect(room.eventNames()).toEqual([]);
});
