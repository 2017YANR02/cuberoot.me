export { RECON_HOME_KEY, RECON_HOME_LABEL, reconLocation } from '@cuberoot/shared/comp-localize';

const METHODS = [
  { en: 'LBL', zh: '层先法' },
  { en: 'Roux', zh: '桥式' },
  { en: 'Petrus', zh: '彼得鲁斯法' },
];

// Exact glossary aliases only. Preserve custom methods and the original edit value.
export function reconMethod(method: string | undefined, isZh: boolean): string {
  if (!method) return '';
  const name = method === '层先' ? '层先法' : method;
  const match = METHODS.find(m => name === m.en || name === m.zh);
  return match?.[isZh ? 'zh' : 'en'] ?? method;
}
