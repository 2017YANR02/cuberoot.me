'use client';

import { ArrowRight } from '@app-foundation/icons/lucide';
import { VisualCube } from '@/components/VisualCube';
import { REG_ARTICLES } from '@/app/[lang]/regulation/_data/articles';
import { tr } from '@/i18n/tr';
import type { BentoSectionId } from '@/lib/landing-bento';

const FEATURED_REG_NUMS = ['A', '4', '10'] as const;
const FEATURED_REG_ARTICLES = FEATURED_REG_NUMS.map((num) =>
  REG_ARTICLES.find((article) => article.num === num),
).filter((article): article is NonNullable<typeof article> => Boolean(article));

const MOSAIC_CELLS: readonly (string | null)[] = [
  null, 'b', 'b', 'o', 'y', null, 'g', 'g', 'y', 'r', null, 'b', null,
  'b', 'r', 'r', 'y', 'o', 'g', 'y', null, 'o', 'r', 'b', 'y', 'g',
  null, 'o', 'y', 'r', 'b', 'b', null, 'o', 'g', null, 'y', 'o', null,
];

const LETTERING_C: readonly [number, number][] = [
  [0, 0], [1, 0], [2, 0],
  [0, 1],
  [0, 2],
  [0, 3], [1, 3], [2, 3],
];

const LETTERING_R: readonly [number, number][] = [
  [0, 0], [1, 0], [2, 0],
  [0, 1], [2, 1],
  [0, 2], [1, 2],
  [0, 3], [2, 3],
];

const CALENDAR_HIGHLIGHTS = new Set([5, 6, 12, 13, 19, 20, 26]);
const CALENDAR_WEEKDAYS = [
  { zh: '一', en: 'M' },
  { zh: '二', en: 'T' },
  { zh: '三', en: 'W' },
  { zh: '四', en: 'T' },
  { zh: '五', en: 'F' },
  { zh: '六', en: 'S' },
  { zh: '日', en: 'S' },
] as const;

export function LandingBentoVisual({ cardId, sectionId }: { cardId: string; sectionId: BentoSectionId }) {
  const inner = renderVisualInner(cardId, sectionId);
  return inner ? <div className="landing-bento-visual">{inner}</div> : null;
}

