'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight, Code2, Cpu, Globe, Network, Palette, RotateCw, Settings2 } from 'lucide-react';
import Link from '@/components/AppLink';
import SearchInput from '@/components/SearchInput';
import { useEntryRouter } from '@/hooks/useEntryRouter';
import { useMediaQuery } from '@/hooks/useIsMobile';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import DevTopbar from './_shared/DevTopbar';
import DevSpeedCube from './_net/DevSpeedCube';
import { buildFaceStickerMap, matchDevEntry, WCA_FACE_META, type CubeFace, type DevEntry, type DevFace } from './_net/dev-catalog';
import './_net/dev-net.css';

// Single catalog driving both the unfolded WCA cross net and the synced 3D speedcube.
const FACES: DevFace[] = [
  {
    id: 'system', name: { zh: '系统', en: 'System' }, icon: Network,
    entries: [
      { href: '/dev/architecture', name: { zh: '架构', en: 'Architecture' }, description: { zh: 'Web、客户端、服务与共享能力之间的关系', en: 'How the web, clients, services and shared capabilities fit together' } },
      { href: '/dev/architecture#platforms', name: { zh: '各端实现', en: 'Platforms' }, description: { zh: '对照网站、App 和小程序的导航、计时、工具、赛事与账号页面', en: 'Compare navigation, timer, tools, competitions and account pages across web, apps and mini programs' } },
      { href: '/dev/infrastructure', name: { zh: '基础设施', en: 'Infrastructure' }, description: { zh: '生产环境、请求路径、发布、监控与恢复', en: 'Production systems, request routing, releases, monitoring and recovery' } },
      { href: '/dev/dns-routing', name: { zh: '域名与路由', en: 'DNS & routing' }, description: { zh: '同一个网址为何连接不同服务器', en: 'Why one address can connect to different servers' } },
      { href: '/dev/auth', name: { zh: '账号全流程', en: 'Account lifecycle' }, description: { zh: '跨端登录、绑定、合并与注销', en: 'Sign-in, linking, merging and deletion across platforms' } },
      { href: '/dev/changelog', name: { zh: '更新日志', en: 'Changelog' }, description: { zh: '站点更新记录、开发日历与交互画卷', en: 'Release timeline, commit calendar and interactive landscape' } },
    ],
  },
  {
    id: 'compute', name: { zh: '计算', en: 'Compute' }, icon: Cpu,
    entries: [
      { href: '/dev/algorithms', name: { zh: '算法', en: 'Algorithms' }, description: { zh: '状态空间搜索、剪枝表与核心算法', en: 'State-space search, pruning tables and core algorithms' } },
      { href: '/dev/solvers', name: { zh: '求解器', en: 'Solvers' }, description: { zh: '原生分析器与浏览器 WASM 求解器', en: 'Native analyzers and browser WASM solvers' } },
      { href: '/dev/llm', name: { zh: '大模型', en: 'Language models' }, description: { zh: 'CubeRoot 与大语言模型协作的历史', en: 'The history of CubeRoot’s collaboration with language models' } },
    ],
  },
  {
    id: 'design', name: { zh: '设计', en: 'Design' }, icon: Palette,
    entries: [
      { href: '/dev/continuous-corners', name: { zh: '连续圆角', en: 'Continuous corners' }, description: { zh: '路径重建、贝塞尔数学与误差测量', en: 'Path reconstruction, Bézier mathematics and error measurements' } },
      { href: '/dev/components', name: { zh: '组件库', en: 'Components' }, description: { zh: '可复用 UI 组件、实时预览与使用示例', en: 'Reusable UI components, live previews and usage examples' } },
      { href: '/dev/tokens', name: { zh: '设计令牌', en: 'Design tokens' }, description: { zh: '全站配色、状态与亮暗主题的统一来源', en: 'The source of site colors, states and light and dark themes' } },
      { href: '/dev/fonts', name: { zh: '字体', en: 'Fonts' }, description: { zh: '字体样张、字重、用途与许可', en: 'Type specimens, weights, uses and licenses' } },
    ],
  },
  {
    id: 'build', name: { zh: '开发', en: 'Build' }, icon: Code2,
    entries: [
      { href: '/dev/stack', name: { zh: '技术栈', en: 'Stack' }, description: { zh: 'CubeRoot 使用的软件与工具', en: 'The software and tools used by CubeRoot' } },
      { href: '/dev/language', name: { zh: '语言', en: 'Languages' }, description: { zh: '编程语言的历史、特性与生态', en: 'Programming languages: history, features and ecosystems' } },
      { href: '/dev/utils', name: { zh: '速查', en: 'Hooks & utils' }, description: { zh: '共享 React Hooks 与工具函数', en: 'Shared React hooks and utility functions' } },
      { href: '/dev/api', name: { zh: 'API', en: 'API' }, description: { zh: '面向开发者的公开接口、参数与调用示例', en: 'Public API reference, parameters and examples for developers' } },
      { href: '/dev/schema', name: { zh: '数据模型', en: 'Database schema' }, description: { zh: 'PostgreSQL 数据表、关键列与迁移', en: 'PostgreSQL tables, key columns and migrations' } },
    ],
  },
  {
    id: 'operations', name: { zh: '运维', en: 'Operations' }, icon: Settings2,
    entries: [
      { href: '/dev/ops', name: { zh: '运维手册', en: 'Runbook' }, description: { zh: '数据库、构建、部署和备份命令', en: 'Commands for databases, builds, deployment and backups' } },
      { href: '/dev/guards', name: { zh: '约束守卫', en: 'Guards' }, description: { zh: '写入拦截与 CI 棘轮', en: 'Write-time checks and CI ratchets' } },
      { href: '/dev/dead-code', name: { zh: '死代码守卫', en: 'Dead code' }, description: { zh: '未使用文件、依赖与导出的治理', en: 'Checks for unused files, dependencies and exports' } },
      { href: '/dev/expenses', name: { zh: '支出与设备', en: 'Expenses' }, description: { zh: '设备、工位、人员与服务订阅的投入', en: 'Investment in equipment, workspaces, staffing and subscriptions' } },
      { href: '/dev/traffic-incident-2026-09', name: { zh: '9 月流量事件', en: 'Traffic incident' }, description: { zh: '2026 年 9 月的流量排查与处置记录', en: 'Investigation and response to the September 2026 traffic incident' } },
    ],
  },
  {
    id: 'ecosystem', name: { zh: '生态', en: 'Ecosystem' }, icon: Globe,
    entries: [
      { href: '/dev/wca-export', name: { zh: 'WST 数据导出', en: 'WST export' }, description: { zh: 'WCA 数据快照与离线统计来源', en: 'WCA database snapshots and the source of offline statistics' } },
      { href: '/dev/wcif', name: { zh: 'WCIF', en: 'WCIF' }, description: { zh: 'WCA 比赛数据交换格式', en: 'The WCA Competition Interchange Format' } },
      { href: '/dev/wca-rest-api', name: { zh: 'WCA REST API', en: 'WCA REST API' }, description: { zh: '非官方静态 JSON 数据接口', en: 'Unofficial static JSON data endpoints' } },
      { href: '/dev/wca-site', name: { zh: 'WCA 官网', en: 'WCA website' }, description: { zh: '官方成绩来源与网站技术档案', en: 'The official results source and a technical profile of the website' } },
      { href: '/dev/cubingchina', name: { zh: '粗饼网', en: 'CubingChina' }, description: { zh: '中国赛事平台的技术侧写', en: 'A technical profile of the Chinese competition platform' } },
    ],
  },
];

