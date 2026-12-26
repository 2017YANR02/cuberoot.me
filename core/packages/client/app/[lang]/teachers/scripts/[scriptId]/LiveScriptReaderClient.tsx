'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import PageBackLink from '@/components/PageBackLink';
import { useEffect, useState } from 'react';
import { tr } from '@/i18n/tr';
import { fetchTeacherLiveScript, type TeacherLiveScript } from '@/lib/teacher-live-scripts-api';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { scriptTitle } from '../script-presentation';
import LiveScriptDocument from '../LiveScriptDocument';

function idFromLocation(): number {
  if (typeof window === 'undefined') return 0;
  const match = window.location.pathname.match(/\/teachers\/scripts\/(\d+)\/?$/);
  return match ? Number(match[1]) : 0;
}

export default function LiveScriptReaderClient() {
  const [script, setScript] = useState<TeacherLiveScript | null>(null);
  const [error, setError] = useState('');
  const title = script ? scriptTitle(script) : '';
  useDocumentTitle(title, title, Boolean(title));
  useEffect(() => {
    const id = idFromLocation();
    if (!id) { setError(tr({ zh: '话术链接无效。', en: 'This script link is invalid.' })); return; }
    let active = true;
    fetchTeacherLiveScript(id).then((value) => { if (active) setScript(value); }).catch(() => { if (active) setError(tr({ zh: '这条话术不存在，或你没有查看权限。', en: 'This script does not exist or you do not have permission to view it.' })); });
    return () => { active = false; };
  }, []);
  if (script) return <LiveScriptDocument script={script} />;
  if (!error) return <ClientLoadStatus label={{ zh: '正在加载话术…', en: 'Loading the script…' }} />;
  return <main className="script-state-page"><p>{error}</p><PageBackLink fallback="/teachers/scripts" /></main>;
}
