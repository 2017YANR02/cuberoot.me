import { competitionCheckInWindow } from './competition_checkin.js';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { isCompetitionLiveRoom, type NetBattleCredentials } from '@cuberoot/shared/timer';
import { BattleRoomLiveRelay, type BattleRoomLiveWatchScope } from '../battle_live_relay.js';
import { sql } from '../db/connection.js';
import { platformDb, platformQuery } from './db.js';

const secret = process.env.PLATFORM_MEDIA_SIGNING_SECRET || randomBytes(32);
const ttlSeconds = 15 * 60;
export const competitionLiveRelay = new BattleRoomLiveRelay({ validRoom: isCompetitionLiveRoom, maxPeers: 256 });

function sign(roomId: string, playerId: string, expires: number) {
  return createHmac('sha256', secret).update(`competition:${roomId}:${playerId}:${expires}`).digest('base64url');
}

export function competitionLivePlayer(userId: string | number | null) {
  return userId == null ? null : BigInt(userId).toString(36).padStart(6, '0');
}

export function competitionLiveCredentials(roomId: string, userId: number | null): NetBattleCredentials | null {
  const playerId = competitionLivePlayer(userId);
  if (!playerId) return null;
  // Keep credentials stable across HTTP snapshots so the client can retain its socket.
  const expires = Math.floor(Date.now() / 60_000) * 60 + ttlSeconds;
  return { playerId, playerToken: `${expires}_${sign(roomId, playerId, expires)}` };
}

const watchId = 'viewer';
const watchSignature = (roomId: string, scope: string) =>
  createHmac('sha256', secret).update(`competition-watch:${roomId}:${scope}`).digest('base64url');
const watchAlias = (roomId: string, playerId: string) =>
  createHmac('sha256', secret).update(`competition-watch-player:${roomId}:${playerId}`).digest('hex').slice(0, 16);

export function competitionWatchPlayer(roomId: string, userId: string | number | null) {
  const player = competitionLivePlayer(userId);
  return player ? watchAlias(roomId, player) : null;
}

export function competitionWatchCredentials(roomId: string, round: number, entryId?: string): NetBattleCredentials {
  const expires = Math.floor(Date.now() / 30_000) * 30 + 120;
  const scope = `${expires}_${round}_${entryId?.replaceAll('-', '') ?? 'match'}`;
  return { playerId: watchId, playerToken: `${scope}_${watchSignature(roomId, scope)}` };
}

