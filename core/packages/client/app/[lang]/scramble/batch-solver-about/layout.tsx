import { pageMetadata } from '../../../../lib/page-meta';

// Server layout so this route's <title>/<description> reach the SERVER HTML.
export const generateMetadata = pageMetadata('scramble/batch-solver-about');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
