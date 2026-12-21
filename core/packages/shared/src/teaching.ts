import { isPlatformTimerTask, type PlatformTimerTask } from './platform';

// The teaching timer reads these events from a connected 3x3 (corners for 2x2).
export const TEACHING_SMART_EVENTS: readonly string[] = ['222', '333', '333oh'];
export type SmartCubeConfig = { schemaVersion: 1; smartCubeTask: PlatformTimerTask };
export function isTeachingSmartTask(value: unknown): value is PlatformTimerTask {
  return isPlatformTimerTask(value) && TEACHING_SMART_EVENTS.includes(value.eventId)
    && Object.keys(value).every(key =>
      ['eventId', 'drill', 'targetCount', 'maxMs', 'minTps', 'maxTps', 'maxGapMs'].includes(key));
}

export const TEACHING_ORGANIZATION_ROLES = [
  'owner',
  'admin',
  'teacher',
  'assistant',
  'finance',
  'viewer',
] as const;

export type TeachingOrganizationRole = (typeof TEACHING_ORGANIZATION_ROLES)[number];

export const TEACHING_ORGANIZATION_STATUSES = ['active', 'suspended', 'archived'] as const;
export type TeachingOrganizationStatus = (typeof TEACHING_ORGANIZATION_STATUSES)[number];

export const TEACHING_MEMBER_STATUSES = ['invited', 'active', 'suspended', 'revoked'] as const;
export type TeachingMemberStatus = (typeof TEACHING_MEMBER_STATUSES)[number];

export const TEACHING_STUDENT_STATUSES = ['active', 'inactive', 'archived'] as const;
export type TeachingStudentStatus = (typeof TEACHING_STUDENT_STATUSES)[number];

export const TEACHING_GUARDIAN_LINK_STATUSES = ['active', 'revoked'] as const;
export type TeachingGuardianLinkStatus = (typeof TEACHING_GUARDIAN_LINK_STATUSES)[number];

export const TEACHING_PACKAGE_PRODUCT_STATUSES = ['active', 'retired'] as const;
export type TeachingPackageProductStatus = (typeof TEACHING_PACKAGE_PRODUCT_STATUSES)[number];

export const TEACHING_STUDENT_PACKAGE_STATUSES = ['active', 'frozen', 'cancelled'] as const;
export type TeachingStudentPackageStatus = (typeof TEACHING_STUDENT_PACKAGE_STATUSES)[number];

export const TEACHING_CREDIT_UNITS = ['lesson', 'minute'] as const;
export type TeachingCreditUnit = (typeof TEACHING_CREDIT_UNITS)[number];

export const TEACHING_CREDIT_LEDGER_ENTRY_TYPES = [
  'purchase',
  'grant',
  'consume',
  'refund',
  'adjustment',
  'expiration',
  'reversal',
] as const;
export type TeachingCreditLedgerEntryType = (typeof TEACHING_CREDIT_LEDGER_ENTRY_TYPES)[number];

export const TEACHING_PACKAGE_ACQUISITION_TYPES = ['purchase', 'grant', 'migration'] as const;
export type TeachingPackageAcquisitionType = (typeof TEACHING_PACKAGE_ACQUISITION_TYPES)[number];

export const TEACHING_SESSION_STATUSES = ['scheduled', 'in_progress', 'completed', 'cancelled'] as const;
export type TeachingSessionStatus = (typeof TEACHING_SESSION_STATUSES)[number];

export const TEACHING_FEEDBACK_VISIBILITIES = ['staff_only', 'student', 'student_and_guardians'] as const;
export type TeachingFeedbackVisibility = (typeof TEACHING_FEEDBACK_VISIBILITIES)[number];

export const TEACHING_ATTENDANCE_STATUSES = ['expected', 'present', 'late', 'absent', 'excused'] as const;
export type TeachingAttendanceStatus = (typeof TEACHING_ATTENDANCE_STATUSES)[number];

export const TEACHING_LEAVE_REQUEST_STATUSES = [
  'pending',
  'approved',
  'rejected',
  'cancelled',
] as const;
export type TeachingLeaveRequestStatus = (typeof TEACHING_LEAVE_REQUEST_STATUSES)[number];

export const TEACHING_MAKEUP_ATTEMPT_STATUSES = [
  'scheduled',
  'fulfilled',
  'failed',
  'cancelled',
] as const;
export type TeachingMakeupAttemptStatus = (typeof TEACHING_MAKEUP_ATTEMPT_STATUSES)[number];

export const TEACHING_ATTENDANCE_ACTOR_ROLES = [
  'owner',
  'admin',
  'teacher',
  'assistant',
  'student',
  'guardian',
] as const;
export type TeachingAttendanceActorRole = (typeof TEACHING_ATTENDANCE_ACTOR_ROLES)[number];

export const TEACHING_CAMPUS_STATUSES = ['active', 'archived'] as const;
export type TeachingCampusStatus = (typeof TEACHING_CAMPUS_STATUSES)[number];

export const TEACHING_GROUP_STATUSES = ['active', 'archived'] as const;
export type TeachingGroupStatus = (typeof TEACHING_GROUP_STATUSES)[number];

