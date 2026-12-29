'use client';

import { useEffect, useState } from 'react';
import { compLocalDate, formatDateRangeIso, toLocalIsoDate, toLocalIsoDateTime } from '@cuberoot/shared/iso-date';
import { displayCuberName } from '@/lib/cuber-name-display';
import { RECORD_BADGE_CONTINENT } from '@/components/ContinentIcon';
import CubeRootLogo from '@/components/CubeRootLogo';
import Link from '@/components/AppLink';
import { useRecentRecords, type RecentRecord } from '@/components/RecentRecords';
import type { AnnouncedComp } from '@/components/AnnouncedComps';
import { useFlagData } from '@/hooks/useFlagData';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { apiUrl } from '@/lib/api-base';
import { compactCityLabel } from '@/lib/city-localize';
import { compHref, compRecordHref } from '@/lib/comp-link';
import { localizeCompName } from '@/lib/comp-localize';
import { loadLandingComps } from '@/lib/comp-search';
import { eventDisplayName, toWcaEventId } from '@/lib/wca-events';
import { formatWcaResult } from '@/lib/wca-format-result';
import { stripRecordNewsPrefix } from '@/lib/record-news';
import { getTodayRecons } from '@/lib/recon-api';
import { reconPathSeg } from '@/lib/recon-seo';
import { fetchLatestThreads, type LatestThread } from '@/lib/forum-api';
import { mergeDiscoveries, publicStories, reportsFromChina, type Discovery, type Headline } from './coverage';
import { Desk, useNow, type AnnouncedDigest, type LiveStatus, type Story, type Upcoming, type WireEntry } from './Desk';

type Archive = { id: string; title: { zh: string; en: string }; date: string };
type Announcement = { title: string; href: string; publishedAt: string; text: string };
type Translate = ReturnType<typeof useT>;

async function read<T>(path: string): Promise<T> {
  const response = await fetch(apiUrl(path), { signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error('Unavailable feed');
  return response.json();
}

async function competitions() {
  const { comps } = await read<{ comps: AnnouncedComp[] }>('/v1/comp/announced');
  const cutoff = Date.now() - 48 * 3_600_000;
  return comps.filter(c => Date.parse(c.announced_at) >= cutoff);
}
async function announcementFeed() {
  const data = await read<{ items: Announcement[]; stale: boolean }>('/v1/news/wca');
  return { ...data, items: data.items.filter(item =>
    /^https:\/\/www\.worldcubeassociation\.org\/posts\/[a-z0-9-]+$/.test(item.href) && Number.isFinite(Date.parse(item.publishedAt))) };
}
type NewsFeed = { items: Headline[]; stale: boolean };
const getDiscoveries = () => read<{ items: Discovery[] }>('/v1/news/discoveries');
const getDomestic = () => read<NewsFeed>('/v1/news/china');
const getDiscussions = () => read<NewsFeed>('/v1/news/speedsolving');
const getArticles = () => read<NewsFeed>('/v1/news/speedcubing');
const threads = async () => (await fetchLatestThreads(40)).threads.filter(th => th.status === 'approved');

function useFeed<T>(load: () => Promise<T>) {
  const [state, set] = useState<{ value?: T; failed: boolean; pending: boolean }>({ failed: false, pending: true });
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function update() {
      try {
        const value = await load();
        if (active) set({ value, failed: false, pending: false });
      } catch {
        if (active) set(prev => ({ ...prev, failed: true, pending: false }));
      } finally {
        if (active) timer = setTimeout(update, 300_000);
      }
    }
    void update();
    return () => { active = false; clearTimeout(timer); };
  }, [load]);
  return state;
}

function story(id: string, title: string, summary: string, category: string, name: string,
  url: string, date?: string): Story {
  return { id, title, summary, category, date, sources: [{ id, title, name, url, date }] };
}

function threadCategory(th: LatestThread) {
  if (th.forumSlug === 'hardware' || /器材|磁悬浮|润滑|开箱|新品|hardware|unboxing/i.test(th.title)) return 'gear';
  if (th.forumSlug === 'tutorials' || /教程|教学|训练方法|tutorial|how to/i.test(th.title)) return 'guide';
  if (/选手|专访|访谈|interview/i.test(th.title)) return 'person';
  return 'community';
}

