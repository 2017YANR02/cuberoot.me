import { notFound } from 'next/navigation';
import { pageMetadata } from '@/lib/page-meta';

const templateMetadata = pageMetadata('tutorial/4x4-beginner/template');

export const generateMetadata: typeof templateMetadata = async props => ({
  ...await templateMetadata(props),
  robots: { index: false, follow: false },
});

export default function Layout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV !== 'development') notFound();
  return children;
}
