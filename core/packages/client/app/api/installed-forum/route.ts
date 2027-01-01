import { installedCommunityResponse } from '@/lib/installed-community-server';

export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  return installedCommunityResponse(request);
}
