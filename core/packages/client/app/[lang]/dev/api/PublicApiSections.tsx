'use client';

import { ArrowRight, Copy } from '@app-foundation/icons/lucide';
import Link from '@/components/AppLink';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import {
  buildPublicCurl,
  PUBLIC_API_BASE,
  PUBLIC_ENDPOINTS,
  PUBLIC_STARTER_PATHS,
  PUBLIC_TOPICS,
  type PublicCache,
  type PublicEndpoint,
  type PublicFormat,
} from './public-catalog';

export type PublicCatalogEntry = PublicEndpoint & { name: string; category: string };

export const PUBLIC_CATALOG_ENTRIES: PublicCatalogEntry[] = PUBLIC_ENDPOINTS.map(endpoint => ({
  ...endpoint,
  name: `${endpoint.m} ${endpoint.p}`,
  category: endpoint.d,
}));

const PUBLIC_STARTER_ENTRIES = PUBLIC_STARTER_PATHS.flatMap(path => {
  const hit = PUBLIC_CATALOG_ENTRIES.find(entry => entry.p === path);
  return hit ? [hit] : [];
});

const QUICK_START_CURL = `curl 'https://${PUBLIC_API_BASE}/v1/alg/sets'`;
const QUICK_START_SVG_URL = `https://${PUBLIC_API_BASE}/v1/visualcube.svg?pzl=3&view=plan&case=R%20U%20R'%20U'%20R'%20F%20R2%20U'%20R'%20U'%20R%20U%20R'%20F'&size=180`;
const CUBEROOT_JS_SNIPPET = `<script type="module" src="./cuberoot-js/element.js"></script>
<cuberoot-player setup-alg="R U F2" alg="F2 U' R'"></cuberoot-player>`;

const CACHE_LABEL: Record<PublicCache, { zh: string; en: string }> = {
  validate: { zh: '核对版本', en: 'Revalidate' },
  cdn: { zh: 'CDN 可缓存', en: 'CDN cacheable' },
  short: { zh: '短缓存', en: 'Short cache' },
  'no-store': { zh: '实时响应', en: 'No cache' },
};

const CACHE_NOTE: Record<PublicCache, { zh: string; en: string }> = {
  validate: {
    zh: '服务端核对内容版本，支持 If-None-Match 条件请求返回 304。',
    en: 'Revalidates committed versions on each request and returns 304 when If-None-Match matches.',
  },
  cdn: {
    zh: '结果稳定且可被共享缓存复用，适合高并发读取。',
    en: 'Deterministic or daily-updated responses suitable for shared caching.',
  },
  short: {
    zh: '响应附带分钟级 max-age，过期后自动回源刷新。',
    en: 'Served with a short max-age cache lifetime before revalidation.',
  },
  'no-store': {
    zh: '实时计算或随机结果，每次请求直接回源，不缓存。',
    en: 'Computed or sampled on demand and never cached.',
  },
};

const FORMAT_LABEL: Record<PublicFormat, { zh: string; en: string }> = {
  json: { zh: 'JSON', en: 'JSON' },
  svg: { zh: 'SVG 矢量图', en: 'SVG image' },
  sse: { zh: 'SSE 事件流', en: 'Server-Sent Events' },
  ndjson: { zh: 'NDJSON 流', en: 'NDJSON stream' },
};

function CopyableCodeBlock({
  label,
  code,
  copyLabel,
}: {
  label: string;
  code: string;
  copyLabel?: string;
}) {
  const t = useT();
  const { copied, copy, feedback } = useCopy({ persist: 'all' });
  return (
    <div className="api-reference-example">
      <div>
        <span>{label}</span>
        <button type="button" className="api-reference-copy-command" onClick={() => void copy(code)}>
          <Copy size={14} aria-hidden />
          {copyLabel ?? t('复制', 'Copy')}
        </button>
      </div>
      <pre><code>{code}</code></pre>
      {feedback && (
        <p className="api-reference-copy-status" role="status">
          {copied
            ? t('已复制到剪贴板。', 'Copied to clipboard.')
            : t('复制失败，可手动选中复制。', 'Could not copy. Select and copy manually.')}
        </p>
      )}
    </div>
  );
}

