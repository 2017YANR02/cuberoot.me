'use client';
import '@/lib/practice-ui';
import '@/app/[lang]/alg/alg.css';
import TrainerSetClient from '@cuberoot/timer-ui/practice/TrainerSetClient';
import { useOwnerKey } from '@/lib/auth-store';

export default function WebTrainerSet() {
  return <TrainerSetClient key={useOwnerKey()} />;
}
