export { RECON_HOME_KEY, RECON_HOME_LABEL, reconLocation } from '@cuberoot/shared/comp-localize';

// Exact glossary aliases only. Preserve custom methods and the original edit value.
export function reconMethod(method: string | undefined, isZh: boolean): string {
  if (!isZh && (method === '层先' || method === '层先法')) return 'LBL';
  return method || '';
}
