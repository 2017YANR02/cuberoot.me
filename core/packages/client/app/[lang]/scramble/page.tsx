'use client';

/**
 * /scramble — 打乱工具入口。
 * 生成和求解为主要入口；花式与跨项目批量求解次之，其余专项工具使用紧凑卡片。
 * 桌面分为两张主卡、两张中卡和四张专业工具卡；窄屏按同一顺序排列为两列。
 */
import Link from '@/components/AppLink';
import PageHeading from '@/components/PageHeading';
import RecentScrambles from '@/components/RecentScrambles';
import { useT } from "@/hooks/useT";
import { tr, useLang } from '@/i18n/tr';
import { Suspense } from 'react';
import { ArrowUpRight } from 'lucide-react';
import './scramble-recent.css';

interface Card {
  to: string;
  area: string;
  size: 'primary' | 'secondary' | 'compact';
  zh: { title: string };
  en: { title: string };
}

const CARDS: Card[] = [
  { to: '/scramble/gen', area: 'generate', size: 'primary', zh: { title: '生成' }, en: { title: 'Generate' } },
  { to: '/scramble/solver', area: 'solve', size: 'primary', zh: { title: '求解' }, en: { title: 'Solve' } },
  { to: '/scramble/pattern', area: 'pattern', size: 'secondary', zh: { title: '花式' }, en: { title: 'Pattern' } },
  { to: '/scramble/batch-solver', area: 'batch', size: 'secondary', zh: { title: '批量求解' }, en: { title: 'Batch Solver' } },
  { to: '/scramble/symmetry', area: 'symmetry', size: 'compact', zh: { title: '对称型' }, en: { title: 'Symmetry' } },
  { to: '/scramble/hardest', area: 'hardest', size: 'compact', zh: { title: '极难打乱' }, en: { title: 'Hard Scrambles' } },
  { to: '/scramble/mcc', area: 'mcc', size: 'compact', zh: { title: 'MCC' }, en: { title: 'MCC' } },
  { to: '/scramble/sub-solver', area: 'subsolver', size: 'compact', zh: { title: '子群求解' }, en: { title: 'Subsolver' } },
];

export default function ScrambleHubPage() {
  const t = useT();
  const lang = useLang();

  return (
    <div className="scramble-hub-page">
      <style>{INLINE_CSS}</style>
      <header className="scramble-hub-header">
        <PageHeading>{t('打乱', 'Scramble')}</PageHeading>
      </header>
      <div className="scramble-hub-grid">
        {CARDS.map((c) => (
          <Link
            key={c.to}
            href={c.to}
            prefetch={false}
            className={`scramble-hub-card scramble-hub-card--${c.size} scramble-hub-card--${c.area}`}
            data-site-surface="panel"
            style={{ gridArea: c.area }}
          >
            <span className="scramble-hub-card-heading">
              <span className="scramble-hub-card-title">{tr(c).title}</span>
              <ArrowUpRight className="scramble-hub-card-arrow" size={17} aria-hidden="true" />
            </span>
            <span className="scramble-hub-art" aria-hidden="true">
              {c.area !== 'mcc' && (
                <span
                  className="scramble-hub-art-image"
                  style={{ backgroundImage: `url("/scramble-card-art/${c.area === 'solve' || c.area === 'subsolver' ? 'solver-cube' : c.area}.svg")` }}
                />
              )}
              {c.area === 'generate' && (
                <span className="scramble-hub-art-formula">
                  {"F B2 R B' U2 R B' U B' R2 U2 D2 F' R2 D2 F U2 B' D2 F' U"}
                </span>
              )}
              {c.area === 'hardest' && <span className="scramble-hub-art-note">H* 20</span>}
              {c.area === 'subsolver' && <span className="scramble-hub-art-note">U / R / F</span>}
              {c.area === 'mcc' && (
                <span className="scramble-hub-mcc-rows">
                  <span><b>R R' L L'</b><b>0.8</b></span>
                  <span><b>R2 L2</b><b>1.32</b></span>
                  <span><b>U U'</b><b>1</b></span>
                </span>
              )}
            </span>
          </Link>
        ))}
      </div>
      <section id="recent-scrambles" className="scramble-hub-recent" aria-labelledby="recent-scrambles-heading">
        <h2 id="recent-scrambles-heading">{t('近期打乱', 'Recent scrambles')}</h2>
        <Suspense fallback={null}>
          <RecentScrambles lang={lang} standalone />
        </Suspense>
      </section>
    </div>
  );
}

