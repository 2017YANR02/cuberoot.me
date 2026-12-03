// Browsers cannot request the camera app's sound. Use Apple's cues on Apple
// devices and the standard Android camera cues as the portable fallback.
export function createRecordingSounds() {
  const apple = /Mac|iPhone|iPad|iPod/i.test(navigator.platform);
  const start = new Audio(apple
    ? new URL('@cuberoot/timer-ui/video/begin-record.wav', import.meta.url).href
    : '/vendor/android-camera-sounds/VideoRecord.ogg');
  const stop = new Audio(apple
    ? new URL('@cuberoot/timer-ui/video/end-record.wav', import.meta.url).href
    : '/vendor/android-camera-sounds/VideoStop.ogg');
  function play(sound: HTMLAudioElement, other: HTMLAudioElement) {
    other.pause();
    sound.currentTime = 0;
    void sound.play().catch(() => {});
  }
  return { start: () => play(start, stop), stop: () => play(stop, start) };
}
