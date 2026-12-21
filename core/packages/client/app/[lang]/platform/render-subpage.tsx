import { notFound } from 'next/navigation';
import { PlatformRouteView } from '@/components/platform/PlatformRouteView';
import { matchPlatformRoute } from '@/lib/platform-routes';

export function renderPlatformSubpage(segments: string[]) {
  const match = matchPlatformRoute(segments);
  if (!match) notFound();
  return <PlatformRouteView definition={match.definition} params={match.params} />;
}
