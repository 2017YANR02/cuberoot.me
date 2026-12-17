import { spawnSync } from 'node:child_process';

const help = '在 core 目录运行 node scripts/git-identity.mjs setup，或用 git config --local user.name 和 user.email 设置姓名及 https://github.com/settings/emails 中的已验证邮箱或 GitHub 隐私邮箱。';
function fail(message) {
  console.error(message);
  process.exit(1);
}

function git(...args) {
  const result = spawnSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  if (result.status === 1 && args[0] === 'config' && args[1] === '--get') return '';
  if (result.status !== 0) fail(result.stderr || '无法读取 Git 身份。' + help);
  return result.stdout.trim();
}

function usable(email) {
  return /^[^@\s<>]+@[^@\s<>.]+(?:\.[^@\s<>.]+)+$/.test(email)
    && !/\.(local|localhost|localdomain|invalid)$/i.test(email);
}

function setup() {
  const name = git('config', '--get', 'user.name');
  const email = git('config', '--get', 'user.email');
  if (name && usable(email)) {
    console.log('保留已有 Git 署名。请确认邮箱已绑定 GitHub，实际关联由 CI 检查。');
    return;
  }
  const result = spawnSync('gh', ['api', '--hostname', 'github.com', 'user'], {
    encoding: 'utf8', timeout: 10000, env: { ...process.env, GH_PROMPT_DISABLED: '1' },
  });
  if (result.status !== 0) fail('缺少有效 Git 署名。请先运行 gh auth login 或手动配置。' + help);
  const { id, login } = JSON.parse(result.stdout);
  if (!Number.isSafeInteger(id) || !/^[a-z0-9-]+$/i.test(login ?? '')) fail('无法识别 GitHub 账号。');
  if (!name) git('config', '--local', 'user.name', login);
  if (!usable(email)) git('config', '--local', 'user.email', id + '+' + login + '@users.noreply.github.com');
  console.log('已用 GitHub @' + login + ' 补齐本仓库 Git 署名，请核对 git var GIT_AUTHOR_IDENT。');
}

function checkCommit() {
  // Git exports the actual author to pre-commit, including --author overrides.
  const ident = git('-c', 'user.useConfigOnly=true', 'var', 'GIT_AUTHOR_IDENT');
  if (!usable(ident.match(/<([^<>]*)>/)?.[1] ?? '')) fail('提交作者邮箱无效或为本机地址。' + help);
}

function checkPush(base, head, remote) {
  const revisions = [head];
  // Last published human commit before rollout. Remote tracking refs can be stale
  // on an existing checkout, especially when pushing a new branch from another Mac.
  const published = '69548ad4a5f02258c364c31d95cd664342b5dad2';
  if (spawnSync('git', ['cat-file', '-e', published + '^{commit}']).status === 0)
    revisions.push('^' + published);
  if (/^0+$/.test(base)) {
    // A new branch can share years of history with the remote.
    revisions.push('--not', '--remotes=' + remote);
  } else {
    if (spawnSync('git', ['cat-file', '-e', base + '^{commit}']).status !== 0)
      fail('本地缺少远端分支的基准提交，请先 git fetch 后重试。');
    revisions.push('^' + base);
  }
  const log = git('log', '--no-show-signature', '--format=%H%x09%ae', ...revisions, '--');
  if (!log) return;
  const bad = log.split('\n').filter(line => !usable(line.split('\t')[1] ?? ''));
  if (bad.length) fail('推送中存在无效作者邮箱，提交 ' + bad.map(line => line.slice(0, 10)).join(', ')
    + '。请修正尚未推送的提交，修改配置不会更改已有提交。' + help);
}

const [mode, ...args] = process.argv.slice(2);
if (mode === 'setup') setup();
else if (mode === 'commit') checkCommit();
else if (mode === 'push') checkPush(...args);
else fail('Expected setup, commit or push.');
