'use client';
import { useSyncExternalStore } from 'react';
const subscribe = () => () => {};

function dashboardParentOrigin() {
  if (typeof window === 'undefined' || window.parent === window || window.name !== 'cuberoot-dev-dashboard') return null;
  const parent = window.location.ancestorOrigins?.[0] || document.referrer;
  return /^http:\/\/(?:localhost|127\.0\.0\.1):[0-9]+\/?$/.test(parent) ? new URL(parent).origin : null;
}

export function isDevDashboardFrame() {
  return dashboardParentOrigin() !== null;
}

export function reportDevDashboardHeight(height: number) {
  const origin = dashboardParentOrigin();
  if (origin) window.parent.postMessage({ type: 'cuberoot-dashboard-height', height }, origin);
}
export function useDevDashboardFrame() {
  return useSyncExternalStore(subscribe, isDevDashboardFrame, () => false);
}