const NET_ORDER: readonly CubeFace[] = ['compute', 'build', 'system', 'design', 'ecosystem', 'operations'];
const FACE_BY_ID = new Map<CubeFace, DevFace>(FACES.map(face => [face.id, face]));
const STICKER_MAPS = new Map<CubeFace, Map<number, DevEntry>>(FACES.map(face => [face.id, buildFaceStickerMap(face)]));
const ENTRY_INDEX = new Map<string, { entry: DevEntry; face: DevFace }>();
for (const face of FACES) {
  for (const entry of face.entries) ENTRY_INDEX.set(entry.href, { entry, face });
}

interface HoverState {
  href: string;
  face: CubeFace;
  source: 'net' | 'cube';
}

export default function DevIndexPage() {
  const t = useT();
  const canHover = useMediaQuery('(hover: hover) and (pointer: fine)');
  const router = useEntryRouter();
  const [query, setQuery] = useState('');
  const [hovered, setHovered] = useState<HoverState | null>(null);
  // Sticky focused face (never snaps back to system when crossing gaps between tiles).
  const [focusedFace, setFocusedFace] = useState<CubeFace>('system');
  // Settled 3D cube target face (debounced slightly across faces to ignore fast mouse sweeps).
  const [cubeFace, setCubeFace] = useState<CubeFace>('system');
  const [guideSignal, setGuideSignal] = useState(0);
  const [twistSignal, setTwistSignal] = useState(0);
  const searchHostRef = useRef<HTMLDivElement>(null);
  const faceSettleTimer = useRef<number | null>(null);
  const leaveGraceTimer = useRef<number | null>(null);

  const clearFaceSettle = () => {
    if (faceSettleTimer.current !== null) {
      window.clearTimeout(faceSettleTimer.current);
      faceSettleTimer.current = null;
    }
  };

  const clearLeaveGrace = () => {
    if (leaveGraceTimer.current !== null) {
      window.clearTimeout(leaveGraceTimer.current);
      leaveGraceTimer.current = null;
    }
  };

  useEffect(() => () => {
    clearFaceSettle();
    clearLeaveGrace();
  }, []);

  const scheduleCubeFace = useCallback((face: CubeFace, immediate = false) => {
    clearFaceSettle();
    if (immediate) {
      setCubeFace(face);
      setGuideSignal(n => n + 1);
      return;
    }
    faceSettleTimer.current = window.setTimeout(() => {
      faceSettleTimer.current = null;
      setCubeFace(face);
      setGuideSignal(n => n + 1);
    }, 110);
  }, []);

  const trimmedQuery = query.trim();
  const matchingHrefs = useMemo(() => {
    if (!trimmedQuery) return null;
    const set = new Set<string>();
    for (const face of FACES) {
      for (const entry of face.entries) {
        if (matchDevEntry(entry, face, trimmedQuery)) set.add(entry.href);
      }
    }
    return set;
  }, [trimmedQuery]);

  const topSearchMatch = useMemo(() => {
    if (!matchingHrefs || matchingHrefs.size === 0) return null;
    for (const face of FACES) {
      for (const entry of face.entries) {
        if (matchingHrefs.has(entry.href)) return { entry, face };
      }
    }
    return null;
  }, [matchingHrefs]);

  useEffect(() => {
    if (topSearchMatch) {
      setFocusedFace(topSearchMatch.face.id);
      scheduleCubeFace(topSearchMatch.face.id, true);
    }
  }, [topSearchMatch, scheduleCubeFace]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      event.preventDefault();
      searchHostRef.current?.querySelector('input')?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const enterNetFace = (faceId: CubeFace) => {
    setFocusedFace(faceId);
    scheduleCubeFace(faceId);
  };

  const enterNetTile = (href: string, faceId: CubeFace) => {
    clearLeaveGrace();
    setHovered({ href, face: faceId, source: 'net' });
    setFocusedFace(faceId);
    scheduleCubeFace(faceId);
  };

  const leaveNetTile = (href: string) => {
    clearLeaveGrace();
    // Brief grace window absorbs the 5px gap between adjacent stickers without flashing.
    leaveGraceTimer.current = window.setTimeout(() => {
      leaveGraceTimer.current = null;
      setHovered(cur => (cur?.source === 'net' && cur.href === href ? null : cur));
    }, 100);
  };

  // Hovering directly on the 3D mini cube highlights the 2D net & inspector
  // without rotating the cube away from under the user's cursor.
  const handleCubeHover = useCallback((href: string | null, face: CubeFace | null) => {
    clearLeaveGrace();
    if (href && face) {
      setHovered({ href, face, source: 'cube' });
      setFocusedFace(face);
    } else {
      setHovered(cur => (cur?.source === 'cube' ? null : cur));
    }
  }, []);

  const handleManualFaceChange = useCallback((face: CubeFace) => {
    setFocusedFace(face);
  }, []);

  const inspected = hovered ? ENTRY_INDEX.get(hovered.href) ?? null : topSearchMatch;
  const inspectorFace = inspected?.face ?? FACE_BY_ID.get(focusedFace) ?? FACES[0];
  const inspectorMeta = WCA_FACE_META[inspectorFace.id];

  return (
    <div className="dev-net">
      <div className="dev-net-wrap">
        <header>
          <DevTopbar home />
        </header>

        <main className="dev-net-grid" aria-label={t('魔方展开图开发导航', 'Unfolded cube developer navigation')}>
          {/* Corner (1,1): Title & instant search */}
          <div className="dev-net-corner-title">
            <div className="dev-net-heading">
              <h1 className="dev-net-title"><span>/</span>dev</h1>
              <span className="dev-net-count">{ENTRY_INDEX.size} {t('个入口', 'entries')}</span>
            </div>
            <div className="dev-net-search" ref={searchHostRef}>
              <SearchInput
                withSearchIcon
                value={query}
                onChange={setQuery}
                placeholder={canHover ? t('搜索入口（按 /）', 'Search entries (press /)') : t('搜索入口', 'Search entries')}
                ariaLabel={t('搜索开发入口', 'Search developer entries')}
                className="dev-search-field"
                onKeyDown={event => {
                  if (event.key === 'Escape' && query) {
                    event.preventDefault();
                    setQuery('');
                  }
                }}
              />
            </div>
            {matchingHrefs && matchingHrefs.size === 0 && (
              <p className="dev-net-empty-note">{t('没有匹配项，按 Esc 清空', 'No matches — press Esc to clear')}</p>
            )}
          </div>

          {/* Corner (1,3-4): Live synced 3D mini speedcube + entry inspector */}
          <div
            className="dev-net-inspector"
            style={{ '--face-color': inspectorMeta.cssVar } as CSSProperties}
          >
            <div className="dev-net-mini-cube">
              <DevSpeedCube
                faces={FACES}
                targetFace={cubeFace}
                guideSignal={guideSignal}
                activeHref={hovered?.href ?? topSearchMatch?.entry.href ?? null}
                matchingHrefs={matchingHrefs}
                twistSignal={twistSignal}
                ariaLabel={t('与展开图同步的三维魔方预览', '3D cube synchronized with the unfolded net')}
                onHoverEntry={handleCubeHover}
                onSelectEntry={href => router.push(href)}
                onManualFaceChange={handleManualFaceChange}
              />
            </div>
            <div className="dev-net-inspector-copy">
              <div className="dev-net-inspector-top">
                <span className="dev-net-inspector-face">
                  <span className="dev-wca-pip" aria-hidden="true" />
                  <span className="dev-wca-code">{inspectorMeta.code}</span>
                  <span>{tr(inspectorFace.name)}</span>
                </span>
                <button
                  type="button"
                  className="dev-twist-btn"
                  onClick={() => setTwistSignal(n => n + 1)}
                  aria-label={t('演示魔方转动', 'Animate cube layer turns')}
                  title={t('演示魔方转动', 'Animate cube layer turns')}
                >
                  <RotateCw size={14} aria-hidden="true" />
                </button>
              </div>
              {inspected ? (
                <>
                  <h2 className="dev-net-inspector-title">{tr(inspected.entry.name)}</h2>
                  <p className="dev-net-inspector-desc">{tr(inspected.entry.description)}</p>
                  <span className="dev-net-inspector-slug">
                    {inspected.entry.href}
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </span>
                </>
              ) : (
                <>
                  <h2 className="dev-net-inspector-title">{tr(inspectorFace.name)}</h2>
                  <p className="dev-net-inspector-desc">
                    {canHover
                      ? t('悬停在色块上查看说明，点击打开页面。', 'Hover over a tile for details or click to open it.')
                      : t('轻触色块打开页面。', 'Tap a tile to open it.')}
                  </p>
                  <span className="dev-net-inspector-slug">WCA, U / L F R B / D</span>
                </>
              )}
            </div>
          </div>

          {/* The 6 unfolded 3x3 cube faces in authentic WCA cross positions */}
          {NET_ORDER.map(faceId => {
            const face = FACE_BY_ID.get(faceId);
            if (!face) return null;
            const meta = WCA_FACE_META[faceId];
            const stickers = STICKER_MAPS.get(faceId)!;
            const isFaceFocused = focusedFace === faceId;
            return (
              <section
                key={faceId}
                className="dev-net-face"
                data-net-face={faceId}
                data-focused={isFaceFocused || undefined}
                style={{ '--face-color': meta.cssVar } as CSSProperties}
                aria-labelledby={`dev-net-face-${faceId}`}
                onMouseEnter={() => enterNetFace(faceId)}
              >
                <div className="dev-net-stickers">
                  {Array.from({ length: 9 }, (_, cell) => {
                    if (cell === 4) {
                      return (
                        <div key={cell} className="dev-net-center">
                          <span className="dev-net-center-code" aria-hidden="true">{meta.code}</span>
                          <face.icon className="dev-net-center-icon" size={18} strokeWidth={1.6} aria-hidden="true" />
                          <h2 id={`dev-net-face-${faceId}`}>{tr(face.name)}</h2>
                        </div>
                      );
                    }
                    const entry = stickers.get(cell);
                    if (!entry) {
                      return <span key={cell} className="dev-net-blank" aria-hidden="true" />;
                    }
                    const isMatched = matchingHrefs ? matchingHrefs.has(entry.href) : true;
                    const isActive = hovered?.href === entry.href;
                    return (
                      <Link
                        key={cell}
                        href={entry.href}
                        prefetch={false}
                        className="dev-net-tile"
                        data-active={isActive || undefined}
                        data-dim={matchingHrefs && !isMatched ? 'true' : undefined}
                        data-match={matchingHrefs && isMatched ? 'true' : undefined}
                        onMouseEnter={() => enterNetTile(entry.href, faceId)}
                        onMouseLeave={() => leaveNetTile(entry.href)}
                        onFocus={() => enterNetTile(entry.href, faceId)}
                        onBlur={() => leaveNetTile(entry.href)}
                      >
                        <span className="dev-net-tile-pip" aria-hidden="true" />
                        <span className="dev-net-tile-name">{tr(entry.name)}</span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {/* Corner (3,1): Minimal WCA blueprint note */}
          <div className="dev-net-corner-note" aria-hidden="true">
            <div className="dev-net-palette-row">
              {NET_ORDER.map(faceId => (
                <span
                  key={faceId}
                  className="dev-net-palette-chip"
                  style={{ '--face-color': WCA_FACE_META[faceId].cssVar } as CSSProperties}
                >
                  <span className="dev-wca-pip" />
                  <span>{WCA_FACE_META[faceId].code}</span>
                </span>
              ))}
            </div>
            <p>CUBEROOT / DEV NET</p>
          </div>
        </main>
      </div>
    </div>
  );
}
