const paths = require('./affected-paths.json');

const desktopOS = ['windows-latest', 'macos-15-intel'];
const coreDomains = ['client', 'workflow_contract', 'server', 'stats', 'solvers', 'scramble_stats', 'video_recon', 'miniprogram', 'upstream'];
// Keep the denominator stable on partial retries. Five shards separate the
// geometry, hook adapter and cross trainer suites in the measured inventory.
const shards = [1, 2, 3, 4, 5];
const shardName = shard => 'Client tests (' + shard + '/' + shards.length + ')';
// Closed list of CPU-heavy checks for solver geometry, tooling and cross tables.
// Never derive CLI options from filenames in a push.
const pageIndependent = [
  'native-mixed-puzzles-geometry', 'codex_hook_adapters', 'cross_trainer_multi',
  'cross_trainer_frames', 'cross_trainer_eo', 'cross_trainer_scramble',
].map(name => 'tests/' + name + '.test.ts');

function onlyPageEdits(diff) {
  const fields = diff.split('\0');
  if (fields.pop() !== '' || !fields.length || fields.length % 2) return false;
  const page = /^core\/packages\/client\/app\/\[lang\]\/(?:alg|tutorial|comp|wca|recon|timer|sim|predict)\/(?:[\w[\].-]+\/)*(?:page\.tsx|[\w.-]+\.css|_components\/[\w-]+\.tsx)$/;
  for (let i = 0; i < fields.length; i += 2) {
    if (fields[i] !== 'M' || !page.test(fields[i + 1])) return false;
  }
  return true;
}
const jobNames = ['Web checks', ...coreDomains, ...shards.map(shardName), 'analyzer-worker', 'formula_layout',
  'mobile', 'Desktop UI', ...desktopOS.map(os => 'Desktop (' + os + ')')];

function webOutcomes(jobs) {
  const outcomes = new Map(jobs.map(job => [job.name, job]));
  const web = outcomes.get('Web checks');
  const integration = outcomes.get('test');
  for (const domain of coreDomains) {
    const steps = integration?.steps?.filter(step => step.name.endsWith(' (' + domain + ')')) ?? [];
    const failed = steps.find(step => ['failure', 'cancelled', 'timed_out'].includes(step.conclusion));
    if (failed) outcomes.set(domain, failed);
    else if (integration?.conclusion === 'success' || web?.conclusion === 'success' ||
      (steps.length && steps.every(step => step.conclusion === 'success'))) {
      outcomes.set(domain, { conclusion: 'success' });
    }
  }
  const firstShard = outcomes.get(shardName(1));
  const layoutSteps = firstShard?.steps?.filter(step => step.name.includes('Chromium') && step.name.includes('formula')) ?? [];
  const layoutFailure = layoutSteps.find(step => ['failure', 'cancelled', 'timed_out'].includes(step.conclusion));
  if (layoutFailure) outcomes.set('formula_layout', layoutFailure);
  else if (firstShard?.conclusion === 'success' || layoutSteps.some(step =>
    step.name.startsWith('Check formula') && step.conclusion === 'success')) {
    outcomes.set('formula_layout', { conclusion: 'success' });
  }
  if (web?.conclusion === 'success') {
    for (const name of [...shards.map(shardName), 'formula_layout', 'analyzer-worker']) {
      outcomes.set(name, { conclusion: 'success' });
    }
  } else if (jobs.some(job => job.steps?.some(step =>
    step.name === 'Select page-only checks' && step.conclusion === 'success'))) {
    // Vitest excludes files before sharding. A full retry must not mix the two
    // partitions, even if four of five incremental shards had already passed.
    for (const name of shards.map(shardName)) outcomes.set(name, { conclusion: 'failure' });
  }
  return outcomes;
}

// A successful push verifies even skipped, unaffected jobs. On a partial run,
// use only jobs that actually passed and carry any later failed attempt forward.
async function verifiedJobs(runs, jobsForRun, runNumber) {
  const states = Object.fromEntries(jobNames.map(name => [name, { sha: '', retry: false }]));
  for (const run of runs) {
    if (run.run_number >= runNumber) continue;
    const pending = jobNames.filter(name => !states[name].sha);
    if (!pending.length) break;
    if (run.conclusion === 'success') {
      for (const name of pending) states[name].sha = run.head_sha;
      break;
    }
    const jobs = webOutcomes(await jobsForRun(run));
    for (const name of pending) {
      const job = jobs.get(name);
      if (job?.conclusion === 'success') states[name].sha = run.head_sha;
      else if (job?.conclusion && job.conclusion !== 'skipped') {
        states[name].retry = true;
        // The Web-only mobile build is mutually exclusive with native compilation.
        if (name === 'mobile' && !job.steps?.some(step =>
          step.name === 'Build mobile Web bundle' && ['success', 'failure'].includes(step.conclusion))) {
          states[name].retryNative = true;
        }
      }
    }
  }
  return states;
}

