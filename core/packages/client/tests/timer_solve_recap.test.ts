/**
 * 拧完那把的复盘,就在计时页上。
 * =========================================================================
 *
 * 2026-08-03 用户提的两件事,守在一起,因为它们是同一个场景的两半:智能魔方拧完
 * 一把,屏幕上该有东西看,而不用自己去成绩里翻。
 *
 * **一、拧完就摊开。** 判据是 `shouldAutoRecap` —— 只有录到动作流的成绩才配这半屏
 * (报告里每个数都从动作流来),开关关掉则一律不摊。判定写错不是显示 bug 是打扰:
 * 手动计时的人每把都要点一下收起。
 *
 * **二、计时中那颗智能魔方不许被淡掉。** 「专注模式」(`.is-solving`)本来是给静态
 * 打乱图和打乱文字设计的 —— 拧起来之后它们确实只剩干扰。实时魔方是反过来的:它讲
 * 的是手里那颗现在什么样,每一手都在变,只有计时中才有内容。跟着一起淡掉等于在唯一
 * 有意义的那段时间里关掉它,而 /alg 训练器那颗是全程都在的。
 *
 * 还钉住那块的懒加载:报告 200 KB 起步(还牵三维魔方和 cubing.js),不能焊进计时页
 * 首屏 —— 手动计时的人一次也不会渲染它。但它又是「拧完必然出现」的东西,所以魔方
 * 一连上就预取整条链,而不是等停表那一下才开始下载。
 */
// guard-registry: tracked at /dev/guards (app/[lang]/dev/guards/_guards.ts)
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

import {
  AutoRecapDismissGesture,
  shouldAutoRecap,
} from '@/app/[lang]/timer/_lib/reconstruct/recap';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'); // packages/client
const TIMER = join(ROOT, 'app', '[lang]', 'timer');
const SOLO_VIEW = join(TIMER, '_shell', 'SoloView.tsx');
const WEB_RECAP = join(TIMER, '_components', 'SolveRecap.tsx');
const SOLVE_MODAL = join(TIMER, '_components', 'SolveModal.tsx');
const SHELL_CSS = join(TIMER, '_shell', 'shell.css');
const RECAP = join(ROOT, '..', 'timer-ui', 'src', 'reconstruct', 'SolveRecap.tsx');
const DETAIL_MODAL = join(ROOT, '..', 'timer-ui', 'src', 'TimerSolveDetailModal.tsx');
const RECAP_PLACEHOLDER = join(ROOT, '..', 'timer-ui', 'src', 'reconstruct', 'SolveRecapPlaceholder.tsx');
const RECAP_CSS = join(ROOT, '..', 'timer-ui', 'src', 'reconstruct', 'solve-recap.css');

const read = (p: string) => readFileSync(p, 'utf8');

describe('shouldAutoRecap —— 哪把成绩配得上那半屏', () => {
  const moves = [{ m: 'R', ts: 0 }];

  it('录到动作流 + 开关默认(未设) → 摊开', () => {
    expect(shouldAutoRecap({ moves }, {})).toBe(true);
  });

  it('录到动作流 + 开关显式开 → 摊开', () => {
    expect(shouldAutoRecap({ moves }, { autoRecap: true })).toBe(true);
  });

  it('开关关掉 → 再有动作流也不摊(仍可从成绩里点开)', () => {
    expect(shouldAutoRecap({ moves }, { autoRecap: false })).toBe(false);
  });

  it('没有动作流(手动 / 键盘计时)→ 不摊', () => {
    // 报告里每个数都从动作流来,没有它剩下的只是读数上已经写着的那个时间。
    expect(shouldAutoRecap({ moves: undefined }, {})).toBe(false);
    expect(shouldAutoRecap({ moves: [] }, {})).toBe(false);
  });
});

