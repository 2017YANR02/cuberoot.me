'use client';

import { useEffect, useState } from 'react';
import { COLORS, SIZE } from '@cuberoot/puzzle-render-core/engine/define';
import { FM_FIXED_COLOR, FM_ORIENTED } from '@cuberoot/puzzle-render-core/support/sticker-mask';
import { mirrorTables, MIRROR_DEFAULT_COLOR } from '@/components/puzzle-models/mirror/mirrorGeometry';
import { MIRROR_TARGETS } from '@/app/[lang]/predict/_lib/mirror';
import { Axis } from '@cuberoot/visualcube';
import { ArrowRight, Check, Crown, Feather, Trophy } from '@app-foundation/icons/lucide';
import { getMonthWeeks } from '@/components/MonthGrid';
import { LandingBentoRecords } from './LandingBentoRecords';
import { loadLandingComps } from '@/lib/comp-search';
import { toIsoDate } from '@/lib/wca-date';
import { MILESTONES } from '@/app/[lang]/cube-history/_data/milestones';
import { LandingBentoCube as Cube } from './LandingBentoCube';
import { REG_ARTICLES } from '@/app/[lang]/regulation/_data/articles';
import { tr } from '@/i18n/tr';

const FEATURED_REG_ARTICLES = REG_ARTICLES.filter(({ num }) => ['3', '4', '10', 'A'].includes(num));
const OLL_START = "R U R' U'";
const OLL_END = "R' F R F'";
const OLL_33 = `${OLL_START} ${OLL_END}`;
const MILESTONE_LABELS: Record<string, { zh: string; en: string }> = {
  invention: { zh: '原型', en: 'Prototype' },
  magnet: { zh: '磁力', en: 'Magnets' },
  smart: { zh: '智能', en: 'Smart' },
  maglev: { zh: '磁悬浮', en: 'MagLev' },
};
const HISTORY = MILESTONES.filter(({ id }) => MILESTONE_LABELS[id]);

// D2 shifts the thick bottom layer around the off-centre core. Keep the
// thin layer intact so all five targets can be seen from this angle.
function MirrorPreview() {
  const model = mirrorTables(3);
  const [px, , pz] = model.pivot();
  const project = (x: number, y: number, z: number) =>
    `${48 + 16 * x - 9 * z},${46 + 4.5 * x - 16 * y + 8 * z}`;
  return (
    <span className="bento-cube">
      <svg viewBox="0 0 96 96" stroke={COLORS.Core} strokeWidth="1.6" strokeLinejoin="round"
        color={MIRROR_DEFAULT_COLOR} fill={FM_FIXED_COLOR[FM_ORIENTED]}>
        {[0, 1, 2].map(y => Array.from({ length: 9 }, (_, slot) => {
          const x = slot % 3, z = Math.floor(slot / 3);
          if (y === 1 && x < 2 && z < 2) return null;
          const home = y === 0 ? 2 - x + 9 * (2 - z) : x + 3 * y + 9 * z;
          const [cx, cy, cz] = model.center(home);
          const [w, h, d] = model.scale(home);
          const right = (y === 0 ? 2 * px - cx : cx) / SIZE + w / 2;
          const front = (y === 0 ? 2 * pz - cz : cz) / SIZE + d / 2;
          const top = cy / SIZE + h / 2;
          const point = (i: number, j: number, k: number) => project(right - i * w, top - j * h, front - k * d);
          const corner = point(0, 0, 0), left = point(1, 0, 0), back = point(0, 0, 1), down = point(0, 1, 0);
          return (
            <g key={home} data-target={MIRROR_TARGETS.cross.includes(home)}>
              {y !== 1 && <polygon fill={y === 0 ? COLORS.Core : undefined} points={[corner, left, point(1, 0, 1), back].join(' ')} />}
              {z === 2 && <polygon className="mirror-front" points={[corner, left, point(1, 1, 0), down].join(' ')} />}
              {x === 2 && <polygon className="mirror-right" points={[corner, back, point(0, 1, 1), down].join(' ')} />}
            </g>
          );
        }))}
      </svg>
    </span>
  );
}

function AlgorithmSteps() {
  // The inverse of the remaining moves gives the state at each pause.
  return (
    <div className="bento-steps">
      <span><Cube algorithm={OLL_33} size={120} />OLL 33</span>
      <ArrowRight />
      <span><Cube algorithm={OLL_END} size={120} motion={{ kind: 'leadIn', moves: OLL_START }} duration={900} />{OLL_START}</span>
      <ArrowRight />
      <span><Cube size={120} motion={{ kind: 'leadIn', moves: OLL_END }} duration={900} delay={970} />{OLL_END}</span>
    </div>
  );
}

