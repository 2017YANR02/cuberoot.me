// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import type { PlatformEntity, PlatformRouteDefinition } from '@/lib/platform-types';
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/i18n/tr', async importOriginal => ({ ...await importOriginal<object>(), useLang: () => 'zh' }));
vi.mock('@/components/AppLink', () => ({ default: ({ children }: { children: ReactNode }) => children }));
const { load } = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock('@/lib/platform-gateway', async importOriginal => ({ ...await importOriginal<object>(), loadPlatformResource: load }));
import { PlatformAdminActions } from '@/components/platform/PlatformDomainActions';

const course = { id: 'course-test', title: '测试课程', status: 'published', data: { lessons: [
  { id: 'intro', titleZh: '引言 01', status:'published', accessScope:'public' }, { id: 'trial', titleZh: '试听课 01', status:'published', accessScope:'public' },
  { id: 'core-1', titleZh: '正式课 01', status:'published', accessScope:'entitled' }, { id: 'core-2', titleZh: '正式课 02', status:'published', accessScope:'entitled' },
] } } as PlatformEntity;
afterEach(() => vi.clearAllMocks());
async function mount(entities: PlatformEntity[] = []) {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  const root = createRoot(host);
  const runAction = vi.fn().mockResolvedValue({ id: 'fake-id', code: 'TEST-ONLY-CODE' });
  await act(async () => root.render(createElement(PlatformAdminActions, {
    definition: { id: 'admin-invites' } as PlatformRouteDefinition, params: {}, entities, busy: null, runAction,
  })));
  return { host, runAction, close: () => act(async () => root.unmount()) };
}

