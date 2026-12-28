import type { WCA_EVENT_ORDER } from './wca_events.js';

// Only these public, read-only resources may be resolved by the person adapter.
// User input can fill typed parameters but can never choose a host or a path.
export const personDataPaths = {
  categories: '/v1/group-awards/persons/:id',
  former: '/v1/wca/person-aka',
  peers: '/v1/wca/person-misc',
  podiums: '/v1/wca/person-championship-podiums',
  best: '/v1/wca/person-best-ranks',
  history: '/v1/wca/person-rank-history',
  subset: '/v1/wca/sum-of-ranks/person-subset',
  sum: '/v1/wca/sum-of-ranks/person',
  combos: '/v1/wca/sum-of-ranks/player-best',
  live: '/v1/wca/person-live-results',
} as const;
export type PersonDataKey = keyof typeof personDataPaths;
export function personDataPath(key: PersonDataKey, wcaId: string, options: {
  year?:number; rank?:number; events?: string[]; average?: boolean; event?: string; granularity?: 'year' | 'month'; cancelled?: boolean;
} = {}) {
  if (!Object.hasOwn(personDataPaths, key)) throw new Error('Invalid person resource');
  if (key === 'categories') {
    if (!/^\d{4}[A-Z]{4}\d{2}$/.test(wcaId)) throw new Error('Invalid WCA ID');
    return personDataPaths.categories.replace(':id', wcaId) + '?v=1';
  }
  const params = new URLSearchParams({ wcaId });
  if(key==='peers'){
    if(options.year)params.set('year',String(options.year));
    if(options.rank)params.set('rank',String(options.rank));
  }
  if (key === 'subset') {
    if (!options.events?.length) throw new Error('Missing events');
    params.set('isAvg', options.average ? '1' : '0');
    params.set('events', options.events.join(','));
    params.set('v', '2');
  }
  if (key === 'history') {
    if (!options.event) throw new Error('Missing event');
    params.set('eventId', options.event);
    params.set('granularity', options.granularity ?? 'month');
  }
  if (key === 'live') params.set('v', '2');
  if (key === 'combos') params.set('v', '5');
  if ((key === 'sum' || key === 'combos') && options.cancelled) params.set('cancelled', '1');
  if (key === 'sum') params.set('v', '5');
  return personDataPaths[key] + '?' + params.toString();
}

