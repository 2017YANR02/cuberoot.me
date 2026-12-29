// @vitest-environment jsdom
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import {
  ReportDetailPanel,
  ReportEditor,
  WorkspaceProvider,
  workspaceText,
  type WorkReport,
  type WorkspaceHost,
} from '@app-foundation/workspace-ui';
import Communication from '@/app/[lang]/workspace/Communication';
import { ReportProgressContent } from '@/app/[lang]/workspace/ReportProgressContent';
import { ReportProgressEditor } from '@/app/[lang]/workspace/ReportProgressEditor';
import { WorkspaceButton, WorkspaceDialog } from '@/app/[lang]/workspace/WorkspaceControls';
import { DateInput } from '@/components/DateInput';
import {
  isSafeProgressHref,
  normalizeProgressHref,
  parseProgressMarkdown,
  progressFirstLinePlainText,
  progressMarkdownToTipTap,
  progressToPlainText,
  resolveProgressHref,
  tipTapToProgressMarkdown,
} from '@/app/[lang]/workspace/report-progress-markdown';

let currentLang: 'zh' | 'en' = 'zh';
vi.mock('@/hooks/useT', () => ({
  useT: () => (zh: string, en: string) => (currentLang === 'zh' ? zh : en),
}));
vi.mock('@/i18n/tr', async importOriginal => ({
  ...await importOriginal<object>(),
  useLang: () => currentLang,
}));

