import { SmartCubeStateTracker } from '@cuberoot/shared/smart-cube/cubie';
import {
  NET_BATTLE_LIVE_MAX_MESSAGE_BYTES,
  NET_BATTLE_LIVE_PROTOCOL_VERSION,
  parseNetBattleLiveClientPayload,
  parseNetBattleLiveHello,
  type NetBattleCredentials,
  type NetBattleLiveHello,
  type NetBattleLivePresencePlayer,
  type NetBattleLiveClientPayload,
  type NetBattleLiveServerPayload,
} from '@cuberoot/shared/timer';

export interface BattleRoomLiveSocket {
  readonly bufferedAmount?: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
}

export type BattleRoomLiveAuthorize = (
  code: string,
  credentials: NetBattleCredentials,
) => Promise<boolean | 'publish-only' | BattleRoomLiveWatchScope>;

export interface BattleRoomLiveWatchScope {
  round: number;
  expiresAt: number;
  players: ReadonlyMap<string, string>;
}

interface BattleRoomLiveWatcher extends BattleRoomLiveWatchScope {
  socket: BattleRoomLiveSocket;
  detach(): void;
}

interface BattleRoomLivePeer {
  hello: NetBattleLiveHello;
  receiveCubes: boolean;
  messagesInWindow: number;
  gyroMessagesInWindow: number;
  pendingGyros: Set<string>;
  gyroTimer?: ReturnType<typeof setTimeout>;
  socket: BattleRoomLiveSocket;
  windowStartedAt: number;
}

interface BattleRoomLivePlayerState {
  connected: boolean;
  facelets: string | null;
  round: number | null;
  seq: number;
  smart: boolean;
  tracker: SmartCubeStateTracker | null;
  updatedAt: number;
  gyro?: Extract<NetBattleLiveClientPayload, { type: 'gyro' }>;
}

interface BattleRoomLiveRoom {
  createdAt: number;
  peers: Map<string, BattleRoomLivePeer>;
  watchers: Set<BattleRoomLiveWatcher>;
  states: Map<string, BattleRoomLivePlayerState>;
  touchedAt: number;
}

const textEncoder = new TextEncoder();
const MAX_ROOMS = 512;
const MAX_PEERS_PER_ROOM = 8;
const MAX_WATCHERS_PER_ROOM = 128;
const MAX_WATCHERS = 2048;
const MESSAGE_WINDOW_MS = 10_000;
const PRUNE_INTERVAL_MS = 60_000;
export const BATTLE_ROOM_LIVE_IDLE_MS = 30 * 60_000;
export const BATTLE_ROOM_LIVE_HELLO_TIMEOUT_MS = 5_000;
export const BATTLE_ROOM_LIVE_MAX_PENDING_PER_CLIENT = 8;
export const BATTLE_ROOM_LIVE_MAX_MESSAGES_PER_WINDOW = 600;
export const BATTLE_ROOM_LIVE_MAX_BUFFERED_BYTES = 256 * 1024;

function encodedBytes(data: string): number {
  return textEncoder.encode(data).byteLength;
}

function parseMessage(data: unknown): unknown {
  if (typeof data !== 'string' || encodedBytes(data) > NET_BATTLE_LIVE_MAX_MESSAGE_BYTES) return null;
  try {
    return JSON.parse(data) as unknown;
  } catch {
    return null;
  }
}

function closeSafely(socket: BattleRoomLiveSocket, code: number, reason: string): void {
  try {
    socket.close(code, reason);
  } catch {
    // A broken transport is already closed from the relay's point of view.
  }
}

export class BattleRoomLiveRelay {
  private readonly rooms = new Map<string, BattleRoomLiveRoom>();
  private readonly pending = new Map<string, number>();
  private watcherCount = 0;

  constructor(private readonly options: {
    validRoom?: (value: unknown) => value is string;
    maxPeers?: number;
  } = {}) {}

  invalidate(code: string): void {
    const room = this.rooms.get(code);
    if (room) this.broadcast(room, '{"type":"invalidate"}', undefined, false);
  }

  private roomFor(code: string): BattleRoomLiveRoom | null {
    this.pruneExpired();
    const existing = this.rooms.get(code);
    if (existing) return existing;
    if (this.rooms.size >= MAX_ROOMS) return null;
    const now = Date.now();
    const room: BattleRoomLiveRoom = { createdAt: now, peers: new Map(), watchers: new Set(), states: new Map(), touchedAt: now };
    this.rooms.set(code, room);
    return room;
  }

