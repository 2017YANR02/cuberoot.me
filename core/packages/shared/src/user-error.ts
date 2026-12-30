/**
 * Single source of truth for converting raw browser, Web Bluetooth, native
 * plugin, network, and API errors into clean localized user-facing copy.
 *
 * Raw technical or English exception text (such as "Smart cube selection
 * cancelled", "Failed to fetch", "TypeError: ...", or "HTTP 500") must never
 * leak into user-visible UI on either the Website or installed Apps.
 */

export type UserErrorLanguage = 'en' | 'zh';

export interface UserErrorCopy {
  readonly zh: string;
  readonly en: string;
}

export type BluetoothErrorKind = 'smart-cube' | 'smart-timer' | 'bluetooth';

export interface ExtractedErrorInfo {
  name: string;
  message: string;
  status: number | null;
  code: string;
  stage: string;
}

const DEFAULT_FALLBACK: UserErrorCopy = {
  zh: '操作失败，请稍后重试。',
  en: 'Something went wrong. Please try again.',
};

const CJK_RE = /[\u3400-\u9fff]/;

const TECHNICAL_ERROR_RE = new RegExp([
  '^(?:TypeError|ReferenceError|SyntaxError|RangeError|URIError|EvalError|Error|DOMException|AbortError|NotFoundError|NotAllowedError|NetworkError|SecurityError|TimeoutError|QuotaExceededError|DataError|InvalidStateError|OperationError|NotSupportedError)\\s*:',
  '\\b(?:failed to fetch|load failed|networkerror|network request failed|fetch failed|internet connection appears to be offline|net::err_|econnrefused|econnreset|etimedout|enotfound|unexpected token|unexpected end of json|is not a function|cannot read propert|undefined is not|null is not|script error|chunkloaderror|loading chunk|loading css chunk|worker error|wasm|out of memory)\\b',
  '\\[object\\s+[^\\]]+\\]',
  '^(?:http|api\\s+error)\\s+[45]\\d\\d\\b',
  '\\bstatus\\s*(?:code)?\\s*[:=]?\\s*[45]\\d\\d\\b',
  '\\b(?:internal server error|bad gateway|service unavailable|gateway timeout|method not allowed|unprocessable entity)\\b',
  '^\\s*at\\s+\\S+\\s*\\(',
  '\\b(?:gatt|requestdevice|characteristic|service uuid|selection cancelled|smart cube|bluetooth adapter|peripheral)\\b',
].join('|'), 'i');

const MACHINE_CODE_RE = /^(?:\d+(?:\s*\((?:number|string)\))?|code\s*\d+|[a-z][a-z0-9]*(?:[_-][a-z0-9]+)+)$/i;

function readProp(obj: object, key: string): unknown {
  try {
    return (obj as Record<string, unknown>)[key];
  } catch {
    return undefined;
  }
}

export function extractErrorInfo(err: unknown): ExtractedErrorInfo {
  if (err === null || err === undefined) {
    return { name: '', message: '', status: null, code: '', stage: '' };
  }
  if (typeof err === 'string') {
    return { name: '', message: err.trim(), status: null, code: '', stage: '' };
  }
  if (typeof err !== 'object') {
    return { name: '', message: String(err), status: null, code: '', stage: '' };
  }

  const rawInner = readProp(err, 'raw');
  const inner = rawInner && rawInner !== err ? extractErrorInfo(rawInner) : null;

  const rawName = readProp(err, 'name');
  const rawMessage = readProp(err, 'message');
  const rawDetail = readProp(err, 'detail');
  const rawStatus = readProp(err, 'status');
  const rawCode = readProp(err, 'code');
  const rawStage = readProp(err, 'stage');

  const name = inner?.name || (typeof rawName === 'string' ? rawName.trim() : '');
  const message = (
    inner?.message
    || (typeof rawDetail === 'string' && rawDetail.trim() ? rawDetail.trim() : '')
    || (typeof rawMessage === 'string' ? rawMessage.trim() : '')
  );
  const status = typeof rawStatus === 'number' && Number.isFinite(rawStatus)
    ? rawStatus
    : inner?.status ?? null;
  const code = typeof rawCode === 'string' || typeof rawCode === 'number'
    ? String(rawCode).trim()
    : inner?.code ?? '';
  const stage = typeof rawStage === 'string' ? rawStage.trim() : inner?.stage ?? '';

  return { name, message, status, code, stage };
}