export async function authorizeCompetitionWatch(roomId: string, credentials: NetBattleCredentials): Promise<false | BattleRoomLiveWatchScope> {
  if (credentials.playerId !== watchId) return false;
  const token = /^(\d{10})_([1-9]\d{0,8})_(match|[a-f0-9]{32})_([A-Za-z0-9_-]{43})$/.exec(credentials.playerToken);
  if (!token) return false;
  const [, expiry, number, entry, signature] = token;
  const expiresAt = Number(expiry) * 1000;
  if (expiresAt <= Date.now()
    || !timingSafeEqual(Buffer.from(signature), Buffer.from(watchSignature(roomId, `${expiry}_${number}_${entry}`)))) return false;
  const round = Number(number);
  const seats = entry === 'match'
    ? await platformQuery<{ user_id: string }>(platformDb(), `SELECT r.user_id::text
      FROM platform_competition_matches m JOIN platform_event_ticket_types t ON t.id=m.ticket_type_id
      JOIN platform_events e ON e.id=m.event_id JOIN platform_competitions c ON c.event_id=e.id
      JOIN organizations o ON o.id=c.organization_id AND o.status='active'
      JOIN platform_competition_match_games g ON g.match_id=m.id AND g.game_number=$2
      JOIN platform_event_registrations r ON r.id IN (m.player_a_registration_id,m.player_b_registration_id)
      WHERE m.id=$1::uuid AND m.status='in_progress' AND e.status='published' AND t.competition_device='smart'
        AND g.start_at<=clock_timestamp() AND g.resolved_at IS NULL
        AND r.status IN ('confirmed','attended') AND r.competition_disqualified_at IS NULL`, [roomId, round])
    : await platformQuery<{ user_id: string }>(platformDb(), `SELECT r.user_id::text
      FROM platform_event_registrations r JOIN platform_events e ON e.id=r.event_id
      JOIN platform_competitions c ON c.event_id=e.id JOIN organizations o ON o.id=c.organization_id AND o.status='active'
      JOIN platform_competition_attempts a ON a.registration_id=r.id AND a.attempt_number=$2
      JOIN platform_competition_arena_rounds ar ON ar.id=a.arena_round_id AND ar.number=$2
      WHERE r.id=$3::uuid AND ar.id=$1::uuid AND ar.device='smart' AND e.status='published'
        AND ar.completed_at IS NULL
        AND a.issued_at<=clock_timestamp() AND r.status IN ('confirmed','attended') AND r.checked_in_at IS NOT NULL
        AND r.competition_disqualified_at IS NULL
        AND NOT EXISTS(SELECT 1 FROM platform_competition_disputes d WHERE d.registration_id=r.id AND d.resolved_at IS NULL)`, [roomId, round, entry]);
  if (seats.length !== (entry === 'match' ? 2 : 1)) return false;
  const players = new Map(seats.flatMap(seat => {
    const id = competitionLivePlayer(seat.user_id);
    return id ? [[id, watchAlias(roomId, id)] as const] : [];
  }));
  return players.size === seats.length ? { round, expiresAt, players } : false;
}

export async function authorizeCompetitionPublisher(roomId: string, credentials: NetBattleCredentials): Promise<boolean | 'publish-only'> {
  const { playerId, playerToken } = credentials;
  const match = /^(\d{10})_([A-Za-z0-9_-]{43})$/.exec(playerToken);
  if (!match || Number(match[1]) < Date.now() / 1000) return false;
  if (!timingSafeEqual(Buffer.from(match[2]), Buffer.from(sign(roomId, playerId, Number(match[1]))))) return false;
  const seats = await platformQuery<{ user_id: string; duel: boolean }>(platformDb(), `SELECT r.user_id::text,
    EXISTS(SELECT 1 FROM platform_competition_matches m WHERE m.id=$1::uuid AND r.id IN (m.player_a_registration_id,m.player_b_registration_id)) AS duel
    FROM platform_event_registrations r JOIN platform_events e ON e.id=r.event_id
    WHERE e.status IN ('published','completed') AND r.status IN ('confirmed','attended') AND (
      EXISTS(SELECT 1 FROM platform_competition_matches m JOIN platform_competition_sessions s ON s.id=r.competition_session_id
        WHERE m.id=$1::uuid AND m.status IN ('ready','in_progress') AND e.status='published'
        AND ${competitionCheckInWindow('s')} AND ${competitionCheckInWindow('e')}
        AND (r.checked_in_at IS NOT NULL OR s.session_kind='offline') AND r.id IN (m.player_a_registration_id,m.player_b_registration_id))
      OR (r.checked_in_at IS NOT NULL AND EXISTS(SELECT 1 FROM platform_competition_attempts a
        WHERE a.registration_id=r.id AND a.arena_round_id=$1::uuid)))`, [roomId]);
  const seat = seats.find(seat => competitionLivePlayer(seat.user_id) === playerId);
  return seat ? seat.duel || 'publish-only' : false;
}

export async function authorizeCompetitionLive(roomId: string, credentials: NetBattleCredentials) {
  return !!await authorizeCompetitionPublisher(roomId, credentials);
}

export function startCompetitionLiveNotifications() {
  void sql.listen('competition_arena', roomId => {
    if (isCompetitionLiveRoom(roomId)) competitionLiveRelay.invalidate(roomId);
  }).catch(error => console.warn('Competition live notifications unavailable', error));
  setInterval(() => competitionLiveRelay.pruneExpired(), 60_000).unref();
}
