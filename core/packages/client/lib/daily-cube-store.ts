/**
 * SSR-safe local persistence, streak tracking, 28-day archive summary,
 * zero-spoiler text sharing, and Canvas PNG share poster renderer for Daily Cube.
 */
import { useSyncExternalStore } from 'react';
import {
  FACE_COLORS,
  formatElapsed,
  gradeMoves,
  moveFace,
  movesToFaceEmoji,
  shiftIsoDate,
  STAGE_DEFS,
  type DailyChallenge,
  type MedalTier,
  type MoveId,
  type StageId,
} from './daily-cube-engine';

const STORAGE_KEY = 'cuberoot:daily-cube:v1';

export interface StageCompletion {
  moves: MoveId[];
  moveCount: number;
  par: number;
  medal: MedalTier;
  elapsedMs: number;
  hintsUsed: number;
  completedAt: number;
}

export interface DayRecord {
  dateIso: string;
  stages: Partial<Record<StageId, StageCompletion>>;
}

export interface DailyCubeStoreData {
  version: 1;
  days: Record<string, DayRecord>;
  practiceSolved: number;
  practiceOptimal: number;
}

const EMPTY_STORE: DailyCubeStoreData = {
  version: 1,
  days: {},
  practiceSolved: 0,
  practiceOptimal: 0,
};

let snapshot: DailyCubeStoreData = EMPTY_STORE;
let loaded = false;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach(fn => fn());
}

function readFromStorage(): DailyCubeStoreData {
  if (typeof window === 'undefined') return EMPTY_STORE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STORE;
    const parsed = JSON.parse(raw) as Partial<DailyCubeStoreData>;
    if (parsed && parsed.version === 1 && parsed.days && typeof parsed.days === 'object') {
      return {
        version: 1,
        days: parsed.days,
        practiceSolved: typeof parsed.practiceSolved === 'number' ? parsed.practiceSolved : 0,
        practiceOptimal: typeof parsed.practiceOptimal === 'number' ? parsed.practiceOptimal : 0,
      };
    }
  } catch { /* fallback to empty store */ }
  return EMPTY_STORE;
}

function ensureLoaded(): DailyCubeStoreData {
  if (!loaded && typeof window !== 'undefined') {
    snapshot = readFromStorage();
    loaded = true;
  }
  return snapshot;
}

function writeToStorage(next: DailyCubeStoreData): void {
  snapshot = next;
  loaded = true;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch { /* ignore quota errors */ }
  }
  notify();
}

export function subscribeDailyCubeStore(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== 'undefined') {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        snapshot = readFromStorage();
        loaded = true;
        notify();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', onStorage);
    };
  }
  return () => { listeners.delete(listener); };
}

export function useDailyCubeStore(): DailyCubeStoreData {
  return useSyncExternalStore(
    subscribeDailyCubeStore,
    ensureLoaded,
    () => EMPTY_STORE,
  );
}

export function recordDailyStageSolve(
  dateIso: string,
  stageId: StageId,
  par: number,
  moves: MoveId[],
  elapsedMs: number,
  hintsUsed: number,
): StageCompletion {
  const current = ensureLoaded();
  const prevDay = current.days[dateIso] ?? { dateIso, stages: {} };
  const prevStage = prevDay.stages[stageId];

  const medal = gradeMoves(moves.length, par);
  const nextEntry: StageCompletion = {
    moves: [...moves],
    moveCount: moves.length,
    par,
    medal,
    elapsedMs,
    hintsUsed,
    completedAt: Date.now(),
  };

  // Preserve the best attempt (fewer moves wins; tie breaks by fewer hints then faster time).
  const keepPrev = prevStage && (
    prevStage.moveCount < nextEntry.moveCount ||
    (prevStage.moveCount === nextEntry.moveCount && prevStage.hintsUsed < nextEntry.hintsUsed) ||
    (prevStage.moveCount === nextEntry.moveCount && prevStage.hintsUsed === nextEntry.hintsUsed && prevStage.elapsedMs <= nextEntry.elapsedMs)
  );

  const saved = keepPrev ? prevStage : nextEntry;
  writeToStorage({
    ...current,
    days: {
      ...current.days,
      [dateIso]: {
        dateIso,
        stages: {
          ...prevDay.stages,
          [stageId]: saved,
        },
      },
    },
  });
  return saved;
}

