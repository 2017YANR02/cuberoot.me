import { tr, type Msg } from '@/i18n/tr';

const methods = {
  local: {
    label: { zh: '随包 React', en: 'Bundled React' },
    detail: { zh: '页面代码装在 App 里，由 WebView 运行。基础计时可离线用，改界面通常要更新 App。', en: 'The WebView runs code shipped with the app. Basic timing works offline. UI changes usually need an app update.' },
  },
  embed: {
    label: { zh: '嵌入网站', en: 'Embedded site' },
    detail: { zh: 'App 用 iframe 在页面内嵌入网站，微信用 web-view 打开网页。工具内容随网站更新，首次加载需要联网。', en: 'Apps embed the site in an iframe. WeChat opens it in a web-view. Tools update with the site and need a connection on first load.' },
  },
  web: {
    label: { zh: '网站页面', en: 'Website' },
    detail: { zh: '浏览器直接打开网址。比如访问 /timer 时，浏览器加载并运行 React 计时器。', en: 'The browser opens a URL directly. At /timer it loads and runs the React timer.' },
  },
  native: {
    label: { zh: '系统原生', en: 'Native UI' },
    detail: { zh: '用系统控件绘制界面，如 iOS 的 UIKit 菜单、Mac 的 AppKit 导航和手表的 SwiftUI 计时器。', en: 'System frameworks draw the interface, such as UIKit menus on iOS, AppKit navigation on Mac and the SwiftUI watch timer.' },
  },
  mini: {
    label: { zh: '小程序组件', en: 'Mini program UI' },
    detail: { zh: '微信或抖音渲染小程序包里的布局。比如抖音词典的界面随包发布，词条从接口获取。', en: 'WeChat or Douyin renders a packaged layout. The Douyin glossary ships its UI and fetches entries from an API.' },
  },
  absent: {
    label: { zh: '无此入口', en: 'No entry' },
    detail: { zh: '当前构建没有对应页面。例如抖音查询版未打包计时页。', en: 'This build has no corresponding page. For example, the Douyin query build omits the timer.' },
  },
};
type Method = keyof typeof methods;
type Cell = Msg & { method: Method; secondary?: Method };
const web: Cell = { method: 'web', ...methods.web.label };
const local: Cell = { method: 'local', ...methods.local.label };
const frame: Cell = { method: 'embed', zh: '网站 iframe', en: 'Site iframe' };
const mini: Cell = { method: 'mini', ...methods.mini.label };
const embedded: Cell = { method: 'embed', zh: '网站 web-view', en: 'Site web-view' };
const absent: Cell = { method: 'absent', ...methods.absent.label };
const columns = {
  nav: { zh: '导航', en: 'Navigation' },
  timer: { zh: '计时', en: 'Timer' },
  tools: { zh: '工具', en: 'Tools' },
  competition: { zh: '赛事', en: 'Competitions' },
  home: { zh: '我的首页', en: 'Account home' },
  details: { zh: '账号子页', en: 'Account details' },
};
type Pages = Record<keyof typeof columns, Cell>;
const installed: Pages = {
  nav: local, timer: local, tools: frame, competition: frame, home: local, details: frame,
};
const platformRows: { name: Msg; host: string; pages: Pages }[] = [
  {
    name: { zh: '网站 / PWA', en: 'Web / PWA' }, host: 'Next.js',
    pages: { nav: web, timer: { method: 'web', zh: '浏览器 React', en: 'Client React' }, tools: web, competition: web, home: web, details: web },
  },
  {
    name: { zh: 'iOS / iPadOS', en: 'iOS / iPadOS' }, host: 'Capacitor / WKWebView',
    pages: { ...installed, nav: { method: 'native', secondary: 'local', zh: 'UIKit 或 React', en: 'UIKit or React' },
      timer: { method: 'local', secondary: 'native', zh: '随包 React，部分 UIKit 控件', en: 'Bundled React with UIKit controls' } },
  },
  { name: { zh: 'Android', en: 'Android' }, host: 'Capacitor / WebView', pages: installed },
  { name: { zh: '鸿蒙 NEXT', en: 'HarmonyOS NEXT' }, host: 'ArkTS / ArkWeb', pages: installed },
  { name: { zh: 'Windows', en: 'Windows' }, host: 'Tauri / WebView2', pages: installed },
  {
    name: { zh: 'macOS', en: 'macOS' }, host: 'Tauri / WKWebView',
    pages: { ...installed, nav: { method: 'native', secondary: 'local', zh: 'AppKit 或 React', en: 'AppKit or React' } },
  },
  {
    name: { zh: '微信小程序', en: 'WeChat' }, host: 'WXML / WXSS',
    pages: { nav: { method: 'mini', zh: '小程序三栏', en: 'Three tabs' }, timer: embedded, tools: embedded,
      competition: { method: 'embed', zh: '从工具进入网站', en: 'Site via Tools' }, home: mini,
      details: { method: 'mini', secondary: 'embed', zh: '小程序组件或 web-view', en: 'Mini UI or web-view' } },
  },
  {
    name: { zh: '抖音小程序', en: 'Douyin' }, host: 'TTML / TTSS',
    pages: { nav: { method: 'mini', zh: '查询四栏', en: 'Four query tabs' }, timer: absent,
      tools: { method: 'mini', zh: '四个独立查询页', en: 'Four query pages' }, competition: absent, home: absent, details: absent },
  },
  {
    name: { zh: 'Apple Watch', en: 'Apple Watch' }, host: 'watchOS',
    pages: { nav: { method: 'native', zh: '手表内导航', en: 'Watch navigation' }, timer: { method: 'native', zh: '原生 SwiftUI', en: 'Native SwiftUI' },
      tools: absent, competition: absent, home: absent, details: absent },
  },
];

