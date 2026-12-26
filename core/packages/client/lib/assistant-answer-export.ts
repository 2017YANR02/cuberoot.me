import { MOBILE_PDF_EXPORT, mobileEmbedSurfaceFromFrameName } from '@cuberoot/shared/mobile-embed';
import { assistantNotice, assistantXmp } from './assistant-provenance';
import type {AssistantAnswer} from '@cuberoot/shared/site-assistant';
import { assistantAnswerText } from '@cuberoot/shared/site-assistant';
export { assistantAnswerText, assistantAnswerHistory, assistantSpokenText } from '@cuberoot/shared/site-assistant';

export async function downloadAssistantPdf(question: string, result: AssistantAnswer, lang: 'zh' | 'en' = 'zh', createdAt?: number, requestId?: string) {
  const [{assistantPdfDocument}, {buildDocumentPdf, documentExportFilename, saveBlob}] = await Promise.all([
    import('@/lib/assistant-pdf'), import('@/lib/document-export'),
  ]);
  const linkedTables = result.artifacts?.length && result.artifacts.every(a => a.kind === 'table' && (a.links?.some(Boolean) || a.cellLinks?.some(row=>row.some(Boolean))));
  const prose = assistantAnswerText(linkedTables ? result : {...result, artifacts:[]}, window.location.origin);
  const document = await assistantPdfDocument(question, prose, lang, linkedTables ? [] : result.artifacts);
  const date = createdAt ? new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-US', {dateStyle:'medium', timeStyle:'short'}).format(createdAt) : '';
  const blob = await buildDocumentPdf(question || 'CubeRoot', document, {
    brand: true, subtitle: [assistantNotice[lang], date].filter(Boolean).join(' '),
    xmp: assistantXmp(requestId),
  });
  const filename = documentExportFilename(question || 'CubeRoot', 'pdf');
  const harmonyOrigin = 'cubeRootPdfOrigin' in window ? window.cubeRootPdfOrigin : undefined;
  const target = harmonyOrigin === 'https://localhost' || harmonyOrigin === 'http://127.0.0.1:1420'
    ? harmonyOrigin : /Android/i.test(navigator.userAgent) ? 'https://localhost' : null;
  if (target && window.parent !== window && mobileEmbedSurfaceFromFrameName(window.name)) {
    await saveInstalledPdf(blob, filename, target);
  } else {
    saveBlob(blob, filename);
  }
}

function saveInstalledPdf(pdf: Blob, filename: string, target: string) {
  return new Promise<void>((resolve, reject) => {
    const { port1, port2 } = new MessageChannel();
    const fail = () => { port1.close(); reject(new Error('PDF export unavailable')); };
    // Old shells cannot save blob URLs. Do not silently report success on those builds.
    let timer = window.setTimeout(fail, 5000);
    port1.onmessage = ({ data }) => {
      window.clearTimeout(timer);
      if (data === 'accepted') {
        timer = window.setTimeout(fail, 300000);
        return;
      }
      port1.close();
      if (data === 'saved') resolve();
      else if (data === 'cancelled') reject(new DOMException('Export cancelled', 'AbortError'));
      else reject(new Error('PDF export failed'));
    };
    window.parent.postMessage({ type: MOBILE_PDF_EXPORT, pdf, filename }, target, [port2]);
  });
}
