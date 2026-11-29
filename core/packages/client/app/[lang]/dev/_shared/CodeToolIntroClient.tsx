'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import DevTopbar from './DevTopbar';
import { DevBrandMark } from './DevDirectory';
import Link from '@/components/AppLink';
import { useParams } from 'next/navigation';
import { useEntryRouter as useRouter } from '@/hooks/useEntryRouter';
import { useTranslation } from 'react-i18next';
import { STACK_BRANDS, STACK_CONCEPT_ICONS } from '../stack/_lib/stack-brands';
import { STACK_TOOLS_META } from '../stack/_lib/stack_meta';
import { loadStackTool } from '../stack/_lib/stack_data';
import type { StackTool } from '../stack/_lib/stack_tool_types';
import { LangCtx, L, type Lang } from '../stack/_lib/Lang';
import { LLM_TOOLS_META } from '../llm/_lib/llm_meta';
import { loadLlmTool } from '../llm/_lib/llm_data';
import '../stack/ts_intro.css';
import '../stack/stack_intro.css';
import { tr } from '@/i18n/tr';

// One shell, two sections: /dev/stack and /dev/llm share this intro renderer.
const SECTIONS = {
  stack: { base: '/dev/stack', meta: STACK_TOOLS_META, load: loadStackTool },
  llm: { base: '/dev/llm', meta: LLM_TOOLS_META, load: loadLlmTool },
} as const;
export type ToolSection = keyof typeof SECTIONS;