const notes = [
  {
    title: { zh: '计时与设备', en: 'Timer and devices' },
    text: {
      zh: '网站在浏览器加载 /timer。五端 App 从安装包加载 app-ui 和 timer-ui，基础计时可离线使用，成绩同步和线上对战需要联网。蓝牙由宿主接入，iOS 的计时菜单和手动录入可用 UIKit。手表有独立计时界面，通过 WatchConnectivity 与手机同步。',
      en: 'The browser loads /timer. The five apps bundle app-ui and timer-ui for offline timing. Sync and online matches require a connection. Hosts handle Bluetooth. iOS can use UIKit for timer menus and manual entry. The watch has its own timer and syncs via WatchConnectivity.',
    },
  },
  {
    title: { zh: '导航与在线内容', en: 'Navigation and web content' },
    text: {
      zh: '五端 App 共用计时、工具、赛事、我的四栏状态。iOS 和 macOS 可用系统控件呈现导航，macOS 26 以下使用 React。工具加载网站首页和子路由，赛事按参赛情况打开比赛页或比赛中心。我的首页和登录表单随包，资料、安全、会员和消息使用网站页面。',
      en: 'The apps share four tabs. iOS and macOS can present native navigation. Macs before macOS 26 use React. Tools loads the site directory and its routes. Competitions opens a relevant event or the competition hub. Account home and sign-in ship with the app. Profile, security, membership and notifications load from the site.',
    },
  },
  {
    title: { zh: '微信小程序', en: 'WeChat mini program' },
    text: {
      zh: '计时、工具和每日训练通过 web-view 打开网站。智能魔方、外接计时器、我的、偏好和会员另有小程序页面。通用网页入口按 web-routes 白名单跳转。',
      en: 'Timer, Tools and daily training use web-view. Smart cubes, external timers, account home, preferences and membership have dedicated mini program pages. The general web viewer follows the web-routes allowlist.',
    },
  },
  {
    title: { zh: '抖音小程序', en: 'Douyin mini program' },
    text: {
      zh: '当前构建只打包公式库、选手、纪录和词典四个小程序页面。页面布局随包，查询数据来自公开接口。源码中的其他计时和工具分支未列入这份构建清单。',
      en: 'The build includes only the algorithm library, competitors, records and glossary. Layouts ship in the mini program and public endpoints supply data. The other timer and tools branches are outside this build manifest.',
    },
  },
];

export default function PlatformPages() {
  const keys = Object.keys(columns) as (keyof Pages)[];
  return (
    <>
      <p className="arch-sec-lede">
        {tr({
          zh: 'WebView 是 App 内运行网页的容器。颜色表示页面实现，双色表示同一栏涉及两种方式。表格依据源码和构建清单，未标注商店上线状态。',
          en: 'A WebView displays web content inside an app. Each color identifies an implementation. Two colors indicate two approaches. The table reflects source and build manifests, independent of store availability.',
        })}
      </p>
      <dl className="arch-methods">
        {Object.entries(methods).map(([method, { label, detail }]) => (
          <div key={method}>
            <dt data-method={method}>{tr(label)}</dt>
            <dd>{tr(detail)}</dd>
          </div>
        ))}
      </dl>
      <div className="arch-table-wrap arch-platforms" tabIndex={0} role="region" aria-labelledby="platforms-title">
        <table className="arch-table" aria-labelledby="platforms-title">
          <thead>
            <tr>
              <th scope="col">{tr({ zh: '平台与宿主', en: 'Platform and host' })}</th>
              {keys.map(key => <th scope="col" key={key}>{tr(columns[key])}</th>)}
            </tr>
          </thead>
          <tbody>
            {platformRows.map(({ name, host, pages }) => (
              <tr key={name.en}>
                <th scope="row">{tr(name)}<small>{host}</small></th>
                {keys.map(key => <td key={key} data-method={pages[key].method} data-secondary={pages[key].secondary}>{tr(pages[key])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className="arch-platform-heading">{tr({ zh: '改进建议', en: 'Suggested improvements' })}</h3>
      <ol className="arch-platform-ideas">
        <li>{tr({ zh: '先保住计时成绩。重点检查微信计时页断网、切后台再返回时，未同步成绩能否恢复。', en: 'Protect solves first. Check whether the WeChat timer recovers unsynced solves after losing connectivity or returning from the background.' })}</li>
        <li>{tr({ zh: '让工具页更容易恢复。网络中断后重试时，保留上次打开的工具、搜索词和滚动位置。', en: 'Restore the last tool, search query and scroll position when retrying after a connection failure.' })}</li>
        <li>{tr({ zh: '优先复用已有页面。先测量常用工具的打开速度，再决定哪些资源值得随包提供，避免五端各做一套。', en: 'Reuse existing pages. Measure load times for popular tools before deciding which assets to bundle across the five apps.' })}</li>
      </ol>
      <h3 className="arch-platform-heading">{tr({ zh: '各端实现细节', en: 'Implementation details' })}</h3>
      <dl className="arch-platform-notes">
        {notes.map(({ title, text }) => (
          <div key={title.en}><dt>{tr(title)}</dt><dd>{tr(text)}</dd></div>
        ))}
      </dl>
    </>
  );
}
