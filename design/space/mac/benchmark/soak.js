async function soak(smoke, targetMs, rain) {
  // Supplied as a signed WKUserScript only on explicit local soak launches.
  // Observe the real scene. All changes go through the menu, HUD or controls.
  const send = (event, values = {}) =>
    window.webkit.messageHandlers.spaceSoak.postMessage(
      JSON.parse(JSON.stringify({ event, ms: performance.now(), ...values })),
    );
  let world, gl, started, stopped = false, lastFrame, lastDraw, count = 0;
  let phase = 'settle', drawCost, meter, leg;
  // No microphone, recording, extra destination or volume changes.
  const signal = new Float32Array(2048);
  const audioLevel = () => {
    const mix = world?.audio?.mix;
    if (!mix?.master || mix.ctx.state !== 'running') return null;
    if (meter?.context !== mix.ctx) {
      meter = mix.ctx.createAnalyser();
      meter.fftSize = signal.length;
      mix.master.connect(meter);
    }
    meter.getFloatTimeDomainData(signal);
    return Math.sqrt(signal.reduce((sum, x) => sum + x * x, 0) / signal.length);
  };
  const keys = new Set();
  let pressedSince = Infinity, heldMs = 0, motionMs = 0;
  const bits = { KeyW: 1, KeyS: 2, KeyA: 4, KeyD: 8, KeyR: 16, KeyF: 32, ArrowLeft: 64, ArrowRight: 128, Space: 256 };
  let consumed = 0, priorMask = 0, priorRow;
  function motionKind(prev, row) {
    const mask = row[12], a = prev?.[11], b = row[11];
    if (!mask || !a || !b || prev[4] !== 'play' || prev[2] !== row[2] || a[3] !== b[3] || a[4] !== b[4]) return 0;
    const limit = Math.max(.001, .00005 * row[1]); // 1 mm and 5 cm/s, or 1 mrad and .05 rad/s
    const moved = ((mask & 271) && Math.hypot(b[1] - a[1], b[2] - a[2]) >= limit) ||
      ((mask & 48) && row[2] === 'drone' && Math.abs(row[14] - prev[14]) >= limit);
    const yaw = Math.abs(row[13] - prev[13]);
    const turned = (mask & 192) && Math.min(yaw, 2 * Math.PI - yaw) >= limit;
    return (moved ? 1 : 0) | (turned ? 2 : 0);
  }
  const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));
  const now = () => performance.now();
  const mode = () => world?.swimmer ? 'swim' : world?.navigation;
  const assert = (ok, message) => { if (!ok) throw Error(message); };
  const until = async (test, reason, timeout = 14000) => {
    const limit = now() + timeout;
    while (!test()) {
      assert(now() < limit, reason);
      await wait(35);
    }
  };
  const input = (code, down) => {
    if (down && !keys.size) pressedSince = phase === 'play' ? now() : Infinity;
    if (!down) {
      consumed &= ~bits[code];
      priorMask &= ~bits[code]; // release and re-press between two observations
    }
    if (down) keys.add(code); else keys.delete(code);
    const key = code === 'Space' ? ' ' : code.startsWith('Key') ? code.slice(-1).toLowerCase() : code;
    world.renderer.domElement.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup',
      { code, key, bubbles: true, cancelable: true }));
  };
  const hold = async (code, ms = 0) => {
    input(code, true);
    try { if (ms) await wait(ms); } finally { input(code, false); }
  };
  let firstGlError;
  const snapshot = () => {
    const s = world?.city?.stream, a = world?.journey, v = world?.vessel, swim = world?.swimmer;
    return {
      path: location.pathname + location.search, frames: count, view: world?.currentView, mode: mode(),
      hidden: document.hidden, viewport: world?.inViewport, active: Array.from(keys), phase,
      render: {
        rendererDpr: world?.renderer.getPixelRatio(), detail: world?.city?.cameraDetail,
        batches: world?.city?.batches?.cells?.length,
        detailed: world?.city?.batches?.cells?.filter(c => c.detailed).length,
        shadow: world?.renderer.shadowMap.enabled, shadowPixels: world?.sun?.shadow?.mapSize.x,
        travelShadow: world?.travelShadow, ao: world?.ao?.enabled, bloom: world?.bloom?.strength,
        reflectSize: world?.city?.surface?.mesh?.getRenderTarget()?.width,
        reflectionRevision: world?.city?.reflectionRevision,
        programCount: world?.renderer.info.programs?.length,
        drawCost,
      },
      pressure: world?.recovery?.renderPressure, bufferDpr: world?.composer?._pixelRatio,
      eye: world?.camera?.position.toArray(), near: world?.camera?.near,
      position: a?.base.toArray() ?? (v ? [v.nav.x, -.5, v.nav.z] : world?.camera?.position.toArray()),
      speed: a?.speed ?? v?.nav.speed ?? swim?.speed, car: a?.carModel, ship: v?.kind,
      audioEngine: world?.audio?.mix?.ctx.state ?? 'not-started', rms: audioLevel(),
      streamIssue: world?.lastStreamIssue,
      blocked: !!(a?.blocked || world?.walkBlocked || v?.nav.blocked),
      roadProbe: leg?.road?.sample(a),
      swim: swim?.status, strokes: swim?.strokes, jump: !!world?.airborne,
      crossing: world?.city?.terrain?.passThrough, weather: world?.layout?.weather ?? 'sunny',
      time: world?.layout?.timeOfDay ?? '09:00', glError: firstGlError ||= gl?.getError(), gpu: world?.renderer?.info.memory,
      resident: s?.residentDecodedBytes(), tiles: s?.tiles.length, loading: s?.loading,
      heap: performance.memory?.usedJSHeapSize ?? null,
    };
  };
  function fail(reason) {
    if (stopped) return;
    stopped = true;
    leg?.road?.restore();
    if (leg) leg.road = undefined;
    for (const key of keys) input(key, false);
    let state;
    try { state = snapshot(); } catch {}
    send('failure', { reason: String(reason), state, page: document.body?.innerText.slice(0, 380) });
  }
  window.__spaceSoakObserve = scene => {
    if (world && world !== scene) fail('Scene restarted');
    world = scene;
  };
  addEventListener('error', e => { if (e.message) fail(e.message); });
  addEventListener('unhandledrejection', e => fail(e.reason));
  addEventListener('webglcontextlost', () => fail('WebGL context lost'), true);
  document.addEventListener('visibilitychange', () => {
    if (started && document.hidden) fail('Page hidden during play');
  });
  for (const level of ['warn', 'error']) {
    const original = console[level];
    console[level] = (...args) => {
      const message = args.map(v => String(v).slice(0, 200)).join(' ').slice(0, 500);
      send('console', { level, message });
      original.apply(console, args);
      if (level === 'error') fail(message);
    };
  }
  const records = [];
  const frame = () => {
    if (stopped) return;
    try {
      const t = now(), draw = world.renderer.info.render.frame;
      assert(!document.hidden && world.inViewport && !world.contextLost && !gl.isContextLost(), 'Lost viewport');
      assert(!world.memoryProtected, 'Memory protection active');
      assert(!world.city.terrain.passThrough, 'Pass through enabled');
      assert(world.camera.position.toArray().every(Number.isFinite), 'Non-finite eye');
      if (draw !== lastDraw) {
        if (lastFrame) {
          // Preserve the original FPS denominator. The duration gate additionally
          // excludes intervals crossing a fresh keydown or a release and re-press.
          const held = phase === 'play' && keys.size > 0 && lastFrame >= pressedSince;
          if (held) heldMs += t - lastFrame;
          // Sample after gait.render restores the camera. Use the vehicle base
          // instead of the chase camera, including at rest and while braking.
          const a = world.journey, v = world.vessel, m = mode();
          const point = a?.base ?? v?.nav ?? world.camera.position;
          const unit = m === 'car' ? a?.carModel : m === 'ship' ? v?.kind : null;
          const target = world.composer.renderTarget2;
          const { x, y, z, w } = world.camera.quaternion;
          const yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y));
          const row = [t, t - lastFrame, m, keys.size > 0, phase, draw - lastDraw,
            drawCost?.calls, drawCost?.triangles, drawCost?.submitMs, drawCost?.shadowUpdate, held,
            ['xz1', point.x, point.z, world.currentView, unit, target.width, target.height],
            held ? consumed & priorMask : 0, yaw, m === 'drone' ? point.y : 0];
          // Slow gaps stay in every FPS denominator, but cannot inflate the active clock.
          if (row[1] <= 250 && motionKind(priorRow, row)) motionMs += row[1];
          records.push(row);
          priorRow = row;
        }
        priorMask = consumed;
        consumed = 0;
        lastDraw = draw;
        lastFrame = t;
        count++;
      }
      requestAnimationFrame(frame);
    } catch (error) { fail(error); }
  };
  const report = () => {
    if (stopped) return;
    try {
      const state = snapshot();
      if (leg) {
        assert(state.mode === leg.mode, 'Travel mode changed during free movement');
        const probe = leg.rain;
        if (probe && now() <= probe.start + 18000) {
          assert(state.view === probe.view && state.weather === 'rain' && state.time === '19:25' &&
            (state.mode !== 'car' || state.car === 'cybercab'), 'Rain diagnostic scene changed');
          probe.samples++;
          probe.minDpr = Math.min(probe.minDpr, state.bufferDpr);
          probe.maxDpr = Math.max(probe.maxDpr, state.bufferDpr);
        }
        const [x, , z] = state.position;
        const d = Math.hypot(x - leg.last[0], z - leg.last[2]);
        if (d >= .1) {
          leg.metres += d;
          leg.last = state.position;
          leg.moved = now();
        }
        leg.longestStop = Math.max(leg.longestStop, now() - leg.moved);
        assert(leg.longestStop < 15000, 'Sustained input without movement');
      }
      send('sample', { state, records: records.splice(0) });
      assert(state.glError === 0, 'WebGL error ' + state.glError);
      assert(state.pressure === 'normal', 'Memory pressure ' + state.pressure);
      assert(state.eye.every(Number.isFinite) && state.position.every(Number.isFinite), 'Invalid position');
      // A timer callback can run before the RAF observer after an expensive
      // draw. Retain the full gap in records, and check for a genuine stall.
      assert(now() - lastFrame < 4500 || world.renderer.info.render.frame !== lastDraw, 'Renderer stopped');
    } catch (error) { fail(error); }
  };
  const mark = async (name, inspect) => {
    // Let the HUD and canvas paint the result of the previous input. Hold the
    // next action until WebKit finishes capturing this specific scene.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const state = snapshot();
    inspect?.(state);
    send('mark', { name, state });
    assert(await send('capture', { name }) === name, 'Snapshot not confirmed: ' + name);
    assert(mode() === state.mode && world.currentView === state.view, 'Scene changed during capture: ' + name);
  };
  const click = (selector, title) => {
    const element = [...document.querySelectorAll(selector)].find(el =>
      el.getClientRects().length && !el.closest('[inert]') && (!title || el.textContent.trim().startsWith(title)));
    assert(element && !element.disabled, 'Missing control ' + (title ?? selector));
    element.click();
  };
  const go = async (view, travel) => {
    phase = 'visit';
    const detail = '?shanghai=' + view + (travel ? '&travel=' + travel : '');
    const before = now();
    // The HUD can become visible before its passive effect installs the visit listener.
    await until(() => !window.dispatchEvent(new CustomEvent('space:visit', { detail, cancelable: true })),
      'Missing visit listener for ' + detail, 4500);
    const target = travel === 'u9x' || travel === 'tractor' ? 'car' : travel || 'orbit';
    await until(() => world.currentView === view && mode() === target && !world.flight &&
      !world.pendingTravel && !world.pendingLanding && (target !== 'car' || world.journey?.carModel === (travel === 'car' ? 'cybercab' : travel)),
    'Unresolved visit ' + detail);
    const frame = count;
    await until(() => count > frame + 1, 'No frames after visit');
    send('visit', { view, travel, duration: now() - before, state: snapshot() });
    await wait(500);
    phase = 'play';
  };
  const select = async (label, target) => {
    phase = 'select';
    click('.space-travel-choices :is(button,[role=tab],[role=radio])', label);
    await until(() => mode() === target, 'Did not enter ' + target);
    await wait(400);
    phase = 'play';
  };
  const weather = async (sky, time, id, value) => {
    phase = 'weather';
    click('.space-weather-trigger');
    await until(() => document.querySelector('.space-weather-grid'), 'Weather menu unavailable');
    click('.space-weather-time button', time);
    await wait(100);
    click('.space-weather-grid button', sky);
    await until(() => world.layout.weather === id && world.layout.timeOfDay === value, 'Weather did not apply');
    await hold('Escape');
    await until(() => !document.querySelector('.cube-space[data-open]'), 'Weather menu stuck');
    await wait(550);
    await mark(id + '-' + count);
    phase = 'play';
  };
  async function nightViews() {
    await nightFixtures();
    // Pair the open-river portrait with an upper floor right behind glass.
    // Keep the four existing night-* records and their analysis unchanged.
    for (const [view, eye, fov, near] of [
      ['whiteMagnolia', [-360.5705, 177.35, 778.59], 37, 6],
      ['whiteMagnoliaWindow', [-527.3328, 232.3, 257.3601], 55, .05],
    ]) {
      await go(view);
      phase = 'settle';
      const before = count;
      const settled = () => !world.city.stream.loading && !world.flight && !world.city.lightingTransitioning &&
        world.composer._pixelRatio === world.renderer.getPixelRatio() && count >= before + 2;
      await until(settled, 'Depth view did not settle: ' + view, 15000);
      await wait(400);
      await mark('depth-' + view, state => {
        const camera = world.camera;
        state.depthCheck = {
          far: camera.far, fov: camera.fov, zoom: camera.zoom, target: world.orbit.target.toArray(),
          configuredNear: world.cameraNearBase, expectedNear: near, size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          eyeError: Math.hypot(...eye.map((v, i) => state.eye[i] - v)),
        };
        assert(settled() && state.view === view && state.mode === 'orbit' && state.weather === 'sunny' &&
          state.time === '19:25' && !state.glError && !state.streamIssue && !world.city.stream.detailErrors &&
          state.depthCheck.eyeError < .1 && Math.abs(camera.fov - fov) < .01 && camera.zoom === 1 &&
          Math.abs(state.near - near) < .0001 && camera.far === 100000, 'Invalid depth view: ' + view);
      });
    }
  }
  // Capture the two brightest street-level fixtures and a high river view
  // after dynamic resolution has returned to the idle rendering scale.
  async function nightFixtures() {
    await go('huangpu');
    await weather('晴天', '夜景', 'sunny', '19:25');
    for (const view of ['huangpu', 'westBundLuminaDoor', 'tankMeadow', 'waibaidu']) {
      if (world.currentView !== view) await go(view);
      phase = 'settle';
      const before = count;
      await until(() => !world.city.stream.loading && !world.flight &&
        world.composer._pixelRatio === world.renderer.getPixelRatio() && count >= before + 2,
      'Night view did not settle at full scale: ' + view, 15000);
      await wait(400);
      const state = snapshot();
      assert(state.view === view && state.weather === 'sunny' && state.time === '19:25' &&
        !state.glError && state.mode === 'orbit' && state.bufferDpr === state.render.rendererDpr, 'Invalid night view: ' + view);
      await mark('night-' + view);
    }
  }
  async function pauseCheck() {
    await go('tankMeadow', 'walk');
    phase = 'pause';
    // Use SpacePage's KeyK listener and the normal canvas controls. Never call
    // setPaused, suspend/resume the audio context or activate the host.
    await hold('KeyW', 350);
    await until(() => mode() === 'walk' && audioLevel() > 1e-6, 'No sound before pause', 3000);
    const ctx = world.audio.mix.ctx;
    const panel = () => !!document.querySelector('.cube-space[data-open="pause"] .space-resume');
    const step = name => {
      assert(ctx === world.audio.mix?.ctx && mode() === 'walk', 'Scene changed during pause');
      const state = { ...snapshot(), paused: world.gamePaused, panel: panel(),
        audioTime: ctx.currentTime, draw: world.renderer.info.render.frame };
      send('pause-step', { name, state });
      return state;
    };
    const before = step('before');
    assert(!before.paused && !before.panel && before.rms > 1e-6, 'Invalid pause baseline');
    await hold('KeyK');
    await until(() => world.gamePaused && panel() && ctx.state === 'suspended', 'K did not suspend', 2500);
    const frozen = step('frozen');
    input('KeyW', true);
    try {
      await wait(850);
      const held = step('held');
      assert(held.paused && held.panel && held.audioEngine === 'suspended' &&
        held.audioTime === frozen.audioTime && held.draw === frozen.draw &&
        held.position.every((v, i) => v === frozen.position[i]), 'W changed paused scene');
    } finally { input('KeyW', false); }
    await hold('KeyK');
    await until(() => !world.gamePaused && !panel() && ctx.state === 'running' &&
      world.renderer.info.render.frame > frozen.draw, 'K did not resume', 2500);
    const resumed = step('resumed');
    input('KeyW', true);
    try {
      await until(() => {
        const p = world.camera.position;
        return Math.hypot(p.x - resumed.position[0], p.z - resumed.position[2]) >= .5 &&
          ctx.currentTime > resumed.audioTime && audioLevel() > 1e-6;
      }, 'W or master mix did not recover', 2500);
      step('moved');
    } finally { input('KeyW', false); }
  }
  async function swim() {
    await go('conferenceGrove');
    await select('步行', 'walk');
    await mark('shore');
    input('KeyS', true);
    await hold('Space');
    await until(() => mode() === 'swim', 'Did not enter water', 5000);
    await wait(3400);
    input('KeyS', false);
    assert(world.swimmer?.strokes > 0 && world.camera.near <= .0241, 'Swim stroke or clipping failure');
    await mark('swimming');
    await wait(500);
    input('KeyW', true);
    await until(() => world.swimmer?.status.shore, 'Could not reach shore');
    input('KeyW', false);
    await hold('Space');
    await until(() => mode() === 'walk' && !world.airborne && world.camera.near > .0241, 'Failed to climb out');
    await hold('KeyW', 700);
    await mark('ashore');
  }
  async function ferry() {
    await go('dongchangFerry');
    await select('步行', 'walk');
    await until(() => world.nearbyVehicle === 'ship', 'No nearby ferry');
    await hold('KeyE');
    await until(() => mode() === 'ship', 'Boarding failed');
    await wait(800);
    await hold('KeyH');
    await hold('KeyW', 1400);
    assert(world.vessel?.nav.speed > 0, 'Ship failed to accelerate');
    await mark('sailing');
    await wait(650);
    await hold('KeyE');
    await until(() => mode() === 'walk' && !world.pendingLanding, 'Did not stop and disembark');
    await hold('KeyW', 480);
    await mark('disembarked');
    await hold('KeyE');
    await until(() => mode() === 'ship', 'Could not board again');
    click('.space-ship-name');
    await until(() => document.querySelector('.space-vessel-panel'), 'Ship controls unavailable');
    click('.space-vessel-panel :is(button,[role=radio])', '安东尼斯');
    await until(() => world.vessel?.kind === 'antonis', 'Did not switch to Antonis');
    await wait(600);
    await hold('Escape');
    await until(() => !document.querySelector('.space-vessel-panel'), 'Ship menu stuck');
    await hold('KeyH');
    await hold('KeyW', 1200);
    assert(world.vessel?.nav.speed > 0, 'Carrier failed to accelerate');
    await mark('carrier');
    await select('摩托车', 'motorcycle');
    await hold('KeyW', 950);
    assert(world.journey?.speed > 0, 'Motorcycle failed to leave the quay');
    await hold('Space', 1650);
    await hold('KeyE');
    await until(() => mode() === 'walk', 'Failed to leave the motorcycle');
    await mark('on-foot');
  }
  // Attribute rejected steps in manual driving without another collision
  // query. Keep the actual return values and traffic contact order intact.
  function observeRoad(ride) {
    if (!ride) return;
    const support = ride.supportedFloor, traffic = ride.blockedByTraffic;
    assert(ride.free && typeof support === 'function' && typeof traffic === 'function',
      'Free travel collision hooks unavailable');
    const own = Object.hasOwn(ride, 'supportedFloor');
    let terrainChecksRejected = 0, trafficChecksRejected = 0, lastReason, lastMs;
    function checkSupport(...args) {
      const result = support.apply(this, args);
      if (result === null) {
        terrainChecksRejected++;
        lastReason = 'terrain';
        lastMs = now();
      }
      return result;
    }
    function checkTraffic(...args) {
      const result = traffic.apply(this, args);
      if (result) {
        trafficChecksRejected++;
        lastReason = 'traffic';
        lastMs = now();
      }
      return result;
    }
    ride.supportedFloor = checkSupport;
    ride.blockedByTraffic = checkTraffic;
    return {
      sample(a) {
        assert(a === ride && a.supportedFloor === checkSupport && a.blockedByTraffic === checkTraffic,
          'Road vehicle changed during observation');
        return { yaw: a.rotation.y, side: a.blocked, terrainChecksRejected, trafficChecksRejected,
          lastReason: a.blocked ? lastReason : null, lastMs: a.blocked ? lastMs : null };
      },
      restore() {
        if (ride.supportedFloor === checkSupport) {
          if (own) ride.supportedFloor = support;
          else delete ride.supportedFloor;
        }
        if (ride.blockedByTraffic === checkTraffic) ride.blockedByTraffic = traffic;
      },
    };
  }
  async function roam(view, travel, duration, probe = false) {
    await go(view, travel);
    const fleet = travel === 'u9x' || travel === 'tractor';
    // The non-activating window intentionally never receives OS keyboard
    // focus. Exercise fleet's focus/blur listeners within this page only.
    if (fleet) {
      window.dispatchEvent(new FocusEvent('focus'));
      send('page-focus', { travel, synthetic: true, state: snapshot() });
    }
    const expected = mode(), start = now(), origin = snapshot().position;
    leg = { mode: expected, last: origin, moved: start, metres: 0, longestStop: 0 };
    leg.road = observeRoad(world.journey);
    if (probe) leg.rain = { view, start, minDpr: Infinity, maxDpr: 0, samples: 0 };
    let far = 0, n = 0;
    // Keep the matched 18 s window and all smoke controls unchanged.
    const regent = !smoke && view === 'regentEntrance' && (travel === 'bike' || travel === 'car');
    let previousContact, escapeAt, pullLeft = false;
    const photo = view + '-' + travel + '-' + count;
    while (now() - start < duration) {
      const left = n % 2 === 0, turn = left ? 'KeyA' : 'KeyD';
      if (expected === 'drone') {
        input('KeyW', true);
        await hold('KeyR', 1200);
        await hold(turn, 1000);
        await hold('ArrowLeft', 370);
        input('KeyW', false);
      } else if (expected === 'walk') {
        input('KeyW', true);
        await wait(1200);
        if (n % 2 === 0) await hold('Space');
        await wait(900);
        await hold(left ? 'ArrowLeft' : 'ArrowRight', 280);
        input('KeyW', false);
        await hold(turn, 750);
        await hold('KeyS', 940);
      } else {
        input('KeyW', true);
        if (pullLeft) {
          await hold('KeyA', 1525);
          pullLeft = false;
        } else {
          await wait(1300);
          await hold(turn, 225);
        }
        await wait(630);
        input('KeyW', false);
        if (n % 4 === 1 && expected !== 'bike') await hold('KeyV');
        await hold('ArrowRight', 280);
        await hold('KeyC');
      }
      const point = snapshot().position;
      far = Math.max(far, Math.hypot(point[0] - origin[0], point[2] - origin[2]));
      assert(mode() === expected && !world.city.cruising && !world.journey?.auto, 'Unexpected travel mode');
      if (n++ === 0) await mark(photo);
      if (world.journey) {
        await hold('Space', 1200);
        const base = world.journey.base;
        const contact = regent && world.journey.blocked === 'front' ? { x: base.x, z: base.z } : null;
        const elapsed = now() - start;
        if (contact && previousContact && !escapeAt && elapsed >= 18000 && duration - elapsed >= 2200 &&
            Math.hypot(contact.x - previousContact.x, contact.z - previousContact.z) <= .5) {
          // On a repeat contact steer while reversing, then pull away left.
          // No reset, teleportation, collision bypass or additional held time.
          escapeAt = elapsed;
          input('KeyS', true);
          try { await hold('KeyD', 1150); } finally { input('KeyS', false); }
          pullLeft = true;
        } else {
          await hold('KeyS', 1150);
        }
        previousContact = contact;
        await hold('Space', 500);
      }
      if (world.walkBlocked || world.journey?.blocked) {
        const away = world.journey?.blocked === 'rear' ? 'KeyW' : 'KeyS';
        input(away, true);
        await wait(800);
        await hold(expected === 'walk' ? 'ArrowRight' : turn, 800);
        input(away, false);
      }
    }
    send('travel', { view, travel, far, escapeAt, metres: leg.metres, longestStop: leg.longestStop, rainProbe: leg.rain,
      duration: now() - start, state: snapshot() });
    leg.road?.restore();
    leg = undefined;
    assert(far >= 1, 'No movement in ' + travel);
    if (fleet) {
      phase = 'blur';
      window.dispatchEvent(new FocusEvent('blur'));
      await wait(550);
      const state = snapshot();
      send('page-blur', { travel, synthetic: true, state });
      assert(state.rms !== null && state.rms < .000001, 'Sound did not stop on blur');
    }
  }
  try {
    assert(Number.isSafeInteger(targetMs) && (smoke ? targetMs === 0 : targetMs >= 900000), 'Invalid active target');
    await until(() => world?.city?.stream?.tiles.length && !world.preparingCity &&
      !world.cityCompilation && document.querySelector('.space-travel-choices') &&
      world.renderer.info.render.frame > 0 && world.currentView === 'northBund', 'Missing playable scene', 95000);
    const ready = now();
    // This wrapper only observes controls integrated by the actual navigation tick.
    const movementKeys = world.movementKeys;
    assert(typeof movementKeys === 'function' && world.walkKeys?.get, 'Missing navigation observer');
    world.movementKeys = function (dt) {
      const applied = movementKeys.call(this, dt);
      consumed = 0;
      if (dt > 0 && phase === 'play' && !this.pendingTravel && !this.gamePaused &&
          !this.flight && !this.city.cruising && !this.journey?.auto && !this.drone?.automatic) {
        for (const code of keys) {
          const key = this.walkKeys.get(code);
          if (key?.held && (applied.has(key.direction) || key.direction.startsWith('look-'))) consumed |= bits[code];
        }
      }
      return applied;
    };
    const draw = world.drawFrame;
    const programs = world.renderer.info.programs;
    let programCount = programs.length;
    // During this run only, aggregate Three's counters across the whole
    // composer instead of sampling just its last fullscreen triangle.
    assert(typeof draw === 'function', 'Cannot observe drawFrame');
    world.drawFrame = function (...args) {
      const info = this.renderer.info, auto = info.autoReset;
      const shadowUpdate = this.renderer.shadowMap.needsUpdate;
      const start = now();
      info.autoReset = false;
      info.reset();
      try { return draw.apply(this, args); }
      finally {
        info.autoReset = auto;
        drawCost = { ...info.render, submitMs: now() - start, shadowUpdate };
        // A good P95 can still hide a long stall on a first turn. Keep the
        // new program names and variant keys for these frames, never GLSL.
        if (drawCost.submitMs >= 100) {
          const added = programs.slice(programCount, programCount + 16).map(program => ({
            id: program.id, type: program.type, name: program.name,
            variant: program.cacheKey.split(',').at(-1).replace(/[^a-zA-Z0-9_./-].*$/s, '').slice(0, 80),
          }));
          send('slow-draw', { phase, drawCost, mode: mode(), view: this.currentView, added });
        }
        programCount = programs.length;
      }
    };
    gl = world.renderer.getContext();
    const gpu = gl.getExtension('WEBGL_debug_renderer_info');
    send('ready', {
      ready, state: snapshot(), size: [innerWidth, innerHeight, devicePixelRatio],
      gpu: gpu ? gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      revision: world.city.root.userData.spaceRevision, source: world.city.root.userData.spaceExport,
      runtime: navigator.userAgent,
    });
    started = now();
    requestAnimationFrame(frame);
    setInterval(report, 500);
    await wait(1500);
    await mark('northBund');
    await wait(1200);
    await swim();
    await ferry();
    await weather('下雨', '夜景', 'rain', '19:25');
    await roam('regentEntrance', 'bike', smoke ? 1200 : 24000);
    await weather('多云', '黄昏', 'cloudy', '17:45');
    await roam('tankMeadow', 'motorcycle', smoke ? 1200 : 28000);
    await weather('晴天', '白天', 'sunny', '10:45');
    await roam('regentEntrance', 'u9x', smoke ? 1200 : 26000);
    // Include the first reverse in chase view even on the shorter route.
    // It exposes the opposite bank and newly streamed facade materials.
    await roam('tankMeadow', 'tractor', smoke ? 18000 : 26000);
    await roam('lujiazui', 'drone', smoke ? 1200 : 24000);
    const route = [['tankMeadow', 'walk'], ['regentEntrance', 'bike'], ['tankMeadow', 'motorcycle'],
      ['regentEntrance', 'car'], ['lujiazui', 'drone']];
    const skies = [['浓雾', '清晨', 'fog', '06:25'], ['下雨', '夜景', 'rain', '19:25'],
      ['多云', '黄昏', 'cloudy', '17:45'], ['晴天', '白天', 'sunny', '10:45']];
    if (smoke) await weather(...skies[0]);
    const repeat = smoke ? route.filter(([, travel]) => ['walk', 'car'].includes(travel)) : route;
    for (let i = 0; smoke ? i < repeat.length : now() - started < 900000 || heldMs <= targetMs || motionMs <= targetMs; i++) {
      if (i % route.length === 0 && i) {
        await weather(...skies[(i / route.length - 1) % skies.length]);
      }
      await roam(...repeat[i % repeat.length], smoke ? 1200 : 40000);
    }
    await pauseCheck();
    if (smoke && rain) {
      // End on a different view each time, so the next visit resets the camera.
      await weather(...skies[1]);
      await roam('regentEntrance', 'bike', 18000, true);
      await roam('tankMeadow', 'walk', 18000, true);
      await roam('regentEntrance', 'car', 18000, true);
    }
    await nightViews();
    // Keep the default amber truss visible above the distant Zhapu lenses.
    // Follow the six stills without changing weather, lights or camera settings.
    await go('waibaiduPier');
    phase = 'settle';
    const before = count;
    const settled = () => !world.city.stream.loading && !world.flight && !world.city.lightingTransitioning &&
      world.composer._pixelRatio === world.renderer.getPixelRatio() && count >= before + 2;
    await until(settled, 'Bridge view did not settle', 15000);
    await wait(400);
    await mark('bridge-waibaiduPier', state => {
      const camera = world.camera;
      const tile = world.city.stream.tiles.find(t => t.part.site === 'bundZhapuBridge');
      const lenses = [...(tile?.meshes ?? [])].filter(([id]) => /\/Zhapu Road Bridge cove lens [1-8]$/.test(id));
      state.bridgeCheck = {
        light: world.layout.bridgeLight ?? 'amber', target: world.orbit.target.toArray(),
        fov: camera.fov, zoom: camera.zoom, aspect: camera.aspect, shiftY: -camera.view?.offsetY,
        size: [gl.drawingBufferWidth, gl.drawingBufferHeight], detailErrors: world.city.stream.detailErrors,
        lenses: lenses.map(([id, { mesh, far }]) => ({
          id, activeFar: mesh.geometry === far, farTriangles: far.index?.count / 3,
        })),
      };
      assert(settled() && state.view === 'waibaiduPier' && state.mode === 'orbit' &&
        state.weather === 'sunny' && state.time === '19:25' && state.bridgeCheck.light === 'amber' &&
        !state.glError && !state.streamIssue && !state.bridgeCheck.detailErrors, 'Invalid bridge view');
    });
    await wait(1200);
    report();
    if (stopped) return;
    send('done', { started, targetMs, heldMs, motionMs, elapsed: now() - started, state: snapshot() });
    stopped = true;
  } catch (error) { fail(error); }
}
