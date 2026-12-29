// Shared by the local workbench and its read-only Codex adapter. Times are epoch milliseconds.
export type WorkState = 'idle' | 'active' | 'waiting' | 'completed' | 'failed' | 'interrupted' | 'stale' | 'unknown';

/** Local appearance and seat. The revision is supplied by the last snapshot. */
export interface Badge {
  alias: string;
  look: number;
  desk: number;
  slot: number;
  pinned: boolean;
  revision: number;
}

export interface Member {
  id: string;
  parentId?: string;
  rootId: string;
  /** Sidebar title for leads, stable task name (agent_path leaf) for teammates. */
  name: string;
  nickname?: string;
  /** Optional local door sign. Never changes the source conversation. */
  roomName?: string;
  /** Stable identity before and after a new employee's first Codex turn. */
  employeeId?: string;
  /** Mirrors the employee's availability without changing the Codex work state. */
  offDuty?: boolean;
  badge?: Badge;
  recentFiles?: string[];
  state: WorkState;
  createdAt: number;
  startedAt: number;
  updatedAt: number;
  model?: string;
  screen?: Preview;
  /** Short human-readable work description if present. */
  summary?: string;
}

export interface Roster {
  members: Member[];
  sampledAt: number;
}

export interface Activity {
  at: number;
  kind: 'progress' | 'answer' | 'command' | 'edit' | 'image' | 'search' | 'tool' | 'delegate' | 'wait';
  /** Redacted visible progress, safe tool name or project-relative file name. */
  text: string;
  status?: 'running' | 'ok' | 'error' | 'cancelled';
  /** For a verified collaboration within the same team. */
  teammateId?: string;
  exitCode?: number;
  durationMs?: number;
  files?: string[];
}

export interface Preview {
  /** Only explicit project-relative image paths from this thread. */
  path: string;
  at: number;
  /** Distinguish different images viewed within the same millisecond. */
  ordinal: number;
  /** The same output filename may be overwritten between renders. */
  version?: number;
}

export interface DeskDetail {
  member: Member;
  /** Newest first. */
  activities: Activity[];
  messages?: Job[];
  previews: Preview[];
  sampledAt: number;
}

export interface Project {
  id: string;
  name: string;
}

export type Access = 'read-only' | 'workspace-write';

/** A persistent employee is a named, office-owned conversation in exactly one project. */
export interface Employee {
  id: string;
  name: string;
  brief: string;
  threadId?: string;
  /** Existing profiles and new hires accept assignments until explicitly clocked out. */
  offDuty?: boolean;
  createdAt: number;
}

export type Recipient =
  | { kind: 'new'; name: string; brief: string }
  | { kind: 'employee'; id: string }
  | { kind: 'thread'; id: string };

export interface Assignment {
  id: string;
  target: Recipient;
  text: string;
  access: Access | 'inherit';
  /** Stop after prerequisites until the operator explicitly approves the step. */
  review?: boolean;
  /** Only completed jobs can satisfy a dependency. */
  after: string[];
}

export type JobState =
  | 'pending'
  | 'approval'
  | 'starting'
  | 'running'
  | 'stopping'
  | 'queued'
  | 'received'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'blocked'
  | 'uncertain'
  | 'dismissed';

/** One explicit message from the organizer. All references are job IDs in this meeting.
 * The first turn doubles as the message receipt. Names and live desk slots can change. */
export interface FloorQuestion {
  id: string;
  number: number;
  target?: string;
  quote?: string;
}

export interface Discussion {
  /** Rounds begin at one. The chair summarizes in the extra round after the last reply. */
  round: number;
  rounds: 2 | 3;
  phase: 'idea' | 'reply' | 'summary' | 'floor';
  /** Floor speakers keep the round in which the organizer joined. */
  floor?: FloorQuestion;
  speaker: string;
  /** Retain the language selected by the meeting organizer across restarts. */
  language?: 'zh' | 'en';
  /** Zero-based participant index. The chair has seat zero. */
  seat: number;
}

/** Reply to a neighbor, then answer the person who challenged you. */
export function responseSeat(d: Discussion, count: number): number {
  return (d.seat + (d.round === 2 ? 1 : count - 1)) % count;
}

