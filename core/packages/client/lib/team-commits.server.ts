import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { dayBounds, type CommitSnapshot } from './team-activity.ts';
const exec = promisify(execFile);
// GitHub associates each pair with one account (commit pairs 74ab8b02 / 72c71d93
// and df194b47 / b7a164d3). Unverified namesakes keep distinct identities.
const verifiedAuthors: Record<string,string> = {
  fcc521cfbbfcb1116e89: 'github:46429560', f50532d518bb7555b92d: 'github:46429560',
  '90115518ee08959951b4': 'github:184414956', '6aa7744d30dca257a4a4': 'github:184414956',
};
async function git(...args: string[]) {
  const {stdout} = await exec('git', args, { timeout: 30000, maxBuffer: 48 * 1024 * 1024, windowsHide: true });
  return stdout.trimEnd();
}
export async function collectTeamCommits(): Promise<CommitSnapshot> {
  const asOf = new Date(), {from} = dayBounds(90,asOf);
  const revision = await git('rev-parse','HEAD');
  const [shallow, log] = await Promise.all([git('rev-parse','--is-shallow-repository'),
    git('log','--no-merges','--no-show-signature','--no-notes','-z','--format=%H%x00%aN%x00%aE%x00%aI%x00%s',revision)]);
  const fields = log.split('\0'), commits: CommitSnapshot['commits'] = [];
  for (let i=0; i+4<fields.length; i+=5) {
    const [hash,name,email,date,title] = fields.slice(i,i+5);
    if (date.slice(0,10)<from) continue;
    const identity = createHash('sha256').update((email || name).trim().toLowerCase()).digest('hex').slice(0,20);
    const authorId = verifiedAuthors[identity] ?? identity;
    const bot = /\[bot\]|^dependabot$|^github-actions$/i.test(name) || /\[bot\]@users\.noreply\.github\.com$/i.test(email);
    commits.push({hash,name,authorId,date,title,bot});
  }
  commits.sort((a,b) => Date.parse(b.date)-Date.parse(a.date));
  return { asOf: asOf.toISOString(), revision, shallow: shallow === 'true', commits };
}
