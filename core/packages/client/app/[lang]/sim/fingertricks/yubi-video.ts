import type { Runtime, Stage } from './yubi-types';

// Project at 4:3 before sampling the WebGL surface. Resizing an existing
// viewport would lose the user's framing and invoke the viewer's observer.
export async function recordVideo(lib: Runtime, stage: Stage, signal: AbortSignal, progress: (value: number) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 720;
  const context = canvas.getContext('2d');
  if (!context || !canvas.captureStream || typeof MediaRecorder === 'undefined') throw Error('video');
  const type = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
    .find(v => MediaRecorder.isTypeSupported(v));
  if (!type) throw Error('video');
  const { route, renderer, camera, scene, time, speed, playing } = stage;
  const start = route.playback_start ?? 0;
  const duration = stage.duration - start;
  if (!(duration > 0 && speed > 0)) throw Error('video');
  // Frame a copy using YUBI's cube radius so a zoomed-in inspection
  // does not crop the export or move the user's camera.
  const capture = camera.clone();
  capture.zoom = 1;
  capture.aspect = canvas.width / canvas.height;
  const target = stage.controls.target;
  const distance = lib.fitDistance(lib.captureRadius(stage), capture.fov * Math.PI / 180, capture.aspect);
  const direction = capture.position.clone().sub(target);
  if (distance > 0 && direction.length() > 1e-6) capture.position.copy(target).add(direction.setLength(distance));
  capture.updateProjectionMatrix();
  const stream = canvas.captureStream(30);
  let recorder: MediaRecorder | undefined;
  let raf = 0;
  try {
    const chunks: Blob[] = [];
    const media = recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6_000_000 });
    media.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    stage.playing = false;
    const draw = (at: number) => {
      stage.seek(at);
      try {
        renderer.render(scene, capture);
        context.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height);
      } finally {
        renderer.render(scene, camera);
      }
    };
    draw(start);
    await new Promise<void>((resolve, reject) => {
      function abort() { reject(new DOMException('Cancelled', 'AbortError')); }
      signal.addEventListener('abort', abort, { once: true });
      media.onerror = () => reject(Error('video'));
      let complete = false;
      media.onstop = () => {
        signal.removeEventListener('abort', abort);
        if (complete) resolve();
        else abort();
      };
      media.start();
      const from = performance.now();
      const tick = (now: number) => {
        if (signal.aborted || stage.route !== route) { abort(); return; }
        try {
          const elapsed = Math.max(0, (now - from) * speed / 1000);
          draw(start + Math.min(duration, elapsed));
          progress(Math.min(100, Math.floor(elapsed / duration * 100)));
          if (elapsed >= duration) {
            complete = true;
            raf = requestAnimationFrame(() => { if (media.state !== 'inactive') media.stop(); });
          } else raf = requestAnimationFrame(tick);
        } catch (error) { reject(error); }
      };
      raf = requestAnimationFrame(tick);
    });
    if (!chunks.length) throw Error('video');
    return new Blob(chunks, { type: media.mimeType || type });
  } finally {
    cancelAnimationFrame(raf);
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    stream.getTracks().forEach(track => track.stop());
    if (stage.route === route) { stage.seek(time); stage.playing = playing; }
  }
}
