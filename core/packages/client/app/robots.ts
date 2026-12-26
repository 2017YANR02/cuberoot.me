import type { MetadataRoute } from 'next';

// Search engines and mainstream assistants use the same public path policy.
// The edge guards apply additional limits to bulk collection and automation.
// The two high-cardinality trees, plus the machine-only paths. Applied to
// EVERY crawler including Google — these are the URLs that are expensive to
// crawl and worthless to index.
//
// /stats/* (JSON data) and /api/* (live endpoints) are fetched by the app, never
// content — Baidu alone used to re-crawl /stats/*.json thousands of times a day.
// /recon/submit/* are auth-gated edit forms (static sentinel, also noindex) —
// the trailing slash scopes this to the edit subtree, so /recon/submit (new
// form) and /recon/submit-sketch stay crawlable.
// /wca/persons/* (~200k) and /wca/comp/* (~17k) render from a single sentinel
// shell; their content is client-fetched, so a crawler gets an empty page after
// spending a request. Both are deliberately absent from the sitemap too.
const EXPENSIVE_PATHS = [
  '/stats/',
  '/api/',
  '/recon/submit/',
  '/wca/persons/',
  '/wca/comp/',
];
// The English routes are bare, while Chinese routes start with /zh. Robots
// rules match URL paths from the site root, so the bare rules miss /zh URLs.
const DISALLOWED_PATHS = [
  ...EXPENSIVE_PATHS,
  ...EXPENSIVE_PATHS.map((path) => `/zh${path}`),
  // Keep the calculator landing page crawlable without inviting crawlers to
  // enumerate per-competition and per-person query-string variants.
  '/calc?',
  '/zh/calc?',
];

// Real content pages that happen to sit inside a disallowed prefix.
// `/wca/comp/` is meant to exclude the ~17k per-competition slugs, but the same
// prefix also covers these two hand-written pages — both are in the sitemap, so
// without an exception robots.txt and sitemap.xml would contradict each other.
// Allow wins over Disallow on the longer match in both Google's and Bing's
// implementations, which is exactly what these are.
const ALLOW_EXCEPTIONS = [
  '/wca/comp/stats',
  '/wca/comp/sources',
];

const ALLOW = [
  '/',
  ...ALLOW_EXCEPTIONS,
  ...ALLOW_EXCEPTIONS.map((path) => `/zh${path}`),
];

// Keep in sync with the two edge filters via relay.test.mjs.
const APPROVED_PRODUCTS = [
  'Googlebot', 'Googlebot-Image', 'Googlebot-Video', 'Googlebot-News', 'Google-InspectionTool',
  'GoogleOther', 'AdsBot-Google', 'AdsBot-Google-Mobile', 'AdsBot-Google-Mobile-Apps',
  'Mediapartners-Google', 'Google-Read-Aloud', 'Google-Extended', 'Google-Lens', 'bingbot',
  'BingPreview', 'adidxbot', 'msnbot', 'MicrosoftPreview', 'Applebot', 'Applebot-Extended',
  'Amazonbot', 'DuckDuckBot', 'DuckAssistBot', 'PetalBot', 'YandexBot',
  'GPTBot', 'OAI-SearchBot', 'OAI-AdsBot', 'ChatGPT-User', 'ClaudeBot',
  'Claude-User', 'Claude-SearchBot', 'Claude-Web', 'anthropic-ai', 'PerplexityBot',
  'Perplexity-User', 'meta-webindexer', 'meta-externalagent', 'meta-externalfetcher',
  'FacebookBot', 'facebookexternalhit', 'Facebot', 'WhatsApp',
  'Bytespider', 'TikTokSpider', 'Baiduspider', 'Baiduspider-image', 'Baiduspider-video',
  'Baiduspider-render', 'BaiduSpiderRender', 'BaiduSpiderGPT', 'Sogou inst spider',
  'TencentTraveler', 'TencentBot', 'QQBot', 'AlibabaBot', 'AliyunBot', 'YisouSpider',
  'QwenBot', 'QuarkSpider', 'DingTalkBot', 'WeChatBot', 'WeixinBot',
  'Twitterbot', 'Slackbot', 'Slackbot-LinkExpanding', 'Discordbot', 'LinkedInBot',
  'TelegramBot', 'SkypeUriPreview', 'UptimeRobot', 'StatusCake', 'Pingdom',
  'BetterStack', 'GoogleAssociationService', 'Chrome Privacy Preserving Prefetch Proxy',
];

// Served at /robots.txt.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: APPROVED_PRODUCTS, allow: ALLOW, disallow: DISALLOWED_PATHS },

      // Sogou renders JS but caches NOTHING: 1,228 pages crawled cost 38,713
      // requests (~32 per page, every shared chunk re-downloaded at 200, never
      // 304) = 1.02 GB of the origin's 4.04 GB egress. It only ever reaches the
      // self-hosted origin (China DNS route), so it burns no Vercel quota — but
      // there is no reason to serve the same bundle 749 times. Crawl-delay is
      // the one knob Sogou documents.
      { userAgent: 'Sogou web spider', allow: ALLOW, disallow: DISALLOWED_PATHS, crawlDelay: 5 },

      { userAgent: '*', disallow: '/' },
    ],
    sitemap: [
      'https://cuberoot.me/sitemap.xml',
      // Recon detail pages live in a SEPARATE runtime-cached sitemap
      // (app/recon-sitemap.xml/route.ts) so a slow recon API can never break the
      // build — see app/sitemap.ts. Advertise it here so crawlers still find it.
      'https://cuberoot.me/recon-sitemap.xml',
      // Tutorial posts + category listings, same split for the same reason:
      // their catalog is a fetch, and app/sitemap.ts must stay network-free.
      'https://cuberoot.me/tutorial-sitemap.xml',
    ],
  };
}