  connect(
    socket: BattleRoomLiveSocket,
    authorize: BattleRoomLiveAuthorize,
    clientKey = 'unknown',
  ): { handleMessage(data: unknown): void; handleClose(): void } {
    const pendingCount = this.pending.get(clientKey) ?? 0;
    if (pendingCount >= BATTLE_ROOM_LIVE_MAX_PENDING_PER_CLIENT) {
      closeSafely(socket, 1008, 'client pending limit');
      return { handleMessage: () => {}, handleClose: () => {} };
    }
    this.pending.set(clientKey, pendingCount + 1);

    let peer: BattleRoomLivePeer | null = null;
    let watcher: BattleRoomLiveWatcher | null = null;
    let closed = false;
    let authenticating = false;
    let isPending = true;
    const releasePending = (): void => {
      if (!isPending) return;
      isPending = false;
      const count = this.pending.get(clientKey) ?? 0;
      if (count <= 1) this.pending.delete(clientKey);
      else this.pending.set(clientKey, count - 1);
    };
    const helloTimer = setTimeout(() => {
      if (closed || peer) return;
      closed = true;
      releasePending();
      closeSafely(socket, 1008, 'hello timeout');
    }, BATTLE_ROOM_LIVE_HELLO_TIMEOUT_MS);
    helloTimer.unref();

    const reject = (reason: string): void => {
      if (closed) return;
      closed = true;
      clearTimeout(helloTimer);
      releasePending();
      if (peer) this.removePeer(peer, true);
      watcher?.detach();
      closeSafely(socket, 1008, reason);
    };

    const attach = (hello: NetBattleLiveHello, receiveCubes: boolean): void => {
      const room = this.roomFor(hello.code);
      if (!room) { reject('relay busy'); return; }
      const existing = room.peers.get(hello.playerId);
      if (!existing && room.peers.size >= (this.options.maxPeers ?? MAX_PEERS_PER_ROOM)) {
        reject('room full');
        return;
      }
      if (existing) {
        clearTimeout(existing.gyroTimer);
        room.peers.delete(hello.playerId);
        closeSafely(existing.socket, 4000, 'connection replaced');
      }

      const nextPeer: BattleRoomLivePeer = {
        hello,
        receiveCubes,
        messagesInWindow: 0,
        gyroMessagesInWindow: 0,
        pendingGyros: new Set(),
        socket,
        windowStartedAt: Date.now(),
      };
      const previous = room.states.get(hello.playerId);
      room.states.set(hello.playerId, {
        connected: true,
        facelets: previous?.facelets ?? null,
        round: previous?.round ?? null,
        seq: previous?.seq ?? 0,
        smart: false,
        tracker: previous?.tracker ?? null,
        updatedAt: previous?.updatedAt ?? 0,
      });
      room.peers.set(hello.playerId, nextPeer);
      room.touchedAt = Date.now();
      peer = nextPeer;
      authenticating = false;
      clearTimeout(helloTimer);
      releasePending();

      if (!this.send(nextPeer, JSON.stringify({
        type: 'ready',
        version: NET_BATTLE_LIVE_PROTOCOL_VERSION,
        ...(receiveCubes && hello.gyro ? { gyro: true } : {}),
      }))) return;
      if (receiveCubes) for (const [playerId, state] of room.states) {
        if (playerId === hello.playerId || !state.facelets || state.round === null) continue;
        if (!this.send(nextPeer, this.snapshotMessage(playerId, state))) return;
        if (hello.gyro && state.smart && state.gyro) {
          this.sendGyro(nextPeer, playerId);
        }
      }
      this.broadcastPresence(room);
    };

    const attachWatcher = (hello: NetBattleLiveHello, scope: BattleRoomLiveWatchScope): void => {
      if (scope.expiresAt <= Date.now() || this.watcherCount >= MAX_WATCHERS) { reject('watch unavailable'); return; }
      const room = this.roomFor(hello.code);
      if (!room || room.watchers.size >= MAX_WATCHERS_PER_ROOM) { reject('watch unavailable'); return; }
      const joined: BattleRoomLiveWatcher = { ...scope, socket, detach: () => {
        clearTimeout(expiry);
        if (room.watchers.delete(joined)) this.watcherCount--;
        if (!room.watchers.size && !room.peers.size && this.rooms.get(hello.code) === room) this.rooms.delete(hello.code);
      } };
      const expiry = setTimeout(() => reject('watch expired'), scope.expiresAt - Date.now());
      expiry.unref();
      room.watchers.add(joined);
      this.watcherCount++;
      watcher = joined;
      clearTimeout(helloTimer);
      releasePending();
      if (!this.sendWatcher(joined, JSON.stringify({ type: 'ready', version: NET_BATTLE_LIVE_PROTOCOL_VERSION }))) return;
      for (const [id, alias] of scope.players) {
        const state = room.states.get(id);
        if (state?.connected && state.smart && state.facelets && state.round === scope.round) {
          if (!this.sendWatcher(joined, this.snapshotMessage(alias, state))) return;
        }
      }
      this.sendWatchPresence(room, joined);
    };

    return {
      handleMessage: (data): void => {
        if (closed) return;
        if (watcher) { reject('read-only watch'); return; }
        const message = parseMessage(data);
        if (!peer) {
          if (authenticating) {
            reject('authentication pending');
            return;
          }
          const hello = parseNetBattleLiveHello(message, this.options.validRoom);
          if (!hello) {
            reject('hello required');
            return;
          }
          authenticating = true;
          void authorize(hello.code, {
            playerId: hello.playerId,
            playerToken: hello.playerToken,
          }).then((allowed) => {
            if (closed) return;
            if (!allowed) {
              reject('invalid player capability');
              return;
            }
            if (allowed === true || allowed === 'publish-only') attach(hello, allowed === true);
            else attachWatcher(hello, allowed);
          }).catch(() => reject('authorization failed'));
          return;
        }

        const payload = parseNetBattleLiveClientPayload(message);
        if (!payload) {
          reject('invalid payload');
          return;
        }
        const now = Date.now();
        if (now - peer.windowStartedAt >= MESSAGE_WINDOW_MS) {
          peer.windowStartedAt = now;
          peer.messagesInWindow = 0;
          peer.gyroMessagesInWindow = 0;
        }
        const messageCount = payload.type === 'gyro' ? ++peer.gyroMessagesInWindow : ++peer.messagesInWindow;
        if (messageCount > BATTLE_ROOM_LIVE_MAX_MESSAGES_PER_WINDOW) {
          reject('rate limit');
          return;
        }
        const room = this.rooms.get(peer.hello.code);
        if (!room || room.peers.get(peer.hello.playerId) !== peer) {
          reject('peer detached');
          return;
        }
        room.touchedAt = now;

        if (payload.type === 'gyro') {
          if (!peer.receiveCubes || !peer.hello.gyro) { reject('gyro not negotiated'); return; }
          const state = room.states.get(peer.hello.playerId);
          if (!state?.smart || state.round !== payload.round) return;
          state.gyro = payload;
          for (const target of room.peers.values()) {
            if (target !== peer && target.receiveCubes && target.hello.gyro) this.sendGyro(target, peer.hello.playerId);
          }
          return;
        }

        if (payload.type === 'unavailable') {
          const previous = room.states.get(peer.hello.playerId);
          room.states.set(peer.hello.playerId, {
            connected: true,
            facelets: previous?.facelets ?? null,
            round: payload.round,
            seq: previous?.seq ?? 0,
            smart: false,
            tracker: previous?.tracker ?? null,
            updatedAt: now,
          });
          this.broadcastPresence(room);
          return;
        }

        if (payload.type === 'snapshot') {
          const tracker = new SmartCubeStateTracker();
          if (!tracker.adoptFacelets(payload.facelets)) {
            reject('invalid cube state');
            return;
          }
          const state: BattleRoomLivePlayerState = {
            connected: true,
            facelets: payload.facelets,
            round: payload.round,
            seq: payload.seq,
            smart: true,
            tracker,
            updatedAt: now,
            gyro: room.states.get(peer.hello.playerId)?.round === payload.round
              ? room.states.get(peer.hello.playerId)?.gyro : undefined,
          };
          room.states.set(peer.hello.playerId, state);
          this.broadcast(room, this.snapshotMessage(peer.hello.playerId, state), peer);
          this.broadcastWatchState(room, peer.hello.playerId, state);
          this.broadcastPresence(room);
          return;
        }

        const state = room.states.get(peer.hello.playerId);
        if (!state?.smart
          || !state.tracker
          || state.round !== payload.round
          || payload.seq !== state.seq + 1) {
          this.send(peer, JSON.stringify({ type: 'resync', round: payload.round }));
          return;
        }
        state.tracker.applyMove(payload.move);
        state.facelets = state.tracker.getFacelets();
        state.seq = payload.seq;
        state.updatedAt = now;
        this.broadcast(room, JSON.stringify({
          type: 'move',
          playerId: peer.hello.playerId,
          round: payload.round,
          seq: payload.seq,
          move: payload.move,
          updatedAt: now,
        }), peer);
        this.broadcastWatchState(room, peer.hello.playerId, state, payload.move);
      },
      handleClose: (): void => {
        if (closed) return;
        closed = true;
        clearTimeout(helloTimer);
        releasePending();
        if (peer) this.removePeer(peer, true);
        watcher?.detach();
      },
    };
  }

