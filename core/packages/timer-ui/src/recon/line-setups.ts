import { cleanReconAlgForPlayer as cleanForPlayer } from '@cuberoot/shared/recon-completion';
export { cleanForPlayer };
/** Diagram boundaries include the initial scramble and the state after each row.
 * Clean the complete prefix so completed repeats still expand. Any remaining
 * parentheses belong to a grouping annotation crossing the current boundary;
 * they are not turns and cannot be passed to the strict diagram parser. */
export function reconLineSetups(scramble: string, text: string): string[] {
  let prefix = scramble;
  const setup = () => cleanForPlayer(prefix).replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  const boundaries = [setup()];
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  // Older imports include a stats line and sometimes repeat the scramble.
  // Preserve row indices without treating "25STM" as a 25-layer S move.
  if (/^\s*\d+\s*STM\b/i.test(lines[0])) {
    lines[0] = '';
    if (lines[1]?.trim().replace(/\s+/g, ' ') === boundaries[0]) lines[1] = '';
  }
  for (const line of lines) {
    prefix += `\n${line}`;
    boundaries.push(setup());
  }
  return boundaries;
}