function MonthPreview() {
  const [today, setToday] = useState<Date>();
  const [starts, setStarts] = useState<string[]>();
  useEffect(() => {
    let active = true;
    loadLandingComps().then(comps => {
      if (active) setStarts(comps.map(comp => comp.start_date));
    }).catch(() => { /* Keep the plain calendar when the competition index is unavailable. */ });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let timer: number;
    const refresh = () => {
      const now = new Date();
      setToday(now);
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = window.setTimeout(refresh, midnight.getTime() - now.getTime());
    };
    refresh();
    return () => window.clearTimeout(timer);
  }, []);

  if (!today) return null;
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const weeks = getMonthWeeks(year, month);
  const period = toIsoDate(today).slice(0, 7);
  const thisMonth = starts?.filter(date => date.startsWith(period));
  const openingDays = new Set(thisMonth);
  return (
    <div className="bento-month">
      <div className="bento-month-heading">
        {period}
        {thisMonth && <span>{tr({ zh: `${thisMonth.length} 场比赛开赛`, en: `${thisMonth.length} competition starts` })}</span>}
      </div>
      <div className="bento-days" aria-hidden="true">
        {Array.from(tr({ zh: '一二三四五六日', en: 'MTWTFSS' }), (day, i) => <b key={i}>{day}</b>)}
        {weeks.flatMap(week => week.days.map(day => (
          <span key={day.getTime()} data-outside={day.getMonth() !== month - 1} data-start={openingDays.has(toIsoDate(day))}>
            {day.toDateString() === today.toDateString() ? <strong>{day.getDate()}</strong> : day.getDate()}
          </span>
        )))}
      </div>
    </div>
  );
}

function FilmStrip() {
  const moves = OLL_33.split(' ');
  return (
    <div className="bento-film">
      <div className="bento-frames">
        {moves.map((move, i) => (
          <span key={i}><Cube algorithm={moves.slice(i + 1).join(' ')} size={60} />{move}</span>
        ))}
      </div>
      <div className="bento-ruler" />
      <div className="bento-film-labels">
        <span>{tr({ zh: '数帧计时', en: 'Frame timing' })}</span>
        <strong>{tr({ zh: '视频复盘', en: 'Video reconstruction' })} OLL 33</strong>
      </div>
    </div>
  );
}

// A sunset over two ridgelines. Each 3 × 3 tile makes up one cube of the mosaic.
const LANDSCAPE = [
  'bbbbbbbbbbbbbbbbbbbbbbbbbbb',
  'bbbbbssbbbbbbbbbbssbbbbbbbb',
  'bbssssssbbbbbbbbyyybbbbbsbb',
  'sssssssssssssssyyyyysssssss',
  'sssssisssssssssyyyyyssissss',
  'yyysiissyysyyyyyyyyyyiiisyy',
  'ooiiiiissiiiooooooosiiiiiii',
  'iiiiiissiiiiiiioosiiiiiiiii',
  'ddddiiiiiiiiiidddddddiiiiii',
  'iiiidddddddddbbbyyybbdddddd',
  'bbbbbiiiiibbbbyyybbbbbiiibb',
  'iiiiibbbbbbbbbbybbbbbbiiiii',
];

const LETTERS = [
  '01110000000010000000000011110000000000000000100',
  '10001000000010000000000010001000000000000000100',
  '10000010001010110001110010001001110001110011111',
  '10000010001011001010001011110010001010001000100',
  '10000010001010001011111010100010001010001000100',
  '10001010011011001010000010010010001010001000101',
  '01110001101010110001111010001001110001110000010',
];

function PixelArt({ mosaic = false }: { mosaic?: boolean }) {
  const rows = mosaic ? LANDSCAPE : LETTERS;
  const step = (n: number) => n * 5 + (mosaic ? Math.floor(n / 3) : 0);
  return (
    <svg className="bento-pixels" viewBox={`0 0 ${step(rows[0].length)} ${step(rows.length)}`}>
      {rows.map((row, y) => Array.from(row, (tone, x) => tone !== '0' && (
        <rect key={x} x={step(x)} y={step(y)} width="4.35" height="4.35" rx=".8"
          fill={mosaic ? `var(--pixel-${tone})` : x < 24 ? 'currentColor' : 'var(--foreground)'} />
      )))}
    </svg>
  );
}

