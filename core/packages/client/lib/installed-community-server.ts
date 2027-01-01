import { NextResponse } from 'next/server';

// Older Apple builds still ask this endpoint before showing community features.
export function installedCommunityResponse() {
  return NextResponse.json({ available: true }, {
    headers: { 'Cache-Control': 'private, no-store', 'Access-Control-Allow-Origin': '*' },
  });
}
