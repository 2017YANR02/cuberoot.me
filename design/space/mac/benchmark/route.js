// Shared deterministic camera path for the complete offline game.
(() => {
  localStorage.setItem('cuberoot.space.quality.v1', 'medium');
  const now = () => performance.now(),
    log = (...args) =>
      window.webkit.messageHandlers.review.postMessage(
        args.map((s) => (typeof s === 'string' ? s : JSON.stringify(s))).join(' '),
      );
  const shot = async (name) => {
    if (!self.reviewShots) return;
    await new Promise((ok) => {
      window.onshot = ok;
      log('shot:' + name);
      setTimeout(ok, 6000);
    });
  };
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms)),
    next = () => new Promise((ok) => requestAnimationFrame(ok));
  let n = 0,
    prev,
    trace = [],
    errors = [],
    warnings = [],
    net = 0,
    start;
  for (const name of ['warn', 'error']) {
    const o = console[name];
    console[name] = (...args) => {
      const line = args
        .map((s) => String(s).slice(0, 150))
        .join(' ')
        .slice(0, 260);
      (name === 'warn' ? warnings : errors).push(line);
      if (errors.length + warnings.length < 8) log(name, line);
      o(...args);
    };
  }
  window.addEventListener('unhandledrejection', (e) => {
    errors.push(String(e.reason));
    log('reject', String(e.reason));
  });
  window.addEventListener('error', (e) => {
    if (e.message) {
      errors.push(e.message);
      log('error', e.message);
    }
  });
  const original = fetch;
  window.fetch = async (...args) => {
    const res = await original(...args);
    if (!res.ok) errors.push([res.status, res.url.slice(-82)]);
    net += Number(res.headers.get('content-length')) || 0;
    return res;
  };
  const pg = () => ({
    t: Math.round(now()),
    n,
    name: location.pathname,
    gpu: window.__world?.renderer?.info.memory,
    nav: window.__world?.navigation,
    size: [innerWidth, innerHeight, devicePixelRatio],
    bytes: net,
    heap: performance.memory?.usedJSHeapSize,
  });
  const check = async () => {
    let a;
    while (
      !(a = window.__world) ||
      a.preparingCity ||
      a.city?.stream?.tiles.length < 1 ||
      a.cityCompilation ||
      !a.city?.stream ||
      a.renderer.info.memory.geometries < 1000 ||
      document.body.innerText.includes('正在准备场景')
    ) {
      if (now() > 125000) throw Error('wait');
      await sleep(32);
    }
    const ready = now(),
      an = a.renderer.getContext(),
      ext = an.getExtension('WEBGL_debug_renderer_info'),
      gpu = ext ? an.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
    log('Ready', pg(), gpu);
    await sleep(3200);
    await shot('start');
    const eye = a.camera.position.clone(),
      aim = a.orbit.target.clone();
    const relative = eye.clone().sub(aim),
      r = Math.hypot(relative.x, relative.z),
      yaw = Math.atan2(relative.x, relative.z);
    const lens = {
      eye: eye.toArray(),
      aim: aim.toArray(),
      fov: a.camera.fov,
      near: a.camera.near,
      far: a.camera.far,
      aspect: a.camera.aspect,
    };
    const seconds = 12;
    start = now();
    while (true) {
      await next();
      const t = (now() - start) / 1000;
      if (t >= seconds) break;
      const q = (t / seconds) * 2 * Math.PI,
        h = yaw + 0.505 * Math.sin(q),
        scale = 1 - 0.09 * Math.sin(q * 2);
      a.camera.position.set(
        aim.x + r * Math.sin(h) * scale,
        eye.y + 32 * Math.sin(q * 2),
        aim.z + r * Math.cos(h) * scale,
      );
      a.camera.lookAt(aim);
      a.orbit.update();
      a.cameraMoved = true;
      a.scheduleRender();
      const f = a.renderer.info.render.frame;
      if (f !== prev) {
        prev = f;
        trace.push([
          t,
          f,
          a.composer._pixelRatio,
          a.renderer.info.memory.geometries,
          a.city.stream.loading,
          a.camera.position.x,
          a.camera.position.y,
          a.camera.position.z,
          performance.memory?.usedJSHeapSize,
        ]);
      }
      n++;
    }
    const deltas = trace
      .slice(1)
      .map((f, i) => (f[0] - trace[i][0]) * 1000)
      .sort((a, b) => a - b);
    const end = pg(),
      summary = {
        fps: (trace.length - 1) / (trace.at(-1)[0] - trace[0][0]),
        p50: deltas[Math.floor(0.5 * deltas.length)],
        p95: deltas[Math.floor(0.95 * deltas.length)],
        p99: deltas[Math.floor(0.99 * deltas.length)],
        max: deltas.at(-1),
        ready,
        gpu,
        err: an.getError(),
        dpr: [...new Set(trace.map((s) => s[2]))],
        end,
        guard: a.memoryProtected,
      };
    log('summary', summary);
    await sleep(600);
    await shot('end');
    log('data:' + JSON.stringify({ summary, lens, trace, warnings, errors }));
    log('done');
  };
  check().catch((e) => {
    log('failed', String(e), pg());
    log('done');
  });
})();
