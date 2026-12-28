'use client';

import { RECON_HOME_KEY, RECON_HOME_LABEL, reconLocation, reconMethod } from '@/lib/recon-labels';
import MoreToggle from '@/components/MoreToggle';
import { ClientLoadStatus } from '@/components/StartupStatus';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { installedCommunityDisabled, useInstalledCommunityDisabled } from '@/lib/installed-content';

import PageHeading from '@/components/PageHeading';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';
import { appendReconVideo, splitReconVideoGroups, normalizeReconVideoUrls } from '@/lib/recon-video-url';
import { readReconVideoLink, ReconVideoLinkError } from '@/lib/recon-video-link';
/**
 * /recon/submit — submit/edit a reconstruction.
 *
 * Full port of packages/client-vite/src/pages/recon/ReconSubmitPage.tsx to Next.js.
 * Auto-fill (avg / single / record), duplicate check, WCIF round options,
 * BLD exec/memo derivation, scramble↔URL roundtrip, danger-zone delete,
 * collapsible sections, virtual keyboard, TwistyPlayer live preview.
 * Live preview (ReconPlayerPane) and the solution input (ReconSolutionField —
 * AlgInput + ReconAutofill + virtual keyboard) are shared with the
 * add/edit-alternative form (AltSubmitForm) so both stay UI/UX-identical.
 */

import { useEffect, useId, useLayoutEffect, useState, useCallback, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import SettingsDialog from '@/components/SettingsDialog';
import Link from '@/components/AppLink';
import { useSearchParams, useParams } from 'next/navigation';
import { useEntryRouter as useRouter } from '@/hooks/useEntryRouter';
import { useTranslation } from 'react-i18next';
import type { ReconSolve, ReconOfficial } from '@cuberoot/shared';
import {
  getRecon, addRecon, updateRecon, deleteRecon,
  checkDuplicate, listRecons, resolveShortUrl, fetchMethodCubeHistory,
  uploadReconVideo, RECON_VIDEO_MAX_BYTES,
} from '@/lib/recon-api';
import AppLink from '@/components/AppLink';
import PersonLink from '@/components/PersonLink';
import { Flag } from '@/components/Flag';
import { SubsetSwatch, COLOR_LETTERS, COLOR_NAME } from '@/components/SubsetColorPicker/SubsetColorPicker';
import { CompCell } from '@/components/CompCell/CompCell';
import { ClearButton } from '@/components/ClearButton';
import { CompactSelect } from '@/components/CompactSelect';
import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';
import { DateInput } from '@/components/DateInput';
import { CompPicker } from '@/components/CompPicker';
import { CountryInput } from '@/components/CountryInput/CountryInput';
import { WcaPersonPicker } from '@/components/WcaPersonPicker';
import { EventSelect } from '@/components/EventSelect';
import { RecordSelect } from '@/components/RecordSelect';
import CubeKeyboardSection from '@/components/CubeKeyboardSection';
import SolutionView from '@/components/SolutionView';
import ReconPlayerPane from '@/components/ReconPlayerPane';
import ReconSolutionField, { type ReconSolutionFieldHandle } from '@/components/ReconSolutionField';
import ReconReuseModal from './ReconReuseModal';
import GroupScramblePicker from './GroupScramblePicker';
import { SubmitRequiredBadge } from './SubmitRequiredMark';
import { hasAdminAccess, useAuthUser, authActions } from '@/lib/auth-store';
import { ownerKey } from '@cuberoot/shared/account';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useMembership } from '@/hooks/useMembership';
import { useRequireMembership } from '@/hooks/useRequireMembership';
import { displayCuberName } from '@/lib/cuber-name-display';
import { loadFlagData, flagDataVersion, personFlagIso2 } from '@/lib/country-flags';
import { fetchCompRounds, type RoundFormat } from '@/lib/comp-wcif';
import { toWcaEventId } from '@/lib/wca-events';
import {
  parseTimeInput, formatTimeInput, formatTime, computeWcaAverage,
  attemptsPerRound, localizeRound, isBldEvent, truncateCs,
} from '@/lib/recon-utils';
import { computeAllStats } from '@/lib/recon-stats';
import { normalizeIsoDate, toLocalIsoDate } from '@/lib/iso-date';
import { revalidateRecon } from '../revalidate-action';
import { fetchAttempts, fetchCubingAttempts, fetchResultRow, fetchCubingPrRanks, fetchCubingLiveResultInfo, fetchScrambles, fetchOptimalScrambles, fetchScrambleGroups, fetchMatchingScrambleGroup, matchRoundType } from '@/lib/wca-results-api';
import { fetchAttemptPrRank } from '@/lib/recon-attempt-pr-rank';
import { fetchPb, type PbByEvent } from '@/lib/wca-pb';
import {
  wcaResultRowKey,
  type WcaResultRow, type WcaCompetition,
} from '@/lib/wca-person-api';
import { personRoundHistory } from '@/lib/person-round-history';
import { computePrRank } from '@/components/persons/logic/progress';
import { syncReconPlayerCursorFromText, findIllegalNotationChars } from '@/lib/recon-alg-utils';
import { buildNormalizedSolution, hasNormalizableCrossMove } from '@/lib/recon-norm-cross-extract';
import { encodeUrlAlg, decodeUrlAlg } from '@/lib/cubedb-url';
import { algHtmlText, escapeAlgText, sanitizeAlgHtml } from '@/lib/alg_html';
import { simPuzzleForReconEvent, buildSimQuery } from '@/lib/sim-recon-link';
import { formatScrambleForEvent } from '@cuberoot/shared/sq1-notation';
import {
  checkReconCompletion,
  EMPTY_RECON_SOLUTION_STATS,
  validateReconTiming,
  validateReconVideoUrls,
  getReconScramble,
  normalizeReconScrambleSpacing,
  normalizeReconSolution,
} from '@cuberoot/shared/recon-completion';
import { loadComps, type Comp } from '@/lib/comp-search';
import type { WcaPersonLite } from '@/lib/wca-api';
import { ArrowRightLeft, Film, History, Home, Link2, LogIn, UserPlus, AlertTriangle, Rows3, HelpCircle } from '@app-foundation/icons/lucide';
import { Spinner } from '@/components/Spinner/Spinner';
import '../recon.css';
import './recon_submit.css';
import { tr } from '@/i18n/tr';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import type { VerifiedVideoDraft } from '../../video-recon/VideoSolveAnalysis';

const SubmitVideoReview = dynamic(() => import('./SubmitVideoReview'), {
  ssr: false,
  loading: () => <LoadingIndicator>{tr({ zh: '正在打开视频复盘', en: 'Opening video reconstruction' })}</LoadingIndicator>,
});

type SubmitVideo = { file: File; owner: string; source: 'local' | 'link'; sourceUrl?: string };
type VideoReview = { video: SubmitVideo; draft: string; scramble: string };

const videoLinkErrors = {
  invalid: { zh: '请输入有效的 HTTPS 视频链接。', en: 'Enter a valid HTTPS video link.' },
  page: { zh: '这是视频分享页。请粘贴视频文件直链，或选择本地视频。', en: 'This is a video sharing page. Paste a direct video link or choose a local video.' },
  type: { zh: '链接未返回可用的视频文件，请检查链接或选择本地视频。', en: 'This link did not return a usable video file. Check the link or choose a local video.' },
  size: { zh: '链接视频超过 200 MB，请选择本地视频复盘。', en: 'Linked videos are limited to 200 MB. Choose a local video to reconstruct.' },
  unavailable: { zh: '无法读取视频。请检查链接是否有效、源站是否允许跨域读取，或选择本地视频。', en: 'Could not read the video. Check that the link works and allows cross-origin access, or choose a local video.' },
};

function VideoLinkEntry({ id, onCancel, onVideo }: { id: string; onCancel: () => void; onVideo: (file: File, sourceUrl: string) => void }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<keyof typeof videoLinkErrors>();
  const [loading, setLoading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController>(null);
  useEffect(() => {
    input.current?.focus();
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, []);

  async function load(link: string) {
    if (!link.trim() || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setError(undefined);
    setLoading(true);
    const timeout = window.setTimeout(() => controller.abort(), 90_000);
    try {
      const file = await readReconVideoLink(link, controller.signal);
      if (!controller.signal.aborted) onVideo(file, link.trim());
    } catch (cause) {
      if (request.current === controller) setError(cause instanceof ReconVideoLinkError ? cause.reason : 'unavailable');
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
      }
    }
  }

  return <div id={id} className="submit-field submit-video-link-entry">
    <label className="submit-label" htmlFor={id + '-input'}>{tr({ zh: '视频文件直链', en: 'Direct video link' })}</label>
    <div className="submit-video-upload">
      <input id={id + '-input'} ref={input} className="submit-field-input" type="url" autoComplete="off"
        value={value} disabled={loading} aria-invalid={error ? true : undefined} aria-describedby={error ? id + '-error' : undefined}
        onChange={event => { setValue(event.currentTarget.value); setError(undefined); }}
        onPaste={event => {
          const link = event.clipboardData.getData('text').trim();
          if (!/^https?:\/\/\S+$/i.test(link)) return;
          event.preventDefault();
          setValue(link);
          void load(link);
        }}
        onKeyDown={event => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
          event.preventDefault();
          void load(value);
        }} />
      <button type="button" className="submit-reuse-btn" disabled={!value.trim() || loading} onClick={() => void load(value)}>
        {tr({ zh: '打开视频', en: 'Open video' })}
      </button>
      <button type="button" className="submit-reuse-btn" onClick={onCancel}>{tr({ zh: '取消', en: 'Cancel' })}</button>
    </div>
    {loading && <span className="submit-hint" role="status">{tr({ zh: '正在读取视频…', en: 'Loading video…' })}</span>}
    {error && <span id={id + '-error'} className="submit-hint submit-hint-warn" role="alert">{tr(videoLinkErrors[error])}</span>}
  </div>;
}

function videoDraftKey(owner: string, form: Partial<ReconSolve>) {
  return JSON.stringify([owner, form.event, form.official, form.personId || form.person, form.compWcaId || form.comp,
    form.round, form.groupId, form.solveNum]);
}

function optionalTime(raw: string) {
  // parseTimeInput accepts numeric prefixes. A partially edited value isn't a result.
  if (!/^(?:-?(?:\d+(?:\.\d*)?|\.\d+)|\d+:\d{1,2}(?:\.\d+)?)$/.test(raw.trim())) return undefined;
  const seconds = parseTimeInput(raw);
  return Number.isFinite(seconds) ? seconds : undefined;
}

function withInheritedRoundGroup(form: Partial<ReconSolve>, group: string | null) {
  return group && !form.groupId ? { ...form, groupId: group } : form;
}

function hasDraftSolution(form: Partial<ReconSolve>) {
  return !!(form.solution?.trim() || (form.solutionHtml && algHtmlText(form.solutionHtml).trim()) || form.recon?.trim());
}

// ── Constants ──

const EVENTS = ['3x3', '2x2', '4x4', '5x5', '6x6', '7x7', '3bld', '4bld', '5bld', 'oh', 'sq1', 'pyra', 'mega', 'clock', 'skewb', 'fto', 'fmc', 'mbld'];
const METHODS = ['CFOP', 'Roux', 'ZZ', 'Petrus', 'LBL', 'Mehta', 'ZB', 'Other'];
const ROUNDS_FALLBACK = ['1', '2', '3', 'f'];
type ScrambleField = 'wca' | 'optimal' | 'generic';
// 打乱未公示(拿不到真实分组)时的兜底分组选项:A~Z。
const ALPHA_GROUPS = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));

const SOLVE_NUM_CAP_BY_FORMAT: Record<RoundFormat, number> = {
  '1': 1, '2': 2, '3': 3, '5': 5, 'a': 5, 'm': 3, 'h': 30,
};

// 复用以前的填写:从一条已有复盘里抽出的元数据字段。刻意排除每把都变的
// 成绩(rawTime)/单次(value)/单次纪录/三类打乱/解法,以及「第几把」
// —— 带上 # 会触发表单的自动获取,用那条数据回填那几项,违背保持空白的本意。
const REUSE_KEYS: (keyof ReconSolve)[] = [
  'official', 'event', 'method',
  'person', 'personId', 'personCountry', 'coPersons',
  'comp', 'compWcaId', 'country', 'city',
  'round', 'groupId', 'date',
  'average', 'aoType', 'regionalAverageRecord',
  'cube', 'videoUrl', 'note', 'caption',
  'reconer', 'reconerId', 'reconDate',
  'visibility',
];
// 可见性选项:公开列出 / 不公开列出(仅直链)/ 私享(仅本人)。值入 recons.visibility。
const VISIBILITY_OPTIONS = [
  { value: 'public', title: { zh: '公开', en: 'Public' }, desc: { zh: '所有人都能在复盘列表里发现', en: 'Anyone can find it in the reconstruction list' } },
  { value: 'unlisted', title: { zh: '不公开列出', en: 'Unlisted' }, desc: { zh: '不进列表,但有链接的人都能看', en: 'Not listed, but anyone with the link can view' } },
  { value: 'private', title: { zh: '私享', en: 'Private' }, desc: { zh: '只有你自己能看', en: 'Only you can view' } },
] as const;

// 同选手 + 同打乱重复提交时,必须二选一说明原因(值入 recons.dup_reason);占位打乱 '?' 已豁免不判重。
const DUP_REASON_OPTIONS = [
  { value: 'repeat_scramble', label: { zh: '重复打乱', en: 'Repeat scramble' } },
  { value: 'different_comp', label: { zh: '不同比赛(极小概率)', en: 'Different competition (rare)' } },
] as const;
// 其中带可见高亮标记的字段(纯值 / 自动获取字段不标)
const REUSE_MARK_KEYS = [
  'person', 'event', 'official', 'comp', 'coPersons',
  'round', 'groupId', 'date',
  'videoUrl', 'method', 'cube', 'note',
  'reconer', 'reconDate',
];
// 选择器回填时不覆盖的字段:复盘者 / 复盘日期归属当前用户(表单已自动带入),
// 不应被挑中的那条(可能是别人复盘的)冒名顶替。
const REUSE_SKIP_ON_PICK = new Set<string>(['reconer', 'reconerId', 'reconDate']);
const hasMetaVal = (v: unknown) =>
  v != null && v !== '' && !(Array.isArray(v) && v.length === 0);
// 从一条已有复盘里抽出可复用的元数据(日期字段归一化为 yyyy-mm-dd)
function buildReuseMeta(src: Partial<ReconSolve>): Partial<ReconSolve> {
  const meta: Record<string, unknown> = {};
  for (const k of REUSE_KEYS) {
    const v = (src as Record<string, unknown>)[k];
    if (v != null) meta[k] = v;
  }
  if (typeof meta.date === 'string') meta.date = normalizeIsoDate(meta.date);
  if (typeof meta.reconDate === 'string') meta.reconDate = normalizeIsoDate(meta.reconDate);
  return meta as Partial<ReconSolve>;
}

/** N 轮赛 → round 选项数组。N=1→只有 Final,N=4→R1+R2+R3+F。 */
function roundsForCount(n: number): string[] {
  if (n <= 0) return ROUNDS_FALLBACK;
  if (n === 1) return ['f'];
  const arr: string[] = [];
  for (let i = 1; i < n; i++) arr.push(String(i));
  arr.push('f');
  return arr;
}

