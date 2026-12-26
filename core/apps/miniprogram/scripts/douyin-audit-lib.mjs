function normalizeAuditPath(path) {
  return String(path).replaceAll('\\', '/').replace(/^\.\//, '');
}

function bundledApiPattern(methods) {
  return new RegExp(
    `(?:\\.\\s*(?:${methods})\\b|\\[\\s*["'](?:${methods})["']\\s*\\]|\\b(?:const|let|var)\\s*\\{[^}]*\\b(?:${methods})\\b[^}]*\\}\\s*=)`,
  );
}

function capability(label, methods, options = {}) {
  const apiPattern = bundledApiPattern(methods);
  const pattern = options.markupPattern
    ? new RegExp(`${apiPattern.source}|${options.markupPattern.source}`)
    : apiPattern;
  const allowedSourcePaths = new Set((options.sourcePaths ?? []).map(normalizeAuditPath));
  const allowedUploadPaths = new Set((options.uploadPaths ?? []).map(normalizeAuditPath));
  return {
    label,
    apiSummary: options.apiSummary ?? methods.split('|').join(' / '),
    note: options.note ?? '',
    pattern,
    sourcePathAllowed: (path) => allowedSourcePaths.has(normalizeAuditPath(path)),
    uploadPathAllowed: (path) => allowedUploadPaths.has(normalizeAuditPath(path)),
  };
}

export const DOUYIN_SENSITIVE_CAPABILITIES = [
  capability(
    '用户资料',
    'getUserProfile|getUserInfo',
    { markupPattern: /open-type\s*=\s*["'](?:chooseAvatar|getUserInfo)["']/ },
  ),
  capability(
    '定位',
    'getLocation|getFuzzyLocation|chooseLocation|startLocationUpdate|startLocationUpdateBackground|onLocationChange',
  ),
  capability(
    '文件、视频或相册写入',
    'chooseVideo|chooseMessageFile|saveImageToPhotosAlbum|saveVideoToPhotosAlbum',
  ),
  capability(
    '相册选图',
    'chooseImage|chooseMedia',
    {
      apiSummary: 'chooseImage / chooseMedia',
      note: '仅用于公式库自定义背景图片选择；提审前须在抖音小程序后台隐私指引中声明相册/选图用途。',
      sourcePaths: ['src/lib/native-wallpaper.ts'],
      uploadPaths: ['pages/alg-library/index.js'],
    },
  ),
  capability('录音', 'startRecord|getRecorderManager'),
  capability('通讯录、地址或发票', 'addPhoneContact|chooseAddress|chooseInvoice|chooseInvoiceTitle'),
  capability('运动数据', 'getWeRunData'),
  capability('剪贴板读取', 'getClipboardData'),
  {
    label: '相机或直播画面',
    apiSummary: '<camera> / <live-pusher>',
    note: '',
    pattern: /<(?:camera|live-pusher)\b/,
    sourcePathAllowed: () => false,
    uploadPathAllowed: () => false,
  },
  capability(
    '蓝牙',
    'openBluetoothAdapter|closeBluetoothAdapter|getBluetoothAdapterState|startBluetoothDevicesDiscovery|stopBluetoothDevicesDiscovery|onBluetoothDeviceFound|offBluetoothDeviceFound|createBLEConnection|closeBLEConnection|getBLEDeviceServices|getBLEDeviceCharacteristics|notifyBLECharacteristicValueChange|readBLECharacteristicValue|writeBLECharacteristicValue|onBLECharacteristicValueChange|offBLECharacteristicValueChange|onBLEConnectionStateChange|offBLEConnectionStateChange',
  ),
  {
    label: '手机号',
    apiSummary: 'getPhoneNumber / getRealtimePhoneNumber',
    note: '',
    pattern: /open-type\s*=\s*["'](?:getPhoneNumber|getRealtimePhoneNumber)["']/,
    sourcePathAllowed: () => false,
    uploadPathAllowed: () => false,
  },
];

function isVerifiedSharedChunk(path, rule, { sourceFiles, buildState, currentSourceFingerprint, currentOutputFingerprint }) {
  if (!/^shared\/chunk-[A-Z0-9]+\.js$/.test(path)) return false;
  if (!buildState || buildState.outputFingerprint !== currentOutputFingerprint
    || buildState.sourceFingerprint !== currentSourceFingerprint) return false;
  const inputs = buildState.bundleInputs?.[path];
  if (!Array.isArray(inputs) || inputs.length === 0) return false;
  const sourceByPath = new Map(sourceFiles.map((file) => [normalizeAuditPath(file.path), file.source]));
  let matchedAllowed = false;
  for (const rawInput of inputs) {
    const input = normalizeAuditPath(rawInput);
    const source = sourceByPath.get(input);
    if (typeof source !== 'string') return false;
    if (rule.pattern.test(source)) {
      if (!rule.sourcePathAllowed(input)) return false;
      matchedAllowed = true;
    }
  }
  return matchedAllowed;
}

export function collectDouyinSensitiveApiAudit({
  sourceFiles = [],
  uploadFiles = [],
  buildState = null,
  currentSourceFingerprint = '',
  currentOutputFingerprint = '',
}) {
  const failures = [];
  const declared = [];

  for (const rule of DOUYIN_SENSITIVE_CAPABILITIES) {
    const unauthorized = [];
    const allowed = [];
    for (const file of uploadFiles) {
      if (typeof file.source !== 'string' || !rule.pattern.test(file.source)) continue;
      const path = normalizeAuditPath(file.path);
      if (rule.uploadPathAllowed(path) || isVerifiedSharedChunk(path, rule, {
        sourceFiles,
        buildState,
        currentSourceFingerprint,
        currentOutputFingerprint,
      })) {
        allowed.push(path);
      } else {
        unauthorized.push(path);
      }
    }
    if (unauthorized.length > 0) {
      failures.push(`${unauthorized.join('、')} 使用了未在抖音查询版白名单登记的${rule.label}能力`);
    }
    if (allowed.length > 0) {
      declared.push({
        label: rule.label,
        apiSummary: rule.apiSummary,
        note: rule.note,
        paths: allowed,
      });
    }
  }

  return { failures, declared };
}
