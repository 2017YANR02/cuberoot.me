import { PLATFORM_INSTRUCTOR_PLEDGE_VERSION } from '@cuberoot/shared/platform';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { platformDate, commerceDateTime } from '@/lib/platform-commerce-format';
import { loadLegacyCourseLessonAccess } from '@/lib/platform-course-catalog';
import {
  executePlatformAction,
  loadPlatformLessonMedia,
  loadPlatformMembershipPlans,
  loadPlatformMemberships,
  loadPlatformPrivacyConsents,
  loadPlatformResource,
  localizePlatformEntity,
  PLATFORM_PRIVACY_POLICY_VERSION,
  PLATFORM_ACTION_LABELS,
} from '@/lib/platform-gateway';
import {
  fillPlatformParams,
  platformParentHref,
  matchPlatformRoute,
  resolvePlatformCanonicalPath,
  PLATFORM_PUBLIC_NAV,
  PLATFORM_ROUTES,
  PLATFORM_CANONICAL_REWRITES,
} from '@/lib/platform-routes';
import { isPlatformPaymentAttemptResult } from '@/lib/platform-types';
import { isRetiredRoute } from '@/lib/retired-routes';
import { proxy } from '../proxy';
import type {
  PlatformActionId,
  PlatformActionInput,
  PlatformResource,
  PlatformRouteDefinition,
} from '@/lib/platform-types';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const manifest = JSON.parse(readFileSync(join(REPO, 'docs', 'product', 'platform', 'platform-capability-manifest.json'), 'utf8')) as {
  capabilities: Array<{ kind: string; mappings: [string, string][] }>;
};

function segmentsForTarget(target: string): string[] {
  return target
    .replace(/^\/platform\/?/, '')
    .split('/')
    .filter(Boolean)
    .map((part) => /^\[[^\]]+\]$/.test(part) ? 'sample-id' : part);
}

function response(body: unknown = { ok: true }): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function requestPath(input: RequestInfo | URL): string {
  return new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url).pathname
    + new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url).search;
}

const defaultRoute = PLATFORM_ROUTES.find((route) => route.id === 'course-detail')!;
const routeById = (id: string): PlatformRouteDefinition => PLATFORM_ROUTES.find((route) => route.id === id)!;

interface ActionContract {
  action: PlatformActionId;
  route?: string;
  input?: Omit<PlatformActionInput, 'action'>;
  method: string;
  path: string;
  body?: Record<string, unknown>;
}