export default function CodeToolIntroClient({ section = 'stack' }: { section?: ToolSection }) {
  const { base, meta: META, load } = SECTIONS[section];
  const params = useParams<{ slug: string | string[] }>();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;
  const router = useRouter();
  const { i18n } = useTranslation();
  const lang: Lang = (i18n.language.startsWith('zh') ? 'zh' : 'en');

  const meta = META.find((t) => t.slug === slug);
  const idx = meta ? META.findIndex((t) => t.slug === slug) : -1;
  const prev = idx > 0 ? META[idx - 1] : null;
  const next = idx >= 0 && idx < META.length - 1 ? META[idx + 1] : null;

  const [loaded, setLoaded] = useState<StackTool | null>(null);
  const detail = loaded?.slug === slug ? loaded : null;

  useEffect(() => {
    if (!slug || !meta) return;
    let cancelled = false;
    load(slug).then((d) => { if (!cancelled) setLoaded(d); });
    return () => { cancelled = true; };
  }, [slug, meta, load]);

  useEffect(() => {
    if (!meta) router.replace(base);
  }, [meta, router, base]);

  if (!meta) return null;

  const mt = meta[lang];
  const t = detail ? detail[lang] : null;

  const brand = section === 'stack' ? STACK_BRANDS[meta.slug] : undefined;
  const ConceptIcon = section === 'stack' ? STACK_CONCEPT_ICONS[meta.slug] : undefined;

  return (
    <LangCtx.Provider value={lang}>
      <div className="stack-tool-root">
        <DevTopbar standalone fallback={base} />
        <main className="dev-width">
          <header className="stack-hero">
            <div className="stack-hero-heading">
              {brand ? <DevBrandMark brand={brand} size={48} /> : ConceptIcon && (
                <span className="dev-directory-symbol"><ConceptIcon size={24} aria-hidden="true" /></span>
              )}
              <h1 className="dev-page-title">{meta.name}</h1>
            </div>
            <p className="stack-hero-tagline">{mt.tagline}</p>
            <p className="stack-hero-summary">{t ? t.heroSub : mt.role}</p>
            <div className="stack-hero-specs">
              <code><L zh="首发" en="Since" /> {meta.since}</code>
              <code><L zh="版本" en="Version" /> {meta.version}</code>
            </div>
            {detail && detail.floats.length > 0 && (
              <ul className="stack-hero-terms" aria-label={tr({ zh: '技术关键词', en: 'Technical keywords' })}>
                {detail.floats.slice(0, 5).map((term, index) => <li key={index}><code>{term}</code></li>)}
              </ul>
            )}
            {detail && detail.heroStats.length > 0 && (
              <dl className="hero-stats">
                {detail.heroStats.map((stat, index) => (
                  <div className="stat" key={index}>
                    <dt className="stat-label">{tr(stat)}</dt>
                    <dd className="stat-num">{stat.num}{stat.unit && <small>{stat.unit}</small>}</dd>
                  </div>
                ))}
              </dl>
            )}
          </header>

          {detail && (
            <nav className="stack-contents" aria-label={tr({ zh: '本文目录', en: 'On this page' })}>
              <ul>
                <li><a href="#what"><L zh="简介" en="Overview" /></a></li>
                <li><a href="#history"><L zh="沿革" en="History" /></a></li>
                <li><a href="#concepts"><L zh="核心概念" en="Concepts" /></a></li>
                <li><a href="#why"><L zh="选用理由" en="Why use it" /></a></li>
                <li><a href="#adopters"><L zh="采用者" en="Adopters" /></a></li>
                <li><a href="#cuberoot">CubeRoot</a></li>
                <li><a href="#outlook"><L zh="前景" en="Outlook" /></a></li>
              </ul>
            </nav>
          )}

          {detail && t ? (
            <>
              {/* 01 What */}
              <section className="section" id="what">
                <header className="sec-head">
                  <span className="sec-num">01</span>
                  <h2 className="sec-title"><L zh="简介" en="Overview" /></h2>
                  <p className="sec-desc">{t.whatDesc}</p>
                </header>
                <div className="stack-intro-prose">
                  {tr(detail.intro)}
                </div>
              </section>

              {/* 02 History */}
              <section className="section" id="history">
                <header className="sec-head">
                  <span className="sec-num">02</span>
                  <h2 className="sec-title"><L zh="沿革" en="History" /></h2>
                  <p className="sec-desc">{t.historyDesc}</p>
                </header>
                <ol className="timeline">
                  {detail.history.map((it, i) => (
                    <li className={`tl-item${it.highlight ? ' highlight' : ''}`} key={i}>
                      <div className="tl-year">{it.year}</div>
                      <div className="tl-card">
                        <h3>{it[lang].title}</h3>
                        <p>{it[lang].desc}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>

              {/* 03 Concepts */}
              <section className="section" id="concepts">
                <header className="sec-head">
                  <span className="sec-num">03</span>
                  <h2 className="sec-title">{t.conceptsTitle}</h2>
                  <p className="sec-desc">{t.conceptsDesc}</p>
                </header>
                <div className="stack-concept-grid">
                  {detail.concepts.map((card, i) => (
                    <div className="ts-card" key={i}>
                      <div className="ts-tag">{card.tag}</div>
                      <h3>{card[lang].title}</h3>
                      <p>{card[lang].desc}</p>
                      {card.code && <pre className="ts-code"><code>{card.code}</code></pre>}
                    </div>
                  ))}
                </div>
              </section>

              {/* 04 Why */}
              <section className="section" id="why">
                <header className="sec-head">
                  <span className="sec-num">04</span>
                  <h2 className="sec-title"><L zh="选用理由" en="Why use it" /></h2>
                  <p className="sec-desc">{t.whyDesc}</p>
                </header>
                <div className="why-grid">
                  {detail.whyCards.map((w, i) => (
                    <div className="why-card" key={i}>
                      <div className="why-icon" aria-hidden="true">{w.icon}</div>
                      <h3>{w[lang].title}</h3>
                      <p>{w[lang].desc}</p>
                      {w.code && <pre className="ts-code"><code>{w.code}</code></pre>}
                    </div>
                  ))}
                </div>
              </section>

              {/* 05 Adopters */}
              <section className="section" id="adopters">
                <header className="sec-head">
                  <span className="sec-num">05</span>
                  <h2 className="sec-title">{t.adoptersTitle}</h2>
                  <p className="sec-desc">{t.adoptersDesc}</p>
                </header>
                <div className="adopter-grid">
                  {detail.adopters.map((a, i) => {
                    const inner = (
                      <>
                        <div className="adopter-name">{a.name}</div>
                        <div className="adopter-note">{lang === 'zh' ? a.zhNote : a.enNote}</div>
                      </>
                    );
                    return a.href ? (
                      <a key={i} href={a.href} target="_blank" rel="noopener noreferrer" className={`adopter-card${a.highlight ? ' is-highlight' : ''}`}>
                        {inner}
                      </a>
                    ) : (
                      <div key={i} className={`adopter-card${a.highlight ? ' is-highlight' : ''}`}>{inner}</div>
                    );
                  })}
                </div>
              </section>

              {/* 06 Cuberoot */}
              <section className="section" id="cuberoot">
                <header className="sec-head">
                  <span className="sec-num">06</span>
                  <h2 className="sec-title"><L zh="它在 cuberoot.me 上做什么" en="What it does on cuberoot.me" /></h2>
                  <p className="sec-desc">{t.role}</p>
                </header>
                <div className="stack-intro-prose stack-prose-quote">
                  {tr(detail.cuberoot)}
                </div>
              </section>

              {/* 07 Outlook */}
              <section className="section" id="outlook">
                <header className="sec-head">
                  <span className="sec-num">07</span>
                  <h2 className="sec-title">{t.outlookTitle}</h2>
                  <p className="sec-desc">{t.outlookDesc}</p>
                </header>
                <div className="future-grid">
                  {detail.outlook.map((card, i) => (
                    <article className={`future-card${card.hot ? ' hot' : ''}${card.big ? ' big' : ''}`} key={i}>
                      <div className="future-tag">{card.tag}</div>
                      <h3 className="future-title">{card[lang].title}</h3>
                      <div className="future-body">{card[lang].body}</div>
                    </article>
                  ))}
                </div>
              </section>

              {detail.links.length > 0 && (
                <section className="section stack-links-section">
                  <header className="sec-head">
                    <span className="sec-num">08</span>
                    <h2 className="sec-title"><L zh="链接" en="Links" /></h2>
                  </header>
                  <ul className="stack-links-list">
                    {detail.links.map((l) => (
                      <li key={l.href}>
                        <a href={l.href} target="_blank" rel="noopener noreferrer">
                          <span>{l.label}</span>
                          <ArrowUpRight size={14} aria-hidden="true" />
                          <span className="stack-link-host">{(() => {
                            try { return new URL(l.href).host; } catch { return ''; }
                          })()}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          ) : (
            <p className="stack-loading" role="status"><L zh="正在加载正文…" en="Loading article…" /></p>
          )}
        </main>

        <nav className="stack-pager dev-width" aria-label={tr({ zh: '相邻文章', en: 'Adjacent articles' })}>
          {prev ? (
            <Link href={`${base}/${prev.slug}`} className="stack-pager-link prev">
              <span className="stack-pager-dir"><ArrowLeft size={14} aria-hidden="true" /><L zh="上一篇" en="Previous" /></span>
              <span className="stack-pager-name">{prev.name}</span>
            </Link>
          ) : <span />}
          {next ? (
            <Link href={`${base}/${next.slug}`} className="stack-pager-link next">
              <span className="stack-pager-dir"><L zh="下一篇" en="Next" /><ArrowRight size={14} aria-hidden="true" /></span>
              <span className="stack-pager-name">{next.name}</span>
            </Link>
          ) : <span />}
        </nav>

        <footer className="stack-foot dev-width">
          <Link href={base}>{base}</Link>
          <span>·</span>
          <Link href="/dev">/dev</Link>
          <span>·</span>
          <Link href="/">CubeRoot</Link>
        </footer>
      </div>
    </LangCtx.Provider>
  );
}
