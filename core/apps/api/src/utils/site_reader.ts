// Public client identification only. Never forward a visitor's credentials
// to the published site, and keep any required service proof separate.
export const SITE_READER_HEADERS = { 'User-Agent': 'CubeRoot/1.0' } as const;
