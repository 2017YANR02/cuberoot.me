import type { AssistantImage, AssistantReference } from '@cuberoot/shared/site-assistant';
import type { AssistantTurn } from '@/components/SiteAssistantDialog';
import type { ReconstructAssistantSummary } from '@cuberoot/timer-ui/reconstruct-report';
import type { ReplayF2lCases } from '@cuberoot/shared/site-assistant-replay';
import { persistItem } from '@/lib/safe-storage';

export type ReplayRecording = {scramble: string; moves: import('@cuberoot/shared/timer/types').SolveMove[]};
export type ReplayPracticeOrigin = {owner: string; solveKey: string; returnPath: string; recording?: ReplayRecording};
export type ReplayReply = { review?: import('./replay-breakdown').SolveReview; origin?: ReplayPracticeOrigin; summary: ReconstructAssistantSummary; cases?: ReplayF2lCases; afterPractice?: boolean };
export interface AssistantConversationSnapshot {
  newChatMessageId?: string;
  replayDraft?: { question: string; report: ReplayReply };
  delivery?: {key:string;id:string;input:import('@cuberoot/shared/site-assistant').AssistantDurableInput};
  draft: string;
  images: AssistantImage[];
  turns: AssistantTurn[];
  conversationId: string | null;
}
export interface AssistantConversation {
  id: string;
  title?: string;
  snapshot: AssistantConversationSnapshot;
  pinned?: boolean;
  temporary?:boolean;
  activityAt?: number;
  parentId?: string;
  savedAnswers?: string[];
  unreadReply?: boolean;
  responding?: 'thinking' | 'writing';
  pending?: { question: string; images: AssistantImage[]; messageId?: string; references?:AssistantReference[] };
}
interface Workspace { activeId: string; conversations: AssistantConversation[]; open: boolean; opened: boolean }
const empty: Workspace = { activeId: '', conversations: [], open: false, opened: false };
export const ASSISTANT_PAGE_DRAFT_EVENT = 'cuberoot:assistant-page-draft';
export interface AssistantPageDraft {
  origin?: 'competition' | 'replay';
  owner: string;
  draft: string;
  trigger: HTMLButtonElement;
  send?: boolean;
  report?: ReplayReply;
  practice?: import('./replay-training-session').ReplayTrainingSession;
}
export const assistantOwner = (user: { uid?: number; wcaId?: string | null } | null) => user ? JSON.stringify([user.uid, user.wcaId]) : 'guest';

/** Page-session state, separate from server request logs. Closing the workspace
 * preserves chats; account changes select a different, isolated workspace. */
