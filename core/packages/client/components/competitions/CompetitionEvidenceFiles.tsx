import { useEffect, useState } from 'react';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { competitionDateTime as dateText } from '@/lib/competition-date';
import { listCompetitionEvidence, uploadCompetitionEvidence, downloadCompetitionEvidence, competitionEvidencePlayback, type CompetitionEvidence } from '@/lib/online-competition-api';
import { competitionErrorMessage } from './competition-error';

export function CompetitionEvidenceFiles({ registrationId, canUpload, attemptNumber, game, onFilesChange, onSelected, selectedId }: {
  registrationId: string; canUpload: boolean; attemptNumber?: number; game?: { matchId: string; gameNumber: number };
  onFilesChange?: (files: CompetitionEvidence[]) => void; onSelected?: (id: string) => void; selectedId?: string;
}) {
  const t = useT();
  const [playback, setPlayback] = useState<string | null>(null);
  const [files, setFiles] = useState<CompetitionEvidence[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    void listCompetitionEvidence(registrationId).then(result => { if (active) { setFiles(result.evidence); onFilesChange?.(result.evidence); } })
      .catch(error => { if (active) setError(competitionErrorMessage(error, t('复核录像加载失败。', 'Could not load review recordings.'))); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [registrationId, t, onFilesChange, revision]);
  const visible = files.filter(file => game ? file.matchId === game.matchId && file.gameNumber === game.gameNumber
    : attemptNumber === undefined || !file.matchId && (file.attemptNumber === attemptNumber || (!!onSelected && file.attemptNumber == null)));
  const limitReached = game || attemptNumber !== undefined ? visible.some(file => game || file.attemptNumber === attemptNumber)
    : files.filter(file => !file.matchId && file.attemptNumber == null).length >= 2;
  async function upload(file: File) {
    setError('');
    if (file.size <= 0 || file.size > 64 * 1024 * 1024 || !['video/mp4', 'video/webm', 'video/quicktime'].includes(file.type)) {
      setError(t('请选择不超过 64 MiB 的 MP4、WebM 或 MOV 录像。', 'Choose an MP4, WebM or MOV recording up to 64 MiB.')); return;
    }
    setBusy(true);
    try {
      const updated = await uploadCompetitionEvidence(registrationId, file, attemptNumber, game);
      setFiles(updated.evidence);
      onFilesChange?.(updated.evidence);
    }
    catch (error) { setError(competitionErrorMessage(error, t('录像上传失败。', 'Could not upload recording.'))); }
    finally { setBusy(false); }
  }
  async function play(file: CompetitionEvidence) {
    setBusy(true); setError('');
    try { setPlayback(await competitionEvidencePlayback(file.id)); }
    catch (error) { setError(competitionErrorMessage(error, t('录像播放链接不可用。', 'The recording playback link is unavailable.'))); }
    finally { setBusy(false); }
  }
  async function download(file: CompetitionEvidence) {
    setBusy(true); setError('');
    try {
      const blob = await downloadCompetitionEvidence(file.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = `competition-review-${file.id}.${file.mime === 'video/webm' ? 'webm' : file.mime === 'video/quicktime' ? 'mov' : 'mp4'}`;
      link.click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) { setError(competitionErrorMessage(error, t('录像下载失败。', 'Could not download recording.'))); }
    finally { setBusy(false); }
  }
  return <details className="competition-rules" open={onSelected ? true : undefined}>
    <MoreToggle as="summary">{t('复核录像', 'Review recordings')}</MoreToggle>
    {loading ? <LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator> : visible.length ? visible.map(file =>
      <div className="competition-toolbar" key={file.id}>
        <span>{dateText(file.createdAt)}&ensp;{Math.ceil(file.sizeBytes / 1024 / 1024)} MiB
          {file.attemptNumber ? t(`（第 ${file.attemptNumber} 把）`, ` (Attempt ${file.attemptNumber})`)
            : file.gameNumber ? t(`（第 ${file.gameNumber} 局）`, ` (Game ${file.gameNumber})`) : ''}</span>
        <button type="button" className="competition-secondary" disabled={busy} onClick={() => void play(file)}>{t('播放录像', 'Play recording')}</button>
        {onSelected ? <button type="button" className="competition-secondary" aria-pressed={selectedId === file.id}
          onClick={() => onSelected(file.id)}>{selectedId === file.id ? t('已选作证据', 'Selected evidence') : t('选作证据', 'Select evidence')}</button>
          : <button type="button" className="competition-secondary" disabled={busy} onClick={() => void download(file)}>{t('下载录像', 'Download recording')}</button>}
      </div>) : <p className="competition-muted">{t('尚未上传复核录像。', 'No review recordings uploaded.')}</p>}
    {playback && <video key={playback} className="competition-evidence-video" controls playsInline preload="metadata" src={playback}
      aria-label={t('私密复核录像', 'Private review recording')} />}
    {canUpload && <label className="competition-field">
      {game ? t(`上传第 ${game.gameNumber} 局录像`, `Upload recording for game ${game.gameNumber}`)
        : attemptNumber ? t(`上传第 ${attemptNumber} 把录像`, `Upload recording for attempt ${attemptNumber}`) : t('上传整场或申诉录像', 'Upload a full-session or appeal recording')}
      <input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={busy || loading || limitReached}
        onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void upload(file); }} />
      <small>{t('每个文件不超过 64 MiB。', 'Up to 64 MiB per file.')}</small>
    </label>}
    {onSelected && !loading && !visible.length && <button type="button" className="competition-secondary" onClick={() => setRevision(value => value + 1)}>
      {t('刷新录像', 'Refresh recordings')}
    </button>}
    {busy ? <p role="status">{t('正在处理录像…', 'Processing recording…')}</p> : null}{error ? <p role="alert" className="competition-error">{error}</p> : null}
  </details>;
}
