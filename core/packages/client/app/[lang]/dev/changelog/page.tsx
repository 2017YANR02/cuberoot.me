'use client';

import Link from '@/components/AppLink';
import { useLang } from '@/i18n/tr';
import { LangCtx, L } from '../_lib/Lang';
import DevTopbar from '../_shared/DevTopbar';
import HistoryJourney from '../architecture/_components/HistoryJourney';
import '../architecture/architecture.css';
import '../architecture/history/history.css';

export default function ChangelogPage() {
  const lang = useLang();

  return (
    <LangCtx.Provider value={lang}>
      <div className="arch-page history-page">
        <DevTopbar />

        <HistoryJourney />

        <footer className="arch-foot">
          <div className="arch-foot-line">
            <Link href="/dev/architecture"><L zh="架构" en="Architecture" /></Link>
            <span className="arch-meta-sep">·</span>
            <Link href="/dev/architecture/flow"><L zh="请求流程" en="Flow" /></Link>
            <span className="arch-meta-sep">·</span>
            <Link href="/dev/architecture#decisions"><L zh="技术决策" en="Decisions" /></Link>
          </div>
        </footer>
      </div>
    </LangCtx.Provider>
  );
}
