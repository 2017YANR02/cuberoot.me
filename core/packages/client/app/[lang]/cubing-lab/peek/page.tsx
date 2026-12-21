'use client';

import { Suspense } from 'react';
import { parseAsString, useQueryStates } from 'nuqs';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { Lab } from '../Lab';
import Peek from './Peek';

function Practice() {
  const [{ pair, angle }] = useQueryStates({
    pair: parseAsString.withDefault(''),
    angle: parseAsString.withDefault(''),
  });
  return <Peek key={JSON.stringify([pair, angle])} initialPair={pair} angle={angle} />;
}

export default function Page() {
  return <Lab tool="peek"><Suspense fallback={<ClientLoadStatus />}><Practice /></Suspense></Lab>;
}
