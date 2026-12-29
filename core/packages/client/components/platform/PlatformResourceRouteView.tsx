'use client';

import BoolToggle from '@/components/BoolToggle';

import PageBackLink from '@/components/PageBackLink';
import { Tooltip } from '@/components/Tooltip';
import '@/components/page-heading.css';
import LangToggle from '@/components/LangToggle';
import { currentEntryHref } from '@/lib/entry-navigation';
import { lazy, Suspense, useContext, useDeferredValue, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, ExternalLink, Plus } from '@app-foundation/icons/lucide';
import { COMPETITIONS_PATH } from '@/lib/competition-links';
import { parseAsFloat, parseAsInteger, parseAsString, parseAsStringEnum, useQueryStates } from 'nuqs';
import AppLink from '@/components/AppLink';
import Paginator from '@/components/wca-stats/Paginator';
import { userErrorMessage } from '@/lib/user-error';
import { CompactSelect } from '@/components/CompactSelect';
import SearchInput from '@/components/SearchInput';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { useT } from '@/hooks/useT';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useEntryRouter } from '@/hooks/useEntryRouter';
import { usePageScrollRestoration } from '@/hooks/usePageScrollRestoration';
import { rememberPlatformReceipt } from '@/lib/entry-navigation';
import { useLang } from '@/i18n/tr';
import { nextQuery, useAuthUser, useIsAdmin } from '@/lib/auth-store';
import { notifyHomework } from '@/lib/platform-timer-task';
import { executePlatformAction, loadPlatformResource, localizePlatformEntity, PlatformCourseEditConflict, PlatformPermissionError } from '@/lib/platform-gateway';
import { WebSessionRestoreError } from '@/lib/session-fetch';
import { fillPlatformParams, isPlatformCourseClassroom, isPlatformInstructorApplication, isPlatformInstructorCourseEditor, isPlatformLearningWorkspace, PLATFORM_INSTRUCTOR_PAGE_SIZES, PLATFORM_ROUTES } from '@/lib/platform-routes';
import { isInstructorCourseListEntry, platformNavigationState, platformPathname, platformWorkspaceRoutes } from '@/lib/platform-navigation';
import { PlatformNavigationContext, PlatformInstructorAccessRefreshContext, usePlatformSearchBinding, type PlatformFilterGroup } from '@/lib/platform-navigation-context';
import { isPlatformPaymentAttemptResult, type PlatformActionId, type PlatformActionResult, type PlatformEntity, type PlatformResourceResult, type PlatformRouteDefinition } from '@/lib/platform-types';
import { PlatformEmptyView, PlatformState } from './PlatformState';
import dynamic from 'next/dynamic';
import { OrderQuoteConflict } from '@/lib/platform-checkout';
import type { OrderAttempt } from './PlatformPurchaseForm';
import { instructorApplicationStatus, titleFor } from './PlatformRouteHelpers';
import { PlatformAboutView, PlatformOrganizationAdmission, PlatformOfflineView, PlatformAccountView, PlatformCanonicalView } from './PlatformInfoViews';
import { singleCourseItem } from '@/lib/platform-commerce-format';
import { COURSE_LEVEL_TAGS, COURSE_TOPIC_IDS, canCheckoutCourse, courseCatalogDetails, courseSummary, isCourseCatalogTag, loadLegacyCourseLessonAccess } from '@/lib/platform-course-catalog';
import { canKeepEditorOnRefresh, PlatformEditorRoute } from './PlatformEditorLeave';
import { PlatformDomainActions } from './PlatformDomainActions';
import { PlatformDomainContent } from './PlatformDomainContent';
import { useEventCatalog } from './useEventCatalog';
import { PlatformScopedSearch } from './PlatformScopedSearch';
import { PlatformFavoriteButton } from './PlatformFavoriteButton';
import { PlatformCourseCards, PlatformCourseToolbar } from './PlatformCourseCatalog';
import { InstructorAdmissionIntro, INSTRUCTOR_APPLICATION_START } from './PlatformInstructorAdmission';

const loading = () => <PlatformState kind="loading" />;
const PlatformEntityList = dynamic(() => import('./PlatformEntityList').then(module => module.PlatformEntityList), { loading });
const EventCards = dynamic(() => import('./PlatformEntityList').then(module => module.EventCards), { loading });
const InstructorCourseCreateDialog = dynamic(() => import('./PlatformInstructorCourseCreate').then(module => module.InstructorCourseCreateDialog),
  { ssr: false });
const PlatformCourseCheckout = dynamic(() => import('./PlatformCourseCheckout'), { ssr: false });
const PlatformCourseReviewButton = dynamic(() => import('./PlatformLearningActions').then(module => module.PlatformCourseReviewButton),
  { ssr: false });
const PlatformCourseOrder = dynamic(() => import('./PlatformOrderPayment').then(module => module.PlatformCourseOrder),
  { ssr: false, loading: () => <PlatformState kind="loading" /> });
const PlatformOrderPayment = dynamic(() => import('./PlatformOrderPayment').then(module => module.PlatformOrderPayment),
  { ssr: false, loading: () => <PlatformState kind="loading" /> });
const PlatformPrivacySettings = dynamic(() => import('./PlatformPrivacySettings').then(module => module.PlatformPrivacySettings),
  { ssr: false, loading: () => <PlatformState kind="loading" /> });
const PlatformQrAdmin = dynamic(() => import('./PlatformQrAdmin').then(module => module.PlatformQrAdmin),
  { ssr: false, loading: () => <PlatformState kind="loading" /> });
const PlatformHomepageAdmin = dynamic(() => import('./PlatformHomepageAdmin').then(module => module.PlatformHomepageAdmin),
  { ssr: false, loading: () => <PlatformState kind="loading" /> });
const PlatformLearningWorkspace = lazy(() => import('./PlatformLearningWorkspace').then(module => ({ default: module.PlatformLearningWorkspace })));
const PlatformInstructorProfile = dynamic(() => import('./PlatformInstructorProfile').then(module => module.PlatformInstructorProfile),
  { ssr: false, loading: () => <PlatformState kind="loading" /> });

const PlatformQrCardStudio = dynamic(
  () => import('./PlatformQrCardStudio').then(module => module.PlatformQrCardStudio),
  { loading: () => <PlatformState kind="loading" /> },
);

const EMPTY_PLATFORM_ENTITIES: PlatformEntity[] = [];

