import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { RecognitionPreview } from './RecognitionPreview';
import type { SourceCrop } from '@/lib/video-recon/engine/source-crop';

const full = { x: 0, y: 0, width: 1, height: 1 };

// Position the source inside a viewport displaying this normalized crop.
function cropStyle(crop: SourceCrop): CSSProperties {
  return { position: 'absolute', left: `${-100 * crop.x / crop.width}%`, top: `${-100 * crop.y / crop.height}%`,
    width: `${100 / crop.width}%`, height: `${100 / crop.height}%`, maxWidth: 'none', maxHeight: 'none' };
}

export function AnalysisPreview({ file, size, start, end, sourceCrop = full, framing = full, transform, attach }: {
  file: File; size: { width: number; height: number }; start: number; end: number;
  sourceCrop?: SourceCrop; framing?: SourceCrop; transform?: string;
  attach: (canvas: HTMLCanvasElement | null) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const player = video.current;
    if (!player) return;
    const url = URL.createObjectURL(file);
    const play = () => {
      if (start > 0) player.currentTime = start;
      void player.play().catch(() => {});
    };
    const wrapSelection = () => {
      if (player.currentTime >= end || player.currentTime + 0.001 < start) player.currentTime = start;
    };
    const playing = () => setVisible(true);
    const failed = () => setVisible(false);
    setVisible(false);
    player.addEventListener('loadedmetadata', play);
    player.addEventListener('playing', playing);
    player.addEventListener('error', failed);
    player.addEventListener('timeupdate', wrapSelection);
    player.src = url;
    return () => {
      player.removeEventListener('playing', playing);
      player.removeEventListener('timeupdate', wrapSelection);
      player.removeEventListener('loadedmetadata', play);
      player.removeEventListener('error', failed);
      player.pause();
      player.removeAttribute('src');
      player.load();
      URL.revokeObjectURL(url);
    };
  }, [file, start, end]);
  const width = size.width * sourceCrop.width;
  const height = size.height * sourceCrop.height;
  const aspect = width * framing.width / (height * framing.height);
  return <div className="video-recon-analysis-preview" data-playing={visible || undefined} style={{ opacity: visible ? 1 : 0 }}>
    <div style={{ position: 'relative', overflow: 'hidden', width: `min(100cqw, calc(100cqh * ${aspect}))`, aspectRatio: aspect, transform }}>
      <div style={{ ...cropStyle(framing), overflow: 'hidden' }}>
        <video ref={video} muted loop playsInline style={cropStyle(sourceCrop)} />
      </div>
    </div>
    {visible && <RecognitionPreview attach={attach} visible />}
  </div>;
}