export default function ReconSubmitForm({ editId }: { editId?: string } = {}) {
  const communityDisabled = useInstalledCommunityDisabled();
  const router = useRouter();
  const params = useParams<{ lang?: string }>();
  const searchParams = useSearchParams();
  const sourceColors = COLOR_LETTERS.filter(color => searchParams?.get('sourceColors')?.includes(color));
  const { t, i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');

  const langPrefix = params?.lang === 'zh' || params?.lang === 'en' ? `/${params.lang}` : ((i18n.language.startsWith('zh') ? '/zh' : '/en'));

  const isEditing = !!editId;
  const fromId = !isEditing ? searchParams?.get('from') : null;
  const fromSolveNum = !isEditing ? searchParams?.get('solveNum') : null;
  const suggestTime = !isEditing ? searchParams?.get('suggestTime') : null;
  const suggestScramble = !isEditing ? searchParams?.get('suggestScramble') : null;

  const authUser = useAuthUser();
  const login = authActions.login;
  const { isMember } = useMembership();
  const requireMembership = useRequireMembership(isMember);

  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  const [submitError, setSubmitError] = useState<{ field: string; message: string } | null>(null);
  useEffect(() => {
    if (submitError) document.getElementById('recon-submit-error')?.scrollIntoView({ block: 'center' });
  }, [submitError]);
  const renderSubmitError = (field: string) => submitError?.field === field && (
    <span id="recon-submit-error" className="submit-hint submit-hint-warn" role="alert" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
      {submitError.message}
    </span>
  );
  const [videoUploadError, setVideoUploadError] = useState('');
  const [submitVideo, setSubmitVideo] = useState<SubmitVideo>();
  const [attachment, setAttachment] = useState<{ source: SubmitVideo; video: SubmitVideo; draft: string; captionText?: string }>();
  const [videoLinkDraft, setVideoLinkDraft] = useState<string>();
  const videoLinkId = useId();
  const videoLinkButton = useRef<HTMLButtonElement>(null);
  const hostedVideo = useRef<{ video: SubmitVideo; url: string }>(undefined);
  const [videoReview, setVideoReview] = useState<VideoReview>();
  const [timedVideo, setTimedVideo] = useState<{ review: VideoReview; result: VerifiedVideoDraft }>();
  const [appliedVideo, setAppliedVideo] = useState<{ review: VideoReview; scramble: string; solution: string; closeReview: boolean; video?: File }>();
  const [inferredOpening, setInferredOpening] = useState<{ draft: string; scramble: string }>();
  const syncedVideo = useRef<typeof appliedVideo>(undefined);
  const closingVideoReview = useRef<VideoReview>(undefined);
  const videoReviewDialogRef = useRef<{ close: () => void }>(null);
  const localVideoInputRef = useRef<HTMLInputElement>(null);
  const [loadingEdit, setLoadingEdit] = useState(isEditing || !!fromId);
  const [flagVer, setFlagVer] = useState(flagDataVersion());

  // auth-store reads localStorage synchronously, so the server renders the
  // logged-out login gate while the hydrated client renders the form → DOM
  // mismatch. Gate on mount so the first client render matches the server
  // (login gate), then swap to real auth state. Same pattern as WcaAuth.tsx.
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    loadFlagData().then(v => { if (v !== flagVer) setFlagVer(v); });
  }, [flagVer]);

  const solutionFieldRef = useRef<ReconSolutionFieldHandle>(null);
  const timingFieldId = useId();
  const unsolvedReasonRef = useRef<HTMLTextAreaElement>(null);
  const solverUserTouched = useRef(false);

  const [draftForm, setForm] = useState<Partial<ReconSolve>>({
    official: 'wca',
    visibility: 'public',
    event: '3x3',
    method: 'CFOP',
    person: '',
    personId: '',
    personCountry: '',
    coPersons: [],
    comp: '',
    compWcaId: '',
    country: '',
    round: '',
    rawTime: undefined,
    average: undefined,
    solution: '',
    wcaScramble: '',
    optimalScramble: '',
    scramble: '',
    caption: '',
    note: '',
    videoUrl: '',
    cube: '',
    reconer: authUser?.name ?? '',
    reconerId: authUser?.wcaId ?? '',
    regionalSingleRecord: '',
    regionalAverageRecord: '',
    aoType: '',
  });

  const editViewerKey = authUser ? `${ownerKey(authUser.uid, authUser.wcaId)}:${hasAdminAccess(authUser)}` : 'guest';
  const [loadedEdit, setLoadedEdit] = useState<{ id: string; viewerKey: string; solve: Partial<ReconSolve> } | null>(null);
  const [editLoadError, setEditLoadError] = useState(false);
  const loadedSolve = loadedEdit && loadedEdit.id === editId && loadedEdit.viewerKey === editViewerKey ? loadedEdit.solve : null;
  const readOnly = isEditing && (!loadedSolve || !authUser || (!hasAdminAccess(authUser)
    && loadedSolve.addedById !== ownerKey(authUser.uid, authUser.wcaId)));
  // Viewers see the saved record, never values filled in by editing-only effects.
  const baseForm = readOnly && loadedSolve ? loadedSolve : draftForm;
  const { personId, compWcaId, event, round } = baseForm;
  const groupOptionsKey = JSON.stringify([compWcaId, event, round]);
  const [publishedGroups, setPublishedGroups] = useState<{ key: string; groups: string[] } | null>(null);
  const groupOptions = publishedGroups?.key === groupOptionsKey ? publishedGroups.groups : null;
  const roundGroupKey = !isEditing && baseForm.official === 'wca' && personId && compWcaId && event && round
    && groupOptions && groupOptions.length > 1
    ? JSON.stringify([editViewerKey, personId, compWcaId, event, round]) : null;
  const [resolvedRoundGroup, setResolvedRoundGroup] = useState<{ key: string; group: string | null } | null>(null);
  const inheritedGroup = roundGroupKey && resolvedRoundGroup?.key === roundGroupKey && resolvedRoundGroup.group
    && groupOptions?.includes(resolvedRoundGroup.group) ? resolvedRoundGroup.group : null;
  const roundGroupPending = !!roundGroupKey && !baseForm.groupId && resolvedRoundGroup?.key !== roundGroupKey;
  const form = withInheritedRoundGroup(baseForm, inheritedGroup);

  useEffect(() => {
    if (!roundGroupKey || !personId || !compWcaId || !event || !round) return;
    let active = true;
    const isSameRound = (solve: ReconSolve) => solve.official === 'wca' && solve.personId === personId
      && solve.compWcaId === compWcaId && solve.event === event && solve.round === round;

    void listRecons(personId).then(async solves => {
      if (!active) return;
      // The compact list can omit groupId. Read the matching records for their saved groups.
      const groups = await Promise.all(solves.filter(isSameRound).map(async solve => {
        const entry = solve.groupId ? solve : await getRecon(solve.id);
        if (!active || !isSameRound(entry)) return null;
        if (entry.groupId) return entry.groupId;
        return entry.solveNum == null ? null
          : fetchMatchingScrambleGroup(compWcaId, event, round, entry.solveNum, getReconScramble(entry));
      }));
      const knownGroups = [...new Set(groups.filter(group => group !== null))];
      if (active) setResolvedRoundGroup({ key: roundGroupKey, group: knownGroups.length === 1 ? knownGroups[0] : null });
    }).catch(() => {
      if (active) setResolvedRoundGroup({ key: roundGroupKey, group: null });
    });
    return () => { active = false; };
  }, [roundGroupKey, personId, compWcaId, event, round]);

  useEffect(() => {
    if (isEditing || fromId) return;
    setForm(prev => prev.date ? prev : { ...prev, date: toLocalIsoDate() });
  }, [isEditing, fromId]);

  const [timeInput, setTimeInput] = useState('');
  const [avgInput, setAvgInput] = useState('');
  const [execInput, setExecInput] = useState('');
  // Scope the warning to this exact request, including the debounce window and A → B → A edits.
  const duplicateQuery = useMemo(() => ({
    viewer: editViewerKey,
    params: {
      personId: form.personId,
      person: form.person,
      wcaScramble: form.wcaScramble,
      optimalScramble: form.optimalScramble,
      scramble: form.scramble,
      excludeId: isEditing && editId ? Number(editId) : undefined,
    },
  }), [editViewerKey, form.personId, form.person, form.wcaScramble, form.optimalScramble, form.scramble, isEditing, editId]);
  const [duplicate, setDuplicate] = useState<{ query: typeof duplicateQuery; id: number } | null>(null);
  const dupId = duplicate?.query === duplicateQuery ? duplicate.id : null;
  const [unsolvedSubmissionKey, setUnsolvedSubmissionKey] = useState<string | null>(null);
  const [avgUserTouched, setAvgUserTouched] = useState(false);
  const [avgAutoSource, setAvgAutoSource] = useState<string | null>(null);
  const [avgLoading, setAvgLoading] = useState(false);
  const [timeUserTouched, setTimeUserTouched] = useState(false);
  const [timeAutoSource, setTimeAutoSource] = useState<string | null>(null);
  const [timeLoading, setTimeLoading] = useState(false);
  // 单次 (form.value) auto-fill is independent of 成绩 (timeInput): the user
  // may type a precise headline time, which must not block the official single.
  const [singleUserTouched, setSingleUserTouched] = useState(false);
  const [singleAutoSource, setSingleAutoSource] = useState<string | null>(null);
  const [singleRecordUserTouched, setSingleRecordUserTouched] = useState(false);
  const [averageRecordUserTouched, setAverageRecordUserTouched] = useState(false);
  const [recordLoading, setRecordLoading] = useState(false);
  const [recordAutoSource, setRecordAutoSource] = useState<string | null>(null);
  const loadedAvgKeySnapshot = useRef<string | null>(null);
  const loadedTimeKeySnapshot = useRef<string | null>(null);
  const loadedRecordKeySnapshot = useRef<string | null>(null);
  const avgAutoFilledRef = useRef(false);
  const timeAutoFilledRef = useRef(false);
  const singleAutoFilledRef = useRef(false);
  // WCA official scramble auto-fill (by comp / event / round / group / #).
  const [scrambleUserTouched, setScrambleUserTouched] = useState(false);
  const [scrambleAutoSource, setScrambleAutoSource] = useState<string | null>(null);
  const [scrambleLoading, setScrambleLoading] = useState(false);
  const loadedScrambleKeySnapshot = useRef<string | null>(null);
  const scrambleAutoFilledRef = useRef(false);
  // 最优打乱(同态项目本地 333opt/puzzles 管道预计算入 PG)随 WCA 打乱一起自动填充。
  const [optimalUserTouched, setOptimalUserTouched] = useState(false);
  const [optimalAutoSource, setOptimalAutoSource] = useState<string | null>(null);
  const optimalAutoFilledRef = useRef(false);
  const [scrambleField, setScrambleField] = useState<ScrambleField>('wca');
  const scrambleInputRef = useRef<HTMLTextAreaElement>(null);
  // 移动端虚拟键盘跟随焦点:三类打乱 / 解法中当前激活的输入框。
  const [activeVkbField, setActiveVkbField] = useState<'wca' | 'optimal' | 'generic' | 'solution' | null>(null);
  const [compRounds, setCompRounds] = useState<Record<string, RoundFormat[]> | null>(null);
  const isMobile = useIsMobile();

  // FMC(最少步)的 成绩/单次 是步数(正整数),不是时间:自动填充会把 24 步当秒
  // 格式化成 "24.00",手输也可能带小数/负号。统一收敛成正整数字符串(保留 DNF/DNS
  // 文字单次),并在输入框上限制为正整数。
  const isFmc = form.event === 'fmc';
  const toFmcInt = (raw: string): string => {
    const t = raw.trim();
    if (/^(dnf|dns)$/i.test(t)) return t.toUpperCase();
    const n = parseFloat(t.replace(/[^0-9.]/g, ''));
    return Number.isFinite(n) ? String(Math.floor(n)) : '';
  };

  // 复用以前的填写:reuseOpen = 选择器弹窗开关;
  // reusedFields = 当前被「复用」带入、尚未编辑的字段 key(用于高亮标记)。
  const [reuseOpen, setReuseOpen] = useState(false);
  const [reusedFields, setReusedFields] = useState<Set<string>>(() => new Set());
  // 「对照各组打乱」弹窗:拿不准分组时列出各组同把打乱比对认领。
  const [groupCompareOpen, setGroupCompareOpen] = useState(false);

  const pruneReused = useCallback((keys: string | string[]) => {
    setReusedFields(prev => {
      if (prev.size === 0) return prev;
      const arr = Array.isArray(keys) ? keys : [keys];
      let changed = false;
      const next = new Set(prev);
      for (const k of arr) if (next.delete(k)) changed = true;
      return changed ? next : prev;
    });
  }, []);

  const timingOnly = !(form.solution || '').trim() && (form.pickupTime != null || form.putdownTime != null);
  const timingPairRequired = form.pickupTime != null || form.putdownTime != null;

  const completionScramble = getReconScramble(form);
  const draftOwner = JSON.stringify([authUser?.uid, editId, fromId]);
  const draftIdentity = videoDraftKey(draftOwner, form);
  const needsUnsolvedReason = !timingOnly && unsolvedSubmissionKey !== null
    && unsolvedSubmissionKey === JSON.stringify([draftIdentity, completionScramble, form.solution]);
  const videoScramble = normalizeReconScrambleSpacing('3x3', completionScramble);
  const canReviewVideo = !readOnly && form.event === '3x3';
  const canSelectVideo = canReviewVideo || (!readOnly && !!authUser && isMember);
  const selectedVideo = submitVideo?.owner === draftOwner && (submitVideo.source === 'link' ? canReviewVideo : canSelectVideo)
    ? submitVideo : undefined;
  const localVideo = selectedVideo?.source === 'local' ? selectedVideo : undefined;
  const currentVideo = canReviewVideo ? selectedVideo : undefined;
  const captionText = (form.solution || form.recon || '').trim();
  const videoForSubmit = isMember && attachment && attachment.source === selectedVideo && attachment.draft === draftIdentity
    && (attachment.captionText === undefined || attachment.captionText === captionText) ? attachment.video : undefined;
  function selectAttachment(video?: SubmitVideo, text?: string) {
    setAttachment(video && selectedVideo ? { source: selectedVideo, video, draft: draftIdentity, captionText: text } : undefined);
    setSubmitError(error => error?.field === 'videoUrl' ? null : error);
  }
  const videoLinkOpen = canReviewVideo && !saving && videoLinkDraft === draftIdentity;
  const videoApplied = !!appliedVideo && appliedVideo.review.video === currentVideo && appliedVideo.review.draft === draftIdentity
    && appliedVideo.scramble === videoScramble && appliedVideo.solution.trim() === form.solution?.trim();
  // A blind review starts with an empty scramble and may itself fill the generic field.
  const ownInferredScramble = !!appliedVideo && appliedVideo.review === videoReview && !videoReview?.scramble
    && !form.wcaScramble?.trim() && !form.optimalScramble?.trim() && appliedVideo.scramble === videoScramble;
  const activeVideoReview = selectedVideo && videoReview?.video === selectedVideo
    && videoReview.draft === draftIdentity && (videoReview.scramble === videoScramble || ownInferredScramble)
    ? videoReview : undefined;
  useEffect(() => {
    if (videoReview && !activeVideoReview) setVideoReview(undefined);
  }, [videoReview, activeVideoReview]);
  const videoContext = useRef({ draftOwner, draftIdentity, readOnly, activeVideoReview, hasSolution: false });
  useLayoutEffect(() => {
    videoContext.current = {
      draftOwner, draftIdentity, readOnly, activeVideoReview,
      hasSolution: hasDraftSolution(form),
    };
    return () => {
      videoContext.current = { draftOwner: '', draftIdentity: '', readOnly: true, activeVideoReview: undefined, hasSolution: false };
    };
  }, [draftOwner, draftIdentity, readOnly, activeVideoReview, form.solution, form.solutionHtml, form.recon]);
  const setField = useCallback(<K extends keyof ReconSolve>(key: K, value: ReconSolve[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setSubmitError(error => error?.field === key
      || (error?.field === 'solution' && (key === 'pickupTime' || key === 'putdownTime'))
      || ((error?.field === 'pickupTime' || error?.field === 'putdownTime') && (key === 'pickupTime' || key === 'putdownTime' || key === 'solution'))
      || (error?.field === 'submit' && (key === 'pickupTime' || key === 'putdownTime' || key === 'solution'))
      || (error?.field === 'scramble' && (key === 'wcaScramble' || key === 'optimalScramble')) ? null : error);
    pruneReused(key as string);
  }, [pruneReused]);

  const selectVideo = (file: File | undefined, source: SubmitVideo['source'], sourceUrl?: string) => {
    if (!canSelectVideo || saving || !file) return;
    setVideoUploadError('');
    setSubmitError(error => error?.field === 'videoUrl' ? null : error);
    if (source === 'local' && (!file.size || !(file.type.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file.name)))) {
      setVideoUploadError(tr({ zh: '请选择有效的视频文件。', en: 'Choose a valid video file.' }));
      return;
    }
    const video = { file, owner: draftOwner, source, sourceUrl };
    setVideoLinkDraft(undefined);
    hostedVideo.current = undefined;
    setAttachment(undefined);
    setAppliedVideo(undefined);
    setSubmitVideo(video);
    setTimedVideo(undefined);
    if (canReviewVideo || captionText) setVideoReview({ video, draft: draftIdentity, scramble: videoScramble });
  };

  const requestVideoMembership = () => {
    if (!authUser || readOnly || saving || isMember) return;
    try {
      sessionStorage.setItem('recon.membership-draft', JSON.stringify({
        path: window.location.pathname + window.location.search,
        uid: authUser.uid, at: Date.now(), form, timeInput, avgInput,
      }));
    } catch {
      setVideoUploadError(tr({ zh: '无法暂存表单，请保存内容后再开通 Pro。', en: 'Could not save this draft. Save your work before subscribing to Pro.' }));
      return;
    }
    requireMembership();
  };

  const originalScrambleLabel = {
    wca: { zh: 'WCA 真实打乱', en: 'Original WCA scramble' },
    non_wca: { zh: '非 WCA 真实打乱', en: 'Original non-WCA scramble' },
    practice: { zh: '真实打乱', en: 'Original scramble' },
  }[form.official ?? 'wca'];
  const otherScrambleLabel = { zh: '其他打乱', en: 'Other scramble' };
  const activeScrambleValue = scrambleField === 'wca'
    ? form.wcaScramble || ''
    : scrambleField === 'optimal'
      ? form.optimalScramble || ''
      : form.scramble || '';
  const activeVisibility = VISIBILITY_OPTIONS.find(
    option => option.value === (communityDisabled ? 'private' : form.visibility ?? 'public'),
  ) ?? VISIBILITY_OPTIONS[0];

  const setActiveScrambleValue = useCallback((value: string) => {
    if (scrambleField === 'wca') setField('wcaScramble', value);
    else if (scrambleField === 'optimal') setField('optimalScramble', value);
    else setField('scramble', value);
  }, [scrambleField, setField]);

  const updateActiveScramble = useCallback((value: string) => {
    if (scrambleField === 'wca') {
      setScrambleUserTouched(true);
      setScrambleAutoSource(null);
      scrambleAutoFilledRef.current = false;
    } else if (scrambleField === 'optimal') {
      setOptimalUserTouched(true);
      setOptimalAutoSource(null);
      optimalAutoFilledRef.current = false;
    }
    setActiveScrambleValue(value);
  }, [scrambleField, setActiveScrambleValue]);

  const reusedCls = (key: string) => (reusedFields.has(key) ? ' submit-field--reused' : '');

  // ── Edit-mode load ──
  useEffect(() => {
    if (!isEditing || !editId) return;
    let active = true;
    setLoadingEdit(true);
    setEditLoadError(false);
    setLoadedEdit(null);
    getRecon(Number(editId)).then(solve => {
      if (!active) return;
      const normalized = {
        ...solve,
        videoUrl: normalizeReconVideoUrls(solve.videoUrl || ''),
        date: normalizeIsoDate(solve.date),
        reconDate: normalizeIsoDate(solve.reconDate),
        wcaScramble: normalizeReconScrambleSpacing(solve.event, solve.wcaScramble || ''),
        optimalScramble: normalizeReconScrambleSpacing(solve.event, solve.optimalScramble || ''),
        scramble: normalizeReconScrambleSpacing(solve.event, solve.scramble || ''),
      };
      setLoadedEdit({ id: editId, viewerKey: editViewerKey, solve: normalized });
      setForm(normalized);
      setScrambleField(solve.optimalScramble?.trim()
        ? 'optimal'
        : solve.wcaScramble?.trim()
          ? 'wca'
          : solve.scramble?.trim()
            ? 'generic'
            : 'wca');
      const baseKey = `${solve.personId ?? ''}|${solve.event ?? ''}|${solve.comp ?? ''}|${solve.compWcaId ?? ''}|${solve.round ?? ''}`;
      loadedAvgKeySnapshot.current = baseKey;
      loadedTimeKeySnapshot.current = `${baseKey}|${solve.solveNum ?? ''}`;
      loadedRecordKeySnapshot.current = `${baseKey}|${solve.solveNum ?? ''}`;
      loadedScrambleKeySnapshot.current = `${solve.compWcaId ?? ''}|${solve.event ?? ''}|${solve.round ?? ''}|${solve.groupId ?? ''}|${solve.solveNum ?? ''}`;
      setTimeInput(formatTimeInput(solve.rawTime));
      setAvgInput(formatTimeInput(solve.average));
      setExecInput(formatTimeInput(solve.execTime));
      // Loaded recon already has its own method/cube — don't let the history-based
      // default (item 4) clobber it once personId/event are resolved.
      setMethodUserTouched(true);
      setCubeUserTouched(true);
      if (solve.solution) solutionFieldRef.current?.setText(solve.solution, solve.solutionHtml);
      setLoadingEdit(false);
    }).catch(() => {
      if (!active) return;
      setEditLoadError(true);
      setLoadingEdit(false);
    });
    return () => { active = false; };
  }, [editId, isEditing, editViewerKey]);

  // ── ?from= prefill ──
  useEffect(() => {
    if (isEditing || !fromId) return;
    setLoadingEdit(true);
    getRecon(Number(fromId)).then(src => {
      const targetSolveNum = fromSolveNum ? Number(fromSolveNum) : undefined;
      setForm(prev => ({
        ...prev,
        official: src.official,
        event: src.event,
        method: src.method,
        person: src.person,
        personId: src.personId,
        personCountry: src.personCountry,
        coPersons: src.coPersons,
        comp: src.comp,
        compWcaId: src.compWcaId,
        country: src.country,
        round: src.round,
        groupId: src.groupId,
        date: normalizeIsoDate(src.date),
        average: src.average,
        regionalAverageRecord: src.regionalAverageRecord,
        reconer: authUser?.name ?? src.reconer,
        reconerId: authUser?.wcaId ?? src.reconerId,
        reconDate: normalizeIsoDate(src.reconDate),
        solveNum: targetSolveNum ?? prev.solveNum,
        cube: src.cube,
        videoUrl: normalizeReconVideoUrls(src.videoUrl || ''),
      }));
      const fromBaseKey = `${src.personId ?? ''}|${src.event ?? ''}|${src.comp ?? ''}|${src.compWcaId ?? ''}|${src.round ?? ''}`;
      loadedAvgKeySnapshot.current = fromBaseKey;
      loadedTimeKeySnapshot.current = `${fromBaseKey}|${targetSolveNum ?? src.solveNum ?? ''}`;
      loadedRecordKeySnapshot.current = `${fromBaseKey}|${targetSolveNum ?? src.solveNum ?? ''}`;
      if (src.average != null) setAvgInput(formatTimeInput(src.average));
      if (suggestTime) {
        const n = parseFloat(suggestTime);
        if (!isNaN(n) && n > 0) {
          const formatted = formatTimeInput(n);
          setTimeInput(formatted);
          setForm(prev => ({ ...prev, value: formatted }));
        }
      }
      if (suggestScramble) {
        setForm(prev => ({
          ...prev,
          wcaScramble: normalizeReconScrambleSpacing(src.event, suggestScramble),
        }));
      }
      // Same-round prefill already carried over method/cube from the source recon.
      setMethodUserTouched(true);
      setCubeUserTouched(true);
      setLoadingEdit(false);
    }).catch(() => setLoadingEdit(false));
  }, [fromId, fromSolveNum, isEditing, authUser, suggestTime, suggestScramble]);

  // ── URL-driven WCA / optimal / generic scramble + alg decode (mount only, create mode) ──
  useEffect(() => {
    if (isEditing || fromId) return;
    const scramble = decodeUrlAlg(searchParams?.get('scramble') || '');
    const optimal = decodeUrlAlg(searchParams?.get('optimal') || '');
    const generic = decodeUrlAlg(searchParams?.get('generic') || '');
    const solution = decodeUrlAlg(searchParams?.get('alg') || '');
    const markup = sanitizeAlgHtml(searchParams?.get('algHtml') || '');
    const solutionHtml = markup && algHtmlText(markup) === solution ? markup : '';
    if (!scramble && !optimal && !generic && !solution) return;
    if (optimal) setScrambleField('optimal');
    else if (scramble) setScrambleField('wca');
    else if (generic) setScrambleField('generic');
    setForm(prev => ({
      ...prev,
      wcaScramble: scramble
        ? normalizeReconScrambleSpacing(prev.event || '3x3', scramble)
        : prev.wcaScramble || '',
      optimalScramble: optimal
        ? normalizeReconScrambleSpacing(prev.event || '3x3', optimal)
        : prev.optimalScramble || '',
      scramble: generic
        ? normalizeReconScrambleSpacing(prev.event || '3x3', generic)
        : prev.scramble || '',
      solution: solution || prev.solution || '',
      solutionHtml: solution ? solutionHtml : prev.solutionHtml,
    }));
    if (solution) solutionFieldRef.current?.setText(solution, solutionHtml);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── URL-driven event (handoff from /sim, mount only, create mode) ──
  useEffect(() => {
    if (isEditing || fromId) return;
    const ev = searchParams?.get('event');
    if (ev && EVENTS.includes(ev)) {
      setForm(prev => prev.event === ev ? prev : { ...prev, event: ev });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── WCA 成绩 prefill(选手页详细成绩「点击去复盘」带入,mount only, create 模式)──
  // 只填身份字段(选手/比赛/项目/轮次/第几把);单次/平均/纪录交给下面的自动获取逻辑
  // (按 person+comp+event+round+solveNum 抓 WCA/已录,per-event 正确)。
  useEffect(() => {
    if (isEditing || fromId) return;
    const personId = searchParams?.get('personId');
    const hasScramble = !!(searchParams?.get('scramble') || searchParams?.get('optimal') || searchParams?.get('generic'));
    if (!personId && !hasScramble) return;
    const ev = searchParams?.get('event') || '';
    const round = searchParams?.get('round') || '';
    const solveNumRaw = searchParams?.get('solveNum');
    const sn = solveNumRaw ? Number(solveNumRaw) : NaN;
    const dateRaw = searchParams?.get('date') || '';
    // official 兼容新枚举与旧书签 (?official=1)。
    const offParam = searchParams?.get('official');
    const seededOfficial: ReconOfficial | undefined =
      offParam === 'wca' || offParam === '1' ? 'wca'
      : offParam === 'non_wca' ? 'non_wca'
      : offParam === 'practice' || offParam === '0' ? 'practice'
      : undefined;
    setForm(prev => ({
      ...prev,
      official: seededOfficial ?? (!personId && hasScramble ? 'practice' : prev.official),
      event: EVENTS.includes(ev) ? ev : prev.event,
      person: searchParams?.get('person') || prev.person,
      personId: personId || prev.personId,
      personCountry: searchParams?.get('personCountry') || prev.personCountry,
      comp: searchParams?.get('comp') || prev.comp,
      compWcaId: searchParams?.get('compWcaId') || prev.compWcaId,
      country: searchParams?.get('country') || prev.country,
      round: round || prev.round,
      groupId: searchParams?.get('groupId') || prev.groupId,
      solveNum: !isNaN(sn) ? sn : prev.solveNum,
      date: dateRaw ? normalizeIsoDate(dateRaw) : prev.date,
      reconer: authUser?.name ?? prev.reconer,
      reconerId: authUser?.wcaId ?? prev.reconerId,
      // 成绩弹窗里填好的比赛视频链接(多行)→ 预填视频字段。
      videoUrl: normalizeReconVideoUrls(searchParams?.get('video') || prev.videoUrl || ''),
    }));
    // 原始成绩(罚时前的 base,秒):仅当链接带 rawTime 才覆盖「原始成绩」并锁住,
    // 防下面的自动获取把它改回含罚时的官方值;「单次」仍交给自动获取取官方值。
    const rawTimeRaw = searchParams?.get('rawTime');
    if (rawTimeRaw) {
      const n = parseFloat(rawTimeRaw);
      if (!isNaN(n) && n > 0) {
        const formatted = formatTimeInput(n);
        setTimeInput(formatted);
        setTimeUserTouched(true);
        if (seededOfficial === 'practice' && !searchParams?.get('value')) {
          setField('value', formatted);
          setSingleUserTouched(true);
        }
      }
    }
    const valueRaw = searchParams?.get('value')?.trim();
    if (valueRaw) {
      setField('value', valueRaw);
      setSingleUserTouched(true);
    }
    // 单次纪录:链接带了选手页那把的角标(PR119 / 区域纪录)→ 预填并锁住,
    // 防自动获取按「该轮最佳把」重算把它清空(点的往往不是最佳把)。
    const singleRecordRaw = searchParams?.get('singleRecord');
    if (singleRecordRaw) {
      setField('regionalSingleRecord', singleRecordRaw);
      setSingleRecordUserTouched(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Scramble/solution → URL (debounced) ──
  useEffect(() => {
    if (isEditing || fromId) return;
    if (typeof window === 'undefined') return;
    const timer = setTimeout(() => {
      const scr = encodeUrlAlg((form.wcaScramble || '').trim());
      const opt = encodeUrlAlg((form.optimalScramble || '').trim());
      const generic = encodeUrlAlg((form.scramble || '').trim());
      const sol = encodeUrlAlg(form.solution || '');
      // Manual history.replaceState — preserves order: existing params -> WCA -> optimal -> generic -> alg
      const url = new URL(window.location.href);
      const next = new URLSearchParams();
      for (const [k, v] of url.searchParams) {
        if (k === 'scramble' || k === 'optimal' || k === 'generic' || k === 'alg' || k === 'algHtml') continue;
        next.append(k, v);
      }
      if (scr) next.set('scramble', scr);
      if (opt) next.set('optimal', opt);
      if (generic) next.set('generic', generic);
      if (sol) next.set('alg', sol);
      if (form.solutionHtml && form.solutionHtml !== escapeAlgText(form.solution || '')) next.set('algHtml', form.solutionHtml);
      const qs = next.toString();
      const newHref = url.pathname + (qs ? '?' + qs : '') + url.hash;
      if (newHref !== url.pathname + url.search + url.hash) {
        // EXEMPT from nuqs: this writes a user-shareable cubedb-style deep link
        // whose exact shape is a contract — params are encodeUrlAlg-serialized
        // (space→_, '→-, asymmetric in // comments) and existing params are kept
        // verbatim first, then scramble→optimal→alg. nuqs's parseAsString would
        // percent-encode instead, changing the link format; and this write is
        // hard-gated off in edit / ?from= prefill modes (an always-on
        // useQueryStates hook can't reproduce that suppression).
        // eslint-disable-next-line no-restricted-syntax, no-restricted-globals
        window.history.replaceState(window.history.state, '', newHref);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [form.wcaScramble, form.optimalScramble, form.scramble, form.solution, form.solutionHtml, isEditing, fromId]);

  // ── Merged official+live WCA results for the current solver ──
  // Same official (fetchWcaPersonResults/fetchWcaPersonCompetitions) + live
  // (fetchWcaPersonLiveResults/wca_live_person_results) + mergePersonLive pipeline
  // /wca/persons/[wcaId] already uses for its results tab. Powers: the comp-history
  // dropdown restriction (once event is also known) and the live-results fallback
  // for time/record auto-fill when a very recent comp isn't WCA-posted yet.
  const [personMerged, setPersonMerged] = useState<{ results: WcaResultRow[]; comps: WcaCompetition[] } | null>(null);
  useEffect(() => {
    if (!form.personId) { setPersonMerged(null); return; }
    let cancelled = false;
    void personRoundHistory(form.personId).then(history => {
      if (!cancelled) setPersonMerged(history);
    });
    return () => { cancelled = true; };
  }, [form.personId]);

  // Full comp index (id → events) from all_past_comps.json — same source /wca/comp
  // reads. personCompOptions is built from WCA person results, which carry no
  // `events`; without this, isCancelledComp() would false-flag every >60-day-old
  // comp as cancelled (empty events == cancelled heuristic). loadComps() is
  // module-cached (CompPicker calls it too), so this adds no extra fetch.
  const [compEventsById, setCompEventsById] = useState<Map<string, string[]> | null>(null);
  useEffect(() => {
    let cancelled = false;
    loadComps()
      .then(list => { if (!cancelled) setCompEventsById(new Map(list.map(c => [c.id, c.events ?? []]))); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // Competitions this solver has actually competed in for the selected event
  // (newest first) — restricts the CompPicker dropdown instead of the full index.
  const personCompOptions = useMemo<Comp[] | undefined>(() => {
    if (!personMerged || !form.event) return undefined;
    const wcaEventId = toWcaEventId(form.event);
    const compById = new Map(personMerged.comps.map(c => [c.id, c]));
    const seen = new Set<string>();
    const list: Comp[] = [];
    for (const r of personMerged.results) {
      if (r.event_id !== wcaEventId || seen.has(r.competition_id)) continue;
      const c = compById.get(r.competition_id);
      if (!c) continue;
      seen.add(r.competition_id);
      // Backfill events from all_past_comps so isCancelledComp() judges these the
      // same way /wca/comp does. If a very recent comp isn't in the dump yet (empty
      // or missing), fall back to the current event — the solver has a posted result
      // here, so the comp definitely ran and wasn't cancelled.
      const dumpEvents = compEventsById?.get(c.id);
      list.push({
        id: c.id, name: c.name, city: c.city,
        country: (c.country_iso2 || '').toLowerCase(),
        start_date: c.start_date, end_date: c.end_date,
        events: dumpEvents && dumpEvents.length > 0 ? dumpEvents : [form.event],
      });
    }
    list.sort((a, b) => (b.start_date || '').localeCompare(a.start_date || ''));
    return list.length > 0 ? list : undefined;
  }, [personMerged, form.event, compEventsById]);

  // ── Method / cube history for this solver + event (defaults + datalist options) ──
  const [methodCubeHistory, setMethodCubeHistory] = useState<{ methods: string[]; cubes: string[] } | null>(null);
  const [methodUserTouched, setMethodUserTouched] = useState(false);
  const [editingMethod, setEditingMethod] = useState(false);
  const [cubeUserTouched, setCubeUserTouched] = useState(false);
  useEffect(() => {
    if (isEditing || fromId) return;
    const method = searchParams?.get('method');
    if (method && METHODS.includes(method)) {
      setForm(prev => ({ ...prev, method }));
      setMethodUserTouched(true);
    }
    const cube = searchParams?.get('cube')?.trim();
    if (cube) {
      setForm(prev => ({ ...prev, cube }));
      setCubeUserTouched(true);
    }
    // Match the scramble and solution handoff, which only seeds a new form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!form.personId || !form.event) { setMethodCubeHistory(null); return; }
    let cancelled = false;
    fetchMethodCubeHistory(form.personId, form.event).then(h => { if (!cancelled) setMethodCubeHistory(h); });
    return () => { cancelled = true; };
  }, [form.personId, form.event]);
  // Default to this solver's most-recently-used method/cube for the event —
  // only into fields the user hasn't touched, and never over a "复用以前的填写" pick.
  useEffect(() => {
    if (!methodCubeHistory) return;
    if (!methodUserTouched && !reusedFields.has('method') && methodCubeHistory.methods[0] && form.method !== methodCubeHistory.methods[0]) {
      setField('method', methodCubeHistory.methods[0]);
    }
    if (!cubeUserTouched && !reusedFields.has('cube') && methodCubeHistory.cubes[0] && form.cube !== methodCubeHistory.cubes[0]) {
      setField('cube', methodCubeHistory.cubes[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [methodCubeHistory, methodUserTouched, cubeUserTouched, reusedFields]);

  // ── CompPicker handlers ──
  const applyPickedComp = useCallback((c: Comp) => {
    setForm(prev => ({
      ...prev,
      comp: c.name,
      compWcaId: c.id,
      country: (c.country || '').toLowerCase(),
      date: c.start_date,
    }));
    pruneReused(['comp', 'date']);
  }, [pruneReused]);

  const clearPickedComp = useCallback(() => {
    setForm(prev => ({ ...prev, comp: '', compWcaId: '', country: '', date: '' }));
    pruneReused(['comp', 'date']);
  }, [pruneReused]);

  // ── 复用以前的填写 ──
  // 从选择器挑中的一条复盘回填元数据:抽出可复用字段,跳过复盘者 / 复盘日期
  // (归当前用户,表单已带入),设平均输入并高亮带入字段。
  const applyReuse = useCallback((solve: Partial<ReconSolve>) => {
    const meta = buildReuseMeta(solve) as Record<string, unknown>;
    const applied: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(meta)) {
      if (!REUSE_SKIP_ON_PICK.has(k)) applied[k] = v;
    }
    setForm(prev => ({ ...prev, ...applied }));
    if (applied.average != null) setAvgInput(formatTimeInput(applied.average as number));
    const marks = new Set<string>();
    for (const k of REUSE_MARK_KEYS) {
      if (!REUSE_SKIP_ON_PICK.has(k) && hasMetaVal(applied[k])) marks.add(k);
    }
    setReusedFields(marks);
    setReuseOpen(false);
  }, []);

  // ── Live solution stats ──
  const stats = useMemo(() => {
    if (!form.solution) return null;
    const isBld = isBldEvent(form.event ?? '');
    const time = (isBld ? form.execTime : form.rawTime) ?? 0;
    return computeAllStats(form.solution, time, form.event);
  }, [form.solution, form.rawTime, form.execTime, form.event]);

  // ── Time / avg parse ──
  useEffect(() => {
    setField('rawTime', optionalTime(timeInput));
  }, [timeInput, setField]);

  useEffect(() => {
    setField('average', optionalTime(avgInput));
  }, [avgInput, setField]);

  useEffect(() => {
    if (isBldEvent(form.event ?? '')) setField('execTime', optionalTime(execInput));
  }, [execInput, form.event, setField]);

  // ── BLD memo = raw − exec ──
  useEffect(() => {
    if (!isBldEvent(form.event ?? '')) return;
    const raw = form.rawTime;
    const exec = form.execTime;
    if (raw == null || exec == null) {
      setField('memoTime', undefined);
      return;
    }
    const memo = raw - exec;
    setField('memoTime', memo >= 0 ? Number(memo.toFixed(3)) : undefined);
  }, [form.rawTime, form.execTime, form.event, setField]);

  // ── Clear BLD fields when switching to non-BLD ──
  useEffect(() => {
    if (isBldEvent(form.event ?? '')) return;
    if (execInput !== '') setExecInput('');
    if (form.execTime != null) setField('execTime', undefined);
    if (form.memoTime != null) setField('memoTime', undefined);
  }, [form.event, execInput, form.execTime, form.memoTime, setField]);

  // ── Comp change → fetch WCIF rounds ──
  useEffect(() => {
    if (!form.compWcaId) { setCompRounds(null); return; }
    let cancelled = false;
    fetchCompRounds(form.compWcaId).then(rounds => {
      if (!cancelled) setCompRounds(rounds);
    });
    return () => { cancelled = true; };
  }, [form.compWcaId]);

  // ── Comp / event / round change → resolve scramble groups ──
  // 单分组自动填入；多分组沿用同轮已有复盘或由当前把的打乱反查。
  useEffect(() => {
    if (!compWcaId || !event || !round) return;
    let cancelled = false;
    fetchScrambleGroups(compWcaId, event, round).then(groups => {
      if (cancelled) return;
      const list = groups ?? [];
      setPublishedGroups({ key: groupOptionsKey, groups: list });
      setForm(prev => {
        if (list.length === 1 && prev.groupId !== list[0]) return { ...prev, groupId: list[0] };
        if (list.length > 1 && prev.groupId && !list.includes(prev.groupId)) return { ...prev, groupId: '' };
        return prev;
      });
    });
    return () => { cancelled = true; };
  }, [compWcaId, event, round, groupOptionsKey]);

  const groupMatchScramble = getReconScramble(form);
  // Automatic scrambles follow the selected group, not the other way around:
  // a competitor can use different groups for different attempts in one round.
  // Match the provenance of getReconScramble's preferred field so a manually
  // entered/loaded optimal scramble still protects its reconstruction state.
  const groupMatchScrambleAutoFilled = form.optimalScramble
    ? optimalAutoFilledRef.current
    : form.wcaScramble ? scrambleAutoFilledRef.current : false;
  const groupMatchKey = JSON.stringify([form.compWcaId, form.event, form.round, form.solveNum, groupMatchScramble]);
  const [groupMatch, setGroupMatch] = useState<{ key: string; group: string | null } | null>(null);
  const needsGroupMatch = !!(form.compWcaId && form.event && form.round && form.solveNum
    && !groupMatchScrambleAutoFilled && groupMatchScramble.trim() && groupOptions && groupOptions.length > 1);
  const groupMatchPending = needsGroupMatch && groupMatch?.key !== groupMatchKey;
  const matchedGroup = needsGroupMatch && groupMatch?.key === groupMatchKey ? groupMatch.group : null;
  const selectableGroups = groupMatchPending ? [] : matchedGroup ? [matchedGroup] : undefined;
  const [rejectedGroupKey, setRejectedGroupKey] = useState<string | null>(null);
  const selectGroup = (group: string) => {
    if (groupMatchPending) return;
    if (matchedGroup && group !== matchedGroup) {
      setRejectedGroupKey(groupMatchKey);
      return;
    }
    setRejectedGroupKey(null);
    setField('groupId', group);
  };
  useEffect(() => {
    const { compWcaId, event, round, solveNum } = form;
    if (!needsGroupMatch || !compWcaId || !event || !round || !solveNum) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void fetchMatchingScrambleGroup(compWcaId, event, round, solveNum, groupMatchScramble).then(group => {
        if (cancelled) return;
        setGroupMatch({ key: groupMatchKey, group });
        if (!group) return;
        setForm(prev => {
          // Existing selections must agree with the scramble, but stale lookups
          // must never update a newer solve or scramble.
          if (prev.groupId === group || prev.compWcaId !== compWcaId || prev.event !== event
            || prev.round !== round || prev.solveNum !== solveNum
            || getReconScramble(prev) !== groupMatchScramble) return prev;
          return { ...prev, groupId: group };
        });
      });
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [form.compWcaId, form.event, form.round, form.solveNum, groupMatchScramble, groupMatchKey, needsGroupMatch]);

  const eventRoundFormats = useMemo<RoundFormat[] | null>(() => {
    if (!compRounds || !form.event) return null;
    const wcaId = toWcaEventId(form.event);
    const arr = compRounds[wcaId];
    return (arr && arr.length > 0) ? arr : null;
  }, [compRounds, form.event]);

  const [roundStyle, setRoundStyle] = useState<'stage' | 'number' | null>(null);
  const selectedRoundStyle = roundStyle ?? (form.round ? (ROUNDS_FALLBACK.includes(form.round) ? 'stage' : 'number') : null);
  const roundOptions = useMemo(() => {
    if (!eventRoundFormats) return ROUNDS_FALLBACK;
    return roundsForCount(eventRoundFormats.length);
  }, [eventRoundFormats]);

  useEffect(() => {
    if (!form.round || form.official === 'non_wca') return;
    if (!roundOptions.includes(form.round)) {
      setField('round', roundOptions[roundOptions.length - 1]);
    }
  }, [roundOptions, form.round, form.official, setField]);

  const solveNumOptions = useMemo(() => {
    let max = form.event ? attemptsPerRound(form.event) : 5;
    if (eventRoundFormats && form.round) {
      const idx = form.round === 'f' ? eventRoundFormats.length - 1 : Number(form.round) - 1;
      const fmt = eventRoundFormats[idx];
      if (fmt) max = SOLVE_NUM_CAP_BY_FORMAT[fmt];
    }
    return Array.from({ length: max }, (_, i) => i + 1);
  }, [form.event, form.round, eventRoundFormats]);

  // ── Avg auto-fetch ──
  useEffect(() => {
    if (form.official === 'practice') return;
    if (avgUserTouched) return;
    if (!form.personId || !form.event || !form.round) return;
    if (!form.comp && !form.compWcaId) return;

    const currentKey = `${form.personId}|${form.event}|${form.comp ?? ''}|${form.compWcaId ?? ''}|${form.round}`;
    if (loadedAvgKeySnapshot.current === currentKey) return;
    loadedAvgKeySnapshot.current = null;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setAvgLoading(true);
      let foundAvg: number | null = null;
      let foundSource: string | null = null;
      try {
        if (form.comp) {
          try {
            const all = await listRecons(form.personId);
            if (cancelled) return;
            const sibling = all.find(s =>
              s.event === form.event &&
              s.comp === form.comp &&
              s.round === form.round &&
              (!isEditing || s.id !== Number(editId)) &&
              s.average != null
            );
            if (sibling && sibling.average != null) {
              foundAvg = sibling.average;
              foundSource = (isZh ? `自动:同轮 #${sibling.solveNum ?? '?'}` : `auto: same round #${sibling.solveNum ?? '?'}`);
            }
          } catch { /* fall through */ }
        }
        if (foundAvg == null && form.compWcaId) {
          try {
            const att = await fetchAttempts(form.compWcaId, form.event!, form.round!, form.personId!);
            if (cancelled) return;
            if (att) {
              const a = computeWcaAverage(att, form.event!);
              if (a != null) {
                foundAvg = a;
                foundSource = tr({ zh: '自动:WCA', en: 'auto: WCA'
                });
              }
            }
          } catch { /* fall through */ }
        }
        if (foundAvg == null && form.compWcaId) {
          try {
            const att = await fetchCubingAttempts(form.compWcaId, form.event!, form.round!, form.personId!);
            if (cancelled) return;
            if (att) {
              const a = computeWcaAverage(att, form.event!);
              if (a != null) {
                foundAvg = a;
                foundSource = tr({ zh: '自动:cubing.com', en: 'auto: cubing.com'
                });
              }
            }
          } catch { /* fall through */ }
        }
        // 官方 + cubing.com 都没有(比如刚结束、WCA 还没公示赛果的比赛)→ 回退到本站
        // 自己的直播成绩管道(wca_live_person_results,/wca/persons 页已在用同一份)。
        if (foundAvg == null && form.compWcaId && personMerged) {
          const wcaEventId = toWcaEventId(form.event!);
          const liveRow = personMerged.results.find(r =>
            r.competition_id === form.compWcaId && r.event_id === wcaEventId && r.live &&
            matchRoundType(form.round!, r.round_type_id)
          );
          if (liveRow) {
            const attempts = liveRow.attempts.map(v => (v === 0 ? null : v < 0 ? v : v / 100));
            const a = computeWcaAverage(attempts, form.event!);
            if (a != null) {
              foundAvg = a;
              foundSource = tr({ zh: '自动:直播', en: 'auto: live' });
            }
          }
        }
        if (cancelled) return;
        if (foundAvg != null) {
          setAvgInput(formatTimeInput(foundAvg));
          setAvgAutoSource(foundSource);
          avgAutoFilledRef.current = true;
        } else {
          if (avgAutoFilledRef.current) setAvgInput('');
          setAvgAutoSource(null);
          avgAutoFilledRef.current = false;
        }
      } finally {
        if (!cancelled) setAvgLoading(false);
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); setAvgLoading(false); };
  }, [form.official, form.personId, form.event, form.comp, form.compWcaId, form.round, avgUserTouched, isEditing, editId, isZh, personMerged]);

  // ── Single-time auto-fetch (fills 成绩 + 单次 independently) ──
  useEffect(() => {
    if (form.official === 'practice') return;
    if (timeUserTouched && singleUserTouched) return;
    if (!form.personId || !form.event || !form.round || form.solveNum == null) return;
    if (!form.comp && !form.compWcaId) return;

    const currentKey = `${form.personId}|${form.event}|${form.comp ?? ''}|${form.compWcaId ?? ''}|${form.round}|${form.solveNum}`;
    if (loadedTimeKeySnapshot.current === currentKey) return;
    loadedTimeKeySnapshot.current = null;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setTimeLoading(true);
      let foundTime: number | null = null;
      let foundSource: string | null = null;
      const idx = (form.solveNum ?? 1) - 1;
      try {
        if (form.comp) {
          try {
            const all = await listRecons(form.personId);
            if (cancelled) return;
            const sibling = all.find(s =>
              s.event === form.event &&
              s.comp === form.comp &&
              s.round === form.round &&
              s.solveNum === form.solveNum &&
              (!isEditing || s.id !== Number(editId)) &&
              s.rawTime != null
            );
            if (sibling && sibling.rawTime != null) {
              foundTime = sibling.rawTime;
              foundSource = tr({ zh: '自动:已录', en: 'auto: existing'
            });
            }
          } catch { /* fall through */ }
        }
        if (foundTime == null && form.compWcaId) {
          try {
            let attempts = await fetchAttempts(form.compWcaId, form.event!, form.round!, form.personId!);
            let label = 'WCA';
            if (!attempts) {
              attempts = await fetchCubingAttempts(form.compWcaId, form.event!, form.round!, form.personId!);
              label = 'cubing.com';
            }
            if (cancelled) return;
            if (attempts) {
              const v = attempts[idx];
              // v may be a DNF/DNS sentinel (negative); still counts as "found".
              if (v != null) {
                foundTime = v;
                foundSource = (isZh ? `自动:${label}` : `auto: ${label}`);
              }
            }
          } catch { /* fall through */ }
        }
        // 官方 + cubing.com 都没有 → 回退到本站自己的直播成绩管道(同 avg 的回退)。
        if (foundTime == null && form.compWcaId && personMerged) {
          const wcaEventId = toWcaEventId(form.event!);
          const liveRow = personMerged.results.find(r =>
            r.competition_id === form.compWcaId && r.event_id === wcaEventId && r.live &&
            matchRoundType(form.round!, r.round_type_id)
          );
          if (liveRow) {
            const liveAttempts = liveRow.attempts.map(v => (v === 0 ? null : v < 0 ? v : v / 100));
            const v = liveAttempts[idx];
            if (v != null) {
              foundTime = v;
              foundSource = tr({ zh: '自动:直播', en: 'auto: live' });
            }
          }
        }
        if (cancelled) return;
        if (foundTime != null) {
          // DNF/DNS sentinel (negative): no numeric raw time exists, so only
          // 单次(value) gets the literal "DNF" label; 成绩(timeInput) stays blank.
          const isSentinel = foundTime < 0;
          const formatted = isSentinel ? formatTime(foundTime) : formatTimeInput(foundTime);
          if (!timeUserTouched && !isSentinel) {
            setTimeInput(formatted);
            setTimeAutoSource(foundSource);
            timeAutoFilledRef.current = true;
          }
          if (!singleUserTouched) {
            setField('value', formatted);
            setSingleAutoSource(foundSource);
            singleAutoFilledRef.current = true;
          }
        } else {
          if (!timeUserTouched) {
            if (timeAutoFilledRef.current) setTimeInput('');
            setTimeAutoSource(null);
            timeAutoFilledRef.current = false;
          }
          if (!singleUserTouched) {
            if (singleAutoFilledRef.current) setField('value', '');
            setSingleAutoSource(null);
            singleAutoFilledRef.current = false;
          }
        }
      } finally {
        if (!cancelled) setTimeLoading(false);
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); setTimeLoading(false); };
  }, [form.official, form.personId, form.event, form.comp, form.compWcaId, form.round, form.solveNum, timeUserTouched, singleUserTouched, isEditing, editId, isZh, setField, personMerged]);

  // ── 非 WCA / 练习:单次由「原始成绩」截断千分位带出(没有 WCA/已录数据可供上面那个自动获取) ──
  useEffect(() => {
    if (form.official === 'wca') return;
    if (singleUserTouched) return;
    if (form.rawTime == null || isNaN(form.rawTime)) {
      if (timeUserTouched) setField('value', '');
      return;
    }
    if (form.rawTime < 0) {
      setField('value', formatTime(form.rawTime));
      return;
    }
    const truncated = truncateCs(form.rawTime);
    setField('value', formatTimeInput(truncated));
  }, [form.official, form.rawTime, singleUserTouched, timeUserTouched, setField]);

  // ── WCA official scramble auto-fill (by comp / event / round / group / #) ──
  // Pulls the exact scramble the player got — same data as /scramble/gen. Only
  // for official WCA comps (compWcaId set); blocked once the user types their
  // own. 多分组的轮次必须先选分组,否则不自动给打乱(避免误填到错的组)。
  useEffect(() => {
    if (scrambleUserTouched) return;
    // Resolve the existing scramble before a saved or manually selected group
    // can replace it with that group's official scramble.
    if (groupMatchPending || (matchedGroup && form.groupId !== matchedGroup)) return;
    if (!form.compWcaId || !form.event || !form.round || form.solveNum == null) return;

    // Keep loaded / URL-provided scrambles as evidence for group matching.
    // Only discard a previous automatic fill while the new group is unresolved.
    if (groupOptions === null || roundGroupPending) return;
    if (groupOptions.length > 1 && !form.groupId) {
      if (scrambleAutoFilledRef.current) setForm(prev => prev.wcaScramble ? { ...prev, wcaScramble: '' } : prev);
      if (optimalAutoFilledRef.current) setForm(prev => prev.optimalScramble ? { ...prev, optimalScramble: '' } : prev);
      setScrambleAutoSource(null);
      setOptimalAutoSource(null);
      scrambleAutoFilledRef.current = false;
      optimalAutoFilledRef.current = false;
      loadedScrambleKeySnapshot.current = null;
      return;
    }

    const currentKey = `${form.compWcaId}|${form.event}|${form.round}|${form.groupId ?? ''}|${form.solveNum}`;
    if (loadedScrambleKeySnapshot.current === currentKey) return;
    loadedScrambleKeySnapshot.current = null;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setScrambleLoading(true);
      try {
        const arr = await fetchScrambles(form.compWcaId!, form.event!, form.round!, form.groupId || undefined);
        if (cancelled) return;
        const idx = form.solveNum! - 1;
        const raw = arr && idx >= 0 && idx < arr.length ? arr[idx] : null;
        // SQ1 → compact `1/06/33/…` shorthand (matches /sim & /scramble/gen);
        // other events pass through. parseSq1Tokens round-trips the compact form.
        const scr = raw
          ? normalizeReconScrambleSpacing(form.event!, formatScrambleForEvent(form.event!, raw))
          : null;
        if (scr) {
          setField('wcaScramble', scr);
          setScrambleAutoSource(tr({ zh: '自动:WCA', en: 'auto: WCA'
        }));
          scrambleAutoFilledRef.current = true;
        } else {
          if (scrambleAutoFilledRef.current) setField('wcaScramble', '');
          setScrambleAutoSource(null);
          scrambleAutoFilledRef.current = false;
        }
        // 最优等价打乱(= invert(整解最优解),同态项目由本地 333opt/puzzles 管道预计算入
        // PG wca_scramble_optimal,见 /v1/wca/scrambles LEFT JOIN):随 WCA 打乱一起自动填充。
        // 用户手改过(optimalUserTouched)则不覆盖;该比赛/项目还没被求解管道覆盖 → 留空。
        if (!optimalUserTouched) {
          const optArr = await fetchOptimalScrambles(form.compWcaId!, form.event!, form.round!, form.groupId || undefined);
          if (!cancelled) {
            const optRaw = optArr && idx >= 0 && idx < optArr.length ? optArr[idx] : null;
            const optScr = optRaw
              ? normalizeReconScrambleSpacing(form.event!, formatScrambleForEvent(form.event!, optRaw))
              : null;
            if (optScr) {
              setField('optimalScramble', optScr);
              setOptimalAutoSource(tr({ zh: '自动:最优(整解)', en: 'auto: optimal' }));
              optimalAutoFilledRef.current = true;
            } else if (optimalAutoFilledRef.current) {
              setField('optimalScramble', '');
              setOptimalAutoSource(null);
              optimalAutoFilledRef.current = false;
            }
          }
        }
      } finally {
        if (!cancelled) setScrambleLoading(false);
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); setScrambleLoading(false); };
  }, [form.compWcaId, form.event, form.round, form.groupId, form.solveNum, groupOptions, roundGroupPending, groupMatchPending, matchedGroup, scrambleUserTouched, optimalUserTouched, setField, isZh]);

  // ── Record marker auto-fetch (WCA only) ──
  useEffect(() => {
    if (form.official !== 'wca') return;
    if (singleRecordUserTouched && averageRecordUserTouched) return;
    if (!form.personId || !form.event || !form.round) return;
    if (!form.compWcaId) return;

    const currentKey = `${form.personId}|${form.event}|${form.comp ?? ''}|${form.compWcaId ?? ''}|${form.round}|${form.solveNum ?? ''}`;
    if (loadedRecordKeySnapshot.current === currentKey) return;
    loadedRecordKeySnapshot.current = null;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setRecordLoading(true);
      try {
        const row = await fetchResultRow(form.compWcaId!, form.event!, form.round!, form.personId!);
        if (cancelled) return;
        if (!row) {
          // WCA hasn't posted this comp's results yet (e.g. a just-finished comp) —
          // fall back to our own live-results pipeline (wca_live_person_results,
          // same official+live merge /wca/persons/[wcaId] already uses) instead of
          // clearing the fields outright.
          const wcaEventId = toWcaEventId(form.event!);
          const liveRow = personMerged?.results.find(r =>
            r.competition_id === form.compWcaId && r.event_id === wcaEventId &&
            matchRoundType(form.round!, r.round_type_id)
          ) ?? null;
          if (!liveRow) {
            if (!averageRecordUserTouched) setField('regionalAverageRecord', '');
            if (!singleRecordUserTouched) setField('regionalSingleRecord', '');
            setRecordAutoSource(null);
            return;
          }
          // The person-results adapter deliberately clears live regional tags.
          // Restore the adjudicated markers through the same helper as person-page badges.
          const liveInfo = liveRow.live ? await fetchCubingLiveResultInfo(
            form.compWcaId!, form.event!, form.round!, form.personId!, liveRow.best, liveRow.average,
          ) : null;
          if (cancelled) return;
          const rf = computePrRank(personMerged!.results, personMerged!.comps).get(wcaResultRowKey(liveRow));
          const prTag = (rank: number | null | undefined): string =>
            rank == null ? '' : (rank <= 1 ? 'PR' : `PR${rank}`);
          let avgFilled: string | null = null;
          let singleFilled: string | null = null;
          if (!averageRecordUserTouched) {
            const v = (liveInfo?.averageTag ?? liveRow.regional_average_record) || prTag(liveInfo?.pA ?? rf?.averageRank);
            setField('regionalAverageRecord', v);
            if (v) avgFilled = v;
          }
          if (!singleRecordUserTouched) {
            const idx = form.solveNum != null ? form.solveNum - 1 : -1;
            const attRank = idx >= 0 ? rf?.attemptRanks?.[idx] : rf?.singleRank;
            const isBestSolve = liveRow.best > 0 && (idx < 0 || liveRow.attempts[idx] === liveRow.best);
            const regionalTag = liveInfo?.singleTag ?? liveRow.regional_single_record;
            const v = (isBestSolve && regionalTag) || prTag(attRank);
            setField('regionalSingleRecord', v);
            if (v) singleFilled = v;
          }
          setRecordAutoSource((avgFilled || singleFilled)
            ? tr(liveRow.live ? { zh: '自动:直播', en: 'auto: live' } : { zh: '自动:WCA', en: 'auto: WCA' })
            : null);
          return;
        }
        // WCA's regional_record field only carries WR/CR/NR. PR (personal
        // record) isn't stored there. Get the exact PR rank (PR / PR2 / PR3 …)
        // from cubing.com live data — same `pS`/`pA` the /comp page uses; fall
        // back to the WCA personal-best API for a rank-1 PR when cubing.com
        // lacks the comp. Official records take priority over PR.
        const idx = form.solveNum != null ? form.solveNum - 1 : -1;
        const isBestSolve = idx === row.bestIndex && row.bestIndex >= 0;
        const bestSec = isBestSolve ? row.attempts[row.bestIndex] : null;
        const bestCs = bestSec != null && bestSec > 0 ? Math.round(bestSec * 100) : null;
        const avgSec = computeWcaAverage(row.attempts, form.event!);
        const avgCs = avgSec != null ? Math.round(avgSec * 100) : null;

        const needPr = (!averageRecordUserTouched && !row.averageRecord)
          || (!singleRecordUserTouched && !row.singleRecord);
        let ranks: { pS: number | null; pA: number | null } | null = null;
        let pbEvent: PbByEvent[string] | undefined;
        if (needPr) {
          ranks = await fetchCubingPrRanks(form.compWcaId!, form.event!, form.round!, form.personId!, bestCs, avgCs);
          if (cancelled) return;
          if (!ranks) {
            pbEvent = (await fetchPb(form.personId!))?.[toWcaEventId(form.event!)];
            if (cancelled) return;
          }
        }
        const prTag = (rank: number | null | undefined): string =>
          rank == null ? '' : (rank <= 1 ? 'PR' : `PR${rank}`);

        let avgFilled: string | null = null;
        let singleFilled: string | null = null;
        if (!averageRecordUserTouched) {
          let v = row.averageRecord ?? '';
          if (!v) {
            if (ranks?.pA != null) v = prTag(ranks.pA);
            else if (pbEvent?.average?.best != null && avgCs != null && avgCs <= pbEvent.average.best) v = 'PR';
          }
          setField('regionalAverageRecord', v);
          if (v) avgFilled = v;
        }
        if (!singleRecordUserTouched) {
          let v = (isBestSolve && row.singleRecord) ? row.singleRecord : '';
          // 逐把单次的时间序 PR 名次(口径同选手页角标),适用于任意 solveNum,不只最佳那把。
          if (!v) {
            const attRank = await fetchAttemptPrRank(
              form.personId!, form.event!, form.round!, form.compWcaId!, form.solveNum ?? 0,
            );
            if (cancelled) return;
            if (attRank != null) v = prTag(attRank);
          }
          // 回退(取不到逐把名次时,仅最佳那把):cubing-live 的 pS / WCA PB API。
          if (!v && isBestSolve) {
            if (ranks?.pS != null) v = prTag(ranks.pS);
            else if (pbEvent?.single?.best != null && bestCs != null && bestCs <= pbEvent.single.best) v = 'PR';
          }
          setField('regionalSingleRecord', v);
          if (v) singleFilled = v;
        }
        setRecordAutoSource((avgFilled || singleFilled) ? tr({ zh: '自动:WCA', en: 'auto: WCA'
                }) : null);
      } finally {
        if (!cancelled) setRecordLoading(false);
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); setRecordLoading(false); };
  }, [form.official, form.personId, form.event, form.comp, form.compWcaId, form.round, form.solveNum, singleRecordUserTouched, averageRecordUserTouched, setField, isZh, personMerged]);

  // ── Duplicate detection(同选手 + 同打乱;与后端拒绝口径一致)──
  useEffect(() => {
    const { params } = duplicateQuery;
    setSubmitError(error => error?.field === 'dupReason' ? null : error);
    if (!getReconScramble(params) || !(params.personId || params.person)) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const result = await checkDuplicate(params, controller.signal);
        if (!controller.signal.aborted && result.exists && result.id != null) {
          setDuplicate({ query: duplicateQuery, id: result.id });
        }
      } catch { /* Submit still enforces duplicates if this advisory request failed. */ }
    }, 500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [duplicateQuery]);

  // ── Person picker handlers ──
  const handleSolverPick = useCallback((p: WcaPersonLite | null) => {
    solverUserTouched.current = true;
    if (!p) {
      setField('person', '');
      setField('personId', '');
      setField('personCountry', '');
    } else {
      setField('person', p.name);
      setField('personId', p.id);
      setField('personCountry', p.country_iso2 ?? '');
    }
  }, [setField]);

  const clearSolver = useCallback(() => handleSolverPick(null), [handleSolverPick]);

  const handleSolverQueryChange = useCallback((query: string) => {
    solverUserTouched.current = true;
    setSubmitError(error => error?.field === 'person' ? null : error);
    setForm(prev => ({ ...prev, person: query, personId: '', personCountry: '' }));
    pruneReused('person');
  }, [pruneReused]);

  // Default a new reconstruction to the signed-in WCA person. Never override an
  // edit, copied/deep-linked person, or a picker the user has already touched.
  useEffect(() => {
    if (isEditing || fromId || !authUser?.wcaId || solverUserTouched.current) return;
    setForm(prev => {
      if (prev.person || prev.personId) return prev;
      return {
        ...prev,
        person: authUser.name || authUser.wcaId,
        personId: authUser.wcaId,
        personCountry: authUser.country || personFlagIso2(authUser.wcaId),
      };
    });
  }, [authUser, flagVer, fromId, isEditing]);

  // ── Co-solvers (共同完成者) ──
  const [addingCo, setAddingCo] = useState(false);
  const addCoPerson = useCallback((p: WcaPersonLite | null) => {
    if (!p) return;
    setForm(prev => {
      const list = prev.coPersons ?? [];
      // 跳过已是主选手 / 已添加过的
      if (p.id && (p.id === prev.personId || list.some(c => c.id === p.id))) return prev;
      return { ...prev, coPersons: [...list, { name: p.name, id: p.id, country: p.country_iso2 ?? '' }] };
    });
    setAddingCo(false);
    pruneReused('coPersons');
  }, [pruneReused]);
  const removeCoPerson = useCallback((idx: number) => {
    setForm(prev => ({ ...prev, coPersons: (prev.coPersons ?? []).filter((_, i) => i !== idx) }));
    pruneReused('coPersons');
  }, [pruneReused]);

  // ── Reconer ──
  const [pickedReconer, setPickedReconer] = useState<WcaPersonLite | null>(null);
  // The picked country is authoritative; an empty profile/cache must not erase it.
  const reconerCountry = (pickedReconer?.id === form.reconerId ? pickedReconer?.country_iso2 : '')
    || (form.reconerId && form.reconerId === authUser?.wcaId ? authUser.country : '')
    || personFlagIso2(form.reconerId || '');

  const handleReconerPick = useCallback((p: WcaPersonLite | null) => {
    setPickedReconer(p);
    if (!p) {
      setField('reconer', '');
      setField('reconerId', '');
    } else {
      setField('reconer', p.name);
      setField('reconerId', p.id);
    }
  }, [setField]);

  const clearReconer = useCallback(() => handleReconerPick(null), [handleReconerPick]);

  const handleReconerQueryChange = useCallback((query: string) => {
    // A reconstructor can be outside the WCA database. In that case the typed name is
    // the identity itself and reconerId must stay empty instead of dropping the field.
    setForm(prev => ({ ...prev, reconer: query, reconerId: '' }));
    setPickedReconer(null);
    pruneReused(['reconer', 'reconerId']);
  }, [pruneReused]);

  // ── Auto-fill reconer from auth user (once on login) ──
  useEffect(() => {
    if (!authUser || isEditing) return;
    // A free-text name without a WCA ID is already a complete identity.
    setForm(p => p.reconer || p.reconerId ? p : {
      ...p, reconer: authUser.name, reconerId: authUser.wcaId,
    });
  }, [authUser, isEditing]);

  // ── Normalized cross toggle ──
  const [normalized, setNormalized] = useState(false);
  const applyVideoSolution = useCallback((review: VideoReview, result: VerifiedVideoDraft, replace: boolean, video?: File) => {
    const current = videoContext.current;
    if (current.activeVideoReview !== review || closingVideoReview.current === review ||
      current.readOnly || (!replace && current.hasSolution)) return;
    const { solution } = result;
    const inferred = normalizeReconScrambleSpacing('3x3', result.inferredScramble ?? '');
    if (review.scramble ? inferred : !inferred) return;
    const scramble = review.scramble || inferred;
    setForm(prev => {
      // A pending official lookup or manual edit may already be queued with React.
      if (videoDraftKey(draftOwner, withInheritedRoundGroup(prev, inheritedGroup)) !== review.draft ||
          (!replace && hasDraftSolution(prev)) ||
          normalizeReconScrambleSpacing('3x3', getReconScramble(prev)) !== videoScramble ||
          (inferred && (prev.wcaScramble?.trim() || prev.optimalScramble?.trim()))) return prev;
      return { ...prev, ...(inferred ? { scramble: inferred } : {}), solution, solutionHtml: escapeAlgText(solution) };
    });
    setAppliedVideo({ review, scramble, solution, closeReview: replace, video });
  }, [draftOwner, videoScramble, inheritedGroup]);
  useLayoutEffect(() => {
    if (!videoApplied || !appliedVideo || syncedVideo.current === appliedVideo) return;
    syncedVideo.current = appliedVideo;
    setNormalized(false);
    solutionFieldRef.current?.setText(appliedVideo.solution);
    if (!appliedVideo.review.scramble) {
      setScrambleField('generic');
      setInferredOpening({ draft: appliedVideo.review.draft, scramble: appliedVideo.scramble });
      setSubmitError(error => error?.field === 'scramble' ? null : error);
    }
    if (appliedVideo.video && isMember) {
      setAttachment({
        source: appliedVideo.review.video,
        video: { file: appliedVideo.video, owner: draftOwner, source: 'local' },
        draft: appliedVideo.review.draft,
        captionText: appliedVideo.solution.trim(),
      });
      setSubmitError(error => error?.field === 'videoUrl' ? null : error);
    }
    if (appliedVideo.closeReview && appliedVideo.review === activeVideoReview) videoReviewDialogRef.current?.close();
  }, [videoApplied, appliedVideo, activeVideoReview, isMember, draftOwner]);
  const autoApplyVideoSolution = useCallback((result?: VerifiedVideoDraft) => {
    if (!activeVideoReview || closingVideoReview.current === activeVideoReview) return;
    setTimedVideo(prev => {
      if (!result?.cues?.length) return undefined;
      return prev?.review === activeVideoReview && prev.result === result ? prev : { review: activeVideoReview, result };
    });
    if (authUser && result) applyVideoSolution(activeVideoReview, result, false);
  }, [activeVideoReview, applyVideoSolution, authUser]);
  const canNormalize = useMemo(
    () => hasNormalizableCrossMove(form.solution || ''),
    [form.solution],
  );
  useEffect(() => { if (!canNormalize && normalized) setNormalized(false); }, [canNormalize, normalized]);

  const displaySolution = useMemo(() => {
    const orig = form.solution || '';
    if (!normalized || !canNormalize) return orig;
    return buildNormalizedSolution(orig) ?? orig;
  }, [form.solution, normalized, canNormalize]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const playerRef = useRef<any>(null);

  // Shared player render — used in both the desktop pane and the mobile inline
  // slot. ReconPlayerPane picks the engine per puzzle, debounces internally,
  // and forces the back view — shared with the add/edit-alternative form.
  const renderReconPlayer = () => (
    <ReconPlayerPane
      event={form.event}
      scramble={getReconScramble(form)}
      solution={displaySolution}
      playerRef={playerRef}
    />
  );

  // ── Submit ──
  // 校验解法 / 打乱里的非法字符(注释 `//` 之外只允许 ASCII)。合法返回 null,
  // 否则返回带原因 + 逐行定位的多行提示文本。
  const validateNotationFields = (solution = form.solution || '') => {
    const fields = [
      { field: 'solution', value: solution, label: { zh: '解法', en: 'Solution' } },
      { field: 'scramble', value: form.wcaScramble || '', label: originalScrambleLabel },
      { field: 'scramble', value: form.optimalScramble || '', label: { zh: '最优打乱', en: 'Optimal scramble' } },
      { field: 'scramble', value: form.scramble || '', label: otherScrambleLabel },
    ];
    const problems: string[] = [];
    let field = '';
    for (const f of fields) {
      for (const v of findIllegalNotationChars(f.value)) {
        field ||= f.field;
        if (f.field !== field) continue;
        problems.push(tr({
          zh: `${f.label.zh} 第 ${v.line} 行有非法字符「${v.chars}」:${v.snippet}`,
          en: `${f.label.en} line ${v.line} has illegal character(s) "${v.chars}": ${v.snippet}`,
        }));
      }
    }
    if (problems.length === 0) return null;
    const head = tr({
      zh: '解法和打乱里只能用英文字母和符号(WCA 记号)。中文等任何文字说明请写在「//」之后当注释,否则播放器会把它当成转动、导致复盘无法播放。请修改下列位置后重试:',
      en: 'Only English letters and symbols (WCA notation) are allowed in the solution and scramble. Put Chinese or any other text after "//" as a comment, otherwise the player treats it as a move and the reconstruction cannot play. Please fix the following and retry:',
    });
    return { field, message: `${head}\n\n${problems.join('\n')}` };
  };

  const handleSubmit = async () => {
    if (!authUser || readOnly || submitting.current ||
        (installedCommunityDisabled() && isEditing && loadedSolve?.visibility !== 'private')) return;
    if (roundGroupPending || groupMatchPending || (matchedGroup && form.groupId !== matchedGroup)) return;
    setSubmitError(null);
    const person = form.person?.trim() ?? '';
    if (!person) {
      setSubmitError({ field: 'person', message: tr({ zh: '请填写选手姓名，或从搜索结果中选择选手。', en: 'Enter the solver’s name or select a solver from the search results.' }) });
      return;
    }
    if (!form.event) {
      setSubmitError({ field: 'event', message: tr({ zh: '请选择项目。', en: 'Select an event.' }) });
      return;
    }
    // 记号区(解法 / 打乱,`//` 注释之外)只能用英文字母和符号。中文等文字会被播放器
    // 当成转动 → 复盘无法播放。命中则拦下并指明具体行,让用户改完(把文字移到 `//` 后)重试。
    const solution = normalizeReconSolution(form.solution || '');
    if (!timingOnly && !solution.trim()) {
      setSubmitError({ field: 'solution', message: tr({ zh: '请填写解法。', en: 'Enter a solution.' }) });
      return;
    }
    const videoError = validateReconVideoUrls(form.videoUrl);
    if (videoError) {
      setSubmitError({ field: 'videoUrl', message: tr(videoError) });
      return;
    }
    const timingError = validateReconTiming({ ...form, recordType: timingOnly ? 'timing' : 'reconstruction' });
    if (timingError) {
      const isValidDuration = (v: unknown) =>
        typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 359999.999 && Math.abs(v * 1000 - Math.round(v * 1000)) <= 0.000001;
      const timingField = !isValidDuration(form.pickupTime)
        ? 'pickupTime'
        : !isValidDuration(form.putdownTime)
          ? 'putdownTime'
          : 'submit';
      setSubmitError({ field: timingField, message: tr(timingError) });
      return;
    }
    const notationError = timingOnly ? null : validateNotationFields(solution);
    if (notationError) {
      setSubmitError(notationError);
      return;
    }
    // 同选手 + 同打乱:允许提交,但必须二选一说明原因(打乱下方选择器);未选 → 拦下(后端 409 兜底)。
    if (dupId != null && !form.dupReason) {
      setSubmitError({ field: 'dupReason', message: tr({
        zh: '请选择重复提交的原因。',
        en: 'Select a reason before submitting.',
      }) });
      return;
    }
    if (videoForSubmit) {
      const { file } = videoForSubmit;
      if (!['video/mp4', 'video/webm', 'video/quicktime'].includes(file.type) && !/\.(mp4|webm|mov)$/i.test(file.name)) {
        setSubmitError({ field: 'videoUrl', message: tr({ zh: '仅支持保存 MP4、WebM 或 MOV 视频。', en: 'Only MP4, WebM, and MOV videos can be saved.' }) });
        return;
      }
      if (file.size > RECON_VIDEO_MAX_BYTES) {
        setSubmitError({ field: 'videoUrl', message: tr({ zh: '保存到本站的视频不能超过 200 MB。', en: 'Videos saved to CubeRoot must not exceed 200 MB.' }) });
        return;
      }
    }
    const isCurrentSubmission = () => !videoContext.current.readOnly && videoContext.current.draftIdentity === draftIdentity;
    submitting.current = true;
    setSaving(true);
    try {
      const wcaScramble = normalizeReconScrambleSpacing(form.event || '', form.wcaScramble || '');
      const optimalScramble = normalizeReconScrambleSpacing(form.event || '', form.optimalScramble || '');
      const scramble = normalizeReconScrambleSpacing(form.event || '', form.scramble || '');
      if (solution !== (form.solution || '') || wcaScramble !== (form.wcaScramble || '') || optimalScramble !== (form.optimalScramble || '') || scramble !== (form.scramble || '')) {
        setForm(previous => ({ ...previous, solution, wcaScramble, optimalScramble, scramble }));
      }
      const submittedScramble = getReconScramble({ optimalScramble, wcaScramble, scramble });
      const completion = timingOnly ? { status: 'unchecked' as const } : await checkReconCompletion({
        event: form.event || '',
        scramble: submittedScramble,
        solution,
      });
      if (!isCurrentSubmission()) return;
      const submissionKey = completion.status === 'unsolved'
        ? JSON.stringify([draftIdentity, submittedScramble, solution]) : null;
      setUnsolvedSubmissionKey(submissionKey);
      if (completion.status === 'invalid') {
        const scrambleCheck = await checkReconCompletion({
          event: form.event || '',
          scramble: submittedScramble,
          solution: '',
        });
        setSubmitError({ field: scrambleCheck.status === 'invalid' ? 'scramble' : 'solution', message: tr({
          zh: '打乱或解法里有无法识别的魔方记号,请修正后再提交。',
          en: 'The scramble or solution contains puzzle notation that cannot be parsed. Fix it before submitting.',
        }) });
        return;
      }
      const unsolvedReason = form.unsolvedReason?.trim() ?? '';
      if (completion.status === 'unsolved' && (!unsolvedReason || (isEditing && unsolvedSubmissionKey !== submissionKey))) {
        requestAnimationFrame(() => unsolvedReasonRef.current?.focus());
        return;
      }

      const data: Partial<ReconSolve> = {
        ...form,
        visibility: installedCommunityDisabled() ? 'private' : form.visibility,
        videoUrl: normalizeReconVideoUrls(form.videoUrl || ''),
        person,
        recordType: timingOnly ? 'timing' : 'reconstruction',
        solution,
        date: normalizeIsoDate(form.date),
        reconDate: normalizeIsoDate(form.reconDate),
        reconer: form.reconer?.trim() ?? '',
        reconerId: form.reconerId?.trim() ?? '',
        wcaScramble,
        optimalScramble,
        scramble,
        // 非重复提交不落原因(选择器仅在 dupId 命中时出现,残留值在此清掉)
        dupReason: dupId != null ? form.dupReason : undefined,
        // 已复原时主动清掉旧理由；未复原时只保存去掉首尾空白后的说明。
        unsolvedReason: completion.status === 'unsolved' ? unsolvedReason : null,
      };
      const isBld = isBldEvent(form.event ?? '');
      const statsTime = (isBld ? form.execTime : form.rawTime) ?? 0;
      const submissionStats = solution ? computeAllStats(solution, statsTime, form.event) : null;
      if (submissionStats) {
        data.stm = submissionStats.stm;
        data.tps = submissionStats.tps;
        data.oll = submissionStats.ollFull;
        data.pll = submissionStats.pllFull;
        data.ollShort = submissionStats.ollShort;
        data.pllShort = submissionStats.pllShort;
        data.freePair = submissionStats.freePair;
        data.yRot = submissionStats.yRot;
        data.regrip = submissionStats.regrip;
        data.lockup = submissionStats.lockup;
        data.crossType = submissionStats.crossType;
        data.crossStm = submissionStats.crossStm;
        data.f2l = submissionStats.f2l;
        data.ll = submissionStats.ll;
        data.sMove = submissionStats.sMove;
        data.crossColor = submissionStats.crossColor;
      }
      if (!isCurrentSubmission()) return;
      if (videoForSubmit) {
        try {
          // Reuse the URL if the upload succeeded and saving the reconstruction failed.
          const url = hostedVideo.current?.video === videoForSubmit
            ? hostedVideo.current.url
            : (await uploadReconVideo(videoForSubmit.file)).url;
          if (!isCurrentSubmission()) return;
          hostedVideo.current = { video: videoForSubmit, url };
          data.videoUrl = appendReconVideo(data.videoUrl || '', url);
        } catch (error) {
          if (isCurrentSubmission()) setSubmitError({ field: 'videoUrl', message: tr({
            zh: `无法保存视频（${(error as Error).message}）。可重试，或取消选用视频后提交。`,
            en: `Could not save the video (${(error as Error).message}). Retry or remove the video from this submission.`,
          }) });
          return;
        }
      }
      if (isEditing && editId) {
        if (installedCommunityDisabled() && loadedSolve?.visibility !== 'private') return;
        // An omitted key leaves the saved column untouched. Empty controls must clear it.
        await updateRecon(Number(editId), {
          ...data,
          rawTime: data.rawTime ?? null,
          average: data.average ?? null,
          execTime: data.execTime ?? null,
          memoTime: data.memoTime ?? null,
          solveNum: data.solveNum ?? null,
          dupReason: data.dupReason ?? null,
          tps: statsTime > 0 ? data.tps ?? null : null,
          ...(timingOnly ? EMPTY_RECON_SOLUTION_STATS : {}),
        });
        // Bust the detail page's 24h ISR/Data cache (server) so it doesn't show
        // stale fields, then router.refresh() drops the client Router Cache.
        await revalidateRecon(editId);
        router.push(`${langPrefix}/recon/${editId}`);
        router.refresh();
      } else {
        const created = await addRecon(data);
        router.push(`${langPrefix}/recon/${created.id}`);
      }
    } catch (err) {
      setSubmitError({ field: 'submit', message: tr({ zh: `提交失败：${(err as Error).message}`, en: `Submission failed: ${(err as Error).message}` }) });
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  // Hand off the current scramble + solution to /sim (matching puzzle). Null
  // when the event has no sim equivalent (clock) — button then hidden.
  const simPuzzleParam = simPuzzleForReconEvent(form.event || '');
  const simHref = simPuzzleParam
    ? `${langPrefix}/sim?${buildSimQuery(simPuzzleParam, getReconScramble(form), form.solution || '')}`
    : null;

  // Pre-mount: render a neutral loading shell on both SSR and the first client
  // render so they match (auth state isn't known until localStorage is read).
  const checkoutDraftRestored = useRef(false);
  useEffect(() => {
    if (!mounted || loadingEdit || readOnly || checkoutDraftRestored.current) return;
    checkoutDraftRestored.current = true;
    try {
      const key = 'recon.membership-draft';
      const draft = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (!draft || draft.path !== window.location.pathname + window.location.search) return;
      sessionStorage.removeItem(key);
      if (draft.uid !== authUser?.uid || Date.now() - draft.at > 7200000) return;
      setForm(draft.form);
      setTimeInput(draft.timeInput);
      setAvgInput(draft.avgInput);
      setExecInput(formatTimeInput(draft.form.execTime));
      solutionFieldRef.current?.setText(draft.form.solution || '', draft.form.solutionHtml);
    } catch { /* No valid pending checkout draft. */ }
  }, [mounted, loadingEdit, readOnly, authUser?.uid]);

  if (!mounted) {
    return <ClientLoadStatus />;
  }

  const videoPickerLabel = canReviewVideo
    ? selectedVideo ? tr({ zh: '更换复盘视频', en: 'Replace reconstruction video' })
      : tr({ zh: '选择视频复盘', en: 'Choose a video to reconstruct' })
    : selectedVideo ? tr({ zh: '更换视频', en: 'Replace video' }) : tr({ zh: '选择视频', en: 'Choose video' });
  const videoSourceControls = canSelectVideo && <>
    <input
      ref={localVideoInputRef}
      id="recon-video-local"
      className="submit-video-file"
      type="file"
      accept={canReviewVideo ? 'video/*,.mp4,.webm,.mov' : 'video/mp4,video/webm,video/quicktime,.mov'}
      aria-label={videoPickerLabel}
      onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        selectVideo(file, 'local');
      }}
      disabled={saving}
    />
    <button type="button" className="submit-reuse-btn" onClick={() => localVideoInputRef.current?.click()} disabled={saving}>
      <Film size={14} />
      {videoPickerLabel}
    </button>
    {canReviewVideo && <MoreToggle type="button" className="submit-reuse-btn" ref={videoLinkButton}
      expanded={videoLinkOpen} aria-controls={videoLinkOpen ? videoLinkId : undefined} disabled={saving}
      onClick={() => {
        setVideoUploadError('');
        setVideoLinkDraft(videoLinkOpen ? undefined : draftIdentity);
      }}>
      <Link2 size={14} aria-hidden />
      {tr({ zh: '粘贴链接复盘', en: 'Reconstruct from a link' })}
    </MoreToggle>}
    {selectedVideo && (canReviewVideo || captionText) && <button type="button" className="submit-reuse-btn" disabled={saving}
      onClick={() => setVideoReview({ video: selectedVideo, draft: draftIdentity, scramble: videoScramble })}>
      {tr({ zh: '查看视频复盘', en: 'Review video reconstruction' })}
    </button>}
  </>;
  const videoLinkEntry = videoLinkOpen && <VideoLinkEntry key={draftIdentity} id={videoLinkId}
    onCancel={() => { setVideoLinkDraft(undefined); videoLinkButton.current?.focus(); }}
    onVideo={(file, url) => selectVideo(file, 'link', url)} />;
  const videoError = videoUploadError && <span className="submit-hint submit-hint-warn" role="alert">{videoUploadError}</span>;
  const videoReviewTitle = tr({ zh: '视频复盘', en: 'Video reconstruction' });
  const reviewVideo = activeVideoReview?.video;
  const videoSource = reviewVideo?.sourceUrl || reviewVideo?.file.webkitRelativePath || reviewVideo?.file.name;
  const videoReviewDialog = activeVideoReview && <SettingsDialog ref={videoReviewDialogRef} label={videoReviewTitle}
    heading={<><h2>{videoReviewTitle}</h2><span className="submit-video-review-source" dir="auto">{videoSource}</span></>}
    panelClassName="submit-video-review" onCloseStart={() => { closingVideoReview.current = activeVideoReview; }}
    onClose={() => setVideoReview(prev => prev === activeVideoReview ? undefined : prev)}>
    <SubmitVideoReview file={activeVideoReview.video.file} event={form.event} solution={captionText}
      scramble={activeVideoReview.scramble} captionScramble={videoScramble} canAnalyze={canReviewVideo}
      recognition={timedVideo?.review.video === activeVideoReview.video && timedVideo.review.draft === draftIdentity &&
        (timedVideo.review.scramble === videoScramble || timedVideo.result.inferredScramble === videoScramble)
        ? timedVideo.result : undefined}
      onReady={autoApplyVideoSolution}
      onApply={authUser ? result => applyVideoSolution(activeVideoReview, result, true) : undefined}
      onUse={isMember ? (file, draft) => {
        if (draft) {
          applyVideoSolution(activeVideoReview, draft, true, file);
          return;
        }
        selectAttachment({ file, owner: draftOwner, source: 'local' }, captionText);
        videoReviewDialogRef.current?.close();
      } : undefined} />
  </SettingsDialog>;

  // ── Login gate ──
  if (!authUser && !isEditing) {
    return (
      <div className="recon-page">
        <div className="recon-page-header">
          <div>

            <PageHeading backHref={`${langPrefix}/recon`}>{tr({ zh: '提交复盘', en: 'Submit Reconstruction'
            })}</PageHeading>
          </div>
          {simHref && (
            <Link
              href={simHref}
              className="submit-open-sim"
              title={tr({ zh: '把当前打乱 / 解法带到模拟器里玩', en: 'Play this scramble / solution in the simulator'
            })}
            >
              {tr({ zh: '去模拟器', en: 'Open in Sim'
            })}
            </Link>
          )}
        </div>
        <div style={{ padding: 24, textAlign: 'center' }}>
          <p style={{ marginBottom: 16 }}>
            {canReviewVideo
              ? tr({ zh: '可以直接开始视频复盘。提交复盘时需要登录。', en: 'You can reconstruct a video now. Sign in when you want to submit.' })
              : tr({ zh: '提交复盘需要先登录。', en: 'Submitting reconstructions requires signing in.' })}
          </p>
          <div className="submit-video-upload submit-guest-actions">
            {videoSourceControls}
            <button type="button" className="recon-btn submit-sign-in" onClick={() => login()}>
              <LogIn size={14} /> {tr({ zh: '登录', en: 'Sign in' })}
            </button>
          </div>
          {videoLinkEntry}
          {videoError}
        </div>
        {videoReviewDialog}
      </div>
    );
  }

  if (editLoadError) return <div className="recon-page submit-unavailable">
    <PageHeading backHref={`${langPrefix}/recon`}>{t('recon.editRecon')}</PageHeading>
    <p role="alert">{tr({ zh: '无法查看这条复盘，内容可能不存在或你没有查看权限。', en: 'This reconstruction is unavailable or you do not have permission to view it.' })}</p>
    {!authUser && <button type="button" className="recon-btn submit-sign-in" onClick={() => login()}><LogIn size={14} />{tr({ zh: '登录', en: 'Sign in' })}</button>}
  </div>;

  if (loadingEdit || (isEditing && !loadedSolve)) return <ClientLoadStatus />;
  if (communityDisabled && isEditing && loadedSolve?.visibility !== 'private') {
    return <p role="status">{tr({ zh: 'App 暂时只能编辑私享复盘。', en: 'Only private reconstructions can be edited in the app.' })}</p>;
  }

  // ── Person/reconer pill helpers ──
  const solverLite: WcaPersonLite | null = form.personId
    ? { id: form.personId, name: form.person ?? form.personId, country_iso2: form.personCountry || personFlagIso2(form.personId) }
    : null;

  // Strava 模型:身份(选手/项目/WCA/比赛)与值(轮次/成绩/单次/纪录)在所有模式
  // (新建/编辑/克隆)都可自由编辑,不再读改读重建。安全性由既有机制兜底:重复检测
  // 带 excludeId;自动获取的 loaded*KeySnapshot 仅在「当前 key == 挂载时的快照」时
  // 抑制刷新——一旦用户改了 比赛/项目/轮次/第几把,key 与快照不同 → 自动获取重新触发;
  // 各字段的 *UserTouched 标记保证手动编辑优先于自动填充。

  const isPractice = form.official === 'practice';
  const dateField = (
    <label className={`submit-field${reusedCls('date')}`}>
      <span className="submit-label">{t('recon.date')}</span>
      <DateInput value={form.date || ''} onChange={(value) => setField('date', value)} />
    </label>
  );

  return (
    <div className="recon-page submit-page">
      <div className="submit-header">
        <div className="submit-header-top">
          <div className="detail-header submit-title-row">
            <PageHeading backHref={`${langPrefix}/recon`}>{isEditing ? t('recon.editRecon') : t('recon.addRecon')}</PageHeading>
            {!isEditing && (searchParams?.get('sourceZh') || searchParams?.get('sourceEn')) && (
              <div className="submit-source-summary">
                {sourceColors.length > 0 && (
                  <span className="subset-swatch is-static" role="img" aria-label={sourceColors.map(color => tr(COLOR_NAME[color])).join('/')}>
                    <SubsetSwatch colors={sourceColors} />
                  </span>
                )}
                {tr({ zh: searchParams?.get('sourceZh') || searchParams?.get('sourceEn') || '', en: searchParams?.get('sourceEn') || searchParams?.get('sourceZh') || '' })}
              </div>
            )}
          </div>
          {simHref && (
            <Link
              href={simHref}
              className="submit-open-sim"
              title={tr({ zh: '把当前打乱 / 解法带到模拟器里玩', en: 'Play this scramble / solution in the simulator'
            })}
            >
              {tr({ zh: '去模拟器', en: 'Open in Sim'
            })}
            </Link>
          )}
        </div>
      </div>

      <div className="submit-layout">
        {!isMobile && (
          <div className="submit-player-pane">
            <ResizeDivider className="submit-pane-divider" label={tr({ zh: '拖动调整面板宽度', en: 'Drag to resize panel' })}
              getSize={element => element.parentElement?.getBoundingClientRect().width ?? 0}
              onResize={(element, requested) => {
                const layout = element.closest<HTMLElement>('.submit-layout');
                if (!layout) return;
                const width = Math.max(240, Math.min(requested, layout.clientWidth - 320));
                layout.style.setProperty('--submit-player-width', `${width / layout.clientWidth * 100}%`);
                return width;
              }} />
            {renderReconPlayer()}
          </div>
        )}

        <div className="submit-form-pane">
          {readOnly && <p className="submit-readonly-notice">{tr({ zh: '仅查看，只有添加者和管理员可以修改', en: 'Only the submitter and administrators can edit this reconstruction.' })}</p>}
          <fieldset className="submit-form" disabled={readOnly || saving} aria-label={tr({ zh: '复盘内容', en: 'Reconstruction content' })}>
            {!isEditing && !fromId && authUser && (
              <button type="button" className="submit-reuse-btn" onClick={() => setReuseOpen(true)}>
                <History size={14} />
                {tr({ zh: '复用以前的填写', en: 'Reuse a previous entry' })}
              </button>
            )}
            {reuseOpen && authUser && (
              <ReconReuseModal
                wcaId={authUser.wcaId}
                isZh={isZh}
                onClose={() => setReuseOpen(false)}
                onPick={applyReuse}
              />
            )}
            {groupCompareOpen && form.compWcaId && form.event && form.round && (
              <GroupScramblePicker
                compWcaId={form.compWcaId}
                event={form.event}
                round={form.round}
                solveNum={form.solveNum}
                currentGroup={form.groupId || undefined}
                selectableGroups={selectableGroups}
                onPick={selectGroup}
                onClose={() => setGroupCompareOpen(false)}
              />
            )}
            {/* Hero row: solver / event / time */}
              <div className="submit-hero">
                <div className={`submit-field ${form.personId ? 'submit-field-shrink' : ''}${reusedCls('person')}${submitError?.field === 'person' ? ' submit-field--invalid' : ''}`}>
                  <span className="submit-label">
                    {t('recon.solver')}
                    <SubmitRequiredBadge />
                  </span>
                  {solverLite ? (
                    <div className="submit-solver-pill">
                      <PersonLink flag={<><Flag iso2={solverLite.country_iso2} /></>} wcaId={solverLite.id} name={solverLite.name} isZh={isZh} className="submit-solver-name" />
                      <ClearButton onClick={clearSolver} isZh={isZh} variant="standalone" preserveFocus />
                    </div>
                  ) : (
                    <WcaPersonPicker
                      value={null}
                      onChange={handleSolverPick}
                      onQueryChange={handleSolverQueryChange}
                      defaultQuery={form.person || ''}
                      allowFreeText
                      isZh={isZh}
                    />
                  )}
                  {renderSubmitError('person')}
                </div>
                {solverLite && (
                  <div className={`submit-field submit-field-shrink${reusedCls('coPersons')}`}>
                    <span className="submit-label">{tr({ zh: '共创', en: 'Co-creation' })}</span>
                    <div className="submit-cosolvers">
                      {(form.coPersons ?? []).map((c, i) => (
                        <div key={`${c.id || c.name}-${i}`} className="submit-solver-pill submit-cosolver-pill">
                          <Flag iso2={c.country || ''} />
                          <span className="submit-solver-name">{displayCuberName(c.name, isZh)}</span>
                          <ClearButton onClick={() => removeCoPerson(i)} isZh={isZh} variant="standalone" preserveFocus />
                        </div>
                      ))}
                      {addingCo ? (
                        <WcaPersonPicker
                          value={null}
                          onChange={addCoPerson}
                          isZh={isZh}
                          className="submit-cosolver-picker"
                        />
                      ) : (
                        <button
                          type="button"
                          className="submit-add-cosolver"
                          onClick={() => setAddingCo(true)}
                          title={tr({ zh: '添加选手', en: 'Add solver' })}
                          aria-label={tr({ zh: '添加选手', en: 'Add solver' })}
                        >
                          <UserPlus size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                )}
                <label className={`submit-field submit-field-fit${reusedCls('event')}${submitError?.field === 'event' ? ' submit-field--invalid' : ''}`}>
                  <span className="submit-label">
                    {t('recon.event')}
                    <SubmitRequiredBadge />
                  </span>
                  <EventSelect events={EVENTS} value={form.event ?? ''} onChange={(v) => setField('event', v)} />
                  {renderSubmitError('event')}
                </label>
                {isBldEvent(form.event ?? '') && (
                  <>
                    <label className="submit-field submit-field-narrow">
                      <span className="submit-label">{t('recon.memo')}</span>
                      <input
                        type="text"
                        value={form.memoTime != null ? formatTimeInput(form.memoTime) : ''}
                        readOnly
                        className="submit-field-input submit-input-locked"
                        title={tr({ zh: '自动派生 = 成绩 − 操作', en: 'auto-derived = result − exec'
                        })}
                      />
                    </label>
                    <label className="submit-field submit-field-narrow">
                      <span className="submit-label">{t('recon.exec')}</span>
                      <input
                        autoComplete="off"
                        className="submit-field-input"
                        type="text"
                        value={execInput}
                        onChange={e => setExecInput(e.target.value)}
                      />
                    </label>
                  </>
                )}
                <label className={`submit-field submit-field-fit submit-field--select${reusedCls('official')}`}>
                  <span className="submit-label">{tr({ zh: '类型', en: 'Type' })}</span>
                  <select className="submit-field-select" value={form.official ?? 'wca'} onChange={e => {
                    const next = e.target.value as ReconOfficial;
                    setField('official', next);
                    // 仅手动切换时分开比赛和练习地点，保留模拟器直接带入的打乱来源。
                    const switchingPractice = next === 'practice' || form.official === 'practice';
                    const resetPickedComp = switchingPractice && !!form.compWcaId;
                    if (switchingPractice) {
                      setField('comp', '');
                      setField('compWcaId', '');
                      setField('round', '');
                      setField('solveNum', undefined);
                      setField('groupId', '');
                    }
                    if (resetPickedComp) setField('date', toLocalIsoDate());
                    if (resetPickedComp || (next !== 'wca' && !form.country)) {
                      const iso2 = next === 'wca' ? '' : (authUser?.country || personFlagIso2(authUser?.wcaId ?? '')).toLowerCase();
                      setField('country', iso2);
                    }
                    // 切换后原纪录码若不合该口径(R=官方 / B=非官方最佳)则清空,防残留不匹配的值。
                    const suffixOk = (v: string | undefined) => !v || (next === 'wca' ? v.endsWith('R') : v.endsWith('B'));
                    if (!suffixOk(form.regionalSingleRecord)) { setField('regionalSingleRecord', ''); setSingleRecordUserTouched(false); }
                    if (!suffixOk(form.regionalAverageRecord)) { setField('regionalAverageRecord', ''); setAverageRecordUserTouched(false); }
                  }}>
                    <option value="wca">{tr({ zh: 'WCA比赛', en: 'WCA' })}</option>
                    <option value="non_wca">{tr({ zh: '非WCA比赛', en: 'Non-WCA' })}</option>
                    <option value="practice">{t('recon.badge.practice')}</option>
                  </select>
                </label>
                <div className={`submit-field ${form.compWcaId ? 'submit-field-shrink' : ''}${reusedCls('comp')}`}>
                  <span className="submit-label">{form.official === 'practice'
                    ? form.compWcaId
                      ? tr({ zh: '打乱来源比赛', en: 'Scramble competition' })
                      : tr({ zh: '地点', en: 'Location' })
                    : t('recon.competition')}</span>
                  {form.compWcaId ? (
                    <div className="submit-comp-pill">
                      <AppLink href={`/wca/comp/${encodeURIComponent(form.compWcaId)}`} className="submit-comp-name">
                        <CompCell compId={form.compWcaId} compName={form.comp} isZh={isZh} date={null} />
                      </AppLink>
                      <ClearButton onClick={clearPickedComp} isZh={isZh} variant="standalone" preserveFocus />
                    </div>
                  ) : (
                    <CompPicker
                      value={reconLocation(form, isZh)}
                      onChange={(v) => setField('comp', v)}
                      onUrlPaste={form.official === 'practice' ? undefined : (id) => setField('comp', id)}
                      onPick={applyPickedComp}
                      isZh={isZh}
                      hideFuture
                      hideCancelled
                      disableSuggestions={form.official !== 'wca'}
                      restrictComps={form.official === 'wca' ? personCompOptions : undefined}
                      presets={form.official === 'practice' ? [
                        { icon: <Home size={14} />, label: tr(RECON_HOME_LABEL), value: RECON_HOME_KEY },
                      ] : undefined}
                    />
                  )}
                </div>
              </div>


              {/* 非 WCA(非WCA比赛 / 练习):补国家(选完显示国旗) + 城市,WCA 比赛由所选比赛自动带出 */}
              {form.official !== 'wca' && (
                <div className="submit-row">
                  <label className="submit-field">
                    <span className="submit-label">{tr({ zh: '国家 / 地区', en: 'Country'
                    })}</span>
                    <CountryInput
                      value={form.country || ''}
                      onChange={(iso2) => setField('country', iso2.toLowerCase())}
                      placeholder=""
                    />
                  </label>
                  <label className="submit-field">
                    <span className="submit-label">{tr({ zh: '城市', en: 'City' })}</span>
                    <input
                      className="submit-field-input"
                      type="text"
                      value={form.city || ''}
                      onChange={(e) => setField('city', e.target.value)}
                      maxLength={100}
                    />
                  </label>
                  {dateField}
                </div>
              )}

              {!isPractice && (
                <div className="submit-row">
                  <label className={`submit-field${reusedCls('round')}`}>
                    <span className="submit-label">{t('recon.round')}</span>
                    {form.official === 'non_wca' ? (
                      <CompactSelect
                        variant="plain"
                        triggerClassName="submit-field-select"
                        label={form.round ? (selectedRoundStyle === 'number' ? t('recon.roundOption.numbered', { n: form.round }) : localizeRound(form.round, t)) : tr({ zh: '请选择', en: 'Select…' })}
                        ariaLabel={t('recon.round')}
                        value={form.round || ''}
                        items={[]}
                        onChange={value => setField('round', value)}
                        footer={close => (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {!selectedRoundStyle ? (
                              <>
                                <button type="button" className="compact-select-option" onClick={() => setRoundStyle('stage')}>
                                  {tr({ zh: '初赛 / 复赛 / 半决赛 / 决赛', en: 'Named stages' })}
                                </button>
                                <button type="button" className="compact-select-option" onClick={() => setRoundStyle('number')}>
                                  {tr({ zh: '数字轮次', en: 'Numbered rounds' })}
                                </button>
                              </>
                            ) : (
                              <button type="button" className="compact-select-option" onClick={() => { setRoundStyle(null); setField('round', ''); }}>
                                {tr({ zh: '切换轮次形式', en: 'Change round format' })}
                              </button>
                            )}
                            {selectedRoundStyle === 'stage' && ROUNDS_FALLBACK.map(r => (
                              <button type="button" key={r} aria-pressed={form.round === r} className={`compact-select-option${form.round === r ? ' active' : ''}`}
                                onClick={() => { setField('round', r); close(); }}>
                                {localizeRound(r, t)}
                              </button>
                            ))}
                            {selectedRoundStyle === 'number' && <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <input
                              autoComplete="off"
                              className="submit-field-input"
                              style={{ minWidth: 0 }}
                              size={12}
                              type="text"
                              inputMode="numeric"
                              aria-label={tr({ zh: '其他轮次', en: 'Other round' })}
                              placeholder={tr({ zh: '输入轮次数字', en: 'Enter round number' })}
                              value={form.round === 'f' ? '' : form.round || ''}
                              onChange={e => {
                                const value = e.target.value.trim();
                                if (value === '' || (/^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0)) {
                                  setField('round', value === '' ? '' : String(Number(value)));
                                }
                              }}
                              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); close(); } }}
                            />
                            {form.round && form.round !== 'f' && <ClearButton variant="standalone" onClick={() => setField('round', '')} />}
                            </div>}
                          </div>
                        )}
                      />
                    ) : (
                      <select className="submit-field-select" value={form.round || ''} onChange={e => setField('round', e.target.value)}>
                        <option value="">{tr({ zh: '请选择', en: 'Select…' })}</option>
                        {roundOptions.map(r => <option key={r} value={r}>{localizeRound(r, t)}</option>)}
                      </select>
                    )}
                  </label>
                  <label className="submit-field">
                    <span className="submit-label">#</span>
                    {form.official === 'non_wca' ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <input
                          autoComplete="off"
                          className="submit-field-input"
                          style={{ flex: 1, minWidth: 0 }}
                          type="text"
                          inputMode="numeric"
                          aria-label={tr({ zh: '第几把', en: 'Solve number' })}
                          placeholder={tr({ zh: '输入数字', en: 'Enter a number' })}
                          value={form.solveNum ?? ''}
                          onChange={e => {
                            const value = e.target.value.trim();
                            if (value === '' || (/^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0)) {
                              setField('solveNum', value === '' ? undefined : Number(value));
                            }
                          }}
                        />
                        {form.solveNum != null && <ClearButton variant="standalone" onClick={() => setField('solveNum', undefined)} />}
                      </div>
                    ) : (
                      <select
                      className="submit-field-select"
                      value={form.solveNum ?? ''}
                      onChange={e => setField('solveNum', e.target.value === '' ? undefined : Number(e.target.value))}
                    >
                      <option value="">{tr({ zh: '请选择', en: 'Select…' })}</option>
                      {form.solveNum != null && !solveNumOptions.includes(form.solveNum) && (
                        <option value={form.solveNum}>{form.solveNum}</option>
                      )}
                      {solveNumOptions.map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                    )}
                  </label>
                  <label className={`submit-field${reusedCls('groupId')}${groupOptions && groupOptions.length > 1 && !form.groupId && !roundGroupPending ? ' submit-field--invalid' : ''}`}>
                    <span className="submit-label">
                      {t('recon.group')}
                      {groupOptions && groupOptions.length > 1 && <SubmitRequiredBadge />}
                    </span>
                    {(() => {
                      // 已公示 → 用真实分组(多分组强制选);未公示 / 非 WCA → 兜底 A~Z。
                      const published = !!groupOptions && groupOptions.length > 0;
                      const base = published ? groupOptions! : ALPHA_GROUPS;
                      // 现有值(编辑/复用带入的非标准分组)不在列表里时也要可选,避免静默丢失。
                      const opts = form.groupId && !base.includes(form.groupId) ? [form.groupId, ...base] : base;
                      const needPick = published && groupOptions!.length > 1 && !form.groupId && !roundGroupPending;
                      // 单一公示分组已自动填入、无需占位;其余情形给「请选择」占位。
                      const withPlaceholder = !(published && groupOptions!.length === 1);
                      return (
                        <>
                          <select
                            value={form.groupId || ''}
                            onChange={e => selectGroup(e.target.value)}
                            disabled={groupMatchPending}
                            aria-required={published && groupOptions!.length > 1 ? true : undefined}
                            aria-invalid={needPick || undefined}
                            className={`submit-field-select${needPick ? ' submit-input-invalid' : ''}`}
                          >
                            {withPlaceholder && <option value="">{tr({ zh: '请选择', en: 'Select…' })}</option>}
                            {opts.map(g => <option key={g} value={g}>{g}</option>)}
                          </select>
                          {matchedGroup && rejectedGroupKey === groupMatchKey && <span className="submit-hint submit-hint-warn" role="alert">{tr({
                            zh: `该分组与已有打乱不符，只能选择 ${matchedGroup} 组`,
                            en: `This group does not match the existing scramble. Only group ${matchedGroup} can be selected.`,
                          })}</span>}
                          {needPick &&
                            <span className="submit-hint submit-hint-warn">{tr({ zh: '请先选择分组', en: 'Select a group first' })}</span>}
                          {published && groupOptions!.length > 1 && (
                            <button
                              type="button"
                              className="submit-group-compare"
                              onClick={e => { e.preventDefault(); setGroupCompareOpen(true); }}
                            >
                              <Rows3 size={12} /> {tr({ zh: '不确定?查打乱', en: 'Unsure? View scrambles' })}
                            </button>
                          )}
                        </>
                      );
                    })()}
                  </label>
                  {form.official === 'wca' && dateField}
                </div>
              )}

              <div className="submit-row submit-results-row">
                <label className="submit-field">
                  <span className="submit-label">{tr(isFmc ? { zh: '原始成绩', en: 'Original moves' } : { zh: '原始成绩(千分位)', en: 'Original time (0.001s)' })}</span>
                  <input
                    autoComplete="off"
                    className="submit-field-input"
                    type="text"
                    inputMode={isFmc ? 'numeric' : undefined}
                    value={isFmc ? toFmcInt(timeInput) : timeInput}
                    onFocus={() => {
                      setTimeUserTouched(true);
                      setTimeAutoSource(null);
                      timeAutoFilledRef.current = false;
                    }}
                    onChange={e => {
                      setTimeInput(isFmc ? toFmcInt(e.target.value) : e.target.value);
                      setTimeUserTouched(true);
                      setTimeAutoSource(null);
                      timeAutoFilledRef.current = false;
                    }}
                    title={tr(isFmc ? { zh: '成绩步数(正整数);自动填充后仍可手动改', en: 'Move count (positive integer); still editable after auto-fill'
                    } : { zh: '精确到千分位的成绩;自动填充后仍可手动改', en: 'Result to the thousandth; still editable after auto-fill'
                    })}
                  />
                  {timeAutoSource ? <span className="submit-hint">{timeAutoSource}</span> : null}
                </label>
                <label className="submit-field">
                  <span className="submit-label">{t('recon.single')}</span>
                  <input
                    autoComplete="off"
                    type="text"
                    inputMode={isFmc ? 'numeric' : undefined}
                    value={isFmc ? toFmcInt(form.value ?? '') : (form.value ?? '')}
                    onFocus={() => {
                      if (singleAutoSource) return;
                      setSingleUserTouched(true);
                      singleAutoFilledRef.current = false;
                    }}
                    onChange={e => {
                      setField('value', isFmc ? toFmcInt(e.target.value) : e.target.value);
                      setSingleUserTouched(true);
                      setSingleAutoSource(null);
                      singleAutoFilledRef.current = false;
                    }}
                    readOnly={!!singleAutoSource}
                    className={`submit-field-input${singleAutoSource ? ' submit-input-locked' : ''}`}
                    title={singleAutoSource ? tr({ zh: '自动填充值不可编辑;改 选手/比赛/项目/轮次/第几把 以重新获取', en: 'auto-filled, read-only; change person/comp/event/round/# to refetch'
                                        }) : undefined}
                  />
                  {timeLoading
                    ? <span className="submit-hint submit-hint-loading"><Spinner size={12} /> {tr({ zh: '自动获取中…', en: 'fetching…'
                    })}</span>
                    : singleAutoSource ? <span className="submit-hint">{singleAutoSource}</span> : null}
                </label>
                <label className="submit-field">
                  <span className="submit-label">{t('recon.badge.singleRecord')}</span>
                  <RecordSelect
                    value={form.regionalSingleRecord || ''}
                    onFocus={() => setSingleRecordUserTouched(true)}
                    onChange={(v) => { setField('regionalSingleRecord', v); setSingleRecordUserTouched(true); }}
                    personIso2={form.personCountry}
                    official={form.official}
                  />
                  {recordLoading
                    ? <span className="submit-hint submit-hint-loading"><Spinner size={12} /> {tr({ zh: '自动获取中…', en: 'fetching…'
                    })}</span>
                    : (!singleRecordUserTouched && form.regionalSingleRecord && recordAutoSource) ? <span className="submit-hint">{recordAutoSource}</span> : null}
                </label>
                <label className="submit-field">
                  <span className="submit-label">{t('recon.average')}</span>
                  <input
                    autoComplete="off"
                    type="text"
                    value={avgInput}
                    onFocus={() => {
                      if (avgAutoSource) return;
                      setAvgUserTouched(true);
                      avgAutoFilledRef.current = false;
                    }}
                    onChange={e => {
                      setAvgInput(e.target.value);
                      setAvgUserTouched(true);
                      setAvgAutoSource(null);
                      avgAutoFilledRef.current = false;
                    }}
                    readOnly={!!avgAutoSource}
                    className={`submit-field-input${avgAutoSource ? ' submit-input-locked' : ''}`}
                    title={avgAutoSource ? tr({ zh: '自动填充值不可编辑;改选手/比赛/项目/轮次以重新获取', en: 'auto-filled, read-only; change person/comp/event/round to refetch'
                                        })
                      : undefined}
                  />
                  {avgLoading
                    ? <span className="submit-hint submit-hint-loading"><Spinner size={12} /> {tr({ zh: '自动获取中…', en: 'fetching…'
                    })}</span>
                    : avgAutoSource ? <span className="submit-hint">{avgAutoSource}</span> : null}
                </label>
                <label className="submit-field">
                  <span className="submit-label">{t('recon.badge.averageRecord')}</span>
                  <RecordSelect
                    value={form.regionalAverageRecord || ''}
                    onFocus={() => setAverageRecordUserTouched(true)}
                    onChange={(v) => { setField('regionalAverageRecord', v); setAverageRecordUserTouched(true); }}
                    personIso2={form.personCountry}
                    official={form.official}
                  />
                  {recordLoading
                    ? <span className="submit-hint submit-hint-loading"><Spinner size={12} /> {tr({ zh: '自动获取中…', en: 'fetching…'
                    })}</span>
                    : (!averageRecordUserTouched && form.regionalAverageRecord && recordAutoSource) ? <span className="submit-hint">{recordAutoSource}</span> : null}
                </label>
              </div>

            {/* 三类打乱共享一个输入区;下拉只切换视图,不清空其他类型已有的值。 */}
            <div className={`submit-field submit-block${submitError?.field === 'scramble' ? ' submit-field--invalid' : ''}`}>
              <span className="submit-label submit-label-row">
                <span>{t('recon.scramble')}</span>
                <select
                  className="submit-field-select submit-scramble-type-select"
                  aria-label={tr({ zh: '打乱类型', en: 'Scramble type' })}
                  value={scrambleField}
                  onChange={e => {
                    setActiveVkbField(null);
                    setScrambleField(e.target.value as ScrambleField);
                  }}
                >
                  <option value="wca">{tr(originalScrambleLabel)}</option>
                  <option value="optimal">{t('recon.optimalScramble')}</option>
                  <option value="generic">{tr(otherScrambleLabel)}</option>
                </select>
              </span>
              <textarea
                autoComplete="off"
                key={scrambleField}
                rows={1}
                ref={scrambleInputRef}
                value={activeScrambleValue}
                readOnly={scrambleField === 'wca' && !!scrambleAutoSource}
                inputMode={isMobile ? 'none' : undefined}
                className={`submit-field-textarea submit-scramble-textarea${scrambleField === 'wca' && scrambleAutoSource ? ' submit-input-locked' : ''}`}
                title={scrambleField === 'wca' && scrambleAutoSource
                  ? tr({ zh: '自动填充值不可编辑;改 比赛/项目/轮次/分组/第几把 以重新获取', en: 'auto-filled, read-only; change comp/event/round/group/# to refetch'
                                    })
                  : undefined}
                onChange={e => updateActiveScramble(e.target.value)}
                onFocus={() => {
                  if (scrambleField === 'wca') {
                    if (scrambleAutoSource) return;
                    setScrambleUserTouched(true);
                    scrambleAutoFilledRef.current = false;
                  } else if (scrambleField === 'optimal') {
                    setOptimalUserTouched(true);
                    setOptimalAutoSource(null);
                    optimalAutoFilledRef.current = false;
                  }
                  setActiveVkbField(scrambleField);
                }}
                onBlur={() => {
                  setActiveVkbField(f => f === scrambleField ? null : f);
                  setActiveScrambleValue(normalizeReconScrambleSpacing(form.event || '', activeScrambleValue));
                }}
              />
              {isMobile && (
                <CubeKeyboardSection
                  target={scrambleInputRef}
                  mobileVisible={activeVkbField === scrambleField}
                  onInput={() => {
                    if (scrambleInputRef.current) {
                      updateActiveScramble(scrambleInputRef.current.value);
                    }
                  }}
                />
              )}
              {scrambleField !== 'generic' && scrambleLoading
                ? <span className="submit-hint submit-hint-loading"><Spinner size={12} /> {tr({ zh: '自动获取中…', en: 'fetching…'
                })}</span>
                : scrambleField === 'wca' && scrambleAutoSource
                  ? <span className="submit-hint">{scrambleAutoSource}</span>
                  : scrambleField === 'optimal' && optimalAutoSource
                    ? <span className="submit-hint">{optimalAutoSource}</span>
                    : null}
              {renderSubmitError('scramble')}
              {scrambleField === 'generic' && inferredOpening?.draft === draftIdentity && inferredOpening.scramble === form.scramble &&
                <span className="submit-hint">{tr({ zh: '由视频推定的等价打乱', en: 'Equivalent scramble inferred from the video' })}</span>}
            </div>

            {/* 同选手 + 同打乱:不硬拒,要求二选一说明原因(值入 dupReason)。占位打乱 '?' 已豁免不会触发。 */}
            {dupId != null && (
              <div className={`submit-block submit-dup-reason${submitError?.field === 'dupReason' ? ' submit-field--invalid' : ''}`}>
                <div className="submit-dup-reason-head">
                  <AlertTriangle size={14} />
                  <span>
                    {tr({ zh: '复盘 ', en: 'Reconstruction ' })}
                    <Link href={`${langPrefix}/recon/${dupId}`} target="_blank" rel="noopener" className="submit-warning-link">#{dupId}</Link>
                    {tr({ zh: ' 的选手和打乱均与本次相同。如需继续，请选择原因。', en: ' has the same solver and scramble. Choose a reason to continue.' })}
                    <SubmitRequiredBadge />
                  </span>
                </div>
                <LiquidGlassChips ariaLabel={tr({ zh: '重复原因', en: 'Reason for duplicate' })}
                  items={DUP_REASON_OPTIONS.map(opt => ({ value: opt.value, label: tr(opt.label) }))}
                  value={form.dupReason || null} onChange={value => setField('dupReason', value)} />
                {renderSubmitError('dupReason')}
              </div>
            )}

            {/* Mobile: inline player between scramble and solution */}
            {isMobile && form.event && (
              <div className="submit-inline-player">
                {renderReconPlayer()}
              </div>
            )}

            {/* Solution */}
            <div className={`submit-field submit-block${submitError?.field === 'solution' ? ' submit-field--invalid' : ''}`}>
              <span className="submit-label submit-label-row">
                <span>
                  {t('recon.solution')}
                  {!timingOnly && <SubmitRequiredBadge />}
                  {stats && stats.stm > 0 && (
                    <span className="submit-label-stats">
                      {' ('}{stats.stm} STM
                      {stats.tps > 0 && `, ${stats.tps} ${form.event === 'sq1' ? 'SPS' : 'TPS'}`}
                      {')'}
                    </span>
                  )}
                </span>
                {canNormalize && (
                  <button
                    type="button"
                    className={`recon-cross-toggle${normalized ? ' active' : ''}`}
                    onClick={(e) => { e.preventDefault(); setNormalized(v => !v); }}
                    title={normalized ? t('recon.showOriginal') : t('recon.normalizeCross')} aria-label={normalized ? t('recon.showOriginal') : t('recon.normalizeCross')}
                    tabIndex={-1}
                  >
                    <ArrowRightLeft size={12} />
                  </button>
                )}
              </span>
              {readOnly ? (
                <pre className="submit-field-textarea submit-solution-textarea submit-readonly-source" aria-label={tr({ zh: '解法原文', en: 'Solution source' })}><code>{form.solution || form.recon || ''}</code></pre>
              ) : normalized ? (
                <SolutionView
                  text={displaySolution}
                  html={form.solutionHtml}
                  event={form.event}
                  scramble={getReconScramble(form)}
                  sourceText={displaySolution}
                  playerRef={playerRef}
                  crossNormalized={true}
                />
              ) : (
                <ReconSolutionField
                  event={form.event}
                  ref={solutionFieldRef}
                  value={form.solution || ''}
                  html={form.solutionHtml}
                  onChange={(text, html) => { setField('solution', text); setField('solutionHtml', html); }}
                  onCaretSync={(textBefore) => syncReconPlayerCursorFromText(playerRef.current, textBefore)}
                  scramble={getReconScramble(form)}
                  isMobile={isMobile}
                  mobileKeyboardVisible={activeVkbField === 'solution'}
                  onFocusField={() => setActiveVkbField('solution')}
                  onBlurField={() => setActiveVkbField(f => f === 'solution' ? null : f)}
                />
              )}
              {videoApplied && <span className="submit-hint" role="status">
                {tr({ zh: '已从视频填入解法', en: 'Solution filled from video' })}
              </span>}
              {renderSubmitError('solution')}
            </div>

            <div className="submit-row submit-duration-row">
              {(['pickupTime', 'putdownTime'] as const).map(field => {
                const isPickup = field === 'pickupTime';
                const inputId = `${timingFieldId}-${field}`;
                return (
                  <div className={`submit-field submit-field-duration${submitError?.field === field ? ' submit-field--invalid' : ''}`} key={field}>
                    <div className="submit-label-row">
                      <label className="submit-label" htmlFor={inputId}>
                        {isPickup
                          ? tr({ zh: '起表用时（秒）', en: 'Pickup time (s)' })
                          : tr({ zh: '拍表用时（秒）', en: 'Putdown time (s)' })}
                        {timingPairRequired && <SubmitRequiredBadge />}
                      </label>
                      <InfoTooltip icon={HelpCircle} iconSize={14}
                        ariaLabel={isPickup ? tr({ zh: '起表用时说明', en: 'About pickup time' }) : tr({ zh: '拍表用时说明', en: 'About putdown time' })}
                        content={isPickup
                          ? tr({ zh: '如果起表后 250 毫秒才开始转第一步，就填写 0.250。', en: 'Enter 0.250 if the first turn starts 250 milliseconds after the timer starts.' })
                          : tr({ zh: '如果最后一步做完后过了 250 毫秒才拍表，就填写 0.250。', en: 'Enter 0.250 if you stop the timer 250 milliseconds after finishing the last turn.' })} />
                    </div>
                    <input id={inputId} className="submit-field-input" type="number" inputMode="decimal" min="0" max="359999.999" step="0.001"
                      required={timingPairRequired}
                      aria-required={timingPairRequired || undefined}
                      aria-invalid={submitError?.field === field || undefined}
                      value={form[field] ?? ''} onChange={e => setField(field, e.target.value === '' ? null : Number(e.target.value))} />
                    {renderSubmitError(field)}
                  </div>
                );
              })}
            </div>

            {needsUnsolvedReason && (
              <label className={`submit-field submit-block${!form.unsolvedReason?.trim() ? ' submit-field--invalid' : ''}`}>
                <span className="submit-label">
                  {tr({ zh: '未复原原因', en: 'Reason the puzzle is not solved' })}
                  <SubmitRequiredBadge />
                </span>
                <span className="submit-hint submit-hint-warn" role="alert">
                  {tr({
                    zh: '修复解法,或说明未还原理由',
                    en: 'Fix the solution or explain why.',
                  })}
                </span>
                <textarea
                  autoComplete="off"
                  ref={unsolvedReasonRef}
                  className="submit-field-textarea"
                  value={form.unsolvedReason || ''}
                  onChange={(event) => setField('unsolvedReason', event.target.value)}
                  rows={2}
                  maxLength={1000}
                  required
                  aria-invalid={!form.unsolvedReason?.trim() || undefined}
                />
              </label>
            )}

            <div className="submit-row">
                <div className={`submit-field submit-field-wide${reusedCls('videoUrl')}`}>
                  <label className="submit-label" htmlFor="recon-video-urls">
                    {tr({ zh: '视频', en: 'Videos' })}
                  </label>
                  <div className="submit-video-upload submit-video-actions">
                    {videoSourceControls}
                    {selectedVideo && <span className="submit-hint submit-video-filename" aria-live="polite">
                      {videoForSubmit && tr({ zh: '将随复盘提交：', en: 'Video to submit: ' })}
                      <bdi>{(videoForSubmit ?? selectedVideo).file.name}</bdi>
                    </span>}
                    {videoForSubmit ? <button type="button" className="submit-reuse-btn" onClick={() => selectAttachment()}>
                      {tr({ zh: '取消选用', en: 'Remove from submission' })}
                    </button> : isMember && localVideo && <button type="button" className="submit-reuse-btn" onClick={() => selectAttachment(localVideo)}>
                      {tr({ zh: '作为本次复盘视频', en: 'Use for this submission' })}
                    </button>}
                    {!isMember && <button type="button" className="submit-reuse-btn" onClick={requestVideoMembership}>
                      {tr({ zh: '开通 Pro 保存视频', en: 'Get Pro to save videos' })}
                    </button>}
                  </div>
                  {videoLinkEntry}
                  {splitReconVideoGroups(form.videoUrl || '').map((group, index, groups) => (
                    <div key={index} className="submit-video-group">
                      <div className="submit-video-upload submit-video-heading">
                        <label className="submit-label" htmlFor={index === 0 ? 'recon-video-urls' : 'recon-video-urls-' + index}>
                          {tr({ zh: '视频', en: 'Video' })} {index + 1}
                        </label>
                        {group && <ClearButton variant="standalone" onClick={() => setField('videoUrl', groups.map((value, i) => i === index ? '' : value).join('\n\n'))} />}
                        {groups.length > 1 && <ClearButton variant="standalone"
                          ariaLabel={tr({ zh: `移除视频 ${index + 1}`, en: `Remove video ${index + 1}` })}
                          onClick={() => setField('videoUrl', groups.filter((_, i) => i !== index).join('\n\n'))} />}
                        {index === 0 && <button type="button" className="submit-reuse-btn submit-video-add"
                          onClick={() => setField('videoUrl', (form.videoUrl || '') + '\n\n')}>
                          {tr({ zh: '添加视频', en: 'Add video' })}
                        </button>}
                      </div>
                      <textarea
                        autoComplete="off"
                        id={index === 0 ? 'recon-video-urls' : 'recon-video-urls-' + index}
                        className="submit-field-textarea"
                        value={group}
                        onChange={e => setField('videoUrl', groups.map((value, i) => i === index ? e.target.value : value).join('\n\n'))}
                        onBlur={async () => {
                          const cur = normalizeReconVideoUrls(form.videoUrl || '');
                          if (cur !== (form.videoUrl || '')) setField('videoUrl', cur);
                          if (!/b23\.tv/i.test(cur)) return;
                          const lines = cur.split('\n');
                          let changed = false;
                          const resolved = await Promise.all(lines.map(async line => {
                            const trimmed = line.trim();
                            const m = trimmed.match(/https?:\/\/b23\.tv\/\S+/i);
                            if (!m) return line;
                            try {
                              const res = await resolveShortUrl(m[0]);
                              if (res.url) {
                                changed = true;
                                return normalizeReconVideoUrls(line.replace(m[0], res.url));
                              }
                            } catch { /* keep short link on failure */ }
                            return line;
                          }));
                          if (changed) {
                            // Do not overwrite edits made while a short link is resolving.
                            setForm(prev => prev.videoUrl === cur ? { ...prev, videoUrl: resolved.join('\n') } : prev);
                            pruneReused('videoUrl');
                          }
                        }}
                        rows={2}
                      />
                    </div>
                  ))}
                  <span className="submit-hint">
                    {tr({ zh: '同一视频的不同平台链接放在一起，每行一个；不同视频请点击“添加视频”。', en: 'Keep links to the same video together, one per line. Use “Add video” for a different video.' })}
                  </span>
                  {videoError}
                  {renderSubmitError('videoUrl')}
                </div>
              </div>

              <div className="submit-row submit-meta-row">
                <label className={`submit-field${reusedCls('method')}`}>
                  <span className="submit-label">{t('recon.method')}</span>
                  <input
                    autoComplete="off"
                    className="submit-field-input"
                    type="text"
                    list="recon-method-options"
                    value={editingMethod ? form.method || '' : reconMethod(form.method, isZh)}
                    onFocus={() => { setMethodUserTouched(true); setEditingMethod(true); }}
                    onChange={e => setField('method', e.target.value)}
                    onBlur={() => setEditingMethod(false)}
                  />
                  <datalist id="recon-method-options">
                    {[...new Set([...(methodCubeHistory?.methods ?? []), ...METHODS].map(m => reconMethod(m, false)))]
                      .map(m => <option key={m} value={m} label={reconMethod(m, isZh)} />)}
                  </datalist>
                </label>
                <label className={`submit-field${reusedCls('cube')}`}>
                  <span className="submit-label">{t('recon.cube')}</span>
                  <input
                    autoComplete="off"
                    className="submit-field-input"
                    type="text"
                    list="recon-cube-options"
                    value={form.cube || ''}
                    onFocus={() => setCubeUserTouched(true)}
                    onChange={e => { setField('cube', e.target.value); setCubeUserTouched(true); }}
                  />
                  <datalist id="recon-cube-options">
                    {(methodCubeHistory?.cubes ?? []).map(cb => <option key={cb} value={cb} />)}
                  </datalist>
                </label>
                <label className={`submit-field submit-field-wide${reusedCls('note')}`}>
                  <span className="submit-label">{t('recon.note')}</span>
                  <textarea
                    autoComplete="off"
                    className="submit-field-textarea"
                    value={form.note || ''}
                    onChange={e => setField('note', e.target.value)}
                    rows={1}
                  />
                </label>
              </div>

              <div className="submit-row submit-meta-row">
                <div className={`submit-field${reusedCls('reconer')}`}>
                  <span className="submit-label">{t('recon.reconstructor')}</span>
                  {form.reconerId ? (
                    <div className="submit-solver-pill">
                      <Flag iso2={reconerCountry || ''} />
                      <span className="submit-solver-name">{displayCuberName(form.reconer || '', isZh)}</span>
                      <ClearButton onClick={clearReconer} isZh={isZh} variant="standalone" preserveFocus />
                    </div>
                  ) : (
                    <WcaPersonPicker
                      value={null}
                      onChange={handleReconerPick}
                      onQueryChange={handleReconerQueryChange}
                      defaultQuery={form.reconer || ''}
                      allowFreeText
                      isZh={isZh}
                      placeholder={tr({ zh: '输入姓名或搜 WCA ID', en: 'Enter a name or search WCA ID'
                    })}
                    />
                  )}
                </div>
                <label className={`submit-field${reusedCls('reconDate')}`}>
                  <span className="submit-label">{t('recon.reconDate')}</span>
                  <DateInput value={form.reconDate || ''} onChange={(value) => setField('reconDate', value)} />
                </label>
                <label className="submit-field submit-field-wide">
                  <span className="submit-label">{tr({ zh: '可见性', en: 'Visibility' })}</span>
                  <select
                    className="submit-field-select"
                    disabled={communityDisabled}
                    value={communityDisabled ? 'private' : form.visibility ?? 'public'}
                    onChange={e => setField('visibility', e.target.value as ReconSolve['visibility'])}
                  >
                    {VISIBILITY_OPTIONS.filter(opt => !communityDisabled || opt.value === 'private').map(opt => (
                      <option key={opt.value} value={opt.value}>{tr(opt.title)}</option>
                    ))}
                  </select>
                  <span className="submit-hint">{tr(activeVisibility.desc)}</span>
                </label>
              </div>

            {/* Submit buttons */}
            {renderSubmitError('submit')}
            <div className="submit-actions">
              <button className="submit-btn submit-btn-primary" onClick={handleSubmit} disabled={saving || groupMatchPending}>
                {saving
                  ? t('recon.submitting')
                  : isEditing
                    ? t('recon.saveChanges')
                    : timingOnly ? tr({ zh: '保存', en: 'Save' }) : t('recon.submitRecon')}
              </button>
              <Link href={isEditing ? `${langPrefix}/recon/${editId}` : `${langPrefix}/recon`} className="submit-btn submit-btn-cancel">
                {t('recon.cancel')}
              </Link>
            </div>

            {/* Danger Zone */}
            {isEditing && editId && !readOnly && (
              <div className="submit-danger-zone">
                <div className="submit-danger-zone-header">{t('recon.dangerZone')}</div>
                <div className="submit-danger-zone-body">
                  <button
                    type="button"
                    className="submit-btn submit-btn-danger"
                    onClick={async () => {
                      if (readOnly || !confirm(t('recon.confirmDelete'))) return;
                      try {
                        await deleteRecon(Number(editId));
                        router.push(`${langPrefix}/recon`);
                      } catch (err) {
                        alert(`Delete failed: ${(err as Error).message}`);
                      }
                    }}
                  >
                    {t('recon.delete')}
                  </button>
                  <span className="submit-danger-zone-hint">{t('recon.deleteIrreversible')}</span>
                </div>
              </div>
            )}
          </fieldset>
        </div>
      </div>
      {videoReviewDialog}
    </div>
  );
}