const actionContracts: ActionContract[] = [
  { action: 'favorite', input: { resourceId: 'resource id', payload: { targetType: 'course', active: true } }, method: 'PUT', path: '/v1/platform/me/favorites/resource%20id' },
  { action: 'wishlist', input: { resourceId: 'resource id', payload: { active: true } }, method: 'PUT', path: '/v1/platform/me/wishlist/resource%20id' },
  { action: 'save-note', input: { resourceId: 'lesson id', payload: { contentMarkdown: 'note' } }, method: 'PUT', path: '/v1/platform/me/notes/lesson%20id' },
  { action: 'delete-note', input: { resourceId: 'note id' }, method: 'DELETE', path: '/v1/platform/me/notes/note%20id' },
  { action: 'update-progress', input: { resourceId: 'lesson id', payload: { progressPercent: 50 } }, method: 'PUT', path: '/v1/platform/me/progress/lesson%20id' },
  { action: 'submit-quiz', input: { resourceId: 'lesson id', payload: { quizId: 'quiz-1', answers: { question1: ['choice1'] } } }, method: 'POST', path: '/v1/platform/learning/lessons/lesson%20id/quiz' },
  { action: 'enroll', input: { resourceId: 'course id' }, method: 'POST', path: '/v1/platform/courses/course%20id/enrollment' },
  { action: 'create-order', input: { payload: { sellableType: 'course', sellableId: 'course-1', quantity: 1, expectedCurrency: 'CNY', expectedTotalAmountMinor: 1200 } }, method: 'POST', path: '/v1/platform/orders' },
  { action: 'start-payment', input: { resourceId: 'order id', payload: { provider: 'wechat' } }, method: 'POST', path: '/v1/platform/orders/order%20id/payment-attempts' },
  { action: 'cancel-order', input: { resourceId: 'order id' }, method: 'POST', path: '/v1/platform/orders/order%20id/cancel' },
  { action: 'apply-instructor', input: { payload: { experience: 'Teaching', specialties: ['3x3'], contact: 'mail@example.com', pledgeAccepted: true, pledgeVersion: PLATFORM_INSTRUCTOR_PLEDGE_VERSION } }, method: 'POST', path: '/v1/platform/instructor/applications' },
  { action: 'withdraw-instructor-application', route: 'teacher-apply', input: { resourceId: 'application id' }, method: 'POST', path: '/v1/platform/instructor/applications/application%20id/withdraw' },
  { action: 'archive-instructor', route: 'teacher-apply', input: {}, method: 'POST', path: '/v1/platform/instructor/archive' },
  { action: 'link-instructor-profile', route: 'instructor-profile', input: { payload: { teacherEntryId: 7 } }, method: 'POST', path: '/v1/platform/instructor/profile-link' },
  { action: 'initialize-instructor-profile', route: 'instructor-profile', input: {}, method: 'POST', path: '/v1/platform/instructor/profile' },
  { action: 'save-instructor-course', route: 'instructor-course', input: { resourceId: 'course id', payload: { titleZh: '课程' } }, method: 'PATCH', path: '/v1/platform/instructor/courses/course%20id' },
  { action: 'save-instructor-course', route: 'instructor-courses', input: { payload: { titleZh: '课程' } }, method: 'POST', path: '/v1/platform/instructor/courses' },
  { action: 'save-instructor-course', route: 'instructor-course', input: { resourceId: 'course id', payload: { status: 'published' } }, method: 'PATCH', path: '/v1/platform/instructor/courses/course%20id', body: { status: 'published' } },
  { action: 'admin-save', route: 'admin-course', input: { resourceId: 'course id', payload: { isPublic: false } }, method: 'PATCH', path: '/v1/platform/admin/courses/course%20id', body: { isPublic: false } },
  { action: 'save-course-quiz', route: 'instructor-lesson-edit', input: { resourceId: 'course id', payload: { lessonId: 'lesson id', quizId: 'quiz id', status: 'published' } }, method: 'PATCH', path: '/v1/platform/instructor/courses/course%20id/lessons/lesson%20id/quizzes/quiz%20id', body: { status: 'published' } },
  { action: 'hide-course-review', route: 'admin-course', input: { resourceId: 'course id', payload: { reviewId: 'review id', note: 'Violation' } }, method: 'PATCH', path: '/v1/platform/admin/courses/course%20id/reviews/review%20id', body: { note: 'Violation' } },
  { action: 'delete-course', route: 'instructor-course', input: { resourceId: 'course id' }, method: 'DELETE', path: '/v1/platform/instructor/courses/course%20id' },
  { action: 'save-course-lesson', route: 'instructor-course', input: { resourceId: 'course id', payload: { titleZh: '课时' } }, method: 'POST', path: '/v1/platform/instructor/courses/course%20id/lessons' },
  { action: 'save-course-lesson', route: 'instructor-course', input: { resourceId: 'course id', payload: { lessonId: 'lesson id', status: 'published' } }, method: 'PATCH', path: '/v1/platform/instructor/courses/course%20id/lessons/lesson%20id', body: { status: 'published', publishCourseWithLesson: true } },
  { action: 'save-course-lesson', route: 'instructor-course', input: { resourceId: 'course id', payload: { lessonId: 'lesson id', status: 'working_draft' } }, method: 'PATCH', path: '/v1/platform/instructor/courses/course%20id/lessons/lesson%20id', body: { status: 'working_draft' } },
  { action: 'delete-course-lesson', route: 'instructor-course', input: { resourceId: 'course id', payload: { lessonId: 'lesson id' } }, method: 'DELETE', path: '/v1/platform/instructor/courses/course%20id/lessons/lesson%20id' },
  { action: 'save-course-quiz', route: 'instructor-course', input: { resourceId: 'course id', payload: { lessonId: 'lesson id', titleZh: '测验', questions: [] } }, method: 'POST', path: '/v1/platform/instructor/courses/course%20id/lessons/lesson%20id/quizzes' },
  { action: 'delete-course-quiz', route: 'instructor-course', input: { resourceId: 'course id', payload: { lessonId: 'lesson id', quizId: 'quiz id' } }, method: 'DELETE', path: '/v1/platform/instructor/courses/course%20id/lessons/lesson%20id/quizzes/quiz%20id' },
  { action: 'issue-certificate', input: { payload: { entitlementId: 'entitlement-1' } }, method: 'POST', path: '/v1/platform/instructor/certificates' },
  { action: 'submit-review', input: { resourceId: 'course id', payload: { rating: 5 } }, method: 'POST', path: '/v1/platform/courses/course%20id/reviews' },
  { action: 'check-in', input: { payload: { localDate: '2026-08-22' } }, method: 'POST', path: '/v1/platform/me/checkins' },
  { action: 'save-shipping-address', input: { resourceId: 'address id', payload: { recipientName: 'Cube', countryCode: 'CN' } }, method: 'PATCH', path: '/v1/platform/me/shipping-addresses/address%20id' },
  { action: 'delete-shipping-address', input: { resourceId: 'address id' }, method: 'DELETE', path: '/v1/platform/me/shipping-addresses/address%20id' },
  { action: 'admin-save', route: 'admin-coupons', input: { resourceId: 'coupon id', payload: { code: 'SAVE' } }, method: 'PATCH', path: '/v1/platform/admin/coupons/coupon%20id' },
  { action: 'admin-delete', route: 'admin-coupons', input: { resourceId: 'coupon id' }, method: 'DELETE', path: '/v1/platform/admin/coupons/coupon%20id' },
  { action: 'admin-review', route: 'admin-application', input: { resourceId: 'application id', payload: { decision: 'approved' } }, method: 'POST', path: '/v1/platform/admin/instructor-applications/application%20id/decision' },
  { action: 'admin-payout', route: 'admin-payouts', input: { resourceId: 'payout id', payload: { providerReference: 'provider-1' } }, method: 'POST', path: '/v1/platform/admin/instructor-payouts/payout%20id/paid' },
  { action: 'admin-payout-generate', route: 'admin-payouts', input: { payload: { instructorId: 'instructor-1', currency: 'CNY' } }, method: 'POST', path: '/v1/platform/admin/instructor-payouts/generate' },
  { action: 'admin-payout-refresh', route: 'admin-payouts', input: { resourceId: 'payout id' }, method: 'POST', path: '/v1/platform/admin/instructor-payouts/payout%20id/refresh-wechat' },
  { action: 'admin-payout-approve', route: 'admin-payouts', input: { resourceId: 'payout id' }, method: 'POST', path: '/v1/platform/admin/instructor-payouts/payout%20id/approve' },
  { action: 'redeem-invite', input: { payload: { code: 'INVITE' } }, method: 'POST', path: '/v1/platform/invites/redeem' },
  { action: 'admin-invite-batch', route: 'admin-invites', input: { payload: { courseId: 'course-1', count: 20, batchReference: 'DY-A' } }, method: 'POST', path: '/v1/platform/admin/invites/batch' },
  { action: 'admin-invite-order', route: 'admin-invites', input: { resourceId: 'invite id', payload: { externalOrderReference: 'order-1' } }, method: 'PATCH', path: '/v1/platform/admin/invites/invite%20id/order-reference' },
  { action: 'admin-invite-revoke', route: 'admin-invites', input: { resourceId: 'invite id', payload: { reason: 'returned' } }, method: 'POST', path: '/v1/platform/admin/invites/invite%20id/revoke' },
  { action: 'qr-duplicate', route: 'admin-qr-detail', input: { resourceId: 'qr id' }, method: 'POST', path: '/v1/platform/admin/qr/qr%20id/duplicate' },
  { action: 'qr-card-job', route: 'admin-qr', input: { payload: { qrIds: ['qr-1'] } }, method: 'POST', path: '/v1/platform/admin/qr/card-jobs' },
  { action: 'qr-toggle', route: 'admin-qr-detail', input: { resourceId: 'qr id', payload: { disabled: true } }, method: 'PATCH', path: '/v1/platform/admin/qr/qr%20id/disabled' },
  { action: 'qr-template-restore', route: 'admin-qr-prompts', input: { resourceId: 'prompt id' }, method: 'POST', path: '/v1/platform/admin/qr/prompts/prompt%20id/restore' },
  { action: 'qr-template-purge', route: 'admin-qr-prompts', input: { resourceId: 'prompt id' }, method: 'DELETE', path: '/v1/platform/admin/qr/prompts/prompt%20id/purge' },
  { action: 'qr-template-reorder', route: 'admin-qr-prompts', input: { payload: { orderedIds: ['prompt-1'] } }, method: 'POST', path: '/v1/platform/admin/qr/prompts/reorder' },
  { action: 'admin-refund', route: 'admin-order', input: { resourceId: 'order id', payload: { reasonCode: 'customer_request', providerRefundId: 'refund-1', evidenceReference: 'ticket-1' } }, method: 'POST', path: '/v1/platform/admin/orders/order%20id/refund' },
  { action: 'admin-ship-order-item', route: 'admin-order', input: { resourceId: 'order id', payload: { itemId: 'item id', quantity: 2, externalReference: 'shipment-1', carrier: 'carrier', trackingNumber: 'tracking', note: 'note' } }, method: 'POST', path: '/v1/platform/admin/orders/order%20id/items/item%20id/ship', body: { quantity: 2, externalReference: 'shipment-1', carrier: 'carrier', trackingNumber: 'tracking', note: 'note' } },
  { action: 'admin-deliver-order-item', route: 'admin-order', input: { resourceId: 'order id', payload: { itemId: 'item id', quantity: 1, externalReference: 'delivery-1' } }, method: 'POST', path: '/v1/platform/admin/orders/order%20id/items/item%20id/deliver', body: { quantity: 1, externalReference: 'delivery-1' } },
  { action: 'admin-return-order-item', route: 'admin-order', input: { resourceId: 'order id', payload: { itemId: 'item id', quantity: 1, externalReference: 'return-1' } }, method: 'POST', path: '/v1/platform/admin/orders/order%20id/items/item%20id/return', body: { quantity: 1, externalReference: 'return-1' } },
  { action: 'admin-reconcile-run', route: 'admin-reconcile', input: { payload: { provider: 'stripe', statementText: 'row' } }, method: 'POST', path: '/v1/platform/admin/reconciliation/runs' },
  { action: 'admin-reconcile', route: 'admin-reconcile', input: { resourceId: 'entry id', payload: { resolution: 'matched' } }, method: 'POST', path: '/v1/platform/admin/reconciliation/entry%20id/resolve' },
  { action: 'save-privacy-consent', route: 'account-privacy', input: { payload: { purpose: 'analytics', status: 'granted', policyVersion: PLATFORM_PRIVACY_POLICY_VERSION, source: 'account' } }, method: 'POST', path: '/v1/platform/me/privacy/consents' },
];

