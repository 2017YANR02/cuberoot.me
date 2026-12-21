'use client';

import { useEffect } from 'react';
import { ensureFreshToken } from '@/lib/auth-store';

export default function AuthTokenRefresher() {
  // The restore already publishes the canonical user (including role changes).
  useEffect(() => { void ensureFreshToken(); }, []);
  return null;
}