export function PhotoLookupGuide() {
  const t = useT();
  return <>
    <h3>{t('上传一张照片', 'Upload one photo')}</h3>
    <p>{t('拍清顶面、正面和右面。将 JPEG、PNG 或 WebP 文件直接作为请求体发送，Content-Type 与文件格式一致。浏览器跨域请求请省略凭据。',
      'Show the top, front and right faces. Send the JPEG, PNG or WebP file as the raw body with its matching Content-Type. Omit credentials for cross-origin requests.')}</p>
    <p>{t('省略 sets 时自动选择适用的公式集。可用英文逗号分隔多个标识。二阶默认先按底面同色识别。底面恰有三格同色时请指定二阶扩展集，与普通二阶集混选会返回 400。',
      'Omit sets to select applicable sets automatically, or pass comma-separated IDs. For 2x2, a solid bottom is tried first. Request extended sets for exactly three matching bottom stickers. Mixing both 2x2 groups returns 400.')}</p>
    <ul>
      <li>2×2 <code>ortega-oll, cll, eg1, eg2, ortega-pbl</code></li>
      <li>{t('二阶扩展', 'Extended 2x2')}&ensp;<code>tcll-plus, tcll-minus, teg2-plus, ls1-ls9</code></li>
      <li>3×3 <code>pll, oll, cmll, coll, ell, zbll, ollcp, 1lll</code></li>
      <li>4×4 <code>oll-parity, pll-parity</code></li>
    </ul>
    <p>{t('使用标准配色。三阶通常要求前两层已复原，CMLL 可保留未复原的中层。四阶仅支持底下三层已复原的 PLL 特殊情况。',
      'Use a standard color scheme. On 3x3, solve the first two layers first. CMLL allows an unsolved M slice. On 4x4, only PLL parity positions with the lower three layers solved are supported.')}</p>
    <h3>{t('读取结果', 'Read the response')}</h3>
    <p>{t('HTTP 200 返回 JSON。先检查 status。ok 表示识别出唯一状态，partial 表示多个可能状态，corners-only 表示仅确定角块。其他状态请重新拍摄。assumptions 列出阶数、配色和复原前提。',
      'HTTP 200 returns JSON. Check status first. ok means one state, partial means multiple possible states, and corners-only means only the corners are known. Retake the photo for other statuses. See assumptions for cube size, color scheme and solve prerequisites.')}</p>
    <p>{t('遍历 results。每项的 set 是公式集，status 为 found 时，match.alg 是含顶层调整的完整公式，match.href 是站内相对路径。missing 表示未匹配，error 表示该组查询失败。没有适用的公式集时数组为空。',
      'Each item in results identifies a set. For status found, match.alg includes AUF and match.href is a site-relative path. missing means no match and error means the lookup failed for that set. The array is empty when no sets apply.')}</p>
    <h3>{t('限制与错误', 'Limits and errors')}</h3>
    <p>{t('每张最多 1 MiB、1600 万像素，单边最多 4096 像素。每个 IP 每分钟最多 10 次。400 表示图片或 sets 无效，413 文件过大，415 格式不支持。遇到 429 按 Retry-After 指定的秒数等待，503 服务繁忙或不可用，504 识别超时。',
      'Maximum 1 MiB, 16 million pixels and 4096 pixels per side. Up to 10 requests per IP per minute. 400 indicates an invalid image or sets, 413 an oversized file and 415 an unsupported format. For 429, wait the number of seconds in Retry-After. 503 indicates a busy or unavailable service and 504 a timeout.')}</p>
  </>;
}

