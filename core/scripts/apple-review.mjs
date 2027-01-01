// Run from core/ for both Apple platforms. Store writes require --confirm.
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { appleAscCommand } from './apple-asc.mjs';

const { values } = parseArgs({ options: {
  platform: { type: 'string' }, version: { type: 'string' }, 'build-number': { type: 'string' },
  profile: { type: 'string' }, confirm: { type: 'boolean' },
  'content-only': { type: 'boolean' },
} });
const { platform, version, profile, confirm } = values;
const build = values['build-number'];
const contentOnly = values['content-only'];
if (contentOnly && confirm) throw new Error('--content-only is read-only and cannot be combined with --confirm.');
if (!contentOnly && (!['IOS', 'MAC_OS'].includes(platform) || !version || !build)) {
  throw new Error('Specify --platform IOS|MAC_OS --version VERSION --build-number BUILD.');
}

function asc(args) {
  const command = appleAscCommand([
    ...(profile ? ['--profile', profile] : []), ...args, '--output', 'json',
  ]);
  return JSON.parse(execFileSync('asc', command.args, { encoding: 'utf8', env: command.env }));
}

const app = '6816632957';
// Shared by the two Apple platforms. Never edit questionnaire answers automatically.
function checkContentDeclarations() {
  const { data } = asc(['age-rating', 'view', '--app', app]);
  const keys = ['userGeneratedContent', 'messagingAndChat', 'socialMedia'];
  const answers = Object.fromEntries(keys.map(key => [key, data?.attributes?.[key] ?? null]));
  console.log(JSON.stringify({ ageRating: answers }));
  const reviewFields = keys.filter(key => answers[key] !== true);
  if (reviewFields.length) console.warn('Compare these answers with the forum and room features before submission:', reviewFields.join(', '));
  console.log('Check mainland declarations, privacy disclosures, reporting and blocking against the candidate build. See docs/compliance/mobile-store-submission.md.');
}
try {
  checkContentDeclarations();
} catch {
  console.warn('Could not read Apple age ratings. Check the declarations in App Store Connect.');
  if (contentOnly) process.exitCode = 1;
}
if (contentOnly) process.exit(process.exitCode ?? 0);

const versionQuery = ['versions', 'list', '--app', app, '--platform', platform, '--version', version];
const versions = asc(versionQuery).data;
if (versions.length !== 1 || versions[0].attributes.platform !== platform || versions[0].attributes.versionString !== version) {
  throw new Error('Expected one matching CubeRoot store version.');
}
const target = versions[0];
const review = ['review', 'submit', '--app', app, '--platform', platform, '--version-id', target.id, '--build-number', build];
console.log(JSON.stringify(asc([...review, '--dry-run'])));
console.log(`Release mode: ${target.attributes.releaseType}; required for submission: AFTER_APPROVAL`);
if (confirm) {
  if (target.attributes.releaseType !== 'AFTER_APPROVAL') {
    asc(['versions', 'update', '--version-id', target.id, '--release-type', 'AFTER_APPROVAL']);
  }
  const saved = asc(versionQuery).data.find(candidate => candidate.id === target.id);
  if (saved?.attributes.releaseType !== 'AFTER_APPROVAL') {
    throw new Error('Apple did not confirm automatic release for the selected version. Submission stopped.');
  }
  console.log(JSON.stringify(asc([...review, '--confirm'])));
}
