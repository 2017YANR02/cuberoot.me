// Shared admission check for direct assignments and channel source snapshots.
export const credentials =
  /-----BEGIN [^\n]*PRIVATE KEY-----|\b(?:sk-|gh[pousr]_|github_pat_|xox[baprs]-)[\w-]{10,}|\b(?:AKIA|ASIA)[A-Z0-9]{16}|\bbearer\s+\S{8,}|(?:password|passwd|secret|access.token|api.key|密码|密钥|口令|令牌)\s*[:=：]\s*[^\s]{3,}/i;
