import { pageMetadata } from '@/lib/page-meta';

export const generateMetadata = pageMetadata('daily');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
