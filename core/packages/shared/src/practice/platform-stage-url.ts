export function stageAssessmentReturn(value: string | null) {
  if (!value || !/^\/(?:zh\/)?platform(?:[/?#]|$)/.test(value) || /[\\\u0000-\u001f]/.test(value)) return '/platform';
  const resolved = new URL(value, 'https://cuberoot.me');
  if (!/^\/(?:zh\/)?platform(?:\/|$)/.test(resolved.pathname)) return '/platform';
  return resolved.pathname + resolved.search + resolved.hash;
}

export function stageAssessmentHref(returnTo: string) {
  return `/timer?${new URLSearchParams({ event: '333', assess: 'stage', return: returnTo })}`;
}