afterEach(() => vi.unstubAllGlobals());

describe('Platform route conservation', () => {
  it('keeps uncached detail reads outside the static fallback and drops hidden course titles', async () => {
    const course = await import('@/app/[lang]/platform/courses/[id]/page');
    const teacher = await import('@/app/[lang]/platform/teachers/[id]/page');
    for (const route of [course, teacher]) {
      expect(route.dynamic).toBe('force-dynamic');
      expect(route).not.toHaveProperty('generateStaticParams');
    }
    const fetcher = vi.fn()
      .mockResolvedValueOnce(response({ course: { titleZh: '三阶入门' } }))
      .mockResolvedValueOnce(new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', fetcher);
    const params = Promise.resolve({ lang: 'zh', id: 'course-1' });
    expect((await course.generateMetadata({ params })).title).toBe('三阶入门');
    expect((await course.generateMetadata({ params })).title).toBe('课程详情');
    expect((await course.default({ params })).props).toMatchObject({
      definition: { id: 'course-detail' }, params: { id: 'course-1' },
    });
    expect((await teacher.default({ params: Promise.resolve({ lang: 'zh', id: 'apply' }) })).props)
      .toMatchObject({ definition: { id: 'teacher-apply' } });
  });

  it('resolves course creation before the instructor course detail route', () => {
    expect(matchPlatformRoute(['instructor', 'courses', 'new'])).toBeNull();
    expect(matchPlatformRoute(['instructor', 'courses', 'course-1'])?.definition.id).toBe('instructor-course');
    expect(matchPlatformRoute(['instructor', 'courses', 'course-1', 'lessons', 'lesson-2', 'edit'])).toMatchObject({
      definition: { id: 'instructor-lesson-edit', access: 'instructor' }, params: { id: 'course-1', lessonId: 'lesson-2' },
    });
    expect(matchPlatformRoute(['instructor', 'courses', 'course-1', 'lessons', 'new'])?.definition).toMatchObject({ id: 'instructor-lesson-new', kind: 'form', access: 'instructor' });
  });
  it('retires the old competition pages without capturing generic event details', () => {
    expect(isRetiredRoute('/platform/events/online')).toBe(true);
    expect(isRetiredRoute('/platform/events/online/event-123')).toBe(true);
    expect(isRetiredRoute('/platform/events/preview')).toBe(true);
    expect(isRetiredRoute('/platform/competitions/create')).toBe(true);
    expect(isRetiredRoute('/platform/competitions/manage/sample')).toBe(true);
    expect(isRetiredRoute('/platform/admin/competition-applications')).toBe(true);
    expect(isRetiredRoute('/platform/events/event-123')).toBe(false);
    expect(matchPlatformRoute(['events', 'event-123'])?.definition.id).toBe('event-detail');
    expect(matchPlatformRoute(['events', 'online', 'event-123'])).toBeNull();
  });

  it('allows guests to enter both current sections, leaving lesson permissions to the player', () => {
    expect(matchPlatformRoute(['courses', 'course-1', 'sections', 'introduction'])?.definition.access).toBe('public');
    expect(matchPlatformRoute(['courses', 'course-1', 'sections', 'trial'])?.definition.access).toBe('account');
    expect(matchPlatformRoute(['courses', 'course-1', 'sections', 'core'])?.definition.access).toBe('public');
  });

  it('matches all 95 legacy page mappings while allowing required new target routes', () => {
    const targets = manifest.capabilities
      .filter((capability) => capability.kind === 'page')
      .flatMap((capability) => capability.mappings.map(([, target]) => target));
    expect(targets).toHaveLength(95);
    // Both legacy instructor admission paths now use the application queue.
    expect(new Set(targets).size).toBe(92);
    expect(matchPlatformRoute(['admin', 'teachers', 'new'])).toBeNull();
    expect(matchPlatformRoute(['admin', 'teacher-applications'])?.definition.id).toBe('admin-applications');
    expect(matchPlatformRoute(['admin', 'courses', 'new'])).toBeNull();
    expect(PLATFORM_ROUTES.length).toBeGreaterThanOrEqual(new Set(targets).size);
    expect(new Set(PLATFORM_ROUTES.map((route) => route.pattern)).size).toBe(PLATFORM_ROUTES.length);
    for (const target of targets) {
      expect(matchPlatformRoute(segmentsForTarget(target)), target).not.toBeNull();
    }
    expect(matchPlatformRoute(['account', 'privacy'])?.definition).toMatchObject({
      id: 'account-privacy',
      resource: 'account-privacy',
      access: 'account',
      actions: ['save-privacy-consent'],
    });
    expect(matchPlatformRoute(['account', 'shipping'])?.definition).toMatchObject({
      id: 'account-shipping',
      resource: 'shipping-addresses',
      access: 'account',
    });
    expect(matchPlatformRoute(['admin', 'orders', 'order-1'])?.definition).toMatchObject({
      id: 'admin-order',
      resource: 'admin-orders',
      access: 'admin',
    });
    expect(matchPlatformRoute(['membership'])?.definition).toMatchObject({
      id: 'membership', resource: 'membership-plans', access: 'public',
    });
    expect(matchPlatformRoute(['account', 'membership'])?.definition).toMatchObject({
      id: 'me-membership', resource: 'account-memberships', access: 'account',
    });
  });

  it('keeps the eight product domains and exact canonical main-site destinations', () => {
    expect([...new Set(PLATFORM_ROUTES.map((route) => route.area))].sort()).toEqual([
      'account',
      'admin',
      'commerce',
      'community',
      'discover',
      'instructor',
      'learning',
      'organization',
    ]);
    expect(PLATFORM_PUBLIC_NAV.map((entry) => entry.label.zh)).toEqual([
      '首页',
      '课程',
      '讲师',
      '活动',
      '我的学习',
    ]);
    expect(PLATFORM_PUBLIC_NAV.map((entry) => entry.href)).toEqual([
      '/platform',
      '/platform/courses',
      '/platform/teachers',
      '/platform/events',
      '/platform/account/courses',
    ]);
    expect(routeById('algorithms').canonicalHref).toBe('/alg/3x3');
    expect(routeById('algorithm-detail')).toMatchObject({ canonicalHref: '/alg/3x3', kind: 'canonical' });
    expect(routeById('algorithm-detail').description.en).toContain('auto-seeded demo data');
    expect(routeById('admin-community').canonicalHref).toBe('/forum/review');
    expect(routeById('org').canonicalHref).toBe('/org');
    expect(fillPlatformParams(routeById('org-class').canonicalHref!, { orgSlug: 'cube root', groupId: 'group/1' }))
      .toBe('/org/cube%20root/classes/group%2F1');
  });

  it('serves every canonical alias through the complete main-site implementation', () => {
    const canonicalRoutes = PLATFORM_ROUTES.filter((route) => route.kind === 'canonical');
    expect(PLATFORM_CANONICAL_REWRITES).toHaveLength(canonicalRoutes.length);
    expect(PLATFORM_CANONICAL_REWRITES).toContainEqual({
      source: '/:lang(en|zh)/platform/timer',
      destination: '/:lang/timer',
    });
    expect(PLATFORM_CANONICAL_REWRITES).toContainEqual({
      source: '/:lang(en|zh)/platform/org/:orgSlug/classes/:groupId',
      destination: '/:lang/org/:orgSlug/classes/:groupId',
    });
    expect(PLATFORM_CANONICAL_REWRITES).toContainEqual({
      source: '/:lang(en|zh)/platform/admin/community',
      destination: '/:lang/forum/review',
    });
  });

  it('resolves canonical SEO targets without losing dynamic parameters', () => {
    expect(resolvePlatformCanonicalPath(['timer'])).toEqual({ path: '/timer', rewritten: true });
    expect(resolvePlatformCanonicalPath(['teachers'])).toEqual({ path: '/teachers', rewritten: false });
    expect(resolvePlatformCanonicalPath(['teachers','12'])).toBeNull();
    expect(resolvePlatformCanonicalPath(['org', 'cube root', 'classes', 'group/1'])).toEqual({
      path: '/org/cube%20root/classes/group%2F1',
      rewritten: true,
    });
    expect(resolvePlatformCanonicalPath(['courses'])).toBeNull();
  });

  it('emits canonical headers for rewritten aliases and aligned alternates for shared pages', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ locks: { platform: false } })));
    const timerLinks = (await proxy(new NextRequest('https://cuberoot.me/zh/platform/timer'))).headers.get('Link');
    expect(timerLinks).toContain('<https://cuberoot.me/zh/timer>; rel="canonical"');
    expect(timerLinks).toContain('<https://cuberoot.me/timer>; rel="alternate"; hreflang="en"');
    expect(timerLinks).not.toContain('cuberoot.me/zh/platform/timer');

    const teacherLinks = (await proxy(new NextRequest('https://cuberoot.me/zh/platform/teachers'))).headers.get('Link');
    expect(teacherLinks).toContain('<https://cuberoot.me/zh/teachers>; rel="canonical"');
    expect(teacherLinks).toContain('<https://cuberoot.me/teachers>; rel="alternate"; hreflang="en"');
  });

  it('keeps private, admin, and login aliases out of search indexes', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ locks: { platform: false } })));
    for (const path of [
      '/zh/platform/account',
      '/zh/platform/org',
      '/zh/platform/admin/algorithms',
      '/zh/platform/login',
      '/shop/cart',
      '/zh/shop/checkout',
      '/platform/shop',
      '/zh/platform/shop/cart',
    ]) {
      const response = await proxy(new NextRequest(`https://cuberoot.me${path}`));
      expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
      expect(response.headers.get('Link')).toBeNull();
    }

    const publicResponse = await proxy(new NextRequest('https://cuberoot.me/zh/platform/timer'));
    expect(publicResponse.headers.get('X-Robots-Tag')).toBeNull();
    expect(publicResponse.headers.get('Link')).toContain('rel="canonical"');
  });

  it('keeps the unfinished shop private and out of search indexes', async () => {
    for (const path of ['/shop', '/zh/shop', '/shop/help', '/zh/shop/poster']) {
      const response = await proxy(new NextRequest(`https://cuberoot.me${path}`));
      const links = response.headers.get('Link');
      expect(links).toBeNull();
      expect(response.status).toBe(404);
      expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    }
  });

  it('lets config resolve retired storefront paths without Proxy rewrites or language redirects', async () => {
    for (const path of ['/platform/shop', '/zh/platform/shop/cart', '/en/platform/shop/poster?lang=zh']) {
      const response = await proxy(new NextRequest(`https://cuberoot.me${path}`));
      expect(response.headers.get('x-middleware-next')).toBe('1');
      expect(response.headers.get('x-middleware-rewrite')).toBeNull();
      expect(response.headers.get('Location')).toBeNull();
    }
  });
});