export const seatCode = (slot: number) => Math.floor(slot / 8) + 1 + '-' + String((slot % 8) + 1).padStart(2, '0');

/** Multiple teams can have a colleague with the same nickname. Snapshot the
 * desk number in front of ambiguous names, before truncation in the UI. */
export function meetingNames(guests: Member[], label: (m: Member, i: number) => string) {
  const names = guests.map(label);
  const keys = names.map((name) => name.trim().normalize('NFKC').toLowerCase());
  return names.map((name, i) => {
    if (keys.indexOf(keys[i]) === keys.lastIndexOf(keys[i])) return name;
    const badge = guests[i].badge;
    return (badge ? seatCode(badge.slot) : '#' + (i + 1)) + ' ' + name;
  });
}

export interface Job extends Omit<Assignment, 'target'> {
  name: string;
  employeeId?: string;
  /** Keep role instructions unchanged for work already approved. */
  brief?: string;
  /** For a child agent, send the request to its owner with the recipient identified. */
  delegate?: string;
  /** Relay replies must come from the original child. Direct messages stay in the selected thread. */
  chat?: { kind: 'message' | 'nudge' } | { kind: 'relay'; path: string };
  /** Meeting turns are separate from desk chat, even when relayed by a lead. */
  discussion?: Discussion;
  relayPath?: string;
  threadId?: string;
  approvedAt?: number;
  turnId?: string;
  queueId?: string;
  state: JobState;
  createdAt: number;
  updatedAt: number;
  answer?: string;
  issue?: string;
  /** First job in a single dispatch, independent of the reusable workflow. */
  runId?: string;
  workflowName?: string;
  /** Archived jobs retain their answer, identity and dependency edges. */
  archived?: boolean;
}

export function deskMessage(j: Job, member: Member) {
  return !!j.chat && j.threadId === member.rootId && (j.delegate ?? j.threadId) === member.id;
}

export const doneStates: ReadonlySet<JobState> = new Set(['completed', 'failed', 'cancelled', 'blocked', 'dismissed']);

/** An explicit stop is final. A finished discussion with verified minutes can
 * accept a new question, even if the chair finished while the user was typing. */
export function canInterject(steps: Job[]) {
  const final = steps.findLast((j) => j.discussion?.phase === 'summary');
  return (
    !!final &&
    !steps.some(
      (j) =>
        j.state === 'cancelled' ||
        (!j.discussion?.floor && doneStates.has(j.state) && (j.state !== 'completed' || !j.answer))
    )
  );
}

export interface Workflow {
  id: string;
  name: string;
  /** Stable links to employees. Dependencies always point inside this plan. */
  steps: Assignment[];
  updatedAt: number;
}
export interface Pin {
  id: string;
  name: string;
}
export interface ThreadOption {
  id: string;
  name: string;
  updatedAt: number;
}
export interface JobPage {
  jobs: Job[];
  before?: string;
}
export interface Office extends Roster, JobPage {
  channel?: { id: string; count: number; seats: { name: string; here: boolean; speaking: boolean }[] };
  pins: Pin[];
  projects: Project[];
  project: Project;
  employees: Employee[];
  workflows: Workflow[];
  paused: boolean;
}

export type OfficeAction =
  | { action: 'badge'; member: string; badge: Badge; replace?: string }
  | { action: 'chat'; id: string; member: string; text: string; nudge?: boolean }
  | { action: 'brainstorm'; id: string; language?: 'zh' | 'en'; members: string[]; text: string; rounds: 2 | 3 }
  | { action: 'interject'; id: string; runId: string; text: string; target?: string; quote?: string }
  | { action: 'stopDiscussion'; id: string }
  | { action: 'assign'; assignments: Assignment[]; workflow?: { id: string; revision: number } }
  | { action: 'workflow'; id: string; name: string; steps: Assignment[]; revision?: number }
  | { action: 'forget'; id: string; revision: number }
  | { action: 'profile'; id: string; brief: string; name?: string }
  | { action: 'duty'; id: string; offDuty: boolean }
  | { action: 'pin'; id: string; name: string | null; first?: boolean }
  | { action: 'approve' | 'check' | 'dismiss' | 'cancel'; id: string }
  | { action: 'pause'; paused: boolean }
  | { action: 'archive'; id: string; archived: boolean }
  | { action: 'retire'; id: string };