export function recordPracticeSolve(optimal: boolean): void {
  const current = ensureLoaded();
  writeToStorage({
    ...current,
    practiceSolved: current.practiceSolved + 1,
    practiceOptimal: current.practiceOptimal + (optimal ? 1 : 0),
  });
}

export interface DailyStatsSummary {
  currentStreak: number;
  bestStreak: number;
  totalDaysPlayed: number;
  totalStagesCleared: number;
  totalOptimalClears: number;
  perfectDays: number;
}

export function countDayCleared(record?: DayRecord): number {
  if (!record) return 0;
  let n = 0;
  if (record.stages[1]) n++;
  if (record.stages[2]) n++;
  if (record.stages[3]) n++;
  return n;
}

export function computeDailyStats(data: DailyCubeStoreData, todayIso: string): DailyStatsSummary {
  const playedDates = Object.keys(data.days)
    .filter(date => countDayCleared(data.days[date]) > 0)
    .sort();

  let totalStagesCleared = 0;
  let totalOptimalClears = 0;
  let perfectDays = 0;

  for (const date of playedDates) {
    const rec = data.days[date];
    let cleared = 0;
    let opt = 0;
    for (const id of [1, 2, 3] as const) {
      const s = rec.stages[id];
      if (s) {
        cleared++;
        totalStagesCleared++;
        if (s.medal === 'optimal') {
          opt++;
          totalOptimalClears++;
        }
      }
    }
    if (cleared === 3 && opt === 3) perfectDays++;
  }

  // Current streak: consecutive days ending today (or yesterday if today hasn't been played yet).
  let currentStreak = 0;
  let cursor = countDayCleared(data.days[todayIso]) > 0 ? todayIso : shiftIsoDate(todayIso, -1);
  while (countDayCleared(data.days[cursor]) > 0) {
    currentStreak++;
    cursor = shiftIsoDate(cursor, -1);
  }

  // Best streak across all recorded dates.
  let bestStreak = currentStreak;
  let run = 0;
  let prev: string | null = null;
  for (const date of playedDates) {
    if (prev && shiftIsoDate(prev, 1) === date) {
      run++;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prev = date;
  }

  return {
    currentStreak,
    bestStreak,
    totalDaysPlayed: playedDates.length,
    totalStagesCleared,
    totalOptimalClears,
    perfectDays,
  };
}

/** Build zero-spoiler shareable face-color mosaic text (strictly no middots). */
export function buildShareText(
  challenge: DailyChallenge,
  record: DayRecord | undefined,
  streak: number,
  isZh: boolean,
): string {
  const header = isZh
    ? `CubeRoot 每日一魔 #${challenge.edition} (${challenge.dateIso})`
    : `CubeRoot Daily Cube #${challenge.edition} (${challenge.dateIso})`;
  const streakLine = streak > 0
    ? (isZh ? `连续挑战 ${streak} 天` : `${streak}-day streak`)
    : '';

  const stageLines = challenge.stages.map(stage => {
    const done = record?.stages[stage.id];
    const label = isZh ? stage.label.zh : stage.label.en;
    if (!done) {
      return `${stage.id}. ${label}  -/${stage.par}`;
    }
    const badge = done.medal === 'optimal' ? ' ★' : '';
    const mosaic = movesToFaceEmoji(done.moves);
    return `${stage.id}. ${label} ${done.moveCount}/${stage.par} ${mosaic}${badge}`;
  });

  const url = isZh ? 'https://cuberoot.me/zh/daily' : 'https://cuberoot.me/daily';
  return [header, streakLine, '', ...stageLines, '', url].filter((line, idx, arr) => {
    if (line !== '') return true;
    return idx > 0 && arr[idx - 1] !== '';
  }).join('\n');
}

/** Render a crisp 2x high-DPI share poster PNG for download. */
export function renderDailySharePoster(
  challenge: DailyChallenge,
  record: DayRecord | undefined,
  streak: number,
  isZh: boolean,
  dark: boolean,
): string {
  const width = 960;
  const height = 640;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background gradient matching CubeRoot warm terracotta / obsidian aesthetic
  const bg = ctx.createLinearGradient(0, 0, width, height);
  if (dark) {
    bg.addColorStop(0, '#1C1917');
    bg.addColorStop(1, '#26211D');
  } else {
    bg.addColorStop(0, '#FAF9F5');
    bg.addColorStop(1, '#F1EDE3');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative halo circles
  ctx.save();
  ctx.strokeStyle = dark ? 'rgba(217, 119, 87, 0.14)' : 'rgba(201, 100, 66, 0.13)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(width - 140, 140, 190, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(width - 140, 140, 240, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const fg = dark ? '#F0EBE3' : '#181716';
  const muted = dark ? '#A8A29E' : '#6B6660';
  const accent = dark ? '#E07A57' : '#C96442';
  const cardBg = dark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.82)';
  const cardBorder = dark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(24, 23, 22, 0.09)';

  // Brand + title
  ctx.fillStyle = accent;
  ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillText('CUBEROOT', 64, 82);

  ctx.fillStyle = fg;
  ctx.font = '700 48px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillText(isZh ? `每日一魔 #${challenge.edition}` : `Daily Cube #${challenge.edition}`, 64, 142);

  ctx.fillStyle = muted;
  ctx.font = '500 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  const metaText = streak > 0
    ? `${challenge.dateIso}   ${isZh ? `连续 ${streak} 天` : `${streak}-day streak`}`
    : challenge.dateIso;
  ctx.fillText(metaText, 64, 184);

  // Draw 3 stage cards
  const cardX = 64;
  const cardW = width - 128;
  const cardH = 104;
  const startY = 224;
  const gap = 18;

  challenge.stages.forEach((stage, index) => {
    const y = startY + index * (cardH + gap);
    const done = record?.stages[stage.id];

    ctx.save();
    ctx.fillStyle = cardBg;
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cardX, y, cardW, cardH, 20);
    ctx.fill();
    ctx.stroke();

    // Stage number & label
    ctx.fillStyle = muted;
    ctx.font = '600 18px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(`0${stage.id}`, cardX + 26, y + 40);

    ctx.fillStyle = fg;
    ctx.font = '600 26px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(isZh ? stage.label.zh : stage.label.en, cardX + 68, y + 42);

    ctx.fillStyle = muted;
    ctx.font = '500 18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(
      isZh ? `标准杆 ${stage.par} 步` : `Par ${stage.par}`,
      cardX + 68,
      y + 76,
    );

    if (done) {
      // Draw WCA face color mosaic squares
      const maxTiles = Math.min(done.moves.length, 14);
      const tileSize = 24;
      const tileGap = 7;
      const mosaicStartX = cardX + 260;
      const mosaicY = y + (cardH - tileSize) / 2;

      for (let i = 0; i < maxTiles; i++) {
        const face = moveFace(done.moves[i]);
        ctx.fillStyle = FACE_COLORS[face];
        ctx.beginPath();
        ctx.roundRect(mosaicStartX + i * (tileSize + tileGap), mosaicY, tileSize, tileSize, 6);
        ctx.fill();
        ctx.strokeStyle = dark ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      if (done.moves.length > maxTiles) {
        ctx.fillStyle = muted;
        ctx.font = '600 18px ui-monospace, monospace';
        ctx.fillText(`+${done.moves.length - maxTiles}`, mosaicStartX + maxTiles * (tileSize + tileGap) + 4, mosaicY + 19);
      }

      // Score right aligned
      ctx.textAlign = 'right';
      ctx.fillStyle = done.medal === 'optimal' ? '#D97706' : fg;
      ctx.font = '700 28px ui-monospace, SFMono-Regular, monospace';
      const star = done.medal === 'optimal' ? ' ★' : '';
      ctx.fillText(`${done.moveCount}/${stage.par}${star}`, cardX + cardW - 28, y + 48);

      ctx.fillStyle = muted;
      ctx.font = '500 16px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(formatElapsed(done.elapsedMs), cardX + cardW - 28, y + 76);
    } else {
      ctx.textAlign = 'right';
      ctx.fillStyle = muted;
      ctx.font = '500 20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(isZh ? '待挑战' : 'Pending', cardX + cardW - 28, y + 58);
    }
    ctx.restore();
  });

  // Footer
  ctx.fillStyle = muted;
  ctx.font = '500 18px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(isZh ? 'cuberoot.me/zh/daily' : 'cuberoot.me/daily', 64, height - 32);

  const solvedCount = countDayCleared(record);
  const optimalCount = STAGE_DEFS.filter(s => record?.stages[s.id]?.medal === 'optimal').length;
  ctx.textAlign = 'right';
  ctx.fillText(
    isZh
      ? `已完成 ${solvedCount}/3   完美 ${optimalCount}/3`
      : `Cleared ${solvedCount}/3   Optimal ${optimalCount}/3`,
    width - 64,
    height - 32,
  );

  return canvas.toDataURL('image/png');
}