  roomCount(): number {
    return this.rooms.size;
  }

  disconnectPlayer(code: string, playerId: string, reason = 'membership revoked'): void {
    const room = this.rooms.get(code);
    if (!room) return;
    const peer = room.peers.get(playerId);
    room.peers.delete(playerId);
    room.states.delete(playerId);
    if (peer) { clearTimeout(peer.gyroTimer); closeSafely(peer.socket, 4001, reason); }
    if (room.peers.size === 0 && room.watchers.size === 0) this.rooms.delete(code);
    else this.broadcastPresence(room);
  }

  disconnectRoom(code: string, reason = 'room closed'): void {
    const room = this.rooms.get(code);
    if (!room) return;
    this.rooms.delete(code);
    for (const peer of room.peers.values()) { clearTimeout(peer.gyroTimer); closeSafely(peer.socket, 4001, reason); }
    for (const watcher of room.watchers) { watcher.detach(); closeSafely(watcher.socket, 4001, reason); }
  }

  pruneExpired(now = Date.now()): void {
    for (const [code, room] of this.rooms) {
      if (now - room.touchedAt <= BATTLE_ROOM_LIVE_IDLE_MS) continue;
      this.rooms.delete(code);
      for (const peer of room.peers.values()) { clearTimeout(peer.gyroTimer); closeSafely(peer.socket, 1001, 'room expired'); }
      for (const watcher of room.watchers) { watcher.detach(); closeSafely(watcher.socket, 1001, 'room expired'); }
    }
  }

