const PUBLIC_POST_EXACT_PATHS = new Set([
  '/v1/alg/analyze',
  '/v1/recon/analyze',
]);

export function isPublicPostApiPath(path: string): boolean {
  return path === '/v1/alg/photo' || PUBLIC_POST_EXACT_PATHS.has(path);
}

// Curated third-party public read-only API endpoints (no credentials, no Authorization).
const PUBLIC_READ_EXACT_PATHS = new Set([
  '/v1/visualcube.svg',
  '/v1/alg/sets',
  '/v1/alg/analyze',
  '/v1/alg/lsll/htm',
  '/v1/alg/lsll/dist',
  '/v1/scramble/generate',
  '/v1/scramble/stats',
  '/v1/solve/substep',
  '/v1/wca/scrambles',
  '/v1/wca/scrambles/random',
  '/v1/wca/scrambles/by-difficulty',
  '/v1/scramble/555-rs',
  '/v1/scramble/555-rs/batch',
  '/v1/wca/person-page',
  '/v1/wca/persons-directory',
  '/v1/wca/person-rank-history',
  '/v1/wca/person-live-results',
  '/v1/wca/person-avatar',
  '/v1/wca/all-results',
  '/v1/wca/rank-for',
  '/v1/wca/historical-ranks',
  '/v1/wca/recent-records',
  '/v1/wca/world-bests',
  '/v1/wca/regulations',
  '/v1/wca/upcoming-competitions',
  '/v1/wca/kinch',
  '/v1/wca/sum-of-ranks',
  '/v1/wca/sum-of-ranks/person',
  '/v1/wca/grand-slam',
  '/v1/wca/pr-streaks',
  '/v1/wca/fun/medals',
  '/v1/wca/fun/records-person',
  '/v1/wca/fun/country-sor',
  '/v1/nemesizer/person',
  '/v1/nemesizer/nemeses',
  '/v1/nemesizer/h2h',
  '/v1/comp/announced',
  '/v1/cn-comp-names',
  '/v1/contests',
  '/v1/recon/list',
  '/v1/recon/latest',
  '/v1/recon/featured',
  '/v1/pb/leaderboard',
  '/v1/wiki/terms',
  '/v1/wca/translations',
  '/v1/wca/translations/status',
  '/v1/colpi/words',
]);

const PUBLIC_READ_PATTERNS = [
  /^\/v1\/alg\/sets\/[^/]+\/[^/]+$/,
  /^\/v1\/alg\/[^/]+\/[^/]+\/submissions$/,
  /^\/v1\/alg\/lsll\/case\/[0-9a-z]{1,12}$/,
  /^\/v1\/wca\/comp\/[A-Za-z0-9-]{1,120}\/schedule$/,
  /^\/v1\/group-awards\/competitions\/[A-Za-z0-9-]{1,120}$/,
  /^\/v1\/group-awards\/persons\/[0-9]{4}[A-Za-z]{4}[0-9]{2}$/,
  /^\/v1\/recon\/\d+$/,
  /^\/v1\/recon\/\d+\/same-scramble$/,
  /^\/v1\/pb\/person\/[0-9]{4}[A-Za-z]{4}[0-9]{2}$/,
];

export function isPublicReadApiPath(path: string): boolean {
  return PUBLIC_READ_EXACT_PATHS.has(path) || PUBLIC_READ_PATTERNS.some(pattern => pattern.test(path));
}
