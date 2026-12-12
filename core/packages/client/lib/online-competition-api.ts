import type { CompetitionDnfReason, NetBattleCredentials } from '@cuberoot/shared/timer';
import { optionalSessionGet, sessionFetch } from '@/lib/session-fetch';
import type { WCA_TIMED_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import { authHeaders, handleApi } from './admin-api';
import { apiUrl, competitionApiUrl } from './api-base';

export type CompetitionDevice = 'ordinary' | 'smart';
export type CompetitionDraftProject = (typeof WCA_TIMED_EVENT_ORDER)[number];
export interface CompetitionSetup {
  format: 'advancement' | 'average';
  device: CompetitionDevice;
  capacity: number;
  project?: CompetitionDraftProject | null;
  feeMinor?: number | null;
}
export type CompetitionMode = 'self_service' | 'supervised' | 'offline';
export type CompetitionReviewStatus = 'draft' | 'pending_approval' | 'rejected' | 'approved';
export type CompetitionRefundTemplate = 'before_24h' | 'before_start' | 'custom';
export type CompetitionVenue = { city: string; address: string; contact: string; checkinGuide: string };
export type CompetitionDraftSession = {
  startsAt: string; endsAt: string; capacity: number; supervisorUserId: number | null; assistanceRequested: boolean;
};
export type CompetitionSettlementTerms = { commissionBps: number; settlementDays: number; settlementAnchor: 'ended' | 'finalized' };
export interface CompetitionDraftSettings {
  baseFeeMinor: number;
  format: CompetitionSetup['format'];
  supervisionMode: CompetitionMode;
  projects: Array<{ project: string; device: CompetitionDevice; amountMinor: number; capacity: number }>;
  sessions?: CompetitionDraftSession[];
  offlineVenue?: CompetitionVenue;
  refundTemplate: CompetitionRefundTemplate;
  refundPolicy: string;
  recordingPolicy: string;
  titleZh: string;
  titleEn: string;
  registrationOpensAt: string;
  registrationClosesAt: string;
  startsAt: string;
  endsAt: string;
}
export interface CompetitionProject {
  id: string;
  project: string;
  device: CompetitionDevice;
  amountMinor: number;
  currency: string;
  capacity: number;
  available?: number;
}
export interface CompetitionSession {
  id: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  available: number;
  supervisorUserId: number | null;
  assistanceRequested: boolean;
  staffed: boolean;
  kind?: CompetitionMode;
}
export interface OnlineCompetitionSummary {
  baseFeeMinor?: number;
  hasChief?: boolean;
  hasResults?: boolean;
  supervisorPool?: boolean;
  isTest?: boolean;
  id: string;
  slug: string;
  titleZh: string;
  titleEn: string;
  status: string;
  startsAt: string;
  endsAt: string;
  autoFinish?: boolean;
  finishedAt?: string | null;
  registrationOpensAt: string;
  registrationClosesAt: string;
  organizationId: string;
  organizationName: string;
  projects: CompetitionProject[];
  setup?: CompetitionSetup | null;
  format?: CompetitionSetup['format'];
  supervisionMode?: CompetitionMode;
  reviewStatus?: CompetitionReviewStatus;
  submittedAt?: string | null;
  finalizedAt?: string | null;
}
export interface OnlineCompetition extends OnlineCompetitionSummary {
  canReviewIntegrity?: boolean;
  organizationSlug: string;
  commissionBps: number | null;
  settlementDays: number | null;
  settlementAnchor: 'finalized' | 'ended' | null;
  refundPolicy: string;
  recordingPolicy: string;
  refundTemplate?: CompetitionRefundTemplate;
  offlineVenue?: CompetitionVenue | null;
  reviewNote?: string;
  sessions: CompetitionSession[];
  isEntrant?: boolean;
  canManage?: boolean;
  canCleanupSoloTest?: boolean;
  canSupervise?: boolean;
  canPublish?: boolean;
  finalizedAt?: string | null;
}
export type CompetitionDuelStatus = 'not_checked_in' | 'checked_in' | 'waiting_opponent' | 'match_ready' | 'in_progress' | 'eliminated' | 'champion' | 'runner_up';

export interface CompetitionRegistration {
  orderTotalMinor?: number | null;
  chargedBaseFeeMinor?: number | null;
  canWithdraw?: boolean;
  pooledSeat?: boolean;
  assignedToMe?: boolean;
  sessionStartsAt?: string;
  sessionEndsAt?: string;
  id: string;
  userId: number | null;
  displayName: string;
  createdAt?: string;
  countryCode?: string | null;
  wcaId?: string | null;
  project: string;
  device: CompetitionDevice;
  sessionId: string;
  sessionKind?: CompetitionMode;
  orderId: string;
  status: string;
  checkedInAt?: string | null;
  canCheckIn: boolean;
  canRecordResult: boolean;
  canJoinVideo?: boolean;
  duelStatus?: CompetitionDuelStatus | null;
  duelReady?: boolean;
  matchId?: string | null;
  matchStatus?: CompetitionBracketMatch['status'] | null;
  bracketSide?: CompetitionBracketMatch['side'] | null;
  roundNumber?: number | null;
  gameNumber?: number | null;
  opponentName?: string | null;
  resultRecordedAt: string | null;
  attemptNumber?: number | null;
  reservationExpiresAt?: string | null;
  attempts?: CompetitionResult['attempts'] | null;
  reviewRequired?: boolean;
  reviewAttempts?: Array<CompetitionAttemptResult & { attemptNumber: number }>;
}

export interface MyCompetitionEntry {
  format?: CompetitionSetup['format'];
  isTest?: boolean;
  registrationId: string;
  competitionId: string;
  titleZh: string;
  titleEn: string;
  status: string;
  project?: string | null;
  device: CompetitionDevice | null;
  orderId: string;
  sessionStartsAt: string;
  sessionKind?: CompetitionMode;
  reservationExpiresAt?: string | null;
  action: 'pay' | 'results' | 'enter' | 'enter_bracket' | 'check_in' | 'upcoming' | 'details';
}

interface CompetitionHostTotals {
  registered: number;
  netCollectedMinor: string;
  refundedMinor: string;
  organizerAmountMinor: string | null;
}

export interface CompetitionHostOverview {
  currency: 'CNY';
  competitionCount: number;
  totals: CompetitionHostTotals;
  competitions: Array<CompetitionHostTotals & {
    id: string;
    titleZh: string;
    titleEn: string;
    organizationName: string;
    status?: string;
  }>;
}

export interface CompetitionAttempt {
  attemptNumber: number;
  scramble: string;
  issuedAt: string;
  centiseconds: number | null;
  penalty: 'none' | '+2' | 'DNF' | 'DNS' | null;
  recordedAt: string | null;
  reviewRequired?: boolean;
  synchronized?: boolean;
  telemetry?: { status: 'started' | 'device_reported'; moveCount?: number } | null;
}
export type CompetitionAttemptResult = { centiseconds: number | null; penalty: 'none' | '+2' | 'DNF' | 'DNS' };
export type CompetitionSelfResult = CompetitionAttemptResult;
export interface CompetitionResult {
  id: string;
  wcaId?: string | null;
  countryCode?: string | null;
  rank?: number | null;
  reviewRequired?: boolean;
  displayName: string;
  project: string;
  device: CompetitionDevice;
  attempts: CompetitionAttemptResult[];
  replayAttempts?: number[];
  recordedAt?: string;
  finalizedAt: string | null;
}

const base = '/v1/platform/competitions';
const path = (id: string) => `${base}/${encodeURIComponent(id)}`;

// Reuse the account session and response handling used by platform commerce.
async function request<T>(url: string, method = 'GET', body?: unknown, idempotencyKey?: string): Promise<T> {
  return handleApi<T>(await sessionFetch(competitionApiUrl(url, method), {
    method, headers: { ...authHeaders(body !== undefined), ...(method === 'GET' ? {} : { 'Idempotency-Key': idempotencyKey ?? crypto.randomUUID() }) }, cache: 'no-store',
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }));
}

function publicGet<T>(url: string): Promise<T> {
  return fetch(apiUrl(url), { cache: 'no-store', credentials: 'omit' }).then(handleApi<T>);
}

// These views compute combined division counts, rankings and filters. Publish
// a snapshot only when all its pages are available, never an incomplete roster.
async function competitionRows<T extends { id: string } | { registrationId: string }, K extends string>(
  url: string, field: K, size: number, read: <V>(url: string) => Promise<V> = request,
): Promise<Record<K, T[]>> {
  const rows = new Map<string,T>();
  for (let page = 1; ; page++) {
    const data = await read<Record<K, T[]> & { nextPage?: number }>(`${url}&pageSize=${size}&page=${page}`);
    const before = rows.size;
    for (const item of data[field]) rows.set('id' in item ? item.id : item.registrationId, item);
    if (data.nextPage == null) break;
    if (data.nextPage !== page + 1 || rows.size === before) throw new Error('Invalid competition page');
  }
  return { [field]: [...rows.values()] } as Record<K, T[]>;
}

export const listOnlineCompetitions = (managed = false) =>
  competitionRows<OnlineCompetitionSummary, 'competitions'>(managed ? `${base}/manage?v=7` : `${base}?v=8`,
    'competitions', 100, managed ? request : publicGet);
export const listSupervisedCompetitions = (checkOnly = false) => checkOnly
  ? request<{ competitions: OnlineCompetitionSummary[] }>(`${base}/me/supervised?v=7&pageSize=1`)
  : competitionRows<OnlineCompetitionSummary, 'competitions'>(`${base}/me/supervised?v=7`, 'competitions', 100);
export const getCompetitionHostOverview = () => request<CompetitionHostOverview>(`${base}/host/overview`);
export const listMyCompetitionEntries = () =>
  competitionRows<MyCompetitionEntry, 'entries'>(`${base}/me/entries?v=6`, 'entries', 100);

function viewerGet<T>(url: string): Promise<T> {
  return optionalSessionGet(apiUrl(url), { headers: authHeaders(false), cache: 'no-store' }).then(handleApi<T>);
}
export const getOnlineCompetition = (id: string) => viewerGet<{ competition: OnlineCompetition }>(`${path(id)}?v=8`);

export type CompetitionTestSettings = {
  format: CompetitionSetup['format'];
  supervisionMode: CompetitionMode;
  device: CompetitionDevice;
  project: CompetitionDraftProject;
  autoEnter: boolean;
  capacity?: number;
  organizationId?: string;
  supervisorUserId?: number;
};
export const getCompetitionTestOptions = () => request<{ organizationId: string; supervisors: CompetitionSupervisor[] }>(`${base}/test/options`);
export const createCompetitionTest = (body: CompetitionTestSettings, key: string) =>
  request<{ id: string; slug: string; registrationId: string | null }>(`${base}/test`, 'POST', body, key);
export const startCompetitionTest = (id: string, key: string) =>
  request<{ id: string; started: true; bracketsGenerated?: boolean }>(`${path(id)}/test/start-now`, 'POST', {}, key);
export const cleanupCompetitionTest = (id: string, key: string) =>
  request<{ id: string; status: 'cancelled' }>(`${path(id)}/test/cleanup`, 'POST', {}, key);
export const createOnlineCompetition = (body: CompetitionDraftSettings & { organizationId: string; slug: string }, idempotencyKey: string) =>
  request<{ id: string; status: 'draft' }>(`${base}/drafts`, 'POST', body, idempotencyKey);
export const updateCompetitionDraft = (id: string, body: CompetitionDraftSettings, idempotencyKey: string) =>
  request<{ id: string; status: 'draft' }>(`${base}/drafts/${encodeURIComponent(id)}`, 'PUT', body, idempotencyKey);
export const configureOnlineCompetition = (id: string, body: Record<string, unknown>) => request<{ id: string; status: string }>(`${path(id)}/config`, 'PUT', body);
export const addCompetitionSession = (id: string, body: Record<string, unknown>) => request(`${path(id)}/sessions`, 'POST', body);
export const updateCompetitionSession = (id: string, sessionId: string, body: Record<string, unknown>) => request(`${path(id)}/sessions/${encodeURIComponent(sessionId)}`, 'PATCH', body);
export const publishOnlineCompetition = (id: string, terms?: CompetitionSettlementTerms, key?: string) => request<{ id: string; status: string }>(`${path(id)}/submit`, 'POST', terms ?? {}, key);
export type CompetitionSupervisor = { id: number; name: string };
export const competitionSupervisors = (id: string) => request<{ supervisors: CompetitionSupervisor[] }>(`${base}/organizers/${encodeURIComponent(id)}/supervisors`);
export const listCompetitionReviewQueue = () => request<{ competitions: OnlineCompetition[]; supervisors: CompetitionSupervisor[] }>(`${base}/review-queue?v=2`);
export const reviewCompetition = (id: string, body: {
  decision: 'approve' | 'reject'; note: string; submittedAt?: string; supervisorAssignments?: Array<{ sessionId: string; supervisorUserId: number }>;
} & Partial<CompetitionSettlementTerms>) => request(`${path(id)}/review`, 'POST', body);
export const recordOfflineCompetitionResults = (id: string, results: Array<{ registrationId: string; attempts: CompetitionResult['attempts'] }>) =>
  request(`${path(id)}/offline-results`, 'POST', { results });
export const listCompetitionRegistrations = (id: string, mine = false) =>
  competitionRows<CompetitionRegistration, 'registrations'>(`${path(id)}/registrations?v=3${mine ? '&mine=1' : ''}`, 'registrations', 1000);
const registrationPath = (id: string) => `${base}/registrations/${encodeURIComponent(id)}`;
export type CompetitionCheckInDevice = { deviceBrand: string; deviceName: string; facelets: string };
export type CompetitionCheckInProof = CompetitionCheckInDevice | { cameraReady: true; matchId?: string };
export const checkInCompetition = (registrationId: string, proof: CompetitionCheckInProof, key: string) =>
  request(`${registrationPath(registrationId)}/check-in`, 'POST', proof, key);
export const getCompetitionAttempts = (id: string) => request<{ attempts: CompetitionAttempt[] }>(`${registrationPath(id)}/attempts?v=2`);
export const nextCompetitionAttempt = (id: string) => request(`${registrationPath(id)}/attempts/next`, 'POST', {});
export const nextCompetitionSelfAttempt = (id: string) => request(`${registrationPath(id)}/self-attempts/next`, 'POST', {});
export const completeCompetitionSelfAttempt = (id: string, attempt: number, body: CompetitionSelfResult, key: string) =>
  request(`${registrationPath(id)}/self-attempts/${attempt}/complete`, 'POST', body, key);
export const reviewCompetitionSelfAttempt = (id: string, attemptNumber: number, decision: 'approve' | 'DNF', note?: string, evidenceId?: string) =>
  request(`${registrationPath(id)}/review-clear`, 'POST', { attemptNumber, decision, note, evidenceId });
export const recordCompetitionAttempt = (id: string, attempt: number, body: { centiseconds: number | null; penalty: 'none' | '+2' | 'DNF' | 'DNS' }) => request(`${registrationPath(id)}/attempts/${attempt}/result`, 'POST', body);
export const withdrawFreeCompetitionEntry = (id: string) =>
  request<{ id: string; status: 'cancelled' }>(`${registrationPath(id)}/withdraw`, 'POST', {});
export const finalizeCompetitionRegistration = (id: string) => request(`${registrationPath(id)}/result`, 'POST', {});
export const listCompetitionResults = (id: string) => viewerGet<{ results: CompetitionResult[] }>(`${path(id)}/results`);
export const raiseCompetitionDispute = (id: string, reason: string) => request(`${registrationPath(id)}/disputes`, 'POST', { reason });
export interface CompetitionDispute { id: string; registrationId: string; reason: string; resolution: string | null; createdAt: string; resolvedAt: string | null }
export interface CompetitionSettlement { commissionBps: number | null; settlementDays: number | null; settlementAnchor: string | null; finalizedAt: string | null; eligibleAt: string | null; netCollectedMinor: string; platformFeeMinor: string; organizerAmountMinor: string; refundedMinor: string; eligible: boolean; currency: string; transferStatus: string; transferredMinor?: string; outstandingMinor?: string; reconciliationRequired?: boolean; transfers?: Array<{id: string; amountMinor: number; transferredAt: string | null; createdAt: string; entryType: 'payout' | 'recovery' | 'adjustment'}> }
export const listCompetitionDisputes = (id: string) => competitionRows<CompetitionDispute, 'disputes'>(`${path(id)}/disputes?v=2`, 'disputes', 1000);
export const resolveCompetitionDispute = (id: string, resolution: string, correctedAttempts?: CompetitionResult['attempts']) => request(`${base}/disputes/${encodeURIComponent(id)}/resolve`, 'POST', { resolution, ...(correctedAttempts ? { correctedAttempts } : {}) });
export const finalizeCompetition = (id: string) => request(`${path(id)}/finalize`, 'POST', {});
export const closeCompetitionSessions = (id: string) => request(`${path(id)}/close-sessions`, 'POST', {});
export const configureCompetitionSettlement = (id: string, terms: CompetitionSettlementTerms) =>
  request<{ settlement: CompetitionSettlement }>(`${path(id)}/settlement-terms`, 'POST', terms);
export const getCompetitionSettlement = (id: string) => request<{ settlement: CompetitionSettlement | null }>(`${path(id)}/settlement`);
export const recordCompetitionSettlement = (id: string, body: { amountMinor: number; providerReference: string; transferredAt: string; direction?: 'payout' | 'recovery' }) => request(`${path(id)}/settlement-record`, 'POST', body);
export interface CompetitionEvidence { attemptNumber?: number | null; matchId?: string | null; gameNumber?: number | null; id: string; mime: string; sizeBytes: number; createdAt: string; expiresAt: string }
export interface OrganizerApplication {
  id: string; status: 'pending' | 'approved' | 'rejected'; name: string; slug: string; contact: string; description: string;
  createdAt: string; reviewedAt: string | null; reviewNote: string | null; organizationId: string | null; organizationSlug: string | null;
}
export interface OrganizerAccess {
  applications: OrganizerApplication[];
  eligibleOrganizationIds: string[];
  eligibleOrganizations?: Array<{ id: string; name: string }>;
}
const organizerApplicationsPath = '/v1/platform/organizer-applications';
export const listOrganizerApplications = () => request<OrganizerAccess>(`${organizerApplicationsPath}/me?v=2`);
export const listOrganizerReviewQueue = () => request<{ applications: OrganizerApplication[] }>(`${organizerApplicationsPath}/review-queue`);
type OrganizerApplicationInput = { contact: string; description: string } & (
  { organizationId: string; name?: never; slug?: never } | { name: string; slug: string; organizationId?: never }
);
export const submitOrganizerApplication = (body: OrganizerApplicationInput, idempotencyKey?: string) =>
  request<{ application: OrganizerApplication }>(organizerApplicationsPath, 'POST', body, idempotencyKey);
export const reviewOrganizerApplication = (id: string, decision: 'approve' | 'reject', note: string) => request<{ application: OrganizerApplication }>(`${organizerApplicationsPath}/${encodeURIComponent(id)}/review`, 'POST', { decision, note });
export interface CompetitionRefund {
  id: string; orderId: string; status: string; amountMinor: string; currency: string; reasonCode: string;
  provider: string; providerStatus: string | null; failureCode: string | null; approvedAt: string | null;
  succeededAt: string | null; createdAt: string; lastCheckedAt: string | null;
  rejectionReason?: string | null;
}
export const listCompetitionOrderRefunds = (id: string) => request<{ items: CompetitionRefund[] }>(`/v1/platform/orders/${encodeURIComponent(id)}/refunds`);
export const requestCompetitionOrderRefund = (id: string, reasonCode: string) => request<CompetitionRefund>(`/v1/platform/orders/${encodeURIComponent(id)}/refund-requests`, 'POST', { reasonCode });
export const approveCompetitionOrderRefund = (id: string) => request<CompetitionRefund>(`/v1/admin/refunds/${encodeURIComponent(id)}/approve`, 'POST', {});
export const refreshCompetitionOrderRefund = (id: string) => request<CompetitionRefund>(`/v1/admin/refunds/${encodeURIComponent(id)}/refresh`, 'POST', {});
export const rejectCompetitionOrderRefund = (id: string, reasonCode: string) => request<CompetitionRefund>(`/v1/admin/refunds/${encodeURIComponent(id)}/reject`, 'POST', { reasonCode });
export const listCompetitionEvidence = (id: string) => request<{ evidence: CompetitionEvidence[] }>(`${registrationPath(id)}/evidence`);
export async function uploadCompetitionEvidence(id: string, file: File, attemptNumber?: number, game?: { matchId: string; gameNumber: number }) {
  const query = game ? `?${new URLSearchParams({ matchId: game.matchId, gameNumber: String(game.gameNumber) })}`
    : attemptNumber === undefined ? '' : `?attemptNumber=${attemptNumber}`;
  return handleApi<{ evidence: CompetitionEvidence[] }>(await sessionFetch(apiUrl(`${registrationPath(id)}/evidence${query}`), { method: 'POST', headers: { ...authHeaders(), 'Content-Type': file.type }, body: file }));
}
export async function competitionEvidencePlayback(id: string) {
  const basePath = `${base}/evidence/${encodeURIComponent(id)}`;
  const result = await request<{ token: string }>(`${basePath}/playback`);
  return apiUrl(`${basePath}/content?${new URLSearchParams({ token: result.token })}`);
}
export function getCompetitionAttemptReplay(id: string, number: number, publiclyAvailable = false) {
  type Replay = { report: CompetitionReplay | null };
  const url = `${registrationPath(id)}/attempts/${number}/telemetry`;
  return publiclyAvailable ? publicGet<Replay>(url) : request<Replay>(url);
}
export async function downloadCompetitionEvidence(id: string) {
  const response = await sessionFetch(apiUrl(`${base}/evidence/${encodeURIComponent(id)}/content`), { headers: authHeaders(), cache: 'no-store' });
  if (!response.ok) { await handleApi(response); throw new Error('Download failed'); }
  return response.blob();
}
export function createCompetitionOrder(projects: CompetitionProject[], expectedTotalAmountMinor: number, key: string, competitionSessionId?: string) {
  return request<{
    order?: { id: string }; id?: string; resourceId?: string; status?: string; totalAmountMinor: number;
    competitionSessionId?: string; competitionSessionIds?: string[]; baseFeeMinor?: number;
  }>('/v1/platform/orders', 'POST', {
    items: projects.map(project => ({ eventTicketTypeId: project.id, device: project.device, quantity: 1, competitionSessionId })),
    expectedTotalAmountMinor, clientOrderKey: key,
  }, key);
}
export type CompetitionPoolAssignment = { id: string; duel: boolean; releasable: boolean };
export const getCompetitionSupervisionQueue = (id: string) =>
  request<{ waiting: number; active: boolean; assignment: CompetitionPoolAssignment | null }>(`${path(id)}/supervision-queue`);
export const actCompetitionSupervisionQueue = (id: string, operation: 'claim' | 'release', key: string) =>
  request<{ assignment: CompetitionPoolAssignment | null }>(`${path(id)}/supervision-queue`, 'POST', { operation }, key);

export type CompetitionBracketMatch = {
  id: string; ticketId: string; project: string; device: CompetitionDevice;
  side: 'winners' | 'losers' | 'grand_final'; round: number; number: number; bestOf: number;
  playerA: string | null; playerB: string | null; nameA: string | null; nameB: string | null;
  code?: string; seedA?: number; seedB?: number; countryA?: string | null; countryB?: string | null;
  readyAt?: string | null; noShowDeadlineAt?: string | null; gameStartsAt?: string | null;
  penaltyA?: string | null; penaltyB?: string | null;
  scoreA: number; scoreB: number; winner: string | null;
  status: 'pending' | 'ready' | 'in_progress' | 'completed' | 'bye';
  gameNumber?: number | null;
  checkedInA?: boolean; checkedInB?: boolean; readyA?: boolean; readyB?: boolean;
  forfeitReason?: 'no_show' | 'double_no_show' | 'disqualification' | null;
  nextWin: string | null; nextLoss: string | null;
};
export type CompetitionBracketStanding = {
  id: string; ticketId: string; name: string; rank: number | null;
  placement?: 'champion' | 'runner_up' | 'walkover' | 'unranked' | null;
  wins: number; best: number | null;
  wcaId: string | null; countryCode: string | null; recordedAt?: string | null;
  matchWins?: number; matchLosses?: number; eliminationSide?: 'winners' | 'losers' | null; eliminationRound?: number | null;
};
export type CompetitionReplay = {
  scramble: string; durationMs: number; moves: Array<{ move: string; elapsedMs: number }>;
  gyro?: string | null; timestamp?: string | null; penalty?: string | null; inspectionMs?: number; disconnected?: boolean;
};

export type CompetitionArenaIdentity = { name: string; wcaId: string | null; countryCode: string | null };
export type CompetitionArenaAttempt = {
  attemptNumber: number; centiseconds: number | null; penalty: CompetitionAttemptResult['penalty'] | null;
  inspectAt: string | null; solveAt: string | null; dnfReason: CompetitionDnfReason | null; replay: boolean;
};
export type CompetitionArenaPlayer = CompetitionArenaIdentity & {
  id: string; attempts: CompetitionArenaAttempt[]; checkedIn?: boolean; ready?: boolean;
};
export type CompetitionArenaSnapshot = {
  waitingForStart?: boolean; sessionStartsAt?: string; ownReady?: boolean;
  totalEntrants?: number; checkedInCount?: number; readyCount?: number;
  lobbyPlayers?: Array<{
    id: string; name: string; checkedIn: boolean; ready: boolean; wcaId?: string | null; countryCode?: string | null;
  }>;
  serverNow: string; checkedIn?: boolean; roundNumber: number | null; seated: boolean; completed: boolean; legacy?: boolean;
  roomId: string | null; startsAt: string | null; scramble: string | null; credentials: NetBattleCredentials | null;
  inspectAt: string | null; solveAt: string | null; players: CompetitionArenaPlayer[];
};
export type CompetitionArenaPhase = 'inspecting' | 'solving' | 'timeout' | 'disconnected' | 'abandoned';
export type CompetitionTelemetryReport = CompetitionReplay & {
  runId: string; serverIssuedAt: string; startFacelets: string; endFacelets: string;
  deviceBrand: string; deviceName: string; disconnected: boolean; inspectionMs: number;
};
export type CompetitionSolveMetrics = { moveCount: number; durationMs: number };
export type CompetitionDuelGame = {
  gameNumber: number; ownResult: (CompetitionAttemptResult & { dnfReason?: CompetitionDnfReason }) | null;
  opponentResult: (CompetitionAttemptResult & { dnfReason?: CompetitionDnfReason }) | null;
  winner: 'own' | 'opponent' | 'draw'; ownReplay?: boolean; opponentReplay?: boolean;
  ownMetrics?: CompetitionSolveMetrics | null; opponentMetrics?: CompetitionSolveMetrics | null;
};
export type CompetitionDuel = {
  id: string; eventId: string; project: string; device: CompetitionDevice; status: CompetitionBracketMatch['status'];
  registrationId: string | null; supervisionMode: CompetitionMode; requiresSupervision: boolean; checkedIn: boolean;
  ownName: string; opponentName: string; ownScore: number; opponentScore: number;
  bestOf?: number; bracketSide?: CompetitionBracketMatch['side']; bracketRound?: number; bracketNumber?: number; credentials?: NetBattleCredentials | null;
  ownIdentity?: CompetitionArenaIdentity; opponentIdentity?: CompetitionArenaIdentity; opponentPlayerId?: string | null;
  serverNow: string; sessionStartsAt?: string; gameNumber: number; startAt: string | null; canPlay: boolean;
  noShowDeadlineAt?: string | null;
  forfeitReason?: CompetitionBracketMatch['forfeitReason'];
  supervisorVideoIdentity?: string | null;
  nextStep?: {
    outcome: 'advanced' | 'dropped_to_losers' | 'eliminated' | 'champion' | 'runner_up' | 'pending_reset';
    nextMatchId: string | null; nextMatchSide: CompetitionBracketMatch['side'] | null;
    nextMatchRound: number | null; nextMatchStatus: CompetitionBracketMatch['status'] | null;
    nextOpponentName: string | null;
  } | null;
  scramble: string | null; ownReady: boolean; opponentReady: boolean;
  ownResult: CompetitionDuelGame['ownResult']; opponentFinished: boolean; runId: string | null;
  opponentPhase: 'inspecting' | 'solving' | null;
  activeGame?: {
    gameNumber: number; authoritativeTiming: boolean; inspectAt: string | null; solveAt: string | null;
    ownReviewStatus?: CompetitionScoreClaim['state'] | null;
    scrambleDeadlineAt: string | null; inspectionSeconds: number;
    opponentResult?: CompetitionDuelGame['opponentResult']; opponentInspectAt?: string | null; opponentSolveAt?: string | null;
    ownMetrics?: CompetitionSolveMetrics | null; opponentMetrics?: CompetitionSolveMetrics | null;
  } | null;
  lastGame?: CompetitionDuelGame | null;
  history?: CompetitionDuelGame[];
};
const matchPath = (id: string) => `${base}/matches/${encodeURIComponent(id)}`;
export const getCompetitionBrackets = (id: string) => viewerGet<{ generated: boolean; matches: CompetitionBracketMatch[]; standings: CompetitionBracketStanding[] }>(`${path(id)}/brackets?v=2`);
type CompetitionWatchSide = 'a' | 'b';
export type CompetitionWatchPlayer = CompetitionArenaIdentity & {
  side: CompetitionWatchSide; score: number; ready: boolean;
  inspectAt: string | null; solveAt: string | null; result: CompetitionAttemptResult | null;
};
export type CompetitionWatchMatch = {
  serverNow: string; project: string; device: CompetitionDevice;
  status: 'ready' | 'in_progress' | 'completed'; side: CompetitionBracketMatch['side']; round: number; number: number; bestOf: number;
  gameNumber: number | null; startsAt: string | null; winner: CompetitionWatchSide | null;
  players: [CompetitionWatchPlayer, CompetitionWatchPlayer];
  live?: (CompetitionWatchCube & { playerA: string; playerB: string }) | null;
  history: Array<{ gameNumber: number; resultA: CompetitionAttemptResult | null;
    resultB: CompetitionAttemptResult | null; winner: CompetitionWatchSide | null }>;
};
export type CompetitionWatchCube = { roomId: string; round: number; credentials: NetBattleCredentials };
export const getCompetitionWatchMatch = (eventId: string, matchId: string) =>
  viewerGet<CompetitionWatchMatch>(`${path(eventId)}/matches/${encodeURIComponent(matchId)}/watch?v=2`);
export type CompetitionSoloWatchSeat = CompetitionArenaIdentity & {
  id: string; project: string; device: CompetitionDevice; status: 'active' | 'waiting' | 'finished' | 'closed';
  attemptNumber: number | null; startsAt: string | null; inspectAt: string | null; solveAt: string | null; synchronized: boolean;
  results: Array<CompetitionAttemptResult & { attemptNumber: number }> | null;
  live?: (CompetitionWatchCube & { playerId: string }) | null;
};
export const getCompetitionSoloWatch = (eventId: string, entry?: string) =>
  viewerGet<{ serverNow: string; seats: CompetitionSoloWatchSeat[] }>(`${path(eventId)}/solo-watch?v=2${entry ? `&entry=${encodeURIComponent(entry)}` : ''}`);
export type CompetitionJudgeAction = 'remind' | '+2' | 'DNF' | 'replay' | 'absence';
export type CompetitionScoreClaim = {
  revision: string; state: 'submitted' | 'held' | 'suspected'; result: CompetitionAttemptResult | null;
  reported?: CompetitionAttemptResult; reason?: string;
};
export type CompetitionSeatRuling = { claim: CompetitionScoreClaim | null; result: CompetitionAttemptResult | null };
export type CompetitionRulingAction = 'confirm' | 'correct' | '+2' | 'DNF' | 'hold' | 'suspected' | 'disqualify';
export type CompetitionDuelReview = {
  matchId: string; gameNumber: number; side: 'a' | 'b'; registrationId: string; name: string; project: string;
  device: CompetitionDevice; claim: CompetitionScoreClaim;
};
export const getCompetitionSupervisionCameras = (id: string) =>
  request<{ cameras: Record<string, { a: boolean; b: boolean }>; participants: Record<string, { a: string; b: string }>; dispatchBatchSize: number;
    rulings: Record<string, { game: number | null; verification: boolean; a: CompetitionSeatRuling; b: CompetitionSeatRuling }> }>(`${path(id)}/supervision-cameras`);
export const superviseCompetitionMatch = (id: string, action: CompetitionJudgeAction, side?: 'a' | 'b', gameNumber?: number) =>
  request<{ applied: boolean }>(`${matchPath(id)}/supervision`, 'POST', { action, side, gameNumber });
export const listCompetitionDuelReviews = (id: string) => request<{ reviews: CompetitionDuelReview[] }>(`${path(id)}/supervision-reviews`);
export const ruleCompetitionDuelSeat = (id: string, body: {
  side: 'a' | 'b'; gameNumber: number; revision?: string; action: CompetitionRulingAction;
  note?: string; evidenceId?: string; centiseconds?: number;
}, key: string) => request<{ applied: boolean }>(`${matchPath(id)}/ruling`, 'POST', body, key);
export const generateCompetitionBrackets = (id: string) => request(`${path(id)}/brackets/generate`, 'POST', {});
export const getCompetitionDuel = (id: string) => request<CompetitionDuel>(`${matchPath(id)}?v=2`);
export const readyCompetitionDuel = (id: string, gameNumber: number, key?: string) =>
  request(`${matchPath(id)}/ready`, 'POST', { gameNumber }, key);
export const setCompetitionDuelPhase = (id: string, gameNumber: number, phase: CompetitionArenaPhase, key?: string, inspectionMs?: number) =>
  request<{ inspectAt: string | null; solveAt: string | null; result?: CompetitionAttemptResult }>(`${matchPath(id)}/phase`, 'POST', { gameNumber, phase, ...(phase === 'disconnected' ? { disconnected: true } : {}), ...(inspectionMs === undefined ? {} : { inspectionMs }) }, key);
export const recordCompetitionDuel = (id: string, gameNumber: number, result: CompetitionResult['attempts'][number], key: string) =>
  request<{ recorded: true; result: CompetitionAttemptResult }>(`${matchPath(id)}/result`, 'POST', { gameNumber, ...result }, key);

export const getCompetitionArena = (id: string) => request<CompetitionArenaSnapshot>(`${registrationPath(id)}/arena`);
export const readyCompetitionArena = (id: string, key: string) => request(`${registrationPath(id)}/arena`, 'POST', {}, key);
export const setCompetitionArenaPhase = (id: string, attemptNumber: number, phase: CompetitionArenaPhase, key: string, inspectionMs?: number) =>
  request(`${registrationPath(id)}/arena/phase`, 'POST', { attemptNumber, phase, ...(phase === 'disconnected' ? { disconnected: true } : {}), ...(inspectionMs === undefined ? {} : { inspectionMs }) }, key);
const telemetryPath = (entryId: string, duel: boolean, number: number) =>
  duel ? `${matchPath(entryId)}/games/${number}/telemetry` : `${registrationPath(entryId)}/attempts/${number}/telemetry`;
export const startCompetitionTelemetry = (id: string, duel: boolean, number: number,
  body: { scramble: string; serverIssuedAt: string; startFacelets: string; lateConnection?: boolean }, key: string) =>
  request<{ runId?: string; startedAt?: string; status: string }>(`${telemetryPath(id, duel, number)}/start`, 'POST', body, key);
export const reportCompetitionTelemetry = (id: string, duel: boolean, number: number, body: CompetitionTelemetryReport, key: string) =>
  request<{ status: string }>(telemetryPath(id, duel, number), 'POST', body, key);
export const getCompetitionDuelReplay = (id: string, number: number) =>
  request<{ own: CompetitionReplay | null; opponent: CompetitionReplay | null }>(telemetryPath(id, true, number));
