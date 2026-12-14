#!/usr/bin/env node
let raw = '';
for await (const chunk of process.stdin) raw += chunk;
try {
  const { file_path, content } = JSON.parse(raw).tool_input ?? {};
  if (typeof file_path === 'string' && typeof content === 'string') {
    const { decorativeDots } = await import('../../core/packages/client/scripts/decorative-middot-guard.mts');
    const violations = decorativeDots(file_path, content, true);
    if (violations.length) process.stdout.write(JSON.stringify({ hookSpecificOutput: {
      hookEventName: 'PreToolUse', permissionDecision: 'deny',
      permissionDecisionReason: '网站不用中间点分隔信息。请用布局间距或自然语句。指法、运算等有实际含义时可在同一行注明 /* allow-middot: 原因 */。\n' + violations.slice(0, 5).join('\n'),
    } }));
  }
} catch { /* Incomplete input or unavailable dependencies fail open. CI reads complete sources. */ }
