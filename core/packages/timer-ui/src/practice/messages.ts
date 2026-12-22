type PracticeText = { zh: string; en: string };
let translate = (value: PracticeText) => value.en;
export function configurePracticeText(resolve: typeof translate) { translate = resolve; }
export function tr(value: PracticeText) { return translate(value); }
export function useLang(): 'zh' | 'en' { return tr({ zh: 'zh', en: 'en' }) === 'zh' ? 'zh' : 'en'; }
