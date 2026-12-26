import { generateMetadata as addAlternativeMetadata } from '../layout';

// /alt and /alt/new both open the same form.
export const generateMetadata = addAlternativeMetadata;

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