export function PlatformResourceRouteView({
  definition,
  params,
  activityManagementHref,
}: {
  definition: PlatformRouteDefinition;
  params: Record<string, string>;
  activityManagementHref?: string;
}) {
  const t = useT();
  const lang = useLang();
  const router = useEntryRouter();
  const user = useAuthUser();
  const isAdmin = useIsAdmin();
  const inPlatformShell = useContext(PlatformNavigationContext);
  const refreshInstructorAccess = useContext(PlatformInstructorAccessRefreshContext);
  const managedCollection = ['admin-paths', 'admin-coupons', 'account-shipping'].includes(definition.id);
  const eventCatalog = definition.id === 'events';
  const instructorCourseList = definition.id === 'instructor-courses';
  const [showCourseCreate, setShowCourseCreate] = useState(false);
  const [createdCourse, setCreatedCourse] = useState<PlatformEntity>();
  const activityDetail = Boolean(activityManagementHref) && definition.id === 'admin-event';
  const instructorApplication = isPlatformInstructorApplication(definition.id);
  const applicationStart = definition.id === 'teacher-apply-start';
  const pageSizeOptions = definition.area === 'instructor' && definition.id !== 'teacher-apply' ? PLATFORM_INSTRUCTOR_PAGE_SIZES
    : definition.id === 'courses' ? [20, 50, 60] : [20, 50, 100];
  const defaultPageSize = pageSizeOptions[0];
  const [mounted, setMounted] = useState(false);
  // Filters and pagination replace the URL together. Lesson navigation has its own history.
  const [{ q: query, page: rawPage, pageSize: rawPageSize, category, puzzle, price, level, pending: pendingOnly,
    sort, eventStatus, eventFormat, owned, trial, checkout, stay, days }, setFilters] = useQueryStates({
    q: parseAsString.withDefault(''),
    page: parseAsInteger.withDefault(1),
    pageSize: parseAsInteger.withDefault(defaultPageSize),
    category: parseAsString.withDefault(definition.id === 'admin-applications' ? 'pending' : ''),
    puzzle: parseAsString.withDefault(''),
    price: parseAsStringEnum<string>(['', 'free', 'paid']).withDefault(''),
    level: parseAsStringEnum(['', ...COURSE_LEVEL_TAGS.map(tag => tag.slice(6)), 'unknown']).withDefault(''),
    pending: parseAsStringEnum(['0', '1'] as const).withDefault('0'),
    sort: parseAsStringEnum(['title', 'updated'] as const).withDefault('updated'),
    eventStatus: parseAsStringEnum(['all', 'current', 'ended'] as const).withDefault('all'),
    eventFormat: parseAsStringEnum(['all', 'online', 'offline'] as const).withDefault('all'),
    owned: parseAsStringEnum(['0', '1'] as const).withDefault('0'),
    trial: parseAsStringEnum(['0', '1'] as const).withDefault('0'),
    checkout: parseAsString,
    stay: parseAsStringEnum(['0', '1'] as const).withDefault('0'),
    days: parseAsInteger.withDefault(30),
  });
  const updateQuery = (value: string) => {
    if (instructorCourseList) setCreatedCourse(undefined);
    void setFilters({ page: null, q: value || null });
  };
  const updatePage = (page: number) => { void setFilters({ page }); };
  const updatePageSize = (pageSize: number) => { void setFilters({ page: null, pageSize }); };
  const page = Math.max(1, rawPage);
  const pageSize = pageSizeOptions.includes(rawPageSize) ? rawPageSize : defaultPageSize;
  const [{ lesson: selectedLessonId, t: lessonStartTime }, setClassroomQuery] = useQueryStates(
    { lesson: parseAsString, t: parseAsFloat }, { history: 'push', shallow: true, scroll: false },
  );
  const [applicationRefreshing, setApplicationRefreshing] = useState(false);
  const [result, setResult] = useState<PlatformResourceResult | null>(null);
  const [courseCatalogLoading, setCourseCatalogLoading] = useState(false);
  const collectionSearchScope = definition.id === 'paths' || definition.id === 'news' || definition.id === 'instructor-courses' ? definition.id : null;
  // Collection-only routes have no domain-detail content or embedded creation forms.
  const catalogOnly = Boolean(collectionSearchScope) || eventCatalog || definition.id === 'courses';
  const [collectionCategories, setCollectionCategories] = useState<readonly string[]>([]);
  useEffect(() => {
    if (collectionSearchScope && result) setCollectionCategories(result.categories ?? []);
  }, [collectionSearchScope, result]);
  const collectionFilterGroups: PlatformFilterGroup[] = [];
  if (collectionCategories.length || category) collectionFilterGroups.push({
    id: 'category', label: t('分类', 'Category'), value: category || '', defaultValue: '',
    presentation: collectionCategories.length > 8 ? 'list' : 'chips',
    searchPlaceholder: collectionCategories.length > 8 ? t('搜索分类', 'Search categories') : undefined,
    options: [{ value: '', label: t('全部', 'All') },
      ...[...new Set([...collectionCategories, ...(category ? [category] : [])])].map(value => ({ value, label: value }))],
  });
  collectionFilterGroups.push({ id: 'sort', label: t('排序', 'Sort'), value: sort, defaultValue: 'updated',
    options: [{ value: 'updated', label: t('最近更新', 'Updated') }, { value: 'title', label: t('标题', 'Title') }] });
  const collectionFilters = {
      title: collectionSearchScope === 'news' ? t('筛选资讯', 'Filter news')
        : collectionSearchScope === 'instructor-courses' ? t('筛选讲师课程', 'Filter instructor courses') : t('筛选学习路径', 'Filter learning paths'),
      groups: collectionFilterGroups,
      apply: (values: Record<string, string>) => { void setFilters({ page: null, category: values.category || null, sort: values.sort === 'title' ? 'title' : 'updated' }); },
  };
  const collectionSearchInMasthead = usePlatformSearchBinding(collectionSearchScope ?? 'paths', query, updateQuery, Boolean(collectionSearchScope) && !instructorCourseList, {
    routeId: definition.id, filters: collectionSearchScope && !instructorCourseList ? collectionFilters : undefined,
  });
  const [error, setError] = useState<Error | null>(null);
  const [retry, setRetry] = useState(0);
  const [pendingAction, setActionBusy] = useState<string | null>(null);
  const editorWriting = useRef(false);
  const [openingOrder, startOrderNavigation] = useTransition();
  const [openingMembership, startMembershipNavigation] = useTransition();
  const actionBusy = openingOrder ? 'create-order' : openingMembership ? 'redeem-invite' : pendingAction;
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const instructorApplicationFlow = instructorApplication || definition.id === 'admin-application';
  const [reviewMessage, setReviewMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const courseOwner = user ? String(user.uid ?? user.wcaId) : '';
  const [ownedCourseResult, setOwnedCourseResult] = useState<{ owner: string; courses: ReadonlyMap<string, PlatformEntity> } | null>(null);
  const ownedCourses = useMemo<ReadonlyMap<string, PlatformEntity>>(() => courseOwner && ownedCourseResult?.owner === courseOwner ? ownedCourseResult.courses : new Map(), [courseOwner, ownedCourseResult]);
  const redeemedCourseIds = useMemo(() => new Set(ownedCourses.keys()), [ownedCourses]);
  const qrAdminMode = ({ 'admin-qr': 'manage', 'admin-qr-stats': 'stats', 'admin-qr-prompts': 'prompts' } as const)[definition.id as 'admin-qr' | 'admin-qr-stats' | 'admin-qr-prompts'];
  const searchable = ['paths', 'news', 'shop', 'search', 'admin-courses', 'admin-paths', 'admin-events', 'admin-news', 'admin-products', 'instructor-courses', 'orders', 'admin-orders', 'admin-coupons', 'admin-payouts', 'admin-reconcile', 'admin-applications'].includes(definition.id);
  const sortable = ['paths', 'news', 'shop', 'admin-courses', 'admin-paths', 'admin-events', 'admin-news', 'admin-products', 'instructor-courses'].includes(definition.id);
  const newRoute = useMemo(() => PLATFORM_ROUTES.find(route => route.pattern === `${definition.pattern}/new`), [definition.pattern]);
  const learningWorkspace = isPlatformLearningWorkspace(definition.id);
  const instructorProfile = definition.id === 'instructor-profile';
  const instructorLessonEdit = definition.id === 'instructor-lesson-edit';
  const instructorLessonNew = definition.id === 'instructor-lesson-new';
  const instructorVideoNew = definition.id === 'instructor-video-new';
  const instructorAuthoring = instructorVideoNew || instructorLessonNew;
  const instructorCourseEditor = isPlatformInstructorCourseEditor(definition.id);
  const adminCourse = definition.id === 'admin-course';
  const canCreateInstructorContent = instructorVideoNew && result?.items[0]?.data?.instructorStatus === 'active';
  const isQrCardStudio = definition.id === 'admin-qr-cards';
  const loadsResource = !isQrCardStudio && !learningWorkspace && !qrAdminMode && definition.kind !== 'canonical' && Boolean(definition.resource)
    && definition.id !== 'account-invites'
    && definition.id !== 'account-privacy'
    && (definition.kind !== 'form' || instructorApplication || instructorAuthoring);
  const permissionDenied = error instanceof PlatformPermissionError;
  const courseCatalog = definition.id === 'courses';
  const courseClassroom = isPlatformCourseClassroom(definition.id);
  const courseAccessOwner = definition.id === 'course-detail' || courseClassroom ? courseOwner : '';
  const pendingFilter = ['admin-payouts', 'admin-reconcile'].includes(definition.id);
  // This route remounts on account changes. Keep the shared bookmark list across filters and pages only.
  const [courseFavorites, setCourseFavorites] = useState<Set<string> | null>();
  const [favoritesAttempt, retryFavorites] = useState(0);
  useEffect(() => {
    if (!courseCatalog || !mounted || !courseOwner) return;
    const controller = new AbortController();
    void loadPlatformResource('account-favorites', { params: {}, signal: controller.signal }).then(({ items }) => {
      if (!controller.signal.aborted) setCourseFavorites(new Set(items.filter(item => item.data?.targetType === 'course').map(item => item.id)));
    }).catch(() => { if (!controller.signal.aborted) setCourseFavorites(null); });
    return () => controller.abort();
  }, [courseCatalog, mounted, courseOwner, favoritesAttempt]);
  const courseBookmark = (item: PlatformEntity) => {
    if (courseOwner && !courseFavorites) return null;
    return <PlatformFavoriteButton definition={definition} targetType="course" entityId={item.id} courseTitle={item.title} iconOnly
      collection={courseFavorites ? {
        active: courseFavorites.has(item.id),
        onSaved: active => setCourseFavorites(current => {
          if (!current) return current;
          const next = new Set(current);
          if (active) next.add(item.id); else next.delete(item.id);
          return next;
        }),
      } : undefined} />;
  };
  const ownedCatalog = courseCatalog && owned === '1';
  const requestTrial = courseCatalog && trial === '1';
  const requestPuzzle = courseCatalog ? puzzle || '' : '';
  const requestPrice = courseCatalog ? price || '' : '';
  const requestLevel = courseCatalog ? level || '' : '';
  const requestPending = pendingFilter && pendingOnly === '1';
  // The public event API cannot filter by venue, time status or competition mode.
  const resourceQuery = eventCatalog ? '' : query;
  const resourceSort = eventCatalog ? 'updated' : sort;
  const resourcePage = eventCatalog ? 1 : page;
  const resourcePageSize = eventCatalog ? 60 : pageSize;

  const courseCheckout = definition.id === 'course-detail' && checkout === '1' && !error && !!result?.items[0] && canCheckoutCourse(result.items[0]);
  useDocumentTitle(courseCheckout ? '课程结算' : definition.title.zh, courseCheckout ? 'Course checkout' : definition.title.en, definition.id === 'course-detail');
  // The detail and checkout share a route. Keep the order lock until the request
  // settles, but discard its navigation and messages after leaving checkout.
  const checkoutEpoch = useRef(0);
  const courseOrder = useRef<OrderAttempt | null>(null);
  useEffect(() => {
    if (definition.id !== 'course-detail') return;
    checkoutEpoch.current += 1;
    setActionMessage(null);
  }, [definition.id, courseCheckout]);
  const actionScope = useRef({ active: false, epoch: 0 });
  useEffect(() => {
    setMounted(true);
    const scope = actionScope.current;
    scope.active = true;
    scope.epoch += 1;
    return () => { scope.active = false; scope.epoch += 1; };
  }, []);
  const allowed = (definition.access === 'public' && !ownedCatalog)
    || (definition.access === 'admin' ? isAdmin : Boolean(user));

  // Keep the existing loading surface while the module is fetched. The access
  // decision itself always uses the current account, even during a transition.
  const showWorkspace = useDeferredValue(mounted && allowed && learningWorkspace);

  useEffect(() => {
    if (!mounted || !allowed || !definition.resource || !loadsResource) return;
    const includeCourseAccess = Boolean(courseAccessOwner);
    const controller = new AbortController();
    if (courseCatalog) setCourseCatalogLoading(true);
    // The route is keyed by account and params. Keep the new-item draft mounted
    // when a list refreshes within that same scope.
    else if (!managedCollection && !instructorCourseEditor && !['course-detail', 'teacher-apply', 'admin-course'].includes(definition.id)) setResult(null);
    if (definition.id !== 'teacher-apply') setError(null);
    const resource = courseClassroom ? 'courses' : definition.resource;
    const load = (withAccess: boolean, nextPage = resourcePage) => loadPlatformResource(resource, {
      routeId: definition.id,
      params,
      query: resourceQuery,
      sort: resourceSort,
      owned: owned === '1',
      page: nextPage, pageSize: resourcePageSize, category: courseCatalog ? category || '' : category, puzzle: requestPuzzle, facets: courseCatalog, pendingOnly: requestPending,
      ...(courseCatalog && { price: requestPrice, level: requestLevel }),
      ...(requestTrial && { trialOnly: true }),
      moderationPage: adminCourse ? Math.min(10000, nextPage) : undefined,
      days: resource === 'admin-analytics' ? days : undefined,
      // Both admin entry points edit standalone activities. Competition events belong to their own workflow.
      activitiesOnly: resource === 'admin-events',
      includeCourseAccess: withAccess,
      signal: controller.signal,
    });
    const request = load(includeCourseAccess).then(value => includeCourseAccess && !controller.signal.aborted
          ? loadLegacyCourseLessonAccess(value, controller.signal)
          : value).catch((reason: unknown) => {
          if (includeCourseAccess && !controller.signal.aborted
            && (reason instanceof PlatformPermissionError || reason instanceof WebSessionRestoreError)) return load(false);
          throw reason;
        });
    void request.then(async value => {
      if (controller.signal.aborted) return;
      const maxPage = adminCourse ? Math.min(10000, resourcePage) : value.total === undefined ? resourcePage : Math.max(1, Math.ceil(value.total / (value.pageSize ?? resourcePageSize)));
      if (eventCatalog && maxPage > 1) {
        const items = new Map(value.items.map(item => [item.id, item]));
        for (let nextPage = 2; nextPage <= maxPage; nextPage += 1) {
          const next = await load(false, nextPage);
          if (controller.signal.aborted) return;
          for (const item of next.items) items.set(item.id, item);
        }
        setResult({ ...value, items: [...items.values()] });
        return;
      }
      if (resourcePage > maxPage) { void setFilters({ page: maxPage }); return; }
      setResult(value);
      if (definition.id === 'teacher-apply') setError(null);
      if (courseCatalog) setCourseCatalogLoading(false);
    }).catch((reason: unknown) => {
      if (controller.signal.aborted) return;
      if (instructorCourseEditor && !canKeepEditorOnRefresh(reason)) setResult(null);
      setError(reason instanceof Error ? reason : new Error(String(reason)));
      if (courseCatalog) setCourseCatalogLoading(false);
    }).finally(() => {
      if (!controller.signal.aborted && definition.id === 'teacher-apply') setApplicationRefreshing(false);
    });
    return () => controller.abort();
  }, [allowed, adminCourse, instructorCourseEditor, definition.id, definition.resource, loadsResource, mounted, owned, params, retry, managedCollection, courseCatalog, eventCatalog, resourceQuery, resourceSort, resourcePage, resourcePageSize, category, requestPuzzle, requestPrice, requestLevel, requestTrial, requestPending, days, courseAccessOwner, courseClassroom]);

  const catalogCourseIds = courseCatalog ? result?.items.map(item => item.id).join(',') : undefined;
  useEffect(() => {
    if (!mounted || !user || !catalogCourseIds) return;
    const controller = new AbortController();
    void loadPlatformResource('account-courses', { params: {}, courseIds: catalogCourseIds, signal: controller.signal }).then(({ items }) => {
      if (!controller.signal.aborted) {
        setOwnedCourseResult({ owner: courseOwner, courses: new Map(items.filter(item => item.status === 'active' && item.data?.hasCurrentGrant !== false).map(item => [item.id, item])) });
      }
    }).catch(() => {
      if (!controller.signal.aborted) setOwnedCourseResult(null);
    });
    return () => controller.abort();
  }, [mounted, user, courseOwner, catalogCourseIds, retry]);

  const sortedItems = useMemo(() => {
    if (!result) return [];
    return result.items.map(item => {
      const localized = localizePlatformEntity(item, lang);
      if (definition.resource && ['courses', 'instructor-courses', 'admin-courses'].includes(definition.resource)) {
        return { ...localized, summary: courseSummary(item.data ?? {}, lang) || localized.summary };
      }
      if (instructorApplication) return { ...localized, title: t('讲师申请', 'Instructor application') };
      if (definition.resource === 'admin-applications') {
        const name = item.data?.applicantDisplayName;
        return { ...localized, title: typeof name === 'string' && name.trim() ? name.trim() : t('未知申请人', 'Unknown applicant') };
      }
      return localized;
    });
  }, [result, lang, definition.id, definition.resource, instructorApplication, t]);

  const allEvents = useEventCatalog(sortedItems, eventCatalog);
  const eventQuery = eventCatalog ? query?.trim().toLocaleLowerCase(lang) ?? '' : '';
  const hasEventFilters = Boolean(eventQuery || category || eventStatus !== 'all' || eventFormat !== 'all');
  const matchingEvents = useMemo(() => {
    const matches = allEvents.filter(({ item, location, online, state }) =>
      (eventStatus === 'all' || (eventStatus === 'ended') === (state === 'ended'))
      && (eventFormat === 'all' || (eventFormat === 'online') === online)
      && (!eventQuery || [item.title, item.data?.titleZh, item.data?.titleEn, location]
        .some(value => typeof value === 'string' && value.toLocaleLowerCase(lang).includes(eventQuery))));
    const sorted = sort === 'title' ? matches.sort((a, b) => a.item.title.localeCompare(b.item.title, lang)) : matches;
    return eventStatus === 'all' ? sorted.sort((a, b) => Number(a.state === 'ended') - Number(b.state === 'ended')) : sorted;
  }, [allEvents, eventStatus, eventFormat, eventQuery, sort, lang]);
  const eventTotal = matchingEvents.length;
  const eventPages = Math.max(1, Math.ceil(eventTotal / pageSize));
  const eventPage = Math.min(page, eventPages);
  const visibleEvents = matchingEvents.slice((eventPage - 1) * pageSize, eventPage * pageSize);
  const showEventGroups = eventStatus === 'all' && matchingEvents.some(event => event.state === 'ended');

  const courseEntries = useMemo(() => courseCatalog
    ? sortedItems.map(course => ({ course, details: courseCatalogDetails(course, { inferPuzzle: true }) }))
    : [], [courseCatalog, sortedItems]);
  const hasCourseFilters = Boolean(query || puzzle || category || requestPrice || requestLevel || requestTrial || ownedCatalog);
  usePageScrollRestoration(courseCatalog && allowed && !!result && !courseCatalogLoading && !error,
    'platform-courses', JSON.stringify([courseOwner, query, puzzle, category, requestPrice, requestLevel, requestTrial, ownedCatalog, sort, page, pageSize]));
  const { coursePuzzles, courseTopicPuzzles } = useMemo(() => {
    const tags = new Set(courseCatalog ? result?.categories ?? courseEntries.flatMap(entry => entry.details.tags) : []);
    const coursePuzzles = new Set([...tags].filter(tag => tag.startsWith('puzzle:') && isCourseCatalogTag(tag)).map(tag => tag.slice(7)));
    const courseTopicPuzzles = new Map(COURSE_TOPIC_IDS.flatMap(topic => {
      if (!courseCatalog || (!tags.has(`topic:${topic}`) && category !== topic)) return [];
      const puzzles = result?.catalogTopicPuzzles?.[topic] ?? [...new Set(courseEntries
        .filter(entry => entry.details.topics.includes(topic)).flatMap(entry => entry.details.puzzles))];
      return [[topic, puzzles] as const];
    }));
    return { coursePuzzles, courseTopicPuzzles };
  }, [courseCatalog, result, courseEntries, category]);
  const courseTopics = COURSE_TOPIC_IDS.filter(topic =>
    topic === category || (puzzle ? courseTopicPuzzles.get(topic)?.includes(puzzle) : courseTopicPuzzles.has(topic)));
  const visibleCourses = useMemo(() => ownedCourses.size
    ? [...courseEntries].sort((a, b) => Number(ownedCourses.has(b.course.id)) - Number(ownedCourses.has(a.course.id)))
    : courseEntries, [courseEntries, ownedCourses]);
  const courseTotal = result?.total ?? visibleCourses.length;
  const coursePages = Math.max(1, Math.ceil(courseTotal / (result?.pageSize ?? pageSize)));

  const visibleRedeemedCourseIds = useMemo<ReadonlySet<string>>(() => {
    if (definition.id !== 'account-courses') return redeemedCourseIds;
    return new Set(sortedItems.filter((item) => item.status === 'active').map((item) => item.id));
  }, [definition.id, redeemedCourseIds, sortedItems]);

  // Keep the entire order current after native checkout, QR payment, or a provider return.
  const pollOrder = useRef<(() => Promise<boolean>) | null>(null);
  const [orderStale, setOrderStale] = useState(false);
  const orderStatus = definition.id === 'order-detail' ? result?.items[0]?.data?.status : undefined;
  useEffect(() => {
    if (actionBusy || definition.id !== 'order-detail' || !mounted || !allowed || orderStatus !== 'pending_payment') return;
    const controller = new AbortController();
    let request: Promise<boolean> | null = null;
    const refreshOrder = async () => {
      if (document.visibilityState === 'hidden' || controller.signal.aborted) return false;
      try {
        const next = await loadPlatformResource('orders', { routeId: 'order-detail', params, signal: controller.signal });
        if (controller.signal.aborted) return false;
        if (!next.items[0]) throw new Error('Order missing');
        setOrderStale(false);
        setResult(next);
        return true;
      } catch {
        if (!controller.signal.aborted) setOrderStale(true);
        return false;
      }
    };
    const check = () => request ??= refreshOrder().finally(() => { request = null; });
    pollOrder.current = check;
    const onReturn = () => { void check(); };
    const timer = window.setInterval(onReturn, 3000);
    window.addEventListener('focus', onReturn);
    document.addEventListener('visibilitychange', onReturn);
    return () => {
      pollOrder.current = null;
      controller.abort(); window.clearInterval(timer);
      window.removeEventListener('focus', onReturn);
      document.removeEventListener('visibilitychange', onReturn);
    };
  }, [definition.id, mounted, allowed, orderStatus, params, actionBusy]);

  const runAction = async (action: PlatformActionId, id?: string, payload: Record<string, unknown> = {}): Promise<PlatformActionResult | undefined> => {
    const epoch = actionScope.current.epoch;
    const profileEntityId = definition.id === 'instructor-profile' ? result?.items[0]?.id : undefined;
    const orderEpoch = checkoutEpoch.current;
    const isMounted = () => actionScope.current.active && actionScope.current.epoch === epoch;
    const isCurrent = () => isMounted() && (action !== 'create-order' || checkoutEpoch.current === orderEpoch);
    if (!isCurrent()) return undefined;
    if (action === 'delete-course') {
      const course = sortedItems.find(item => item.id === id);
      if (!course || course.status === 'archived' || !window.confirm(t(
        `确定删除「${course.title}」吗？课程将归档，已购或已兑换的学员也将无法继续学习。重新发布需新建课程。`,
        `Delete “${course.title}”? The course will be archived. Even learners who paid or redeemed a code will lose access. To publish again, create a new course.`,
      ))) return undefined;
    }
    if(action==='apply-instructor'&&applicationStart&&result?.instructorHomepageDraft===false){
      setActionMessage(t('新版讲师申请需要更新服务后才能提交。已填写资料暂时保留，请联系管理员。','The service must be updated before this application can be submitted. Your entries remain available; contact an administrator.'));
      return undefined;
    }
    const key = id ? `${action}:${id}` : action;
    if (instructorCourseEditor) {
      if (editorWriting.current) return undefined;
      editorWriting.current = true;
    }
    setActionBusy(key);
    if (instructorCourseList) setCreatedCourse(undefined);
    setActionMessage(null);
    if (action === 'submit-review') setReviewMessage(null);
    try {
      const response = await executePlatformAction(definition, { action, resourceId: id, payload });
      if (action === 'enroll' || action === 'redeem-invite') notifyHomework();
      if (action === 'archive-instructor' || action === 'withdraw-instructor-application') refreshInstructorAccess();
      if (action === 'create-order' && courseCheckout && (response.id || response.orderId) && courseOrder.current && courseOrder.current.key === payload.requestKey) {
        // A known order ends the creation attempt, even if opening its provider fails.
        courseOrder.current.confirmed = true;
      }
      if (!isCurrent()) return undefined;
      // Pending orders are already polled above. A full reload would discard the
      // payment form's agreement and hide the QR code we just issued.
      if (definition.id === 'order-detail' && action === 'start-payment' && isPlatformPaymentAttemptResult(response)) return response;
      if (action === 'create-order') {
        // Continue from the confirmed order, without remounting the purchase form.
        const orderId = response.orderId ?? response.id;
        if (orderId) {
          const href = `${lang === 'zh' ? '/zh' : ''}/platform/orders/${encodeURIComponent(orderId)}`;
          // Only the explicit course payment click can initiate a charge. A restored
          // order, shared link or browser refresh must never initiate a new one.
          if (courseCheckout && response.status === 'pending_payment' && response.currency === payload.expectedCurrency
            && response.totalAmountMinor === payload.expectedTotalAmountMinor && Number(response.totalAmountMinor) > 0
            && (payload.provider === 'wechat' || payload.provider === 'alipay') && (payload.clientType === 'pc' || payload.clientType === 'wap')) {
            try {
              const payment = await executePlatformAction(definition, { action: 'start-payment', resourceId: orderId,
                payload: { provider: payload.provider, clientType: payload.clientType, lang } });
              if (!isCurrent()) return undefined;
              if (isPlatformPaymentAttemptResult(payment) && payment.checkoutUrl) {
                rememberPlatformReceipt(response.orderNumber, lang);
                window.location.assign(payment.checkoutUrl);
                return response;
              }
            } catch {
              if (!isCurrent()) return undefined;
              setActionMessage(t('订单已保留，未能打开支付。请从原订单继续。', 'Your order was saved. Open it to retry payment.'));
              return { status: 'requote' };
            }
          }
          startOrderNavigation(() => courseCheckout ? router.replace(href) : router.push(href));
        } else setActionMessage(t('暂时无法确认订单，请先查看我的订单。', 'Could not confirm the order. Check your orders before trying again.'));
        return response;
      }
      if (activityManagementHref && definition.id === 'admin-event-new' && action === 'admin-save' && response.event?.id) {
        const path = (lang === 'zh' ? '/zh' : '') + activityManagementHref;
        router.replace(`${path}/${encodeURIComponent(response.event.id)}`);
        return response;
      }
      if (definition.id === 'instructor-profile' && (action === 'initialize-instructor-profile' || action === 'link-instructor-profile')) {
        const teacherEntryId = Number(response.teacherEntryId ?? (action === 'link-instructor-profile' ? payload.teacherEntryId : undefined));
        if (!Number.isSafeInteger(teacherEntryId) || teacherEntryId <= 0) throw new Error(t('暂时无法确认个人主页，请重试。', 'Unable to confirm the personal profile. Try again.'));
        // Use the committed association immediately; do not remount and repeat
        // the repair while an older read response may still be in flight.
        setResult(previous => previous ? { ...previous, items: previous.items.map(item => item.id === profileEntityId ? {
          ...item, data: { ...item.data, teacherEntryId },
        } : item) } : previous);
        return response;
      }
      if (action === 'redeem-invite') {
        if (response.membershipId) {
          setActionMessage(t('课程会员已生效。', 'Your course membership is active.'));
          startMembershipNavigation(() => router.replace(`${lang === 'zh' ? '/zh' : ''}/platform/account/membership`));
          return response;
        }
        let courseId = response.courseId;
        if (!courseId && response.entitlementId) {
          const { items } = await loadPlatformResource('entitlements', { params: {} });
          if (!isCurrent()) return undefined;
          const entitlement = items.find((item) => item.id === response.entitlementId);
          courseId = typeof entitlement?.data?.courseId === 'string' ? entitlement.data.courseId : null;
        }
        if (!courseId) throw new Error(t('兑换成功，但无法定位课程。请刷新后重试。', 'Code redeemed, but the course could not be located. Please refresh and try again.'));
        window.location.replace(currentEntryHref(`${lang === 'zh' ? '/zh' : ''}/platform/courses/${encodeURIComponent(courseId)}`, 'replace'));
        return response;
      }
      if (action === 'submit-review') setReviewMessage({ text: t('评价已保存。', 'Review saved.') });
      else setActionMessage(['start-payment', 'enroll'].includes(action) || instructorApplicationFlow || (instructorAuthoring && action === 'save-course-lesson') ? null
        : action === 'delete-course' ? t('课程已删除并归档。', 'Course deleted and archived.')
        : response.course?.unchanged || response.lesson?.unchanged || response.quiz?.unchanged ? t('与已发布版本一致。', 'Matches the published version.')
        : action === 'admin-save' && adminCourse ? (payload.isPublic ? t('课程已重新上架。', 'Course listed.') : t('课程已下架。', 'Course taken down.'))
        : action === 'hide-course-review' ? t('评价已隐藏。', 'Review hidden.')
        : instructorCourseEditor && payload.status === 'published' ? t('已发布。', 'Published.')
        : instructorCourseEditor && (payload.status === 'draft' || payload.status === 'working_draft') ? t('草稿已保存。', 'Draft saved.')
        : response.message ?? t('操作已完成。', 'Action completed.'));
      if (definition.id === 'admin-qr-detail' && action === 'admin-save' && params.code
        && response.code && response.code !== params.code) {
        const url = new URL(window.location.href);
        url.pathname = `${url.pathname.slice(0, url.pathname.lastIndexOf('/') + 1)}${encodeURIComponent(response.code)}`;
        url.search = '';
        window.location.replace(url);
        return response;
      }
      if (definition.id === 'teacher-apply') setApplicationRefreshing(true);
      if (!(applicationStart && action === 'apply-instructor') && !(instructorLessonNew && action === 'save-course-lesson')
        && !(instructorVideoNew && (action === 'save-instructor-course' || action === 'save-course-lesson'))) setRetry((value) => value + 1);
      return response;
    } catch (reason) {
      if (isCurrent()) {
        if (action === 'submit-review') {
          const requiresAccess = reason instanceof Error && reason.message.includes('An active course entitlement is required');
          setReviewMessage({ error: true, text: requiresAccess
            ? t('解锁课程后可评价。', 'Unlock this course to leave a review.')
            : t('评价未保存，请重试。', 'Your review was not saved. Please try again.') });
        } else if (action === 'initialize-instructor-profile' || action === 'link-instructor-profile') {
          const message = reason instanceof Error ? reason.message : '';
          setActionMessage(reason instanceof PlatformPermissionError
            ? t('讲师权限已失效，请重新登录或联系管理员。', 'Instructor access is unavailable. Sign in again or contact an administrator.')
            : /legacy teacher profile|already linked|canonical profile|administrator selection/i.test(message)
              ? t('存在尚未确认的历史资料，请联系管理员核对。', 'Unconfirmed legacy profiles exist. Contact an administrator.')
              : /404|not found/i.test(message)
                ? t('个人主页同步接口尚不可用，请联系管理员更新服务。', 'The profile sync endpoint is unavailable. Contact an administrator to update the service.')
                : t('个人主页同步失败，请重试。', 'Profile synchronization failed. Try again.'));
        } else if (instructorApplicationFlow) {
          const message = reason instanceof Error ? reason.message : '';
          setActionMessage(reason instanceof PlatformPermissionError
            ? t('当前账号无法执行此操作，请重新登录或联系管理员。', 'This account cannot perform the action. Sign in again or contact an administrator.')
            : /pending instructor application|already been decided|Only pending applications|already has an instructor record|Only active instructors/.test(message)
              ? t('申请状态已变化，请刷新页面查看最新结果。', 'The application status changed. Refresh to see the latest result.')
              : applicationStart ? t('提交未完成，已填内容已保留，请稍后重试。', 'Submission failed. Your entries are preserved — please try again.')
              : t('操作未完成，已保留输入内容，请稍后重试。', 'The action did not complete. Your input is preserved; try again shortly.'));
        } else if (action === 'create-order' && !courseCheckout && payload.expectedTotalAmountMinor != null && reason instanceof OrderQuoteConflict) {
          setActionMessage(t(reason.copy.zh, reason.copy.en));
          return { status: 'requote' };
        } else if (action === 'create-order' && courseCheckout) {
          const reasonText = reason instanceof Error ? reason.message : '';
          setActionMessage(reasonText === 'Order total changed'
            ? t('价格已变动，请重新确认。', 'The price has changed. Please review the new total.')
            : ['A pending order already exists for this course', 'Course already purchased', 'Course payment is unavailable', 'Course payment requires review'].includes(reasonText)
              ? null : t('未能确认下单结果，请先查看订单。', 'Could not confirm your purchase. Check your orders first.'));
          return { status: 'requote' };
        } else if (definition.id === 'order-detail' && action === 'cancel-order') {
          setActionMessage(t('未能取消，请刷新订单查看当前状态。', 'Could not cancel the order. Refresh to check its status.'));
        } else if (definition.id === 'order-detail' && action === 'start-payment') {
          setActionMessage(t('未能打开支付，请刷新订单状态后重试。', 'Could not open checkout. Check the order status and try again.'));
        } else if (action === 'enroll') {
          setActionMessage(t('报名未完成，请重试。', 'Enrollment could not be completed. Try again.'));
        } else if (reason instanceof PlatformCourseEditConflict) {
          setActionMessage(t('课程已有更新。请保留本页输入，在新标签页重新打开课程，核对最新内容后再保存。',
            'This course has changed. Keep this tab open, reopen the course in a new tab, and review the latest version before saving.'));
        } else if (reason instanceof Error && reason.message === 'Lesson slug or order conflicts with an existing lesson') {
          setActionMessage(t('课时别名或排序已被占用，请修改后再保存。', 'This lesson slug or order is already taken. Choose another and save again.'));
        } else if (reason instanceof Error && reason.message === 'Course URL identifier is already in use') {
          setActionMessage(t('课程未能保存，请重新打开页面后重试。', 'Could not save the course. Reopen the page and try again.'));
        } else if (reason instanceof Error && reason.message === 'Publish at least one lesson before publishing a paid course') {
          setActionMessage(t('请先发布至少一节课时，再发布这门付费课程。', 'Publish at least one lesson before publishing this paid course.'));
        } else if (reason instanceof Error && reason.message === 'The submitted lesson video is unavailable') {
          setActionMessage(t('视频无法读取，请确认上传完成后重试。', 'The video is unavailable. Check that the upload finished and try again.'));
        } else if (reason instanceof Error && ['Deleted courses cannot be restored', 'Restore the archived course to draft first'].includes(reason.message)) {
          setActionMessage(t('课程已归档。如需重新发布，请新建课程。', 'This course is archived. To publish again, create a new course.'));
        } else if (reason instanceof Error && reason.message === 'Cannot remove the last published lesson of a paid course') {
          setActionMessage(t('这是付费课程最后一节已发布的课。请先发布其他课时，或删除整门课程。', 'This is the last published lesson in a paid course. Publish another lesson first or delete the course.'));
        } else if (reason instanceof Error && reason.message === 'Deleted videos must be submitted as new lessons') {
          setActionMessage(t('视频课时已删除，请新建课时。', 'This video lesson was deleted. Create a new lesson.'));
        } else if (reason instanceof Error && reason.message === 'Restore the archived lesson to draft first') {
          setActionMessage(t('请先将归档课时恢复为草稿。', 'Restore the archived lesson to draft first.'));
        } else if (reason instanceof Error && reason.message === 'Restore the archived quiz to draft first') {
          setActionMessage(t('请先将归档测验恢复为草稿。', 'Restore the archived quiz to draft first.'));
        } else if (action === 'delete-course') {
          setActionMessage(t('无法确认删除结果，请刷新课程列表后重试。', 'Could not confirm deletion. Refresh the course list before trying again.'));
        } else if ((instructorAuthoring || instructorCourseList)
          && (reason instanceof TypeError || (reason instanceof Error && /^API error 5\d\d$/.test(reason.message)))) {
          setActionMessage(action === 'save-instructor-course'
            ? t('课程创建未完成，请重试。已填写的资料仍在。', 'Course creation was interrupted. Try again. Your entries are still here.')
            : t('课时保存未完成，请重试。已填写的内容仍在。', 'Saving was interrupted. Try again. Your entries are still here.'));
        } else setActionMessage(userErrorMessage(reason, { zh: '操作失败，请稍后重试。', en: 'Action failed. Please try again.' }));
      }
    } finally {
      if (instructorCourseEditor) editorWriting.current = false;
      if (isMounted()) setActionBusy(null);
    }
    return undefined;
  };

  if (definition.id === 'account-invites') {
    return <div className="platform-route platform-redemption">
      <div className="page-heading self-start">
        <PageBackLink fallback="/platform/account/courses" />
        <h1 className="sr-only">{titleFor(t, definition)}</h1>
      </div>
      {!mounted ? <PlatformState kind="loading" /> : !user ? (
        <AppLink href={`/account${nextQuery(`${lang === 'zh' ? '/zh' : ''}/platform/account/invites`)}`} className="platform-button" prefetch={false}>{t('登录', 'Sign in')}</AppLink>
      ) : (
        <>
          <PlatformDomainActions definition={definition} params={params} busy={actionBusy} runAction={runAction} />
          {actionMessage ? <p className="platform-action-message" role="status">{actionMessage}</p> : null}
        </>
      )}
    </div>;
  }
  const courseDetail = definition.id === 'course-detail';
  const acceptCourseManagementEntry = (href: string) => {
    const path = platformPathname(href);
    if (isInstructorCourseListEntry(href) || path === '/platform/instructor') return true;
    // Public course links can use the slug, even when the editor uses its UUID.
    const managed = sortedItems[0];
    return [params.id, managed?.id, managed?.data?.liveSlug ?? managed?.data?.slug].some(id =>
      typeof id === 'string' && id.length > 0 && path === `/platform/courses/${encodeURIComponent(id)}`);
  };
  const inviteManager = definition.id === 'admin-invites';
  const courseSection = definition.id.startsWith('course-section-');
  const returnPath = `${lang === 'zh' ? '/zh' : ''}/platform/${fillPlatformParams(definition.pattern, params)}`;
  const lessonQuery = new URLSearchParams();
  if (selectedLessonId) lessonQuery.set('lesson', selectedLessonId);
  if (lessonStartTime != null) lessonQuery.set('t', String(lessonStartTime));
  const selectClassroomLesson = (id: string) => {
    const selection = { lesson: id === params.lessonId ? null : id, t: null };
    if (definition.id === 'course-lesson') {
      void setClassroomQuery(selection, { history: 'replace' });
    } else {
      void setClassroomQuery(selection);
    }
  };
  const courseSectionLoginHref = `/account${nextQuery(`${returnPath}${lessonQuery.size ? `?${lessonQuery}` : ''}`)}`;
  const libraryGuest = definition.id === 'account-courses' && !user;
  const accountQuery = new URLSearchParams();
  if (!user && ['account-courses', 'account-notes', 'progress', 'orders'].includes(definition.id)) {
    if (page > 1) accountQuery.set('page', String(page));
    if (rawPageSize !== defaultPageSize && rawPageSize > 0 && rawPageSize <= 100) accountQuery.set('pageSize', String(rawPageSize));
    if (definition.id === 'orders' && query) accountQuery.set('q', query.slice(0, 200));
  }
  if (!user && ownedCatalog) {
    accountQuery.set('owned', '1');
    if (requestTrial) accountQuery.set('trial', '1');
    if (query) accountQuery.set('q', query.slice(0, 200));
    if (puzzle) accountQuery.set('puzzle', puzzle.slice(0, 40));
    if (category) accountQuery.set('category', category.slice(0, 40));
    if (price) accountQuery.set('price', price);
    if (level) accountQuery.set('level', level);
    if (sort === 'title') accountQuery.set('sort', sort);
    if (page > 1) accountQuery.set('page', String(page));
    if (pageSize !== defaultPageSize) accountQuery.set('pageSize', String(pageSize));
  }
  const signInPath = accountQuery.size ? `${returnPath}?${accountQuery}` : returnPath;
  const course = courseDetail && !error ? sortedItems[0] : undefined;
  const courseBack = courseDetail && <Tooltip content={t('返回', 'Back')} placement="bottom">
    {tip => <PageBackLink {...tip} fallback="/platform/courses" />}
  </Tooltip>;
  const courseActions = course && <>
    <PlatformDomainActions definition={definition} params={params} entity={course} busy={actionBusy} runAction={runAction} />
    {actionMessage && <p className="platform-action-message" role="status">{actionMessage}</p>}
  </>;
  const courseReview = course && <PlatformCourseReviewButton key={course.id} definition={definition} params={params} entity={course}
    busy={actionBusy} runAction={runAction} reviewMessage={reviewMessage} />;
  const publicDetail = definition.access === 'public' && definition.kind === 'detail' && !error
    && definition.id !== 'course-section-core' ? sortedItems[0] : undefined;
  const orderPage = ['orders', 'order-detail', 'admin-orders', 'admin-order'].includes(definition.id);
  const pageTotal = result?.total;
  const courseNoun = (pageTotal ?? sortedItems.length) === 1 ? 'course' : 'courses';
  const effectivePageSize = result?.pageSize ?? pageSize;
  const showCourseReceipt = instructorCourseList && allowed && !permissionDenied && !query && !category && page === 1 && sort === 'updated';
  const pageTitle = courseCatalog ? t('全部课程', 'All courses') : definition.id === 'teacher-apply' && sortedItems[0]?.data?.instructorStatus === 'active' ? t('讲师身份', 'Instructor status') : publicDetail?.title ?? titleFor(t, definition);
  const areaTitle = courseDetail || courseSection || definition.id === 'course-lesson' || definition.id === 'courses' ? t('CubeRoot 课程', 'CubeRoot Courses') : t(({ discover: '发现', learning: '学习', commerce: '商店与订单', account: '个人空间', instructor: '讲师工作台', admin: '管理', organization: '机构', community: '社区' } as Record<string, string>)[definition.area] ?? '学习空间', ({ discover: 'Discover', learning: 'Learning', commerce: 'Shop and orders', account: 'My workspace', instructor: 'Instructor workspace', admin: 'Administration', organization: 'Organizations', community: 'Community' } as Record<string, string>)[definition.area] ?? 'Learning');
  const pageDescription = publicDetail?.summary ?? (definition.id === 'membership'
    ? t('课程会员用于解锁课程，与网站支持会员分开购买。', 'Course memberships unlock lessons and are purchased separately from site supporter memberships.')
    : '');
  const orderUnavailable = ['order-detail', 'admin-order'].includes(definition.id) && (!!error || !result || !sortedItems[0]);
  const navigation = inPlatformShell && !courseDetail && !courseClassroom
    ? platformNavigationState(`/platform/${fillPlatformParams(definition.pattern, params)}`) : null;
  const workspaceRoutes = navigation ? platformWorkspaceRoutes(definition, Boolean(user), isAdmin) : [];
  const headingInNavigation = libraryGuest || (inPlatformShell && (instructorProfile || definition.id === 'instructor'))
    || (navigation?.primary !== 'learning' && navigation?.secondary === definition.id) || workspaceRoutes.some(item => item.id === definition.id);
  const showAreaTitle = !activityManagementHref && definition.area !== 'discover' && definition.area !== 'account' && !inviteManager && !orderPage && !courseCatalog && areaTitle !== pageTitle
    && !(inPlatformShell && definition.area === 'instructor' && definition.id !== 'teacher-apply' && !instructorCourseEditor)
    && !navigation?.primary && workspaceRoutes.length === 0;
  const showDescription = !courseClassroom && !courseDetail && !inviteManager && !orderPage && Boolean(pageDescription);
  const detailBack = definition.id === 'order-detail' ? <PageBackLink fallback="/platform/orders" />
    : definition.id === 'event-detail' ? <PageBackLink fallback="/platform/events" />
    : ['orders', 'me-membership', 'account-shipping'].includes(definition.id) ? <PageBackLink contextOnly />
    : definition.id === 'account-badges' && user ? <PageBackLink fallback="/platform/progress" /> : null;
  const title = <h1 className={headingInNavigation ? 'sr-only' : undefined}>{pageTitle}</h1>;
  const heading = detailBack ? <div className="page-heading">{detailBack}{title}</div> : title;
  const showHeader = !headingInNavigation || showAreaTitle || showDescription;
  const catalogLayout = courseCatalog || eventCatalog;
  const catalogHeading = catalogLayout || definition.id === 'paths' || definition.id === 'news' || definition.id === 'search';
  const courseCountEn = `${courseTotal}${hasCourseFilters ? ' matching' : ''} ${courseTotal === 1 ? 'course' : 'courses'}`;
  const eventCountEn = `${eventTotal}${hasEventFilters ? ' matching' : ''} ${eventTotal === 1 ? 'event' : 'events'}`;
  const emptyCatalog = result && !error && !sortedItems.length && page === 1 && !query && !category;
  const hideCatalogTools = (courseCatalog && !courseCatalogLoading && !hasCourseFilters && page === 1 && courseTotal === 0)
    || (eventCatalog && !hasEventFilters && eventTotal === 0);
  const searchLabel = definition.id === 'admin-applications' ? t('搜索申请人或 WCA ID', 'Search applicants or WCA ID')
    : definition.id === 'admin-courses' ? t('搜索课程名称', 'Search by course title')
    : definition.id === 'paths' ? t('搜索学习路径', 'Search learning paths')
    : definition.id === 'news' ? t('搜索资讯', 'Search news')
    : definition.id === 'search' ? t('搜索学习内容', 'Search learning content')
    : orderPage ? t('搜索订单', 'Search orders') : t('搜索当前内容', 'Search this view');
  const clearFilters = <button type="button" className="platform-text-button platform-clear-filters" onClick={() => {
    void setFilters({ page: null, q: null, category: null, ...(courseCatalog && { puzzle: null, price: null, level: null, owned: null, trial: null, sort: 'updated' }),
      ...(eventCatalog && { eventStatus: null, eventFormat: null }) });
  }}>{t('清除筛选', 'Clear filters')}</button>;
  const eventSearchLabel = t('搜索活动名称或地点', 'Search events by title or venue');
  const eventStatusItems = [
    { value: 'all', label: t('全部状态', 'All statuses') },
    { value: 'current', label: t('进行中与即将开始', 'In progress and upcoming') },
    { value: 'ended', label: t('已结束', 'Ended') },
  ] as const;
  const eventFormatItems = [
    { value: 'all', label: t('全部形式', 'All formats') },
    { value: 'online', label: t('线上', 'Online') },
    { value: 'offline', label: t('线下', 'In person') },
  ] as const;
  const eventSortItems = [
    { value: 'updated', label: t('最近更新', 'Recently updated') },
    { value: 'title', label: t('标题', 'Title') },
  ] as const;

  const order = definition.id === 'order-detail' && allowed && !orderUnavailable ? sortedItems[0] : undefined;
  const courseItem = singleCourseItem(order?.data?.items);
  if (order && courseItem) {
    return <div className="platform-route platform-course-order" data-platform-page="order-detail">
      <PlatformCourseOrder key={order.id} entity={order} item={courseItem} back={detailBack} busy={actionBusy} runAction={runAction}
        message={actionMessage} stale={orderStale} refresh={() => pollOrder.current?.() ?? Promise.resolve(false)} />
      {order.status === 'pending_payment' &&
        <PlatformDomainActions definition={definition} params={params} entity={order} busy={actionBusy} runAction={runAction} />}
    </div>;
  }

  if (course && courseCheckout) {
    return <PlatformCourseCheckout key={course.id} course={course} orderRequest={courseOrder}
      busy={actionBusy} runAction={runAction} message={actionMessage} />;
  }

  const Route = instructorCourseEditor ? PlatformEditorRoute : 'div';
  return (
    <Route data-platform-page={definition.id} className={`platform-route${definition.id === 'teacher-apply' && sortedItems[0] ? ' platform-instructor-status-route' : ''}${courseDetail ? ' platform-course-detail' : ''}${courseClassroom ? ' platform-course-classroom' : ''}${inviteManager ? ' platform-invite-page' : ''}${instructorCourseEditor ? ' platform-instructor-course-editor-page' : ''}${adminCourse ? ' platform-admin-course-page' : ''}${instructorAuthoring || instructorLessonEdit ? ' platform-authoring-page' : ''}${definition.id === 'instructor-courses' ? ' platform-instructor-course-list-page' : ''}${applicationStart ? ' platform-instructor-application-page' : ''}`}>
      {applicationStart ? <header className="platform-route-header platform-wizard-route-header"><PageBackLink fallback="/platform/teachers/apply" label={t('返回讲师入驻','Back to instructor admission')} acceptEntry={href=>platformPathname(href)==='/platform/teachers/apply'} /><LangToggle showLabel /></header> : courseClassroom ? <header className="platform-route-header">
        <PageBackLink fallback={`/platform/courses/${encodeURIComponent(params.id)}`} aria-label={t('返回课程详情', 'Back to course details')} />
        <h1>{sortedItems[0]?.title ?? t('课程学习', 'Course lesson')}</h1>
      </header> : adminCourse ? <header className="platform-route-header page-heading">
        <PageBackLink fallback="/platform/admin/courses" label={t('返回课程管理', 'Back to course management')}
          acceptEntry={href => platformPathname(href) === '/platform/admin/courses'} />
        <h1 className="page-heading-title">{pageTitle}</h1>
      </header> : instructorLessonEdit && sortedItems[0] ? null : instructorCourseEditor ? <header className={`platform-route-header${instructorAuthoring ? ' page-heading platform-authoring-header' : ''}`}>
        {definition.id === 'instructor-course'
          ? <PageBackLink fallback="/platform/instructor/courses" aria-label={t('返回讲师课程', 'Back to instructor courses')}
            acceptEntry={acceptCourseManagementEntry} />
          : <PageBackLink fallback={instructorVideoNew ? '/platform/instructor' : `/platform/instructor/courses/${encodeURIComponent(params.id)}`}
            label={instructorVideoNew ? t('返回讲师工作台', 'Back to instructor workspace') : t('返回课程管理', 'Back to course management')}
            acceptEntry={instructorAuthoring ? () => false : isInstructorCourseListEntry} />}
        <h1 className={instructorAuthoring ? 'page-heading-title' : 'sr-only'}>{pageTitle}</h1>
        {instructorAuthoring && <LangToggle soft showLabel className="platform-editor-language" />}
      </header> : courseDetail ? !course && <div className="page-heading">
        {courseBack}
        <h1 className="page-heading-title">{pageTitle}</h1>
      </div> : definition.id === 'qr' && sortedItems[0] && !error ? null : (showHeader ? <header className={`platform-route-header${catalogHeading ? ' platform-catalog-header' : ''}`}>
        <div className="platform-route-heading">
          {showAreaTitle && <div className="platform-route-labels"><span className="platform-route-area">{areaTitle}</span></div>}
          {heading}
          {result && catalogLayout && <span className="platform-catalog-result-count" role="status" aria-hidden={courseCatalog && (courseCatalogLoading || Boolean(error)) || undefined}>
            {courseCatalog
              ? t(hasCourseFilters ? `找到 ${courseTotal} 门课程` : `共 ${courseTotal} 门课程`, courseCountEn)
              : t(hasEventFilters ? `找到 ${eventTotal} 场活动` : `共 ${eventTotal} 场活动`, eventCountEn)}
          </span>}
          {showDescription && <p>{pageDescription}</p>}
        </div>
        {instructorCourseList && mounted && allowed && !permissionDenied && <PlatformScopedSearch compact lang={lang} scope="instructor-courses" binding={{ scope:'instructor-courses', routeId:definition.id, query, submit:updateQuery, filters:collectionFilters }} />}
      </header> : heading)}

      {instructorCourseList && allowed && result && !error && <div className="platform-route-actions platform-instructor-course-create-actions">
        <div className="platform-instructor-course-count">
          <span className="platform-instructor-course-count-icon"><BookOpen aria-hidden /></span>
          <strong>{pageTotal === undefined
            ? t(`本页 ${sortedItems.length} 门课程`, `${sortedItems.length} ${courseNoun} on this page`)
            : query ? t(`找到 ${pageTotal} 门课程`, `${pageTotal} matching ${courseNoun}`)
              : t(`共 ${pageTotal} 门课程`, `${pageTotal} ${courseNoun}`)}</strong>
        </div>
        <button type="button" className="platform-button platform-button-primary" aria-haspopup="dialog" onClick={() => {
          setActionMessage(null);
          setCreatedCourse(undefined);
          setShowCourseCreate(true);
        }}>{t('创建课程', 'Create course')}<Plus aria-hidden /></button>
      </div>}
      {instructorCourseList && allowed && showCourseCreate && courseOwner && <InstructorCourseCreateDialog
        key={courseOwner} definition={definition} draftKey={`cuberoot:platform:course-create:v1:${courseOwner}`}
        busy={actionBusy} runAction={runAction} error={actionMessage}
        onClose={() => setShowCourseCreate(false)}
        onCreated={created => {
          setActionMessage(null);
          setShowCourseCreate(false);
          void setFilters({ page: null, q: null, category: null, sort: 'updated' });
          setCreatedCourse(created);
        }} />}
      {showCourseReceipt && createdCourse && <div className="platform-course-created" role="status">
        <CheckCircle2 size={20} aria-hidden />
        <strong>{createdCourse.status === 'published' ? t(`「${createdCourse.title}」已发布`, `“${createdCourse.title}” published`)
          : t(`「${createdCourse.title}」已保存为课程草稿`, `“${createdCourse.title}” saved as a draft`)}</strong>
        <AppLink className="platform-button platform-button-primary" prefetch={false}
          href={`/platform/instructor/courses/${encodeURIComponent(createdCourse.id)}/lessons/new`}>
          {t('添加第一节课', 'Add the first lesson')}<ArrowRight size={16} aria-hidden />
        </AppLink>
      </div>}
      {newRoute && mounted && allowed && !permissionDenied && <div className="platform-route-actions">
        <AppLink className="platform-button platform-button-primary" href={activityManagementHref ? `${activityManagementHref}/new` : `/platform/${newRoute.pattern}`} prefetch={false}>{titleFor(t, newRoute)}{activityManagementHref && <Plus aria-hidden />}</AppLink>
      </div>}
      {['admin', 'admin-event-analytics'].includes(definition.id) && allowed ? <CompactSelect label={t(`最近 ${days} 天`, `Last ${days} days`)} showArrow ariaLabel={t('统计范围', 'Period')} value={String(days)} items={[{ value: '7', label: t('最近 7 天', 'Last 7 days') }, { value: '30', label: t('最近 30 天', 'Last 30 days') }, { value: '90', label: t('最近 90 天', 'Last 90 days') }]} onChange={value => { void setFilters({ days: Number(value) }); }} /> : null}

      {definition.id === 'about' ? (
        <PlatformAboutView />
      ) : definition.id === 'organization-admission' ? (
        <PlatformOrganizationAdmission />
      ) : definition.id === 'offline' ? (
        <PlatformOfflineView />
      ) : (definition.id === 'login' || definition.id === 'account') ? (
        <PlatformAccountView loginOnly={definition.id === 'login'} />
      ) : definition.id === 'account-privacy' ? (
        !mounted ? <PlatformState kind="loading" /> : !allowed ? <PlatformState kind="permission" /> : <PlatformPrivacySettings definition={definition} />
      ) : definition.kind === 'canonical' ? (
        !mounted ? <PlatformState kind="loading" /> : !allowed ? <PlatformState kind="permission" /> : <PlatformCanonicalView definition={definition} params={params} />
      ) : !mounted ? (
        <PlatformState kind="loading" />
      ) : !allowed && definition.id === 'teacher-apply' ? <InstructorAdmissionIntro signedIn={false}/> : !allowed && applicationStart ? (
        <section className="platform-application-flow platform-application-guest">
          <h1>{t('申请成为讲师', 'Apply as an instructor')}</h1><p>{t('分享你的教学经验，审核通过后即可使用讲师工作台。', 'Share your teaching experience and unlock the instructor workspace after approval.')}</p>
          <AppLink className="platform-button platform-button-primary" href={`/account${nextQuery(`${lang === 'zh' ? '/zh' : ''}${INSTRUCTOR_APPLICATION_START}`)}`} prefetch={false}>{t('登录后申请', 'Sign in to apply')}</AppLink>
        </section>
      ) : !allowed && ownedCatalog ? (
        <div className="platform-owned-gate">
          <AppLink className="btn-primary" href={`/account${nextQuery(signInPath)}`} prefetch={false}>
            {t('登录后查看已拥有课程', 'Sign in to view your courses')}
          </AppLink>
          <button type="button" className="btn-secondary" onClick={() => void setFilters({ page: null, owned: null })}>
            {t('取消已拥有筛选', 'Remove owned filter')}
          </button>
        </div>
      ) : !allowed ? (
        <PlatformState
          kind="permission"
          title={libraryGuest ? t('我的学习', 'My learning') : undefined}
          message={user ? t('当前账号没有访问这个工作区的权限。', 'Your account does not have access to this workspace.')
            : libraryGuest ? t('登录后可以继续上课、查看学习记录和笔记。', 'Sign in to resume your courses and see your learning history and notes.') : undefined}
          permissionHref={user ? '/platform' : courseSection ? courseSectionLoginHref : `/account${nextQuery(signInPath)}`}
          permissionLabel={user ? t('返回学习空间', 'Back to learning') : libraryGuest ? t('登录', 'Sign in') : undefined}
        />
      ) : isQrCardStudio ? (
        <PlatformQrCardStudio entities={EMPTY_PLATFORM_ENTITIES} query={query} onQueryChange={value => { void setFilters({ q: value || null }); }} />
      ) : definition.id === 'admin-homepage' ? (
        <PlatformHomepageAdmin />
      ) : learningWorkspace ? (
        <Suspense fallback={loading()}>
          {showWorkspace ? <PlatformLearningWorkspace definition={definition} params={params} /> : loading()}
        </Suspense>
      ) : qrAdminMode ? (
        <PlatformQrAdmin mode={qrAdminMode} />
      ) : definition.resource ? (
        <>
          {result && !error && hideCatalogTools ? null : courseCatalog ? <PlatformCourseToolbar query={query} puzzle={puzzle} topic={category} sort={sort} puzzles={coursePuzzles} topics={courseTopics} topicPuzzles={courseTopicPuzzles}
              onQuery={updateQuery} price={requestPrice} level={requestLevel} trialOnly={requestTrial} owned={ownedCatalog} signedIn={!!user}
              onApplyFilters={next => {
                void setFilters({ page: null, puzzle: next.puzzle || null, category: next.topic || null,
                  price: next.price || null, level: next.level || null, sort: next.sort,
                  trial: next.trialOnly ? '1' : null, owned: next.owned ? '1' : null });
              }}
            >
              {(hasCourseFilters || sort === 'title') && clearFilters}
            </PlatformCourseToolbar>
          : eventCatalog ? <div className="platform-toolbar platform-catalog-toolbar platform-event-toolbar">
            <SearchInput type="search" withSearchIcon value={query} onChange={updateQuery} placeholder={eventSearchLabel} ariaLabel={eventSearchLabel}
              className="platform-search" inputClassName="platform-search-input" />
            <CompactSelect label={eventStatusItems.find(item => item.value === eventStatus)?.label} ariaLabel={t('活动状态', 'Event status')}
              value={eventStatus} items={eventStatusItems} showArrow onChange={value => { void setFilters({ page: null, eventStatus: value }); }} />
            <CompactSelect label={eventFormatItems.find(item => item.value === eventFormat)?.label} ariaLabel={t('活动形式', 'Event format')}
              value={eventFormat} items={eventFormatItems} showArrow onChange={value => { void setFilters({ page: null, eventFormat: value }); }} />
            <CompactSelect label={eventSortItems.find(item => item.value === sort)?.label} ariaLabel={t('活动排序', 'Sort events')}
              value={sort} items={eventSortItems} showArrow onChange={value => { void setFilters({ page: null, sort: value }); }} />
            {hasEventFilters && clearFilters}
          </div> : (definition.kind === 'collection' || definition.kind === 'dashboard')
            && definition.id !== 'membership'
            && definition.id !== 'me-membership'
            && !isQrCardStudio
            && !inviteManager
            && searchable
            && !(emptyCatalog && ['paths', 'news', 'orders'].includes(definition.id))
            && !instructorCourseList
            && !collectionSearchInMasthead
            && !permissionDenied ? (
            <div className="platform-toolbar platform-catalog-toolbar">
              <SearchInput type="search" withSearchIcon value={query} onChange={updateQuery}
                placeholder={searchLabel} ariaLabel={searchLabel} className="platform-search" inputClassName="platform-search-input" />
              {sortable && <CompactSelect ariaLabel={t('排序', 'Sort')} showArrow
                label={eventSortItems.find(item => item.value === sort)?.label}
                items={eventSortItems} value={sort} onChange={value => { void setFilters({ page: null, sort: value }); }} />}
              {definition.id === 'admin-applications' ? <CompactSelect label={category === 'all' ? t('全部状态', 'All statuses') : instructorApplicationStatus(category, t)} showArrow ariaLabel={t('审核状态', 'Review status')} value={category}
                items={[{ value: 'all', label: t('全部状态', 'All statuses') }, ...['pending', 'approved', 'rejected', 'withdrawn'].map(value => ({ value, label: instructorApplicationStatus(value, t) }))]}
                onChange={value => { void setFilters({ page: null, category: value }); }} /> : result?.categories?.length ? <CompactSelect label={category || t('全部分类', 'All categories')} showArrow ariaLabel={t('分类', 'Category')} value={category}
                items={[{ value: '', label: t('全部', 'All') }, ...result.categories.map(value => ({ value, label: value }))]}
                onChange={value => { void setFilters({ page: null, category: value || null }); }} /> : null}
              {collectionSearchScope && (query || category) && clearFilters}
            </div>
          ) : null}


          {pendingFilter && <div className="platform-write-actions">
            <BoolToggle
              label={definition.id === 'admin-payouts' ? t('仅看待处理结算', 'Pending payouts only') : t('仅看未解决差异', 'Unresolved differences only')}
              value={pendingOnly === '1'} onChange={enabled => { void setFilters({ page: null, pending: enabled ? '1' : '0' }); }} />
          </div>}
          {definition.id === 'order-detail' && !permissionDenied && !orderUnavailable && sortedItems[0] ? <PlatformOrderPayment key={sortedItems[0].id}
            entity={sortedItems[0]} busy={actionBusy} runAction={runAction} message={actionMessage} /> : null}

          {!loadsResource ? null : permissionDenied ? (
            <PlatformState
              kind="permission"
              message={error.status === 403 ? t('当前账号没有访问这个工作区的角色。', 'Your account does not have the role required for this workspace.') : undefined}
              permissionHref={courseClassroom && error.status !== 403 ? courseSectionLoginHref : undefined}
            />
          ) : courseDetail && error?.message === 'Course not found' ? (
            <PlatformState kind="empty" title={t('课程暂不可访问', 'Course unavailable')} message={t('课程可能尚未发布或已删除。', 'The course may be unpublished or no longer available.')} />
          ) : error && definition.id === 'teacher-apply' ? (
            <section className="platform-application-status-page platform-application-load-error" aria-busy={applicationRefreshing}>
              <h2>{t('暂未获取到讲师状态', 'Could not confirm instructor status')}</h2>
              <p>{t('请刷新重试，如仍异常请联系管理员。', 'Refresh to try again, or contact an administrator.')}</p>
              <button type="button" className="platform-button" disabled={applicationRefreshing} onClick={() => {
                setApplicationRefreshing(true);
                setRetry(value => value + 1);
              }}>{applicationRefreshing ? t('刷新中…', 'Refreshing…') : t('刷新状态', 'Refresh status')}</button>
            </section>
          ) : error ? (
            <PlatformState kind="error" message={error.message} onRetry={() => setRetry((value) => value + 1)} />
          ) : courseCatalog && (!result || courseCatalogLoading) ? (
            <ContentSkeleton variant="cards" rows={Math.min(result?.items.length || 3, 5)} media aspectRatio="16 / 9" className="platform-catalog-skeleton" label={t('正在加载课程…', 'Loading courses…')} />
          ) : !result ? (
            definition.id === 'instructor-courses' ? <ContentSkeleton variant="cards" rows={3} media label={t('正在加载讲师课程…','Loading instructor courses…')}/> : <PlatformState kind="loading" />
          ) : instructorProfile ? (
            <PlatformInstructorProfile entity={sortedItems[0]} busy={actionBusy} runAction={runAction} />
          ) : instructorVideoNew ? (
            canCreateInstructorContent ? null : <PlatformState kind="permission" message={t('当前账号没有可用的讲师权限。', 'This account does not have active instructor access.')} />
          ) : isQrCardStudio ? (
            <PlatformQrCardStudio
              entities={sortedItems}
              query={query}
              onQueryChange={(value) => { void setFilters({ q: value || null }); }}
            />
          ) : courseCatalog ? (
            visibleCourses.length > 0 ? <>
              {courseFavorites === null && <div className="platform-task-retry" role="status">
                {t('无法读取收藏状态', 'Saved courses unavailable')}
                <button type="button" className="platform-text-button" onClick={() => {
                  setCourseFavorites(undefined); retryFavorites(n => n + 1);
                }}>{t('重试', 'Retry')}</button>
              </div>}
              <PlatformCourseCards showTrial compare definition={definition} ownedCourses={ownedCourses} courses={visibleCourses} feedback={courseBookmark} />
            </>
              : hasCourseFilters ? <PlatformState kind="empty" message={t('没有符合条件的课程。试试清除筛选或更换关键词。', 'No courses match. Clear a filter or try another search.')} /> : <PlatformEmptyView id="courses" />
          ) : eventCatalog ? (
            visibleEvents.length > 0 ? <EventCards events={visibleEvents} showGroups={showEventGroups} />
              : hasEventFilters ? <PlatformState kind="empty" title={t('没有匹配的活动', 'No matching events')} />
              : <div className="platform-teacher-empty" data-site-surface="panel"><h2>{t('暂无平台活动', 'No events yet')}</h2><AppLink className="platform-button" href={COMPETITIONS_PATH} prefetch={false}>{t('查看线上比赛', 'Browse online competitions')}<ArrowRight aria-hidden /></AppLink></div>
          ) : inviteManager || instructorApplication || managedCollection || (showCourseReceipt && createdCourse && !sortedItems.length) ? null : sortedItems.length === 0 && definition.id !== 'membership' && definition.id !== 'me-membership' ? (
            <PlatformEmptyView id={definition.id} filtered={Boolean(query || category || page > 1)} />
          ) : activityDetail || courseDetail || courseClassroom || instructorCourseEditor || adminCourse || ['path-detail', 'certificate', 'event-detail', 'news-detail', 'product-detail', 'admin', 'admin-event-analytics', 'admin-application'].includes(definition.id) || definition.id === 'membership' || definition.id === 'me-membership' || definition.id === 'qr' ? null : (
            <PlatformEntityList
              definition={definition}
              items={sortedItems}
              detailBaseHref={activityManagementHref}
              redeemedCourseIds={visibleRedeemedCourseIds}
              actionBusy={actionBusy}
              onAction={(action, id, payload) => { void runAction(action, id, payload); }}
            />
          )}

          {definition.canonicalHref ? (
            <AppLink href={fillPlatformParams(definition.canonicalHref, params)} className="platform-canonical-link" prefetch={false}>
              {t(definition.canonicalLabel?.zh ?? '打开完整功能', definition.canonicalLabel?.en ?? 'Open the full feature')}
              <ExternalLink aria-hidden />
            </AppLink>
          ) : null}

          {!instructorProfile && !instructorCourseEditor && !adminCourse && !catalogOnly && !error && !permissionDenied && !orderUnavailable ? <PlatformDomainContent definition={definition} params={params} entity={sortedItems[0]} previewRedirect={stay === '1'} selectedLessonId={selectedLessonId} lessonStartTime={lessonStartTime ?? undefined} onSelectLesson={selectClassroomLesson} courseActions={courseActions} courseBack={courseBack} courseReview={courseReview} /> : null}

          {instructorProfile || (instructorVideoNew && !canCreateInstructorContent) || (instructorCourseEditor && !sortedItems[0]) || ((activityDetail || adminCourse) && (!sortedItems[0] || error)) || catalogOnly || permissionDenied || orderUnavailable || definition.id === 'qr' || courseDetail || (managedCollection && (!result || error instanceof WebSessionRestoreError)) || (['membership', 'me-membership'].includes(definition.id) && (!result || error)) || (instructorApplicationFlow && (!result || error)) ? null : (
            <PlatformDomainActions
              definition={definition}
              params={params}
              entity={sortedItems[0]}
              entities={sortedItems}
              busy={actionBusy}
              runAction={runAction}
              reviewMessage={reviewMessage}
              applicationRefreshing={applicationRefreshing}
              applicationActionError={instructorApplication ? actionMessage : undefined}
              onSaved={() => {
                if (definition.id === 'teacher-apply') {
                  setActionMessage(null);
                  setApplicationRefreshing(true);
                }
                setRetry(value => value + 1);
                if (instructorApplication) refreshInstructorAccess();
              }}
            />
          )}
          {adminCourse && !permissionDenied && !error && sortedItems[0] && (page > 1 || sortedItems[0].data?.reviewModerationHasMore === true) &&
            <div className="platform-write-actions">
              {page > 1 && <button className="platform-button" type="button" disabled={!!actionBusy}
                onClick={() => updatePage(page - 1)}>{t('上一页评价', 'Previous reviews')}</button>}
              {page < 10000 && sortedItems[0].data?.reviewModerationHasMore === true &&
                <button className="platform-button" type="button" disabled={!!actionBusy}
                  onClick={() => updatePage(page + 1)}>{t('下一页评价', 'More reviews')}</button>}
            </div>}
          {!instructorApplication && !courseDetail && !(instructorCourseList && showCourseCreate) && actionMessage && (definition.id !== 'order-detail' || sortedItems[0]?.status !== 'pending_payment') ? <p className={instructorApplicationFlow ? 'platform-action-message platform-form-error' : 'platform-action-message'} role={instructorApplicationFlow ? 'alert' : 'status'}>{actionMessage}</p> : null}
          {courseCatalog && !courseCatalogLoading && !error && (coursePages > 1 || pageSize !== defaultPageSize) && <Paginator page={page} totalPages={coursePages}
            size={pageSize} pageSizeOptions={pageSizeOptions} isZh={lang === 'zh'} className="platform-pagination"
            onPageChange={updatePage} onSizeChange={updatePageSize} />}
          {eventCatalog && result && !error && (eventPages > 1 || pageSize !== defaultPageSize) && <Paginator page={eventPage} totalPages={eventPages}
            size={pageSize} pageSizeOptions={pageSizeOptions} isZh={lang === 'zh'} className="platform-pagination"
            onPageChange={updatePage} onSizeChange={updatePageSize} />}
          {result?.page && !catalogLayout && definition.kind === 'collection' && !isQrCardStudio && !inviteManager &&
            (instructorCourseList || pageSize !== defaultPageSize || page > 1 || (pageTotal !== undefined ? pageTotal > effectivePageSize : result.items.length >= effectivePageSize)) ? (
            pageTotal !== undefined ? <Paginator page={page} totalPages={Math.max(1, Math.ceil(pageTotal / effectivePageSize))}
              size={effectivePageSize} pageSizeOptions={pageSizeOptions} isZh={lang === 'zh'} className="platform-pagination"
              onPageChange={updatePage} onSizeChange={updatePageSize} />
              : <nav className="platform-pagination" aria-label={t('分页', 'Pagination')}>
                <button type="button" className="wse-page-btn" disabled={page <= 1} onClick={() => { updatePage(page - 1); }}>{t('上一页', 'Previous')}</button>
                <span>{t(`第 ${page} 页`, `Page ${page}`)}</span>
                <button type="button" className="wse-page-btn" disabled={result.items.length < effectivePageSize} onClick={() => { updatePage(page + 1); }}>{t('下一页', 'Next')}</button>
              </nav>
          ) : null}
        </>
      ) : (
        <PlatformCanonicalView definition={definition} params={params} />
      )}
    </Route>
  );
}
