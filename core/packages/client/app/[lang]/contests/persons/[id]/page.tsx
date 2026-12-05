import ContestProfile from './ContestProfile';

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ id: '_' }];
}

export default function Page() {
  return <ContestProfile />;
}