export interface TeachingCampus {
  id: string;
  code: string | null;
  name: string;
  timezone: string | null;
  status: TeachingCampusStatus;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TeachingGroupLead {
  assignmentId: string;
  userId: number;
  displayName: string;
  current: boolean;
  startsAt: string;
  endsAt: string | null;
}

export interface TeachingGroup {
  id: string;
  campusOptional?: boolean;
  campusId: string | null;
  /** New classes have one lead. Legacy classes can have none or multiple scheduled assignments. */
  leads: TeachingGroupLead[];
  code: string | null;
  name: string;
  status: TeachingGroupStatus;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TeachingStudentSummary {
  id: string;
  externalRef: string | null;
  displayName: string;
  status: TeachingStudentStatus;
}

export interface TeachingStudentGroupMembership {
  id: string;
  groupId: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  createdAt: string;
  student: TeachingStudentSummary;
}

export interface TeachingTeacherAssignment {
  id: string;
  teacherUserId: number | null;
  teacherUserIdSnapshot: number;
  groupId: string | null;
  studentId: string | null;
  effectiveFrom: string;
  effectiveTo: string | null;
  createdAt: string;
  teacher: {
    userId: number | null;
    displayName: string;
    role: 'owner' | 'admin' | 'teacher' | 'assistant';
    status: TeachingMemberStatus | null;
  };
}

export interface CreateTeachingCampusInput {
  code: string | null;
  name: string;
  timezone: string | null;
}

export interface CreateTeachingGroupInput {
  campusId?: string | null;
  teacherUserId?: number;
  code: string | null;
  name: string;
}

export interface CreateTeachingStudentGroupMembershipInput {
  studentId: string;
  effectiveFrom: string;
  effectiveTo: string | null;
}

export interface ChangeTeachingGroupLeadInput {
  teacherUserId: number;
  expectedAssignmentIds: string[];
}

const ORGANIZATION_STATUS_TRANSITIONS: Record<TeachingOrganizationStatus, readonly TeachingOrganizationStatus[]> = {
  active: ['suspended', 'archived'],
  suspended: ['active', 'archived'],
  archived: [],
};

const MEMBER_STATUS_TRANSITIONS: Record<TeachingMemberStatus, readonly TeachingMemberStatus[]> = {
  invited: ['active', 'revoked'],
  active: ['suspended', 'revoked'],
  suspended: ['active', 'revoked'],
  revoked: [],
};

const STUDENT_STATUS_TRANSITIONS: Record<TeachingStudentStatus, readonly TeachingStudentStatus[]> = {
  active: ['inactive', 'archived'],
  inactive: ['active', 'archived'],
  archived: [],
};

const GUARDIAN_STATUS_TRANSITIONS: Record<TeachingGuardianLinkStatus, readonly TeachingGuardianLinkStatus[]> = {
  active: ['revoked'],
  revoked: [],
};

const PACKAGE_PRODUCT_STATUS_TRANSITIONS: Record<TeachingPackageProductStatus, readonly TeachingPackageProductStatus[]> = {
  active: ['retired'],
  retired: [],
};

const STUDENT_PACKAGE_STATUS_TRANSITIONS: Record<TeachingStudentPackageStatus, readonly TeachingStudentPackageStatus[]> = {
  active: ['frozen', 'cancelled'],
  frozen: ['active', 'cancelled'],
  cancelled: [],
};

const SESSION_STATUS_TRANSITIONS: Record<TeachingSessionStatus, readonly TeachingSessionStatus[]> = {
  scheduled: ['in_progress', 'completed', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export const canTransitionTeachingOrganizationStatus = (
  from: TeachingOrganizationStatus,
  to: TeachingOrganizationStatus,
): boolean => ORGANIZATION_STATUS_TRANSITIONS[from].includes(to);

export const canTransitionTeachingMemberStatus = (
  from: TeachingMemberStatus,
  to: TeachingMemberStatus,
): boolean => MEMBER_STATUS_TRANSITIONS[from].includes(to);

export const canTransitionTeachingStudentStatus = (
  from: TeachingStudentStatus,
  to: TeachingStudentStatus,
): boolean => STUDENT_STATUS_TRANSITIONS[from].includes(to);

export const canTransitionTeachingGuardianLinkStatus = (
  from: TeachingGuardianLinkStatus,
  to: TeachingGuardianLinkStatus,
): boolean => GUARDIAN_STATUS_TRANSITIONS[from].includes(to);

export const canTransitionTeachingPackageProductStatus = (
  from: TeachingPackageProductStatus,
  to: TeachingPackageProductStatus,
): boolean => PACKAGE_PRODUCT_STATUS_TRANSITIONS[from].includes(to);

export const canTransitionTeachingStudentPackageStatus = (
  from: TeachingStudentPackageStatus,
  to: TeachingStudentPackageStatus,
): boolean => STUDENT_PACKAGE_STATUS_TRANSITIONS[from].includes(to);

export const canTransitionTeachingSessionStatus = (
  from: TeachingSessionStatus,
  to: TeachingSessionStatus,
): boolean => SESSION_STATUS_TRANSITIONS[from].includes(to);

export const TEACHING_PERMISSIONS = [
  'organization:manage',
  'member:read',
  'member:manage',
  'student:read',
  'student:manage',
  'campus:read',
  'campus:manage',
  'group:read',
  'group:manage',
  'assignment:manage',
  'package:read',
  'package:manage',
  'session:read',
  'session:manage',
  'session:create',
  'feedback:read',
  'feedback:manage',
  'finance:read',
  'finance:manage',
  'operations:read',
  'audit:read',
  'training:template:read',
  'training:template:manage',
  'training:assignment:read',
  'training:assignment:manage',
  'training:review',
  'report:read',
  'report:manage',
  'conversation:read',
  'conversation:manage',
] as const;

export type TeachingPermission = (typeof TEACHING_PERMISSIONS)[number];

const ROLE_PERMISSIONS: Record<TeachingOrganizationRole, readonly TeachingPermission[]> = {
  owner: TEACHING_PERMISSIONS,
  admin: TEACHING_PERMISSIONS,
  teacher: [
    'member:read', 'student:read', 'campus:read', 'group:read', 'session:read', 'session:manage',
    'feedback:read', 'feedback:manage',
    'training:template:read', 'training:assignment:read', 'training:assignment:manage', 'training:review',
    'report:read', 'report:manage',
    'conversation:read', 'conversation:manage',
  ],
  assistant: [
    'member:read', 'student:read', 'campus:read', 'group:read', 'session:read', 'session:manage',
    'feedback:read', 'feedback:manage',
    'training:template:read', 'training:assignment:read', 'training:review',
    'report:read', 'report:manage',
    'conversation:read', 'conversation:manage',
  ],
  finance: ['member:read', 'package:read', 'package:manage', 'finance:read', 'finance:manage', 'operations:read'],
  viewer: ['member:read'],
};

export function isTeachingOrganizationRole(value: unknown): value is TeachingOrganizationRole {
  return typeof value === 'string' && (TEACHING_ORGANIZATION_ROLES as readonly string[]).includes(value);
}

export function hasTeachingPermission(
  role: TeachingOrganizationRole,
  permission: TeachingPermission,
): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export const TRAINING_EVIDENCE_SOURCES = ['timer', 'predict', 'alg-trainer'] as const;
export type TrainingEvidenceSource = (typeof TRAINING_EVIDENCE_SOURCES)[number];

export function isTrainingEvidenceSource(value: unknown): value is TrainingEvidenceSource {
  return typeof value === 'string'
    && (TRAINING_EVIDENCE_SOURCES as readonly string[]).includes(value);
}

export const TRAINING_TRUST_LEVELS = [
  'self_reported',
  'server_recomputed',
  'server_challenge_recomputed',
  'server_originated',
] as const;
export type TrainingTrustLevel = (typeof TRAINING_TRUST_LEVELS)[number];

export const TRAINING_SCHEDULE_KINDS = ['once', 'daily'] as const;
export type TrainingScheduleKind = (typeof TRAINING_SCHEDULE_KINDS)[number];

export const TRAINING_TEMPLATE_STATUSES = ['active', 'archived'] as const;
export type TrainingTemplateStatus = (typeof TRAINING_TEMPLATE_STATUSES)[number];

export const TRAINING_ASSIGNMENT_STATUSES = ['draft', 'published', 'closed'] as const;
export type TrainingAssignmentStatus = (typeof TRAINING_ASSIGNMENT_STATUSES)[number];

export const TRAINING_REVIEW_STATUSES = ['commented', 'needs_changes', 'accepted'] as const;
export type TrainingReviewStatus = (typeof TRAINING_REVIEW_STATUSES)[number];

export const TRAINING_GOAL_METRIC_KEYS = [
  'evidence_count',
  'duration_ms',
  'success_count',
  'best_result_ms',
] as const;
export type TrainingGoalMetricKey = (typeof TRAINING_GOAL_METRIC_KEYS)[number];

export const TRAINING_GOAL_OPERATORS = ['gte', 'lte'] as const;
export type TrainingGoalOperator = (typeof TRAINING_GOAL_OPERATORS)[number];

export function isTrainingGoalMetricKey(value: unknown): value is TrainingGoalMetricKey {
  return typeof value === 'string'
    && (TRAINING_GOAL_METRIC_KEYS as readonly string[]).includes(value);
}

export function isTrainingGoalOperator(value: unknown): value is TrainingGoalOperator {
  return typeof value === 'string'
    && (TRAINING_GOAL_OPERATORS as readonly string[]).includes(value);
}

type TrainingEvidenceMetricKey = 'success' | 'resultMs';
type TrainingGoalDefinition = Partial<
  Record<TrainingGoalMetricKey, readonly TrainingGoalOperator[]>
>;
/** A fixed classroom exercise is a specialised prediction, with the same assignment goals. */
export const SPEED_TRACKS = ['cross', 'slot', 'recon', 'pairs', 'oll'] as const;
export type SpeedTrack = typeof SPEED_TRACKS[number];

/** Stable exercise IDs shared by links, teaching templates and the API.
 * The lesson test checks them against the actual playable examples in sequence. */
export const SPEED_QUESTION_IDS: Record<SpeedTrack, readonly string[]> = {
  cross: ['down', 'side', 'sides', 'chain', 'return', 'home', 'space', 'blind'],
  slot: ['zero', 'borrow-corner', 'borrow-edge', 'one-half', 'two-halves', 'three-half', 'block', 'double'],
  recon: ['two-at-once', 'green', 'save-edge', 'split', 'offset', 'keyhole', 'influence', 'last-pair'],
  pairs: [
    ...[0, 1, 2, 3].flatMap(view => ['r-ui-r', 'fi-u-f', 'r-u-r', 'fi-ui-f'].map(id => `pair-${id}-${view}`)),
    'adjacent', 'hide', 'far',
  ],
  oll: [21, 22, 23, 24, 25, 27, 26, 45, 33].map(id => 'oll-' + id),
};

export type SpeedAssignment = {
  readonly schemaVersion: 1;
  readonly speedTrack: SpeedTrack;
  readonly speedMode?: 'plan' | 'turn';
  readonly questionIds?: string[];
};

export function isSpeedTrack(value: unknown): value is SpeedTrack {
  return SPEED_TRACKS.some((track) => track === value);
}

export type SpeedAttempt = {
  speedTrack: SpeedTrack;
  questionId: string;
  hinted: boolean;
  correct: boolean;
  /** Stable answer index, independent of the order of the shuffled buttons. */
  choice: number | null;
  moves: string;
  /** Foreground milliseconds at each on-screen input, omitted after edits. */
  moveTimes?: number[];
  /** Every input was made with the puzzle hidden. */
  blind?: boolean;
};

/** Only these fields can appear in a teacher's review. Never return the raw client payload. */
export function readSpeedAttempt(value: unknown): SpeedAttempt | null {
  if (!isRecord(value)) return null;
  const { speedTrack, questionId, hinted, correct, choice, moves, moveTimes, blind } = value;
  if (!isSpeedTrack(speedTrack) || typeof questionId !== 'string'
      || !SPEED_QUESTION_IDS[speedTrack].includes(questionId)
      || typeof hinted !== 'boolean' || typeof correct !== 'boolean'
      || typeof moves !== 'string') return null;
  if (choice === null) {
    if (moves.length > 255 || !/^[URFDLBr]2?'?( [URFDLBr]2?'?){0,59}$/.test(moves)
        || (speedTrack !== 'oll' && moves.includes('r'))) return null;
    if (moveTimes !== undefined && (!Array.isArray(moveTimes) || moveTimes.length !== moves.split(' ').length
      || moveTimes.some((ms, index) => !Number.isInteger(ms) || ms < 0 || ms > 86_400_000
        || (index > 0 && ms < moveTimes[index - 1])))) return null;
    if (blind !== undefined && typeof blind !== 'boolean') return null;
  } else if (typeof choice !== 'number' || !Number.isInteger(choice) || choice < 0 || choice > 2
      || moves !== '' || correct !== (choice === 0) || moveTimes !== undefined || blind !== undefined) {
    return null;
  }
  return { speedTrack, questionId, hinted, correct, choice, moves,
    ...(Array.isArray(moveTimes) ? { moveTimes: [...moveTimes] } : {}), ...(blind ? { blind } : {}) };
}

/** A generic prediction task and a classroom task must never credit each other.
 * Compare against the stored template, since the launch URL is editable. */
export function acceptsSpeedAttempt(config: unknown, payload: unknown): boolean {
  const attempt = readSpeedAttempt(payload);
  if (!isRecord(config) || !('speedTrack' in config)) return !attempt;
  if (!attempt || config.speedTrack !== attempt.speedTrack) return false;
  if (config.speedMode && config.speedMode !== (attempt.choice === null ? 'turn' : 'plan')) return false;
  return config.questionIds === undefined
    || (Array.isArray(config.questionIds) && config.questionIds.includes(attempt.questionId));
}

interface TrainingActivityDefinition {
  metrics: readonly TrainingEvidenceMetricKey[];
  goals: TrainingGoalDefinition;
  toolConfig: { readonly schemaVersion: 1 };
}

/**
 * Canonical source/activity contract. Parsers and goal validation derive from
 * this registry so adding a tool cannot silently create an impossible goal.
 */
export const TRAINING_ACTIVITY_REGISTRY = {
  timer: {
    solve: {
      metrics: ['success', 'resultMs'],
      goals: {
        evidence_count: ['gte'],
        duration_ms: ['gte'],
        success_count: ['gte'],
        best_result_ms: ['lte'],
      },
      toolConfig: { schemaVersion: 1 } as { readonly schemaVersion: 1 } | SmartCubeConfig,
    },
  },
  predict: {
    prediction: {
      metrics: ['success'],
      goals: {
        evidence_count: ['gte'],
        duration_ms: ['gte'],
        success_count: ['gte'],
      },
      toolConfig: { schemaVersion: 1 } as { readonly schemaVersion: 1 } | SpeedAssignment,
    },
  },
  'alg-trainer': {
    algorithm_attempt: {
      metrics: ['success'],
      goals: {
        evidence_count: ['gte'],
        duration_ms: ['gte'],
        success_count: ['gte'],
      },
      toolConfig: { schemaVersion: 1 },
    },
  },
} as const satisfies Record<
  TrainingEvidenceSource,
  Record<string, TrainingActivityDefinition>
>;

type TrainingActivityRegistry = typeof TRAINING_ACTIVITY_REGISTRY;

export type TrainingEvidenceActivityForSource<Source extends TrainingEvidenceSource> =
  Source extends TrainingEvidenceSource
    ? Extract<keyof TrainingActivityRegistry[Source], string>
    : never;

export type TrainingEvidenceActivity =
  TrainingEvidenceActivityForSource<TrainingEvidenceSource>;

export type TrainingToolConfigForActivity<
  Source extends TrainingEvidenceSource,
  Activity extends TrainingEvidenceActivityForSource<Source>,
> = TrainingActivityRegistry[Source][Activity] extends { readonly toolConfig: infer Config }
  ? Config
  : never;

export type TrainingToolConfig = {
  [Source in TrainingEvidenceSource]: {
    [Activity in TrainingEvidenceActivityForSource<Source>]:
      TrainingToolConfigForActivity<Source, Activity>;
  }[TrainingEvidenceActivityForSource<Source>];
}[TrainingEvidenceSource];

function trainingActivityKeys<Source extends TrainingEvidenceSource>(
  source: Source,
): readonly TrainingEvidenceActivityForSource<Source>[] {
  return Object.keys(TRAINING_ACTIVITY_REGISTRY[source]) as TrainingEvidenceActivityForSource<Source>[];
}

export const TRAINING_SOURCE_ACTIVITIES = {
  timer: trainingActivityKeys('timer'),
  predict: trainingActivityKeys('predict'),
  'alg-trainer': trainingActivityKeys('alg-trainer'),
} satisfies {
  readonly [Source in TrainingEvidenceSource]: readonly TrainingEvidenceActivityForSource<Source>[];
};

type TrainingGoalRegistry = {
  readonly [Source in TrainingEvidenceSource]: {
    readonly [Activity in keyof TrainingActivityRegistry[Source]]:
      TrainingActivityRegistry[Source][Activity] extends { readonly goals: infer Goals }
        ? Goals
        : never;
  };
};

export const TRAINING_GOAL_REGISTRY = {
  timer: {
    solve: TRAINING_ACTIVITY_REGISTRY.timer.solve.goals,
  },
  predict: {
    prediction: TRAINING_ACTIVITY_REGISTRY.predict.prediction.goals,
  },
  'alg-trainer': {
    algorithm_attempt: TRAINING_ACTIVITY_REGISTRY['alg-trainer'].algorithm_attempt.goals,
  },
} as const satisfies TrainingGoalRegistry;

function trainingActivityDefinition(
  source: TrainingEvidenceSource,
  activity: string,
): TrainingActivityDefinition | undefined {
  return (TRAINING_ACTIVITY_REGISTRY[source] as Record<string, TrainingActivityDefinition>)[activity];
}

export function isTrainingSourceActivity(
  source: TrainingEvidenceSource,
  activity: string,
): activity is TrainingEvidenceActivity {
  return trainingActivityDefinition(source, activity) !== undefined;
}

export function isTrainingGoalRegistered(
  source: TrainingEvidenceSource,
  activity: string,
  metricKey: TrainingGoalMetricKey,
  operator: TrainingGoalOperator,
): boolean {
  const definition = trainingActivityDefinition(source, activity);
  const operators = definition?.goals[metricKey];
  return operators !== undefined && (operators as readonly string[]).includes(operator);
}

export const TRAINING_EVIDENCE_FUTURE_TOLERANCE_MS = 5 * 60 * 1_000;

export const TRAINING_EVIDENCE_MAX_BODY_BYTES = 64 * 1024;
export const TRAINING_EVIDENCE_JSON_LIMITS = {
  maxDepth: 8,
  maxNodes: 2_048,
  maxObjectKeys: 128,
  maxTotalKeys: 512,
  maxArrayItems: 256,
  maxKeyLength: 80,
  maxStringLength: 2_000,
  maxTotalStringLength: 32_768,
  maxAssignmentIds: 50,
} as const;

export type TrainingEvidenceValue =
  | string
  | number
  | boolean
  | null
  | TrainingEvidenceValue[]
  | { [key: string]: TrainingEvidenceValue };

/**
 * Immutable evidence emitted by a CubeRoot training tool.
 * Aggregates are deliberately excluded: the API derives them from source data.
 */
interface TrainingEvidenceV1Base {
  schemaVersion: 1;
  sourceEventId: string;
  occurredAt: string;
  durationMs?: number | null;
  metrics: Record<string, TrainingEvidenceValue>;
  payloadVersion: number;
  payload?: Record<string, TrainingEvidenceValue>;
  assignmentIds?: string[];
}

export type TrainingEvidenceV1 = TrainingEvidenceV1Base & {
  [Source in TrainingEvidenceSource]: {
    source: Source;
    activity: TrainingEvidenceActivityForSource<Source>;
  };
}[TrainingEvidenceSource];

export interface TeachingTrainingTemplate {
  id: string;
  organizationId: string;
  name: string;
  description: string;
  status: TrainingTemplateStatus;
  latestVersionNumber: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface TeachingTrainingTemplateVersion {
  id: string;
  organizationId: string;
  templateId: string;
  versionNumber: number;
  title: string;
  instructions: string;
  source: TrainingEvidenceSource;
  activity: TrainingEvidenceActivity;
  toolConfig: TrainingToolConfig;
  publishedAt: string;
}

export interface TeachingTrainingAssignment {
  id: string;
  organizationId: string;
  templateVersionId: string;
  title: string;
  instructions: string;
  status: TrainingAssignmentStatus;
  scheduleKind: TrainingScheduleKind;
  expectedCount: number;
  timezoneSnapshot: string;
  startsAt: string;
  endsAt: string | null;
  publishedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SpeedCoverage = {
  tried: number;
  retry: number;
  next?: string;
  nextMode?: 'plan' | 'turn';
};

interface TeachingTrainingAssignmentTargetBase {
  progress?: { linked: boolean; count: number; completed: boolean; attempts: number; date: string | null };
  speedCoverage?: SpeedCoverage;
  id: string;
  organizationId: string;
  assignmentId: string;
  evidenceCount: string;
  firstEvidenceAt: string | null;
  lastEvidenceAt: string | null;
  latestReviewRevision: number;
  latestReviewStatus: TrainingReviewStatus | null;
}

export type TeachingTrainingAssignmentTarget = TeachingTrainingAssignmentTargetBase & (
  | {
      targetKind: 'group';
      groupId: string;
      sourceGroupId: null;
      studentId: null;
      groupNameSnapshot: string;
      studentDisplayNameSnapshot: null;
      studentExternalRefSnapshot: null;
    }
  | {
      targetKind: 'student';
      groupId: null;
      sourceGroupId: string | null;
      studentId: string;
      groupNameSnapshot: null;
      studentDisplayNameSnapshot: string;
      studentExternalRefSnapshot: string | null;
    }
);

export interface TeachingTrainingAssignmentGoalMetric {
  id: string;
  organizationId: string;
  assignmentId: string;
  metricKey: TrainingGoalMetricKey;
  operator: TrainingGoalOperator;
  targetValue: number;
}

export interface TeachingTrainingTemplateCreateInput {
  name: string;
  description: string;
}

export interface TeachingTrainingTemplateVersionCreateInput {
  title: string;
  instructions: string;
  source: TrainingEvidenceSource;
  activity: TrainingEvidenceActivity;
  toolConfig: TrainingToolConfig;
}

export interface TeachingTrainingAssignmentGoalInput {
  metricKey: TrainingGoalMetricKey;
  operator: TrainingGoalOperator;
  targetValue: number;
}

export type TeachingTrainingAssignmentWriteInput = (
  | { templateVersionId: string; presetSource?: never; smartCubeTask?: never }
  | { presetSource: TrainingEvidenceSource; smartCubeTask?: PlatformTimerTask; templateVersionId?: never }
) & {
  title: string;
  instructions: string;
  scheduleKind: TrainingScheduleKind;
  expectedCount: number;
  startsAt: string;
  endsAt: string | null;
  groupIds: string[];
  studentIds: string[];
  goals: TeachingTrainingAssignmentGoalInput[];
};

export interface TeachingTrainingReviewCreateInput {
  status: TrainingReviewStatus;
  rating: number | null;
  feedback: string;
}

export interface TeachingTrainingAssignmentDetail {
  /** Opaque token for editing or publishing the same draft and roster. */
  draftRevision?: string;
  assignment: TeachingTrainingAssignment;
  templateVersion: TeachingTrainingTemplateVersion;
  goals: TeachingTrainingAssignmentGoalMetric[];
}

// Whitelist the teacher-facing metrics. Do not expose the raw trace or digest.
export type SmartCubeAttempt = { moveCount: number; longestGapMs: number | null };

export function readSmartCubeAttempt(value: unknown): SmartCubeAttempt | null {
  if (!isRecord(value)) return null;
  const { moveCount, longestGapMs, estimatedTime } = value;
  if (typeof moveCount !== 'number' || !Number.isInteger(moveCount) || moveCount < 2 || moveCount > 2000) return null;
  const exact = estimatedTime === false || estimatedTime === undefined;
  return {
    moveCount,
    longestGapMs: exact && typeof longestGapMs === 'number' && Number.isInteger(longestGapMs)
      && longestGapMs >= 0 && longestGapMs <= 86_400_000 ? longestGapMs : null,
  };
}

export interface TeachingTrainingEvidence {
  id: string;
  organizationId: string;
  studentId: string;
  source: TrainingEvidenceSource;
  sourceEventId: string;
  trustLevel: TrainingTrustLevel;
  occurredAt: string;
  timezoneSnapshot: string;
  localDate: string;
  activity: TrainingEvidenceActivity;
  durationMs: number | null;
  resultMs: number | null;
  success: boolean | null;
  speedAttempt?: SpeedAttempt;
  smartCubeAttempt?: SmartCubeAttempt;
  payloadVersion: number;
  createdAt: string;
}

export interface TeachingTrainingSubmissionReview {
  id: string;
  organizationId: string;
  assignmentId: string;
  studentId: string;
  revision: number;
  reviewerUserId: number | null;
  reviewerUserIdSnapshot: number;
  reviewerDisplayNameSnapshot: string;
  reviewerRoleSnapshot: 'owner' | 'admin' | 'teacher' | 'assistant';
  status: TrainingReviewStatus;
  rating: number | null;
  feedback: string;
  createdAt: string;
}

export interface TeachingDailyTrainingRollup {
  organizationId: string;
  studentId: string;
  localDate: string;
  source: TrainingEvidenceSource;
  activity: TrainingEvidenceActivity;
  trustLevel: TrainingTrustLevel;
  evidenceCount: string;
  durationMs: string;
  successCount: string;
  updatedAt: string;
}

export interface TeachingOperationsOverview {
  range: {
    fromDate: string;
    throughDate: string;
    timezone: string;
    days: 30;
  };
  sessions: {
    scheduled: number;
    inProgress: number;
    completed: number;
    cancelled: number;
    total: number;
  };
  attendance: {
    expected: number;
    present: number;
    late: number;
    absent: number;
    excused: number;
    total: number;
  };
  creditConsumption: Array<{
    creditUnit: TeachingCreditUnit;
    creditType: string;
    amount: string;
  }>;
  packages: {
    active: number;
    lowBalance: number;
    expiringSoon: number;
  };
  training: {
    assignments: number;
    studentTargets: number;
    targetsWithEvidence: number;
  };
  teacherLoad: Array<{
    displayName: string;
    sessionCount: number;
    completedSessionCount: number;
  }>;
}

export const TEACHING_AUDIT_OUTCOMES = ['succeeded', 'denied', 'failed'] as const;

export type TeachingAuditOutcome = (typeof TEACHING_AUDIT_OUTCOMES)[number];

export interface TeachingAuditEvent {
  id: string;
  actorDisplayName: string;
  actorRole: TeachingOrganizationRole | null;
  action: string;
  entityType: string;
  entityId: string | null;
  outcome: TeachingAuditOutcome;
  requestId: string | null;
  createdAt: string;
}

export type TeachingJsonValue =
  | string
  | number
  | boolean
  | null
  | TeachingJsonValue[]
  | { [key: string]: TeachingJsonValue };

export interface TeachingCreditLedgerEntry {
  id: string;
  studentId: string;
  entryType: TeachingCreditLedgerEntryType;
  delta: number;
  attendanceId: string | null;
  sessionId: string | null;
  sourceSystem: string | null;
  sourceRef: string | null;
  sourceLineRef: string | null;
  reversalOfLedgerId: string | null;
  reversedByLedgerId: string | null;
  reason: string;
  actorRole: string;
  actorDisplayName: string;
  metadata: TeachingJsonValue;
  createdAt: string;
}

export interface TeachingCreditAdjustment {
  ledgerEntry: TeachingCreditLedgerEntry;
  student: {
    id: string;
    displayName: string;
  };
  studentPackage: {
    id: string;
    productCode: string;
    productName: string;
    creditUnit: TeachingCreditUnit;
    creditType: string;
  };
}

export interface TeachingAttendanceActorSnapshot {
  userId: string;
  displayName: string;
  role: TeachingAttendanceActorRole;
  relationship: string | null;
}

export interface TeachingLeaveRequest {
  id: string;
  organizationId: string;
  sessionId: string;
  attendanceId: string;
  studentId: string;
  status: TeachingLeaveRequestStatus;
  reason: string;
  decisionReason: string | null;
  requestedBy: TeachingAttendanceActorSnapshot;
  decidedBy: TeachingAttendanceActorSnapshot | null;
  decidedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TeachingMakeupAttempt {
  id: string;
  organizationId: string;
  sourceSessionId: string;
  sourceAttendanceId: string;
  targetSessionId: string;
  targetAttendanceId: string;
  studentId: string;
  studentPackageId: string | null;
  creditCost: number;
  status: TeachingMakeupAttemptStatus;
  reason: string;
  createdBy: TeachingAttendanceActorSnapshot;
  resolvedBy: TeachingAttendanceActorSnapshot | null;
  resolutionReason: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TeachingMakeupCandidate {
  sessionId: string;
  title: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  teachers: Array<{
    userId: string;
    displayName: string;
    role: 'teacher' | 'assistant';
  }>;
  attendanceId: string | null;
}

export interface TeachingLearnerSessionSummary {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  status: TeachingSessionStatus;
  teachers: Array<{
    displayName: string;
    role: 'teacher' | 'assistant';
  }>;
  attendance: {
    id: string;
    status: TeachingAttendanceStatus;
    creditCost: number;
    updatedAt: string;
  };
  activeLeaveRequest: TeachingLeaveRequest | null;
}

export const TEACHING_WEEKLY_REPORT_STATUSES = ['draft', 'published'] as const;
export type TeachingWeeklyReportStatus = (typeof TEACHING_WEEKLY_REPORT_STATUSES)[number];
export const TEACHING_WEEKLY_REPORT_VISIBILITIES = [
  'staff_only',
  'student',
  'student_and_guardians',
] as const;
export type TeachingWeeklyReportVisibility = (typeof TEACHING_WEEKLY_REPORT_VISIBILITIES)[number];

export interface TeachingWeeklyReportAttendanceAggregate {
  sessionCount: number;
  completedSessionCount: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  excusedCount: number;
}

export interface TeachingWeeklyReportCreditsAggregate {
  ledgerEntryCount: number;
  consumedCredits: string;
  creditedCredits: string;
  netCreditDelta: string;
}

export interface TeachingWeeklyReportTrainingDimension {
  source: TrainingEvidenceSource;
  activity: TrainingEvidenceActivity;
  trustLevel: TrainingTrustLevel;
  evidenceCount: string;
  durationMs: string;
  successCount: string;
}

export interface TeachingWeeklyReportTrainingAggregate {
  activeDayCount: number;
  evidenceCount: string;
  durationMs: string;
  successCount: string;
  dimensions: TeachingWeeklyReportTrainingDimension[];
}

export interface TeachingWeeklyReportAssignmentItem {
  assignmentId: string;
  title: string;
  status: TrainingAssignmentStatus;
  scheduleKind: TrainingScheduleKind;
  expectedCount: number;
  evidenceCount: string;
  latestReviewRevision: number;
  latestReviewStatus: TrainingReviewStatus | null;
  startsAt: string;
  endsAt: string | null;
}

export interface TeachingWeeklyReportAssignmentsAggregate {
  assignmentCount: number;
  assignments: TeachingWeeklyReportAssignmentItem[];
}

export interface TeachingWeeklyReportLessonFeedbackItem {
  feedbackId: string;
  sessionId: string;
  revision: number;
  visibility: TeachingFeedbackVisibility;
  summary: string;
  strengths: string | null;
  challenges: string | null;
  nextGoals: string | null;
  publishedAt: string | null;
  createdAt: string;
}

export interface TeachingWeeklyReportLessonFeedbackAggregate {
  feedbackCount: number;
  feedback: TeachingWeeklyReportLessonFeedbackItem[];
}

export interface TeachingWeeklyReportAggregate {
  attendance: TeachingWeeklyReportAttendanceAggregate;
  credits: TeachingWeeklyReportCreditsAggregate;
  training: TeachingWeeklyReportTrainingAggregate;
  assignments: TeachingWeeklyReportAssignmentsAggregate;
  lessonFeedback: TeachingWeeklyReportLessonFeedbackAggregate;
}

export interface TeachingWeeklyReportSummary {
  id: string;
  organizationId: string;
  studentId: string;
  studentDisplayNameSnapshot: string;
  studentExternalRefSnapshot: string | null;
  weekStart: string;
  weekEnd: string;
  timezoneSnapshot: string;
  revision: number;
  status: TeachingWeeklyReportStatus;
  visibility: TeachingWeeklyReportVisibility;
  teacherSummary: string;
  nextWeekPlan: string;
  generatedByUserId: number | null;
  generatedByUserIdSnapshot: number;
  generatedByDisplayNameSnapshot: string;
  generatedByRoleSnapshot: 'owner' | 'admin' | 'teacher' | 'assistant';
  generatedAt: string;
  publishedByUserId: number | null;
  publishedByUserIdSnapshot: number | null;
  publishedByDisplayNameSnapshot: string | null;
  publishedByRoleSnapshot: 'owner' | 'admin' | 'teacher' | 'assistant' | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TeachingWeeklyReport extends TeachingWeeklyReportSummary {
  aggregate: TeachingWeeklyReportAggregate;
}

export interface GenerateTeachingWeeklyReportInput {
  studentId: string;
  weekStart: string;
}

export interface PublishTeachingWeeklyReportInput {
  teacherSummary: string;
  nextWeekPlan: string;
  visibility: TeachingWeeklyReportVisibility;
}

export type TeachingStudentAccountBindingInviteStatus = 'pending' | 'expired' | 'revoked' | 'consumed';

export interface TeachingStudentAccountBindingInvite {
  targetUserId?: number;
  id: string;
  organizationId: string;
  studentId: string;
  status: TeachingStudentAccountBindingInviteStatus;
  expiresAt: string;
  expiredAt: string | null;
  consumedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface TeachingStudentAccountBindingInviteCreated {
  invite: TeachingStudentAccountBindingInvite;
  token: string;
}

export interface TeachingStudentAccountBindingInviteCurrent {
  invite: TeachingStudentAccountBindingInvite | null;
}

export interface TeachingStudentAccountBindingInviteRevoked {
  invite: TeachingStudentAccountBindingInvite;
}

export interface TeachingStudentAccountBindingConsumed {
  invite: Pick<
    TeachingStudentAccountBindingInvite,
    'id' | 'status' | 'expiresAt' | 'consumedAt' | 'createdAt'
  >;
  student: {
    id: string;
    organizationName: string;
    displayName: string;
    accountLinkedAt: string;
  };
}

export interface TeachingStudentAccountBindingPreview {
  organizationName: string;
  studentDisplayName: string;
  expiresAt: string;
}

export type TeachingGuardianAccountBindingInviteStatus = TeachingStudentAccountBindingInviteStatus;

export interface TeachingGuardianAccountBindingInvite {
  id: string;
  organizationId: string;
  guardianLinkId: string;
  status: TeachingGuardianAccountBindingInviteStatus;
  expiresAt: string;
  expiredAt: string | null;
  consumedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface TeachingGuardianAccountBindingInviteCreated {
  invite: TeachingGuardianAccountBindingInvite;
  token: string;
}

export interface TeachingGuardianAccountBindingInviteCurrent {
  invite: TeachingGuardianAccountBindingInvite | null;
}

export interface TeachingGuardianAccountBindingInviteRevoked {
  invite: TeachingGuardianAccountBindingInvite;
}

export interface TeachingGuardianAccountBindingPreview {
  organizationName: string;
  studentDisplayName: string;
  relationship: string;
  expiresAt: string;
}

export interface TeachingGuardianAccountBindingConsumed {
  invite: Pick<
    TeachingGuardianAccountBindingInvite,
    'id' | 'status' | 'expiresAt' | 'consumedAt' | 'createdAt'
  >;
  guardian: {
    guardianLinkId: string;
    studentId: string;
    organizationName: string;
    studentDisplayName: string;
    relationship: string;
    accountLinkedAt: string;
  };
}

export type TeachingLearningRelationship =
  | { kind: 'student' }
  | { kind: 'guardian'; guardianLinkId: string; relationship: string };

export interface TeachingLearningContext {
  organization: { slug: string; name: string };
  student: { id: string; displayName: string };
  relationships: TeachingLearningRelationship[];
}

export const TEACHING_CONVERSATION_ACTOR_ROLES = [
  'owner',
  'admin',
  'teacher',
  'assistant',
  'student',
  'guardian',
] as const;

export type TeachingConversationActorRole = (typeof TEACHING_CONVERSATION_ACTOR_ROLES)[number];

export interface TeachingConversationActorSnapshot {
  displayName: string;
  role: TeachingConversationActorRole;
  relationship: string | null;
}

export interface TeachingConversationSummary {
  id: string;
  organization: { slug: string; name: string };
  student: { id: string; displayName: string };
  subject: string;
  lastMessageSequence: number;
  lastMessageAt: string;
  createdAt: string;
  createdBy: TeachingConversationActorSnapshot;
  lastReadSequence: number;
  unreadCount: number;
}

export interface TeachingConversationMessage {
  id: string;
  conversationId: string;
  sequence: number;
  body: string;
  author: TeachingConversationActorSnapshot;
  createdAt: string;
}

export interface CreateTeachingConversationInput {
  subject: string;
  body: string;
}

export interface ReplyTeachingConversationInput {
  body: string;
}

export interface MarkTeachingConversationReadInput {
  lastReadSequence: number;
}

export interface MarkTeachingConversationReadResult {
  conversationId: string;
  lastReadSequence: number;
}

export interface TeachingConversationListResponse {
  conversations: TeachingConversationSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateTeachingConversationResponse {
  conversation: TeachingConversationSummary;
  message: TeachingConversationMessage;
}

export interface TeachingConversationDetailResponse {
  conversation: TeachingConversationSummary;
}

export interface TeachingConversationMessagesResponse {
  messages: TeachingConversationMessage[];
  afterSequence: number;
  nextAfterSequence: number;
  hasMore: boolean;
}

export interface ReplyTeachingConversationResponse {
  message: TeachingConversationMessage;
  conversation: Pick<
    TeachingConversationSummary,
    'id' | 'lastMessageSequence' | 'lastMessageAt' | 'lastReadSequence' | 'unreadCount'
  >;
}

export interface MarkTeachingConversationReadResponse {
  read: MarkTeachingConversationReadResult;
}

export interface TeachingLearnerLessonFeedback {
  id: string;
  sessionId: string;
  studentId: string;
  revision: number;
  visibility: Exclude<TeachingFeedbackVisibility, 'staff_only'>;
  summary: string;
  strengths: string | null;
  challenges: string | null;
  nextGoals: string | null;
  studentDisplayNameSnapshot: string;
  attendanceStatusSnapshot: TeachingAttendanceStatus;
  authorUserId: number | null;
  authorDisplayNameSnapshot: string;
  authorRoleSnapshot: 'owner' | 'admin' | 'teacher' | 'assistant';
  publishedAt: string;
  createdAt: string;
}

export type TeachingLearnerWeeklyReportAggregate = Omit<TeachingWeeklyReportAggregate, 'lessonFeedback'> & {
  lessonFeedback: TeachingWeeklyReportLessonFeedbackAggregate;
};

export interface TeachingLearnerWeeklyReport {
  id: string;
  studentId: string;
  studentDisplayNameSnapshot: string;
  weekStart: string;
  weekEnd: string;
  timezoneSnapshot: string;
  revision: number;
  status: 'published';
  visibility: Exclude<TeachingWeeklyReportVisibility, 'staff_only'>;
  teacherSummary: string;
  nextWeekPlan: string;
  publishedByDisplayNameSnapshot: string;
  publishedByRoleSnapshot: 'owner' | 'admin' | 'teacher' | 'assistant';
  publishedAt: string;
  aggregate?: TeachingLearnerWeeklyReportAggregate;
}

export interface TeachingSelfTrainingAssignment {
  /** Only the latest feedback written for this student on a speed lesson. */
  speedFeedback?: string;
  assignment: TeachingTrainingAssignment;
  target: Extract<TeachingTrainingAssignmentTarget, { targetKind: 'student' }>;
  template: Pick<TeachingTrainingTemplate, 'id' | 'name'>;
  templateVersion: TeachingTrainingTemplateVersion;
  goals: TeachingTrainingAssignmentGoalMetric[];
}

export type TeachingSelfTrainingEvidenceReceipt = Pick<
  TeachingTrainingEvidence,
  | 'id'
  | 'source'
  | 'sourceEventId'
  | 'trustLevel'
  | 'occurredAt'
  | 'localDate'
  | 'durationMs'
  | 'resultMs'
  | 'success'
  | 'createdAt'
>;

export interface TeachingSelfTrainingEvidenceResult {
  evidence: TeachingSelfTrainingEvidenceReceipt;
  assignmentIds: string[];
  replayed: boolean;
}

export class TrainingEvidenceValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TrainingEvidenceValidationError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireString(record: Record<string, unknown>, key: string, maxLength: number): string {
  const value = record[key];
  if (typeof value !== 'string') {
    throw new TrainingEvidenceValidationError(`${key} must be a non-empty string up to ${maxLength} characters`);
  }
  const canonical = value.trim();
  if (canonical.length === 0 || canonical.length > maxLength) {
    throw new TrainingEvidenceValidationError(`${key} must be a non-empty string up to ${maxLength} characters`);
  }
  return canonical;
}

const TRAINING_EVIDENCE_RESERVED_NESTED_KEYS = new Set([
  'organizationid',
  'organizationslug',
  'studentid',
  'actorid',
  'actoruserid',
  'accountuserid',
  'submittedby',
  'submittedbyuserid',
  'trustlevel',
]);

function isReservedTrainingEvidenceKey(key: string): boolean {
  return TRAINING_EVIDENCE_RESERVED_NESTED_KEYS.has(key.toLowerCase().replace(/[_-]/g, ''));
}

function parseStrictOffsetDateTime(value: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|([+-])(\d{2}):(\d{2}))$/.exec(value);
  if (!match) throw new TrainingEvidenceValidationError('occurredAt must be an ISO date-time with an explicit offset');

  const [, yearText, monthText, dayText, hourText, minuteText, secondText, fraction = '', zone, sign, offsetHourText, offsetMinuteText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const millisecond = Number(fraction.padEnd(3, '0'));
  const offsetHour = zone === 'Z' ? 0 : Number(offsetHourText);
  const offsetMinute = zone === 'Z' ? 0 : Number(offsetMinuteText);
  if (year < 1970 || year > 9999 || month < 1 || month > 12 || day < 1
      || hour > 23 || minute > 59 || second > 59
      || offsetHour > 14 || offsetMinute > 59 || (offsetHour === 14 && offsetMinute !== 0)) {
    throw new TrainingEvidenceValidationError('occurredAt contains an invalid calendar or offset value');
  }

  const localEpoch = Date.UTC(year, month - 1, day, hour, minute, second, millisecond);
  const localRoundTrip = new Date(localEpoch);
  if (localRoundTrip.getUTCFullYear() !== year
      || localRoundTrip.getUTCMonth() !== month - 1
      || localRoundTrip.getUTCDate() !== day
      || localRoundTrip.getUTCHours() !== hour
      || localRoundTrip.getUTCMinutes() !== minute
      || localRoundTrip.getUTCSeconds() !== second
      || localRoundTrip.getUTCMilliseconds() !== millisecond) {
    throw new TrainingEvidenceValidationError('occurredAt contains an invalid calendar value');
  }

  const offsetMinutes = zone === 'Z' ? 0 : (offsetHour * 60 + offsetMinute) * (sign === '+' ? 1 : -1);
  const epoch = localEpoch - offsetMinutes * 60_000;
  if (!Number.isFinite(epoch) || epoch < Date.UTC(1970, 0, 1)) {
    throw new TrainingEvidenceValidationError('occurredAt must resolve to an instant from 1970 onward');
  }
  return epoch;
}

interface TrainingEvidenceJsonBudget {
  nodes: number;
  keys: number;
  stringLength: number;
  seen: WeakSet<object>;
}

function isTrainingEvidenceValue(
  value: unknown,
  depth: number,
  budget: TrainingEvidenceJsonBudget,
): value is TrainingEvidenceValue {
  budget.nodes += 1;
  if (budget.nodes > TRAINING_EVIDENCE_JSON_LIMITS.maxNodes) return false;
  if (value === null || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER;
  if (typeof value === 'string') {
    budget.stringLength += value.length;
    return value.length <= TRAINING_EVIDENCE_JSON_LIMITS.maxStringLength
      && budget.stringLength <= TRAINING_EVIDENCE_JSON_LIMITS.maxTotalStringLength;
  }
  if (depth >= TRAINING_EVIDENCE_JSON_LIMITS.maxDepth || typeof value !== 'object') return false;
  if (budget.seen.has(value)) return false;
  budget.seen.add(value);
  let valid: boolean;
  if (Array.isArray(value)) {
    valid = value.length <= TRAINING_EVIDENCE_JSON_LIMITS.maxArrayItems
      && value.every((item) => isTrainingEvidenceValue(item, depth + 1, budget));
  } else {
    const entries = Object.entries(value);
    budget.keys += entries.length;
    valid = entries.length <= TRAINING_EVIDENCE_JSON_LIMITS.maxObjectKeys
      && budget.keys <= TRAINING_EVIDENCE_JSON_LIMITS.maxTotalKeys
      && entries.every(([key, item]) => key.length > 0
        && key.length <= TRAINING_EVIDENCE_JSON_LIMITS.maxKeyLength
        && !isReservedTrainingEvidenceKey(key)
        && isTrainingEvidenceValue(item, depth + 1, budget));
  }
  budget.seen.delete(value);
  return valid;
}

function requireEvidenceRecord(record: Record<string, unknown>, key: string): Record<string, TrainingEvidenceValue> {
  const value = record[key];
  const budget: TrainingEvidenceJsonBudget = { nodes: 0, keys: 0, stringLength: 0, seen: new WeakSet() };
  if (!isRecord(value) || !isTrainingEvidenceValue(value, 0, budget)) {
    throw new TrainingEvidenceValidationError(`${key} exceeds the bounded JSON limits or contains an invalid value`);
  }
  return value as Record<string, TrainingEvidenceValue>;
}

export function parseTrainingToolConfigForActivity(
  source: TrainingEvidenceSource,
  activity: string,
  value: unknown,
): TrainingToolConfig {
  const definition = trainingActivityDefinition(source, activity);
  if (!definition) {
    throw new TrainingEvidenceValidationError(`activity is not registered for ${source}`);
  }
  if (source === 'timer' && activity === 'solve' && isRecord(value) && value.schemaVersion === 1
      && Object.keys(value).length === 2 && isTeachingSmartTask(value.smartCubeTask)) {
    return { schemaVersion: 1, smartCubeTask: value.smartCubeTask };
  }
  if (source === 'predict' && activity === 'prediction' && isRecord(value)
      && value.schemaVersion === 1 && isSpeedTrack(value.speedTrack)) {
    const { speedTrack, speedMode, questionIds } = value;
    const ids = SPEED_QUESTION_IDS[speedTrack];
    if (Object.keys(value).some(k => !['schemaVersion', 'speedTrack', 'speedMode', 'questionIds'].includes(k))
        || (speedMode !== undefined && speedMode !== 'plan' && speedMode !== 'turn')
        || (questionIds !== undefined && (!Array.isArray(questionIds) || !questionIds.length
          || questionIds.length > ids.length || new Set(questionIds).size !== questionIds.length
          || questionIds.some(id => typeof id !== 'string' || !ids.includes(id))))) {
      throw new TrainingEvidenceValidationError('invalid classroom assignment');
    }
    return { schemaVersion: 1, speedTrack, ...(speedMode ? { speedMode } : {}),
      ...(questionIds ? { questionIds: ids.filter(id => questionIds.includes(id)) } : {}) };
  }
  if (!isRecord(value)
      || Object.keys(value).length !== 1
      || value.schemaVersion !== definition.toolConfig.schemaVersion) {
    throw new TrainingEvidenceValidationError(
      'toolConfig must contain only the registered schemaVersion for the selected source and activity',
    );
  }
  return { schemaVersion: definition.toolConfig.schemaVersion };
}

function requireAssignmentIds(value: unknown): string[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > TRAINING_EVIDENCE_JSON_LIMITS.maxAssignmentIds) {
    throw new TrainingEvidenceValidationError(
      `assignmentIds must be an array with at most ${TRAINING_EVIDENCE_JSON_LIMITS.maxAssignmentIds} items`,
    );
  }
  const ids = value.map((item) => {
    const canonical = typeof item === 'string' ? item.trim() : '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(canonical)) {
      throw new TrainingEvidenceValidationError('assignmentIds must contain UUIDs');
    }
    return canonical.toLowerCase();
  });
  return [...new Set(ids)].sort();
}

function validateEvidenceMetricRegistry(
  source: TrainingEvidenceSource,
  activity: TrainingEvidenceActivity,
  metrics: Record<string, TrainingEvidenceValue>,
): void {
  const definition = trainingActivityDefinition(source, activity);
  if (!definition) throw new TrainingEvidenceValidationError(`activity is not registered for ${source}`);
  const allowed = new Set<string>(definition.metrics);
  for (const key of Object.keys(metrics)) {
    if (!allowed.has(key)) throw new TrainingEvidenceValidationError(`metrics.${key} is not registered for ${source}/${activity}`);
  }
  if (typeof metrics.success !== 'boolean') {
    throw new TrainingEvidenceValidationError('metrics.success must be a boolean');
  }
  if ('resultMs' in metrics && metrics.resultMs !== null
      && (!Number.isSafeInteger(metrics.resultMs) || (metrics.resultMs as number) < 0
        || (metrics.resultMs as number) > 86_400_000)) {
    throw new TrainingEvidenceValidationError('metrics.resultMs must be an integer from 0 to 86400000 or null');
  }
  if (source === 'timer' && metrics.success && metrics.resultMs == null) {
    throw new TrainingEvidenceValidationError('successful timer evidence requires metrics.resultMs');
  }
}

export function parseTrainingEvidenceV1(value: unknown): TrainingEvidenceV1 {
  if (!isRecord(value)) throw new TrainingEvidenceValidationError('evidence must be an object');
  const allowedKeys = new Set([
    'schemaVersion', 'source', 'sourceEventId', 'occurredAt', 'activity', 'durationMs',
    'metrics', 'payloadVersion', 'payload', 'assignmentIds',
  ]);
  for (const key of Object.keys(value)) {
    if (!allowedKeys.has(key)) throw new TrainingEvidenceValidationError(`${key} is not accepted in client evidence`);
  }
  if (value.schemaVersion !== 1) throw new TrainingEvidenceValidationError('schemaVersion must be 1');
  if (!isTrainingEvidenceSource(value.source)) {
    throw new TrainingEvidenceValidationError('source is not supported');
  }

  const source = value.source as TrainingEvidenceSource;
  const activity = requireString(value, 'activity', 100) as TrainingEvidenceActivity;
  if (!trainingActivityDefinition(source, activity)) {
    throw new TrainingEvidenceValidationError(`activity is not registered for ${source}`);
  }

  const occurredAt = requireString(value, 'occurredAt', 40);
  const occurredAtEpoch = parseStrictOffsetDateTime(occurredAt);
  if (!Number.isSafeInteger(value.payloadVersion) || (value.payloadVersion as number) < 1
      || (value.payloadVersion as number) > 100) {
    throw new TrainingEvidenceValidationError('payloadVersion must be an integer from 1 to 100');
  }
  if (value.durationMs != null && (!Number.isSafeInteger(value.durationMs) || (value.durationMs as number) < 0
      || (value.durationMs as number) > 86_400_000)) {
    throw new TrainingEvidenceValidationError('durationMs must be an integer from 0 to 86400000 or null');
  }

  const metrics = requireEvidenceRecord(value, 'metrics');
  validateEvidenceMetricRegistry(source, activity, metrics);
  let payload = value.payload === undefined ? undefined : requireEvidenceRecord(value, 'payload');
  if (payload && 'speedTrack' in payload) {
    const attempt = readSpeedAttempt(payload);
    if (source !== 'predict' || activity !== 'prediction' || !attempt
        || (attempt.moveTimes && (typeof value.durationMs !== 'number' || attempt.moveTimes[attempt.moveTimes.length - 1] > value.durationMs))
        || metrics.success !== (attempt.correct && !attempt.hinted)) {
      throw new TrainingEvidenceValidationError('invalid classroom attempt');
    }
    payload = attempt;
  }

  return {
    schemaVersion: 1,
    source,
    sourceEventId: requireString(value, 'sourceEventId', 200),
    occurredAt: new Date(occurredAtEpoch).toISOString(),
    activity,
    durationMs: value.durationMs as number | null | undefined,
    metrics,
    payloadVersion: value.payloadVersion as number,
    payload,
    assignmentIds: requireAssignmentIds(value.assignmentIds),
  } as TrainingEvidenceV1;
}

export const TEACHING_ERROR_CODES = [
  'UNAUTHENTICATED',
  'INVALID_PLATFORM_ASSERTION',
  'ORGANIZATION_NOT_FOUND',
  'ORGANIZATION_ACCESS_DENIED',
  'ORGANIZATION_SUSPENDED',
  'MEMBER_INACTIVE',
  'PERMISSION_DENIED',
  'RESOURCE_NOT_FOUND',
  'RESOURCE_ORGANIZATION_MISMATCH',
  'INVALID_INPUT',
  'RATE_LIMITED',
  'CONFLICT',
  'IDEMPOTENCY_KEY_REQUIRED',
  'IDEMPOTENCY_CONFLICT',
  'EVIDENCE_DUPLICATE',
  'EVIDENCE_INVALID',
  'ASSIGNMENT_CLOSED',
  'INTERNAL_ERROR',
] as const;

export type TeachingErrorCode = (typeof TEACHING_ERROR_CODES)[number];

export interface TeachingApiErrorBody {
  error: {
    code: TeachingErrorCode;
    message: string;
    requestId?: string;
  };
}

export const TEACHING_PLATFORM_ASSERTION_HEADER = 'X-CubeRoot-Platform-Assertion';
export const TEACHING_PLATFORM_ASSERTION_ISSUER = 'cuberoot-platform';
export const TEACHING_PLATFORM_ASSERTION_AUDIENCE = 'cuberoot-teaching-api';
export const TEACHING_PLATFORM_ASSERTION_MAX_AGE_SECONDS = 90;

/** Server-to-server proof emitted by the migrated teaching platform. */
export interface TeachingPlatformAssertionV1 {
  v: 1;
  iss: typeof TEACHING_PLATFORM_ASSERTION_ISSUER;
  aud: typeof TEACHING_PLATFORM_ASSERTION_AUDIENCE;
  sub: string;
  phone: string;
  name: string;
  method: string;
  path: string;
  bodySha256: string;
  idempotencyKey: string | null;
  iat: number;
  exp: number;
  jti: string;
}

// Enterprise verification is independent of tenant membership and brand authorization.
export type EnterpriseVerificationStatus = 'awaiting_transfer' | 'pending_review' | 'verified' | 'rejected' | 'expired' | 'revoked';
export interface EnterpriseBankRecipient {
  enabled: boolean;
  accountName: string;
  bankName: string;
  accountNumber: string;
  refundNotice: string;
}
export interface EnterpriseVerificationDraft {
  legalName: string;
  creditCode: string;
  representative: string;
  contactName: string;
  contactPhone: string;
  payerAccount: string;
  payerBank: string;
  licenseDataUrl: string;
  declaration: true;
}
export interface EnterpriseVerificationApplication {
  id: string;
  organizationId: string;
  organizationSlug: string;
  legalName: string;
  creditCode: string;
  status: EnterpriseVerificationStatus;
  amountMinor: number;
  transferReference: string;
  expiresAt: string;
  createdAt: string;
  reviewNote: string | null;
  refundedAt: string | null;
  receivedAt: string | null;
  recipient?: EnterpriseBankRecipient;
}
export interface EnterpriseVerificationState {
  available: boolean;
  ocrEnabled: boolean;
  application: EnterpriseVerificationApplication | null;
}
export interface EnterpriseVerificationReviewDetails extends EnterpriseVerificationDraft {
  recipient: EnterpriseBankRecipient;
  receipt?: EnterpriseBankReceipt;
  refundReference?: string;
  reviewEvidence?: { decision: string; note: string; registryChecked: boolean; licenseChecked: boolean; authorizationChecked: boolean };
}
export interface EnterpriseBankReceipt {
  transactionId: string;
  payerName: string;
  payerAccount: string;
  amountMinor: number;
  reference: string;
  receivedAt: string;
}
export interface EnterpriseVerificationReview {
  decision: 'verify' | 'reject';
  note: string;
  registryChecked: boolean;
  licenseChecked: boolean;
  authorizationChecked: boolean;
  receipt?: EnterpriseBankReceipt;
}
