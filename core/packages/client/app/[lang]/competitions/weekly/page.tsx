import { Suspense } from 'react';
import { WeeklyArena } from '@/components/competitions/WeeklyArena';

export default function Page() {
  return <Suspense><WeeklyArena /></Suspense>;
}
