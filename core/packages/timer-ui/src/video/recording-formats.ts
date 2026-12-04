/** Product presets. Each recorder filters these against its current lens and encoder. */
export const recordingHeights = [720, 1080, 2160];
export const recordingRates = [24, 30, 60, 120];
export const defaultRecordingFormat = { height: 1080, rate: 60 };

type Translate = (zh: string, en: string) => string;
export function recordingHeightLabel(height: number, t: Translate) {
  return height === 1080 ? t('高清', 'HD') : height === 2160 ? '4K' : `${height}p`;
}

export function cameraFormatLabels(t: Translate) {
  return { title: t('格式', 'Format'), resolution: t('分辨率', 'Resolution'),
    frameRate: t('帧速率', 'Frame rate'), close: t('关闭格式', 'Close format'),
    scramble: t('当前打乱', 'Current scramble'), library: t('选视频', 'Choose video') };
}

export function fallbackRecordingHeight(height: number) {
  return height < defaultRecordingFormat.height;
}

export interface RecordingPreset {
  height: number;
  rate: number;
  label: string;
  resolutionLabel: string;
  fallbackOnly: boolean;
}

export function recordingPresets(t: Translate, heights = recordingHeights, rates = recordingRates): RecordingPreset[] {
  return heights.flatMap(height => rates.map(rate => ({
    height, rate, resolutionLabel: recordingHeightLabel(height, t), fallbackOnly: fallbackRecordingHeight(height),
    label: `${recordingHeightLabel(height, t)} · ${rate} fps`,
  })));
}
