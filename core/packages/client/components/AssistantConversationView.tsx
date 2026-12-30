'use client';
import { useCallback, useEffect } from 'react';
import LandingSearch, { type LandingSearchCard } from '@/components/LandingSearch';
import { assistantConversations, type AssistantConversation, type AssistantConversationSnapshot } from '@/lib/assistant-conversations';

import type { AssistantMessageLocation } from '@/lib/assistant-message-search';

export default function AssistantConversationView({ owner, conversation, selected, covered, lang, cards, searchTarget }: {
  owner: string; conversation: AssistantConversation; selected: boolean; covered: boolean; lang: 'zh' | 'en'; cards: LandingSearchCard[]; searchTarget?: AssistantMessageLocation;
}) {
  // Keep the selected thread visible behind the drawer without acknowledging replies.
  const active = selected && !covered;
  const onChange = useCallback((snapshot: Partial<AssistantConversationSnapshot>) => {
    assistantConversations.patch(owner, conversation.id, snapshot);
  }, [owner, conversation.id]);
  useEffect(() => {
    if (!active || !conversation.unreadReply) return;
    const markRead = () => {
      if (!document.hidden) assistantConversations.markReplyRead(owner, conversation.id);
    };
    markRead();
    document.addEventListener('visibilitychange', markRead);
    return () => document.removeEventListener('visibilitychange', markRead);
  }, [active, owner, conversation.id, conversation.unreadReply]);
  return <div className="deskpet-conversation" hidden={!selected}>
    <LandingSearch cards={cards} lang={lang} conversation={{ initial: conversation.snapshot, active, searchTarget, onChange, owner, id: conversation.id, pending: conversation.pending }} />
  </div>;
}
