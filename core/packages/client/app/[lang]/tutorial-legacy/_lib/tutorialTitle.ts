import { tutorialTitle, type CatalogEntry, type TutorialLang } from '@/lib/tutorial-seo';

export const CFOP_SLUG = 'cfop-tutorial';

// The archived CFOP title contains both languages in one field.
export function splitCfopTitle(raw: string) {
  const match = raw.match(/^(.*?教程)\s*(.*)$/);
  return {
    zh: (match?.[1] ?? '三阶魔方 CFOP 教程')
      .replace(/([一-鿿])([A-Za-z0-9])/g, '$1 $2')
      .replace(/([A-Za-z0-9])([一-鿿])/g, '$1 $2'),
    en: (match?.[2] ?? raw).replace(/^3x3/i, '3×3') || '3×3 CFOP Tutorial',
  };
}

export function catalogTitle(entry: CatalogEntry, lang: TutorialLang): string {
  const title = tutorialTitle(entry, lang);
  return entry.slug === CFOP_SLUG ? splitCfopTitle(title)[lang] : title;
}