function renderVisualInner(cardId: string, sectionId: BentoSectionId) {
  switch (cardId) {
    // ── Train ──
    case 'alg-training':
      return (
        <div className="landing-bento-hero-bottom">
          <div className="landing-bento-caption-stack">
            <div className="landing-bento-alg mono">
              <strong>{"R U R' U'"}</strong>{" R' F R F'"}
            </div>
            <div className="landing-bento-meta">
              {tr({ zh: 'OLL 33 常见 T 型', en: 'OLL 33 T-shape' })}
            </div>
          </div>
          <div className="landing-bento-cube">
            <VisualCube view="oll" algorithm={"R U R' U' R' F R F'"} hideGreySides size={88} local loading="lazy" alt="" />
          </div>
        </div>
      );

    case 'cross-training':
      return (
        <div className="landing-bento-cube">
          <VisualCube setup="x2" view="iso" mask="cross" size={64} local loading="lazy" alt="" />
        </div>
      );

    case 'comp-sim':
      return (
        <svg className="landing-bento-svg landing-bento-svg--bars" viewBox="0 0 180 28" fill="none" aria-hidden="true">
          <rect x="0" y="10" width="28" height="16" rx="4" className="bento-fill-muted" />
          <rect x="36" y="4" width="28" height="22" rx="4" className="bento-fill-accent" />
          <rect x="72" y="8" width="28" height="18" rx="4" className="bento-fill-muted" />
          <rect x="108" y="13" width="28" height="13" rx="4" className="bento-fill-muted" />
          <rect x="144" y="7" width="28" height="19" rx="4" className="bento-fill-muted" />
        </svg>
      );

    case 'recognize':
      return (
        <div className="landing-bento-cube">
          <VisualCube view="pll-iso" algorithm={"R U R' U' R' F R2 U' R' U' R U R' F'"} size={56} local loading="lazy" alt="" />
        </div>
      );

    case 'predict':
      return (
        <svg className="landing-bento-svg" width="92" height="42" viewBox="0 0 92 42" fill="none" aria-hidden="true">
          <rect x="3" y="9" width="24" height="24" rx="5.5" className="bento-fill-muted bento-stroke-muted" strokeWidth="1.3" />
          <rect x="9" y="15" width="6" height="6" rx="1.5" className="bento-fill-accent" />
          <path d="M34 21h22m-5-5 5 5-5 5" className="bento-stroke-accent" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="65" y="9" width="24" height="24" rx="5.5" className="bento-fill-accent-soft bento-stroke-accent-mid" strokeWidth="1.3" />
          <rect x="77" y="21" width="6" height="6" rx="1.5" className="bento-fill-accent" />
        </svg>
      );

    case 'lsll-training':
      return (
        <div className="landing-bento-cube">
          <VisualCube view="f2l" algorithm={"R U' R'"} size={56} local loading="lazy" alt="" />
        </div>
      );

    case 'time-attack':
      return (
        <div className="landing-bento-stat-right mono" aria-hidden="true">
          <div className="landing-bento-stat-num">
            21 <span className="landing-bento-stat-unit">PLL</span>
          </div>
          <div className="landing-bento-segments">
            <span className="is-strong" />
            <span className="is-mid" />
            <span className="is-soft" />
            <span />
          </div>
        </div>
      );

    case 'roux-training':
      return (
        <div className="landing-bento-cube">
          <VisualCube view="iso" mask="f2b" size={56} local loading="lazy" alt="" />
        </div>
      );

    case 'bld-training':
      return (
        <svg className="landing-bento-svg" width="84" height="40" viewBox="0 0 84 40" fill="none" aria-hidden="true">
          <circle cx="14" cy="28" r="4.5" className="bento-fill-accent" />
          <circle cx="44" cy="9" r="4.5" className="bento-fill-accent-mid" />
          <circle cx="72" cy="28" r="4.5" className="bento-fill-accent-soft" />
          <path d="M19 25 39 12M49 12 67 25M65 29H21" className="bento-stroke-accent" strokeWidth="1.35" strokeLinecap="round" strokeDasharray="3 3" />
        </svg>
      );

    case 'memo':
      return (
        <div className="landing-bento-pairs mono" aria-hidden="true">
          <span className="is-hi">AB</span>
          <span className="is-mid">CD</span>
          <span className="is-dim">EF</span>
        </div>
      );

    // ── Comp ──
    case 'competitions':
      return (
        <div className="landing-bento-calendar" aria-hidden="true">
          <div className="landing-bento-calendar-head">
            {CALENDAR_WEEKDAYS.map((day, index) => (
              <span key={index}>{tr(day)}</span>
            ))}
          </div>
          <div className="landing-bento-calendar-grid">
            {Array.from({ length: 28 }, (_, index) => (
              <span
                key={index}
                className={CALENDAR_HIGHLIGHTS.has(index) ? 'landing-bento-calendar-day is-mark' : 'landing-bento-calendar-day'}
              />
            ))}
          </div>
        </div>
      );

    case 'wca-results':
      return (
        <div className="landing-bento-ranks mono" aria-hidden="true">
          <div className="landing-bento-rank-row">
            <span className="landing-bento-rank-tag is-wr">WR</span>
            <span className="landing-bento-rank-bar is-wr" />
          </div>
          <div className="landing-bento-rank-row">
            <span className="landing-bento-rank-tag is-cr">CR</span>
            <span className="landing-bento-rank-bar is-cr" />
          </div>
          <div className="landing-bento-rank-row">
            <span className="landing-bento-rank-tag is-nr">NR</span>
            <span className="landing-bento-rank-bar is-nr" />
          </div>
        </div>
      );

    case 'wca-stats':
      return (
        <svg className="landing-bento-svg" width="124" height="48" viewBox="0 0 124 48" fill="none" aria-hidden="true">
          <rect x="2" y="30" width="14" height="16" rx="3.5" className="bento-fill-muted" />
          <rect x="22" y="23" width="14" height="23" rx="3.5" className="bento-fill-muted" />
          <rect x="42" y="27" width="14" height="19" rx="3.5" className="bento-fill-muted" />
          <rect x="62" y="16" width="14" height="30" rx="3.5" className="bento-fill-accent-soft" />
          <rect x="82" y="10" width="14" height="36" rx="3.5" className="bento-fill-accent-mid" />
          <rect x="102" y="2" width="14" height="44" rx="3.5" className="bento-fill-accent" />
        </svg>
      );

    case 'online-competitions':
      return (
        <svg className="landing-bento-svg" width="104" height="28" viewBox="0 0 104 28" fill="none" aria-hidden="true">
          <path d="M2 7h22v14H2M24 14h22M46 7h22v14H46M68 14h30" className="bento-stroke-muted" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="98" cy="14" r="3.5" className="bento-fill-accent" />
        </svg>
      );

    case 'contests':
      return (
        <div className="landing-bento-podium" aria-hidden="true">
          <span className="is-2" />
          <span className="is-1" />
          <span className="is-3" />
        </div>
      );

    case 'wb':
      return (
        <div className="landing-bento-inline-stat mono" aria-hidden="true">
          <span className="landing-bento-wb-code">WB</span>
          <span className="landing-bento-meta">
            {tr({ zh: '单次 / Ao5 / Ao12', en: 'Single / Ao5 / Ao12' })}
          </span>
        </div>
      );

    case 'prediction':
      return (
        <svg className="landing-bento-svg" width="108" height="42" viewBox="0 0 108 42" fill="none" aria-hidden="true">
          <path d="M4 8 C 20 10, 32 21, 56 26" className="bento-stroke-ink" strokeWidth="1.75" strokeLinecap="round" />
          <path d="M56 26 C 74 30, 88 33, 104 35" className="bento-stroke-accent" strokeWidth="1.75" strokeLinecap="round" strokeDasharray="3.5 3.5" />
          <circle cx="56" cy="26" r="3" className="bento-fill-accent" />
        </svg>
      );

    case 'calc':
      if (sectionId === 'tool') {
        return (
          <svg className="landing-bento-svg landing-bento-svg--wide" viewBox="0 0 160 36" fill="none" aria-hidden="true">
            <path d="M4 28 C 36 22, 68 25, 102 14 C 122 8, 140 10, 156 6" className="bento-stroke-accent" strokeWidth="1.75" strokeLinecap="round" />
            <path d="M4 32 C 42 29, 76 20, 114 22 C 134 23, 146 16, 156 14" className="bento-stroke-muted" strokeWidth="1.45" strokeLinecap="round" />
          </svg>
        );
      }
      return (
        <div className="landing-bento-ao5 mono" aria-hidden="true">
          <span className="is-drop">(7.42)</span>
          <span>7.85</span>
          <span>7.61</span>
          <span className="is-arrow">→</span>
          <span className="is-res">7.79</span>
        </div>
      );

    // ── Tool ──
    case 'frame-count':
      return (
        <div className="landing-bento-scrubber" aria-hidden="true">
          <div className="landing-bento-scrubber-meta mono">
            <span>60 fps</span>
            <span className="is-time">00:07.84</span>
          </div>
          <svg className="landing-bento-svg landing-bento-svg--wide" viewBox="0 0 320 24" fill="none">
            <rect x="0" y="8" width="320" height="8" rx="4" className="bento-fill-muted" />
            <rect x="40" y="8" width="152" height="8" rx="4" className="bento-fill-accent-soft" />
            <line x1="192" y1="2" x2="192" y2="22" className="bento-stroke-accent" strokeWidth="2" strokeLinecap="round" />
            <circle cx="40" cy="12" r="3" className="bento-fill-accent" />
            <circle cx="118" cy="12" r="2.5" className="bento-fill-accent-mid" />
          </svg>
        </div>
      );

    case 'puzzle-solver':
      return (
        <div className="landing-bento-hero-bottom">
          <div className="landing-bento-caption-stack mono">
            <div className="landing-bento-accent-label">{tr({ zh: '最优求解', en: 'Optimal' })}</div>
            <div className="landing-bento-meta">{"D R2 F' U2 B"}</div>
          </div>
          <div className="landing-bento-cube">
            <VisualCube view="iso" setup={"D R2 F' U2 B"} size={52} local loading="lazy" alt="" />
          </div>
        </div>
      );

    case 'space':
      return (
        <svg className="landing-bento-svg" width="52" height="48" viewBox="0 0 52 48" fill="none" aria-hidden="true">
          <path d="M26 5 44 15v18L26 43 8 33V15Z" className="bento-fill-accent-soft bento-stroke-accent-mid" strokeWidth="1.4" />
          <path d="M26 5v19m0 0 18-9M26 24 8 15" className="bento-stroke-accent" strokeWidth="1.25" strokeOpacity="0.6" />
        </svg>
      );

    case 'mosaic':
      return (
        <svg className="landing-bento-svg landing-bento-svg--mosaic" viewBox="0 0 182 42" preserveAspectRatio="xMinYMid meet" fill="none" aria-hidden="true">
          {MOSAIC_CELLS.map((tone, index) => {
            const col = index % 13;
            const row = Math.floor(index / 13);
            return (
              <rect
                key={index}
                x={col * 14}
                y={row * 14 + 1}
                width="11"
                height="11"
                rx="2.2"
                className={tone ? `bento-tile-${tone}` : 'bento-fill-muted'}
              />
            );
          })}
        </svg>
      );

    case 'lettering':
      return (
        <svg className="landing-bento-svg" width="84" height="36" viewBox="0 0 84 36" fill="none" aria-hidden="true">
          {LETTERING_C.map(([x, y], index) => (
            <rect key={`c-${index}`} x={x * 9 + 2} y={y * 9 + 1} width="7" height="7" rx="1.6" className="bento-fill-accent" />
          ))}
          {LETTERING_R.map(([x, y], index) => (
            <rect key={`r-${index}`} x={x * 9 + 38} y={y * 9 + 1} width="7" height="7" rx="1.6" className="bento-fill-ink-soft" />
          ))}
        </svg>
      );

    case 'pattern':
      return (
        <div className="landing-bento-cube">
          <VisualCube view="iso" setup="M2 E2 S2" size={56} local loading="lazy" alt="" />
        </div>
      );

    case 'draw':
      return (
        <svg className="landing-bento-svg" width="46" height="34" viewBox="0 0 46 34" fill="none" aria-hidden="true">
          <path
            d="M4 11a4 4 0 0 1 0 12v3.5A2.5 2.5 0 0 0 6.5 29h33a2.5 2.5 0 0 0 2.5-2.5V23a4 4 0 0 1 0-12V7.5A2.5 2.5 0 0 0 39.5 5h-33A2.5 2.5 0 0 0 4 7.5Z"
            className="bento-fill-accent-soft bento-stroke-accent-mid"
            strokeWidth="1.3"
          />
          <line x1="29" y1="8" x2="29" y2="26" className="bento-stroke-accent-mid" strokeDasharray="2.5 2.5" />
        </svg>
      );

    // ── Learn ──
    case 'regulation':
      return (
        <div className="landing-bento-list" aria-hidden="true">
          {FEATURED_REG_ARTICLES.map((article) => (
            <div key={article.slug} className="landing-bento-list-row">
              <span className="landing-bento-list-code mono">Article {article.num}</span>
              <span className="landing-bento-list-text">{tr(article.title)}</span>
            </div>
          ))}
        </div>
      );

    case 'cube-history':
      return (
        <svg className="landing-bento-svg" width="204" height="44" viewBox="0 0 204 44" fill="none" aria-hidden="true">
          <line x1="16" y1="16" x2="188" y2="16" className="bento-stroke-muted" strokeWidth="1.5" />
          <line x1="16" y1="16" x2="146" y2="16" className="bento-stroke-accent" strokeWidth="1.75" />
          <circle cx="16" cy="16" r="3.8" className="bento-node-open" strokeWidth="1.7" />
          <circle cx="74" cy="16" r="3.8" className="bento-node-open" strokeWidth="1.7" />
          <circle cx="132" cy="16" r="3.8" className="bento-node-open" strokeWidth="1.7" />
          <circle cx="188" cy="16" r="4.2" className="bento-fill-accent" />
          <text x="16" y="36" textAnchor="middle" className="bento-svg-label mono">1974</text>
          <text x="74" y="36" textAnchor="middle" className="bento-svg-label mono">1982</text>
          <text x="132" y="36" textAnchor="middle" className="bento-svg-label mono">2016</text>
          <text x="186" y="36" textAnchor="middle" className="bento-svg-label is-accent mono">2026</text>
        </svg>
      );

    case 'math-hub':
      return (
        <div className="landing-bento-stat-right mono" aria-hidden="true">
          <div className="landing-bento-big-num">20</div>
          <div className="landing-bento-meta">HTM</div>
        </div>
      );

    case 'notation':
      return (
        <div className="landing-bento-alg landing-bento-alg--lg mono" aria-hidden="true">
          <strong>{"R U R' U'"}</strong>
        </div>
      );

    case 'wiki':
      return <span className="landing-bento-glyph mono" aria-hidden="true">A–Z</span>;

    case 'quiz':
      return <span className="landing-bento-glyph is-accent mono" aria-hidden="true">Q&amp;A</span>;

    case 'teachers':
      return <ArrowRight className="landing-bento-chevron" size={18} strokeWidth={1.75} aria-hidden="true" />;

    // ── Community ──
    case 'dev':
      return (
        <div className="landing-bento-commits" aria-hidden="true">
          <span />
          <span className="is-soft" />
          <span className="is-mid" />
          <span className="is-strong" />
          <span className="is-mid" />
          <span />
        </div>
      );

    case 'music':
      return (
        <svg className="landing-bento-svg" width="56" height="22" viewBox="0 0 56 22" fill="none" aria-hidden="true">
          <rect x="2" y="10" width="4" height="10" rx="2" className="bento-fill-muted" />
          <rect x="11" y="4" width="4" height="16" rx="2" className="bento-fill-accent-mid" />
          <rect x="20" y="7" width="4" height="13" rx="2" className="bento-fill-accent" />
          <rect x="29" y="2" width="4" height="18" rx="2" className="bento-fill-accent-mid" />
          <rect x="38" y="6" width="4" height="14" rx="2" className="bento-fill-muted" />
          <rect x="47" y="11" width="4" height="9" rx="2" className="bento-fill-muted" />
        </svg>
      );

    case 'blog':
      return (
        <svg className="landing-bento-svg" width="54" height="22" viewBox="0 0 54 22" fill="none" aria-hidden="true">
          <rect x="0" y="2" width="38" height="3" rx="1.5" className="bento-fill-ink-soft" />
          <rect x="0" y="9" width="54" height="3" rx="1.5" className="bento-fill-muted" />
          <rect x="0" y="16" width="44" height="3" rx="1.5" className="bento-fill-muted" />
        </svg>
      );

    default:
      return null;
  }
}
