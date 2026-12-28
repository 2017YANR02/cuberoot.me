'use client';

import {useAuthUser} from '@/lib/auth-store';
import {readerIdentity} from '@/lib/assistant-reader-identity';
import {inspectionPages, suggestedPage} from '@/lib/assistant-page-inspection';
import {useT} from '@/hooks/useT';
import AppLink from './AppLink';

// A missing read plan must never mount a page selector, iframe or field browser.
// The question can only select a known, accessible page, never supply a URL.
export default function AssistantPageInspection({question,sentBy}:{question:string;sentBy?:string|null}){
  const user=useAuthUser();
  const t=useT();
  if(!user?.uid||!sentBy||readerIdentity(user)!==sentBy||typeof window==='undefined'||window.self!==window.top)return null;
  const pages=inspectionPages(user,t('zh','en')==='zh');
  const href=suggestedPage(pages,question);
  const page=pages.find(p=>p.href===href);
  return page?<AppLink href={page.href} prefetch={false} className="site-assistant-inline-link">{page.label}</AppLink>:null;
}
