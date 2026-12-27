import {miscHref,peerAnswer,miscSections,type AssistantAnswer} from '@cuberoot/shared/site-assistant';
import {cachedPersonMisc} from './wca-person-api';
import {tr} from '@/i18n/tr';

// Only public profile data already visible in this browser. Never upload the
// page cache or treat a local rendering as an upstream success.
export function localMiscAnswer(answer:AssistantAnswer,lang:'zh'|'en'):AssistantAnswer|undefined{
  const request=answer.miscSnapshot;
  if(!request||request.selection.year||request.selection.rank||!/^\d{4}[A-Z]{4}\d{2}$/.test(request.wcaId))return;
  const {selection,wcaId}=request;
  const page=cachedPersonMisc(wcaId);
  if(!page)return;
  const {answer:text,tables}=peerAnswer(page,selection,lang);
  return {answer:text+tr({zh:'（来自本机五分钟内的主页缓存）',en:' (Profile cached in this browser within five minutes.)'}),
    artifacts:tables,sources:[{id:'person-data:peers:'+wcaId,title:miscSections[selection.metric][lang],href:miscHref(wcaId),read:true}]};
}
