"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ResizeDivider } from "@app-foundation/navigation-ui/resize-divider";
import "@app-foundation/navigation-ui/resize-divider.css";
import { ArrowUpRight, Bookmark, Check, ChevronLeft, ChevronRight, Copy, PenLine } from "@app-foundation/icons/lucide";
import { toLocalIsoDate, toLocalIsoDateTime } from "@cuberoot/shared/iso-date";
import BoolToggle from "@/components/BoolToggle";
import { ClearButton } from "@/components/ClearButton";
import { CompactSelect } from "@/components/CompactSelect";
import { Flag } from "@/components/Flag";
import HeaderToggles from "@/components/HeaderToggles";
import LiquidGlassChips from "@/components/LiquidGlassChips";
import { RecordBadge } from "@/components/RecordBadge/RecordBadge";
import SearchInput from "@/components/SearchInput";
import { Tooltip } from "@/components/Tooltip";
import { VisualCube } from "@/components/VisualCube";
import { WcaPersonIdentity } from "@/components/WcaPersonIdentity";
import { persistItem } from "@/lib/safe-storage";
import styles from "./desk.module.css";

export type Source = { id: string; name: string; title: string; url: string; date?: string };
export type Performance = {
  person: string; event: string; result: string; iso2?: string; tag?: string;
  /** Formatted previous record of the same level, when the baseline predates the competition. */
  previous?: string;
  /** Improvement in seconds for timed events. */
  gain?: string;
};
export type Story = {
  id: string; title: string; summary: string; date?: string; category: string;
  performance?: Performance;
  reason?: string; tag?: string; sources: Source[]; rank?: number; featured?: boolean;
  replies?: number; minutes?: number; opensAt?: string;
};
export type Upcoming = { id: string; title: string; url: string; iso2: string; dates: string; city: string; opensAt: string };
export type Pulse = { id: string; value: number; label: string; view?: string; filter?: string; href?: string };
type Channel = { id: string; label: string };
type Translate = (zh: string, en: string) => string;
type Props = {
  brand: ReactNode; headline: string;
  channels: Channel[]; items: Story[]; pending: boolean; warning?: string;
  storageKey: string; t: Translate; now: number | null;
  sourceLink: (source: Source, label: ReactNode) => ReactNode;
  rankTitle: string; rankNote: string;
  pulse: Pulse[]; upcoming: Upcoming[]; hot: Story[];
};

/** Current time, refreshed in an effect so the server render never depends on it. */
export function useNow(step = 30_000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, step);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, [step]);
  return now;
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const TIMELINE_VIEWS = new Set(["today", "reading", "all", "saved"]);
// Classic cube patterns for the lead story's cover; the story ID picks one.
const PATTERNS = [
  "R2 L2 U2 D2 F2 B2",
  "U D' R L' F B' U D'",
  "F L F U' R U F2 L2 U' L' B D' B' L2 U",
  "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2",
];

function day(date: string) {
  return DATE_ONLY.test(date) ? date : toLocalIsoDate(new Date(date));
}
function byDate(a: Story, b: Story) {
  return (b.date ? Date.parse(b.date) : 0) - (a.date ? Date.parse(a.date) : 0);
}
function pattern(id: string) {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return PATTERNS[hash % PATTERNS.length];
}