// References carry no stored values, user ids, session tokens or arbitrary URLs.
// Only the authenticated, private chat may resolve one, using the page's own loader.
export const platformCollections = {
  'instructor-courses': ['/v1/platform/instructor/courses','/platform/instructor/courses','讲师课程','Instructor courses'],
  'instructor-students': ['/v1/platform/instructor/students','/platform/instructor/students','讲师学员','Instructor students'],
  'admin-applications': ['/v1/platform/admin/instructor-applications','/platform/admin/teacher-applications','讲师申请','Instructor applications'],
  'admin-coupons': ['/v1/platform/admin/coupons','/platform/admin/coupons','优惠券','Coupons'],
  'admin-courses': ['/v1/platform/admin/courses','/platform/admin/courses','课程管理','Course management'],
  'admin-paths': ['/v1/platform/admin/paths','/platform/admin/paths','学习路径管理','Learning path management'],
  'admin-events': ['/v1/platform/admin/events','/platform/admin/events','活动管理','Event management'],
  'admin-logs': ['/v1/platform/admin/logs','/platform/admin/logs','操作日志','Audit logs'],
  'admin-payouts': ['/v1/platform/admin/instructor-payouts','/platform/admin/payouts','讲师结算','Instructor payouts'],
  'admin-teachers': ['/v1/platform/admin/instructors','/platform/admin/teachers','讲师管理','Instructor management'],
  'admin-invites': ['/v1/platform/admin/invites','/platform/admin/invites','兑换码管理','Redemption code management'],
  'admin-news': ['/v1/platform/admin/news','/platform/admin/news','资讯管理','News management'],
  'admin-orders': ['/v1/platform/admin/orders','/platform/admin/orders','订单管理','Order management'],
  'admin-products': ['/v1/platform/admin/products','/platform/admin/products','商品管理','Product management'],
} as const;
export const organizationViews = {
  'org-dashboard':['/v1/teaching/organizations/:orgSlug/dashboard','/org','机构看板','Organization dashboard'],
  'org-operations':['/v1/teaching/organizations/:orgSlug/operations/overview','/org','机构运营概览','Organization operations'],
  'org-reports':['/v1/teaching/organizations/:orgSlug/weekly-reports','/org','学员周报','Weekly reports'],
  'org-audit':['/v1/teaching/organizations/:orgSlug/audit-events','/org','机构审计记录','Organization audit log'],
  'org-summary': ['/v1/teaching/organizations/:orgSlug/summary','/org','机构概览','Organization summary'],
  'org-students': ['/v1/teaching/organizations/:orgSlug/students','/org','机构学员','Organization students'],
  'org-members': ['/v1/teaching/organizations/:orgSlug/members','/org','机构成员','Organization members'],
  'org-groups': ['/v1/teaching/organizations/:orgSlug/groups','/org','机构班级','Organization classes'],
  'org-campuses': ['/v1/teaching/organizations/:orgSlug/campuses','/org','机构校区','Organization campuses'],
  'org-sessions': ['/v1/teaching/organizations/:orgSlug/sessions','/org','机构课次','Organization sessions'],
  'org-packages': ['/v1/teaching/organizations/:orgSlug/package-products','/org','机构课包','Organization packages'],
  'org-templates': ['/v1/teaching/organizations/:orgSlug/training/templates','/org','训练模板','Training templates'],
  'org-assignments': ['/v1/teaching/organizations/:orgSlug/training/assignments','/org','机构训练任务','Organization assignments'],
} as const;
export const ownerDataViews = {
  ...organizationViews,
  'my-pets':['/v1/pets/mine','/pets','已领养的桌宠','Adopted pets'],
  'my-email-pref':['/v1/notifications/prefs','/notifications','邮件通知设置','Email notifications'],
  'my-imports':['/v1/calendar/imports','/calendar','日历导入记录','Calendar imports'],
  'my-meetings':['/v1/video/meet/plans','/meet','未来 30 天的视频会议','Video meetings in the next 30 days'],
  'my-past-meetings':['/v1/video/meet/plans','/meet?view=past','过去 30 天的视频会议','Video meetings in the last 30 days'],
  organizations:['/v1/teaching/organizations','/org','我的教学机构','My teaching organizations'],
  'my-threads':['/v1/forum/mine','/forum/mine','我的主题帖','My forum threads'],
  'my-replies':['/v1/forum/mine','/forum/mine','我的论坛回复','My forum replies'],
  'my-music':['/v1/music/me/tracks','/music/manage','我上传的音乐','My uploaded music'],
  'my-recons':['/v1/recon/favorites','/recon','我收藏的复盘','My favorite reconstructions'],
  'my-feedback':['/v1/feedback/mine','/feedback','我的反馈','My feedback'],
  'feedback-unread':['/v1/feedback/mine/unread','/feedback','反馈未读数','Unread feedback'],
  'recent-notices':['/v1/notifications','/notifications','最近 30 条通知','Latest 30 notifications'],
  ...platformCollections,
  friends: ['/v1/friends','/friends','我的好友','My friends'],
  incoming: ['/v1/friends','/friends','收到的好友申请','Friend requests received'],
  outgoing: ['/v1/friends','/friends','发出的好友申请','Friend requests sent'],
  blocked: ['/v1/friends','/friends','已屏蔽的用户','Blocked users'],
  unread: ['/v1/notifications/unread','/notifications','未读通知数','Unread notification count'],
  drive: ['/v1/drive','/drive','云盘空间','Drive storage'],
  quiz: ['/v1/quiz/mine','/quiz/mine','我出的题目','My quiz questions'],
  agenda: ['/v1/calendar/events','/calendar','个人日历','My calendar'],
  timer: ['device:timer', '/timer', '本机计时统计', 'Timer statistics on this device'],
  membership: ['/v1/membership/me', '/membership', '本站会员', 'Site membership'],
  srs: ['/v1/alg/srs', '/alg/progress', '公式复习进度', 'Algorithm review progress'],
  marks: ['/v1/alg/marks', '/alg/progress', '公式学习进度', 'Algorithm progress'],
  follows: ['/v1/comp/follows', '/wca/comp', '关注的比赛', 'Followed competitions'],
  pb: ['/v1/pb/me', '/wca/persons', '站内个人 PB', 'Personal PBs'],
  profile: ['/v1/auth/profile', '/account', '个人资料', 'Profile'],
  'shipping-addresses': ['/v1/platform/me/shipping-addresses', '/platform/account/shipping', '收货地址', 'Shipping addresses'],
  'account-courses': ['/v1/platform/me/courses', '/platform/account/courses', '我的课程', 'My courses'],
  'account-notes': ['/v1/platform/me/notes', '/platform/account/notes', '课时笔记', 'Lesson notes'],
  'account-badges': ['/v1/platform/me/badges', '/platform/account/badges', '徽章与成就', 'Badges'],
  'account-wishlist': ['/v1/platform/me/wishlist', '/platform/account/wishlist', '心愿单', 'Wishlist'],
  'account-favorites': ['/v1/platform/me/favorites', '/platform/account/favorites', '平台收藏', 'Platform favorites'],
  'account-memberships': ['/v1/platform/me/memberships', '/platform/account/membership', '课程会员', 'Course memberships'],
  orders: ['/v1/platform/orders', '/platform/orders', '我的订单', 'My orders'],
} as const;
export type OwnerDataKey = keyof typeof ownerDataViews;
export interface OwnerDataRequest {
  key: OwnerDataKey;
  fields?: ('countryIso2'|'regionCode'|'cityName'|'birthDate'|'gender'|'fullName')[];
  period?: string;
  selection?: 'default'|'all';
  cityOnly?: boolean;
  count?: boolean;
  events?: Array<typeof WCA_EVENT_ORDER[number]>;
}
