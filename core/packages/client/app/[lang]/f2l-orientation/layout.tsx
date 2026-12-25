import { pageMetadata } from '@/lib/page-meta';

export const generateMetadata = pageMetadata('f2l-orientation');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
