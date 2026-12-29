// Same input, matrix stream and shader as Pass.swift. A synchronous one-pixel
// read forces the GL work to complete before we sample CPU time. It includes
// the browser round trip; this is not a hardware-only GPU timer.
import { createReadStream, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { resolve, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const { chromium } = createRequire(join(root, 'core/packages/client/package.json'))('@playwright/test');
const source = resolve(process.argv[2]),
  dest = resolve(process.argv[3]);
const manifest = JSON.parse(readFileSync(join(source, 'manifest.json'), 'utf8'));
const prefix = '/' + randomUUID() + '/';
const server = createServer((req, res) => {
  if (req.method !== 'GET' || !req.url.startsWith(prefix)) {
    res.writeHead(404).end();
    return;
  }
  const filename = req.url.slice(prefix.length);
  if (!filename) {
    res.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><canvas></canvas>');
    return;
  }
  if (!['vertices.bin', 'indices.bin', 'matrices.bin'].includes(filename)) {
    res.writeHead(404).end();
    return;
  }
  const path = join(source, filename);
  res.writeHead(200, {
    'Content-Type': 'application/octet-stream',
    'Content-Length': statSync(path).size,
    'Cache-Control': 'no-store',
  });
  const file = createReadStream(path);
  res.on('close', () => file.destroy());
  file.on('error', () => res.destroy());
  file.pipe(res);
});
const browser = await chromium.launch({
  headless: true,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});
try {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const page = await browser.newPage({ viewport: { width: manifest.width, height: manifest.height } });
  await page.goto('http://127.0.0.1:' + server.address().port + prefix);
  const { png, ...result } = await page.evaluate(async ({ source, width, height, frames, triangles, vertices }) => {
    const before = performance.now();
    const read = async (name) => (await fetch(name + '.bin')).arrayBuffer();
    const canvas = document.querySelector('canvas');
    canvas.width = width;
    canvas.height = height;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const device = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const program = gl.createProgram();
    function shader(type, code) {
      const s = gl.createShader(type);
      gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    shader(
      gl.VERTEX_SHADER,
      `
      layout(location=0) in vec3 p;
      layout(location=1) in vec4 n;
      layout(location=2) in vec4 c;
      uniform mat4 camera;
      out vec3 color;
      void main(){
        vec4 clip=camera*vec4(p,1.);
        gl_Position=clip;
        float sun=max(0.,dot(n.xyz,normalize(vec3(.35,.76,-.54))));
        vec3 rgb=c.rgb*(.62+.51*sun+.08*n.y);
        float haze=1.-exp(-.000000055*clip.w*clip.w);
        color=mix(rgb,vec3(.64,.78,.88),haze);
      }`,
    );
    shader(
      gl.FRAGMENT_SHADER,
      `
      in vec3 color;
      out vec4 pixel;
      void main(){pixel=vec4(color,1.);}`,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const camera = gl.getUniformLocation(program, 'camera');
    async function bind(target, name, bytes) {
      const data = await read(name);
      if (data.byteLength !== bytes) throw Error('Unexpected length ' + name);
      gl.bindBuffer(target, gl.createBuffer());
      gl.bufferData(target, data, gl.STATIC_DRAW);
    }
    await bind(gl.ARRAY_BUFFER, 'vertices', vertices * 20);
    await bind(gl.ELEMENT_ARRAY_BUFFER, 'indices', triangles * 12);
    const matrices = new Float32Array(await read('matrices'));
    for (const [i, count, type, offset] of [
      [0, 3, gl.FLOAT, 0],
      [1, 4, gl.BYTE, 12],
      [2, 4, gl.UNSIGNED_BYTE, 16],
    ]) {
      gl.vertexAttribPointer(i, count, type, i !== 0, 20, offset);
      gl.enableVertexAttribArray(i);
    }
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    for (const [fmt, slot] of [
      [gl.RGBA8, gl.COLOR_ATTACHMENT0],
      [gl.DEPTH_COMPONENT32F, gl.DEPTH_ATTACHMENT],
    ]) {
      const target = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, target);
      gl.renderbufferStorage(gl.RENDERBUFFER, fmt, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, target);
    }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('Incomplete framebuffer');
    gl.viewport(0, 0, width, height);
    gl.clearColor(0.64, 0.78, 0.88, 1);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.DITHER);
    const pixel = new Uint8Array(4),
      wall = [];
    let ready, png;
    for (let i = -10; i < frames; i++) {
      const t = performance.now();
      gl.uniformMatrix4fv(camera, false, matrices, Math.max(0, i) * 16, 16);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, triangles * 3, gl.UNSIGNED_INT, 0);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      const now = performance.now();
      if (i === -10) {
        ready = now - before;
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
        gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        png = canvas.toDataURL().split(',')[1];
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      }
      if (i >= 0) wall.push(now - t);
    }
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('WebGL draw failed');
    const sorted = wall.slice().sort((a, b) => a - b);
    return {
      source,
      png,
      ready,
      device,
      wall,
      wallMs: {
        mean: wall.reduce((a, b) => a + b) / frames,
        p50: sorted[Math.floor(frames / 2)],
        p95: sorted[Math.floor(frames * 0.95)],
        max: sorted.at(-1),
      },
    };
  }, manifest);
  mkdirSync(dest, { recursive: true });
  writeFileSync(join(dest, 'gl.png'), Buffer.from(png, 'base64'));
  writeFileSync(join(dest, 'gl.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(result.device, result.ready, result.wallMs);
} finally {
  await browser.close();
  server.close();
}
