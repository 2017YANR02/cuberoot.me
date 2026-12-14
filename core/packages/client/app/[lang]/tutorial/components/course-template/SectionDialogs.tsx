import { createContext, useContext, useState, type ReactNode } from 'react';
import { Info } from '@app-foundation/icons/lucide';
import SettingsDialog from '@/components/SettingsDialog';
import VideoPlayIcon from '@/components/VideoPlayIcon';
import { PlaybackSuspended } from '@/components/AlgPlayer/PlaybackSuspended';
import { T, tr } from '@/i18n/tr';
import type { Text } from './lesson';

export type DialogEntry = {
  id: string;
  title: Text;
  animated: boolean;
  render: (close: () => void) => ReactNode;
};

const Entries = createContext<ReactNode>(null);

export function SectionDialogLinks() {
  return useContext(Entries);
}

export function SectionDialogs({ entries, initial, children }: {
  entries: DialogEntry[]; initial?: string; children: ReactNode;
}) {
  const [selected, setSelected] = useState(initial);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const active = entries.find(entry => entry.id === selected);
  const close = () => setSelected(undefined);
  const links = <div className="course-dialog-links" ref={setContainer}>
    {entries.map(entry => <button key={entry.id} type="button" className="course-supplement-button"
      aria-haspopup="dialog" onClick={() => setSelected(entry.id)}>
      <T {...entry.title} />{entry.animated ? <VideoPlayIcon /> : <Info size="1em" aria-hidden />}
    </button>)}
  </div>;
  return <>
    <PlaybackSuspended.Provider value={!!active}>
      <Entries.Provider value={links}>{children}</Entries.Provider>
    </PlaybackSuspended.Provider>
    {active && container && <SettingsDialog label={tr(active.title)} surface="solid"
      portalContainer={container.ownerDocument.body} panelClassName="course-section-dialog" onClose={close}>
      {active.render(close)}
    </SettingsDialog>}
  </>;
}
