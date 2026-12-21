import { pageMetadata } from '@/lib/page-meta';

export const generateMetadata = pageMetadata('cubing-lab/compare');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