export function Desk({ brand, headline, channels, items, pending, warning, storageKey, t, now,
  sourceLink, rankTitle, rankNote, pulse, upcoming, hot }: Props) {
  const [view, setView] = useState("today");
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Story[]>([]);
  const ids = picked.map(item => item.id);
  const [saved, setSaved] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [compact, setCompact] = useState(false);
  const [detail, setDetail] = useState<Story | null>(null);
  const [fresh, setFresh] = useState<string[]>([]);
  const [unread, setUnread] = useState(0);
  const seen = useRef<Set<string> | null>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  const [limit, setLimit] = useState(12);
  useEffect(() => {
    const timer = setTimeout(() => {
    try {
      const data: unknown = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(data)) setSaved(data.filter(id => typeof id === "string"));
      setCompact(localStorage.getItem(storageKey + ".compact") === "true");
    } catch { /* Private browsing can disable storage. */ }
    }, 0);
    return () => clearTimeout(timer);
  }, [storageKey]);
  // Feeds refresh every five minutes. Flag stories that arrive after the first full load.
  useEffect(() => {
    if (pending) return;
    const known = items.filter(i => i.date && i.category !== "record").map(i => i.id);
    if (!seen.current) { seen.current = new Set(known); return; }
    const added = known.filter(id => !seen.current!.has(id));
    if (!added.length) return;
    for (const id of added) seen.current.add(id);
    const timer = setTimeout(() => {
      setFresh(prev => [...prev, ...added]);
      setUnread(n => n + added.length);
    }, 0);
    return () => clearTimeout(timer);
  }, [items, pending]);

  function remember(key: string, value: unknown) {
    if (!persistItem(key, JSON.stringify(value))) {
      setMessage(t("仅本页生效，浏览器已禁用存储", "Storage unavailable. Changes last for this visit."));
    }
  }
  function favorite(id: string) {
    const next = saved.includes(id) ? saved.filter(x => x !== id) : [id, ...saved].slice(0, 500);
    setSaved(next);
    remember(storageKey, next);
  }
  function navigate(id: string) {
    setView(id); setQuery(""); setFilter(""); setLimit(12); setMessage("");
    modal.current?.close();
    window.scrollTo(0, 0);
  }

  const today = now ? toLocalIsoDate(new Date(now)) : "";
  const yesterday = now ? toLocalIsoDate(new Date(now - 86_400_000)) : "";
  const dayLabel = (key: string) => key === today ? t("今天", "Today") : key === yesterday ? t("昨天", "Yesterday") : key;
  const clock = (date: string) => DATE_ONLY.test(date) ? "" : toLocalIsoDateTime(Date.parse(date)).slice(11, 16);
  const fullStamp = (date: string) => DATE_ONLY.test(date) ? date : toLocalIsoDateTime(Date.parse(date)).slice(0, 16);
  function ago(date: string) {
    if (!now || DATE_ONLY.test(date)) return dayLabel(day(date));
    const minutes = Math.floor((now - Date.parse(date)) / 60_000);
    if (minutes < 1) return t("刚刚", "Just now");
    if (minutes < 60) return t(minutes + " 分钟前", minutes + " min ago");
    if (minutes < 1440) return t(Math.floor(minutes / 60) + " 小时前", Math.floor(minutes / 60) + " hr ago");
    return dayLabel(day(date));
  }
  function until(at: string) {
    const ms = Date.parse(at) - (now ?? Infinity);
    if (!(ms > 0)) return "";
    const hours = Math.floor(ms / 3_600_000);
    if (hours < 1) return t("1 小时内", "Within an hour");
    if (hours < 48) return t(hours + " 小时后", "In " + hours + " hr");
    const days = Math.floor(hours / 24);
    return t(days + " 天后", "In " + days + " days");
  }

  const ranked = items.filter(i => i.rank != null).sort((a,b) => a.rank! - b.rank!);
  const featured = items.filter(i => i.featured);
  const topStories = featured.length ? featured : items;
  const tabs = [
    { value: "today", label: t("精选", "Top") },
    { value: "reading", label: t("动态", "Stories") },
    { value: "all", label: t("全部", "All") },
    { value: "daily", label: t("简报", "Digest") },
  ];
  const savedTitle = t("我的收藏", "Bookmarks");
  const studioTitle = t("创作中心", "Studio");
  const studio = view === "studio";
  const section = view === "saved" ? savedTitle : view === "rank" ? rankTitle : studio ? studioTitle : "";
  const label = (id: string) => channels.find(c => c.id === id)?.label ?? id;
  const topics = [
    { value: "", label: t("全部分类", "All topics") },
    ...channels.filter(c => view !== "reading" || !["comp","record"].includes(c.id))
      .map(c => ({ value: c.id, label: c.label })),
  ];
  const base = view === "rank" ? ranked : view === "saved" ? items.filter(i => saved.includes(i.id))
    : view === "reading" ? items.filter(i => i.category !== "comp" && i.category !== "record")
    : view === "today" ? topStories.filter(i => i.category !== "record") : items;
  const term = query.trim().toLowerCase();
  const digest = topStories.slice(0, 8);
  const matches = (view === "daily" ? digest : base).filter(i => !term || [i.title, i.summary, i.reason, i.tag,
    i.performance?.person, i.performance?.event, i.performance?.result, label(i.category),
    ...i.sources.map(s => s.name + " " + s.title)].join(" ").toLowerCase().includes(term));
  const visible = matches.filter(i => !filter || i.category === filter);
  const heroOn = view === "today" && !term && !filter && visible.length > 3;
  const hero = heroOn ? visible.slice(0, 3) : [];
  const timeline = TIMELINE_VIEWS.has(view);
  const rest = (heroOn ? visible.slice(3) : visible);
  const list = timeline ? [...rest].sort(byDate) : rest;
  const shown = list.slice(0, limit);
  const groups: { key: string; items: Story[] }[] = [];
  for (const item of shown) {
    const key = timeline && item.date ? day(item.date) : "";
    const last = groups.at(-1);
    if (last && last.key === key) last.items.push(item);
    else groups.push({ key, items: [item] });
  }
  const flash = ranked.slice(0, 16);

  function select(id: string) {
    setMessage("");
    const item = items.find(i => i.id === id);
    if (ids.includes(id)) setPicked(picked.filter(p => p.id !== id));
    else if (item && picked.length < 5) setPicked([...picked, item]);
  }
  function write(item: Story) {
    setPicked([item]); navigate("studio");
  }
  function show(item: Story) {
    setDetail(item); modal.current?.showModal();
  }
  async function copy() {
    const content = picked.map(i => [i.title, i.summary, ...i.sources.map(s =>
      s.name + " " + new URL(s.url, window.location.href).href)].join("\n")).join("\n\n");
    try { await navigator.clipboard.writeText(content); setMessage(t("已复制素材和来源", "Copied with sources")); }
    catch { setMessage(t("无法写入剪贴板", "Clipboard unavailable")); }
  }
  function person(score: Performance) {
    return <WcaPersonIdentity linked={false} showTeam={false}
      flag={score.iso2 ? <Flag iso2={score.iso2.toLowerCase()} /> : undefined}>{score.person}</WcaPersonIdentity>;
  }
  function badge(score: Performance) {
    return score.tag ? <RecordBadge record={score.tag} variant="inline" iso2={score.iso2?.toLowerCase()} /> : null;
  }
  function title(item: Story) {
    const score = item.performance;
    return score ? <>{person(score)} {score.event} {score.result}</> : item.title;
  }
  function improvement(score: Performance) {
    if (!score.previous) return "";
    return score.gain ? t("原纪录 " + score.previous + "，快 " + score.gain + " 秒", "Previous " + score.previous + ", " + score.gain + "s faster")
      : t("原纪录 " + score.previous, "Previous " + score.previous);
  }
  function bookmark(item: Story) {
    const active = saved.includes(item.id);
    const text = active ? t("取消收藏","Remove bookmark") : t("收藏","Save");
    return <Tooltip content={text}>{tip =>
      <button {...tip} className={styles.icon} aria-pressed={active} aria-label={text} onClick={() => favorite(item.id)}>
        <Bookmark fill={active ? "currentColor" : "none"} />
      </button>}
    </Tooltip>;
  }
  function meta(item: Story, check = false, grouped = false) {
    const opens = item.opensAt ? until(item.opensAt) : "";
    // Grouped rows already sit under a day heading; only show the time while it is recent.
    const when = item.date ? ago(item.date) : "";
    const showWhen = when && !(grouped && when === dayLabel(day(item.date!)));
    return <div className={styles.meta}>
      {/* allow-checkbox: 多选素材合并成稿 */}
      {check && <input className={styles.check} type="checkbox" aria-label={item.title} checked={ids.includes(item.id)}
        disabled={picked.length >= 5 && !ids.includes(item.id)} onChange={() => select(item.id)} />}
      <span className={styles.kind}>{view === "rank" ? item.tag : label(item.category)}</span>
      {fresh.includes(item.id) && <span className={styles.fresh}>{t("新", "New")}</span>}
      <span>{item.sources[0].name}{item.sources.length > 1 && " +" + (item.sources.length - 1)}</span>
      {showWhen && <time dateTime={item.date}>{when}</time>}
      {item.replies ? <span>{t(item.replies + " 条回复", item.replies === 1 ? "1 reply" : item.replies + " replies")}</span> : null}
      {item.minutes ? <span>{t("约 " + item.minutes + " 分钟读完", item.minutes + " min read")}</span> : null}
      {opens && <span className={styles.soon}>{t(opens + "开放报名", "Registration opens " + opens.toLowerCase())}</span>}
      {bookmark(item)}
    </div>;
  }
  function recordLine(item: Story, score: Performance) {
    return <button className={styles.record} onClick={() => show(item)}>
      <span className={styles.result}>{score.result}</span>
      <span className={styles.who}>
        <span>{person(score)} {badge(score)}</span>
        <small>{score.event}{item.summary && " " + item.summary}</small>
      </span>
      {score.previous && <small className={styles.gain}>{improvement(score)}</small>}
    </button>;
  }
  function row(item: Story) {
    const time = timeline && item.date ? clock(item.date) : "";
    return <article className={styles.story} key={item.id}>
      {timeline && <span className={styles.clock}>{time}</span>}
      <div className={styles.storyBody}>
        {meta(item, view === "all", timeline)}
        {item.performance ? recordLine(item, item.performance) : <>
          <h3><button className={styles.storyTitle} onClick={() => show(item)}>{item.title}</button></h3>
          {(!compact || view === "daily") && item.summary && <p>{item.summary}</p>}
        </>}
      </div>
    </article>;
  }

  const webQuery = [t("魔方 速拧", "speedcubing"), query.trim()].filter(Boolean).join(" ");
  const google = <a href={"https://www.google.com/search?q=" + encodeURIComponent(webQuery)} target="_blank" rel="noopener noreferrer">
    {term ? t("用 Google 搜索", "Search Google") : t("Google 搜魔方", "Google Search")} <ArrowUpRight />
  </a>;
  const back = <button className={styles.icon} aria-label={t("返回精选","Back to top stories")} onClick={() => navigate("today")}><ChevronLeft /></button>;
  const filters = view !== "rank" && view !== "daily" && <CompactSelect ariaLabel={t("资讯分类","Topic")}
    label={filter ? label(filter) : topics[0].label} items={topics} value={filter} variant="plain" showArrow align="end"
    keyboardListNavigation onChange={value => { setFilter(value); setLimit(12); }} />;
  const lead = hero[0];
  return <div className={styles.desk}>
    <header className={styles.bar}>
      {brand}
      <h1>{t("魔方资讯","Cubing news")}</h1>
      <SearchInput className={styles.search} inputClassName={styles.searchField} withSearchIcon type="search" value={query} ariaLabel={headline}
        placeholder={headline} onChange={value => {
          if (studio || (view === "today" && !filter && value.trim())) setView("all");
          setQuery(value); setLimit(12); setMessage("");
        }} />
      <Tooltip content={savedTitle}>{tip =>
        <button {...tip} className={styles.icon} aria-label={savedTitle} aria-pressed={view === "saved"}
          onClick={() => navigate(view === "saved" ? "today" : "saved")}><Bookmark /></button>}
      </Tooltip>
      <Tooltip content={studioTitle}>{tip =>
        <button {...tip} className={styles.icon} aria-label={studioTitle} aria-pressed={studio}
          onClick={() => navigate(studio ? "today" : "studio")}><PenLine /></button>}
      </Tooltip>
      <HeaderToggles appearanceContent={<BoolToggle label={t("精简模式", "Compact mode")} value={compact}
        onChange={value => { setCompact(value); remember(storageKey + ".compact", value); }} />} />
    </header>

    {flash.length > 0 && !studio && view !== "rank" && <div className={styles.ticker}>
      <button className={styles.tickerLabel} onClick={() => navigate("rank")}>{rankTitle}<ChevronRight /></button>
      <div className={styles.tickerViewport}>
        <div className={styles.tickerTrack} data-moving={flash.length >= 5 || undefined}
          style={{ "--ticker-duration": flash.length * 6 + "s" } as CSSProperties}>
          {[0, 1].map(copyIndex => <ul key={copyIndex} className={styles.tickerList} aria-hidden={copyIndex === 1 || undefined}>
            {flash.map(item => <li key={item.id}>
              <button className={styles.tickerItem} tabIndex={copyIndex === 1 ? -1 : undefined} onClick={() => show(item)}>
                {item.performance ? <>{person(item.performance)}<span>{item.performance.event}</span>
                  <strong>{item.performance.result}</strong>{badge(item.performance)}</> : item.title}
                {item.date && <time dateTime={item.date}>{ago(item.date)}</time>}
              </button>
            </li>)}
          </ul>)}
        </div>
      </div>
    </div>}

    <main className={styles.main}>
      <section hidden={!studio} className={styles.studio}>
        <div className={styles.sectionTitle}>{back}<h2>{studioTitle}</h2></div>
        <div className={styles.between}>
          <span>{t("已选素材","Selected stories")} {picked.length}/5</span>
          <button className="btn-secondary" onClick={() => navigate("all")}>{t("选择资讯","Choose stories")}</button>
        </div>
        {picked.map(s => <div className={styles.pick} key={s.id}>{s.title}
          <button className={styles.remove} onClick={() => select(s.id)}>{t("移除","Remove")}</button></div>)}
        {picked.length > 0 && <button className="btn-secondary" onClick={copy}><Copy size={15} />{t("复制素材","Copy sources")}</button>}
        {picked.length > 0 && <Draft key={picked.map(i => i.id).join(",")} picks={picked} t={t} />}
      </section>
      {!studio && <div className={view === "rank" ? styles.full : styles.columns}>
        <section aria-label={section || tabs.find(tab => tab.value === view)?.label} className={styles.list} data-view={view}>
          <div className={styles.toolbar}>
            {section ? <div className={styles.sectionTitle}>{back}<h2>{section}</h2></div> :
              <LiquidGlassChips ariaLabel={t("资讯视图","News view")} items={tabs} value={view} onChange={navigate} />}
            <div className={styles.topics}>{filters}</div>
          </div>
          {unread > 0 && <button className={styles.unread} onClick={() => { setUnread(0); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
            {t("有 " + unread + " 条新资讯", unread === 1 ? "1 new story" : unread + " new stories")}
          </button>}
          {warning && <p role="status" className={styles.note}>{warning}</p>}
          {view === "rank" && <p className={styles.note}>{rankNote}</p>}
          {view === "saved" && <p className={styles.note}>{t("仅显示本浏览器收藏且仍可读取的资讯。","Available stories saved in this browser.")}</p>}
          {view === "all" && <div className={styles.selection}>
            <span>{t("已选","Selected")} {picked.length}/5</span>
            {picked.length > 0 && <button className={styles.remove} onClick={() => setPicked([])}>{t("清空","Clear")}</button>}
            <button className="btn-secondary" disabled={!picked.length} onClick={() => navigate("studio")}>{t("合并创作","Create draft")}</button>
          </div>}

          {lead && <div className={styles.hero}>
            <article className={styles.lead}>
              <div className={styles.cover} aria-hidden="true">
                <VisualCube view="iso" setup={pattern(lead.id)} size={150} local alt="" />
              </div>
              <div className={styles.leadBody}>
                {meta(lead)}
                <h2><button className={styles.storyTitle} onClick={() => show(lead)}>{title(lead)}</button></h2>
                {!compact && lead.summary && <p>{lead.summary}</p>}
              </div>
            </article>
            <div className={styles.subleads}>
              {hero.slice(1).map(item => <article key={item.id} className={styles.sublead}>
                {meta(item)}
                <h3><button className={styles.storyTitle} onClick={() => show(item)}>{title(item)}</button></h3>
              </article>)}
            </div>
          </div>}

          {heroOn && pulse.some(p => p.value > 0) && <div className={styles.pulse}>
            {pulse.filter(p => p.value > 0).map(p => {
              const inner = <><b>{p.value}</b><span>{p.label}</span></>;
              return p.href ? <span key={p.id} className={styles.stat}>{sourceLink({ id: p.id, name: p.label, title: p.label, url: p.href }, inner)}</span>
                : <button key={p.id} className={styles.stat} onClick={() => {
                  navigate(p.view ?? "all");
                  if (p.filter) setFilter(p.filter);
                }}>{inner}</button>;
            })}
          </div>}

          {heroOn && <h2 className={styles.latest}>{t("最新动态", "Latest")}</h2>}
          {!visible.length && <p className={styles.blank} role="status">{pending ? t("正在获取资讯…","Fetching stories…") :
            view === "saved" ? t("没有匹配的收藏","No matching bookmarks") : t("当前范围暂无资讯","No stories in this view")}</p>}
          {groups.map((group, index) => <div key={group.key + index} className={styles.group}>
            {timeline && group.key && <h3 className={styles.day}>{dayLabel(group.key)}</h3>}
            {group.items.map(row)}
          </div>)}
          {list.length > limit && <button className="btn-secondary" onClick={() => setLimit(n => n + 12)}>{t("加载更多","Show more")}</button>}
        </section>
        {view !== "rank" && <>
          <ResizeDivider className={styles.divider} label={t("调整侧栏宽度","Resize sidebar")} direction={-1}
            aria-controls="news-sidebar" getSize={() => sidebar.current?.getBoundingClientRect().width ?? 0}
            onResize={(handle, requested) => {
              handle.parentElement?.style.setProperty("--sidebar", requested + "px");
              return sidebar.current?.getBoundingClientRect().width;
            }} />
          <aside id="news-sidebar" className={styles.sidebar} ref={sidebar}>
            {upcoming.length > 0 && <section className={styles.panel}>
              <h2>{t("即将开放报名", "Registration opening soon")}</h2>
              {upcoming.map(c => <div key={c.id} className={styles.side}>
                {sourceLink({ id: c.id, name: c.title, title: c.title, url: c.url }, <>
                  <span className={styles.sideTitle}><span className={styles.sideFlag}><Flag iso2={c.iso2.toLowerCase()} /></span>{c.title}</span>
                  <small><span>{c.dates}</span><span>{c.city}</span></small>
                </>)}
                <span className={styles.countdown}>{until(c.opensAt)}</span>
              </div>)}
            </section>}
            {hot.length > 0 && <section className={styles.panel}>
              <h2>{t("社区热议", "Popular discussions")}</h2>
              {hot.map(s => <div key={s.id} className={styles.side}>
                {sourceLink(s.sources[0], <>
                  <span className={styles.sideTitle}>{s.title}</span>
                  <small><span>{s.sources[0].name}</span>{s.date && <span>{ago(s.date)}</span>}</small>
                </>)}
                {s.replies ? <span className={styles.countdown}>{t(s.replies + " 回复", s.replies === 1 ? "1 reply" : s.replies + " replies")}</span> : null}
              </div>)}
            </section>}
            <nav className={styles.web} aria-label={t("站外搜索和社群","Web search and communities")}>
              {google}
              <a href="https://www.speedsolving.com/forums/" target="_blank" rel="noopener noreferrer">SpeedSolving <ArrowUpRight /></a>
              <a href="https://www.facebook.com/groups/cyoubxfriends/" target="_blank" rel="noopener noreferrer">Cyoubx's Friends <ArrowUpRight /></a>
            </nav>
          </aside>
        </>}
      </div>}
      {message && <p role="status" className={styles.note}><Check size={16} /> {message}</p>}
    </main>
    <dialog ref={modal} className={styles.detail} aria-label={t("资讯详情","Story details")}
      onClick={event => { if (event.target === event.currentTarget) modal.current?.close(); }}>
      {detail && <div className={styles.paper}>
        <div className={styles.between}>
          <span>{label(detail.category)} {detail.rank && detail.tag}</span>
          <ClearButton variant="standalone" className={styles.icon} ariaLabel={t("关闭","Close")} onClick={() => modal.current?.close()} />
        </div>
        <h2>{title(detail)}</h2>
        {detail.summary && <p>{detail.summary}</p>}
        {detail.performance?.previous && <p className={styles.note}>{improvement(detail.performance)}</p>}
        {detail.reason && <p className={styles.note}>{detail.reason}</p>}
        {!detail.reason && detail.tag && <p className={styles.note}>{detail.tag}</p>}
        <div className={styles.tools}>{bookmark(detail)}
          <button className="btn-primary" onClick={() => write(detail)}><PenLine size={16} />{t("整理草稿","Draft")}</button></div>
        {detail.sources.length > 1 && <h3>{t("相关来源","Sources")}</h3>}
        {detail.sources.map(s => <div className={styles.source} key={s.id}>
          <small>{s.name} {s.date && fullStamp(s.date)}</small>
          {sourceLink(s, <>{s.title === detail.title ? t("查看原文","View source") : s.title} <ArrowUpRight size={15} /></>)}</div>)}
      </div>}
    </dialog>
  </div>;
}

function Draft({ picks, t }: { picks: Story[]; t: Translate }) {
  const [draft, setDraft] = useState(() => picks.map(item => [
    item.title, item.summary, ...item.sources.map(source =>
      source.name + " " + new URL(source.url, window.location.href).href),
  ].filter(Boolean).join("\n\n")).join("\n\n"));
  const [notice, setNotice] = useState("");
  return <div className={styles.editor}>
    <h3>{t("素材草稿", "Source draft")}</h3>
    <p>{t("按所选标题、摘要和来源自动整理，未调用写作模型。更换素材前请先下载或复制。","Compiled from headlines, summaries and sources without a writing model. Download or copy before changing your selection.")}</p>
    <textarea className={styles.draftArea} value={draft} aria-label={t("编辑草稿", "Edit draft")} onChange={e => {setNotice(""); setDraft(e.target.value);}} />
    <div className={styles.tools}>
      <button className="btn-secondary" disabled={!draft.trim()} onClick={() => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([draft],{type:"text/plain;charset=utf-8"}));
        a.download = "news.txt"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }}>{t("下载","Download")}</button>
      <button className="btn-primary" disabled={!draft.trim()} onClick={async () => {
        try { await navigator.clipboard.writeText(draft); setNotice(t("已复制","Copied")); }
        catch { setNotice(t("请在编辑框内手动复制","Select and copy the text manually")); }
      }}>{t("复制全文","Copy draft")}</button>
      <span role="status">{notice}</span>
    </div>
  </div>;
}
