import { resolve } from 'node:path';
import { install } from '../vendor/app-foundation/windows-dev-1.0.0.mjs';

install({
  name: 'CubeRoot Dev', project: '2017YANR02/cuberoot.me',
  root: resolve(import.meta.dirname, '../..'), cwd: 'core',
  icon: 'core/apps/desktop/src-tauri/icons/icon.ico',
  local: 'http://localhost:3000', site: 'https://cuberoot.me', preview: '/zh',
  home: '/zh/admin/team?section=hub', admin: '/zh/admin',
  collaboration: [['团队协作', 'Team collaboration', '/zh/admin/team?section=communication']],
  server: 'scripts/local-dev.mts --reuse',
  activity: 'core/scripts/dev-workbench/code-activity.mjs',
  devices: 'core/scripts/device-preview-server.mjs',
  office: 'core/scripts/dev-workbench/office/server.ts',
  links: 'core/scripts/dev-workbench/business-links.json',
  workbench: 'scripts/dev-workbench/serve.mjs',
  auth: 'scripts/auth-check.mts',
  video: 'scripts/video-by-face/process-videos.mts',
  tasks: [
    ['构建网站', 'Build website', '--filter @cuberoot/client build'],
    ['检查类型', 'Check types', 'typecheck'],
  ],
});
