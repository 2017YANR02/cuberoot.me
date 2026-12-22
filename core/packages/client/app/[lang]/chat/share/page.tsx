'use client';
import { useEffect, useState } from 'react';
import { apiUrl } from '@/lib/api-base';
import { SiteAssistantAnswerText } from '@/components/SiteAssistantDialog';
import AssistantAlgorithmCards from '@/components/AssistantAlgorithmCards';
import {isAssistantAlgorithms, type AssistantAlgorithms} from '@cuberoot/shared/site-assistant';
import { assistantMetadata, assistantNotice } from '@/lib/assistant-provenance';
import { tr } from '@/i18n/tr';
import { installedGenerativeAiDisabled } from '@/lib/installed-content';

export default function SharedMessagePage() {
  const [message, setMessage] = useState<{ id: string; question: string; answer: string; algorithms?:AssistantAlgorithms[] } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (installedGenerativeAiDisabled()) return;
    const controller = new AbortController();
    const id = new URLSearchParams(window.location.search).get('id') ?? '';
    if (!/^[A-Za-z0-9_-]{24}$/.test(id)) { setFailed(true); return; }
    void fetch(apiUrl(`/v1/site-assistant/shares/${id}`), { credentials: 'omit', cache: 'no-store', signal: controller.signal })
      .then(async response => { if (!response.ok) throw new Error('unavailable'); const data = await response.json(); if (typeof data.question !== 'string' || typeof data.answer !== 'string') throw new Error('invalid'); return data; })
      .then(data => setMessage({...data, id})).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);
  return <main className="assistant-shared-page" data-aigc={message ? assistantMetadata(message.id) : undefined}>{message ? <><h1>{message.question || tr({ zh: '分享的回答', en: 'Shared response' })}</h1><p>{tr(assistantNotice)}</p><SiteAssistantAnswerText shared question={message.question} result={{ answer: message.answer, sources: [] }}/>{message.algorithms?.filter(isAssistantAlgorithms).map((a,i)=><AssistantAlgorithmCards key={i} result={a}/>)}</> : <p role="status">{tr(failed ? { zh: '链接已失效或已取消分享。', en: 'This link is unavailable or has been revoked.' } : { zh: '正在打开分享…', en: 'Opening shared message…' })}</p>}</main>;
}