const UNTIMED_EVENTS = new Set(['333fm', '333mbf']);
const WORLD_TAGS = new Set(['WR', 'FWR', 'NWR']);
const FLAG_EMOJI = /[\u{1F1E6}-\u{1F1FF}]{2}/gu;

function isContinental(tag: string) {
  return tag === 'CR' || Object.hasOwn(RECORD_BADGE_CONTINENT, tag);
}

function recordLevelText(tag: string, t: Translate) {
  if (tag === 'WR') return t('世界纪录', 'World record');
  if (tag === 'FWR') return t('女子世界纪录', 'Female WR');
  if (tag === 'NWR') return t('新人世界纪录', 'Newcomer WR');
  if (tag === 'NR') return t('国家/地区纪录', 'National record');
  if (isContinental(tag)) return t('洲际纪录', 'Continental record');
  return t('现场成绩', 'Live result');
}

function recordStory(r: RecentRecord, rank: number, t: Translate, zh: boolean): Story {
  const formatted = stripRecordNewsPrefix(t(r.formattedCn, r.formattedEn));
  const [headline, rawCompetition] = formatted.split('|');
  const competition = rawCompetition?.replace(FLAG_EMOJI, '').trim();
  const kind = r.type === 'average' ? 'average' : 'single';
  const eventId = toWcaEventId(r.eventId);
  const result = formatWcaResult(r.attemptResult, eventId, kind);
  const person = displayCuberName(r.personName, zh);
  const event = [eventDisplayName(r.eventId, zh), kind === 'average' ? t('平均', 'average') : t('单次', 'single')].join(' ');
  const fallback = [person, event, result, r.tag].join(' ');
  const base = story('record-' + r.id, headline.trim() || fallback, competition || r.competitionId,
    'record', 'WCA Live', compRecordHref(r), r.recordedAt);
  const previous = r.previousResult && r.previousResult > r.attemptResult ? r.previousResult : undefined;
  const delta = previous ? previous - r.attemptResult : 0;
  return { ...base, rank, featured: rank <= 5, tag: r.tag,
    performance: person && r.eventId && r.attemptResult > 0 ? {
      person, event, result, iso2: r.countryIso2, tag: r.tag,
      previous: previous ? formatWcaResult(previous, eventId, kind) : undefined,
      gain: delta > 0 && delta < 6000 && !UNTIMED_EVENTS.has(eventId) ? (delta / 100).toFixed(2) : undefined,
    } : undefined,
    reason: t('现场成绩尚待确认，点开原文可核对对应轮次与选手成绩。', 'Live results are provisional. Open the competition to check the round and result.') };
}