it('grants the full course or explicitly selected locked lessons, with one learner by default', async () => {
  load.mockResolvedValue({ items: [course] });
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  const { host, runAction, close } = await mount();
  try {
    expect(load).toHaveBeenCalledOnce();
    expect(load.mock.lastCall?.[0]).toBe('admin-courses');
    expect(host.querySelector('button[type="submit"]')?.hasAttribute('disabled')).toBe(false);
    expect(host.querySelectorAll('details[open]')).toHaveLength(0);
    const form = host.querySelector('form')!;
    const scope = form.querySelectorAll('select')[1];
    const submit = () => act(async () => { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
    await submit();
    expect(runAction.mock.lastCall?.[2]).toMatchObject({ maxRedemptions: 1, expiresAt: null,
      benefit: { courseId: course.id } });
    const result = host.querySelector('.platform-invite-result')!;
    expect(result.querySelector('input[readonly]')).toBeNull();
    expect(result.querySelector<HTMLTextAreaElement>('textarea[readonly]')?.value).toBe(
      '兑换码： TEST-ONLY-CODE\n课程链接： https://cuberoot.me/zh/platform/courses/course-test',
    );
    expect(result.textContent).not.toMatch(/离开页面|保存表格/);
    expect(result.textContent).toContain('下载');
    await act(async () => { Array.from(result.querySelectorAll('button')).find(button => button.textContent === '复制')!.click(); });
    expect(writeText).toHaveBeenCalledWith('兑换码： TEST-ONLY-CODE\n课程链接： https://cuberoot.me/zh/platform/courses/course-test');
    expect(result.textContent).toContain('兑换码和课程链接已复制');
    await act(async () => { scope.value = 'lessons'; scope.dispatchEvent(new Event('change', { bubbles: true })); });
    const choices = [...host.querySelectorAll<HTMLButtonElement>('.platform-invite-lesson-options [role=switch]')];
    expect(choices).toHaveLength(2);
    expect(choices[0].getAttribute('aria-label')).toBe('正式课 01');
    expect(host.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true);
    await act(async () => choices[0].click());
    await submit();
    expect(runAction.mock.lastCall?.[2].benefit).toEqual({ courseId: course.id, lessonIds: ['core-1'] });
    expect(host.querySelector<HTMLTextAreaElement>('textarea[readonly]')?.value).toBe(
      '兑换码： TEST-ONLY-CODE\n课程链接： https://cuberoot.me/zh/platform/courses/course-test\n\n'
      + '兑换码： TEST-ONLY-CODE\n课程链接： https://cuberoot.me/zh/platform/courses/course-test',
    );
    expect(host.querySelector('textarea[readonly]')?.getAttribute('rows')).toBe('1');
    await act(async () => { scope.value = 'all'; scope.dispatchEvent(new Event('change', { bubbles: true })); });
    await submit();
    expect(runAction.mock.lastCall?.[2].benefit).toEqual({ courseId: course.id });
  } finally { await close(); }
});

it('presents existing records in everyday language and keeps management folded', async () => {
  load.mockResolvedValue({ items: [course] });
  const { host, close } = await mount([
    { id: 'first', title: '正式课测试', status: 'active', data: { distributionType: 'invitation', maxRedemptions: 1, redemptionCount: 1, benefitSnapshot: { courseId: course.id, lessonIds: ['core-1', 'core-2'] } } },
    { id: 'second', title: '试听测试', status: 'active', data: { expiresAt: '2020-01-01T00:00:00Z', redemptionCount: 0 } },
  ] as PlatformEntity[]);
  try {
    const records = host.querySelector('.platform-invite-records')!;
    expect(records.textContent).toContain('已用完');
    expect(records.textContent).toContain('已用 1 / 1 次');
    expect(records.textContent).toContain('已过期');
    expect(records.textContent).not.toMatch(/distributionType|invitation|benefitSnapshot|course-test|expiresAt|createdAt|revokedReason/);
    expect(records.querySelectorAll('details[open]')).toHaveLength(0);
    const actions = records.querySelector('.platform-domain-form .platform-write-actions')!;
    expect(Array.from(actions.querySelectorAll('button'), button => button.textContent)).toEqual(['保存', '删除']);
    expect(actions.querySelectorAll('button')[1].type).toBe('button');
    expect(records.textContent).not.toContain('停用并归档');
    expect(records.querySelector('textarea')).toBeNull();
    expect(records.querySelectorAll('.platform-invite-record')).toHaveLength(2);
    expect(records.querySelectorAll('.platform-invite-status[data-available="false"]')).toHaveLength(2);
    expect(records.querySelectorAll('.platform-invite-meta')[1].textContent).toMatch(/\d{4}-\d{2}-\d{2} \d{2}:\d{2} 到期/);
    expect(host.querySelector('input[type="datetime-local"]')).toBeNull();
    expect(host.querySelectorAll('.platform-invite-expiry .date-input')).toHaveLength(4);
    expect(host.querySelector<HTMLInputElement>('input[type="time"]')?.disabled).toBe(true);
  } finally { await close(); }
});

it('has no restricted lessons to select on an entirely public course', async () => {
  const trialOnly = { ...course, data: { lessons: [{ id: 'trial-only', titleZh: '试听课 01', status:'published', accessScope:'public' }] } } as PlatformEntity;
  load.mockResolvedValue({ items: [trialOnly] });
  const { host, runAction, close } = await mount();
  try {
    expect(host.querySelectorAll('select')[1].value).toBe('all');
    expect(host.querySelector<HTMLOptionElement>('option[value="lessons"]')?.disabled).toBe(true);
    expect(host.querySelector('button[type="submit"]')?.hasAttribute('disabled')).toBe(false);
    await act(async () => { host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
    expect(runAction.mock.lastCall?.[2].benefit).toEqual({ courseId: trialOnly.id });
  } finally { await close(); }
});

it('requires confirmation to delete only the selected invitation without submitting its settings', async () => {
  load.mockResolvedValue({ items: [course] });
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  const { host, runAction, close } = await mount([
    { id: 'delete-target', title: '待删除正式课', status: 'active' },
    { id: 'keep-target', title: '保留试听课', status: 'active' },
  ] as PlatformEntity[]);
  try {
    const button = Array.from(host.querySelectorAll('button')).find(button => button.textContent === '删除')!;
    await act(async () => button.click());
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('待删除正式课'));
    expect(runAction).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    await act(async () => button.click());
    expect(runAction).toHaveBeenCalledExactlyOnceWith('admin-delete', 'delete-target', undefined);
    // No optimistic removal: the list changes only after the parent reloads persisted data.
    expect(host.querySelectorAll('.platform-invite-record')).toHaveLength(2);
  } finally { confirm.mockRestore(); await close(); }
});

it('hides archived invitations after reload but retains physical-bundle audit controls', async () => {
  load.mockResolvedValue({ items: [course] });
  const { host, close } = await mount([
    { id: 'archived', title: '已删除记录', status: 'archived' },
    { id: 'physical', title: '实体赠课记录', status: 'archived', data: { distributionType: 'physical_bundle' } },
  ] as PlatformEntity[]);
  try {
    const records = host.querySelector('.platform-invite-records')!;
    expect(records.textContent).not.toContain('已删除记录');
    expect(records.textContent).toContain('实体赠课记录');
    expect(Array.from(records.querySelectorAll('button')).some(button => button.textContent === '删除')).toBe(false);
  } finally { await close(); }
  const empty = await mount([{ id: 'archived', title: '已删除记录', status: 'archived' }] as PlatformEntity[]);
  try {
    expect(empty.host.querySelectorAll('.platform-invite-record')).toHaveLength(0);
    expect(empty.host.textContent).toContain('还没有兑换码。');
  } finally { await empty.close(); }
});

it('rejects expired new codes and invalid learner limits without sending requests', async () => {
  load.mockResolvedValue({ items: [course] });
  const { host, runAction, close } = await mount();
  try {
    const form = host.querySelector('form')!;
    const expires = form.querySelector<HTMLInputElement>('[name="expiresAt"]')!;
    const maximum = form.querySelector<HTMLInputElement>('[name="maxRedemptions"]')!;
    expires.value = '2020-01-01T00:00';
    await act(async () => { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
    expect(host.textContent).toContain('请选择将来的到期时间');
    expires.value = '';
    maximum.value = '0';
    await act(async () => { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
    expect(host.textContent).toContain('可用人数请填写正整数');
    expect(runAction).not.toHaveBeenCalled();
  } finally { await close(); }
});