function Tickets() {
  return (
    <svg viewBox="0 0 126 82" fill="none">
      {['rotate(9 76 34) translate(25 6)', 'rotate(-10 54 50) translate(9 21)'].map((transform, i) => (
        <g key={i} transform={transform}>
          <path d="M5 0H87Q92 0 92 5V17A7 7 0 0 0 92 31V43Q92 48 87 48H5Q0 48 0 43V31A7 7 0 0 0 0 17V5Q0 0 5 0Z"
            fill={i ? 'currentColor' : 'var(--bento-wash)'} stroke="currentColor" />
          <g stroke="var(--accent-foreground)">
            <path d="M63 2V46" strokeDasharray="3 3" />
            <path d="M71 12V36M75 12V36M82 12V36M16 10H53M16 38H53" />
            <path d="M78 12V36" strokeWidth="2.5" />
          </g>
          <path d="M34 13L37 20L45 21L39 26L41 34L34 30L27 34L29 26L23 21L31 20Z" fill="var(--accent-foreground)" />
        </g>
      ))}
    </svg>
  );
}

function communityArt(cardId: string) {
  switch (cardId) {
    case 'forum':
      return (
        <svg viewBox="0 0 148 86" fill="none" strokeLinejoin="round">
          <path d="M68 28H129Q143 28 143 42V56Q143 69 130 69H126V81L108 69H68Q55 69 55 56V42Q55 28 68 28Z"
            fill="var(--bento-wash)" stroke="currentColor" strokeWidth="1.5" />
          <path d="M101 43H129M101 53H119" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M20 5H79Q94 5 94 20V39Q94 54 79 54H43L22 68V54H20Q5 54 5 39V20Q5 5 20 5Z" fill="currentColor" />
          <text x="18" y="35" fontWeight="600" fontSize="16" fill="var(--accent-foreground)">R U R'</text>
        </svg>
      );
    case 'dev':
      return (
        <svg viewBox="0 0 148 80" fill="none" strokeWidth="2.5">
          <path d="M8 57H140" stroke="var(--muted-foreground)" />
          <path d="M29 57C52 57 32 21 60 21H86C114 21 96 57 120 57" stroke="currentColor" />
          {[10, 29, 75, 120, 139].map(x => <circle key={x} cx={x} cy="57" r="5" fill="var(--card)" stroke="var(--muted-foreground)" />)}
          {[60, 86].map(x => <circle key={x} cx={x} cy="21" r="6" fill="currentColor" />)}
        </svg>
      );
    case 'site':
      return (
        <svg viewBox="0 0 106 90" fill="none" stroke="currentColor" strokeWidth="1.5">
          <g transform="rotate(19 53 45)">
            <circle cx="53" cy="45" r="37" fill="var(--bento-wash)" />
            <ellipse cx="53" cy="45" rx="17" ry="37" />
            <path d="M16 45H90M23 24Q53 36 83 24M23 66Q53 54 83 66M53 8V82" />
          </g>
          <path d="M24 25C-36 91 88 71 102 21" stroke="var(--foreground)" strokeDasharray="4 3" />
          <path d="M76 48L103 41L89 65L87 53Z" fill="var(--foreground)" stroke="var(--foreground)" />
        </svg>
      );
    case 'feedback':
      return (
        <svg viewBox="0 0 98 82" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="2">
          <path d="M8 36L90 5L62 76L44 51L27 66L29 45Z" fill="var(--bento-wash)" />
          <path d="M29 45L90 5L44 51L27 66Z" fill="currentColor" />
          <path d="M9 74Q8 54 22 52" strokeDasharray="3 4" />
        </svg>
      );
    case 'music':
      return (
        <svg viewBox="0 0 165 68" fill="none">
          <circle cx="34" cy="34" r="32" fill="var(--foreground)" />
          {[16, 20, 24, 28].map(r => <circle key={r} cx="34" cy="34" r={r} stroke="var(--background)" opacity=".24" />)}
          <circle cx="34" cy="34" r="11" fill="currentColor" />
          <circle cx="34" cy="34" r="3" fill="var(--card)" />
          {[4, 10, 18, 11, 22, 16, 8, 4, 11, 15, 9, 18, 25, 15, 6, 9, 4].map((h, i) =>
            <path key={i} d={`M${80 + i * 5} ${34 - h}v${h * 2}`} stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />)}
        </svg>
      );
    case 'blog':
      return (
        <svg viewBox="0 0 134 70" fill="none" stroke="currentColor">
          <path d="M4 19H62M4 32H78M4 45H50M4 58H68" stroke="var(--bento-rule)" strokeWidth="2" />
          <path d="M12 54Q46 39 42 50T62 50T81 51" strokeWidth="2" />
          <Feather x="75" y="3" width="54" height="54" fill="var(--bento-wash)" strokeWidth="1.2" />
        </svg>
      );
    default:
      return null;
  }
}

