'use client';

import { Suspense } from 'react';
import { useQueryStates, parseAsString, parseAsStringEnum } from 'nuqs';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { practiceTextFromLink } from '@/lib/echo-phrase';
import { CUBE_ORIENTATIONS } from '@/lib/cube-orientation';
import { Lab } from '../Lab';
import Echo from './Echo';
import { DEFAULT_GRIP } from './phrase';

function Practice() {
  const [{ oll, auf, alg, orientation }, setCase] = useQueryStates({
    oll: parseAsString.withDefault(''),
    auf: parseAsString.withDefault(''),
    alg: parseAsString.withDefault(''),
    orientation: parseAsStringEnum(CUBE_ORIENTATIONS.map(item => item.value)).withDefault(DEFAULT_GRIP),
  });
  const incoming = oll ? '' : practiceTextFromLink(alg);
  return <Echo key={[oll, auf, incoming, orientation].join(':')} preset={oll} turn={auf} incoming={incoming} orientation={orientation}
    dismiss={() => { void setCase(null); }} />;
}

export default function Page() {
  return <Lab tool="echo"><Suspense fallback={<ClientLoadStatus />}><Practice /></Suspense></Lab>;
}
