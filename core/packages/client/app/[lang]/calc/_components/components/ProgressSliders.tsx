'use client';

// NOTE: 进步幅度滑杆 — 控制 KDE 采样的 Target 锚定缩放
// 原版 index.html#106-120 + app.js#294-577

import { useCalcStore } from '../stores/calc_store';
import { setProgress, getProgressInfo } from '../engine/sim_engine';

export function ProgressSliders() {
  const { progress: [valA, valB] } = useCalcStore();
  const infoA = getProgressInfo(0);
  const infoB = getProgressInfo(1);

  return (
    <div className="progress-controls" id="progress-controls">
      <div className="progress-row progress-a">
        <span className="progress-label">A</span>
        <input
          type="range"
          className="progress-slider slider-a calc-input"
          min="-20"
          max="100"
          value={valA}
          step="1"
          onChange={(e) => setProgress(0, e.target.valueAsNumber)}
        />
        <span className="progress-info" style={{ color: infoA.color || undefined }}>
          {infoA.text}
        </span>
      </div>
      <div className="progress-row progress-b">
        <span className="progress-label">B</span>
        <input
          type="range"
          className="progress-slider slider-b calc-input"
          min="-20"
          max="100"
          value={valB}
          step="1"
          onChange={(e) => setProgress(1, e.target.valueAsNumber)}
        />
        <span className="progress-info" style={{ color: infoB.color || undefined }}>
          {infoB.text}
        </span>
      </div>
    </div>
  );
}

export default ProgressSliders;
