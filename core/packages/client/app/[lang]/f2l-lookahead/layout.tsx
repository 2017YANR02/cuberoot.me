import { pageMetadata } from '@/lib/page-meta';

export const generateMetadata = pageMetadata('f2l-lookahead');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
