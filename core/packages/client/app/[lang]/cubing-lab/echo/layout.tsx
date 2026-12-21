import { pageMetadata } from '@/lib/page-meta';

export const generateMetadata = pageMetadata('cubing-lab/echo');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
