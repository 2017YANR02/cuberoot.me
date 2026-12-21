import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SITE_DIRECTORY_GROUPS } from '@cuberoot/shared/site-directory';
import { PLATFORM_ROUTES } from '@/lib/platform-routes';
import { PLATFORM_SITEMAP_PATHS } from '@/app/sitemap';
import { CONTENT_BUSINESS_HREFS } from '@/app/[lang]/admin/ContentBusinessHub';

const read = (relativePath: string) => readFileSync(new URL(`../${relativePath}`, import.meta.url), 'utf8');

describe('Platform capabilities stay in canonical main-site entrypoints', () => {
  it('keeps the default signed-out state to one direct sentence', () => {
    const state = read('components/platform/PlatformState.tsx');
    expect(state).toContain("if (kind === 'permission' && !message)");
    expect(state).toContain("t('请先登录', 'Please sign in')");
    expect(state).toContain('className="platform-button platform-sign-in-button"');
  });

  it('keeps redemption focused on login, code entry and starting the course', () => {
    const view = read('components/platform/PlatformResourceRouteView.tsx');
    const start = view.indexOf("  if (definition.id === 'account-invites') {");
    const end = view.indexOf("  const courseDetail =", start);
    const redemption = view.slice(start, end);
    expect(start).toBeGreaterThan(0);
    expect(redemption).toContain("!user ? (");
    expect(redemption).toContain('href={`/account${nextQuery(');
    expect(redemption).toContain('/platform/account/invites');
    expect(redemption).toContain('<PlatformDomainActions');
    expect(redemption).toContain('role="status"');
    expect(redemption).not.toContain('兑换成功');
    expect(redemption).not.toContain('开始学习');
    expect(redemption).not.toMatch(/kind="permission"|platform-route-header|PlatformEntityList|SearchInput/);
    expect(view).toContain("&& definition.id !== 'account-invites'");
    expect(view).toContain('const courseSectionLoginHref = `/account${nextQuery(`${returnPath}');
    expect(view).toContain('permissionHref={courseClassroom && error.status !== 403 ? courseSectionLoginHref : undefined}');
    expect(view).toContain("if (action === 'redeem-invite') {");
    expect(view).toContain("loadPlatformResource('entitlements', { params: {} })");
    expect(view).toContain("window.location.replace(currentEntryHref(`${lang === 'zh' ? '/zh' : ''}/platform/courses/${encodeURIComponent(courseId)}`, 'replace'));");
    expect(view).not.toContain('setRedeemed(true)');
  });

  it('marks active redeemed courses in the catalog', () => {
    const view = read('components/platform/PlatformResourceRouteView.tsx') + read('components/platform/PlatformEntityList.tsx');
    const styles = read('components/platform/platform.css');

    expect(view).toContain("loadPlatformResource('account-courses'");
    expect(view).toContain("item.status === 'active'");
    expect(view).toContain('redeemedCourseIds.has(item.id)');
    expect(view).toContain("t('已兑换', 'Redeemed')");
    expect(styles).toMatch(/\.platform-course-redeemed\s*\{[^}]*var\(--signal-success\)/s);
  });

  it('fully expands generated redemption details without an inner scrollbar', () => {
    const actions = read('components/platform/PlatformRedemptionCodeManager.tsx');
    const styles = read('components/platform/platform.css');

    expect(actions).toContain('textarea.style.height = `${textarea.scrollHeight + borderHeight}px`;');
    expect(actions).toContain('ref={shareTextRef}');
    expect(styles).toMatch(/\.platform-invite-code-lines\s*\{[^}]*overflow:\s*hidden[^}]*resize:\s*none/s);
  });

  it('lets course managers and classroom publishers upload a cover or capture a video frame', () => {
    const actions = read('components/platform/PlatformCourseManager.tsx');
    const content = read('components/platform/PlatformClassroomContent.tsx');
    const editor = read('components/platform/PlatformLessonCoverEditor.tsx');
    const gateway = read('lib/platform-gateway.ts');

    expect(actions).toContain('<PlatformLessonCoverEditor');
    expect(editor).toContain("t('上传图片', 'Upload image')");
    expect(editor).toContain("t('从视频选择', 'Choose from video')");
    expect(editor).toContain("t('使用当前画面', 'Use current frame')");
    expect(editor).toContain("canvas.toBlob(resolve, 'image/jpeg', 0.9)");
    expect(editor).toContain('platformMediaBrowserUrl');
    expect(gateway).toContain('export async function uploadPlatformLessonCover(');
    expect(gateway).toContain('export function platformMediaBrowserUrl(');
    expect(content).toContain('ownerKey && data.lessonCoverEditorKey === ownerKey');
    expect(content).toContain('canEditCover={canEditCover}');
    expect(content).toContain('scope="classroom"');
    expect(content).toContain('videoElement={videoElement}');
    expect(content).toContain('src={platformMediaBrowserUrl(media.accessUrl)}');
  });

  it('does not expose internal API fields or status in learner course lists and lesson pages', () => {
    const view = read('components/platform/PlatformEntityList.tsx');
    expect(view).toContain("const learnerContent = learnerCourses || definition.id === 'course-lesson';");
    expect(view).toContain('!learnerContent && item.status');
    expect(view).toContain('entityDisplayFields(item, t)');
    expect(view).not.toContain('item.fields');
    const curated = view.slice(view.indexOf('function entityDisplayFields'), view.indexOf('function PlatformEntityList'));
    expect(curated).toContain('baseAmountMinor');
    expect(curated).not.toContain('currentRevision');
    expect(curated).not.toContain('ownerUserId');
  });

  it('keeps /search as a URL-backed reuse of LandingSearch', () => {
    const page = read('app/[lang]/search/page.tsx');
    const layout = read('app/[lang]/search/layout.tsx');
    const sitemap = read('app/sitemap.ts');

    expect(page).toContain("useQueryState('q'");
    expect(page).toContain('onQueryChange={(value) => { void setQuery(value || null); }}');
    expect(page).toContain('persistentResults');
    expect(page).toContain('<LandingSearch');
    expect(layout).toContain("pageMetadata('search')");
    expect(layout).toContain('robots: { index: false, follow: true }');
    expect(sitemap).toMatch(/EXCLUDE = new Set\(\[[^\]]*'search'/s);
  });

  it('keeps homepage account links real and avoids a duplicate search trigger', () => {
    const landing = read('app/[lang]/LandingClient.tsx');
    const account = read('components/account/AccountSettings.tsx');
    const learnEntries = SITE_DIRECTORY_GROUPS.find((group) => group.id === 'learn')?.entries ?? [];
    const platformEntry = learnEntries.find((entry) => entry.id === 'platform');

    expect(landing).not.toMatch(/<Link\s+href="\/search"/);
    expect(landing.match(/<LandingSearch\b/g)).toHaveLength(1);
    expect(landing).toMatch(/<LandingSearch\b[^>]*\bworkspaceEntry\b/);
    expect(platformEntry).toMatchObject({ href: '/platform', internal: true });
    expect(platformEntry).not.toHaveProperty('adminOnly');
    expect(CONTENT_BUSINESS_HREFS).toContain('/courses');
    expect(account).toMatch(/<AppLink href="\/membership" className="account-subscribe" prefetch=\{false\}>/);
    expect(account).toContain("key: 'notifications'");
    expect(account).toContain("href: '/notifications'");
    expect(account).toMatch(/<AppLink href=\{href\} className="account-card" prefetch=\{false\}>/);
  });

  it('keeps the profile editor dependencies and skill tools off generic catalog routes', () => {
    const generic = read('app/[lang]/platform/render-subpage.tsx');
    expect(generic).not.toMatch(/teacher-directory|PlatformSkills/);
    expect(read('app/[lang]/platform/teachers/page.tsx')).toContain('<TeacherDirectory platform');
    expect(read('app/[lang]/platform/teachers/[id]/page.tsx')).toContain('teacherProfileJsonLd(profile, lang)');
    expect(read('app/[lang]/platform/teachers/apply/page.tsx')).toContain('renderPlatformSubpage(segments)');
    expect(read('app/[lang]/platform/skills/page.tsx')).toContain('<PlatformSkills');
  });

  it('keeps Platform navigation public while the homepage is driven by real role data', () => {
    const shell = read('components/platform/PlatformShell.tsx');
    const routeView = read('components/platform/PlatformResourceRouteView.tsx');
    const styles = read('components/platform/platform.css');
    const home = read('components/platform/PlatformLanding.tsx');
    const learningState = read('components/platform/home/usePlatformLearningState.ts');

    expect(shell).toContain('PLATFORM_PUBLIC_NAV');
    expect(shell).not.toMatch(/\bPLATFORM_NAV\b/);
    expect(routeView).not.toContain('platform-track');
    expect(routeView).not.toContain('platform-directory');
    expect(styles).not.toMatch(/\.platform-(track|directory|landing-links)\b/);
    expect(styles).toMatch(/\.platform-nav\s*\{[^}]*grid-template-columns:\s*repeat\(5,/s);
    expect(styles).toMatch(/\.platform-account-link\s*\{[^}]*min-height:\s*44px/s);
    const entry = read('app/[lang]/platform/page.tsx');
    expect(entry).toContain('<PlatformLanding');
    expect(entry).not.toContain('router.replace');
    expect(routeView).not.toContain("import('./PlatformLanding')");
    expect(home).toContain('useAuthUser()');
    expect(home).toContain('usePlatformLearningState(user, eventId)');
    // Administration lives in the permission-gated account menu, not the homepage body.
    expect(shell).toContain('useIsAdmin()');
    expect(home).not.toContain('href="/platform/admin"');
    expect(learningState).toMatch(/loadPlatformResource\(\s*'account-courses'/);
    expect(learningState).toMatch(/loadPlatformResource\(\s*'account-progress'/);
    expect(shell).toMatch(/loadPlatformResource\(\s*'instructor-application'/);
    expect(home).not.toMatch(/loadPlatformResource\(\s*'instructor-courses'/);
    expect(home).not.toMatch(/listTeachingOrganizations\(/);
    expect(shell).toMatch(/listTeachingOrganizations\(/);
    expect(home).not.toMatch(/\bPLATFORM_ROUTES\b|\bexecutePlatformAction\b|<PlatformDomainActions\b/);
    expect(routeView).toContain('const permissionDenied = error instanceof PlatformPermissionError;');
    expect(routeView).toMatch(/!permissionDenied && !orderUnavailable \? <PlatformDomainContent/);
    expect(routeView).toContain("permissionDenied || orderUnavailable || definition.id === 'qr' || courseDetail");
  });

  it('keeps glass progressive without a duplicate course hero or summary', () => {
    const shell = read('components/platform/PlatformShell.tsx');
    const view = read('components/platform/PlatformResourceRouteView.tsx');
    const styles = read('components/platform/platform.css');

    expect(shell).toContain('<HomeNavigation className="platform-home-header"');
    expect(shell).not.toContain('className="platform-site-search"');
    expect(view).not.toContain('className="platform-course-portrait"');
    expect(view).not.toContain('className="platform-portrait-link platform-glass"');
    expect(view).toContain('const showDescription = !courseClassroom && !courseDetail && !inviteManager && !orderPage && Boolean(pageDescription);');
    expect(view).toContain('{showDescription && <p>{pageDescription}</p>}');
    expect(view).not.toContain('course?.summary');
    expect(styles).toContain('@supports not (backdrop-filter: blur(1px))');
    expect(styles).toContain('@media (prefers-reduced-transparency: reduce)');
    expect(styles).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none !important/);
  });

  it('uses AppLink and disables prefetch for high-cardinality search results', () => {
    const search = read('components/LandingSearch.tsx');

    expect(search).toContain("import Link from '@/components/AppLink'");
    expect(search).not.toContain("from 'next/link'");
    expect(search).toMatch(/href=\{c\.href\}\s+prefetch=\{false\}/);
    expect(search).toMatch(/href=\{`\/wca\/persons\/\$\{p\.wcaId\}`\}\s+prefetch=\{false\}/);
    expect(search).toContain("aria-label={tr({ zh: '全站搜索', en: 'Site search' })}");
  });

  it('gives public Platform subroutes distinct metadata and sitemap coverage', () => {
    const layout = read('app/[lang]/platform/layout.tsx');
    const page = read('app/[lang]/platform/[...segments]/page.tsx');
    const metadata = read('lib/platform-metadata.ts');
    const expected = PLATFORM_ROUTES
      .filter((route) => route.access === 'public'
        && route.pattern !== ''
        && !route.pattern.includes(':')
        && route.kind !== 'canonical'
        && !['shop-cart', 'shop-checkout', 'skills', 'search', 'offline', 'login', 'notifications'].includes(route.id))
      .map((route) => route.canonicalHref?.slice(1) ?? `platform/${route.pattern}`)
      .sort();

    expect(layout).toContain("pageMetadata('platform')");
    expect(layout).toContain("canonical: lang === 'zh' ? zh : en");
    expect(layout).toContain("languages: { en, zh, 'x-default': en }");
    expect(page).toContain('platformPageMetadata(lang, segments)');
    expect(metadata).toContain('metadataFromEntry');
    expect(metadata).toContain('match.definition.title');
    expect(metadata).toContain('match.definition.description');
    expect(metadata).toContain('fillPlatformParams(match.definition.canonicalHref, match.params)');
    expect(PLATFORM_SITEMAP_PATHS.slice().sort()).toEqual(expected);
  });
});
