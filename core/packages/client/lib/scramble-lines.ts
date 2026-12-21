// A practice sheet uses one scramble per line. Keep the source text so a
// player can select by the original number, including nonconsecutive ones.
export function scrambleLines(text: string) {
  return text.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(source => {
    const moves = source.replace(/^\d+\s*[.)、:]\s*/, '');
    return { source, moves, numbered: source !== moves };
  });
}

export function parsePastedScrambles(text: string) {
  return scrambleLines(text).map(row => row.moves).filter(Boolean);
}
