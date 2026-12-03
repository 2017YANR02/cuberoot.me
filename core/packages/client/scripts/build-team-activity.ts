import { mkdir, writeFile } from 'node:fs/promises';
import { collectTeamCommits } from '../lib/team-commits.server.ts';

async function build() {
  const snapshot = await collectTeamCommits();
  await mkdir('.generated', {recursive:true});
  await writeFile('.generated/team-activity.json', JSON.stringify(snapshot));
}
void build().catch(error => { console.error(error); process.exitCode = 1; });