const INLINE_CSS = `
.scramble-hub-page {
  max-width: 1120px;
  margin: 0 auto;
  padding: 1.5rem 1rem 3rem;
  color: var(--foreground);
}
.scramble-hub-page .scramble-hub-header {
  margin-bottom: 1.5rem;
}
.scramble-hub-page .scramble-hub-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-template-areas:
    "generate generate solve solve"
    "pattern pattern batch batch"
    "symmetry hardest mcc subsolver";
  gap: 0.75rem;
}
.scramble-hub-page .scramble-hub-card {
  display: flex;
  position: relative;
  align-items: center;
  gap: 1rem;
  min-width: 0;
  min-height: 10rem;
  padding: 1.25rem;
  border: 1px solid var(--border-default);
  border-radius: 12px;
  color: var(--foreground);
  text-decoration: none;
}
.scramble-hub-page .scramble-hub-card-heading {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}
.scramble-hub-page .scramble-hub-card-arrow {
  flex: none;
  color: var(--muted-foreground);
  transition: transform 160ms ease, color 160ms ease;
}
.scramble-hub-page .scramble-hub-card:hover .scramble-hub-card-arrow,
.scramble-hub-page .scramble-hub-card:focus-visible .scramble-hub-card-arrow {
  color: var(--accent);
  transform: translate(2px, -2px);
}
.scramble-hub-page .scramble-hub-card--compact {
  flex-direction: column-reverse;
  align-items: stretch;
  justify-content: space-between;
  min-height: 10rem;
}
.scramble-hub-page .scramble-hub-card--compact .scramble-hub-card-heading {
  justify-content: space-between;
}
/* Keep artwork in a consistent region without overlapping the label. */
.scramble-hub-page .scramble-hub-art {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  height: 5.75rem;
  min-width: 0;
  flex: 1;
  pointer-events: none;
  user-select: none;
}
.scramble-hub-page .scramble-hub-art-image {
  flex: 1;
  width: 100%;
  min-height: 0;
  background-repeat: no-repeat;
  background-position: center;
  background-size: contain;
  opacity: 0.9;
}
.scramble-hub-page .scramble-hub-card--primary .scramble-hub-art {
  height: 8rem;
}
.scramble-hub-page .scramble-hub-card--secondary .scramble-hub-art {
  height: 6.5rem;
}
.scramble-hub-page .scramble-hub-card--generate .scramble-hub-art-image {
  max-height: 7rem;
}
.scramble-hub-page .scramble-hub-card--batch .scramble-hub-art-image {
  max-height: 6rem;
}
.scramble-hub-page .scramble-hub-card--symmetry .scramble-hub-art-image {
  max-width: 12rem;
  max-height: 5.75rem;
}
.scramble-hub-page .scramble-hub-art-formula,
.scramble-hub-page .scramble-hub-art-note,
.scramble-hub-page .scramble-hub-mcc-rows {
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
  text-align: center;
}
.scramble-hub-page .scramble-hub-art-formula {
  max-width: 100%;
  font-size: 0.75rem;
}
.scramble-hub-page .scramble-hub-art-note {
  font-size: 0.8125rem;
}
.scramble-hub-page .scramble-hub-mcc-rows {
  display: grid;
  width: min(100%, 13rem);
  gap: 0.125rem;
  font-size: 0.6875rem;
  text-align: left;
}
.scramble-hub-page .scramble-hub-mcc-rows span {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.75rem;
}
.scramble-hub-page .scramble-hub-mcc-rows b {
  font: inherit;
  font-weight: 400;
  white-space: nowrap;
}
.scramble-hub-page .scramble-hub-card:hover,
.scramble-hub-page .scramble-hub-card:focus-visible {
  border-color: var(--accent);
}
.scramble-hub-page .scramble-hub-card:hover .scramble-hub-card-title,
.scramble-hub-page .scramble-hub-card:focus-visible .scramble-hub-card-title {
  color: var(--accent);
}
.scramble-hub-page .scramble-hub-card:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 3px;
}
.scramble-hub-page .scramble-hub-card:active {
  transform: translateY(1px);
}
.scramble-hub-page .scramble-hub-card-title {
  font-size: 1rem;
  font-weight: 500;
  line-height: 1.3;
  overflow-wrap: anywhere;
}
.scramble-hub-page .scramble-hub-card--primary .scramble-hub-card-title {
  font-size: 1.25rem;
}
.scramble-hub-page .scramble-hub-card--secondary .scramble-hub-card-title {
  font-size: 1.125rem;
}
@media (max-width: 720px) {
  .scramble-hub-page .scramble-hub-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: none;
    grid-template-areas: none;
  }
  .scramble-hub-page .scramble-hub-card { grid-area: auto !important; }
  .scramble-hub-page .scramble-hub-card { flex-direction: column-reverse; align-items: stretch; justify-content: space-between; min-height: 10rem; }
  .scramble-hub-page .scramble-hub-card-heading { justify-content: space-between; }
  .scramble-hub-page .scramble-hub-card--primary .scramble-hub-art,
  .scramble-hub-page .scramble-hub-card--secondary .scramble-hub-art { height: 6rem; }
  .scramble-hub-page .scramble-hub-art-formula { display: none; }
}
@media (max-width: 480px) {
  .scramble-hub-page { padding: 1rem 0.75rem 2rem; }
  .scramble-hub-page .scramble-hub-card { padding: 1rem; }
  .scramble-hub-page .scramble-hub-card--primary .scramble-hub-card-title { font-size: 1.125rem; }
  .scramble-hub-page .scramble-hub-card--secondary .scramble-hub-card-title { font-size: 1rem; }
}
`;
