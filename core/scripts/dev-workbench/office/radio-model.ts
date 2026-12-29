// Public meeting data. Never include CLI thread ids, RPC payloads or filesystem paths.
export type RadioKind = 'idea' | 'question' | 'answer' | 'evidence' | 'challenge' | 'handoff' | 'decision';
export const radioKinds: RadioKind[] = ['idea', 'question', 'answer', 'evidence', 'challenge', 'handoff', 'decision'];
export type RadioRole = { name: string; role: string };
export type RadioSeat = RadioRole & {
  id: string; // a,b,c,d,e,f. "host" is the human, "all" is the whole room.
  state: 'joining' | 'working' | 'idle' | 'done' | 'failed' | 'stopped';
  startedAt?: number;
  endedAt?: number;
  report?: string;
  reportAt?: number;
  error?: string;
  turns: number;
  reads: number;
};
export type RadioReceipt = {
  to: string;
  sentAt?: number;
  acceptedAt?: number; // confirmed by the matching live turn or returned in a mailbox
  via?: 'steer' | 'inbox' | 'start';
  seenAt?: number; // explicitly acknowledged or quoted by this recipient
  repliedAt?: number;
  error?: string;
};
export type RadioMessage = {
  id: number; // monotonically increasing within this room
  from: string;
  to: string; // "all" or seat id
  mention?: string; // public @, distinct from a directed message
  kind: RadioKind;
  text: string;
  at: number; // epoch milliseconds
  replyTo?: number;
  receipts: RadioReceipt[];
};
export type RadioStatus = 'starting' | 'live' | 'closing' | 'complete' | 'stopped' | 'failed' | 'interrupted';
export type RadioSetup = {
  topic: string;
  roles: RadioRole[];
  budget: number; // limit per seat, 4 to 40
  language: 'zh' | 'en';
  source: 'brief' | 'office'; // brief only, or explicitly allow the Office source pack
};
export type RadioRoom = {
  id: string;
  topic: string;
  budget: number;
  language: 'zh' | 'en';
  source: 'brief' | 'office' | 'project';
  sources?: Pick<WorkFile, 'name' | 'owner'>[];
  edits?: {
    by: string;
    file: string;
    start: number;
    end: number;
    summary: string;
    at: number;
    outcome?: 'applied' | 'adapted' | 'replaced' | 'skipped';
  }[];
  status: RadioStatus;
  startedAt: number;
  endedAt?: number;
  error?: string;
  seats: RadioSeat[];
  messages: RadioMessage[];
  revision: number;
};
export type RadioIndex = Pick<RadioRoom, 'id' | 'topic' | 'status' | 'startedAt' | 'source'> & { count: number };
export type RadioSnapshot = {
  rooms: RadioIndex[];
  room?: RadioRoom;
  officeSource: boolean;
  paused: boolean;
};
export type RadioPost = { to: string; mention?: string; text: string; replyTo?: number };
export type WorkFile = { name: string; source: string; owner?: string };
export type Revision = NonNullable<RadioRoom['edits']>[number] & { prior: string; replace: string };
export type ReviewResult = 'applied' | 'adapted' | 'skipped' | 'pending';
export type ReviewSelection = { file: string; start?: number; outcome: ReviewResult };
export const codeFilename = /^(?![.])[-\w.]{1,80}\.(ts|tsx|css|js|jsx|md)$/;
export const fileLimit = 12;
export const sourceBytes = 210 * 1024;
export type RadioAction =
  | { type: 'start'; id: string; setup: RadioSetup; files?: WorkFile[] }
  | { type: 'changes'; id: string }
  | { type: 'post'; id: string; nonce: string; post: RadioPost }
  | { type: 'review'; id: string; revision: number; selection: ReviewSelection }
  | { type: 'export'; id: string; playlist?: string[] }
  | { type: 'stop'; id: string };
export const radioActive = (status: RadioStatus) => status === 'starting' || status === 'live' || status === 'closing';

// Keep projects and source permissions separate, even on the same day.
export function dayShifts(rooms: RadioIndex[], room?: RadioRoom) {
  if (!room?.endedAt) return [];
  const day = new Date(room.startedAt).toDateString();
  return rooms
    .filter((r) => !radioActive(r.status) && r.source === room.source && new Date(r.startedAt).toDateString() === day)
    .sort((a, b) => a.startedAt - b.startedAt);
}

export const radioLooks = [0, 3, 2, 9, 11, 6] as const;
export const radioReservedNames: readonly string[] = ['all', 'everyone', 'host', '全体', '主持人', '所有人', '全员'];