export function PublicApiQuickStart({ open }: { open: (entry: PublicCatalogEntry) => void }) {
  const t = useT();
  return <>
    <p>{t(
      'CubeRoot 开放 API 面向第三方开发者、魔方工具作者和社区机器人。本页收录的所有接口均无需登录或申请密钥，可直接从服务端脚本或外部网页浏览器发起只读请求。',
      'The CubeRoot Public API is built for third-party developers, cubing tools and community bots. Every endpoint listed here requires no sign-in or API key and can be called directly from server code or cross-origin browsers.',
    )}</p>

    <dl className="dev-reference-facts">
      <div>
        <dt>{t('接口根地址', 'Base URL')}</dt>
        <dd><code>https://{PUBLIC_API_BASE}</code></dd>
      </div>
      <div>
        <dt>{t('鉴权方式', 'Authentication')}</dt>
        <dd>{t('无需登录', 'No sign-in required')}</dd>
      </div>
      <div>
        <dt>{t('浏览器跨域', 'Browser CORS')}</dt>
        <dd>{t('已开放（不携带凭据）', 'Open (omit credentials)')}</dd>
      </div>
      <div>
        <dt>{t('公开接口数', 'Public endpoints')}</dt>
        <dd>{PUBLIC_CATALOG_ENTRIES.length}</dd>
      </div>
    </dl>

    <h3>{t('发送第一个请求', 'Make your first request')}</h3>
    <p>{t(
      '获取全站标准公式集列表。外部网页直接用 fetch() 请求时无需附加 Cookie 或自定义认证头。',
      'Fetch the standard algorithm set index. External browser apps can call fetch() directly without credentials or custom auth headers.',
    )}</p>
    <div className="api-reference-examples">
      <CopyableCodeBlock
        label="cURL"
        code={QUICK_START_CURL}
        copyLabel={t('复制命令', 'Copy command')}
      />
      <div className="api-reference-example">
        <div><span>{t('响应示例', 'Example response')}</span></div>
        <pre><code>{JSON.stringify([{ puzzle: '2x2', setSlug: 'cll', count: 40 }, { puzzle: '3x3', setSlug: 'pll', count: 21 }], null, 2)}</code></pre>
      </div>
    </div>

    <h3>{t('直接嵌入魔方矢量图', 'Embed a cube SVG directly')}</h3>
    <p>{t(
      '无需搭建渲染服务，直接把带参数的图片链接放进网页或 Markdown 即可渲染正阶与异形魔方状态图。',
      'Render cubes and WCA non-cube puzzles directly in HTML or Markdown without hosting your own renderer.',
    )}</p>
    <CopyableCodeBlock
      label="SVG URL"
      code={QUICK_START_SVG_URL}
      copyLabel={t('复制链接', 'Copy URL')}
    />

    <h3>{t('精选入口', 'Featured endpoints')}</h3>
    <ul className="api-reference-starters">
      {PUBLIC_STARTER_ENTRIES.map(entry => (
        <li key={entry.name}>
          <button type="button" className="api-reference-open-endpoint" onClick={() => open(entry)}>
            <span>
              <strong>{tr(entry)}</strong>
              <code>{entry.name}</code>
            </span>
            <ArrowRight size={16} aria-hidden />
          </button>
        </li>
      ))}
    </ul>

    <h3>{t('调用约定', 'Conventions')}</h3>
    <ul className="api-reference-notes">
      <li>{t(
        '错误格式：请求出错时返回 JSON 对象 {"error": "..."} 以及对应 HTTP 状态码；触发限流（429）时请遵循响应头 Retry-After。',
        'Error shape: failed requests return JSON {"error": "..."} with a standard HTTP status code. Respect Retry-After when receiving 429.',
      )}</li>
      <li>{t(
        '浏览器跨域：精选公开接口对外部站点返回 Access-Control-Allow-Origin: *，请不要传 credentials: "include" 或站内 Authorization 头。',
        'Cross-origin calls: curated public endpoints respond with Access-Control-Allow-Origin: *. Do not send credentials: "include" or site Authorization headers.',
      )}</li>
      <li>{t(
        '成绩编码：WCA 成绩沿用官方原始整数格式，计时项目单位为厘秒（如 650 表示 6.50 秒），-1 表示 DNF，-2 表示 DNS。',
        'WCA value encoding: timed results use centiseconds (650 equals 6.50s), -1 is DNF, and -2 is DNS.',
      )}</li>
    </ul>

    <h3>{t('嵌入式 3D 魔方回放组件（cuberoot.js）', 'Embeddable 3D puzzle player (cuberoot.js)')}</h3>
    <p>{t(
      '除了 HTTP 接口，如果希望在自己的网页里嵌入与 CubeRoot 模拟器同源的可交互 3D 魔方回放组件（支持 1 到 400 阶正阶、SQ1、魔表及异形魔方），可以直接引入 cuberoot.js Web Component。',
      'Alongside the HTTP API, you can embed CubeRoot’s interactive 3D twisty-puzzle replay component (supporting 1x1 to 400x400 cubes, Square-1, Clock and shape mods) via the cuberoot.js Web Component.',
    )}</p>
    <CopyableCodeBlock
      label="HTML"
      code={CUBEROOT_JS_SNIPPET}
      copyLabel={t('复制片段', 'Copy snippet')}
    />
    <p className="api-reference-inline-links">
      <Link href="/sim">{t('体验魔方模拟器', 'Try the puzzle simulator')}</Link>
      <Link href="/dev/wca-rest-api">{t('对比 WCA REST API', 'Compare with WCA REST API')}</Link>
    </p>
  </>;
}

