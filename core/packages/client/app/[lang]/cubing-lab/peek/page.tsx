'use client';

import { Suspense } from 'react';
import { parseAsString, useQueryState } from 'nuqs';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { Lab } from '../Lab';
import Peek from './Peek';

function Practice() {
  const [pair] = useQueryState('pair', parseAsString.withDefault(''));
  return <Peek key={pair} initialPair={pair} />;
}

export default function Page() {
  return <Lab tool="peek"><Suspense fallback={<ClientLoadStatus />}><Practice /></Suspense></Lab>;
}