export function createAssistantConversations() {
  const workspaces = new Map<string, Workspace>();
  const restored = new Set<string>();
  const listeners = new Set<() => void>();
  const read = (owner: string) => workspaces.get(owner) ?? empty;
  const write = (owner: string, next: Workspace) => {
    workspaces.set(owner, next);
    try {
      const pinned = next.conversations.filter(item => item.pinned&&!item.temporary).map(item => ({ ...item, pending: undefined, responding: undefined, snapshot: {
        ...item.snapshot, images: [], turns: item.snapshot.turns.map(turn => ({ ...turn,
          images: turn.images?.filter(image => image.attachmentId).map(image => ({ ...image, data: '' })),
          imagesExpired: turn.images?.some(image => !image.attachmentId) || turn.imagesExpired,
        })),
      } }));
      // Durable inboxes remain discoverable after refresh without caching all answer content.
      if(restored.has(owner))persistItem(`cuberoot-assistant-recent:${owner}`,JSON.stringify(next.conversations.filter(item=>!item.temporary && !item.pinned && item.snapshot.conversationId).slice(-30).map(item=>({...item,pending:undefined,responding:undefined,snapshot:{...item.snapshot,images:item.snapshot.images.filter(image=>image.attachmentId),turns:[]}}))));
      if (restored.has(owner)) persistItem(`cuberoot-assistant-pinned:${owner}`, JSON.stringify(pinned));
    } catch { /* The current page session remains usable when storage is unavailable. */ }
    listeners.forEach(listener => listener());
  };
  return {
    read,
    serverSnapshot: () => empty,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    restorePinned(owner: string) {
      if (typeof window === 'undefined' || restored.has(owner)) return;
      restored.add(owner);
      try {
        const pinned=JSON.parse(localStorage.getItem(`cuberoot-assistant-pinned:${owner}`) || '[]');
        const recent=JSON.parse(localStorage.getItem(`cuberoot-assistant-recent:${owner}`) || '[]');
        const saved=[...(Array.isArray(pinned)?pinned.map(item=>({...item,pinned:true})):[]),...(Array.isArray(recent)?recent:[])];
        if (!Array.isArray(saved)) return;
        const conversations = saved.filter(item => item && typeof item.id === 'string' && item.snapshot && Array.isArray(item.snapshot.turns)).map(item => ({ ...item,
          savedAnswers:Array.isArray(item.savedAnswers) ? item.savedAnswers.filter((id:unknown)=>typeof id==='string') : undefined,
          pending: undefined, responding: undefined }));
        const current = read(owner);
        const existing = new Set(current.conversations.map(item => item.id));
        if (conversations.length) write(owner, { ...current, activeId: current.activeId || conversations[0].id, conversations: [...current.conversations, ...conversations.filter(item => !existing.has(item.id))] });
      } catch { /* Ignore unavailable or malformed storage. */ }
    },
    toggleAnswer(owner:string, id:string, key:string) {
      const current=read(owner);
      const chat=current.conversations.find(item=>item.id===id);
      if (!chat || chat.temporary || !key) return;
      const saved=new Set(chat.savedAnswers ?? []);
      if(saved.has(key)) saved.delete(key); else saved.add(key);
      write(owner,{...current,conversations:current.conversations.map(item=>item===chat ? {...item,savedAnswers:[...saved]} : item)});
    },
    setPinned(owner: string, id: string, pinned: boolean) {
      const current = read(owner);
      if (!current.conversations.some(item => item.id === id && !item.temporary)) return;
      write(owner, { ...current, conversations: current.conversations.map(item => item.id === id ? { ...item, pinned } : item) });
    },
    rename(owner: string, id: string, title: string) {
      const current = read(owner);
      const nextTitle = title.trim().slice(0, 120);
      const found = current.conversations.find(item => item.id === id);
      if (!found || !nextTitle || found.title === nextTitle) return;
      write(owner, { ...current, conversations: current.conversations.map(item => item.id === id ? { ...item, title: nextTitle } : item) });
    },
    create(owner: string, id: string, draft = '', report?: ReplayReply, temporary=false) {
      const current = read(owner);
      if (current.conversations.some(item => item.id === id)) return;
      const conversation: AssistantConversation = { id, ...(temporary && {temporary:true}), activityAt:Date.now(), snapshot: { draft, images: [], turns: [], conversationId: null, ...(report && { replayDraft: { question: draft, report } }) } };
      write(owner, { ...current, activeId: id, conversations: [...current.conversations, conversation] });
    },
    branch(owner: string, id: string, turns: AssistantTurn[]) {
      const current = read(owner);
      if (!turns.length || current.conversations.some(item => item.id === id)) return;
      const conversation: AssistantConversation = { id, ...(current.conversations.find(item=>item.id===current.activeId)?.temporary && {temporary:true}), activityAt:Date.now(), parentId:current.activeId, snapshot: {
        draft: '', images: [], turns: structuredClone(turns), conversationId: null,
      } };
      write(owner, { ...current, activeId: id, open: true, opened: true, conversations: [...current.conversations, conversation] });
    },
    discardTemporary(owner:string,id:string,replacementId:string) {
      const current=read(owner);
      const chat=current.conversations.find(item=>item.id===id);
      if(!chat?.temporary||current.activeId!==id||chat.responding||chat.pending||chat.snapshot.delivery||
        current.conversations.some(item=>item.id===replacementId))return false;
      const replacement:AssistantConversation={id:replacementId,activityAt:Date.now(),
        snapshot:{draft:'',images:[],turns:[],conversationId:null}};
      write(owner,{...current,activeId:replacementId,conversations:[...current.conversations.filter(item=>item.id!==id),replacement]});
      return true;
    },
    setOpen(owner: string, open: boolean) {
      const current = read(owner);
      if (current.open !== open) write(owner, { ...current, open, opened: current.opened || open });
    },
    patch(owner: string, id: string, patch: Partial<AssistantConversationSnapshot>) {
      const found = read(owner).conversations.find(item => item.id === id);
      if (found) this.update(owner, id, { ...found.snapshot, ...patch });
    },
    submit(owner: string, id: string, question: string, images: AssistantImage[], messageId?: string, references?:AssistantReference[]) {
      const current = read(owner);
      const found = current.conversations.find(item => item.id === id);
      if (!found || found.pending) return false;
      write(owner, { ...current, open: true, opened: true, conversations: current.conversations.map(item => item.id === id
        ? { ...item, pending: { question, images, ...(references?.length ? {references} : {}), ...(messageId ? { messageId } : {}) }, snapshot: { ...item.snapshot, draft: '', images: [] } } : item) });
      return true;
    },
    takeSubmission(owner: string, id: string) {
      const current = read(owner);
      const pending = current.conversations.find(item => item.id === id)?.pending;
      if (!pending) return null;
      write(owner, { ...current, conversations: current.conversations.map(item => item.id === id ? { ...item, pending: undefined } : item) });
      return pending;
    },
    select(owner: string, id: string) {
      const current = read(owner);
      if (current.activeId !== id && current.conversations.some(item => item.id === id)) write(owner, { ...current, activeId: id });
    },
    setResponding(owner: string, id: string, responding: AssistantConversation['responding']) {
      const current = read(owner);
      const found = current.conversations.find(item => item.id === id);
      if (!found || found.responding === responding) return;
      write(owner, { ...current, conversations: current.conversations.map(item => item.id === id
        ? { ...item, responding, unreadReply: responding ? false : item.unreadReply } : item) });
    },
    replyCompleted(owner: string, id: string) {
      const current = read(owner);
      const found = current.conversations.find(item => item.id === id);
      if (!found || found.unreadReply) return;
      write(owner, { ...current, conversations: current.conversations.map(item => item.id === id ? { ...item, unreadReply: true } : item) });
    },
    markReplyRead(owner: string, id: string) {
      const current = read(owner);
      if (!current.conversations.some(item => item.id === id && item.unreadReply)) return;
      write(owner, { ...current, conversations: current.conversations.map(item => item.id === id ? { ...item, unreadReply: false } : item) });
    },
    update(owner: string, id: string, snapshot: AssistantConversationSnapshot) {
      const current = read(owner);
      const found = current.conversations.find(item => item.id === id);
      if (!found || (found.snapshot.draft === snapshot.draft && found.snapshot.images === snapshot.images && found.snapshot.turns === snapshot.turns && found.snapshot.conversationId === snapshot.conversationId && found.snapshot.delivery === snapshot.delivery && found.snapshot.newChatMessageId === snapshot.newChatMessageId && found.snapshot.replayDraft === snapshot.replayDraft)) return;
      const last=snapshot.turns.at(-1);
      const activityAt=last && found.snapshot.turns.at(-1)!==last
        ? Math.max(found.activityAt ?? 0,last.createdAt ?? found.activityAt ?? Date.now()) : found.activityAt;
      write(owner, { ...current, conversations: current.conversations.map(item => item.id === id ? { ...item, activityAt, snapshot } : item) });
    },
  };
}
export const assistantConversations = createAssistantConversations();

export function conversationGroup(chat:AssistantConversation,now=new Date()) {
  if (chat.pinned) return 'pinned';
  const date=chat.activityAt ?? chat.snapshot.turns.at(-1)?.createdAt;
  if (!date) return 'older';
  const midnight=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  if(date>=midnight.getTime()) return 'today';
  if(date>=midnight.setDate(midnight.getDate()-1)) return 'yesterday';
  return date>=midnight.setDate(midnight.getDate()-5) ? 'week' : 'older';
}