export function PublicApiDetail({ entry }: { entry: PublicCatalogEntry }) {
  const t = useT();
  const topic = PUBLIC_TOPICS.find(item => item.id === entry.d);
  const format = entry.format ?? 'json';
  const curlCommand = buildPublicCurl(entry);

  return <>
    {entry.descZh && entry.descEn && (
      <p className="api-reference-lead">{tr({ zh: entry.descZh, en: entry.descEn })}</p>
    )}
    <dl className="dev-reference-facts">
      {topic && (
        <div>
          <dt>{t('分类', 'Category')}</dt>
          <dd>{tr(topic)}</dd>
        </div>
      )}
      <div>
        <dt>{t('请求方法', 'Method')}</dt>
        <dd><code className="api-reference-method" data-method={entry.m}>{entry.m}</code></dd>
      </div>
      <div>
        <dt>{t('响应格式', 'Response')}</dt>
        <dd>{tr(FORMAT_LABEL[format])}</dd>
      </div>
      <div>
        <dt>{t('浏览器跨域', 'Browser CORS')}</dt>
        <dd>{t('已开放', 'Open')}</dd>
      </div>
      {entry.c && (
        <div>
          <dt>{t('缓存策略', 'Caching')}</dt>
          <dd>{tr(CACHE_LABEL[entry.c])}</dd>
        </div>
      )}
    </dl>

    <h3>{t('请求地址', 'Endpoint URL')}</h3>
    <CopyableCodeBlock
      label={entry.m}
      code={`https://${PUBLIC_API_BASE}${entry.p}`}
      copyLabel={t('复制地址', 'Copy URL')}
    />

    {entry.params && entry.params.length > 0 && <>
      <h3>{t('请求参数', 'Parameters')}</h3>
      <div className="api-reference-table-wrap">
        <table className="api-reference-param-table">
          <thead>
            <tr>
              <th>{t('参数', 'Parameter')}</th>
              <th>{t('位置', 'In')}</th>
              <th>{t('类型', 'Type')}</th>
              <th>{t('说明', 'Description')}</th>
            </tr>
          </thead>
          <tbody>
            {entry.params.map(param => (
              <tr key={`${param.in}:${param.name}`}>
                <td>
                  <code>{param.name}</code>
                  {param.required && <span className="api-reference-required">{t('必填', 'Required')}</span>}
                </td>
                <td><code>{param.in}</code></td>
                <td><code>{param.type}</code></td>
                <td>{tr({ zh: param.zh, en: param.en })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>}

    <h3>{t('调用示例', 'Example request')}</h3>
    <CopyableCodeBlock
      label="cURL"
      code={curlCommand}
      copyLabel={t('复制命令', 'Copy command')}
    />

    {entry.exampleResponse && <>
      <h3>{t('响应示例', 'Example response')}</h3>
      <div className="api-reference-example">
        <div><span>{tr(FORMAT_LABEL[format])}</span></div>
        <pre><code>{entry.exampleResponse}</code></pre>
      </div>
    </>}

    {entry.p === '/v1/alg/photo' && <PhotoLookupGuide />}

    {entry.noteZh && entry.noteEn && <>
      <h3>{t('注意事项', 'Notes')}</h3>
      <p>{tr({ zh: entry.noteZh, en: entry.noteEn })}</p>
    </>}

    {entry.c && <>
      <h3>{t('缓存约定', 'Caching behavior')}</h3>
      <p>{tr(CACHE_NOTE[entry.c])}</p>
    </>}
  </>;
}
