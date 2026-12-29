// Standalone links are full document navigations. Query-only state (travel,
// camera, company, workshop) uses nuqs' normal History API adapter.
export const ReadonlyURLSearchParams = URLSearchParams;
export const useSearchParams = () => new URLSearchParams(location.search);
export const useParams = () => ({ lang: document.documentElement.lang });
export const usePathname = () => location.pathname;
const router = {
  push: (url: string) => location.assign(url),
  replace: (url: string) => location.replace(url),
  refresh: () => location.reload(),
  back: () => history.back(),
  forward: () => history.forward(),
};
export const useRouter = () => router;
