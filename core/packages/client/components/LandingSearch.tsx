'use client';
import MoreToggle from '@/components/MoreToggle';
import { ForumAiNotice } from '@/components/forum/ForumAiDisclosure';
import { useExplicitEnglishPath } from '@/hooks/useExplicitEnglishPath';
import { assistantEntryAccess, saveChatReturn } from '@/lib/assistant-entry';
import { assistantAuthContinuation, assistantReturnPath, canUseAssistant } from '@/lib/assistant-auth-continuation';
import { installedGenerativeAiDisabled, useInstalledGenerativeAiDisabled } from '@/lib/installed-content';
import { THEMES } from '@/lib/deskpet-themes';
import { saveAssistantImages } from '@/lib/site-assistant-images';
import { getAuthUser, getRolePreview } from '@/lib/auth-store';
import { subscribeAssistantQueue } from '@/lib/assistant-queue-subscription';
import { assistantQueueRequest, AssistantQueueError } from '@/lib/assistant-queue';
import { defaultReplayAnswer } from '@cuberoot/shared/site-assistant-replay';
import { useAssistantProvider } from '@/hooks/useAssistantProvider';
import type { AssistantDeliveryMode, AssistantQueueSnapshot, AssistantDurableInput } from '@cuberoot/shared/site-assistant';

/**
 * Landing-page site search — full port of packages/client-vite/src/components/LandingSearch.tsx.
 *
 * Data layer lives in lib/site-search.ts (cards/tools/lookups/stats/persons/comps/
 * recons/glossary/about/stack/algSets/platform/forum). This component is
 * the dropdown UI shell.
 *
 * Next.js adaptations (vs Vite):
 *  - next/link Link href + useRouter().push instead of react-router
 *  - [lang] path prefix `/${lang}/...` in hrefs instead of ?lang= query
 *  - EventIcon lazy-loaded via next/dynamic (was React.lazy in Vite)
 *  - Browser speech recognition and smart paste reuse the shared hooks/utilities.
 */
