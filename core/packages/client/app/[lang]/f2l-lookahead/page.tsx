import { Suspense } from 'react';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { LetterSettings } from '../dev/solvers/xcross-ranking/FaceLetters';
import Lookahead from './Lookahead';
import '../dev/solvers/xcross-ranking/ranking.css';
import './lookahead.css';

export default function Page() {
  return <Suspense fallback={<ClientLoadStatus />}>
    <LetterSettings><Lookahead /></LetterSettings>
  </Suspense>;
}