  private snapshotMessage(playerId: string, state: BattleRoomLivePlayerState): string {
    return JSON.stringify({
      type: 'snapshot',
      playerId,
      round: state.round,
      seq: state.seq,
      facelets: state.facelets,
      updatedAt: state.updatedAt,
    });
  }

  private presencePlayers(room: BattleRoomLiveRoom): NetBattleLivePresencePlayer[] {
    return [...room.states.entries()].map(([playerId, state]) => ({
      playerId,
      connected: state.connected,
      smart: state.smart,
      round: state.round,
    }));
  }

  private broadcastPresence(room: BattleRoomLiveRoom): void {
    let membershipChanged = true;
    while (membershipChanged) {
      membershipChanged = false;
      const encoded = JSON.stringify({ type: 'presence', players: this.presencePlayers(room) });
      for (const peer of [...room.peers.values()]) {
        if (peer.receiveCubes && room.peers.get(peer.hello.playerId) === peer && !this.send(peer, encoded)) {
          membershipChanged = true;
        }
      }
      if (room.peers.size === 0) break;
    }
    for (const watcher of room.watchers) this.sendWatchPresence(room, watcher);
  }

  private sendWatchPresence(room: BattleRoomLiveRoom, watcher: BattleRoomLiveWatcher): void {
    const players = Array.from(watcher.players, ([id, playerId]) => {
      const state = room.states.get(id);
      return { playerId, connected: !!state?.connected, smart: state?.round === watcher.round && state.smart,
        round: state?.round === watcher.round ? watcher.round : null };
    });
    this.sendWatcher(watcher, JSON.stringify({ type: 'presence', players }));
  }