async function selectAffectedJobs({ github, context, core, exec }) {
  let states = {};
  if (context.eventName === 'push') {
    try {
      const { data } = await github.rest.actions.listWorkflowRuns({
        ...context.repo, workflow_id: 'test.yml', branch: 'main', event: 'push', per_page: 30,
      });
      states = await verifiedJobs(data.workflow_runs, async run => {
        const response = await github.rest.actions.listJobsForWorkflowRun({
          ...context.repo, run_id: run.id, filter: 'latest', per_page: 100,
        });
        return response.data.jobs;
      }, context.runNumber);
    } catch (error) {
      core.warning('CI history unavailable. Running all checks. ' + error.message);
    }
  }

  const prBase = context.payload.pull_request?.base.sha;
  const fetched = new Map();
  async function usableBase(name) {
    const sha = prBase || states[name]?.sha;
    if (!sha) return '';
    if (!fetched.has(sha)) {
      const exists = await exec.exec('git', ['cat-file', '-e', sha + '^{commit}'], { silent: true, ignoreReturnCode: true });
      const ok = exists === 0 || await exec.exec('git', ['fetch', '--no-tags', '--depth=1', 'origin', sha], { ignoreReturnCode: true }) === 0;
      fetched.set(sha, ok);
    }
    return fetched.get(sha) ? sha : '';
  }

  async function changed(base, include, exclude = []) {
    if (!base) return true;
    const args = ['diff', '--quiet', '--no-renames', base, 'HEAD', '--',
      ...include.map(path => ':(top,glob)' + path), ...exclude.map(path => ':(exclude,top,glob)' + path)];
    const code = await exec.exec('git', args, { ignoreReturnCode: true, silent: true });
    if (code > 1) throw new Error('Could not compare CI inputs against ' + base);
    return code !== 0;
  }

  async function affected(name, include, exclude) {
    return Boolean(states[name]?.retry) || changed(await usableBase(name), include, exclude);
  }

  for (const domain of coreDomains) {
    const exclude = domain === 'client' ? paths.workflow_contract : [];
    core.setOutput(domain, await affected(domain, paths[domain], exclude));
  }
  const layout = await affected('formula_layout', paths.formula_layout);
  core.setOutput('formula_layout', layout);
  const selectedShards = [];
  for (const shard of shards) {
    if ((shard === 1 && layout) || await affected(shardName(shard), paths.client, paths.workflow_contract)) {
      selectedShards.push(shard);
    }
  }
  core.setOutput('client_tests', selectedShards.length > 0);
  core.setOutput('client_shard_count', shards.length);
  core.setOutput('client_all_shards', selectedShards.length === shards.length);
  core.setOutput('client_shards', selectedShards.length ? selectedShards : shards);
  const analyzerBase = await usableBase('analyzer-worker');
  core.setOutput('analyzer_base', analyzerBase);
  core.setOutput('analyzer', await affected('analyzer-worker', paths.analyzer));
  core.setOutput('analyzer_manifest', await changed(analyzerBase, paths.analyzer_manifest));

  const web = await usableBase('Web checks');
  core.setOutput('sha', web);
  core.setOutput('full', !web);
  // Use one decision for the whole matrix. Only trust the immediately preceding
  // green main revision, never a PR, a partial retry or a scheduled audit.
  let pageOnly = false;
  if (context.eventName === 'push' && context.ref === 'refs/heads/main' && web &&
      context.payload.before === web && !states['Web checks'].retry &&
      selectedShards.length === shards.length &&
      shards.every(i => states[shardName(i)].sha === web && !states[shardName(i)].retry)) {
    try {
      const diff = await exec.getExecOutput('git', ['diff', '--name-status', '-z', '--no-renames', web, 'HEAD', '--'], { silent: true });
      pageOnly = diff.exitCode === 0 && onlyPageEdits(diff.stdout);
    } catch {
      core.warning('Page-only comparison unavailable. Keeping all client checks.');
    }
  }
  core.setOutput('client_page_excludes', pageOnly ? pageIndependent.join(' ') : '');

  const mobile = await usableBase('mobile');
  const native = Boolean(states.mobile?.retryNative) || await changed(mobile, paths.mobile_native);
  core.setOutput('mobile_native', native);
  core.setOutput('mobile', native || Boolean(states.mobile?.retry) || await changed(mobile, paths.mobile));
  const desktop = await usableBase('Desktop UI');
  core.setOutput('desktop', Boolean(states['Desktop UI']?.retry) || await changed(desktop, paths.desktop));
  const oses = [];
  for (const os of desktopOS) {
    const name = 'Desktop (' + os + ')';
    if (states[name]?.retry || await changed(await usableBase(name), paths.desktop_native)) oses.push(os);
  }
  core.setOutput('desktop_native', oses.length > 0);
  // Actions needs a nonempty matrix even when the job condition skips it.
  core.setOutput('desktop_oses', oses.length ? oses : desktopOS);
}

module.exports = { selectAffectedJobs, onlyPageEdits };
