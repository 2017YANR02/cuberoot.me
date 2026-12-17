// /meet 第二轮上线审查的四条回归守卫。它们跨 server token、第三方组件和响应式 CSS,
// 单靠 typecheck 看不见:代码照样能编译,但会留下可批量制造的空房、键盘下的聊天框、
// 被侧栏挤烂的控制条或 /zh 里突然冒出的英文连接提示。
// guard-registry: tracked at /dev/guards (app/[lang]/dev/guards/_guards.ts)
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { workspaceFixturePath } from './workspace-fixture-path';

const HERE = dirname(fileURLToPath(import.meta.url));
const CLIENT = join(HERE, '..');
const SERVER = workspaceFixturePath('@cuberoot/server', 'src', 'routes', 'video_rooms.ts');
const MEET = join(CLIENT, 'app', '[lang]', 'meet');

const server = readFileSync(SERVER, 'utf8');
const css = readFileSync(join(MEET, 'meet.css'), 'utf8');
const controls = readFileSync(join(MEET, 'MeetControlBar.tsx'), 'utf8');
const stage = readFileSync(join(MEET, 'MeetStage.tsx'), 'utf8');
const page = readFileSync(join(MEET, 'MeetClient.tsx'), 'utf8');

describe('/meet production invariants', () => {
  it('puts the hard participant cap in the token instead of pre-creating empty rooms', () => {
    expect(server).toContain('at.roomConfig = new RoomConfiguration({');
    expect(server).toMatch(/roomConfig\s*=\s*new RoomConfiguration\(\{[\s\S]*?maxParticipants/);
    expect(server, 'HTTP token requests must not allocate LiveKit rooms').not.toContain('.createRoom(');
    expect(server).not.toContain('ensureRoom(');
  });

  it('anchors mobile chat and roster panels to the visual-viewport-sized meeting stage', () => {
    const mobile = css.slice(css.indexOf('@media (max-width: 900px)'));
    expect(stage).toContain('window.visualViewport');
    expect(stage).toContain('vv.height');
    expect(stage).toContain('vv.offsetTop');
    expect(css).toContain('height: calc(var(--meet-vvh');
    expect(css).toContain('grid-template: minmax(0, 1fr) auto / minmax(0, 1fr) auto');
    expect(css).toMatch(/\.meet-stage \.lk-control-bar\s*\{\s*grid-area: 2 \/ 1 \/ 3 \/ -1/);
    expect(mobile).toMatch(/\.meet-stage \.meet-side\s*\{\s*grid-area: 1 \/ 1; width: 100%/);
    expect(css).toMatch(/\.meet-side \.lk-chat\s*\{\s*position: relative; inset: auto/);
    expect(css).not.toMatch(/\.(?:lk-chat|meet-roster|meet-side)\s*\{[^}]*position:\s*fixed/);
    for (const panel of ['MeetChat', 'MeetRoster', 'MeetDevicePanel']) {
      const body = stage.slice(stage.indexOf('className="meet-side"')).split('</div>')[0];
      expect(body).toContain('<' + panel);
    }
  });

  it('switches the control bar to compact mode earlier while a side panel is open', () => {
    expect(controls).toContain('useIsMobile(panel ? 1000 : 760)');
  });

  it('owns the connection-state toast so every visible state is bilingual', () => {
    expect(stage).not.toContain('ConnectionStateToast');
    expect(stage).toContain("zh: '连接中…', en: 'Connecting…'");
    expect(stage).toContain("zh: '正在重新连接…', en: 'Reconnecting…'");
    expect(stage).toContain("zh: '连接已断开', en: 'Disconnected'");
  });

  it('reuses the shared room QR modal for meeting invites', () => {
    expect(page).toContain("import { RoomQrModal } from '@/components/RoomQrModal'");
    expect(page).toContain('<RoomQrModal url={inviteUrl} code={code}');
    expect(page).not.toContain("from 'uqr'");
  });
});