describe('AutoRecapDismissGesture', () => {
  it('ignores turns until the fullscreen recap has painted', () => {
    const gesture = new AutoRecapDismissGesture();
    expect(gesture.observe('U')).toBe(false);
    expect(gesture.observe("U'")).toBe(false);

    gesture.markDisplayed();
    expect(gesture.observe('U')).toBe(false);
    expect(gesture.observe("U'")).toBe(true);
  });

  it('accepts one adjacent inverse quarter-turn pair on any face, in either order', () => {
    for (const face of ['U', 'R', 'F', 'D', 'L', 'B']) {
      for (const [first, second] of [[face, `${face}'`], [`${face}'`, face]]) {
        const gesture = new AutoRecapDismissGesture();
        gesture.markDisplayed();
        expect(gesture.observe(first)).toBe(false);
        expect(gesture.observe(second)).toBe(true);
      }
    }
  });

  it.each([
    ['same direction', 'U', 'U'],
    ['different faces', 'U', "R'"],
    ['half turns', 'U2', 'U2'],
  ])('rejects %s', (_label, first, second) => {
    const gesture = new AutoRecapDismissGesture();
    gesture.markDisplayed();
    expect(gesture.observe(first)).toBe(false);
    expect(gesture.observe(second)).toBe(false);
  });
});

