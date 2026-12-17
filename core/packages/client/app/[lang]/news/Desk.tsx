"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ResizeDivider } from "@app-foundation/navigation-ui/resize-divider";
import "@app-foundation/navigation-ui/resize-divider.css";
import { ArrowUpRight, Bookmark, Check, ChevronLeft, ChevronRight, Copy, PenLine } from "@app-foundation/icons/lucide";
import BoolToggle from "@/components/BoolToggle";
import { ClearButton } from "@/components/ClearButton";
import { CompactSelect } from "@/components/CompactSelect";
import HeaderToggles from "@/components/HeaderToggles";
import LiquidGlassChips from "@/components/LiquidGlassChips";
import SearchInput from "@/components/SearchInput";
import { Tooltip } from "@/components/Tooltip";
import { WcaPersonIdentity } from "@/components/WcaPersonIdentity";
import { persistItem } from "@/lib/safe-storage";
import styles from "./desk.module.css";

export type Source = { id: string; name: string; title: string; url: string; date?: string };
export type Story = {
  id: string; title: string; summary: string; date?: string; category: string;
  performance?: { person: string; event: string; result: string };
  reason?: string; tag?: string; sources: Source[]; rank?: number; featured?: boolean;
};
type Channel = { id: string; label: string };
type Props = {
  brand: ReactNode; headline: string;
  channels: Channel[]; items: Story[]; pending: boolean; warning?: string;
  storageKey: string; t: (zh: string, en: string) => string;
  stamp: (date: string, time?: boolean) => string;
  sourceLink: (source: Source, label: ReactNode) => ReactNode;
  rankTitle: string; rankNote: string;
};

