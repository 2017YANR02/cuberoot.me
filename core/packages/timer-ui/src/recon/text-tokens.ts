export interface TokenPosition {
  start: number;
  end: number;
  text: string;
}

export const TOKEN_RE = /(?:\d+(?:-\d+)?)?[RUFLDBrufldbxyzMSE]w?(?:\d+'?|'\d*)?/g;

export function findTokenPositions(text: string): TokenPosition[] {
  if (!text) return [];
  const tokens: TokenPosition[] = [];
  const lines = text.split('\n');
  let offset = 0;
  for (const line of lines) {
    const commentIdx = line.indexOf('//');
    const instrPart = commentIdx >= 0 ? line.substring(0, commentIdx) : line;
    TOKEN_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = TOKEN_RE.exec(instrPart)) !== null) {
      tokens.push({
        start: offset + m.index,
        end: offset + m.index + m[0].length,
        text: m[0],
      });
    }
    offset += line.length + 1;
  }
  return tokens;
}


export function reconFreePairLines(recon: string): Set<number> {
  const rows = new Set<number>();
  if (!recon) return rows;
  const xcMatch = recon.match(/( cross| xcross| xxcross| xxxcross| xxxxcross)/i);
  if (!xcMatch) return rows;
  const xcType = xcMatch[1];
  let xcPos = recon.indexOf(xcType);
  if (xcPos < 0) xcPos = recon.toLowerCase().indexOf(xcType.toLowerCase());
  if (xcPos < 0) return rows;
  const start = xcPos + xcType.length;
  const firstLine = recon.slice(0, start).split('\n').length - 1;
  recon.slice(start).split(/\r?\n/).forEach((line, index) => {
    if (!line.includes('//')) return;
    const cleaned = line.replace(/[ ()'’‘`xyz23·↑↓.]/g, '').trim().replace(/^U+/, '');
    const alg = cleaned.slice(0, cleaned.indexOf('//'));
    if (alg.length >= 1 && alg.length <= 4 && !['LRUR', 'RLUL'].includes(alg.trim())) {
      rows.add(firstLine + index);
    }
  });
  return rows;
}
