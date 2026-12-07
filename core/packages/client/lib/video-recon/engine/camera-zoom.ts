type ZoomCapabilities = MediaTrackCapabilities & { zoom?: MediaSettingsRange };

export function cameraZoomRange(track: MediaStreamTrack) {
  const range = (track.getCapabilities?.() as ZoomCapabilities | undefined)?.zoom;
  return range?.min !== undefined && range.max !== undefined && range.max > range.min
    ? { min: range.min, max: range.max, step: range.step } : undefined;
}

export function supportsDigitalCameraZoom() {
  return typeof HTMLCanvasElement !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function';
}

export function drawCameraZoom(video: HTMLVideoElement, canvas: HTMLCanvasElement, zoom: number) {
  const { videoWidth, videoHeight } = video;
  if (!videoWidth || !videoHeight || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return false;
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) return false;
  if (canvas.width !== videoWidth) canvas.width = videoWidth;
  if (canvas.height !== videoHeight) canvas.height = videoHeight;
  const width = videoWidth / zoom, height = videoHeight / zoom;
  context.drawImage(video, (videoWidth - width) / 2, (videoHeight - height) / 2, width, height, 0, 0, videoWidth, videoHeight);
  return true;
}