/**
 * True when a Bluetooth device picker was dismissed or cancelled by the user.
 * Cancellation is a normal user choice, never a connection error.
 */
export function isBluetoothSelectionCancelled(err: unknown): boolean {
  const { name, message } = extractErrorInfo(err);
  if (name === 'AbortError' || name === 'NotFoundError') return true;
  if (/smart cube selection cancelled|selection cancel(?:led|ed)|user cancel(?:led|ed)|cancel(?:led|ed) by user|requestdevice\(\)\s*chooser|no device selected|用户取消选择|取消选择/i.test(message)) {
    return true;
  }
  return false;
}

/** True when an operation was deliberately aborted or cancelled by the user. */
export function isUserCancelledError(err: unknown): boolean {
  const { name, message } = extractErrorInfo(err);
  if (name === 'AbortError' || isBluetoothSelectionCancelled(err)) return true;
  return /user aborted|aborted a request|share cancel(?:led|ed)|operation was aborted/i.test(message);
}

/** True when a raw message looks like an internal/technical error string. */
export function isTechnicalErrorText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  if (trimmed.includes('\n')) return true;
  if (MACHINE_CODE_RE.test(trimmed)) return true;
  return TECHNICAL_ERROR_RE.test(trimmed);
}

function pick(copy: UserErrorCopy, language: UserErrorLanguage): string {
  return copy[language];
}

function isReadableUserMessage(message: string, language: UserErrorLanguage): boolean {
  const trimmed = message.trim();
  if (!trimmed || trimmed.length > 180) return false;
  if (isTechnicalErrorText(trimmed)) return false;
  if (language === 'zh') return CJK_RE.test(trimmed);
  return !CJK_RE.test(trimmed);
}

/**
 * Translate any Bluetooth / Smart Cube / Smart Timer error into clean,
 * localized user-facing copy. Never returns raw English or technical strings.
 */
