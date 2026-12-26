import { pageMetadata } from '@/lib/page-meta';
export const generateMetadata = pageMetadata('films');
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
