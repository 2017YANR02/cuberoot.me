import { Suspense } from 'react';
import { ClientLoadStatus } from '@/components/StartupStatus';
import SpeedClass from './SpeedClass';
import './speed-training.css';

export default function Page() {
  return <Suspense fallback={<ClientLoadStatus />}><SpeedClass /></Suspense>;
}
