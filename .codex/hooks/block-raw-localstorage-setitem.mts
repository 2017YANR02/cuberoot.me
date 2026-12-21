#!/usr/bin/env node
let raw = '';
for await (const chunk of process.stdin) raw += chunk;
try {
  const { file_path, content } = JSON.parse(raw).tool_input ?? {};
  if (typeof file_path === 'string' && typeof content === 'string') {
    const { rawStorageWrites } = await import('../../core/packages/client/scripts/raw-localstorage-guard.mts');
    if (rawStorageWrites(file_path, content).length) {
      process.stdout.write(JSON.stringify({ hookSpecificOutput: {
        hookEventName: 'PreToolUse', permissionDecision: 'deny',
        permissionDecisionReason: file_path + ' 直接写入 localStorage 可能中断操作。请用 @/lib/safe-storage 的 persistItem，重要写入请检查返回值。自行处理异常的特殊入口请用 allow-raw-localstorage: 具体理由 标注。',
      } }));
    }
  }
} catch { /* CI scans complete files if the hook input or dependencies are unavailable. */ }
