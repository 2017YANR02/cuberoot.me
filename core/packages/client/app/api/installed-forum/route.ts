import { installedCommunityResponse } from '@/lib/installed-community-server';

export const dynamic = 'force-dynamic';

export function GET() {
  return installedCommunityResponse();
}
