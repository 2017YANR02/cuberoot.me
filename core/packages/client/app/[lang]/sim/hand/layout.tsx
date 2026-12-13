import { pageMetadata } from '@/lib/page-meta';

export const generateMetadata = pageMetadata('sim/hand');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