import { Tooltip } from '@/components/Tooltip';
import { SiteGlassLayer } from '@/components/SiteGlassLayer';
import { WcaPersonTeamBadge } from '@/components/WcaPersonTeamBadge';
import { lazy, Suspense, useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from 'react';
import Link from '@/components/AppLink';
import { useParams } from 'next/navigation';
import { useEntryRouter as useRouter } from '@/hooks/useEntryRouter';
import dynamic from 'next/dynamic';
import {
  ImagePlus, Plus, Trophy, BarChart3, Medal, UserRound, Tent, Globe2, Pin, MessageSquare,
  CalendarDays, LayoutGrid, Wrench, ArrowRight, ArrowUp, Search, Clipboard,
  ScanSearch, BookA, BookOpen, Library, Code as CodeIcon, Mic, Sparkles, type LucideIcon,
} from '@app-foundation/icons/lucide';
import { Flag } from '@/components/Flag';
import { RecordBadge } from '@/components/RecordBadge/RecordBadge';
import { displayCuberName } from '@/lib/cuber-name-display';
import { CompCell } from '@/components/CompCell/CompCell';
import { compLinkProps } from '@/lib/comp-link';
import { reconPathSeg } from '@/lib/recon-seo';
import { localizeCity } from '@/lib/city-localize';
import { formatDateRangeIso } from '@/lib/wca-date';
import {
  useSiteSearch, searchKnownAlgSets,
  METRIC_LABEL_OVERRIDE,
  INITIAL_RENDER_CAP,
  type SiteSearchCard,
  type ReconHit,
  type GlossaryHit,
  type AlgSetHit,
} from '@/lib/site-search';
import { wikiHeadingRank } from '@/lib/wiki-slug';
import { isFormulaQuery } from '@/lib/formula-search';
import { detectPasteIntent, type PasteIntent } from '@/lib/smart-paste';
import { speechInputError } from '@/lib/speech-input-error';
import { useSpeechToText } from '@/hooks/useSpeechToText';
import './landing_search.css';
import { usePanelClamp } from '@/hooks/usePanelClamp';
import { ensureAssistantConversation, useAssistantWorkspace } from '@/hooks/useAssistantWorkspace';
import { assistantConversations, assistantOwner, type AssistantConversation } from '@/lib/assistant-conversations';
import { trFor } from '@/i18n/tr';
import { useAuthUser, authActions } from '@/lib/auth-store';
import type { AssistantTurn } from '@/components/SiteAssistantDialog';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { requestsForeignPrivateData, isAssistantNavigationTarget, assistantOpenTarget, assistantTrainingLinkMode, SITE_ASSISTANT_QUESTION_MAX_LENGTH, type AssistantStatus, type AssistantAnswer, type AssistantErrorCode, type AssistantImage } from '@cuberoot/shared/site-assistant';
import { ASSISTANT_ERROR_TEXT } from '@/lib/site-assistant-errors';
import { useAssistantThinkingMode } from '@/hooks/useAssistantThinkingMode';
import { assistantImageHistory, sendAssistantEvent } from '@/lib/site-assistant-request';
import type { AssistantBrowserTiming } from '@cuberoot/shared/site-assistant';
import { assistantTurnHistory } from '@/lib/assistant-turn-history';
import type { AssistantReference } from '@cuberoot/shared/site-assistant';
import { replaceAssistantAlgorithm } from '@cuberoot/shared/site-assistant-algorithms';
import { missingOverviewExamples } from '@/lib/assistant-algorithms';
import type { AssistantMessageLocation } from '@/lib/assistant-message-search';
import type { AssistantConversationSnapshot } from '@/lib/assistant-conversations';
import { ALG_PUZZLES, getAlgSetMeta } from '@cuberoot/shared/alg-catalog';
import type { AlgCase } from '@cuberoot/shared/alg-types';

// Search itself needs neither the Markdown renderer nor the conversation tools.
const loadAssistantDialog = () => import('@/components/SiteAssistantDialog');
const SiteAssistantDialog = lazy(loadAssistantDialog);
const SiteAssistantAnswerText = lazy(() => loadAssistantDialog().then(m => ({ default: m.SiteAssistantAnswerText })));
const warmAssistant = () => { void loadAssistantDialog().catch(() => {}); };

// Load the shared event SVGs only when a search result needs an icon.
const EventIcon = dynamic(
  () => import('@/components/EventIcon/EventIcon').then(m => ({ default: m.EventIcon })),
  {
    ssr: false,
    // 同尺寸空位:图标晚到时结果行不左右抖(CSS 里是 1.2em 见方)。
    loading: () => <span className="landing-search-event-icon" aria-hidden="true" />,
  },
);

const CaseThumb = dynamic(
  () => import('@/components/CaseThumb').then(m => ({ default: m.CaseThumb })),
  { ssr: false },
);

function AlgSetResultThumb({ hit }: { hit: AlgSetHit }) {
  const [firstCase, setFirstCase] = useState<AlgCase | null>(null);
  const puzzle = ALG_PUZZLES.find(candidate => candidate === hit.puzzle);

  useEffect(() => {
    if (!puzzle) return;
    let cancelled = false;
    void import('@/lib/alg_case_alignment').then(({ loadAlg }) => loadAlg(puzzle, hit.setSlug))
      .then(data => { if (!cancelled) setFirstCase(data.cases[0] ?? null); })
      .catch(() => { if (!cancelled) setFirstCase(null); });
    return () => { cancelled = true; };
  }, [puzzle, hit.setSlug]);

  if (!puzzle || !firstCase) return null;

  const alg = firstCase.algs.flat()[0]?.alg ?? firstCase.standard ?? '';
  return (
    <CaseThumb
      puzzle={puzzle}
      set={hit.setSlug}
      sticker={firstCase.sticker}
      alg={alg}
      setup={firstCase.setup}
      size={36}
      local
      sq1SideBySide={puzzle === 'sq1'}
    />
  );
}

const ICON_MAP: Record<string, LucideIcon> = {
  Trophy, BarChart3, Medal, UserRound, Tent, Globe2, Pin,
};

export type LandingSearchCard = SiteSearchCard;

const RECON_INITIAL_CAP = 10;
const COMP_INITIAL_CAP = 10;

const PLACEHOLDERS_ZH = [
  '今天从哪里开始?',
  '最近在参加什么比赛?',
  '想查谁的成绩?',
  '哪个项目的世界纪录?',
  '想看哪一年的统计?',
  '哪个公式还没背会?',
  '今天练 PLL 还是 OLL?',
  '上周末谁拿了冠军?',
  '想复盘哪场比赛?',
  '中国选手谁最快?',
  '哪个赛事即将开始?',
  '想学什么新方法?',
];
const PLACEHOLDERS_EN = [
  'Where to start today?',
  'Which comp are you at?',
  'Look up a cuber?',
  'Find a world record?',
  'Browse stats by year?',
  'Which alg to drill?',
  'PLL or OLL today?',
  'Who won last weekend?',
  'Recon a recent solve?',
  'Search a competition?',
  'Try a new method?',
  'Curious about an event?',
];

function dayOfYear(d: Date): number {
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  const current = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.floor((current - start) / 86400000);
}

function rotatingPlaceholder(isZh: boolean, day: number): string {
  const list = (isZh ? PLACEHOLDERS_ZH : PLACEHOLDERS_EN);
  return list[day % list.length];
}

function HeaderMore({ overflow, title, href, onClick }: {
  overflow: number;
  title: string;
  href?: string;
  onClick?: () => void;
}) {
  const inner = (
    <>
      +{overflow}
      <ArrowRight size={12} strokeWidth={1.75} />
    </>
  );
  if (href) {
    return (
      <Link href={href} prefetch={false} className="landing-search-header-more" onClick={onClick} title={title}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" className="landing-search-header-more" onClick={onClick} title={title}>
      {inner}
    </button>
  );
}

interface Props {
  /** Reuse the same request/composer implementation inside the chat workspace. */
  conversation?: { searchTarget?: AssistantMessageLocation; initial: AssistantConversationSnapshot; active: boolean; onChange: (snapshot: Partial<AssistantConversationSnapshot>) => void; owner: string; id: string; pending?: AssistantConversation['pending'] };
  workspaceEntry?: boolean;
  showChatLink?: boolean;

  cards: LandingSearchCard[];
  lang: 'zh' | 'en';
  /** Controlled query for the standalone /search page. Omit on the homepage. */
  query?: string;
  onQueryChange?: (query: string) => void;
  /** Keep results in document flow instead of behaving like a dismissible dropdown. */
  persistentResults?: boolean;
  autoFocus?: boolean;
}

export default function LandingSearch({
  cards,
  lang,
  query: controlledQuery,
  onQueryChange,
  persistentResults = false,
  autoFocus = false,
  conversation,
  workspaceEntry: usesAssistantWorkspace = false,
  showChatLink = false,
}: Props) {
  const tr = trFor(lang);
  const isZh = lang === 'zh';
  const searchOnly = useInstalledGenerativeAiDisabled();
  const workspaceEntry = usesAssistantWorkspace && !searchOnly;
  const chatLinkLabel = tr({ zh: '聊天助手', en: 'Chat assistant' });
  const assistantUser = useAuthUser();
  const workspaceOwner=useMemo(()=>assistantUser&&conversation?.owner&&!getRolePreview()?conversation.owner:undefined,[assistantUser,conversation?.owner]);
  const owner = assistantOwner(assistantUser);
  const workspace = useAssistantWorkspace(owner);
  const assistantAllowed = !searchOnly && canUseAssistant(assistantUser);
  const authSendLabel = tr({ zh: '登录并发送', en: 'Sign in and send' });
  const authPlaceholder = tr({ zh: '登录后使用 Agent', en: 'Sign in to chat' });
  const [authNotice, setAuthNotice] = useState('');
  const saveAuthDraft = useCallback((text: string, send = false) => {
    const id = conversation?.id ?? ensureAssistantConversation(owner).id;
    const saved = assistantAuthContinuation.read();
    return assistantAuthContinuation.save({ id, text, uid: assistantUser?.uid ?? null,
      returnTo: saved?.id === id ? saved.returnTo : assistantReturnPath(),
      scrollY: saved?.id === id ? saved.scrollY : window.scrollY }, send);
  }, [conversation?.id, owner, assistantUser?.uid]);
  const rememberDraft = useCallback((text: string) => {
    if (installedGenerativeAiDisabled()) return;
    if (!assistantAllowed || (conversation && assistantAuthContinuation.read()?.id === conversation.id)) saveAuthDraft(text);
    setAuthNotice('');
  }, [assistantAllowed, conversation?.id, saveAuthDraft]);
  useEffect(() => {
    if (!workspaceEntry || assistantUser || installedGenerativeAiDisabled()) return;
    const saved = assistantAuthContinuation.read();
    if (!saved || saved.uid !== null || saved.returnTo !== assistantReturnPath()) return;
    if (saved.phase === 'auth') assistantAuthContinuation.save(saved);
    assistantConversations.create(owner, saved.id);
    assistantConversations.patch(owner, saved.id, { draft: saved.text });
    assistantConversations.select(owner, saved.id);
  }, [workspaceEntry, owner, assistantUser]);
  const temporary=workspace.conversations.find(chat=>chat.id===conversation?.id)?.temporary;
  const currentChat = workspace.conversations.find(chat => chat.id === workspace.activeId);
  const params = useParams<{ lang?: string }>();
  // Pattern B: English is the bare path → empty prefix; only Chinese is /zh.
  const effLang = params?.lang === 'zh' || params?.lang === 'en' ? params.lang : lang;
  const explicitEnglish = useExplicitEnglishPath();
  const langPrefix = effLang === 'zh' ? '/zh' : explicitEnglish ? '/en' : '';
  const [internalQuery, setInternalQuery] = useState('');
  const query = conversation ? conversation.initial.draft : workspaceEntry ? currentChat?.snapshot.draft ?? '' : controlledQuery ?? internalQuery;
  const setQuery = useCallback((value: string) => {
    rememberDraft(value);
    if (workspaceEntry) {
      assistantConversations.patch(owner, ensureAssistantConversation(owner).id, { draft: value });
      return;
    }
    if (controlledQuery === undefined) setInternalQuery(value);
    onQueryChange?.(value);
  }, [controlledQuery, onQueryChange, workspaceEntry, owner, rememberDraft]);
  const [open, setOpen] = useState(false);
  const { listening, status: micStatus, error: micError, microphone, start: micStart, stop: micStop, cancel: micCancel } = useSpeechToText({
    lang: isZh ? 'zh-CN' : 'en-US',
    onResult: text => { setQuery(text); setOpen(true); },
  });
  const micLabel = listening ? tr({ zh: '停止录音', en: 'Stop dictation' }) : tr({ zh: '语音输入', en: 'Voice input' });
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const plusMenuRef = useRef<HTMLDivElement>(null);
  usePanelClamp(plusMenuOpen, plusMenuRef);
  // SSR 和 hydration 首帧固定用同一个文案;挂载后才读取当天日期。
  // 否则服务器与手机跨 UTC 日期时会各选中相邻文案,触发 React #418。
  const [placeholderDay, setPlaceholderDay] = useState(0);
  const textInputRef = useRef<HTMLInputElement>(null);
  // The server field is editable before the search code arrives. Read it once,
  // before a controlled render can replace what the visitor has already typed.
  const earlyInput = useRef<{ value: string; owner: string } | null | undefined>(undefined);
  useLayoutEffect(() => {
    if (earlyInput.current === undefined) {
      const input = textInputRef.current;
      earlyInput.current = !conversation && input && input.value !== input.defaultValue
        ? { value: input.value, owner: assistantOwner(getAuthUser()) } : null;
    }
    const pending = earlyInput.current;
    if (!pending) return;
    // The first hydration render may still have the anonymous server snapshot.
    if (pending.owner !== assistantOwner(getAuthUser())) { earlyInput.current = null; return; }
    if (pending.owner !== owner) return;
    earlyInput.current = null;
    setQuery(pending.value);
    setOpen(true);
  }, [conversation, owner, setQuery]);
  const [expandedPersons, setExpandedPersons] = useState(false);
  const [expandedRecons, setExpandedRecons] = useState(false);
  const [expandedGlossary, setExpandedGlossary] = useState(false);
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [assistantDialog, setAssistantDialog] = useState(false);
  const [localDraft, setLocalDraft] = useState('');
  const [localImages, setLocalImages] = useState<AssistantImage[]>([]);
  const assistantDraft = conversation ? conversation.initial.draft : localDraft;
  const assistantImages = conversation ? conversation.initial.images : localImages;
  const updateConversation = conversation?.onChange;
  const setAssistantDraft = useCallback((draft: string) => updateConversation ? updateConversation({ draft }) : setLocalDraft(draft), [updateConversation]);
  const setAssistantImages = useCallback((images: AssistantImage[]) => updateConversation ? updateConversation({ images }) : setLocalImages(images), [updateConversation]);
  const { provider: assistantProvider, setProvider: setAssistantProvider, providerForSend, providers, refreshProviders } = useAssistantProvider(assistantDialog || !!conversation?.active);
  const [assistantThinking, setAssistantThinking] = useAssistantThinkingMode();
  const [assistantTurns, setAssistantTurnsState] = useState<AssistantTurn[]>(conversation?.initial.turns ?? []);
  const turnsRef=useRef(assistantTurns);
  const setAssistantTurns=useCallback((update:AssistantTurn[]|((turns:AssistantTurn[])=>AssistantTurn[]))=>{
    const next=typeof update==='function' ? update(turnsRef.current) : update;
    turnsRef.current=next;setAssistantTurnsState(next);
  },[]);
  const chatVisible = conversation?.active ?? assistantDialog;
  useEffect(() => {
    if (!chatVisible) return;
    let current = true;
    const pending = assistantTurns.flatMap(turn => {
      const load = missingOverviewExamples(turn, lang);
      return load ? [load.then(cards => [turn, cards] as const)] : [];
    });
    if (pending.length) void Promise.all(pending).then(results => {
      const additions = new Map(results.filter(([,cards]) => cards.length));
      if (!current || !additions.size) return;
      setAssistantTurns(turns => turns.map(turn => {
        const cards = additions.get(turn);
        return cards && turn.result ? {...turn, result:{...turn.result, artifacts:[...(turn.result.artifacts ?? []), ...cards]}} : turn;
      }));
    });
    return () => { current = false; };
  }, [assistantTurns, chatVisible, lang, setAssistantTurns]);
  const submissionEpoch=useRef(0);
  const [durableId,setDurableId]=useState<string|null>(conversation?.initial.conversationId ?? null);
  const [queueRefresh,setQueueRefresh]=useState(0);
  const latestSnapshot=useRef<{id:string;revision:number}>({id:'',revision:-1});
  const [queueSnapshot,setQueueSnapshot]=useState<AssistantQueueSnapshot>();
  const pendingDelivery=useRef<{key:string;id:string;input:AssistantDurableInput}|undefined>(conversation?.initial.delivery);
  const [assistantStopping,setAssistantStopping]=useState(false);
  const [stopUnconfirmed,setStopUnconfirmed]=useState(false);
  const stopRequest=useRef<{id:string;confirmed:boolean}|null>(null);
  const assistantConversation = useRef<string | null>(conversation?.initial.conversationId ?? null);
  const assistantRequest = useRef<AbortController | null>(null);
  const [assistantBusy, setAssistantBusy] = useState(false);
  const [assistantStatus, setAssistantStatus] = useState<AssistantStatus>({ phase: 'planning' });
  const [assistantError, setAssistantError] = useState<AssistantErrorCode | null>(null);
  const [assistantAnswer, setAssistantAnswer] = useState<AssistantAnswer | null>(null);

  useEffect(() => {
    submissionEpoch.current++;
    assistantRequest.current?.abort();
    assistantRequest.current = null;
    if (conversation) return;
    setAssistantBusy(false);
    setAssistantTurns([]);
    assistantConversation.current = null;
    setDurableId(null);setQueueSnapshot(undefined);pendingDelivery.current=undefined;
    setAssistantDraft('');
    setAssistantImages([]);
    setAssistantAnswer(null);
    setAssistantError(null);
  }, [assistantUser?.uid, assistantUser?.wcaId]);

  useEffect(() => {
    submissionEpoch.current++;
    assistantRequest.current?.abort();
    assistantRequest.current = null;
    setAssistantBusy(false);
    setAssistantError(null);
    setAssistantAnswer(null);
    return () => { submissionEpoch.current++; assistantRequest.current?.abort(); assistantRequest.current = null; };
  }, [conversation ? '' : query, lang]);

  const [pendingReveal, setPendingReveal] = useState<{id:string; text:string; complete:boolean} | null>(null);
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string,string>>({});
  const completedReply = useRef<string | null>(null);
  const browserTiming = useRef<{id?:string;messageId?:string;started:number;answer?:string;timing:Partial<AssistantBrowserTiming>} | null>(null);
  useEffect(()=>{
    const visibility=()=>{if(browserTiming.current && document.hidden)browserTiming.current.timing.wasHidden=true;};
    document.addEventListener('visibilitychange',visibility);
    return()=>document.removeEventListener('visibilitychange',visibility);
  },[]);
  const onAnswerRevealed = useCallback((id:string, text:string) => {
    setRevealedAnswers(previous => previous[id] === text ? previous : {...previous, [id]:text});
    const sample=browserTiming.current;
    if(sample?.id===id && text.trim() && !document.hidden) sample.timing.firstVisibleAnswerMs ??=Math.round(performance.now()-sample.started);
    if(sample?.id===id && sample.answer===text && sample.timing.responseMs!==undefined) {
      const visibleMs=Math.max(sample.timing.responseMs,Math.round(performance.now()-sample.started));
      browserTiming.current=null;
      if(visibleMs<=600_000)void sendAssistantEvent(id,{type:'timing',timing:{...sample.timing,visibleMs,
        renderDelayMs:visibleMs-sample.timing.responseMs,wasHidden:!!sample.timing.wasHidden || document.hidden,
        responseMs:sample.timing.responseMs,transport:sample.timing.transport ?? 'json'}}).catch(()=>{});
    }
  }, []);
  const assistantRevealing = !!pendingReveal && pendingReveal.text !== revealedAnswers[pendingReveal.id];
  const conversationOwner = conversation?.owner;
  const conversationKey = conversation?.id;
  useEffect(() => {
    if (conversationOwner === undefined || !conversationKey) return;
    assistantConversations.setResponding(conversationOwner, conversationKey,
      assistantRevealing ? 'writing' : assistantBusy ? (assistantStatus.phase === 'writing' ? 'writing' : 'thinking') : undefined);
  }, [conversationOwner, conversationKey, assistantBusy, assistantRevealing, assistantStatus.phase]);
  useEffect(() => {
    if (conversationOwner === undefined || !conversationKey || assistantBusy || assistantRevealing || !pendingReveal?.complete || completedReply.current === pendingReveal.id) return;
    completedReply.current = pendingReveal.id;
    assistantConversations.replyCompleted(conversationOwner, conversationKey);
  }, [conversationOwner, conversationKey, assistantBusy, assistantRevealing, pendingReveal]);
  useEffect(() => () => {
    if (conversationOwner !== undefined && conversationKey) assistantConversations.setResponding(conversationOwner, conversationKey, undefined);
  }, [conversationOwner, conversationKey]);

  const onConversationChange = conversation?.onChange;
  useEffect(() => {
    onConversationChange?.({ turns: assistantTurns, conversationId: assistantConversation.current });
  }, [assistantTurns, onConversationChange]);

  // Only this mounted chat may consume its own fresh, explicit open request.
  // Restored turns, background completions, polling and Back never arm it.
  const navigationRequest=useRef<{messageId:string;conversationId:string;href:string}|null>(null);
  useEffect(()=>{
    const request=navigationRequest.current;
    if (!request) return;
    if (!conversation?.active || document.hidden || request.href!==window.location.href
      || request.conversationId!==assistantConversation.current) {navigationRequest.current=null;return;}
    const turn=assistantTurns.find(turn=>turn.messageId===request.messageId);
    if (!turn || !turn.endState) return;
    navigationRequest.current=null;
    const result=turn.result, action=result?.actions?.[0];
    if (turn.endState!=='complete' || turn.targetId || turn.partial || result?.navigation!=='open'
      || result.actions?.length!==1 || !action || !isAssistantNavigationTarget(action.href)
      || !result.sources.some(s=>s.id===action.id && s.href===action.href)) return;
    if(assistantEntryAccess(action.href,getAuthUser())!=='available')return;
    saveChatReturn(conversation.id);
    router.push(langPrefix+action.href);
  },[assistantTurns,conversation?.active,router,langPrefix]);
  useEffect(()=>{
    const cancel=()=>{navigationRequest.current=null;};
    const visibility=()=>{if(document.hidden)cancel();};
    window.addEventListener('pagehide',cancel);
    document.addEventListener('visibilitychange',visibility);
    return ()=>{cancel();window.removeEventListener('pagehide',cancel);document.removeEventListener('visibilitychange',visibility);};
  },[owner,conversation?.id]);

  const queueActivity=useRef(false);
  const applyQueue=useCallback((snapshot:AssistantQueueSnapshot)=>{
    if(latestSnapshot.current.id===snapshot.conversationId && latestSnapshot.current.revision>snapshot.revision)return;
    latestSnapshot.current={id:snapshot.conversationId,revision:snapshot.revision};
    setQueueSnapshot(snapshot);
    const request=stopRequest.current;
    const pending=snapshot.messages.some(message=>message.state==='queued' || message.state==='running');
    if(snapshot.paused || (!snapshot.activeId && !pending)) {
      if(request?.id===snapshot.conversationId) request.confirmed=true;
      setStopUnconfirmed(false);
    }
    setAssistantStopping(!!(request?.id===snapshot.conversationId && !request.confirmed) || snapshot.paused && !!snapshot.activeId);
    queueActivity.current=!!snapshot.activeId || (!snapshot.paused && pending);
    setAssistantBusy(queueActivity.current);
    const active=snapshot.messages.find(message=>message.id===snapshot.activeId);
    const step=active?.progress.at(-1);
    setAssistantStatus(step?.phase==='tool'?{phase:'querying',tool:step.tool}:step?.phase==='model'?{phase:'writing'}:{phase:'planning'});
    setAssistantTurns(previous=>{
      const previousById=new Map(previous.map(turn=>[turn.messageId,turn]));
      const ids=new Set(snapshot.messages.map(message=>message.id));
      const legacy=previous.filter(turn=>!turn.messageId || !ids.has(turn.messageId));
      return [...legacy,...snapshot.messages.map(message=>{
        const old=previousById.get(message.id);
        const sameAnswer=message.state==='completed' && old?.endState==='complete' && old.serverAnswerUpdatedAt===message.updatedAt;
        // A resumed claim can temporarily clear its answer before the next chunk arrives.
        const previousPartial=old?.partial && message.state!=='completed' && message.state!=='applied' ? old.result : undefined;
        const result=sameAnswer ? old.result : message.answer ?? previousPartial;
        return {...old,messageId:message.id,question:message.input.question,images:message.input.images,references:message.input.references,
          createdAt:message.createdAt,requestId:message.requestId,result,progress:message.progress,
          serverAnswerUpdatedAt:message.updatedAt,deliveryState:message.state,deliveryError:message.error,targetId:message.targetId,
          answerVersion:result && result!==old?.result && JSON.stringify(result)!==JSON.stringify(old?.result)?(old?.answerVersion ?? 0)+1:old?.answerVersion,
          partial:!!result && message.state!=='completed',
          endState:message.state==='completed'?'complete' as const:message.state==='stopped'?'stopped' as const:message.state==='error'?'error' as const:undefined,
          finishedAt:['completed','stopped','error'].includes(message.state)?message.updatedAt:undefined};
      })];
    });
    const sample=browserTiming.current;
    const measured=sample?.messageId?snapshot.messages.find(message=>message.id===sample.messageId):undefined;
    if(sample && measured) {
      sample.id=measured.requestId;
      const elapsed=Math.round(performance.now()-sample.started);
      if(measured.progress.length)sample.timing.firstProgressMs ??=elapsed;
      if(measured.answer?.answer)sample.timing.firstAnswerMs ??=elapsed;
      if(measured.state==='completed' && measured.answer){sample.answer=measured.answer.answer;sample.timing.responseMs ??=elapsed;}
    }
    const last=snapshot.messages.filter(message=>!message.targetId).at(-1);
    setAssistantError(last?.error ?? null);
    if(last?.answer && last.requestId)setPendingReveal({id:last.requestId,text:last.answer.answer,complete:last.state==='completed'});
    if(last?.state==='completed' && last.answer)setAssistantAnswer(last.answer);
  },[setAssistantTurns]);
  useEffect(()=>{
    if(!durableId || !assistantUser?.uid)return;
    const uid = assistantUser.uid;
    return subscribeAssistantQueue(durableId, {
      initialActive: queueActivity.current,
      background: conversation?.active === false,
      isCurrentOwner: () => getAuthUser()?.uid === uid,
      revision: () => latestSnapshot.current.id === durableId ? latestSnapshot.current.revision : undefined,
      onSnapshot: (snapshot, transport) => {
        if (transport === 'sse' && browserTiming.current) browserTiming.current.timing.transport = 'sse';
        applyQueue(snapshot);
      },
    });
  },[durableId,assistantUser?.uid,applyQueue,queueRefresh,conversation?.active]);
  const stopAssistant=useCallback(async()=>{
    const id=assistantConversation.current,uid=getAuthUser()?.uid;if(!id)return true;
    if(stopRequest.current?.id===id)return false;
    const request={id,confirmed:false};stopRequest.current=request;
    setAssistantStopping(true);setStopUnconfirmed(false);
    try {
      const snapshot=await assistantQueueRequest(id,'stop');
      setQueueRefresh(value=>value+1);
      if(id!==assistantConversation.current || getAuthUser()?.uid!==uid)return true;
      request.confirmed=true;
      if(snapshot && 'messages' in snapshot)applyQueue(snapshot);
      return true;
    } catch {
      if(id===assistantConversation.current && getAuthUser()?.uid===uid && !request.confirmed) {
        setStopUnconfirmed(true);setAssistantStopping(false);setQueueRefresh(value=>value+1);
      }
      return request.confirmed;
    } finally {if(stopRequest.current===request)stopRequest.current=null;}
  },[applyQueue]);
  const resumeAssistant=async()=>{
    const id=assistantConversation.current,uid=getAuthUser()?.uid;if(!id)return;
    try {const snapshot=await assistantQueueRequest(id,'resume');setQueueRefresh(value=>value+1);if(snapshot && 'messages' in snapshot && id===assistantConversation.current && getAuthUser()?.uid===uid)applyQueue(snapshot);}
    catch(error){
      if(id===assistantConversation.current && getAuthUser()?.uid===uid)
        setAssistantError(error instanceof AssistantQueueError?error.code:'network');
    }
  };
  const closeAssistant=useCallback(()=>{submissionEpoch.current++;setAssistantDialog(false);},[]);
  const suggestedQuestion = assistantAllowed && workspaceEntry && !query.trim() && !currentChat?.snapshot.images.length
    && !listening && micStatus !== 'starting' && micStatus !== 'stopping'
    ? rotatingPlaceholder(isZh, placeholderDay) : '';
  const beginAssistantAuth = (question: string, images: AssistantImage[] = [], references: AssistantReference[] = []) => {
    if (installedGenerativeAiDisabled()) return false;
    if (images.length || references.length || (workspaceEntry && currentChat?.snapshot.images.length)) {
      setAuthNotice(tr({ zh: '如需登录后自动发送问题，请先移除图片和引用。', en: 'To send your question after signing in, remove any images or quotes first.' }));
      return false;
    }
    if (!question.trim() || question.length > SITE_ASSISTANT_QUESTION_MAX_LENGTH) return false;
    if (!saveAuthDraft(question, true)) {
      setAuthNotice(tr({ zh: '无法保存问题，请允许浏览器存储后重试。', en: 'Could not save your question. Allow browser storage and try again.' }));
      return false;
    }
    if (listening) micCancel();
    setOpen(false);
    authActions.login();
    return false;
  };
  const submitting=useRef(false);
  const askAssistant=async(question=query.trim() || suggestedQuestion,_replaceLast=false,images:AssistantImage[]=[],references:AssistantReference[]=[],mode:AssistantDeliveryMode|'parallel'='steer',messageId?:string)=>{
    if(submitting.current || installedGenerativeAiDisabled())return false;
    question=question.trim();
    if (!assistantAllowed) {
      // Suggestions only fill the composer. Only the explicit sign-in/send
      // action arms an automatic submission after authentication.
      rememberDraft(question); setAssistantDraft(question); setAssistantDialog(true);
      return false;
    }
    if(mode==='parallel' || queueSnapshot?.paused) {
      if((!question && !images.length) || question.length>SITE_ASSISTANT_QUESTION_MAX_LENGTH)return false;
      const id=crypto.randomUUID();
      const firstMessageId=crypto.randomUUID();
      assistantConversations.create(owner,id,'',undefined,!!temporary);
      assistantConversations.patch(owner,id,{newChatMessageId:firstMessageId});
      const accepted=assistantConversations.submit(owner,id,question,images,firstMessageId,references);
      if(accepted)router.push(langPrefix+'/chat');
      return accepted;
    }
    if(workspaceEntry) {
      const chat=ensureAssistantConversation(owner),attachments=images.length?images:chat.snapshot.images;
      if((!question&&!attachments.length)||question.length>SITE_ASSISTANT_QUESTION_MAX_LENGTH)return false;
      if (listening) micCancel();
      setOpen(false);setPlusMenuOpen(false);
      assistantConversations.submit(owner,chat.id,question,attachments);router.push(`${langPrefix}/chat`);return true;
    }
    if((!question&&!images.length)||question.length>SITE_ASSISTANT_QUESTION_MAX_LENGTH)return false;
    if(!canUseAssistant(assistantUser)) {
      setAssistantError('login_required');return false;
    }
    if(!assistantConversation.current && !pendingDelivery.current && !turnsRef.current.length && !images.length && !references.length) {
      const result=defaultReplayAnswer(question,lang);
      if(result) {
        const completedAt=Date.now();
        const source = conversation?.initial.replayDraft;
        const replayReport = source?.question === question ? source.report : undefined;
        setAssistantTurns([{question,result,replayReport,endState:'complete',createdAt:completedAt,finishedAt:completedAt}]);
        setAssistantAnswer(result);
        setAssistantError(null);
        setAssistantDialog(true);
        return true;
      }
    }
    navigationRequest.current=null;
    submitting.current=true;const epoch=submissionEpoch.current,ownerAtSubmit=owner,submitStarted=performance.now();
    const controller=new AbortController();assistantRequest.current=controller;
    try {
      const id=assistantConversation.current ?? crypto.randomUUID();
      assistantConversation.current=id;
      // Save the conversation pointer even when the acceptance response is lost.
      onConversationChange?.({conversationId:id});
      const [saved,provider]=await Promise.all([saveAssistantImages(images,id,controller.signal),providerForSend()]);
      const content=JSON.stringify({id,question,images:saved,references,mode,lang,provider,thinking:assistantThinking});
      const key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(content)))).map(byte=>byte.toString(16).padStart(2,'0')).join('');
      let delivery=pendingDelivery.current;
      if(!delivery || delivery.key!==key) {
        const history=await Promise.all(assistantImageHistory(assistantTurnHistory(turnsRef.current,window.location.origin),saved).map(async message=>message.images?.length?{...message,images:await saveAssistantImages(message.images,id,controller.signal)}:message));
        delivery={key,id:messageId ?? crypto.randomUUID(),input:{question,images:saved,references,lang,provider,thinking:assistantThinking,timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,history}};
        if(epoch!==submissionEpoch.current || assistantOwner(getAuthUser())!==ownerAtSubmit)return false;
        pendingDelivery.current=delivery;
        onConversationChange?.(images.length ? {delivery,images:saved} : {delivery});
      }
      if(epoch!==submissionEpoch.current || assistantOwner(getAuthUser())!==ownerAtSubmit)return false;
      if (!_replaceLast && !images.length && !references.length && conversation?.active && !document.hidden
        && !conversation.initial.delivery && /^\/(?:zh\/|en\/)?chat\/?$/.test(window.location.pathname)
        && (assistantOpenTarget(question) || assistantTrainingLinkMode(question)==='open')) {
        navigationRequest.current={messageId:delivery.id,conversationId:id,href:window.location.href};
      }
      const preparedMs = Math.round(performance.now()-submitStarted);
      await assistantQueueRequest(id,'messages',{id:delivery.id,mode,input:delivery.input},AbortSignal.any([controller.signal,AbortSignal.timeout(20_000)]));
      if(epoch!==submissionEpoch.current || assistantOwner(getAuthUser())!==ownerAtSubmit)return false;
      if(mode==='queue' || !queueSnapshot?.activeId)browserTiming.current={messageId:delivery.id,started:submitStarted,timing:{preparedMs,acceptedMs:Math.round(performance.now()-submitStarted),wasHidden:document.hidden,transport:'json'}};
      if (conversation?.id) assistantAuthContinuation.clear(conversation.id);
      // New queues only exist after the first accepted message.
      queueActivity.current=true;
      setDurableId(id);
      setQueueRefresh(value=>value+1);
      pendingDelivery.current=undefined;
      onConversationChange?.({delivery:undefined});
      if (listening) micCancel();
      setAssistantDialog(true);setAssistantError(null);setStopUnconfirmed(false);
      // The refreshed owner-scoped subscription supplies the initial snapshot.
      return true;
    } catch(error) {
      if (epoch === submissionEpoch.current) {
        const code = error instanceof AssistantQueueError ? error.code : 'network';
        // A lost receipt may still have committed. Reconcile only for this owner.
        if (pendingDelivery.current && assistantOwner(getAuthUser()) === ownerAtSubmit && code === 'network') {
          setDurableId(assistantConversation.current);
        }
        setAssistantError(code);
        if (code === 'provider_region_unavailable') {
          pendingDelivery.current = undefined;
          onConversationChange?.({delivery:undefined});
          refreshProviders();
        }
      }
      return false;
    }
    finally{submitting.current=false;if(assistantRequest.current===controller)assistantRequest.current=null;}
  };

  // Only the mounted conversation consumes a homepage submission. The atomic
  // take prevents StrictMode or store notifications from sending it twice.
  useEffect(() => {
    if (!conversation?.pending || assistantRequest.current) return;
    let active = true;
    queueMicrotask(() => {
      if (!active || assistantRequest.current) return;
      const pending = assistantConversations.takeSubmission(conversation.owner, conversation.id);
      if (pending) void askAssistant(pending.question, false, pending.images, pending.references ?? [], pending.messageId ? 'queue' : 'steer', pending.messageId).then(accepted => {
        if (!accepted && !assistantConversations.read(conversation.owner).conversations.find(chat => chat.id === conversation.id)?.snapshot.draft) {
          assistantConversations.patch(conversation.owner, conversation.id, { draft: pending.question, images: pending.images });
        }
      });
    });
    return () => { active = false; };
  }, [conversation?.pending, conversation?.owner, conversation?.id, assistantBusy]);

  useEffect(() => {
    if (!workspaceEntry || !workspace.open) return;
    setOpen(false);
    setPlusMenuOpen(false);
    textInputRef.current?.blur();
    if (listening) micCancel();
  }, [workspaceEntry, workspace.open, listening, micCancel]);

  useEffect(() => {
    setPlaceholderDay(dayOfYear(new Date()));
  }, []);

  // Coalesce chat drafts only. Clear stale suggestions synchronously on edits,
  // tab switches and private queries, leaving standalone site search immediate.
  const chatId = conversation?.id;
  const draftSearch = conversation?.active && !requestsForeignPrivateData(query) ? query : '';
  const [suggestion, setSuggestion] = useState<{ id: string; query: string }>();
  useEffect(() => {
    if (!chatId || !draftSearch) {
      setSuggestion(undefined);
      return;
    }
    const timer = setTimeout(() => setSuggestion({ id: chatId, query: draftSearch }), 150);
    return () => clearTimeout(timer);
  }, [chatId, draftSearch]);
  const searchQuery = conversation
    ? (suggestion?.id === conversation.id && suggestion.query === draftSearch ? draftSearch : '')
    : (workspaceEntry && (workspace.open || requestsForeignPrivateData(query)) ? '' : query);

  const {
    q, formulaMatches, formulaSearchPending, formulaSearchError,
    cardMatches, toolMatches, lookupMatches, statMatches,
    personMatches, compMatches,
    reconMatches, reconFirst, glossaryMatches, postMatches, aboutMatches, stackMatches, algSetMatches,
    platformMatches, platformSearchError,
    forumMatches, forumTotal, forumSearchError,
    translationMatches, translationSearchError, translationStale,
    totalCount, yearMatch,
  } = useSiteSearch(searchQuery, 'lazy', { cards });

  useEffect(() => {
    setExpandedPersons(false);
    setExpandedRecons(false); setExpandedGlossary(false);
  }, [q]);

  const visiblePersons = expandedPersons ? personMatches : personMatches.slice(0, INITIAL_RENDER_CAP);
  const visibleComps = compMatches.slice(0, COMP_INITIAL_CAP);
  const visibleRecons = expandedRecons ? reconMatches : reconMatches.slice(0, RECON_INITIAL_CAP);
  const glossaryTitle = (g: GlossaryHit) => tr({
    en: g.headEn || g.headZh || g.head,
    zh: g.headZh || g.headEn || g.head,
  });
  const visibleGlossary = expandedGlossary ? glossaryMatches : glossaryMatches.slice(0, INITIAL_RENDER_CAP);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const showDropdown = (persistentResults || open) && q !== '';

  // Prepend [lang] segment to internal paths. Vite uses ?lang= query;
  // Next uses /<lang>/* path prefix.
  const langHref = (path: string, extraQuery?: string): string => {
    const url = `${langPrefix}${path}`;
    return extraQuery ? `${url}?${extraQuery}` : url;
  };
  const hrefWithQuery = (path: string, extraQuery?: string): string => (
    extraQuery ? `${path}?${extraQuery}` : path
  );

  const closeAfter = () => {
    setOpen(false);
    if (conversation) assistantConversations.setOpen(conversation.owner, false);
    if (!persistentResults && !workspaceEntry && !conversation) setQuery('');
  };
  const goCard = (c: LandingSearchCard) => {
    closeAfter();
    if (c.internal) router.push(langHref(c.href));
    else window.location.href = c.href;
  };

  // 直接在框里输入/粘贴 WCA URL / 打乱 / cubing.com 等 → 识别为对应工具的跳转意图
  const pasteIntent = useMemo(() => detectPasteIntent(query), [query]);
  const goPasteIntent = (intent: PasteIntent) => {
    closeAfter();
    setPlusMenuOpen(false);
    router.push(`${langPrefix}${intent.route}`);
  };

  // Enter on the search box → jump to the first result, following the same
  // top-to-bottom order the dropdown renders its sections in.
  const pushInternal = (href: string) => { closeAfter(); router.push(href); };
  const goFirstRecon = () => pushInternal(langHref(`/recon/${reconPathSeg(reconMatches[0])}`));
  const goFirstResult = () => {
    if (reconFirst) { goFirstRecon(); return; }
    if (formulaMatches.length) { pushInternal(langHref(formulaMatches[0].href)); return; }
    if (yearMatch) { pushInternal(langHref('/wca/comp', `year=${yearMatch}`)); return; }
    if (pasteIntent) { goPasteIntent(pasteIntent); return; }
    if (compMatches.length > 0) {
      pushInternal(compLinkProps(compMatches[0].id, undefined, lang).href);
      return;
    }
    if (!yearMatch && cardMatches.length > 0) { goCard(cardMatches[0]); return; }
    if (!yearMatch && personMatches.length > 0) { pushInternal(langHref(`/wca/persons/${personMatches[0].wcaId}`)); return; }
    if (postMatches.length > 0) { pushInternal(langHref(`/regulation/post/${postMatches[0].id}`)); return; }
    if (translationMatches.length > 0) { pushInternal(langHref('/regulation/translation/search', `q=${encodeURIComponent(query.trim())}`)); return; }
    if (forumMatches.length > 0) { pushInternal(langHref(`/forum/t/${forumMatches[0].id}`)); return; }
    if (!yearMatch) {
      if (platformMatches.length > 0) { pushInternal(langHref(platformMatches[0].href)); return; }
      if (algSetMatches.length > 0) { pushInternal(langHref(algSetMatches[0].path)); return; }
      if (toolMatches.length > 0) { pushInternal(langHref(toolMatches[0].path)); return; }
      if (lookupMatches.length > 0) { pushInternal(langHref(lookupMatches[0].path, lookupMatches[0].extraQuery)); return; }
      if (statMatches.length > 0 && statMatches[0].items.length > 0) {
        const it = statMatches[0].items[0];
        if (it.kind === 'stat') pushInternal(langHref(`/wca/${it.stat.id}`));
        else pushInternal(`${langHref(`/wca/${it.parent.id}`)}#metric=${it.metric.id}`);
        return;
      }
      if (aboutMatches.length > 0) { pushInternal(langHref(`/wca/about/${aboutMatches[0].id}`)); return; }
      if (stackMatches.length > 0) { pushInternal(langHref(`/dev/stack/${stackMatches[0].slug}`)); return; }
      if (glossaryMatches.length > 0) { pushInternal(`${langHref('/wiki')}#${glossaryMatches[0].slug}`); return; }
    }
    if (reconMatches.length > 0) { goFirstRecon(); return; }
    if (yearMatch && personMatches.length > 0) { pushInternal(langHref(`/wca/persons/${personMatches[0].wcaId}`)); return; }
  };

  const formulaActionLabel = tr({ zh: '打开匹配的公式', en: 'Open matching algorithm' });
  // Smart paste — 读剪贴板,识别 WCA URL / 打乱 / cubing.com 等并跳转;识别不出就当搜索词。
  const onSmartPaste = async () => {
    setPlusMenuOpen(false);
    let text = '';
    try { text = await navigator.clipboard.readText(); } catch { /* 权限拒绝 / 无 API */ }
    if (!text) {
      textInputRef.current?.focus();
      return;
    }
    const intent = detectPasteIntent(text);
    if (intent && !(intent.kind === 'scramble' && isFormulaQuery(text))) {
      goPasteIntent(intent);
    } else {
      setQuery(text);
      setOpen(true);
    }
  };

  useEffect(() => {
    if (!plusMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setPlusMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [plusMenuOpen]);

  const reconLabel = (r: ReconHit, showRecord = false) => (
    <>
      {displayCuberName(r.person, isZh)}
      {r.valueStr && <>&ensp;{r.valueStr}
        {showRecord && r.recordTag && <RecordBadge record={r.recordTag} variant="inline" iso2={r.personIso2} />}
      </>}
      {r.matchedAverage && <>&ensp;<span className="landing-search-recon-average">
        {tr({ zh: '平均', en: 'Avg' })} {r.matchedAverage}
      </span></>}
    </>
  );

  const reconsSection = reconMatches.length > 0 && (
    <section className="landing-search-section">
      <div className="landing-search-section-header">
        <ScanSearch size={14} strokeWidth={1.75} />
        <h3>{tr({ zh: '复盘', en: 'Recons'
        })}</h3>
        {!expandedRecons && reconMatches.length > RECON_INITIAL_CAP && (
          <HeaderMore
            overflow={reconMatches.length - RECON_INITIAL_CAP}
            title={(isZh ? `展开全部 ${reconMatches.length} 条` : `Expand all ${reconMatches.length}`)}
            onClick={() => setExpandedRecons(true)}
          />
        )}
      </div>
      <div className="landing-search-grid">
        {visibleRecons.map(r => (
          <Link
            key={r.id}
            href={`/recon/${reconPathSeg(r)}`}
            prefetch={false}
            className="landing-search-item landing-search-item--rich"
            onClick={closeAfter}
          >
            {r.personIso2 && <Flag iso2={r.personIso2} className="country-flag" />}
            <EventIcon event={r.event} className="landing-search-event-icon" />
            <span className="landing-search-item-main">
              <span className="landing-search-item-name">
                {reconLabel(r, true)}
                {r.aoType ? ` ${r.aoType}` : ''}
              </span>
              <span className="landing-search-item-meta">
                {r.comp && <CompCell compId={r.compWcaId ?? ''} compName={r.comp} isZh={isZh} date={r.date ?? null} noFlag />}
                {r.date && <span className="landing-search-date">{r.comp ? ' ' : ''}{r.date}</span>}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );

  // Persons section is rendered inline normally, but pushed to the bottom for a
  // bare year query (e.g. "2026" matches every 2026-registered WCA ID prefix —
  // noise the user didn't ask for; the year-calendar shortcut takes the top).
  const personsSection = personMatches.length > 0 ? (
    <section className="landing-search-section">
      <div className="landing-search-section-header">
        <UserRound size={14} strokeWidth={1.75} />
        <h3>{tr({ zh: '选手', en: 'Persons'
        })}</h3>
        {!expandedPersons && personMatches.length > INITIAL_RENDER_CAP && (
          <HeaderMore
            overflow={personMatches.length - INITIAL_RENDER_CAP}
            title={(isZh ? `展开全部 ${personMatches.length} 位` : `Expand all ${personMatches.length}`)}
            onClick={() => setExpandedPersons(true)}
          />
        )}
      </div>
      <div className="landing-search-grid">
        {visiblePersons.map(p => (
          <Link
            key={p.wcaId}
            href={`/wca/persons/${p.wcaId}`}
            prefetch={false}
            className="landing-search-item landing-search-item--rich"
            onClick={closeAfter}
          >
            <WcaPersonTeamBadge wcaId={p.wcaId} linked={false} />
            <Flag iso2={p.iso2} className="country-flag" />
            <span className="landing-search-item-main">
              <span className="landing-search-item-name">{displayCuberName(p.name, isZh)}</span>
              <span className="landing-search-item-meta">{p.wcaId}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  ) : null;

  // Keep the full catalog for explicit expansion. A sentence in the composer
  // should never turn the message log into a search results page.
  // Exact local names should be available before remote results arrive, so
  // the first keyboard target stays stable on a slow preview connection.
  const knownSets=useMemo(()=>conversation?.active && q && q.length<=55 ? searchKnownAlgSets(q) : [],[conversation?.active,q]);
  function suggestions() {
    if (!conversation?.active || assistantBusy || !q) return;
    const term=query.trim().toLowerCase();
    const sets=[...knownSets,...algSetMatches];
    const hits = [
      ...cardMatches.slice(0,4).map(c=>({href:c.href, label:tr({zh:c.nameZh,en:c.nameEn}), kind:tr({zh:'页面',en:'Page'}), exact:[c.nameZh,c.nameEn].some(v=>v.toLowerCase()===term)})),
      ...toolMatches.slice(0,4).map(c=>({href:c.path, label:tr(c), kind:tr({zh:'工具',en:'Tool'}), exact:[c.zh,c.en].some(v=>v.toLowerCase()===term)})),
      ...lookupMatches.slice(0,3).map(c=>({href:hrefWithQuery(c.path,c.extraQuery),label:tr(c),kind:tr({zh:'查询',en:'Lookup'}),exact:false})),
      ...formulaMatches.slice(0,3).map(c=>({href:c.href,label:c.name+'  '+c.formula,kind:tr({zh:'公式',en:'Algorithm'}),exact:c.name.toLowerCase()===term})),
      ...sets.map(c=>({href:c.path,label:tr({zh:c.nameZh,en:c.nameEn}),kind:tr({zh:'公式库',en:'Algorithms'}),
        exact:[c.setSlug,c.nameZh,c.nameEn].some(v=>v.toLowerCase()===term)})),
      ...personMatches.slice(0,yearMatch?0:3).map(p=>({href:'/wca/persons/'+p.wcaId,
        label:<><WcaPersonTeamBadge wcaId={p.wcaId} linked={false}/><Flag iso2={p.iso2} className="country-flag"/>{displayCuberName(p.name,isZh)} <small>{p.wcaId}</small></>,
        kind:tr({zh:'选手',en:'Competitor'}),exact:p.wcaId.toLowerCase()===term || displayCuberName(p.name,isZh).toLowerCase()===term})),
      ...compMatches.slice(0,3).map(c=>({...compLinkProps(c.id),label:<CompCell compId={c.id} compName={c.name} isZh={isZh} date={c.start_date} noFlag/>,
        kind:tr({zh:'比赛',en:'Competition'}),exact:c.id.toLowerCase()===term})),
      ...platformMatches.slice(0,3).map(c=>({href:c.href,label:tr({zh:c.titleZh || c.titleEn,en:c.titleEn || c.titleZh}),kind:tr({zh:'课程与商城',en:'Learning & shop'}),exact:false})),
      ...glossaryMatches.slice(0,3).map(c=>({href:'/wiki#'+c.slug,label:glossaryTitle(c),kind:tr({zh:'词典',en:'Glossary'}),exact:wikiHeadingRank(c,term)===0 || c.head.toLowerCase()===term})),
      ...reconMatches.slice(0,3).map(c=>({href:'/recon/'+reconPathSeg(c),label:reconLabel(c),kind:tr({zh:'复盘',en:'Reconstruction'}),exact:reconFirst})),
    ];
    const seen=new Set<string>();
    const top=hits.sort((a,b)=>Number(b.exact)-Number(a.exact)).filter(item=>{
      if (seen.has(item.href) || assistantEntryAccess(item.href,assistantUser)!=='available') return false;
      seen.add(item.href);
      return true;
    }).slice(0,3);
    if(!totalCount && !top.length && !yearMatch) return;
    const sentence=term.length>55 || /[?？。！!]|^(?:帮我|请问|为什么|我想|怎么|how |why |what |can you )/i.test(term);
    if(sentence && !top[0]?.exact) return;
    return <div className="assistant-suggestions" data-site-surface="popover">
      <details>
      <MoreToggle as="summary"><Search size={15} aria-hidden/>{tr({zh:'站内搜索',en:'Site search'})}
        <span>{tr({zh:'查看全部',en:'Show all'})}</span><span>{tr({zh:'收起',en:'Show less'})}</span>
      </MoreToggle>
      {searchResults}
      {(translationSearchError || forumSearchError || platformSearchError || formulaSearchError) &&
        <small role="status">{tr({zh:'部分站内结果暂不可用',en:'Some results are unavailable'})}</small>}
    </details>
      <div className="assistant-quick-links">{top.map(({href,label,kind})=>
        <Link key={href} href={href} prefetch={false} onClick={closeAfter}><span>{label}</span><small>{kind}</small></Link>)}</div>
    </div>;
  }

  const searchResults = (
<div className={conversation ? "site-assistant-search-results" : "landing-search-panel"}>
          {reconFirst && reconsSection}
          {(formulaMatches.length > 0 || formulaSearchPending || (!conversation && formulaSearchError)) && (
            <section className="landing-search-section">
              <div className="landing-search-section-header">
                <Library size={14} strokeWidth={1.75} />
                <h3>{tr({ zh: '公式', en: 'Algorithms' })}</h3>
              </div>
              <div className="landing-search-grid">
                {formulaMatches.map(hit => {
                  const meta = getAlgSetMeta(hit.puzzle, hit.set);
                  return <Link key={hit.href} href={hit.href} prefetch={false} onClick={closeAfter}
                    className="landing-search-item">
                    <span className="landing-search-item-name">
                      <EventIcon event={hit.puzzle} />{' '}
                      {meta?.short ?? (meta ? tr(meta) : hit.set)}&ensp;{hit.name}{hit.slot && ` ${hit.slot}`}
                    </span>
                    <span className="landing-search-item-meta">{hit.formula}</span>
                  </Link>;
                })}
              </div>
              {formulaSearchPending && <p role="status">{tr({ zh: '正在查找公式…', en: 'Searching algorithms…' })}</p>}
              {!conversation && formulaSearchError && <p role="status">{tr({ zh: '部分公式暂时无法查询。', en: 'Some algorithms could not be searched.' })}</p>}
            </section>
          )}
          {yearMatch && (
            <section className="landing-search-section">
              <div className="landing-search-section-header">
                <CalendarDays size={14} strokeWidth={1.75} />
                <h3>{tr({ zh: '年份', en: 'Year' })}</h3>
              </div>
              <div className="landing-search-grid">
                <Link
                  href={hrefWithQuery('/wca/comp', `year=${yearMatch}`)}
                  prefetch={false}
                  className="landing-search-item"
                  onClick={closeAfter}
                >
                  <span className="landing-search-item-name">{(isZh ? `${yearMatch} 年比赛日历` : `${yearMatch} competitions`)}</span>
                  <span className="landing-search-item-meta">{tr({ zh: '查看该年所有比赛', en: 'All competitions that year'
                })}</span>
                </Link>
              </div>
            </section>
          )}
          {pasteIntent && (
            <section className="landing-search-section">
              <div className="landing-search-section-header">
                <Sparkles size={14} strokeWidth={1.75} />
                <h3>{tr({ zh: '智能识别', en: 'Smart'
                })}</h3>
              </div>
              <div className="landing-search-grid">
                <button
                  type="button"
                  className="landing-search-item"
                  onClick={() => goPasteIntent(pasteIntent)}
                >
                  <span className="landing-search-item-name">{(isZh ? pasteIntent.labelZh : pasteIntent.labelEn)}</span>
                  <span className="landing-search-item-meta">
                    {query.trim().slice(0, 60)}{query.trim().length > 60 ? '…' : ''}
                  </span>
                </button>
              </div>
            </section>
          )}
          {compMatches.length > 0 && (
            <section className="landing-search-section">
              <div className="landing-search-section-header">
                <CalendarDays size={14} strokeWidth={1.75} />
                <h3>{tr({ zh: '比赛', en: 'Competitions'
                })}</h3>
                {compMatches.length > COMP_INITIAL_CAP && (
                  <HeaderMore
                    overflow={compMatches.length - COMP_INITIAL_CAP}
                    title={(isZh ? `查看全部 ${compMatches.length} 场` : `View all ${compMatches.length}`)}
                    href={hrefWithQuery('/wca/comp', `view=list&q=${encodeURIComponent(q)}`)}
                    onClick={closeAfter}
                  />
                )}
              </div>
              <div className="landing-search-grid">
                {visibleComps.map(c => {
                  const cityStr = c.city ? localizeCity(c.city, isZh, c.country) : '';
                  return (
                    <Link
                      key={c.id}
                      {...compLinkProps(c.id)}
                      className="landing-search-item landing-search-item--rich"
                      onClick={closeAfter}
                    >
                      <Flag iso2={c.country} className="country-flag" />
                      <span className="landing-search-item-main">
                        <span className="landing-search-item-name">
                          <CompCell compId={c.id} compName={c.name} isZh={isZh} date={c.start_date} noFlag />
                        </span>
                        <span className="landing-search-item-meta">
                          <span className="landing-search-date">{formatDateRangeIso(c.start_date, c.end_date)}</span>
                          {cityStr ? ` ${cityStr}` : ''}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
          {!yearMatch && cardMatches.length > 0 && (
            <section className="landing-search-section">
              <div className="landing-search-section-header">
                <LayoutGrid size={14} strokeWidth={1.75} />
                <h3>{tr({ zh: '页面', en: 'Pages'
                })}</h3>
              </div>
              <div className="landing-search-grid">
                {cardMatches.map(c => (
                  <Link
                    key={c.id}
                    data-analytics-entry={c.id}
                    data-analytics-placement="search"
                    href={c.href}
                    prefetch={false}
                    className="landing-search-item"
                    onClick={closeAfter}
                  >
                    <span className="landing-search-item-name">{(isZh ? c.nameZh : c.nameEn)}</span>
                    <span className="landing-search-item-meta">{(isZh ? c.sectionTitleZh : c.sectionTitleEn)}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {!yearMatch && personsSection}
          {!searchOnly && !conversation && (assistantBusy || assistantError || assistantAnswer || query.trim().length > SITE_ASSISTANT_QUESTION_MAX_LENGTH) && (
          <section className="landing-search-section landing-search-answer" aria-live="polite" aria-busy={assistantBusy}>
            {assistantBusy ? <p>{tr({ zh: '正在回答…', en: 'Preparing an answer…' })}</p>
              : assistantError ? <>
                <p>{tr(ASSISTANT_ERROR_TEXT[assistantError])}</p>
                {(assistantError === 'login_required' || assistantError === 'wca_link_required') && <button type="button" className="landing-search-item" onClick={() => authActions.login()}>{tr({ zh: '前往账号页', en: 'Go to account' })}</button>}
                {totalCount > 0 && <button type="button" className="landing-search-item" onClick={goFirstResult}>{tr({ zh: '打开首个搜索结果', en: 'Open the first search result' })}</button>}
              </> : assistantAnswer ? <>
                <div className="landing-search-answer-text"><Suspense fallback={<LoadingIndicator />}><SiteAssistantAnswerText result={assistantAnswer}/></Suspense></div>
                <button type="button" className="landing-search-item" onClick={() => setAssistantDialog(true)}>{tr({zh:'继续对话',en:'Continue conversation'})}</button>

              </> : <p>{tr({ zh: `请把问题缩短到 ${SITE_ASSISTANT_QUESTION_MAX_LENGTH} 字以内。`, en: `Please keep your question within ${SITE_ASSISTANT_QUESTION_MAX_LENGTH} characters.` })}</p>}
          </section>
          )}

          {postMatches.length > 0 && (
            <section className="landing-search-section">
              <div className="landing-search-section-header">
                <BookOpen size={14} strokeWidth={1.75} />
                <h3>{tr({ zh: 'WCA 公告', en: 'WCA announcements' })}</h3>
                {postMatches.length > INITIAL_RENDER_CAP && <HeaderMore
                  overflow={postMatches.length - INITIAL_RENDER_CAP}
                  title={tr({ zh: '查看全部匹配公告', en: 'View all matching announcements' })}
                  href={'/regulation/post?q=' + encodeURIComponent(query.trim())}
                  onClick={closeAfter}
                />}
              </div>
              <div className="landing-search-grid">
                {postMatches.slice(0, INITIAL_RENDER_CAP).map(post => (
                  <Link key={post.id} href={`/regulation/post/${post.id}`} prefetch={false}
                    className="landing-search-item" onClick={closeAfter}>
                    <span className="landing-search-item-name">{tr(post.title)}</span>
                    {post.snippet && <span className="landing-search-item-meta">{post.snippet}</span>}
                    <time className="landing-search-item-meta" dateTime={post.date}>{post.date}</time>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {(translationMatches.length > 0 || (!conversation && translationSearchError)) && (
            <section className="landing-search-section landing-search-translations">
              <div className="landing-search-section-header">
                <BookA size={14} strokeWidth={1.75} />
                <h3>{tr({ zh: 'WCA 官方译文', en: 'WCA official translations' })}</h3>
                <Link href={'/regulation/translation/search?q=' + encodeURIComponent(query.trim())} prefetch={false} onClick={closeAfter}>
                  {tr({ zh: '更多译文', en: 'More translations' })} →
                </Link>
              </div>
              {!conversation && translationSearchError && <p role="status">{tr({ zh: '译文查询暂时不可用，其他搜索不受影响。', en: 'Translation search is unavailable. Other searches are still available.' })}</p>}
              {translationStale && <p role="status">{tr({ zh: '译文可能已过时，请核对官方出处。', en: 'These translations may be out of date. Check the official source.' })}</p>}
              <div className="landing-search-grid">
                {translationMatches.map(match => <Link
                  key={`${match.component}:${match.unitId}`}
                  href={`/regulation/translation/search?q=${encodeURIComponent(query.trim())}#translation-${match.component}-${match.unitId}`}
                  prefetch={false} className="landing-search-item" onClick={closeAfter}
                >
                  <span className="landing-search-item-name" lang="en">{match.en}</span>
                  <span className="landing-search-item-meta" lang="zh-Hans">{match.zh}</span>
                </Link>)}
              </div>
            </section>
          )}

          {(forumMatches.length > 0 || (!conversation && forumSearchError)) && (
            <section className="landing-search-section">
              <div className="landing-search-section-header">
                <MessageSquare size={14} strokeWidth={1.75} />
                <h3>{tr({ zh: '论坛', en: 'Forum' })}</h3>
                {forumTotal > forumMatches.length && <HeaderMore
                  overflow={forumTotal - forumMatches.length}
                  title={tr({ zh: '查看全部论坛结果', en: 'View all forum results' })}
                  href={'/forum/search?q=' + encodeURIComponent(query.trim())}
                  onClick={closeAfter}
                />}
              </div>
              {!conversation && forumSearchError && <p role="status">{tr({ zh: '论坛搜索暂时不可用。', en: 'Forum search is temporarily unavailable.' })}</p>}
              <div className="landing-search-grid">
                {forumMatches.map(thread => <Link
                  key={thread.id}
                  href={`/forum/t/${thread.id}`}
                  prefetch={false}
                  className="landing-search-item"
                  onClick={closeAfter}
                >
                  <ForumAiNotice declared={thread.aiGenerated} detected={thread.aiDetected} />
                  <span className="landing-search-item-name">{thread.title}</span>
                  {thread.snippet && <>
                    <ForumAiNotice declared={thread.snippetAiGenerated} detected={thread.snippetAiDetected} snippet />
                    <span className="landing-search-item-meta">{thread.snippet}</span>
                  </>}
                </Link>)}
              </div>
            </section>
          )}

          {/* 纯年份查询只看年份相关(选手 + 年份直达 + 比赛);
              抑制这些泛文本匹配类,否则 tagline/术语里碰巧含 "2026" 的会混进来 */}
          {!yearMatch && (
          <>
          {(platformMatches.length > 0 || (!conversation && platformSearchError)) && <section className="landing-search-section">
            <div className="landing-search-section-header"><Library size={14} strokeWidth={1.75} /><h3>{tr({ zh: '课程、活动与商城', en: 'Courses, events and shop' })}</h3></div>
            {!conversation && platformSearchError && <p role="status">{tr({ zh: '课程与商城搜索暂时不可用，其他结果仍可浏览。', en: 'Course and shop search is temporarily unavailable. Other results are still available.' })}</p>}
            <div className="landing-search-grid">{platformMatches.slice(0, 12).map(item => <Link key={item.type + ':' + item.id} href={item.href} prefetch={false} className="landing-search-item" onClick={closeAfter}>
              <span className="landing-search-item-name">{tr({ zh: item.titleZh || item.titleEn, en: item.titleEn || item.titleZh })}</span>
            </Link>)}</div>
            {platformMatches.length > 12 && <Link href={'/platform/search?q=' + encodeURIComponent(query.trim())} prefetch={false} onClick={closeAfter}>{tr({ zh: '查看全部内容结果', en: 'View all content results' })}</Link>}
          </section>}
          {algSetMatches.length > 0 && (
            <section className="landing-search-section">
              <div className="landing-search-section-header">
                <Library size={14} strokeWidth={1.75} />
                <h3>{tr({ zh: '公式库', en: 'Algorithms'
                })}</h3>
              </div>
              <div className="landing-search-grid">
                {algSetMatches.map(a => (
                  <Link
                    key={`${a.puzzle}/${a.setSlug}`}
                    href={a.path}
                    prefetch={false}
                    className="landing-search-item landing-search-item--alg"
                    onClick={closeAfter}
                  >
                    <EventIcon event={a.puzzle} className="landing-search-event-icon" />
                    <div className="landing-search-alg-thumb">
                      <AlgSetResultThumb hit={a} />
                    </div>
                    <span className="landing-search-item-name">{tr({ zh: a.nameZh, en: a.nameEn })}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {toolMatches.length > 0 && (
            <section className="landing-search-section">
              <div className="landing-search-section-header">
                <Wrench size={14} strokeWidth={1.75} />
                <h3>{tr({ zh: '工具', en: 'Tools' })}</h3>
              </div>
              <div className="landing-search-grid">
                {toolMatches.map(it => (
                  <Link
                    key={it.path}
                    href={it.path}
                    prefetch={false}
                    className="landing-search-item"
                    onClick={closeAfter}
                  >
                    <span className="landing-search-item-name">{tr(it)}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {lookupMatches.length > 0 && (
            <section className="landing-search-section">
              <div className="landing-search-section-header">
                <Search size={14} strokeWidth={1.75} />
                <h3>{tr({ zh: '查询', en: 'Lookup'
                })}</h3>
              </div>
              <div className="landing-search-grid">
                {lookupMatches.map(it => (
                  <Link
                    key={`${it.path}|${it.extraQuery ?? ''}|${it.en}`}
                    href={hrefWithQuery(it.path, it.extraQuery)}
                    prefetch={false}
                    className="landing-search-item"
                    onClick={closeAfter}
                  >
                    <span className="landing-search-item-name">{tr(it)}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {statMatches.map(({ cat, items }) => {
            const Icon = ICON_MAP[cat.iconName || ''];
            return (
              <section key={cat.nameEn} className="landing-search-section">
                <div className="landing-search-section-header">
                  {Icon && <Icon size={14} strokeWidth={1.75} />}
                  <h3>{(isZh ? cat.nameZh : cat.nameEn)}</h3>
                </div>
                <div className="landing-search-grid">
                  {items.map(it => {
                    if (it.kind === 'stat') {
                      const s = it.stat;
                      return (
                        <Link
                          key={`s:${s.id}`}
                          href={`/wca/${s.id}`}
                          prefetch={false}
                          className="landing-search-item"
                          onClick={closeAfter}
                        >
                          <span className="landing-search-item-name">{(isZh ? s.titleZh : s.titleEn)}</span>
                        </Link>
                      );
                    }
                    const { parent, metric } = it;
                    const parentTitle = (isZh ? parent.titleZh : parent.titleEn);
                    const metricLabel = METRIC_LABEL_OVERRIDE[metric.labelEn] ?? ((isZh ? metric.labelZh : metric.labelEn));
                    return (
                      <Link
                        key={`m:${parent.id}:${metric.id}`}
                        href={`/wca/${parent.id}#metric=${metric.id}`}
                        prefetch={false}
                        className="landing-search-item"
                        onClick={closeAfter}
                      >
                        <span className="landing-search-item-name">{parentTitle}&ensp;{metricLabel}</span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {aboutMatches.length > 0 && (
            <section className="landing-search-section">
              <div className="landing-search-section-header">
                <BookOpen size={14} strokeWidth={1.75} />
                <h3>{tr({ zh: '算法说明', en: 'About'
                })}</h3>
              </div>
              <div className="landing-search-grid">
                {aboutMatches.map(a => (
                  <Link
                    key={a.id}
                    href={`/wca/about/${a.id}`}
                    prefetch={false}
                    className="landing-search-item"
                    onClick={closeAfter}
                  >
                    <span className="landing-search-item-name">{(isZh ? a.titleZh : a.titleEn)}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {stackMatches.length > 0 && (
            <section className="landing-search-section">
              <div className="landing-search-section-header">
                <CodeIcon size={14} strokeWidth={1.75} />
                <h3>{tr({ zh: '技术栈', en: 'Stack'
                })}</h3>
              </div>
              <div className="landing-search-grid">
                {stackMatches.map(s => (
                  <Link
                    key={s.slug}
                    href={`/dev/stack/${s.slug}`}
                    prefetch={false}
                    className="landing-search-item"
                    onClick={closeAfter}
                  >
                    <span className="landing-search-item-name">{s.name}</span>
                    <span className="landing-search-item-meta">{isZh ? s.zh.tagline : s.en.tagline}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {glossaryMatches.length > 0 && (
            <section className="landing-search-section">
              <div className="landing-search-section-header">
                <BookA size={14} strokeWidth={1.75} />
                <h3>{tr({ zh: '术语', en: 'Glossary'
                })}</h3>
                {!expandedGlossary && glossaryMatches.length > INITIAL_RENDER_CAP && (
                  <HeaderMore
                    overflow={glossaryMatches.length - INITIAL_RENDER_CAP}
                    title={(isZh ? `展开全部 ${glossaryMatches.length} 条` : `Expand all ${glossaryMatches.length}`)}
                    onClick={() => setExpandedGlossary(true)}
                  />
                )}
              </div>
              <div className="landing-search-grid">
                {visibleGlossary.map(g => (
                  <Link
                    key={g.slug}
                    href={`/wiki#${g.slug}`}
                    prefetch={false}
                    className="landing-search-item"
                    onClick={closeAfter}
                  >
                    <span className="landing-search-item-name">{glossaryTitle(g)}</span>
                    <span className="landing-search-item-meta">{tr({
                      en: g.bodyEn || g.bodyZh || g.body,
                      zh: g.bodyZh || g.bodyEn || g.body,
                    })}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          </>
          )}

          {!reconFirst && reconsSection}

          {yearMatch && personsSection}
        </div>
  );

  const assistantView = <Suspense fallback={<LoadingIndicator />}><SiteAssistantDialog
    workspaceOwner={workspaceOwner}
    temporary={temporary}
    savedAnswers={conversation?.active ? currentChat?.savedAnswers : undefined}
    onSaveAnswer={conversation?.active && !temporary ? key=>assistantConversations.toggleAnswer(conversation.owner,conversation.id,key) : undefined}
    searchTarget={conversation?.searchTarget} practiceChatId={conversation?.id}
    onCountChange={(index,expected,result)=>setAssistantTurns(turns=>turns.map((turn,i)=>
      i===index && turn.result===expected ? {...turn,result} : turn))}
    onAlgorithmChange={(index,artifact,card,expected,next)=>setAssistantTurns(turns=>turns.map((turn,i)=> {
    if(i!==index || !turn.result) return turn;
    const result=replaceAssistantAlgorithm(turn.result,artifact,card,expected,next);
    return result===turn.result ? turn : {...turn,result};
  }))} onAnswerRevealed={onAnswerRevealed} onBranch={index => { assistantConversations.branch(owner, crypto.randomUUID(), assistantTurns.slice(0, index + 1)); router.push(`${langPrefix}/chat`); }} searchResults={suggestions()} embedded={!!conversation} active={conversation?.active ?? true} key={`${assistantUser?.uid ?? "guest"}:${assistantUser?.wcaId ?? ""}`} images={assistantImages} onImagesChange={setAssistantImages} provider={assistantProvider} providers={providers} onProviderChange={setAssistantProvider} thinking={assistantThinking} onThinkingChange={setAssistantThinking} lang={lang} draft={assistantDraft} onDraftChange={value => { rememberDraft(value); setAssistantDraft(value); }} authSendLabel={assistantAllowed ? undefined : authSendLabel} authPlaceholder={assistantAllowed ? undefined : authPlaceholder} authNotice={authNotice} onAuthSend={beginAssistantAuth} turns={assistantTurns} onFeedback={(id,value)=>setAssistantTurns(turns=>turns.map(turn=>turn.requestId===id?{...turn,feedback:value}:turn))} status={assistantStatus} busy={assistantBusy} stopping={assistantStopping} paused={queueSnapshot?.paused} recovering={queueSnapshot?.recovering} activeMessageId={queueSnapshot?.activeId} newChatMessageId={conversation?.initial.newChatMessageId} onResume={resumeAssistant} stopUnconfirmed={stopUnconfirmed} error={assistantError} onAsk={askAssistant} onStop={()=>{submissionEpoch.current++;void stopAssistant();}} onClose={closeAssistant} onNew={() => { submissionEpoch.current++; assistantConversation.current = null; setDurableId(null);setQueueSnapshot(undefined);pendingDelivery.current=undefined;setAssistantBusy(false);setAssistantStopping(false);setStopUnconfirmed(false); setAssistantDraft(''); setAssistantImages([]); setAssistantTurns([]); setAssistantAnswer(null); setAssistantError(null); }} /></Suspense>;
  if (conversation) return searchOnly ? null : assistantView;

  return (
    <div className={`landing-search${persistentResults ? ' landing-search--page' : ''}`} ref={wrapRef} style={workspaceEntry && workspace.open ? { display: 'none' } : undefined}>
      <div className="landing-search-controls">
        {/* allow-manual-search: Results update on change. The form identifies the field to password managers. */}
        <form
          className={`af-glass-surface landing-search-input${usesAssistantWorkspace ? ' agent-composer-surface' : ''}`}
          data-af-glass-optics={usesAssistantWorkspace ? 'frosted' : undefined}
          role="search"
          method="get"
          onSubmit={event => event.preventDefault()}
          onMouseDown={e => {
            // 点击容器自身(上下 padding / 元素间 gap 死区)→ 聚焦输入框
            if (e.target === e.currentTarget) {
              e.preventDefault();
              textInputRef.current?.focus();
            }
          }}
        >
          <button
            type="button"
            className="landing-search-plus"
            onClick={() => setPlusMenuOpen(v => !v)}
            title={tr({ zh: '添加', en: 'Add'
          })}
            aria-label={tr({ zh: '添加', en: 'Add'
          })}
            aria-expanded={plusMenuOpen}
          >
            <Plus size={18} strokeWidth={1.75} />
          </button>
          {/* allow-manual-search: Results update while typing; Enter submits a natural-language question. */}
          <input
            ref={textInputRef}
            type="search"
            name="search"
            autoComplete="off"
            // iOS Chromium autofill adds __gcruniqueid before hydration; tolerate it on this control only.
            suppressHydrationWarning
            autoFocus={autoFocus}
            className="landing-search-field"
            value={query}
            onChange={e => { if (listening) micCancel(); setQuery(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onPaste={e => {
              const text = e.clipboardData.getData('text');
              const intent = detectPasteIntent(text);
              if (intent && !(intent.kind === 'scramble' && isFormulaQuery(text))) { e.preventDefault(); goPasteIntent(intent); }
            }}
            onKeyDown={e => {
              if (e.key === 'Escape') {
                e.preventDefault();
                setOpen(false);
                e.currentTarget.blur();
              } else if (e.key === 'ArrowRight' && assistantAllowed && !query && !e.nativeEvent.isComposing && e.keyCode !== 229
                && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey
                && !listening && micStatus !== 'starting' && micStatus !== 'stopping') {
                e.preventDefault();
                const input = e.currentTarget;
                const suggestion = rotatingPlaceholder(isZh, placeholderDay);
                setQuery(suggestion);
                setOpen(true);
                requestAnimationFrame(() => {
                  if (document.activeElement === input && input.value === suggestion) {
                    input.setSelectionRange(suggestion.length, suggestion.length);
                  }
                });
              } else if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                e.preventDefault();
                if (formulaSearchPending && !formulaMatches.length) setOpen(true);
                else if (formulaMatches.length || searchOnly || yearMatch || pasteIntent) goFirstResult();
                else if (assistantAllowed) void askAssistant();
                else beginAssistantAuth(query);
              }
            }}
            placeholder={searchOnly ? tr({ zh: '全站搜索', en: 'Site search' }) : micStatus === 'awaiting-permission' ? tr({ zh: '请允许使用麦克风…', en: 'Allow microphone access…' })
              : micStatus === 'starting' ? tr({ zh: '正在启动语音输入…', en: 'Starting voice input…' })
              : micStatus === 'stopping' ? tr({ zh: '正在等待识别结果…', en: 'Waiting for speech results…' })
                : listening ? tr({ zh: '请说…', en: 'Listening…' })
                : assistantAllowed ? rotatingPlaceholder(isZh, placeholderDay)
                : persistentResults ? tr({ zh: '输入即可搜索', en: 'Type to search' }) : authPlaceholder}
            aria-label={tr({ zh: '全站搜索', en: 'Site search' })}
          />

          {/* allow-manual-search: Dictation only fills speech text; typed search still updates through onChange. */}
          {!searchOnly && <Tooltip content={micLabel}>{(tip) => <button {...tip}
            type="button"
            className={`landing-search-mic landing-search-dictation${listening ? ' is-listening' : ''}`}
            aria-pressed={listening}
            disabled={micStatus === 'stopping'}
            onClick={() => { if (listening) micStop(); else { setOpen(true); setPlusMenuOpen(false); micStart(); } }}
            aria-label={micLabel}
          >
            <Mic size={16} strokeWidth={1.75} />
          </button>}</Tooltip>}
            {!searchOnly && (formulaMatches.length > 0 ? (
              <button type="button" className="landing-search-mic landing-search-send" onClick={goFirstResult}
                aria-label={formulaActionLabel} title={formulaActionLabel}>
                <ArrowUp size={20} strokeWidth={1.75} />
              </button>
            ) : (<button type="button" className={`landing-search-mic landing-search-send${assistantAllowed ? '' : ' landing-search-auth-send'}`} disabled={assistantBusy || !!currentChat?.pending || (!query.trim() && !suggestedQuestion && !(workspaceEntry && currentChat?.snapshot.images.length)) || query.trim().length > SITE_ASSISTANT_QUESTION_MAX_LENGTH}
              onPointerEnter={assistantAllowed ? warmAssistant : undefined} onFocus={assistantAllowed ? warmAssistant : undefined}
              onClick={() => { if (assistantAllowed) void askAssistant(); else beginAssistantAuth(query); }}
              aria-label={assistantAllowed ? tr({ zh: '提问', en: 'Ask' }) : authSendLabel} title={assistantAllowed ? tr({ zh: '提问（回车）', en: 'Ask (Enter)' }) : authSendLabel}>
              {assistantAllowed ? <ArrowUp size={20} strokeWidth={1.75} /> : authSendLabel}
            </button>))}
        </form>
        {workspaceEntry && showChatLink && (
          <Link href="/chat" className="landing-search-chat" onPointerEnter={warmAssistant} onFocus={warmAssistant} aria-label={chatLinkLabel} title={chatLinkLabel}
            onNavigate={() => assistantConversations.create(owner, crypto.randomUUID())}>
            <img src={THEMES.rootbeast.thumb} alt="" width={32} height={32}
              style={{ scale: THEMES.rootbeast.thumbScale }} />
          </Link>
        )}
        {plusMenuOpen && (
          <div ref={plusMenuRef} className="landing-search-plus-menu" role="menu">
            <SiteGlassLayer kind="menu" />
            <div className="landing-search-plus-items" role="presentation">
              {!searchOnly && <button type="button" className="landing-search-plus-menu-btn" role="menuitem" aria-label={tr({zh:'图片提问',en:'Ask with images'})} onClick={() => {
                if (workspaceEntry) { ensureAssistantConversation(owner); assistantConversations.setOpen(owner, true); router.push(`${langPrefix}/chat`); }
                else { setAssistantDraft(query); setAssistantDialog(true); }
                setPlusMenuOpen(false);
              }}>
                <ImagePlus size={14} strokeWidth={1.75} />
                <span className="landing-search-plus-menu-title">{tr({ zh: '图片提问', en: 'Ask with images' })}{workspaceEntry && !!currentChat?.snapshot.images.length && ` (${currentChat.snapshot.images.length})`}</span>
              </button>}
              <button type="button" className="landing-search-plus-menu-btn" role="menuitem" onClick={onSmartPaste}>
                <Clipboard size={14} strokeWidth={1.75} />
                <div className="landing-search-plus-menu-text">
                  <span className="landing-search-plus-menu-title">{tr({ zh: '智能粘贴', en: 'Smart paste'
                  })}</span>
                  <span className="landing-search-plus-menu-sub">{tr({ zh: 'WCA URL / 打乱 / 公式', en: 'WCA URL / scramble / alg'
                  })}</span>
                </div>
              </button>
            </div>
          </div>
        )}
        {usesAssistantWorkspace && showDropdown && !assistantDialog && (
          <div className="landing-search-results-surface">
            <SiteGlassLayer kind="menu" />
            {searchResults}
          </div>
        )}
      </div>

      {(micError || (listening && microphone)) && (
        <p className="landing-search-speech-status" role="status">
          {microphone && <span>{tr({ zh: '麦克风：', en: 'Microphone: ' })}{microphone}{micError ? ' ' : ''}</span>}
          {micError && tr(speechInputError(micError))}
        </p>
      )}

      {authNotice && <p className="landing-search-speech-status" role="alert">{authNotice}</p>}
      {!searchOnly && assistantDialog && assistantView}

      {!usesAssistantWorkspace && showDropdown && !assistantDialog && searchResults}
    </div>
  );
}
