import { pageMetadata } from '@/lib/page-meta';

export const generateMetadata = pageMetadata('speed-training');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
