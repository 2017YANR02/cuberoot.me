import { ArrowLeft, Code2, Download } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import HeaderToggles from '@/components/HeaderToggles';
import MoreToggle from '@/components/MoreToggle';
import JsonLd, { SITE_URL } from '@/components/JsonLd';
import { PAGE_META } from '@/lib/page-meta';
import s from '../cubing-lean/papers/full-cycle-commutators/reader.module.css';
import manuscript from './manuscript.json';
import Guide from './Guide';

const path = 'math/exponential-relations';
const file = '/papers/exponential-relations/exponential-relations-v1';
const labels = {
  zh: { back: '数学', pdf: '下载 PDF', zip: 'Lean 与 LaTeX 源码', contents: '英文论文目录' },
  en: { back: 'Math', pdf: 'Download PDF', zip: 'Lean + LaTeX', contents: 'Table of contents' },
};

export default async function PaperPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = lang === 'zh' ? 'zh' : 'en';
  const l = labels[locale];
  const title = PAGE_META[path].title[locale];
  const revision = process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA;
  const github = revision && /^[a-f0-9]{40}$/i.test(revision)
    ? 'https://github.com/2017YANR02/cuberoot.me/raw/' + revision + '/core/packages/client/public' + file + '-source.zip'
    : undefined;
  return <main className={s.reader}>
    <JsonLd data={{
      '@context': 'https://schema.org', '@type': 'Article', headline: title,
      description: PAGE_META[path].description?.[locale], inLanguage: locale,
      url: SITE_URL + { zh: '/zh/', en: '/' }[locale] + path,
      hasPart: { '@type': 'ScholarlyArticle', inLanguage: 'en',
        headline: 'Exponential cycles and super-roots over towers of smaller systems',
        encoding: { '@type': 'MediaObject', encodingFormat: 'application/pdf', contentUrl: SITE_URL + file + '.pdf' } },
    }} />
    <div className={s.bar}>
      <AppLink href="/math" prefetch={false}><ArrowLeft size={16} />{l.back}</AppLink>
      <div className={s.actions}>
        <a href={file + '.pdf'} download><Download size={16} />{l.pdf}</a>
        <a href={file + '-source.zip'} download><Code2 size={16} />{l.zip} (ZIP)</a>
        {github && <a href={github}>GitHub</a>}
        <HeaderToggles />
      </div>
    </div>
    <div style={{ maxWidth: 750, margin: '0 auto', lineHeight: 1.8 }}>
      <Guide title={title} />
      <details className={s.contents}>
        <MoreToggle as="summary">{l.contents}</MoreToggle>
        <nav aria-label={l.contents} lang="en">{manuscript.sections.map(section =>
          <a key={section.id} href={'#' + section.id}>{section.title}</a>)}</nav>
      </details>
    </div>
    <article id="paper" lang="en" className={s.text} style={{ borderTop: '1px solid var(--border-default)', paddingTop: 26 }}
      dangerouslySetInnerHTML={{ __html: manuscript.html }} />
  </main>;
}