export function formatBluetoothError(
  err: unknown,
  language: UserErrorLanguage,
  kind: BluetoothErrorKind = 'smart-cube',
): string {
  if (isBluetoothSelectionCancelled(err)) {
    return pick({ zh: '已取消选择设备。', en: 'Device selection cancelled.' }, language);
  }

  const { name, message, stage, code } = extractErrorInfo(err);
  const lower = `${name} ${message}`.toLowerCase();

  if (code === 'BLUETOOTH_PERMISSION_DENIED') {
    return pick({
      zh: '请在系统设置中允许此应用访问附近设备。Android 8 至 11 请允许位置权限并开启定位，再重试。',
      en: 'Allow Nearby devices in app settings. On Android 8–11, grant location access and turn on Location, then try again.',
    }, language);
  }
  if (code === 'LOCATION_DISABLED') {
    return pick({
      zh: '请在系统设置中开启定位，再重新扫描蓝牙设备。',
      en: 'Turn on Location in system settings, then scan for Bluetooth devices again.',
    }, language);
  }
  if (lower.includes('smart cube already in use')) {
    return pick({ zh: '这颗智能魔方已被使用。', en: 'This smart cube is already in use.' }, language);
  }
  if (lower.includes('selection already in progress')) {
    return pick({ zh: '请先完成当前的蓝牙设备选择。', en: 'Finish selecting the current Bluetooth device first.' }, language);
  }
  if (lower.includes('mac address required')) {
    return pick({ zh: '连接需要这颗魔方的真实蓝牙 MAC 地址。', en: "Enter the cube's real Bluetooth MAC address to connect." }, language);
  }
  if (lower.includes('did not return a valid state')) {
    return pick({ zh: '未收到有效魔方状态，请核对 MAC 地址后重新连接。', en: 'No valid cube state received. Check the MAC address and reconnect.' }, language);
  }
  if (lower.includes('protocol error')) {
    return pick({ zh: '无法解码魔方数据，请核对 MAC 地址后重新连接。', en: 'Cube data could not be decoded. Check the MAC address and reconnect.' }, language);
  }
  if (lower.includes('unrecognised smart cube') || lower.includes('unrecognized smart cube') || lower.includes('not a supported')) {
    return pick({ zh: '暂不支持该型号魔方，请确认使用已支持的智能三阶魔方。', en: 'This cube model is not supported yet. Please use a supported smart 3x3 cube.' }, language);
  }
  if (message.includes('隐私协议')) {
    return pick({
      zh: '小程序尚未在隐私协议中声明蓝牙用途，请联系开发者。',
      en: 'Bluetooth usage is not yet declared in the mini program privacy settings.',
    }, language);
  }
  if (
    name === 'SecurityError'
    || name === 'NotAllowedError'
    || /permission|denied|unauthorized|not allowed|blocked bluetooth|bluetooth.*https/i.test(lower)
  ) {
    return pick({
      zh: '没有蓝牙权限，请在系统或浏览器设置中允许蓝牙访问后重试。',
      en: 'Bluetooth permission was denied. Allow Bluetooth access in system or browser settings and try again.',
    }, language);
  }
  if (
    stage === 'adapter-asleep'
    || /adapter|powered off|bluetooth.*(?:off|disabled|unavailable|not available)|radio unavailable|ble.*disabled|state.*poweredoff/i.test(lower)
  ) {
    return pick({
      zh: '蓝牙未开启或暂不可用，请打开设备蓝牙后重试。',
      en: 'Bluetooth is off or unavailable. Turn on Bluetooth and try again.',
    }, language);
  }
  if (name === 'TimeoutError' || /timed out|timeout/i.test(lower)) {
    if (kind === 'smart-timer') {
      return pick({
        zh: '连接超时，请唤醒计时器并保持靠近后重试。',
        en: 'Connection timed out. Wake the timer, keep it nearby, and try again.',
      }, language);
    }
    return pick({
      zh: '连接超时，请转动魔方唤醒并保持靠近后重试。',
      en: 'Connection timed out. Turn the cube to wake it up, keep it nearby, and try again.',
    }, language);
  }
  if (
    name === 'NetworkError'
    || stage === 'gatt'
    || stage === 'handshake'
    || /gatt|disconnected|connection closed|handshake|characteristic|service|code 19|code 133/i.test(lower)
  ) {
    if (kind === 'smart-timer') {
      return pick({
        zh: '蓝牙连接失败，请确认计时器已开机、靠近设备，且未连接到其他 App。',
        en: 'Bluetooth connection failed. Keep the timer powered on and nearby, and disconnect it from other apps.',
      }, language);
    }
    return pick({
      zh: '蓝牙连接中断，请唤醒魔方、保持靠近，并确认未连接到其他 App 后重试。',
      en: 'Bluetooth connection failed. Wake the cube, keep it nearby, and disconnect it from other apps before retrying.',
    }, language);
  }

  if (kind === 'smart-timer') {
    return pick({
      zh: '无法连接蓝牙计时器，请确认已开机并靠近后重试。',
      en: 'Could not connect to the Bluetooth timer. Keep it powered on and nearby, then try again.',
    }, language);
  }
  if (kind === 'bluetooth') {
    return pick({
      zh: '蓝牙连接失败，请打开蓝牙、靠近设备后重试。',
      en: 'Bluetooth connection failed. Turn on Bluetooth, keep the device nearby, and try again.',
    }, language);
  }
  return pick({
    zh: '无法连接智能魔方，请唤醒魔方、保持靠近后重试。',
    en: 'Could not connect to the smart cube. Wake it, keep it nearby, and try again.',
  }, language);
}

/**
 * Translate microphone / Stackmat audio errors into localized user copy.
 */