function renderVisual(cardId: string) {
  switch (cardId) {
    case 'alg-training':
      return <AlgorithmSteps />;
    case 'cross-training':
      return <Cube setup="x2" mask="cross" motion={{ kind: 'apply', moves: "R' R", returnsToStart: true }} duration={840} />;
    case 'recognize':
      return <Cube view="pll-iso" motion={{ kind: 'orbit', yaw: 82, tilt: 10 }} duration={680} algorithm="R U R' U' R' F R2 U' R' U' R U R' F'" />;
    case 'predict':
      return <Cube setup="R U R'" outlinedFacelets={[8, 9, 20]} motion={{ kind: 'apply', moves: "U F R'" }} duration={1100} />;
    case 'f2l-orientation':
      return <Cube setup="x2 R U R'" outlinedFacelets={[7, 19]} motion={{ kind: 'apply', moves: "y y'", returnsToStart: true }} duration={920} />;
    case 'lsll-training':
      return <Cube view="f2l" algorithm="R U' R'" motion={{ kind: 'solve' }} duration={880} />;
    case 'mirror-cross':
      return <MirrorPreview />;
    case 'roux-training':
      return (
        <Cube mask="cmll" algorithm="R U R' U R U2 R'" stickerMaskColor="var(--muted-foreground)"
          viewportRotations={[[Axis.Y, 22], [Axis.X, -27]]} motion={{ kind: 'roux' }} />
      );
    case 'time-attack':
      return (
        <svg viewBox="0 0 96 96" fill="none">
          {Array.from({ length: 21 }, (_, i) => (
            <path key={i} transform={`rotate(${i * 360 / 21} 48 48)`} d="M48 6V14" strokeWidth="5"
              strokeLinecap="round" stroke="currentColor" />
          ))}
          <text x="48" y="51" textAnchor="middle" fontWeight="600" fontSize="27" fill="var(--foreground)">21</text>
          <text x="48" y="65" textAnchor="middle" fontSize="12" fill="var(--muted-foreground)">PLL</text>
        </svg>
      );
    case 'bld-training':
      return <span className="bento-commutator">[<b>R U R'</b>, D]</span>;
    case 'memo':
      return <div className="bento-pairs"><span>AB</span><span>CD</span><span>EF</span></div>;

    case 'competitions':
      return <MonthPreview />;
    case 'online-competitions':
      return (
        <svg viewBox="0 0 152 84" fill="none" stroke="currentColor" strokeWidth="2">
          {[0, 1].map(i => (
            <g key={i} transform={i ? 'translate(152 0) scale(-1 1)' : undefined}>
              <path d="M5 9H30V31H5M5 53H30V75H5M30 20H48V64H30M48 42H60" stroke="var(--bento-rule)" />
              <path d={i ? 'M5 75H30V64H48V42H60' : 'M5 9H30V20H48V42H60'} />
            </g>
          ))}
          <Trophy x="62" y="28" width="28" height="28" strokeWidth="1.6" />
        </svg>
      );
    case 'contests':
      return (
        <svg viewBox="0 0 144 86">
          {[2, 1, 3].map((place, i) => (
            <g key={place} transform={`translate(${i * 47 + 3} ${6 + place * 15})`}>
              <path d="M0 7L7 0H43L36 7Z" fill="currentColor" opacity=".32" />
              <path d={`M36 7L43 0V${73 - place * 15}L36 ${80 - place * 15}Z`} fill="currentColor" opacity=".65" />
              <rect y="7" width="36" height={73 - place * 15} fill={place === 1 ? 'currentColor' : 'var(--bento-wash)'} />
              <text x="18" y="30" textAnchor="middle" fontWeight="600" fill={place === 1 ? 'var(--accent-foreground)' : 'currentColor'}>{place}</text>
            </g>
          ))}
        </svg>
      );
    case 'wb':
      return (
        <div className="bento-laurel">
          <Crown size={18} strokeWidth={1.6} />
          <strong>WB</strong>
          <svg viewBox="0 0 130 76" fill="currentColor">
            {[0, 1].map(i => (
              <g key={i} transform={i ? 'translate(130 0) scale(-1 1)' : undefined}>
                <path d="M24 8Q4 54 61 71" stroke="currentColor" strokeWidth="1.6" fill="none" />
                {[0, 1, 2, 3, 4].map(j => <path key={j} transform={`rotate(${-j * 18} 65 24)`} d="M19 26Q6 18 9 8Q19 15 19 26M19 26Q20 14 29 12Q29 19 19 26" />)}
              </g>
            ))}
          </svg>
        </div>
      );
    case 'frame-count':
      return <FilmStrip />;
    case 'puzzle-solver':
      return <div className="bento-solution"><Cube algorithm="D R2 F' U2 B" motion={{ kind: 'solve' }} duration={1480} /><span>D R2 F' U2 B</span></div>;
    case 'space':
      return <Cube puzzleSize={5} motion={{ kind: 'orbit', yaw: 62, tilt: -12 }} setup="Rw U Fw' D2" />;
    case 'mosaic':
      return <PixelArt mosaic />;
    case 'lettering':
      return <PixelArt />;
    case 'pattern':
      return (
        <div className="bento-pattern">
          <Cube setup="M2 E2 S2" motion={{ kind: 'orbit', yaw: 65 }} />
          <Cube setup="F L F U' R U F2 L2 U' L' B D' B' L2 U" motion={{ kind: 'orbit', yaw: -65 }} />
        </div>
      );
    case 'draw':
      return <Tickets />;

    case 'regulation':
      return (
        <div className="bento-chapters">
          {FEATURED_REG_ARTICLES.map(({ slug, title, num, Icon }) => (
            <div key={slug}><Icon size={17} strokeWidth={1.6} />{tr(title)}<span>§ {num}</span></div>
          ))}
        </div>
      );
    case 'cube-history':
      return (
        <div className="bento-milestones">
          {HISTORY.map(({ id, year }) => <span key={id}><b>{year}</b>{tr(MILESTONE_LABELS[id])}</span>)}
        </div>
      );
    case 'math-hub':
      return <div className="bento-number">
        <svg viewBox="0 0 112 96" fill="none" stroke="currentColor">
          {[0, 30, 60, 90, 120, 150].map(angle => (
            <ellipse key={angle} cx="56" cy="48" rx="47" ry="33" transform={`rotate(${angle} 56 48)`} />
          ))}
        </svg>
        <strong>20</strong>HTM
      </div>;
    case 'notation':
      return <div className="bento-moves">{['R', 'Rw', 'M', 'x'].map(move => <span key={move}>{move}</span>)}</div>;
    case 'wiki':
      return <span className="bento-term">预判<strong>Lookahead</strong></span>;
    case 'quiz':
      return <div className="bento-quiz"><span>Cross</span><span>F2L</span><strong>?</strong><span>PLL</span></div>;
    case 'why-cube':
      return <Cube puzzleSize={2} motion={{ kind: 'orbit', yaw: 80 }} setup="R U' F" />;
    case 'teachers':
      return (
        <svg viewBox="0 0 134 76" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path d="M29 32V55Q66 80 104 55V32" fill="var(--bento-wash)" />
          <path d="M5 27L66 5L129 27L66 50Z" fill="currentColor" />
          <path d="M66 27L115 32V58" stroke="var(--foreground)" />
          <path d="M115 55V66" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );
    case 'teaching-management':
      return <div className="bento-pairs"><span><Check size={18} /></span><span><Check size={18} /></span><span>3</span></div>;
    case 'platform':
    case 'learning-center':
      return (
        <div className="bento-lessons">
          <Cube mask="cross" setup="x2" motion={{ kind: 'orbit', yaw: 30, tilt: -20 }} /><ArrowRight />
          <Cube view="f2l" motion={{ kind: 'orbit', yaw: 30 }} delay={150} /><ArrowRight />
          <Cube motion={{ kind: 'orbit', yaw: 30 }} delay={300} />
        </div>
      );
    default:
      return communityArt(cardId);
  }
}

export function LandingBentoVisual({ cardId }: { cardId: string }) {
  if (['wca-results', 'wca-stats', 'prediction', 'comp-sim', 'calc'].includes(cardId)) {
    return <div className="landing-bento-visual" data-art={cardId}><LandingBentoRecords cardId={cardId} /></div>;
  }
  const visual = renderVisual(cardId);
  return visual && <div className="landing-bento-visual" data-art={cardId} aria-hidden={cardId !== 'competitions' && cardId !== 'cube-history'}>{visual}</div>;
}
