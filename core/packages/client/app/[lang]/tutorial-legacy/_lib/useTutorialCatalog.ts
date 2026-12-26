import { useEffect, useState } from 'react';
import { tr } from '@/i18n/tr';
import { statsUrl } from '@/lib/stats-base';
import { CATALOG_URL } from '@/lib/tutorial-seo';

// The catalog shape and URL are declared in lib/tutorial-seo.ts, which the
// server metadata/sitemap code also reads. The dependency points that way round
// on purpose: that module is hook-free and therefore safe for a Server
// Component, while this one is not.
export type { TutorialLang as Lang, TutorialView as PostView, CatalogEntry } from '@/lib/tutorial-seo';
import type { TutorialLang as Lang, CatalogEntry } from '@/lib/tutorial-seo';

export function catalogSummary(entries: readonly CatalogEntry[]): string {
  const sets = entries.filter(entry => entry.view === 'algset').length;
  const tutorials = entries.length - sets;
  const counts = [];
  if (tutorials) counts.push(`${tutorials} ${tutorials === 1 ? 'tutorial' : 'tutorials'}`);
  if (sets) counts.push(`${sets} ${sets === 1 ? 'algorithm set' : 'algorithm sets'}`);
  return tr({ zh: `${entries.length} 个教程与公式库`, en: counts.join(' and ') || '0 tutorials and algorithm sets' });
}

export interface CaseAlg {
  alg: string;
  /** Word 指法记号渲染用 HTML 片段(<u>/<s>/<em>/<strong>/<sub>/<sup>);省略时与 alg 等价 */
  algHtml?: string;
  primary: boolean;
  author?: string;
  setup?: string;
}

export interface AlgsetCase {
  id: string;
  label: string;
  group: string;
  image: string | null;
  algs: CaseAlg[];
  notes?: string;
}

export interface AlgsetGroup {
  id: string;
  label: string;
  count: number;
  order: number;
}

export interface ArticlePostContent {
  view: 'article';
  slug: string;
  category: string;
  subcategory: string | null;
  topDir: string;
  title: Partial<Record<Lang, string>>;
  content: Partial<Record<Lang, string>>;
  algs: string[];
  thumb: string | null;
  warningCount: number;
  hasImages: boolean;
  hasTables: boolean;
}

export interface AlgsetPostContent {
  view: 'algset';
  slug: string;
  category: string;
  subcategory: string | null;
  topDir: string;
  title: Partial<Record<Lang, string>>;
  cases: AlgsetCase[];
  groups: AlgsetGroup[];
  thumb: string | null;
  warningCount: number;
}

export type PostContent = ArticlePostContent | AlgsetPostContent;

// Media/thumb/case-image paths in catalog + post JSON are stored as '/stats/…'.
// Serve them via statsUrl so prod goes straight to static.cuberoot.me instead
// of bouncing off the Vercel /stats route handler (307 + a function invocation
// per image).
export function tutorialMediaUrl(src: string): string {
  return src.startsWith('/stats/') ? statsUrl(src) : src;
}

let catalogCache: CatalogEntry[] | null = null;
let catalogPromise: Promise<CatalogEntry[]> | null = null;

function fetchCatalog(): Promise<CatalogEntry[]> {
  if (catalogCache) return Promise.resolve(catalogCache);
  if (catalogPromise) return catalogPromise;
  catalogPromise = fetch(statsUrl(CATALOG_URL))
    .then(r => {
      if (!r.ok) throw new Error(`catalog fetch ${r.status}`);
      return r.json() as Promise<CatalogEntry[]>;
    })
    .then(data => {
      catalogCache = data;
      return data;
    })
    .catch(err => {
      catalogPromise = null;
      throw err;
    });
  return catalogPromise;
}

export function useTutorialCatalog(): {
  catalog: CatalogEntry[] | null;
  loading: boolean;
  error: string | null;
} {
  const [catalog, setCatalog] = useState<CatalogEntry[] | null>(catalogCache);
  const [loading, setLoading] = useState(catalogCache === null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (catalogCache) {
      setCatalog(catalogCache);
      setLoading(false);
      return;
    }
    fetchCatalog()
      .then(c => { setCatalog(c); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, []);
  return { catalog, loading, error };
}

const postCache = new Map<string, PostContent>();

export function usePostContent(slug: string | undefined): {
  post: PostContent | null;
  loading: boolean;
  error: string | null;
} {
  const cached = slug ? postCache.get(slug) ?? null : null;
  const [post, setPost] = useState<PostContent | null>(cached);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }
    const hit = postCache.get(slug);
    if (hit) {
      setPost(hit);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    fetch(statsUrl(`/stats/tutorial/posts/${encodeURIComponent(slug)}.json`))
      .then(r => {
        if (!r.ok) throw new Error(`post ${slug} not found`);
        return r.json() as Promise<PostContent>;
      })
      .then(data => {
        postCache.set(slug, data);
        setPost(data);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [slug]);
  return { post, loading, error };
}