export function Desk({ brand, headline, channels, items, pending, warning,
  storageKey, t, stamp, sourceLink, rankTitle, rankNote }: Props) {
  const [view, setView] = useState("today");
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Story[]>([]);
  const ids = picked.map(item => item.id);
  const [saved, setSaved] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [compact, setCompact] = useState(false);
  const [detail, setDetail] = useState<Story | null>(null);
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
  const ranked = items.filter(i => i.rank != null).sort((a,b) => a.rank! - b.rank!);
  const featured = items.filter(i => i.featured);
  const today = featured.length ? featured : items;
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
      .sort((a,b) => (b.date ?? "").localeCompare(a.date ?? ""))
    : view === "today" ? today : items;
  const term = query.trim().toLowerCase();
  const digest = today.slice(0, 8);
  const matches = (view === "daily" ? digest : base).filter(i => !term || [i.title, i.summary, i.reason, i.tag,
    i.performance?.person, i.performance?.event, i.performance?.result, label(i.category),
    ...i.sources.map(s => s.name + " " + s.title)].join(" ").toLowerCase().includes(term));
  const visible = matches.filter(i => !filter || i.category === filter);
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
  function title(item: Story) {
    const score = item.performance;
    return score ? <><WcaPersonIdentity linked={false} showTeam={false}>{score.person}</WcaPersonIdentity> {score.event} {score.result}</> : item.title;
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
  const webQuery = [t("魔方 速拧", "speedcubing"), query.trim()].filter(Boolean).join(" ");
  const google = <a href={"https://www.google.com/search?q=" + encodeURIComponent(webQuery)} target="_blank" rel="noopener noreferrer">
    {term ? t("用 Google 搜索", "Search Google") : t("Google 搜魔方", "Google Search")} <ArrowUpRight />
  </a>;
  const back = <button className={styles.icon} aria-label={t("返回精选","Back to top stories")} onClick={() => navigate("today")}><ChevronLeft /></button>;
  const moreRanks = <button className={styles.moreRanks} onClick={() => navigate("rank")}>{rankTitle}<ChevronRight /></button>;
  const filters = view !== "rank" && view !== "daily" && <CompactSelect ariaLabel={t("资讯分类","Topic")}
    label={filter ? label(filter) : topics[0].label} items={topics} value={filter} variant="plain" showArrow align="end"
    keyboardListNavigation onChange={value => { setFilter(value); setLimit(12); }} />;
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
            <div className={styles.topics}>{view !== "rank" && moreRanks}{filters}</div>
          </div>
          {warning && <p role="status" className={styles.note}>{warning}</p>}
          {view === "rank" && <p className={styles.note}>{rankNote}</p>}
          {view === "saved" && <p className={styles.note}>{t("仅显示本浏览器收藏且仍可读取的资讯。","Available stories saved in this browser.")}</p>}
          {view === "all" && <div className={styles.selection}>
            <span>{t("已选","Selected")} {picked.length}/5</span>
            {picked.length > 0 && <button className={styles.remove} onClick={() => setPicked([])}>{t("清空","Clear")}</button>}
            <button className="btn-secondary" disabled={!picked.length} onClick={() => navigate("studio")}>{t("合并创作","Create draft")}</button>
          </div>}
          {!visible.length && <p className={styles.blank} role="status">{pending ? t("正在获取资讯…","Fetching stories…") :
            view === "saved" ? t("没有匹配的收藏","No matching bookmarks") : t("当前范围暂无资讯","No stories in this view")}</p>}
          {visible.slice(0, limit).map(item => <article className={styles.story} key={item.id}>
            <div className={styles.meta}>
              {/* allow-checkbox: 多选素材合并成稿 */}
              {view === "all" && <input className={styles.check} type="checkbox" aria-label={item.title} checked={ids.includes(item.id)}
                disabled={picked.length >= 5 && !ids.includes(item.id)} onChange={() => select(item.id)} />}
              <span>{view === "rank" ? item.tag : label(item.category)}</span>
              <span>{item.sources[0].name}{item.sources.length > 1 && " +" + (item.sources.length - 1)}</span>
              {item.date && <time dateTime={item.date}>{stamp(item.date)}</time>}
              {bookmark(item)}
            </div>
            <h3><button className={styles.storyTitle} onClick={() => show(item)}>{title(item)}</button></h3>
            {(!compact || view === "daily") && item.summary && <p>{item.summary}</p>}
          </article>)}
          {visible.length > limit && <button className="btn-secondary" onClick={() => setLimit(n => n + 12)}>{t("加载更多","Show more")}</button>}
        </section>
        {view !== "rank" && <>
          <ResizeDivider className={styles.divider} label={t("调整侧栏宽度","Resize sidebar")} direction={-1}
            aria-controls="news-sidebar" getSize={() => sidebar.current?.getBoundingClientRect().width ?? 0}
            onResize={(handle, requested) => {
              handle.parentElement?.style.setProperty("--sidebar", requested + "px");
              return sidebar.current?.getBoundingClientRect().width;
            }} />
          <aside id="news-sidebar" className={styles.sidebar} ref={sidebar}>
            <section className={styles.highlights}>
              <h2>{moreRanks}</h2>
              {ranked.slice(0,5).map(s => <button className={styles.result} key={s.id} onClick={() => show(s)}>
                {s.performance ? <>
                  <span><WcaPersonIdentity linked={false} showTeam={false}>{s.performance.person}</WcaPersonIdentity>
                    <small>{s.performance.event}</small></span>
                  <span className={styles.score}>{s.performance.result}</span>
                </> : s.title}
              </button>)}
              {!ranked.length && <p className={styles.note}>{pending ? t("更新中…","Updating…") : t("暂无成绩","No results")}</p>}
            </section>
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
        {detail.reason && <p className={styles.note}>{detail.reason}</p>}
        {!detail.reason && detail.tag && <p className={styles.note}>{detail.tag}</p>}
        <div className={styles.tools}>{bookmark(detail)}
          <button className="btn-primary" onClick={() => write(detail)}><PenLine size={16} />{t("整理草稿","Draft")}</button></div>
        {detail.sources.length > 1 && <h3>{t("相关来源","Sources")}</h3>}
        {detail.sources.map(s => <div className={styles.source} key={s.id}>
          <small>{s.name} {s.date && stamp(s.date,true)}</small>
          {sourceLink(s, <>{s.title === detail.title ? t("查看原文","View source") : s.title} <ArrowUpRight size={15} /></>)}</div>)}
      </div>}
    </dialog>
  </div>;
}

function Draft({ picks, t }: { picks: Story[]; t: Props["t"] }) {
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

