'use client';

import { useLang } from '@/i18n/tr';
import { Lab } from '../Lab';
import Duel from './Duel';

export default function Page() {
  const zh = useLang() === 'zh';
  return <Lab tool="duel"><Duel zh={zh} /></Lab>;
}
