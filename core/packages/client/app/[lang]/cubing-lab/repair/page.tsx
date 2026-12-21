'use client';

import { Suspense } from 'react';
import { useQueryState, parseAsString } from 'nuqs';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { useLang } from '@/i18n/tr';
import { Lab } from '../Lab';
import Repair from './Repair';

function FromScramble() {
  const [scramble] = useQueryState('scramble', parseAsString.withDefault(''));
  return <Repair key={scramble} zh={useLang() === 'zh'} initialScramble={scramble} />;
}

export default function Page() {
  return <Lab tool="repair"><Suspense fallback={<ClientLoadStatus />}><FromScramble /></Suspense></Lab>;
}
