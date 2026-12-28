import { requestsForeignPrivateData } from '@cuberoot/shared/site-assistant';
/** Best-effort credential redaction, not a claim that arbitrary prose is anonymous. */
export function redactAssistantText(value: string): string {
  return value.replace(/\u0000/g, '')
    .replace(/\bBearer\s+[A-Za-z0-9._~+\/-]+=*/gi, 'Bearer [redacted]')
    .replace(/\bsk-[A-Za-z0-9_-]{12,}/g, '[redacted]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[redacted]')
    .replace(/((?:password|passwd|api[_-]?key|access[_-]?token|secret|密码)\s*[=:：]\s*)[^\s&,;"']+/gi, '$1[redacted]');
}

// Deny explicit requests for another account's unshared data before any
// model or page reader runs. Access to shared and managed resources still
// goes through the normal page authorization and server-side checks.
export function foreignPrivateRead(question:string,lang:'zh'|'en'){
  if(!requestsForeignPrivateData(question))return;
  return lang==='zh'?'我无法读取其他账号的非公开数据。请让对方主动分享需要核对的内容。':
    'I cannot access another account\'s private data. Ask the owner to share the specific information you need.';
}