  private broadcastWatchState(room: BattleRoomLiveRoom, playerId: string, state: BattleRoomLivePlayerState, move?: string): void {
    for (const watcher of room.watchers) {
      const alias = watcher.players.get(playerId);
      if (!alias || state.round !== watcher.round) continue;
      const payload: NetBattleLiveServerPayload | null = move ? {
        type: 'move', playerId: alias, round: watcher.round, seq: state.seq, move, updatedAt: state.updatedAt,
      } : null;
      this.sendWatcher(watcher, payload ? JSON.stringify(payload) : this.snapshotMessage(alias, state));
    }
  }

  private sendWatcher(watcher: BattleRoomLiveWatcher, data: string): boolean {
    try {
      if ((watcher.socket.bufferedAmount ?? 0) + encodedBytes(data) <= BATTLE_ROOM_LIVE_MAX_BUFFERED_BYTES) {
        watcher.socket.send(data);
        return true;
      }
    } catch { /* The transport is already broken. */ }
    watcher.detach();
    closeSafely(watcher.socket, 1013, 'watch transport unavailable');
    return false;
  }

  private broadcast(room: BattleRoomLiveRoom, data: string, exclude?: BattleRoomLivePeer, cube = true): void {
    let membershipChanged = false;
    for (const peer of [...room.peers.values()]) {
      if (peer === exclude || (cube && !peer.receiveCubes)) continue;
      if (!this.send(peer, data)) membershipChanged = true;
    }
    if (membershipChanged && room.peers.size > 0) this.broadcastPresence(room);
  }

  private send(peer: BattleRoomLivePeer, data: string): boolean {
    if ((peer.socket.bufferedAmount ?? 0) + encodedBytes(data) > BATTLE_ROOM_LIVE_MAX_BUFFERED_BYTES) {
      closeSafely(peer.socket, 1013, 'relay backpressure');
      this.removePeer(peer, false);
      return false;
    }
    try {
      peer.socket.send(data);
      return true;
    } catch {
      closeSafely(peer.socket, 1011, 'relay send failed');
      this.removePeer(peer, false);
      return false;
    }
  }

  private sendGyro(peer: BattleRoomLivePeer, playerId: string): void {
    peer.pendingGyros.add(playerId);
    if (!peer.gyroTimer) this.flushGyros(peer);
  }

  private flushGyros(peer: BattleRoomLivePeer): void {
    peer.gyroTimer = undefined;
    const room = this.rooms.get(peer.hello.code);
    if (room?.peers.get(peer.hello.playerId) !== peer) return;
    for (const playerId of peer.pendingGyros) {
      const state = room.states.get(playerId);
      if (!state?.smart || !state.gyro) { peer.pendingGyros.delete(playerId); continue; }
      if ((peer.socket.bufferedAmount ?? 0) > BATTLE_ROOM_LIVE_MAX_BUFFERED_BYTES) {
        this.send(peer, ''); // Apply the existing hard backpressure limit.
        return;
      }
      // Retain one latest pose per source, outside the socket send queue.
      // The final pose is retried after congestion even if the cube goes quiet.
      if ((peer.socket.bufferedAmount ?? 0) > 0) {
        peer.gyroTimer = setTimeout(() => this.flushGyros(peer), 20);
        peer.gyroTimer.unref();
        return;
      }
      peer.pendingGyros.delete(playerId);
      if (!this.send(peer, JSON.stringify({ ...state.gyro, playerId }))) return;
    }
  }

  private removePeer(peer: BattleRoomLivePeer, broadcast: boolean): void {
    clearTimeout(peer.gyroTimer);
    peer.pendingGyros.clear();
    const room = this.rooms.get(peer.hello.code);
    if (!room || room.peers.get(peer.hello.playerId) !== peer) return;
    room.peers.delete(peer.hello.playerId);
    const state = room.states.get(peer.hello.playerId);
    if (state) {
      state.connected = false;
      state.smart = false;
      state.gyro = undefined;
      state.updatedAt = Date.now();
    }
    room.touchedAt = Date.now();
    if (room.peers.size === 0 && room.watchers.size === 0) {
      this.rooms.delete(peer.hello.code);
      return;
    }
    if (broadcast) this.broadcastPresence(room);
  }
}

export const battleRoomLiveRelay = new BattleRoomLiveRelay();
const pruneTimer = setInterval(() => battleRoomLiveRelay.pruneExpired(), PRUNE_INTERVAL_MS);
pruneTimer.unref();
