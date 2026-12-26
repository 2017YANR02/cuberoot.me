'use client';

import { useId, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, ChartColumn, ChevronRight, Globe, Library, Link2, ScanEye, Timer, Users, Box, Shuffle, Minus, Plus, LockKeyhole, Film, Bookmark, Medal, NotebookPen, Trophy, Camera } from '@app-foundation/icons/lucide';
import { ASSISTANT_FEATURE_LINKS, BATCH_CUBE_SIZES, BATCH_SCRAMBLE_MAX, batchScrambleHref, batchScramblePreset, isAssistantSourceHref, type AssistantAnswer } from '@cuberoot/shared/site-assistant';
import { assistantEntryAccess } from '@/lib/assistant-entry';
import { competitionViewQuery } from '@/lib/competition-scope';
import { nextQuery, useAuthUser } from '@/lib/auth-store';
import { CompactSelect } from './CompactSelect';
import { tr, useLang } from '@/i18n/tr';
import { sendAssistantEvent } from '@/lib/site-assistant-request';
import AppLink from './AppLink';
import MoreToggle, { MoreTogglePanel } from './MoreToggle';
import { Tooltip } from './Tooltip';

type Destination = NonNullable<AssistantAnswer['actions']>[number];

// Only lift catalog links out of the answer. Keep factual citations, Markdown
// and the original answer used for history, clipboard and delivery receipts intact.
export function separateDestinations(result: AssistantAnswer) {
  if (!result.actions?.length || result.clarificationOptions?.length || result.artifacts?.length || result.trip) return;
  // Keep the original source and position in history. Lift the final lesson
  // citation into one primary action without duplicating the course link.
  const lesson=result.actions.find(action=>action.id==='my-next-lesson');
  if(lesson && result.answer.endsWith(' [[my-next-lesson]]') &&
    result.sources.some(s=>s.id===lesson.id && s.read && s.href===lesson.href && s.href.startsWith('/platform/courses/'))) {
    return {result:{...result,answer:result.answer.slice(0,-' [[my-next-lesson]]'.length)},descriptions:new Map<string,string>()};
  }
  const targets = new Set(result.actions.filter(a => isAssistantSourceHref(a.href)).map(a => a.href));
  const links = result.sources.filter(s => targets.has(s.href) && (!s.read || result.navigation) && !s.statistics && !s.id.startsWith('photo:'));
  if (!links.length) return;
  const descriptions = new Map<string, string>();
  const lines = result.answer.trimEnd().split('\n');
  const lifted = new Set<string>();
  // A navigation reply can be a numbered list, including solver-specific hints.
  while (lines.length) {
    const row = /^(?:\d+\. )?\[\[([^\]]+)\]\](?: — (.+))?$/.exec(lines.at(-1)!);
    const source = row && links.find(s => s.id === row[1]);
    if (!row || !source || (row[2] && result.navigation !== 'choose')) break;
    if (row[2]) descriptions.set(source.href, row[2]);
    lifted.add(source.id);
    lines.pop();
  }
  // Some guides append several catalog links after the final sentence.
  const answer = lines.join('\n').trimEnd().replace(/([。！？.!?])((?: +\[\[[^\]\n]+\]\])+)$/, (suffix, punctuation, markers: string) => {
    const ids = Array.from(markers.matchAll(/\[\[([^\]]+)\]\]/g), match => match[1]);
    if (!ids.every(id => links.some(link => link.id === id))) return suffix;
    ids.forEach(id => lifted.add(id));
    return punctuation;
  });
  // No explicit marker: prevent the automatic one-source fallback from
  // turning the destination back into an inline citation.
  if (!lifted.size && result.sources.length === 1 && !answer.includes('[[')) lifted.add(links[0].id);
  if (!lifted.size || answer.includes('```') || answer.includes('~~~')) return;
  const sources = result.sources.filter(s => !lifted.has(s.id) || answer.includes(`[[${s.id}]]`));
  return { result: { ...result, answer, sources }, descriptions };
}

