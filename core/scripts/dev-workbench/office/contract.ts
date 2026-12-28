// Shared by the local workbench and its read-only Codex adapter. Times are epoch milliseconds.
export type WorkState = 'idle' | 'active' | 'waiting' | 'completed' | 'failed' | 'interrupted' | 'stale' | 'unknown';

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
export interface Job extends Omit<Assignment, 'target'> {
  name: string;
  employeeId?: string;
  /** Keep role instructions unchanged for work already approved. */
  brief?: string;
  /** For a child agent, send the request to its owner with the recipient identified. */
  delegate?: string;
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

export const doneStates: ReadonlySet<JobState> = new Set([
  'completed',
  'failed',
  'cancelled',
  'blocked',
  'dismissed',
]);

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
  pins: Pin[];
  projects: Project[];
  project: Project;
  employees: Employee[];
  workflows: Workflow[];
  paused: boolean;
}

export type OfficeAction =
  | { action: 'assign'; assignments: Assignment[]; workflow?: { id: string; revision: number } }
  | { action: 'workflow'; id: string; name: string; steps: Assignment[]; revision?: number }
  | { action: 'forget'; id: string; revision: number }
  | { action: 'profile'; id: string; brief: string; name?: string }
  | { action: 'pin'; id: string; name: string | null; first?: boolean }
  | { action: 'approve' | 'check' | 'dismiss' | 'cancel'; id: string }
  | { action: 'pause'; paused: boolean }
  | { action: 'archive'; id: string; archived: boolean }
  | { action: 'retire'; id: string };
