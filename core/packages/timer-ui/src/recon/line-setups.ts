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
  for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
    prefix += `\n${line}`;
    boundaries.push(setup());
  }
  return boundaries;
}