function destinationInfo(href: string) {
  if (!href.startsWith('/')) return { Icon: Globe, detail: new URL(href).hostname };
  const path = href.split(/[?#]/, 1)[0].replace(/^\/(?:zh|en)(?=\/)/, '');
  if (/^\/alg\/[^/]+\/[^/]+\/select$/.test(path)) return { Icon: Shuffle, detail: tr({zh:'选择案例，分组练习手顺',en:'Choose cases and practise the moves'}) };
  if (path==='/tutorial/f2l') return { Icon: BookOpen, detail:tr({zh:'学习角棱配对和入槽',en:'Learn to pair and insert corners and edges'}) };
  if (path==='/tutorial/lbl') return { Icon: BookOpen, detail:tr({zh:'跟着分步教学练习复原',en:'Follow the layer-by-layer lessons'}) };
  if (path==='/cross_trainer' || path==='/alg/3x3/cross') return { Icon: Box, detail:tr({zh:'观察棱块，规划十字解法',en:'Inspect the edges and plan your cross'}) };
  if (/^\/recognize\/[^/]+\/guide\/?$/.test(path)) return { Icon: BookOpen, detail: tr({zh:'学习观察顺序',en:'Learn what to look for'}) };
  if (path.startsWith('/recognize/')) return { Icon: ScanEye, verb: tr({zh:'开始',en:'Start'}), detail: tr({zh:'练习区分相似情况',en:'Practise telling similar cases apart'}) };
  if (/^\/alg\/3x3\/(?:oll|pll)\/?$/.test(path)) return { Icon: Library, detail: tr({zh:'对照图形和手顺',en:'Compare cases and algorithms'}) };
  if (href === '/timer?players=net') return { Icon: Globe, detail: tr({zh:'各用一台设备，联网对战',en:'Play online on separate devices'}) };
  if (/^\/timer\?players=[234]$/.test(href)) return { Icon: Users, detail: tr({zh:'共用一台设备，在同一屏幕计时',en:'Share one device and time on the same screen'}) };
  if (path === '/sim') return { Icon: Box, detail: tr({zh:'在屏幕上自由转动',en:'Turn the puzzle on screen'}) };
  if (path === '/scramble/solver') return { Icon: Box, detail: tr({zh:'按实物填色，查看还原步骤',en:'Enter sticker colors to see the solution'}) };
  if (path === '/scramble/gen') return { Icon: Shuffle, detail: '' };
  if (href.startsWith('/account?next=')) return { Icon: LockKeyhole, detail: '' };
  if (path === '/notifications') return { Icon: NotebookPen, detail: tr({zh:'查看收到的通知',en:'View your notifications'}) };
  if (path === '/forum/mine') return { Icon: NotebookPen, detail: tr({zh:'查看自己发布的帖子',en:'Find your published posts'}) };
  if (path === '/platform/account/notes') return { Icon: NotebookPen, detail: tr({zh:'按课时回看笔记',en:'Review notes by lesson'}) };
  if (path === '/platform/account/badges') return { Icon: Medal, detail: tr({zh:'查看已获得的学习徽章',en:'See the badges you have earned'}) };
  if (path === '/platform/account/favorites') return { Icon: Bookmark, detail: tr({zh:'回到收藏的课程',en:'Revisit your saved courses'}) };
  if (path === '/platform/account/courses') return { Icon: BookOpen, detail: tr({zh:'从已加入的课程中选择课时',en:'Choose a lesson from your courses'}) };
  if (path === '/platform/courses') return { Icon: Library, detail: tr({zh:'按兴趣选择新课程',en:'Find a new course to start'}) };
  if (path === '/platform/progress') return { Icon: ChartColumn, detail: tr({zh:'查看课程完成情况',en:'Check course completion'}) };
  if (path.startsWith('/platform/')) return { Icon: BookOpen, detail: '' };
  if (path.startsWith('/tutorial/')) return { Icon: BookOpen, detail: '' };
  if (href === '/recon?favorites=true') return { Icon: Bookmark, detail: tr({zh:'回看你收藏的还原过程',en:'Revisit solves you saved'}) };
  if (path === '/recon') return { Icon: Film, detail: tr({zh:'浏览公开的还原步骤和手法',en:'Explore published solves and finger tricks'}) };
  if (href === '/frame-count?mode=detector') return { Icon: ScanEye, detail: tr({zh:'从已有视频识别转动步骤',en:'Detect moves in an existing video'}) };
  if (href === '/frame-count?mode=record') return { Icon: Camera, detail: tr({zh:'用摄像头录制一次还原',en:'Record a solve with your camera'}) };
  if (path === '/frame-count') return { Icon: Film, detail: tr({zh:'标记起止帧，计算还原用时',en:'Mark the first and last frames to time a solve'}) };
  if (href.split('&',1)[0] === '/wca/comp?view=globe') return { Icon: Globe, detail: tr({zh:'在地球仪上浏览比赛地点',en:'Explore competition locations on the globe'}) };
  if (href === '/wca/results?tab=medals') return { Icon: Trophy, detail: tr({zh:'按奖牌数量查看排名',en:'Explore the medal standings'}) };
  if (path.startsWith('/wca/persons/') && href.endsWith('?tab=milestones')) return { Icon: Trophy, detail: '' };
  if (path === '/timer') return { Icon: Timer, verb: tr({zh:'打开',en:'Open'}), detail: tr({zh:'计时练习',en:'Timed practice'}) };
  if (path.startsWith('/wca/comp')) return { Icon: CalendarDays, detail: tr({zh:'赛事信息',en:'Competition details'}) };
  if (path.startsWith('/wca/')) return { Icon: ChartColumn, detail: tr({zh:'WCA 数据',en:'WCA data'}) };
  if (path.startsWith('/alg/')) return { Icon: Library, detail: tr({zh:'公式库',en:'Algorithms'}) };
  return { Icon: Link2, detail: '' };
}

// Solver documents require their own COOP/COEP headers; soft navigation cannot apply them.
function openSolverDocument(event: MouseEvent<HTMLAnchorElement>) {
  if (/^\/(?:(?:zh|en)\/)?scramble\/solver\/?$/.test(event.currentTarget.pathname) && event.button===0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    window.location.assign(event.currentTarget.href);
  }
}

type LinkProps = {
  item: Destination;
  kind: 'action' | 'source';
  layout: 'pill' | 'compact' | 'row' | 'inline' | 'citation' | 'practice';
  requestId?: string;
  description?: string;
  children?: ReactNode;
};

export function AssistantDestination({ item, kind, layout, requestId, description, children }: LinkProps) {
  const lang = useLang();
  const user = useAuthUser();
  const {id, title} = item;
  if (!isAssistantSourceHref(item.href)) return <>{children}</>;
  const inline = layout === 'citation' || layout === 'inline';
  const access = assistantEntryAccess(item.href, user);
  if (access === 'restricted') {
    const reason = tr({zh:'当前账号没有访问权限，请联系管理员。',en:'Your account does not have access. Contact an administrator.'});
    if (inline) return <span title={reason}>{children ?? title}</span>;
    return <div className="assistant-destination is-row">
      <span className="assistant-destination-icon"><LockKeyhole size={17} aria-hidden="true"/></span>
      <span className="assistant-destination-copy">{title}<small>{reason}</small></span>
    </div>;
  }
  const login = access === 'login';
  const href = login ? '/account' + nextQuery((lang === 'zh' ? '/zh' : '') + item.href) : item.href;
  if (login && !inline) layout = 'row';
  const external = !href.startsWith('/');
  const practice = id.startsWith('replay:practice:');
  const newTab = external || (kind === 'action' && (practice || id.startsWith('train:case:')));
  const { Icon, detail, verb } = destinationInfo(item.href);
  const hint = login ? tr({zh:'登录后查看',en:'Sign in to view'}) : description || detail;
  const pill = layout === 'pill';
  const compact = layout === 'compact';
  const Arrow = external ? ArrowUpRight : pill ? ArrowRight : ChevronRight;
  const label = pill && verb && !practice && !/^(?:开始|打开|练习|进入|start\b|open\b|practi[cs]e\b)/i.test(title)
    ? `${verb} ${title}` : title;
  const article = /^wca:regulations:(\d+|[A-Z])$/.exec(id)?.[1];
  const citation = article ? tr({zh:`WCA 规则第 ${article} 条`,en:`WCA Article ${article}`}) : title;
  const tip = login ? hint : external ? tr({zh:`在新标签页打开 ${detail}`,en:`Open ${detail} in a new tab`})
    : newTab ? tr({zh:`在新标签页打开 ${title}`,en:`Open ${title} in a new tab`})
    : tr({zh:`前往${title}`,en:`Go to ${title}`});
  const className = layout === 'practice' ? 'site-assistant-action'
    : inline ? (layout === 'citation' ? 'site-assistant-citation' : 'site-assistant-inline-link')
    : `assistant-destination is-${layout}`;
  return <Tooltip content={tip}>{props => <AppLink {...props} href={href} className={className} prefetch={false}
    {...(newTab ? {target:'_blank', rel:'noopener noreferrer'} : {})}
    aria-label={layout === 'citation' ? tr({zh:`来源：${title}`,en:`Source: ${title}`}) : undefined}
    onClick={event => {
      if (requestId) void sendAssistantEvent(requestId, {type:'click', kind, id}).catch(()=>{});
      if (!newTab) openSolverDocument(event);
    }}>
    {inline ? <>{children ?? <span>{citation}</span>}{external && <ArrowUpRight size={13} aria-hidden="true"/>}</>
      : layout === 'practice' ? title : <>
        <span className="assistant-destination-icon"><Icon size={17} aria-hidden="true"/></span>
        <span className="assistant-destination-copy">{label}
          {!pill && !compact && hint && hint !== title && <small>{hint}</small>}
        </span>
        {!compact && <Arrow size={17} className="assistant-destination-arrow" aria-hidden="true"/>}
      </>}
  </AppLink>}</Tooltip>;
}

// Only offer sign-in for personal views. Browsing the course catalog and
// locally stored practice progress does not require an account.
const personalPages = [
  {href:'/platform/account/notes', zh:'我的课程笔记', en:'My course notes', match:/课程笔记|我的笔记|my (?:course )?notes/i},
  {href:'/platform/account/favorites', zh:'我收藏的课程', en:'Saved courses', match:/我(?:的)?(?:收藏的课程|课程收藏)|my (?:favorite|saved) courses/i},
  {href:'/platform/account/courses', zh:'我的课程', en:'My courses', match:/我的课程|已加入的课程|my courses/i},
  {href:'/platform/account/badges', zh:'我的学习徽章', en:'My badges', match:/我的(?:学习)?徽章|my badges/i},
  {href:'/platform/progress', zh:'课程学习进度', en:'Course progress', match:/课程(?:学习)?进度|(?:接着|继续)(?:看|学|上).{0,10}课|my course progress|(?:resume|continue) my (?:last )?(?:lesson|course)/i},
  {href:'/recon?favorites=true', zh:'收藏的复盘', en:'Saved reconstructions', match:/收藏(?:过)?的复盘|my (?:saved|favorite) reconstructions/i},
  {href:'/notifications', zh:'我的消息', en:'My notifications', match:/我的(?:消息|通知)|my notifications/i},
  {href:'/forum/mine', zh:'我的帖子', en:'My posts', match:/我的帖子|my posts/i},
];

// This shortcut is independent of the existing "sign in and send" flow.
// It never submits the text or includes it in the return URL.
export function AssistantGuestDestination({draft}:{draft:string}) {
  const q=draft.trim();
  if(q.length>64 || /不想|不要|别|为什么|分享给|怎么写|why|don't|do not|https?:/i.test(q))return null;
  const page=personalPages.find(p=>p.match.test(q));
  if(!page)return null;
  return <AssistantDestinations actions={[{id:'guest:'+page.href, title:tr({zh:page.zh,en:page.en}),href:page.href}]}/>;
}

function BatchDestination({item, preset, requestId}: {
  item: Destination; preset: {size:number; count:number}; requestId?:string;
}) {
  const [size,setSize]=useState(preset.size);
  const [draft,setDraft]=useState(String(preset.count));
  const count=Number(draft);
  const href=/^[1-9]\d{0,3}$/.test(draft) && batchScrambleHref(size,count);
  const order=(value:number)=>tr({zh:'零一二三四五六七'[value]+'阶',en:`${value}×${value}`});
  const change=(delta:number)=>setDraft(String(Math.min(BATCH_SCRAMBLE_MAX,Math.max(1,(count || preset.count)+delta))));
  const title=tr({zh:`生成 ${count} 条${order(size)}打乱`,en:count===1 ? `Generate a ${order(size)} scramble` : `Generate ${count} ${order(size)} scrambles`});
  return <div className="assistant-batch">
    <div className="assistant-batch-settings">
      <CompactSelect<number> popupClassName="site-assistant-menu" showArrow ariaLabel={tr({zh:'打乱项目',en:'Scramble event'})} value={size}
        label={order(size)} onChange={setSize} keyboardListNavigation
        items={BATCH_CUBE_SIZES.map(value=>({value,label:order(value)}))}/>
      <div className="assistant-batch-count">
        <button className="assistant-batch-adjust" type="button" aria-label={tr({zh:'减少一条',en:'One fewer scramble'})} disabled={count<=1} onClick={()=>change(-1)}><Minus size={16}/></button>
        <input className="assistant-batch-input" inputMode="numeric" aria-label={tr({zh:'打乱数量',en:'Scramble count'})} value={draft}
          onFocus={e=>e.currentTarget.select()} onChange={e=>setDraft(e.target.value)}
          aria-invalid={!href} onKeyDown={e=>{if(e.key==='Escape')setDraft(String(preset.count));}}/>
        <button className="assistant-batch-adjust" type="button" aria-label={tr({zh:'增加一条',en:'One more scramble'})} disabled={count>=BATCH_SCRAMBLE_MAX} onClick={()=>change(1)}><Plus size={16}/></button>
      </div>
    </div>
    {href ? <AssistantDestination item={{...item,href,title}} layout="pill" kind="action" requestId={requestId}/>
      : <span role="status">{tr({zh:`请输入 1 到 ${BATCH_SCRAMBLE_MAX} 之间的整数`,en:`Enter a whole number from 1 to ${BATCH_SCRAMBLE_MAX}`})}</span>}
  </div>;
}

// Chapter links come from the same published catalog as the navigation resolver.
function TutorialDestination({item,requestId}:{item:Destination;requestId?:string}) {
  const [href,setHref]=useState(item.href);
  const root=item.href.split('?')[0];
  const chapters=ASSISTANT_FEATURE_LINKS.filter(([url])=>url.startsWith(root+'?step=lesson-'));
  const items=chapters.map(([url,zh,en],index)=>({
    value:index===0 && item.href===root ? root : url,
    label:tr({zh:zh.replace(/^(?:层先法|F2L教程)/,''),en:en.replace(/^(?:LBL|F2L) lesson /,'')}),
  }));
  if(root==='/tutorial/lbl')items.push({value:'/tutorial/lbl?view=walkthrough',label:tr({zh:'完整演示',en:'Full walkthrough'})});
  const current=items.find(option=>option.value===href);
  if(!current)return <AssistantDestination item={item} kind="action" layout="pill" requestId={requestId}/>;
  const title=root==='/tutorial/lbl' ? tr({zh:'层先法',en:'LBL'}) : 'F2L';
  return <div className="assistant-tutorial">
    <span>{title}</span>
    <CompactSelect<string> popupClassName="site-assistant-menu" showArrow keyboardListNavigation
      ariaLabel={tr({zh:'选择教程章节',en:'Choose a chapter'})} label={current.label} value={href} items={items} onChange={setHref}/>
    <AssistantDestination item={{...item,href,title:tr({zh:'进入章节',en:'Open chapter'})}}
      kind="action" layout="pill" requestId={requestId}/>
  </div>;
}

// Supplement verified results only. The table heading already opens the profile.
export function AssistantDataLinks({result}:{result:AssistantAnswer}) {
  if(result.sources.length!==1 || result.navigation || result.actions?.length || result.clarificationOptions?.length)return null;
  const [source]=result.sources;
  if(!source.read || !source.statistics || !isAssistantSourceHref(source.href))return null;
  const count=source.statistics.competitionCount;
  const scope=count && competitionViewQuery(count);
  const profile=/^\/wca\/persons\/\d{4}[A-Z]{4}\d{2}$/.test(source.href) &&
    result.artifacts?.some(a=>a.kind==='table' && a.titleHref===source.href && a.rows.length);
  const links=count && Number.isSafeInteger(count.total) && count.total>=0 ? [
    {href:'/wca/comp?view=list'+scope,title:scope ? tr({zh:'比赛列表',en:'Competition list'}) : tr({zh:'全部比赛列表',en:'All competitions'})},
    {href:'/wca/comp?view=globe'+scope,title:tr({zh:'比赛地图',en:'Competition globe'})},
  ] : profile ? [
    {href:source.href+'?tab=events',title:tr({zh:'项目统计',en:'Event stats'})},
    {href:source.href+'?tab=milestones',title:tr({zh:'里程碑',en:'Milestones'})},
  ] : [];
  return links.length ? <nav className="assistant-data-links" aria-label={tr({zh:'相关数据',en:'Related data'})}>
    {links.map(item=><AssistantDestination key={item.href} item={{...item,id:'nav:'+item.href}} layout="compact" kind="action"/>)}
  </nav> : null;
}

export function AssistantDestinations({ actions, requestId, descriptions, linksOnly }: {
  actions: Destination[]; requestId?: string; linksOnly?: boolean; descriptions?: Map<string,string>;
}) {
  const [expanded, setExpanded] = useState(false);
  const panel = useId();
  const extraLinks = useRef<HTMLDivElement>(null);
  const teaching = !linksOnly && actions.some(a=>a.id.startsWith('coach:') || a.id.startsWith('page:lbl:'));
  const link = (item: Destination) => {
    if(teaching) {
      const reference=/^\/alg\/[^/]+\/[^/]+$/.test(item.href) && item.href!=='/alg/3x3/cross';
      return <AssistantDestination key={item.id} item={item} kind="action" requestId={requestId}
        description={descriptions?.get(item.href)} layout={reference?'compact':'row'}/>;
    }
    if(!linksOnly && actions.length===1 && /^\/tutorial\/(?:lbl|f2l)(?:\?step=lesson-\d+)?$/.test(item.href))
      return <TutorialDestination key={item.href} item={item} requestId={requestId}/>;
    const preset = !linksOnly && actions.length === 1 && batchScramblePreset(item.href);
    if (preset) return <BatchDestination key={item.href} item={item} preset={preset} requestId={requestId}/>;
    const personal = personalPages.some(page => page.href === item.href);
    const row = item.id !== 'my-next-lesson' && (actions.length > 1 || personal ||
      (!linksOnly && /^(?:\/timer\?players=|\/frame-count|\/recon(?:$|\?)|\/platform\/courses|\/wca\/)/.test(item.href)));
    return <AssistantDestination key={item.id} item={item} kind="action"
      requestId={requestId} description={descriptions?.get(item.href)} layout={row ? 'row' : 'pill'}/>;
  };
  const extra = actions.length - 2;
  return <nav className="site-assistant-navigation" data-coaching={teaching || undefined}
    aria-label={teaching ? tr({zh:'配套练习与教程',en:'Practice and lessons'}) : tr({zh:'相关入口',en:'Related destinations'})}>
    {actions.slice(0,2).map(link)}
    {extra > 0 && <>
      <MoreTogglePanel ref={extraLinks} id={panel} expanded={expanded}>{actions.slice(2).map(link)}</MoreTogglePanel>
      <MoreToggle expanded={expanded} aria-controls={panel} onClick={event=>{
        setExpanded(!expanded);
        // The newly revealed links precede the control in tab order.
        if (!expanded && event.detail === 0) requestAnimationFrame(()=>extraLinks.current?.querySelector('a')?.focus());
      }}>
        {expanded ? tr({zh:'收起入口',en:'Show fewer links'}) : tr({zh:`更多入口（${extra}）`,en:`More links (${extra})`})}
      </MoreToggle>
    </>}
  </nav>;
}