describe('Platform gateway contracts', () => {
  it('checks restricted previews and regular lessons when course access metadata is unavailable', async () => {
    const result = { items: [{ id: 'course-1', title: 'Course', data: { lessons: [
      { id: 'intro', slug: 'intro-01', accessScope: 'public' },
      { id: 'preview-1', slug: 'trial-01', accessScope: 'entitled' },
      { id: 'preview-2', slug: 'trial-02', accessScope: 'entitled' },
      { id: 'core', slug: 'lesson-01', accessScope: 'entitled' },
    ] } }] };
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const lesson = requestPath(input).split('/').at(-1);
      return lesson === 'preview-2' ? new Response(null, { status: 403 }) : response({ lesson: { id: lesson } });
    });
    vi.stubGlobal('fetch', fetchMock);
    const withAccess = await loadLegacyCourseLessonAccess(result, new AbortController().signal);
    expect(withAccess.items[0].data).toMatchObject({ lessonAccess: [{ id: 'preview-1' }, { id: 'core' }] });
    expect(fetchMock.mock.calls.map(([input]) => requestPath(input))).toEqual([
      '/v1/platform/courses/course-1/lessons/preview-1', '/v1/platform/courses/course-1/lessons/preview-2',
      '/v1/platform/courses/course-1/lessons/core',
    ]);

    fetchMock.mockClear();
    const current = { items: [{ ...result.items[0], data: { ...result.items[0].data, lessonAccess: [] } }] };
    expect(await loadLegacyCourseLessonAccess(current, new AbortController().signal)).toBe(current);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('requests the compact review page and accepts the same fields from older API versions', async () => {
    const page = { id: 'course-1', reviews: [{ id: 'review-11' }], reviewsHasMore: false };
    const fetchMock = vi.fn(async (_input: RequestInfo | URL) => response({ course: page }));
    vi.stubGlobal('fetch', fetchMock);
    const options = { params: { id: 'course-1' }, reviewPage: 2 };
    const compact = await loadPlatformResource('courses', options);
    expect(requestPath(fetchMock.mock.calls[0][0])).toBe('/v1/platform/courses/course-1?v=10&reviewPage=2&reviewsOnly=1');
    expect(compact.items[0]?.data).toEqual(page);
    fetchMock.mockImplementation(async () => response({ course: { ...page, title: 'Course', lessons: [] } }));
    expect((await loadPlatformResource('courses', options)).items[0]?.data).toMatchObject(page);
  });

  it.each([['admin-teachers', 'instructor'], ['admin-applications', 'application']] as const)('retains the %s detail envelope for editing and decisions', async (resource, key) => {
    const record = { id: 'record-1', displayName: 'Teacher', pitch: 'Experience', status: 'pending' };
    vi.stubGlobal('fetch', vi.fn(async () => response({ [key]: record })));
    const result = await loadPlatformResource(resource, { params: { id: 'record-1' } });
    expect(result.items).toHaveLength(1);
    expect(result.items[0].data).toEqual(record);
  });

  it('uses the actual instructor role separately from the historical application', async () => {
    const application = { id: 'app-1', status: 'approved' };
    const fetchMock = vi.fn(async () => response({ application, instructor: { id: 'instructor-1', status: 'archived' } }));
    vi.stubGlobal('fetch', fetchMock);
    expect((await loadPlatformResource('instructor-application', { params: {} })).items[0]?.data).toMatchObject({ instructorStatus: 'archived' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([200, 403])('checks actual lecturer access on the older application-only API (%s)', async status => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => requestPath(input).includes('/applications/current')
      ? response({ application: { id: 'app-1', status: 'approved' } })
      : new Response(JSON.stringify(status === 200 ? { courses: [] } : { error: 'Active instructor access required' }), { status, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetchMock);
    const result = await loadPlatformResource('instructor-application', { params: {} });
    expect(result.items[0]?.data).toMatchObject({ instructorStatus: status === 200 ? 'active' : 'unknown', instructorProfileKnown: false });
    expect(requestPath(fetchMock.mock.calls[1][0])).toBe('/v1/platform/instructor/courses?page=1&pageSize=1');
  });

  it('recognizes an active instructor with no application history on the older API', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => response(requestPath(input).includes('/applications/current') ? { application: null } : { courses: [] }));
    vi.stubGlobal('fetch', fetchMock);
    expect((await loadPlatformResource('instructor-application', { params: {} })).items[0]?.data).toMatchObject({ instructorStatus: 'active', instructorProfileKnown: false });
  });

  it('preserves server pagination and business data while localizing only display fields', async () => {
    const course = { id: 'c1', titleZh: '课程', titleEn: 'Course', summaryZh: '中文', summaryEn: 'English', baseAmountMinor: 1250 };
    const fetchMock = vi.fn(async (_input: RequestInfo | URL) => response({ categories: ['beginner'], courses: [course], total: 61, page: 3, pageSize: 20 }));
    vi.stubGlobal('fetch', fetchMock);
    const result = await loadPlatformResource('courses', { routeId: 'courses', params: {}, page: 3, pageSize: 20, query: ' cube ', category: 'beginner', price: 'paid', level: 'intermediate', sort: 'title' });
    expect(requestPath(fetchMock.mock.calls[0][0])).toBe('/v1/platform/courses?q=cube&sort=title&page=3&pageSize=20&category=beginner&price=paid&level=intermediate&v=10');
    expect(result).toMatchObject({ total: 61, page: 3, pageSize: 20, categories: ['beginner'] });
    expect(localizePlatformEntity(result.items[0], 'en')).toMatchObject({ title: 'Course', summary: 'English', data: course });
    fetchMock.mockImplementation(async () => response({ items: [course], page: 1, pageSize: 20 }));
    expect((await loadPlatformResource('courses', { routeId: 'courses', params: {} })).total).toBeUndefined();
  });

  it('separates the public preview catalog from signed-in ownership and course access requests', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => response({ courses: [] }));
    vi.stubGlobal('fetch', fetchMock);
    await loadPlatformResource('courses', { params: {}, trialOnly: true });
    await loadPlatformResource('courses', { params: {}, trialOnly: true, owned: true });
    await loadPlatformResource('courses', { params: { id: 'sample' }, includeCourseAccess: true });
    const calls = fetchMock.mock.calls;
    expect(calls.map(([url]) => requestPath(url))).toEqual([
      '/v1/platform/courses?trial=1&v=10',
      '/v1/platform/courses?owned=1&trial=1&v=11',
      '/v1/platform/courses/sample?v=11&includeAccess=1',
    ]);
    expect(calls[0][1]?.credentials).toBe('omit');
    expect(calls[1][1]?.credentials).not.toBe('omit');
    expect(calls[2][1]?.credentials).not.toBe('omit');
  });

  it('preserves the lesson response envelope and its playable media binding', async () => {
    const lesson = { id: 'lesson-1', titleZh: '第一课', mediaId: 'media-1', bodyZh: { text: '课时正文' }, questions: [] };
    const fetchMock = vi.fn(async (_input: RequestInfo | URL) => response({ lesson }));
    vi.stubGlobal('fetch', fetchMock);
    const result = await loadPlatformResource('course-lesson', {
      routeId: 'course-lesson', params: { id: 'course-1', lessonId: 'lesson-1' },
    });
    expect(requestPath(fetchMock.mock.calls[0][0])).toBe('/v1/platform/courses/course-1/lessons/lesson-1');
    expect(result.total).toBe(1);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({ id: 'lesson-1', title: '第一课', data: lesson });
  });

  it('provides a real GET for every native resource route', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => response(requestPath(input).includes('/instructor/applications/current') ? { application: null, instructor: null, profiles: [] } : { items: [] }));
    vi.stubGlobal('fetch', fetchMock);
    for (const route of PLATFORM_ROUTES.filter((candidate) => candidate.resource)) {
      await loadPlatformResource(route.resource as PlatformResource, {
        routeId: route.id,
        params: { id: 'resource id', code: 'qr code', lessonId: 'lesson id' },
      });
    }
    expect(fetchMock).toHaveBeenCalledTimes(PLATFORM_ROUTES.filter((route) => route.resource).length);
    for (const [input, init] of fetchMock.mock.calls) {
      expect(init?.method).toBeUndefined();
      expect(requestPath(input)).toMatch(/^\/v1\//);
      expect(requestPath(input)).not.toContain('/surfaces/');
    }
  });

  it('uses the signed lesson-media access endpoint', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => response({
      mediaId: 'media-1', mimeType: 'video/mp4', sizeBytes: 100,
      accessUrl: 'https://api.cuberoot.me/v1/platform/lessons/lesson%20id/media?token=signed',
      expiresAt: '2026-08-23T00:00:00.000Z',
    }));
    vi.stubGlobal('fetch', fetchMock);
    await loadPlatformLessonMedia('lesson id');
    const [input, init] = fetchMock.mock.calls[0];
    expect(requestPath(input)).toBe('/v1/platform/lessons/lesson%20id/media');
    expect(init?.method).toBeUndefined();
    expect(init?.cache).toBe('no-store');
  });

  it('loads the public membership catalog and preserves its typed price contract', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => response({ items: [{
      id: 'plan-1', slug: 'annual', nameZh: '年度课程权益', nameEn: 'Annual learning access',
      descriptionZh: null, descriptionEn: null, periodUnit: 'year', periodCount: 1,
      amountMinor: 19900, currency: 'CNY', status: 'active',
    }] }));
    vi.stubGlobal('fetch', fetchMock);
    const plans = await loadPlatformMembershipPlans();
    expect(plans[0]).toMatchObject({ id: 'plan-1', periodUnit: 'year', amountMinor: 19900, currency: 'CNY' });
    const [input, init] = fetchMock.mock.calls[0];
    expect(requestPath(input)).toBe('/v1/platform/membership-plans');
    expect(init?.method).toBeUndefined();
    expect(init?.cache).toBeUndefined();
  });

  it('renders membership routes from route entities without a duplicate generic list', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => response({ items: [{
      id: 'plan-1', slug: 'annual', nameZh: '年度课程权益', nameEn: 'Annual learning access',
      descriptionZh: null, descriptionEn: null, periodUnit: 'year', periodCount: 1,
      amountMinor: 19900, currency: 'CNY', status: 'active',
    }] }));
    vi.stubGlobal('fetch', fetchMock);
    const catalog = await loadPlatformResource('membership-plans', {
      routeId: 'membership', params: {},
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(catalog.items[0]).toMatchObject({ id: 'plan-1', title: '年度课程权益' });
    expect(fetchMock.mock.calls[0][1]?.cache).toBeUndefined();

    const routeViewSource = readFileSync(join(REPO, 'core', 'packages', 'client', 'components', 'platform', 'PlatformResourceRouteView.tsx'), 'utf8');
    const membershipSource = readFileSync(join(REPO, 'core', 'packages', 'client', 'components', 'platform', 'PlatformMembershipCatalog.tsx'), 'utf8');
    expect(routeViewSource).toContain("definition.id !== 'membership'");
    expect(routeViewSource).toContain("definition.id !== 'me-membership'");
    expect(routeViewSource).toContain("definition.id === 'membership' || definition.id === 'me-membership' || definition.id === 'qr' ? null");
    expect(membershipSource).toContain('routeEntities.map(membershipPlanFromEntity)');
    expect(membershipSource).toContain('routeEntities.map(membershipFromEntity)');
    expect(membershipSource).toContain('platformDate(membership.validFrom)');
    expect(membershipSource).toContain('platformDate(membership.validUntil)');
  });

  it('shows platform timestamps in the local calendar and leaves date-only values unchanged', () => {
    const localMidnight = new Date(2026, 0, 1, 0, 10).toISOString();
    expect(platformDate(localMidnight)).toBe('2026-01-01');
    expect(commerceDateTime(localMidnight)).toBe('2026-01-01 00:10');
    expect(platformDate(new Date(2026, 11, 31, 23, 59).toISOString())).toBe('2026-12-31');
    expect(platformDate('2026-02-01')).toBe('2026-02-01');
    expect(platformDate(null)).toBe('');
    expect(platformDate('invalid')).toBe('');
  });

  it('loads owner memberships and uses the server isActive decision for renewals', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => response({ items: [{
      id: 'membership-1', planId: 'plan-1', planSlug: 'annual',
      planNameZh: '年度课程权益', planNameEn: 'Annual learning access',
      status: 'active', isActive: true, validFrom: '2026-08-22T00:00:00.000Z', validUntil: '2027-08-22T00:00:00.000Z',
    }] }));
    vi.stubGlobal('fetch', fetchMock);
    const memberships = await loadPlatformMemberships();
    expect(memberships[0]).toMatchObject({ planId: 'plan-1', status: 'active', isActive: true });
    const [input, init] = fetchMock.mock.calls[0];
    expect(requestPath(input)).toBe('/v1/platform/me/memberships');
    expect(init?.method).toBeUndefined();
    expect(init?.cache).toBe('no-store');
  });

  it('creates membership purchase and renewal orders with the membership plan contract', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => response({ id: 'order-1', status: 'pending_payment' }));
    vi.stubGlobal('fetch', fetchMock);
    await executePlatformAction(routeById('membership'), {
      action: 'create-order', payload: { sellableType: 'platform_membership', sellableId: 'plan-1', quantity: 1 },
    });
    const [input, init] = fetchMock.mock.calls[0];
    expect(requestPath(input)).toBe('/v1/platform/orders');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ items: [{ membershipPlanId: 'plan-1', quantity: 1 }] });
    expect(new Headers(init?.headers).has('Idempotency-Key')).toBe(true);
  });

  it('keeps payment checkout and QR results typed', async () => {
    const payment = {
      id: 'attempt-1', provider: 'wechat', status: 'pending', expiresAt: '2026-08-23T00:00:00.000Z',
      checkoutUrl: 'https://pay.example/checkout', qrCodeDataUrl: 'data:image/png;base64,AA==',
    } as const;
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => response(payment));
    vi.stubGlobal('fetch', fetchMock);
    const result = await executePlatformAction(routeById('order-detail'), {
      action: 'start-payment', resourceId: 'order id', payload: { provider: 'wechat', clientType: 'pc' },
    });
    expect(isPlatformPaymentAttemptResult(result)).toBe(true);
    expect(result).toMatchObject(payment);
  });

  it('loads and writes the exact privacy-consent contract without emitting analytics', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => response({ items: [{
      id: 'consent-1', purpose: 'analytics', status: 'granted', policyVersion: PLATFORM_PRIVACY_POLICY_VERSION,
      source: 'account', decidedAt: '2026-08-22T00:00:00.000Z', expiresAt: null,
    }] }));
    vi.stubGlobal('fetch', fetchMock);

    const consents = await loadPlatformPrivacyConsents();
    expect(consents[0]).toMatchObject({ purpose: 'analytics', status: 'granted', expiresAt: null });
    let [input, init] = fetchMock.mock.calls[0];
    expect(requestPath(input)).toBe('/v1/platform/me/privacy/consents');
    expect(init?.method).toBeUndefined();
    expect(init?.cache).toBe('no-store');

    fetchMock.mockClear();
    await executePlatformAction(routeById('account-privacy'), {
      action: 'save-privacy-consent',
      payload: {
        purpose: 'analytics', status: 'withdrawn',
        policyVersion: PLATFORM_PRIVACY_POLICY_VERSION, source: 'account',
      },
    });
    [input, init] = fetchMock.mock.calls[0];
    expect(requestPath(input)).toBe('/v1/platform/me/privacy/consents');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({
      purpose: 'analytics', status: 'withdrawn',
      policyVersion: PLATFORM_PRIVACY_POLICY_VERSION, source: 'account',
    });
    expect(new Headers(init?.headers).has('Idempotency-Key')).toBe(true);
    expect(requestPath(input)).not.toBe('/v1/platform/analytics');

    const privacyUi = readFileSync(join(REPO, 'core', 'packages', 'client', 'components', 'platform', 'PlatformPrivacySettings.tsx'), 'utf8');
    expect(privacyUi).not.toContain("'/v1/platform/analytics'");
  });

  it('maps every declared write action to an exact resource method and path', async () => {
    expect(new Set(actionContracts.map((contract) => contract.action)))
      .toEqual(new Set(Object.keys(PLATFORM_ACTION_LABELS)));
    for (const contract of actionContracts) {
      const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => response());
      vi.stubGlobal('fetch', fetchMock);
      await executePlatformAction(
        contract.route ? routeById(contract.route) : defaultRoute,
        { action: contract.action, ...contract.input },
      );
      expect(fetchMock).toHaveBeenCalledOnce();
      const [input, init] = fetchMock.mock.calls[0];
      expect(init?.method, contract.action).toBe(contract.method);
      expect(requestPath(input), contract.action).toBe(contract.path);
      expect(requestPath(input), contract.action).not.toContain('/actions/');
      expect(new Headers(init?.headers).has('Idempotency-Key'), contract.action).toBe(true);
      if (contract.body) expect(JSON.parse(String(init?.body)), contract.action).toEqual(contract.body);
    }
  });

  it('keeps the retired standalone package outside the workspace runtime', () => {
    const workspace = readFileSync(join(REPO, 'core', 'pnpm-workspace.yaml'), 'utf8');
    expect(workspace).toContain('!packages/platform');
  });
});


describe('platform parent navigation', () => {
  it.each([
    [[], '/'],
    [['events', 'event-123'], '/platform/events'],
    [['courses', 'course', 'sections', 'core'], '/platform/courses/course'],
    [['account', 'courses'], '/platform/account'],
  ] as const)('resolves %j to %s', (segments, parent) => {
    expect(platformParentHref(segments)).toBe(parent);
  });
});
