// @vitest-environment jsdom

import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { TeachingOrganizationAccess } from '@/lib/teaching-saas-api';
import OrganizationStudentPackagesPage from '@/app/[lang]/org/[orgSlug]/students/[studentId]/packages/page';

const mocks = vi.hoisted(() => ({
  school: {} as TeachingOrganizationAccess, student: vi.fn(), products: vi.fn(), packages: vi.fn(), ledger: vi.fn(),
  issue: vi.fn(), refund: vi.fn(), reverse: vi.fn(),
}));
vi.mock('next/navigation', () => ({ useParams: () => ({ orgSlug: mocks.school.slug, studentId: 'student' }) }));
vi.mock('@/hooks/useT', () => ({ useT: () => translate }));
function translate(zh: string) { return zh; }
vi.mock('@/components/AppLink', () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => createElement('a', { href }, children),
}));
vi.mock('@/app/[lang]/org/_components/OrgWorkspace', () => ({
  default: ({ children }: { children: (org: TeachingOrganizationAccess) => ReactNode }) => children(mocks.school),
}));
vi.mock('@/lib/teaching-saas-api', async () => ({
  TeachingApiError: (await import('@/lib/teaching/errors')).TeachingApiError,
  getTeachingStudent: mocks.student, listTeachingPackageProducts: mocks.products, listTeachingStudentPackages: mocks.packages,
  listTeachingStudentPackageLedger: mocks.ledger, createTeachingStudentPackage: mocks.issue,
  refundTeachingStudentPackage: mocks.refund, reverseTeachingCreditLedgerEntry: mocks.reverse,
}));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let root: Root;
let host: HTMLDivElement;
const render = () => act(async () => root.render(createElement(NuqsTestingAdapter, {
  children: createElement(OrganizationStudentPackagesPage),
})));
const page = (item: object) => ({ items: [item], total: 1, page: 1, pageSize: 25 });
const click = (label: string) => act(async () => {
  const button = [...host.querySelectorAll('button')].find(b => b.textContent === label);
  expect(button, label).toBeDefined();
  button!.click();
});
beforeEach(() => {
  vi.resetAllMocks();
  mocks.school = { id: 'org-1', slug: 'riverside', name: '课堂', timezone: 'Asia/Shanghai', status: 'active', version: 1, role: 'finance' };
  mocks.student.mockResolvedValue({ displayName: '学员甲', status: 'active' });
  mocks.products.mockResolvedValue(page({ id: 'product', name: '进阶', status: 'active', totalCredits: 24 }));
  mocks.packages.mockResolvedValue(page({ id: 'pack', productName: '三阶入门', remainingCredits: 5, entitledCredits: 8, status: 'active' }));
  mocks.ledger.mockResolvedValue(page({ id: '1', entryType: 'refund', delta: -3, createdAt: '2026-12-19T15:00:00.000Z' }));
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  for (const mutation of [mocks.issue, mocks.refund, mocks.reverse]) expect(mutation).not.toHaveBeenCalled();
});

it('allows finance to open a ledger and correction forms without reading the student profile', async () => {
  await render();
  expect(mocks.packages).toHaveBeenCalledExactlyOnceWith('riverside', 'student', 1, 25);
  expect(mocks.student).not.toHaveBeenCalled();
  expect(mocks.products).not.toHaveBeenCalled();
  expect(host.textContent).toContain('剩余 5 / 8');
  expect(host.textContent).not.toMatch(/学员甲|查看学员资料|发放课包/);
  await click('查看流水');
  expect(mocks.ledger).toHaveBeenCalledExactlyOnceWith('riverside', 'pack', 1, 25);
  await click('冲正此笔');
  expect(host.textContent).toContain('确认冲正');
  await click('取消');
  await click('登记课时退款');
  expect(host.querySelector('input[name="credits"]')?.getAttribute('max')).toBe('5');
});

it.each(['owner', 'admin'] as const)('preserves %s profile and active-student issuance, clearing both on role change', async role => {
  mocks.school.role = role;
  await render();
  expect(mocks.student).toHaveBeenCalledExactlyOnceWith('riverside', 'student');
  expect(host.textContent).toContain('学员甲的课包');
  expect(host.textContent).toContain('发放课包');
  expect(host.querySelector('a')?.getAttribute('href')).toBe('/org/riverside/students/student');
  mocks.school = { ...mocks.school, role: 'finance' };
  await render();
  expect(host.textContent).not.toMatch(/学员甲|查看学员资料|发放课包/);
  expect(mocks.student).toHaveBeenCalledOnce();
  expect(host.textContent).toContain('三阶入门');
});

it.each(['viewer', 'teacher', 'assistant'] as const)('does not request packages or student details for %s', async role => {
  mocks.school.role = role;
  await render();
  expect(host.querySelector('[role="alert"]')?.textContent).toContain('没有查看课包的权限');
  for (const request of [mocks.student, mocks.products, mocks.packages, mocks.ledger]) expect(request).not.toHaveBeenCalled();
});

it.each(['suspended', 'archived'] as const)('allows ledger reads without mutations in %s schools', async status => {
  mocks.school = { ...mocks.school, status, role: 'owner' };
  await render();
  await click('查看流水');
  expect(mocks.ledger).toHaveBeenCalledOnce();
  expect(mocks.products).not.toHaveBeenCalled();
  expect(host.textContent).not.toMatch(/登记课时退款|发放课包|冲正此笔/);
});
