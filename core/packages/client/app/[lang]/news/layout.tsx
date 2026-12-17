import { pageMetadata } from '@/lib/page-meta';

export const generateMetadata = pageMetadata('news');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