describe('复原后自动复盘', () => {
  const src = read(SOLO_VIEW);
  const recordStart = src.indexOf('const recordSolve = useCallback');
  const recordSolve = src.slice(recordStart, src.indexOf('const timer = useTimer', recordStart));
  const dismissStart = src.indexOf('const dismissAutoRecapOnMove');
  const dismissOnMove = src.slice(dismissStart, src.indexOf('subscribers.add', dismissStart));

  it('桌面继续在计时页右栏渲染复盘', () => {
    expect(src).toMatch(/<SolveRecap\b/);
    expect(src).toContain('recap={liveSolutionPanel ?? solveRecap}');
  });

  it('移动端停表后直接打开带来源标记的整屏详情', () => {
    expect(recordStart).toBeGreaterThan(0);
    expect(recordSolve).toMatch(/if \(showRecap && !isDesktop\) \{[\s\S]{0,240}setModalSolve\(\{ s: solve, idx: solveIndex, autoRecap: true \}\);/);
    expect(src).not.toMatch(/\{!isDesktop && solveRecap\}/);
  });

  it('仍是独立 chunk —— 手动计时的人不该为一份不会渲染的报告买单', () => {
    expect(src).toMatch(/dynamic\(\s*\(\)\s*=>\s*import\('\.\.\/_components\/SolveRecap'\)/);
  });

  it('该不该自动打开走 shouldAutoRecap,不在视图里另写一套判据', () => {
    expect(src).toMatch(/shouldAutoRecap\(/);
  });

  it('弹窗显示后只有同面正反扭组合会关闭自动整屏复盘', () => {
    expect(dismissStart).toBeGreaterThan(0);
    expect(dismissOnMove).toMatch(/if \(!autoRecapDismissGestureRef\.current\.observe\(move\)\) return/);
    expect(dismissOnMove).toMatch(/current\?\.autoRecap && current\.s\.id === fullscreenRecapId[\s\S]{0,80}\? \{ \.\.\.current, closeRequested: true \}/);
    expect(dismissOnMove).not.toMatch(/autoRecapInputBlockedRef\.current = false/);
    expect(dismissOnMove).not.toMatch(/setRecapId\(null\)/);
    expect(src).toMatch(/closeRequested=\{modalSolve\.closeRequested\}/);
  });

  it('弹窗首帧显示前不解锁手势，也不允许智能魔方起下一把', () => {
    const detail = read(SOLVE_MODAL);
    const sharedDetail = read(DETAIL_MODAL);
    expect(src).toContain('isInputBlocked: () => autoRecapInputBlockedRef.current');
    expect(src).toMatch(/onDisplayed=\{modalSolve\.autoRecap && !modalSolve\.simulated \? markAutoRecapDisplayed : undefined\}/);
    expect(detail).toMatch(/onEntered=\{onDisplayed\}/);
    expect(detail).not.toContain('requestAnimationFrame');
    expect(sharedDetail.match(/window\.requestAnimationFrame\(/g)).toHaveLength(2);
  });

  it('桌面右栏展开的全屏复盘也接入手势，订阅生命周期跟随弹窗', () => {
    const onFull = src.slice(src.indexOf('onFull={() => {'), src.indexOf('onDismiss={() => setRecapId(null)}'));
    expect(onFull).toContain('autoRecapDismissGestureRef.current.reset()');
    expect(onFull).toContain('autoRecapInputBlockedRef.current = true');
    expect(onFull).toContain('autoRecap: true');
    expect(src).toContain('const fullscreenRecapId = modalSolve?.autoRecap && !modalSolve.simulated ? modalSolve.s.id : null');
    expect(src).toContain('}, [fullscreenRecapId, smartCubeSoloController])');
    expect(src).not.toContain('if (isDesktop || !recapId)');
  });

  it('整屏详情完全关闭后按魔方最终状态恢复引导，不回放面板内的转动', () => {
    const resume = src.slice(src.indexOf('if (!fullscreenRecapId)'), dismissStart);
    expect(resume.indexOf('autoRecapInputBlockedRef.current = false')).toBeLessThan(
      resume.indexOf('smartCubeSoloController.syncFacelets(toFaceletString(faces))'),
    );
    expect(resume).toContain('bluetoothCubeRef.current?.getFaces()');
  });

  it('历史记录手动打开的详情没有 autoRecap 标记,不会被转动订阅误关', () => {
    expect(src).toMatch(/onRowClick=\{\(s, idx\) => setModalSolve\(\{ s, idx \}\)\}/);
    expect(dismissOnMove).toMatch(/current\?\.autoRecap/);
  });

  it('开下一把就清掉复盘标识', () => {
    expect(src).toMatch(/timer\.phase !== 'stopped'[\s\S]{0,40}setRecapId\(null\)/);
  });

  it('报告本体只有一份实现:右栏和整屏都复用 ReconstructReport', () => {
    expect(read(RECAP)).toMatch(/import\('\.\/ReconstructReport'\)/);
  });
});

describe('停表那一下不该现下载 200 KB', () => {
  const src = read(SOLO_VIEW);
  // 链上四段各自由不同文件 import() 出去,少任何一段,拧完就多等一级往返。
  const CHAIN = ['SolveRecap', 'ReconstructReport', 'SimCubeView', 'mountSimWorld'];

  for (const mod of CHAIN) {
    it(`${mod} 在预取清单里`, () => {
      expect(src).toMatch(new RegExp(`import\\('[^']*${mod}'\\)`));
    });
  }

  it('预取由「魔方连上」触发,推到空闲且有上界', () => {
    // 连了智能魔方的人下一步几乎必然是拧一把 —— 那是这条链唯一的用户。
    expect(src).toMatch(/if \(!cubeConnected\) return;[\s\S]{0,200}onIdle\(/);
    const idle = src.match(/onIdle\([\s\S]{0,600}?\{ timeout: (\d+) \}\)/);
    expect(idle, 'SoloView 的预取没有 onIdle + timeout').not.toBeNull();
    expect(Number(idle![1])).toBeLessThanOrEqual(2000);
  });
});

describe('复盘异步加载时先稳定容器', () => {
  const solo = read(SOLO_VIEW);
  const recap = read(RECAP);

  it('外层 chunk 等待期间立即渲染与正式复盘同框的占位', () => {
    expect(solo).toMatch(/import SolveRecapPlaceholder from '@cuberoot\/timer-ui\/solve-recap-placeholder'/);
    expect(solo).toMatch(/const SolveRecap = dynamic\([\s\S]{0,220}loading:\s*SolveRecapPlaceholder/);

    const placeholder = read(RECAP_PLACEHOLDER);
    expect(placeholder).toMatch(/<section className="shell-recap shell-recap-placeholder"/);
    expect(placeholder).toMatch(/<div className="shell-recap-body">[\s\S]*<SolveRecapBodyPlaceholder\s*\/>/);
  });

  it('chunk 已缓存时，每一把只用一个绘制帧稳定空容器', () => {
    const adapter = read(WEB_RECAP);
    expect(adapter).toMatch(/import \{ useEffect, useState \} from 'react'/);
    expect(adapter).toMatch(/import SolveRecapPlaceholder from '@cuberoot\/timer-ui\/solve-recap-placeholder'/);
    expect(adapter).toMatch(/revealedSolveId !== props\.solve\.id[\s\S]{0,80}<SolveRecapPlaceholder\s*\/>/);
    expect(adapter.match(/requestAnimationFrame\(/g)).toHaveLength(1);

    const placeholder = read(RECAP_PLACEHOLDER);
    expect(placeholder).not.toMatch(/placeholder-(?:line|metrics)/);
  });

  it('桌面自动复盘不在完整报告挂载时动画改变栏宽', () => {
    const css = read(fileURLToPath(import.meta.resolve('@cuberoot/timer-ui/timer-workspace.css')));
    expect(css).toContain('.timer-workspace[data-wide-layout][data-recap-open]');
    // Explicitly disabling transitions while dragging does not animate the dock.
    for (const match of css.matchAll(/transition\s*:\s*([^;}]+)/g)) {
      for (const entry of match[1].split(',')) expect(entry.trim().split(/\s+/)[0]).toMatch(/^(none|opacity|translate|visibility)$/);
    }
  });

  it('报告自身的 lazy 边界也保留正文占位', () => {
    expect(recap).toMatch(/import \{ SolveRecapBodyPlaceholder \} from '\.\/SolveRecapPlaceholder'/);
    expect(recap).toMatch(/<Suspense fallback=\{<SolveRecapBodyPlaceholder\s*\/>\}>/);
    expect(recap).not.toMatch(/<Suspense fallback=\{null\}>/);
  });

  it('占位只淡入淡出，不动画改变布局，并遵循减少动态效果偏好', () => {
    const css = read(RECAP_CSS);
    expect(css).toMatch(/\.shell-recap-placeholder\s*\{\s*pointer-events:\s*none;/);
    expect(css).toMatch(/\.shell-recap-skeleton-block\s*\{[^}]*animation:\s*recap-skeleton-pulse/);
    const pulse = css.match(/@keyframes recap-skeleton-pulse\s*\{\s*to\s*\{([^}]*)\}/)?.[1].trim();
    expect(pulse).toBe('opacity: 0.45;');
    expect(css).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{\s*\.shell-recap-skeleton-block\s*\{\s*animation:\s*none;/);
  });
});

describe('计时中那颗智能魔方留在屏幕上', () => {
  const css = read(fileURLToPath(import.meta.resolve('@cuberoot/timer-ui/live-cube.css')));

  it('专注模式对实时魔方开了例外', () => {
    // `:has(.timer-live-cube)` 精确挑出实时那一种:同一个格子的另一位租客是静态
    // 打乱图,那个照旧淡出。
    const rule = css.match(
      /\.is-solving[^{]*\.timing-surface-cube:has\(\.timer-live-cube\)\s*\{([^}]*)\}/,
    );
    expect(rule, '共享 live-cube.css 中缺少计时中保留实时魔方的规则').not.toBeNull();
    expect(rule![1]).toMatch(/opacity:\s*1/);
  });

  it('例外不越过用户显式选的「计时中隐藏全部界面」', () => {
    expect(css).toMatch(/\.is-solving:not\(\.hide-ui\)[^{]*\.timing-surface-cube:has\(\.timer-live-cube\)/);
  });

  it('留下的是魔方本身,不是它底下的校准按钮', () => {
    // 校准是拧之前摆正朝向的动作,计时中没人按它。
    expect(css).toMatch(/\.is-solving[^{]*\.live-cube-calibrate\s*\{[^}]*opacity:\s*0/);
  });
});

describe('移动端复盘不再挤压计时区', () => {
  const src = read(SOLO_VIEW);
  const shell = read(SHELL_CSS);
  const css = shell + read(RECAP_CSS);

  it('比赛来源跟随打乱滚动,不能吸附到短视口底部遮住下一把打乱', () => {
    const stripCss = read(join(ROOT, '..', 'timer-ui', 'src', 'scramble-strip.css'));
    const sourceRules = [...(css + stripCss).matchAll(/[^{}]*\.scramble-src-row[^{}]*\{([^}]*)\}/g)];
    expect(sourceRules.length).toBeGreaterThan(0);
    for (const rule of sourceRules) {
      expect(rule[1]).not.toMatch(/position:\s*(?:sticky|absolute|fixed)/);
    }
  });

  it('窄屏不再挂载内联复盘或预留垂直高度', () => {
    expect(src).not.toMatch(/\{!isDesktop && solveRecap\}/);
    expect(shell).not.toMatch(/--recap-h|:has\(> \.shell-recap\)|timer-shell:has\(\.shell-recap\)/);
  });

  it('桌面实时解法与最终复盘共用右栏，独立滚动且不撑高计时区', () => {
    expect(src).toContain('recap={liveSolutionPanel ?? solveRecap}');
    expect(src).toContain('panelOpen={Boolean(panelTab) && !liveSolutionPanel}');
    expect(src).toContain('narrowRecap={liveSolutionPanel}');
    const soloPage = read(fileURLToPath(import.meta.resolve('@cuberoot/timer-ui/TimerSoloPage')));
    expect(soloPage).toMatch(/\{!wide && narrowRecap && <div data-no-timer style=\{\{ display: 'contents' \}\}>\{narrowRecap\}<\/div>\}/);
    expect(src).toMatch(/<TimerLiveSolutionPanel[^>]*>\s*<LiveReconstructReport[\s\S]*?<\/TimerLiveSolutionPanel>/);
    const livePanel = read(join(ROOT, '..', 'timer-ui', 'src', 'live-smart-cube-attempt.tsx'));
    expect(livePanel).toContain('<div className="shell-recap-body">{children}</div>');
    const workspaceCss = read(fileURLToPath(import.meta.resolve('@cuberoot/timer-ui/timer-workspace.css')));
    expect(workspaceCss).toMatch(/\.shell-recap-rail > \.shell-recap\s*\{[^}]*height:\s*100%/);
    expect(shell).toMatch(/\.timer-shell \.timer-workspace-panel\s*\{[^}]*contain:\s*size;[^}]*max-height:\s*calc\(100dvh - var\(--page-notice-h, 0px\)\);[^}]*overflow:\s*hidden/);
    expect(shell).not.toMatch(/\.timer-shell :is\([^}]*\.shell-recap-body/);
  });

  it('页面至少填满视口，打乱和来源内容可自然撑高页面', () => {
    const shellLayout = shell.match(/\.timer-shell(?:\.timer-workspace)+\s*\{([^}]*)\}/)?.[1];
    expect(shellLayout).toBeDefined();
    expect(shellLayout).toContain('height: auto;');
    expect(shellLayout).toContain('min-height: calc(100dvh - var(--page-notice-h, 0px));');
    expect(shellLayout).toContain('overflow: visible;');
  });

  it('打乱和来源区完整展开，计时数字在后续行中排布', () => {
    const sharedSurface = read(fileURLToPath(import.meta.resolve('@cuberoot/timer-ui/timing-surface.css')));
    // Canonical flow rules now live in the shared surface consumed by all hosts.
    // Later @supports rules only override individual properties. Inspect the
    // last declaration of each property, not just the last partial rule block.
    const surfaceRules = [...sharedSurface.matchAll(/\.timing-surface--solo,\s*\.timing-surface--net\s*\{([^}]*)\}/g)];
    expect(surfaceRules.length).toBeGreaterThan(0);
    const surface = surfaceRules.map(rule => rule[1]).join('\n');
    const finalValue = (property: string) => [...surface.matchAll(new RegExp(`(?:^|[;\\s])${property}:\\s*([^;]+);`, 'g'))].at(-1)?.[1];
    expect(finalValue('flex')).toBe('1 0 auto');
    expect(surface).not.toContain('container-type: size');
    expect(finalValue('grid-template-columns')).toBe('minmax(0, 1fr)');
    expect(finalValue('grid-template-rows')).toBe('auto auto');
    expect(finalValue('align-content')).toBe('center');
    expect(finalValue('row-gap')).toBe('clamp(12px, 2dvh, 24px)');
    expect(surface).toContain('row-gap: clamp(12px, 2vh, 24px);');
    expect(sharedSurface).toMatch(/\.timing-surface:is\([^}]+\) \.timing-surface-scramble-top\s*\{[^}]*max-height:\s*none;[^}]*overflow:\s*visible/);
    expect(sharedSurface).toMatch(/\.timer-stage-source\s*\{[^}]*max-height:\s*none;[^}]*overflow:\s*visible/);
  });
});