export function formatMicrophoneError(err: unknown, language: UserErrorLanguage): string {
  const { name, message } = extractErrorInfo(err);
  const lower = `${name} ${message}`.toLowerCase();

  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || /permission|denied/i.test(lower)) {
    return pick({
      zh: '麦克风权限被拒绝，请在系统或网站权限设置中允许后重试。',
      en: 'Microphone access was denied. Allow it in system or site permissions and try again.',
    }, language);
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || /no.*device|device not found/i.test(lower)) {
    return pick({
      zh: '没有找到音频输入设备，请检查连接后重试。',
      en: 'No audio input device found. Check your connection and try again.',
    }, language);
  }
  if (name === 'NotReadableError' || name === 'TrackStartError' || /in use|could not start audio source/i.test(lower)) {
    return pick({
      zh: '麦克风正被其他应用占用，请关闭后重试。',
      en: 'The microphone is currently in use by another app. Close it and try again.',
    }, language);
  }
  if (message === 'mic-not-supported' || name === 'SecurityError' || /not supported|https/i.test(lower)) {
    return pick({
      zh: '当前环境无法采集麦克风，请检查系统权限；网页需使用 HTTPS。',
      en: 'Microphone capture is unavailable. Check system permissions; web pages require HTTPS.',
    }, language);
  }
  return pick({
    zh: '麦克风启用失败，请检查设备权限和连接后重试。',
    en: 'Could not start the microphone. Check permissions and connection, then try again.',
  }, language);
}

/**
 * Universal user-facing error sanitizer shared across Website and Apps.
 *
 * Known network, timeout, auth, permission, quota, and HTTP failures map to
 * friendly localized copy. Unknown raw English or technical strings are never
 * exposed to users and safely fall back to localized copy.
 */
export function formatUserError(
  err: unknown,
  language: UserErrorLanguage,
  fallback: UserErrorCopy = DEFAULT_FALLBACK,
): string {
  const { name, message, status } = extractErrorInfo(err);
  const lower = `${name} ${message}`.toLowerCase();

  if (
    name === 'TimeoutError'
    || status === 408
    || status === 504
    || /\b(?:timed out|timeout|http 408|http 504)\b/i.test(lower)
  ) {
    return pick({
      zh: '请求超时，请稍后重试。',
      en: 'Request timed out. Please try again.',
    }, language);
  }
  if (
    /failed to fetch|load failed|networkerror|network request failed|fetch failed|offline|net::err_|econnrefused|econnreset|enotfound/i.test(lower)
  ) {
    return pick({
      zh: '网络连接失败，请检查网络后重试。',
      en: 'Network connection failed. Check your connection and try again.',
    }, language);
  }
  if (
    status === 401
    || /\b(?:(?:http|api error) 401|unauthorized|authentication required|not authenticated|session expired|invalid token)\b/i.test(lower)
  ) {
    return pick({
      zh: '登录状态已失效，请重新登录后重试。',
      en: 'Your session has expired. Please sign in again.',
    }, language);
  }
  if (
    status === 403
    || /\b(?:(?:http|api error) 403|forbidden|permission denied|access denied)\b/i.test(lower)
  ) {
    return pick({
      zh: '当前账号没有操作权限。',
      en: 'You do not have permission to perform this action.',
    }, language);
  }
  if (
    status === 404
    || /\b(?:(?:http|api error) 404|not found)\b/i.test(lower)
  ) {
    return pick({
      zh: '未找到对应内容，可能已被删除或暂不可用。',
      en: 'The requested content could not be found.',
    }, language);
  }
  if (
    status === 413
    || /\b(?:(?:http|api error) 413|payload too large|file too large|entity too large)\b/i.test(lower)
  ) {
    return pick({
      zh: '提交的内容或文件过大，请精简后重试。',
      en: 'The file or content is too large. Please reduce its size and try again.',
    }, language);
  }
  if (
    status === 429
    || /\b(?:(?:http|api error) 429|too many requests|rate limit)\b/i.test(lower)
  ) {
    return pick({
      zh: '操作过于频繁，请稍后再试。',
      en: 'Too many requests. Please wait a moment and try again.',
    }, language);
  }
  if (
    (status !== null && status >= 500)
    || /\b(?:(?:http|api error) 5\d\d|internal server error|bad gateway|service unavailable|gateway timeout)\b/i.test(lower)
  ) {
    return pick({
      zh: '服务暂时不可用，请稍后重试。',
      en: 'Service is temporarily unavailable. Please try again later.',
    }, language);
  }
  if (name === 'QuotaExceededError' || /quota.*exceeded|storage.*full/i.test(lower)) {
    return pick({
      zh: '本地存储空间不足，请清理空间后重试。',
      en: 'Local storage is full. Free up space and try again.',
    }, language);
  }

  if (isReadableUserMessage(message, language)) {
    return message.trim();
  }
  return pick(fallback, language);
}