describe('report-progress-markdown', () => {
  it('validates, normalizes, and resolves site paths and external URLs safely', () => {
    expect(normalizeProgressHref('/timer')).toBe('/timer');
    expect(normalizeProgressHref('/zh/sim?tab=hands#top')).toBe('/zh/sim?tab=hands#top');
    expect(normalizeProgressHref('https://dev.cuberoot.me/timer')).toBe('https://dev.cuberoot.me/timer');
    expect(normalizeProgressHref('cuberoot.me/recon')).toBe('https://cuberoot.me/recon');
    expect(normalizeProgressHref('localhost:3000/timer')).toBe('http://localhost:3000/timer');

    expect(normalizeProgressHref('javascript:alert(1)')).toBeNull();
    expect(normalizeProgressHref('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(normalizeProgressHref('//evil.example/phish')).toBeNull();
    expect(normalizeProgressHref('/\\evil.example')).toBeNull();
    expect(normalizeProgressHref('not a url')).toBeNull();
    expect(isSafeProgressHref('javascript:alert(1)')).toBe(false);
    expect(isSafeProgressHref('//evil.example')).toBe(false);

    expect(resolveProgressHref('/timer', 'zh')).toBe('/zh/timer');
    expect(resolveProgressHref('/timer', 'en')).toBe('/timer');
    expect(resolveProgressHref('/en/timer', 'zh')).toBe('/en/timer');
    expect(resolveProgressHref('/zh/timer', 'en')).toBe('/zh/timer');
    expect(resolveProgressHref('/tools/cstimer/', 'zh')).toBe('/tools/cstimer/');
    expect(resolveProgressHref('https://dev.cuberoot.me/timer', 'zh')).toBe('https://dev.cuberoot.me/timer');
  });

  it('preserves existing single-newline reports, ampersands, slashes, and underscores losslessly', () => {
    const legacy = [
      'feat:',
      '/timer ios DCtimer数据导入教程',
      '/timer 智能魔方阶段圆环 & 转动反馈声效',
      '/login 注册/授权引导流程优化',
      'fix workspace_reports & pseudo_f2leo',
    ].join('\n');

    const doc = progressMarkdownToTipTap(legacy);
    expect(tipTapToProgressMarkdown(doc)).toBe(legacy);
    expect(parseProgressMarkdown(legacy)).toHaveLength(5);
  });

  it('round-trips links, formatting, lists, and extracts clean plain text', () => {
    const md = [
      'feat:',
      '/timer [ios DCtimer数据导入教程](/timer)',
      '- **重点** [智能魔方阶段圆环](https://dev.cuberoot.me/timer) & `audio`',
      '- ~~旧方案~~ *新方案*',
      '',
      '参考 https://cuberoot.me/sim。',
    ].join('\n');

    const doc = progressMarkdownToTipTap(md);
    expect(tipTapToProgressMarkdown(doc)).toBe([
      'feat:',
      '/timer [ios DCtimer数据导入教程](/timer)',
      '- **重点** [智能魔方阶段圆环](https://dev.cuberoot.me/timer) & `audio`',
      '- ~~旧方案~~ *新方案*',
      '',
      '参考 [https://cuberoot.me/sim](https://cuberoot.me/sim)。',
    ].join('\n'));

    expect(progressFirstLinePlainText('/timer [ios DCtimer数据导入教程](/timer)\n第二行')).toBe('/timer ios DCtimer数据导入教程');
    expect(progressToPlainText('**重点** [教程](https://cuberoot.me/tim…')).toBe('重点 教程');
  });

  it('strips unsafe markdown links down to plain text', () => {
    const blocks = parseProgressMarkdown('点击 [恶意链接](javascript:alert(1)) 和 [协议相对](//evil.example)');
    expect(blocks).toEqual([{
      type: 'paragraph',
      content: [{
        type: 'text',
        text: '点击 恶意链接 和 协议相对',
        marks: [],
      }],
    }]);
  });
});

describe('ReportProgressEditor and ReportProgressContent integration', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    currentLang = 'zh';
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
  });

  it('inserts a link in ReportEditor, saves markdown, and renders clickable links in detail and chat views', async () => {
    const calls: { action: string; body: unknown }[] = [];
    const report: WorkReport = {
      id: 'rep-1',
      memberId: 1,
      name: 'Alex',
      workDate: '2026-12-28',
      startHour: 14,
      endHour: 22,
      status: 'submitted',
      visibility: 'company',
      version: 3,
      progress: 'feat:\n/timer [DCtimer数据导入教程](/timer)',
      resultUrl: '',
      help: '',
      next: '',
      createdAt: 1,
      updatedAt: 1,
      canEdit: true,
    };

    const host: WorkspaceHost = {
      api: async <T>(action: string, body?: unknown): Promise<T> => {
        if (body !== undefined) {
          calls.push({ action, body });
          if (action === 'report') report.progress = (body as { progress: string }).progress;
          return { id: report.id, version: report.version + 1 } as T;
        }
        if (action.startsWith('detail?')) {
          return {
            report,
            comments: [],
            revisions: [
              { version: 3, createdAt: 2, snapshot: report },
              { version: 2, createdAt: 1, snapshot: { ...report, progress: '旧版 [模拟器](/sim)' } },
            ],
          } as T;
        }
        if (action.startsWith('posts?')) {
          return {
            posts: [{
              id: 'report:rep-1',
              memberId: 1,
              name: 'Alex',
              kind: 'update',
              title: '',
              body: report.progress,
              link: '',
              workDate: report.workDate,
              startHour: 14,
              endHour: 22,
              resolved: false,
              pinned: false,
              createdAt: '1700000000000',
              replyCount: 0,
            }],
            pinned: [],
            hasMore: false,
          } as T;
        }
        return {} as T;
      },
      navigate: vi.fn(),
      Link: props => h('a', props),
      Button: WorkspaceButton,
      Dialog: WorkspaceDialog,
      DateInput,
      ProgressInput: ReportProgressEditor,
      ProgressContent: ReportProgressContent,
      t: text => workspaceText(currentLang, text),
    };

    // 1. Detail page renders clickable localized link in new tab (both current progress and revision history).
    await act(async () => {
      root.render(h(NuqsTestingAdapter, {
        hasMemory: true,
        children: h(WorkspaceProvider, {
          host,
          children: h(ReportDetailPanel, { actor: { kind: 'staff', id: 1, role: 'member', name: 'Alex' }, id: report.id }),
        }),
      }));
    });
    const detailLink = container.querySelector<HTMLAnchorElement>('.workspace-progress-rich a.workspace-progress-link');
    expect(detailLink?.textContent).toContain('DCtimer数据导入教程');
    expect(detailLink?.getAttribute('href')).toBe('/zh/timer');
    expect(detailLink?.getAttribute('target')).toBe('_blank');
    expect(detailLink?.getAttribute('rel')).toBe('noopener noreferrer');

    const revisionLink = container.querySelector<HTMLAnchorElement>('.staff-revision a.workspace-progress-link');
    expect(revisionLink?.getAttribute('href')).toBe('/zh/sim');

    // 2. Standalone ReportEditor inserts a new link through the inline link bar and submits Markdown.
    await act(async () => {
      root.render(h(NuqsTestingAdapter, {
        hasMemory: true,
        children: h(WorkspaceProvider, {
          host,
          children: h(ReportEditor, { report: { ...report, progress: '' } }),
        }),
      }));
    });
    const insertButton = [...container.querySelectorAll<HTMLButtonElement>('button')].find(btn => btn.textContent?.includes('插入链接'))!;
    expect(insertButton).toBeDefined();
    await act(async () => insertButton.click());

    const textInput = container.querySelector<HTMLInputElement>('.workspace-progress-link-bar input[type="text"]:not([inputmode])')!;
    const urlInput = container.querySelector<HTMLInputElement>('.workspace-progress-link-bar input[inputmode="url"]')!;
    const setValue = (el: HTMLInputElement, val: string) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };

    // Rejects unsafe URL first without closing the link bar.
    await act(async () => {
      setValue(textInput, '查看模拟器');
      setValue(urlInput, 'javascript:alert(1)');
    });
    const applyButton = container.querySelector<HTMLButtonElement>('.workspace-progress-link-apply')!;
    await act(async () => applyButton.click());
    expect(container.querySelector('.workspace-progress-link-error')).not.toBeNull();

    // Accepts a site path and inserts the link.
    await act(async () => setValue(urlInput, '/sim'));
    await act(async () => applyButton.click());
    expect(container.querySelector('.workspace-progress-link-bar')).toBeNull();

    const saveButton = [...container.querySelectorAll<HTMLButtonElement>('button[type="submit"]')].find(btn => btn.textContent?.includes('保存修改'))!;
    await act(async () => saveButton.click());
    expect(calls.at(-1)).toMatchObject({
      action: 'report',
      body: { id: 'rep-1', progress: '[查看模拟器](/sim)' },
    });

    // 3. Communication feed update card renders the saved link as clickable in a new tab.
    await act(async () => {
      root.render(h(NuqsTestingAdapter, {
        hasMemory: true,
        children: h(WorkspaceProvider, {
          host,
          children: h(Communication, {
            administrator: false,
            actor: { kind: 'staff', id: 1, role: 'member', name: 'Alex' },
            directory: [],
          }),
        }),
      }));
    });
    const chatLink = container.querySelector<HTMLAnchorElement>('.communication-card[data-kind="update"] a.workspace-progress-link');
    expect(chatLink?.textContent).toContain('查看模拟器');
    expect(chatLink?.getAttribute('href')).toBe('/zh/sim');
    expect(chatLink?.getAttribute('target')).toBe('_blank');
  });
});