export default function NewsClient({ archive }: { archive: Archive[] }) {
  const t = useT();
  const lang = useLang();
  const zh = lang === 'zh';
  const now = useNow();
  useFlagData('names');
  const { filled, records } = useRecentRecords(zh);
  const comps = useFeed(competitions);
  const calendar = useFeed(loadLandingComps);
  const posts = useFeed(announcementFeed);
  const china = useFeed(getDomestic);
  const discoveries = useFeed(getDiscoveries);
  const discussions = useFeed(getDiscussions);
  const articles = useFeed(getArticles);
  const forum = useFeed(threads);
  const recons = useFeed(getTodayRecons);
  const channels = [
    { id: 'comp', label: t('赛事公示', 'Competitions') },
    { id: 'record', label: t('纪录快讯', 'Records') },
    { id: 'person', label: t('选手动态', 'Cubers') },
    { id: 'news', label: t('魔方新闻', 'Cubing news') },
    { id: 'tools', label: t('软件工具', 'Software') },
    { id: 'gear', label: t('器材', 'Hardware') },
    { id: 'guide', label: t('教程', 'Tutorials') },
    { id: 'community', label: t('社区', 'Community') },
    { id: 'official', label: t('WCA 公告', 'WCA news') },
  ];

  const priority = (r: RecentRecord) => r.tag === 'WR' ? 0 : WORLD_TAGS.has(r.tag) ? 1 : isContinental(r.tag) ? 2 : r.tag === 'NR' ? 3 : 4;
  const results = [...filled].sort((a,b) => priority(a) - priority(b)
    || (b.recordedAt ?? '').localeCompare(a.recordedAt ?? ''))
    .map((r, i) => recordStory(r, i + 1, t, zh));

  const reports: Story[] = [];
  const announcedItems: AnnouncedComp[] = comps.value ?? [];
  for (const [index, comp] of announcedItems.entries()) {
    const dates = formatDateRangeIso(comp.start_date, comp.end_date);
    const name = localizeCompName(comp.id, comp.name, zh, { explicitNameZh: comp.name_zh, date: comp.start_date });
    const city = comp.city ? compactCityLabel(comp.city, zh, comp.country) : '';
    const summary = [dates, city || comp.country.toUpperCase(),
      t(comp.events.length + ' 个项目', comp.events.length + ' events'),
      comp.competitor_limit && t('限额 ' + comp.competitor_limit + ' 人', 'Limit ' + comp.competitor_limit)].filter(Boolean).join(' / ');
    const opens = comp.registration_open && Number.isFinite(Date.parse(comp.registration_open)) ? comp.registration_open : undefined;
    reports.push({ ...story('comp-' + comp.id, name, summary, 'comp', 'WCA', compHref(comp.id), comp.announced_at),
      tag: t('新公示', 'Announced'), featured: index < 3, opensAt: opens,
      reason: opens ? t('开放报名 ', 'Registration opens ') + toLocalIsoDateTime(Date.parse(opens)).slice(0, 16) : undefined });
  }

  const latest = posts.value?.items;
  const announcements = latest?.length ? latest : archive.map(p => ({
    href: 'https://www.worldcubeassociation.org/posts/' + p.id, title: p.title.en, publishedAt: p.date, text: '',
  }));
  for (const [i, post] of announcements.entries()) {
    const id = post.href.split('/').pop()!;
    const entry = archive.find(a => a.id === id);
    const title = entry ? t(entry.title.zh, entry.title.en) : post.title;
    reports.push({ ...story('wca-' + id, title, post.text, 'official', 'WCA', post.href, post.publishedAt),
      featured: i === 0, tag: t('官方公告', 'Official') });
  }

  const reconStories: Story[] = [];
  const publicRecons = (recons.value ?? []).filter(s => s.recordType !== 'timing' && (!s.visibility || s.visibility === 'public'));
  for (const [i, solve] of publicRecons.entries()) {
    const person = solve.person ? displayCuberName(solve.person, zh) : '';
    const event = solve.event ? eventDisplayName(solve.event, zh) : '';
    const rawScore = solve.value || solve.rawTime;
    const score = rawScore ? String(rawScore) : '';
    const title = [person, event, score, t('还原复盘', 'reconstruction')].filter(Boolean).join(' ');
    const competition = solve.comp ? localizeCompName(solve.compWcaId ?? '', solve.comp, zh, { date: null }) : '';
    const summary = [competition, solve.method, solve.reconer].filter(Boolean).join(' / ');
    const date = solve.createdAt ? new Date(solve.createdAt * 1000).toISOString() : solve.reconDate || solve.date;
    const item: Story = {
      ...story('solve-' + solve.id, title, summary, 'person', 'CubeRoot', '/recon/' + reconPathSeg(solve), date),
      tag: t('复盘', 'Reconstruction'), featured: i < 2, score: score || undefined,
    };
    reconStories.push(item);
    reports.push(item);
  }

  const featuredTopics = new Set<string>();
  const forumStories: Story[] = [];
  for (const th of forum.value ?? []) {
    const category = threadCategory(th);
    const section = t(th.forumNameZh, th.forumNameEn);
    forumStories.push({ ...story('forum-' + th.id, th.title, section + ' / ' + th.authorName, category,
      t('魔方根论坛', 'CubeRoot Forum'), '/forum/t/' + th.id, th.createdAt),
      replies: th.replyCount, featured: !featuredTopics.has(category) });
    featuredTopics.add(category);
  }
  reports.push(...forumStories);

  const domestic = reportsFromChina(t, china.value?.items ?? []);
  const threadsAbroad = publicStories(discussions.value?.items ?? [], true, t);
  const features = publicStories(articles.value?.items ?? [], false, t);
  reports.push(...domestic, ...threadsAbroad, ...features);
  const discovered = mergeDiscoveries(reports, discoveries.value?.items ?? [], t);
  reports.push(...discovered);
  reports.sort((a,b) => (b.date ?? '').localeCompare(a.date ?? ''));

  // A single publisher can be unreachable for long periods (SpeedSolving blocks our server).
  // Its stories are simply left out; only warn when the main sources are all down.
  const warning = [china, articles, discoveries, forum].every(feed => feed.failed)
    ? t('资讯来源暂时无法更新，稍后会自动重试。', 'News sources are temporarily unavailable. The page will retry automatically.') : '';

  // Keep a mix of news, discussions and guides in front of the live results.
  const newestReport = Math.max(...reports.map(s => Date.parse(s.date ?? '') || 0));
  const lead = [
    ...discovered.slice(0, 2), domestic[0], threadsAbroad.find(s => s.category === 'tools' || s.category === 'gear') ?? threadsAbroad[0],
    features.find(s => s.category === 'gear'), features.find(s => s.category === 'news'),
    threadsAbroad.find(s => s.category === 'community'), features.find(s => s.category === 'guide'),
  ];
  const top = [...new Set(lead.filter((s): s is Story => !!s))].filter(s =>
    !!s.date && Date.parse(s.date) >= newestReport - 45 * 86_400_000);
  const items = [...top.map(s => ({ ...s, featured: true })), ...results.slice(0, 5),
    ...reports.filter(s => !top.includes(s)), ...results.slice(5)];

  // Live WCA competitions happening right now (using each competition's local date).
  const ongoing = now ? (calendar.value ?? []).filter(c => {
    const localDay = compLocalDate(now, c.longitude_degrees, c.country);
    return c.start_date <= localDay && (c.end_date || c.start_date) >= localDay;
  }) : [];
  ongoing.sort((a, b) => {
    const cnA = zh && a.country.toLowerCase() === 'cn' ? 1 : 0;
    const cnB = zh && b.country.toLowerCase() === 'cn' ? 1 : 0;
    return cnB - cnA || (b.competitor_limit ?? 0) - (a.competitor_limit ?? 0) || a.id.localeCompare(b.id);
  });
  const live: LiveStatus = {
    count: ongoing.length,
    featured: ongoing[0] ? {
      id: ongoing[0].id,
      title: localizeCompName(ongoing[0].id, ongoing[0].name, zh, { explicitNameZh: ongoing[0].name_zh, date: null }),
      url: compHref(ongoing[0].id),
      iso2: ongoing[0].country,
    } : undefined,
  };

  // Spotlight record & 3-card fresh strip below the hero.
  const spotlight = results[0];
  const heroLead = top[0] ?? reports.find(s => s.category !== 'comp' && s.category !== 'record');
  const freshStrip: Story[] = [];
  const used = new Set<string>([spotlight?.id, heroLead?.id].filter((x): x is string => !!x));
  const pickFresh = (candidate?: Story) => {
    if (!candidate || used.has(candidate.id) || freshStrip.length >= 3) return;
    used.add(candidate.id);
    freshStrip.push(candidate);
  };
  pickFresh(results[1]);
  pickFresh(reconStories[0]);
  for (const s of [...reports.filter(r => r.category !== 'comp' && r.category !== 'record'), ...top, ...results.slice(2)]) pickFresh(s);

  // Announced competitions digest band for the main reading column.
  const announced: AnnouncedDigest = {
    count: announcedItems.length,
    latestAt: announcedItems[0]?.announced_at,
    sample: announcedItems.slice(0, 2).map(c => ({
      id: c.id,
      url: compHref(c.id),
      iso2: c.country,
      title: localizeCompName(c.id, c.name, zh, { explicitNameZh: c.name_zh, date: c.start_date }),
      dates: formatDateRangeIso(c.start_date, c.end_date),
      city: c.city ? compactCityLabel(c.city, zh, c.country) : c.country.toUpperCase(),
      opensAt: c.registration_open ?? '',
      limit: c.competitor_limit ?? undefined,
    })),
  };

  // Real-time chronological wire for the right column.
  const wire: WireEntry[] = [];
  for (const r of results.slice(0, 6)) {
    const score = r.performance;
    if (!score) continue;
    const breaking = WORLD_TAGS.has(score.tag ?? '') || isContinental(score.tag ?? '');
    wire.push({
      id: 'wire-' + r.id,
      prefix: recordLevelText(score.tag ?? '', t),
      body: [score.person, score.event, score.result].filter(Boolean).join(' '),
      recordTag: score.tag,
      recordIso2: score.iso2,
      meta: [r.summary, score.previous ? t('原纪录 ' + score.previous, 'prev ' + score.previous) : ''].filter(Boolean).join(' / '),
      date: r.date,
      breaking,
      story: r,
    });
  }
  if (announced.count > 0) {
    const names = announced.sample.map(c => c.title).join(t('、', ', '));
    wire.push({
      id: 'wire-comps',
      prefix: t('赛事公示', 'Competitions'),
      body: t(
        '近 48 小时新公示 ' + announced.count + ' 场 WCA 比赛' + (names ? '，含 ' + names : ''),
        announced.count + ' WCA competitions announced in 48h' + (names ? ', including ' + names : ''),
      ),
      meta: 'WCA',
      date: announced.latestAt,
      breaking: false,
      action: { view: 'all', filter: 'comp' },
    });
  }
  for (const solve of reconStories.slice(0, 2)) {
    wire.push({
      id: 'wire-' + solve.id,
      prefix: t('还原复盘', 'Reconstruction'),
      body: solve.title,
      meta: solve.summary,
      date: solve.date,
      breaking: false,
      story: solve,
    });
  }
  for (const s of [...features.slice(0, 2), ...domestic.slice(0, 1)]) {
    wire.push({
      id: 'wire-' + s.id,
      prefix: channels.find(c => c.id === s.category)?.label ?? t('资讯', 'News'),
      body: s.title,
      meta: s.sources[0].name,
      date: s.date,
      breaking: false,
      story: s,
    });
  }
  const hot = now ? forumStories
    .filter(s => (s.replies ?? 0) > 0 && now - Date.parse(s.date ?? '') < 30 * 86_400_000)
    .sort((a, b) => (b.replies ?? 0) - (a.replies ?? 0))
    .slice(0, 4) : [];
  if (hot[0]) {
    wire.push({
      id: 'wire-' + hot[0].id,
      prefix: t('社区热议', 'Forum'),
      body: hot[0].title,
      meta: t((hot[0].replies ?? 0) + ' 条回复', (hot[0].replies ?? 0) + ' replies'),
      date: hot[0].date,
      breaking: false,
      story: hot[0],
    });
  }
  // Breaking records without server-side recordedAt stay at top until backend deploys.
  wire.sort((a, b) => {
    const ta = a.date ? Date.parse(a.date) : (a.breaking ? Number.MAX_SAFE_INTEGER : 0);
    const tb = b.date ? Date.parse(b.date) : (b.breaking ? Number.MAX_SAFE_INTEGER : 0);
    return tb - ta;
  });

  const upcoming: Upcoming[] = now ? (calendar.value ?? [])
    .flatMap(c => {
      const opens = c.registration_open ? Date.parse(c.registration_open) : NaN;
      return opens > now && opens - now < 30 * 86_400_000 ? [{ c, opens }] : [];
    })
    .sort((a, b) => a.opens - b.opens).slice(0, 5)
    .map(({ c }) => ({
      id: c.id, url: compHref(c.id), iso2: c.country, opensAt: c.registration_open!,
      title: localizeCompName(c.id, c.name, zh, { explicitNameZh: c.name_zh, date: c.start_date }),
      dates: formatDateRangeIso(c.start_date, c.end_date),
      city: c.city ? compactCityLabel(c.city, zh, c.country) : '',
      openDate: toLocalIsoDate(new Date(c.registration_open!)),
    })) : [];

  return <Desk brand={<CubeRootLogo height={30} />} channels={channels} items={items} now={now}
    pending={records == null || [comps, posts, forum, recons, discussions, articles, china, discoveries].some(r => r.pending)}
    warning={warning} t={t} storageKey="cuberoot.news.saved"
    headline={t('搜索魔方资讯', 'Search cubing news')}
    live={live} spotlight={spotlight} heroLead={heroLead} freshStrip={freshStrip}
    announced={announced} wire={wire.slice(0, 9)} upcoming={upcoming} hot={hot}
    rankTitle={t('纪录快讯', 'Record news')}
    rankNote={t('按世界、洲际、国家或地区纪录排序。现场成绩以 WCA 最终公布为准。', 'World, continental, then national records. WCA results are final once published.')}
    sourceLink={(s, label) => s.url.startsWith('/') ? <Link href={s.url} prefetch={false}>{label}</Link>
      : <a href={s.url} target="_blank" rel="noopener noreferrer">{label}</a>}
    />;
}
