import zlib from '@ohos.zlib';
import { common } from '@kit.AbilityKit';
import { util } from '@kit.ArkTS';

const APP_PREFIX = 'https://localhost/app/';
const CUBING_WORKER_PREFIX = 'https://localhost/cubing-chunks/';
const SQ1_WORKER_PREFIX = 'https://localhost/tools/cstimer-scramble/';
const STAGE_WORKER_PREFIX = 'https://localhost/tools/solver/rust-cross/';

function mimeType(path: string): string {
  const extension = path.substring(path.lastIndexOf('.') + 1).toLowerCase();
  if (extension === 'html') return 'text/html';
  if (extension === 'js' || extension === 'mjs') return 'application/javascript';
  if (extension === 'css') return 'text/css';
  if (extension === 'json') return 'application/json';
  if (extension === 'wasm') return 'application/wasm';
  if (extension === 'svg') return 'image/svg+xml';
  if (extension === 'png') return 'image/png';
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg';
  if (extension === 'webp') return 'image/webp';
  if (extension === 'gif') return 'image/gif';
  if (extension === 'ico') return 'image/x-icon';
  if (extension === 'woff') return 'font/woff';
  if (extension === 'woff2') return 'font/woff2';
  if (extension === 'ttf') return 'font/ttf';
  return 'application/octet-stream';
}

// Binary payloads (wasm, images, fonts) must not be re-decoded as UTF-8 text by the engine.
function isTextMime(mime: string): boolean {
  return mime === 'text/html' || mime === 'text/css' || mime === 'text/plain' || mime === 'application/javascript' ||
    mime === 'application/json' || mime === 'image/svg+xml' || mime === 'application/xml' || mime === 'text/xml';
}

// Vite names bundle files app/assets/<name>-<8 char hash>.<ext>; their content can never change under that URL.
function cacheControl(path: string): string {
  return /^app\/assets\/.+-[A-Za-z0-9_-]{8}\.[A-Za-z0-9]+$/.test(path)
    ? 'public, max-age=31536000, immutable' : 'no-cache';
}

function rawfilePath(url: string): string | null {
  let path: string;
  if (url.startsWith(APP_PREFIX)) {
    path = url.substring(APP_PREFIX.length);
  } else if (url.startsWith(CUBING_WORKER_PREFIX)) {
    path = `cubing-chunks/${url.substring(CUBING_WORKER_PREFIX.length)}`;
  } else if (url.startsWith(SQ1_WORKER_PREFIX)) {
    path = `tools/cstimer-scramble/${url.substring(SQ1_WORKER_PREFIX.length)}`;
  } else if (url.startsWith(STAGE_WORKER_PREFIX)) {
    path = `tools/solver/rust-cross/${url.substring(STAGE_WORKER_PREFIX.length)}`;
  } else {
    return null;
  }
  const query = path.indexOf('?');
  if (query >= 0) path = path.substring(0, query);
  const fragment = path.indexOf('#');
  if (fragment >= 0) path = path.substring(0, fragment);
  try {
    path = decodeURIComponent(path);
  } catch (_) {
    return '';
  }
  if (!path || path.includes('\\') || path.includes('\0')) return '';
  const segments = path.split('/');
  for (const segment of segments) {
    if (!segment || segment === '.' || segment === '..') return '';
  }
  return `app/${path}`;
}

// CRZ1 + uint32 little-endian output length + zlib stream (sync-web-assets.mjs).
async function decodeResource(content: Uint8Array): Promise<ArrayBuffer> {
  const bytes = content.buffer as ArrayBuffer;
  const header = new DataView(bytes, content.byteOffset, content.byteLength);
  if (content.length < 8 || header.getUint32(0) !== 0x43525A31) {
    return bytes.byteLength === content.length ? bytes : bytes.slice(content.byteOffset, content.byteOffset + content.length);
  }
  const length = header.getUint32(4, true);
  if (length === 0 || length > 16 * 1024 * 1024) throw new Error('Invalid asset size');
  const result = new ArrayBuffer(length);
  const decoder = await zlib.createZip();
  const info = await decoder.uncompress(result, bytes.slice(content.byteOffset + 8, content.byteOffset + content.length));
  if (info.status !== zlib.ReturnStatus.OK || info.destLen !== length) throw new Error('Invalid compressed asset');
  return result;
}

/** Reads a text file that sync-web-assets copied into the app rawfiles, for example embedded-layout.js. */
export async function readAppRawfileText(context: common.UIAbilityContext, relativePath: string): Promise<string> {
  const content = await context.resourceManager.getRawFileContent(`app/${relativePath}`);
  const bytes = await decodeResource(content);
  return util.TextDecoder.create('utf-8').decodeToString(new Uint8Array(bytes));
}

function finishError(response: WebResourceResponse): void {
  response.setResponseData('Not Found');
  response.setResponseEncoding('utf-8');
  response.setResponseMimeType('text/plain');
  response.setResponseHeader([{ headerKey: 'Cache-Control', headerValue: 'no-store' }]);
  response.setResponseCode(404);
  response.setReasonMessage('Not Found');
  response.setResponseIsReady(true);
}

export class RawfileResponder {
  private readonly context: common.UIAbilityContext;

  constructor(context: common.UIAbilityContext) {
    this.context = context;
  }

  intercept(url: string): WebResourceResponse | null {
    const path = rawfilePath(url);
    if (path === null) return null;
    const response = new WebResourceResponse();
    response.setResponseIsReady(false);
    if (!path) {
      finishError(response);
      return response;
    }
    this.context.resourceManager.getRawFileContent(path).then(decodeResource).then((content: ArrayBuffer) => {
      response.setResponseData(content);
      const mime = mimeType(path);
      if (isTextMime(mime)) response.setResponseEncoding('utf-8');
      response.setResponseMimeType(mime);
      response.setResponseHeader([
        { headerKey: 'Access-Control-Allow-Origin', headerValue: 'https://localhost' },
        { headerKey: 'Cache-Control', headerValue: cacheControl(path) }
      ]);
      response.setResponseCode(200);
      response.setReasonMessage('OK');
      response.setResponseIsReady(true);
    }).catch(() => finishError(response));
    return response;
  }
}
