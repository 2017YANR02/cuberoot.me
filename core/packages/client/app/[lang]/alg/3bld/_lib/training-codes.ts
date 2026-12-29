import { tr } from '@/i18n/tr';
import { schemeLetters, toChichu, type BlddbPiece } from './blddb';
import { posChichu } from './lettering';
import type { BldConfig } from './types';

export type TrainingKind = BlddbPiece | 'parity' | 'ltct';

// Scheme conversion must follow validation. Lookup allows wildcards and passes
// unknown letters through, which would silently change a training target.
export function trainingLetters(raw: string, piece: BlddbPiece, scheme: BldConfig['scheme']) {
  const alphabet = schemeLetters(piece, scheme);
  if (!/^[a-zA-Z]*$/.test(raw) || [...raw.toUpperCase()].some(c => !alphabet.includes(c))) return null;
  const canonical = toChichu(raw.toUpperCase(), piece, scheme);
  return piece === 'edge' ? canonical.toLowerCase() : canonical;
}

export function letteringError(scheme: BldConfig['scheme']) {
  return scheme === 'speffz'
    ? tr({ zh: 'Speffz 编码只可使用 A 至 X。', en: 'Use only A through X for Speffz.' })
    : tr({ zh: '彳亍编码只可使用 A 至 T、W 至 Z，不能使用 U 或 V。', en: 'Use A through T or W through Z for Chichu. U and V are invalid.' });
}

export const generationError = () => tr({
  zh: '生成打乱失败，请稍后重试。', en: 'Failed to generate scrambles. Please try again.',
});

export function parseTrainingCodes(text: string, kind: TrainingKind, config: Pick<BldConfig, 'scheme' | 'cBuf' | 'eBuf'>): { error: string } | { codes: string[]; summary: string } {
  const first = kind === 'parity' || kind === 'edge' ? 'edge' : 'corner';
  const second = kind === 'edge' ? 'edge' : 'corner';
  const buffer = (piece: BlddbPiece) => posChichu(piece === 'edge' ? config.eBuf.toLowerCase() : config.cBuf.toUpperCase());
  const codes: string[] = [];
  const labels: string[] = [];
  for (const [i, raw] of text.split('\n').entries()) {
    const line = raw.trim();
    if (!line) continue;
    const pair = kind === 'ltct' ? line.replace(/^([a-z])\[([a-z])\]$/i, '$1$2') : line;
    const error = (reason: string) => ({ error: tr({ zh: '第 ' + (i + 1) + ' 行，' + reason, en: 'Line ' + (i + 1) + ': ' + reason }) });
    if (pair.length !== 2) return error(tr({ zh: '请输入两个字母。', en: 'Enter two letters.' }));
    const a = trainingLetters(pair[0], first, config.scheme);
    const b = trainingLetters(pair[1], second, config.scheme);
    if (!a || !b) return error(letteringError(config.scheme));
    if (posChichu(a) === buffer(first) || posChichu(b) === buffer(second)) {
      return error(tr({ zh: '包含缓冲编码。', en: 'The pair includes a buffer piece.' }));
    }
    if (first === second && posChichu(a) === posChichu(b)) {
      return error(tr({ zh: '两个编码属于同一个块。', en: 'The pair uses the same piece twice.' }));
    }
    codes.push(a + b);
    labels.push(pair.toUpperCase());
  }
  if (codes.length < 5) return { error: tr({ zh: '请至少输入 5 组编码。', en: 'Enter at least 5 letter pairs.' }) };
  const preview = labels.slice(0, 2).join(', ') + ', …, ' + labels.slice(-2).join(', ');
  return { codes, summary: tr({ zh: `已输入 ${preview} 共 ${codes.length} 组编码。`, en: `Entered ${preview} (${codes.length} pairs).` }) };
}
