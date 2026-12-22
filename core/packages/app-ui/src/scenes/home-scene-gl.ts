import type { Pool } from './home-water';

const screen = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(2.0 * p - 1.0, 0.0, 1.0);
}`;

const water = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D heightMap, pool, modes, optics;
uniform vec4 phase;
uniform vec3 light;
uniform float pad, scale;
out vec4 color;

float ray(float z) {
  return 0.86 * exp(-5.15 * z*z) + 0.24 * exp(-1.21 * z*z);
}

void main() {
  vec2 size = vec2(textureSize(pool, 0));
  vec2 p = gl_FragCoord.xy / scale;
  p.y = size.y - p.y;
  vec2 i = (p + pad) / (size + 2.0 * pad);
  float l = textureOffset(heightMap, i, ivec2(-1,0)).r;
  float r = textureOffset(heightMap, i, ivec2(1,0)).r;
  float t = textureOffset(heightMap, i, ivec2(0,-1)).r;
  float b = textureOffset(heightMap, i, ivec2(0,1)).r;
  vec2 slope = vec2(r-l, b-t);
  float curve = 4.0 * texture(heightMap, i).r - l - r - t - b;
  vec2 uv = (p - 10.0 * slope) / size;
  vec4 base = texture(pool, uv);
  vec4 m = texture(modes, uv);
  float rays = base.a * (0.72 * ray(m.x + dot(m.zw, phase.xy))
                       + 0.28 * ray(m.y + dot(m.wz, phase.zw)));
  vec2 lens = vec2(dot(slope, vec2(-0.62, -0.8)), curve);
  vec3 glow = texture(optics, (lens * 160.0 + 128.5) / 256.0).rgb;
  vec3 rgb = mix(base.rgb, light, rays) + glow;
  float alpha = (248.0 - 190.0 * smoothstep(0.54, 1.12, p.y / size.y)) / 255.0;
  color = vec4(clamp(rgb, 0.0, 1.0) * alpha, alpha);
}`;

const points = `#version 300 es
layout(location=0) in vec4 tile;
uniform vec2 size;
uniform vec3 red, blue;
uniform float scale;
out vec4 tint;
out float side;
void main() {
  gl_Position = vec4((tile.xy / size - 0.5) * vec2(2., -2.), 0., 1.);
  side = tile.z * scale;
  gl_PointSize = ceil(side + 2.0);
  tint = vec4(tile.w > 0.0 ? red : blue, abs(tile.w));
}`;

const rounded = `#version 300 es
precision highp float;
in vec4 tint;
in float side;
out vec4 color;
void main() {
  vec2 q = abs(gl_PointCoord - 0.5) * ceil(side + 2.0) - side * 0.19;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - side * 0.31;
  float a = tint.a * clamp(0.5 - d, 0.0, 1.0);
  color = vec4(tint.rgb * a, a);
}`;

// Only the worker loads the shaders. Both rendering paths use the same
// wave field, lighting response, palette and tile motion.
export function createSceneGL(gl: WebGL2RenderingContext) {
  const resources: (() => void)[] = [];
  function setup(vertex: string, fragment: string) {
    for (const dispose of resources) dispose();
    resources.length = 0;
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    const program = gl.createProgram()!;
    resources.push(() => gl.deleteProgram(program));
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const errors = gl.getAttachedShaders(program)?.map(shader => gl.getShaderInfoLog(shader)).join(' ');
      throw new Error(errors || gl.getProgramInfoLog(program) || 'Scene shader failed');
    }
    gl.useProgram(program);
    return (name: string) => gl.getUniformLocation(program, name);
  }

  return {
    canvas: gl.canvas,
    water({ primary, secondary, modeA, modeB, exposure, light }: Pool, base: ImageData, optics: Float32Array, pad: number) {
      // Interpolate the signed field before shading. A fine specular fringe
      // needs more samples than the simulation itself.
      const { width, height } = base;
      const scale = gl.getExtension('OES_texture_float_linear') ? 2 : 1;
      gl.canvas.width = width * scale;
      gl.canvas.height = height * scale;
      const uniform = setup(screen, water);
      gl.uniform1f(uniform('scale'), scale);
      const modes = new Float32Array(width * height * 4);
      for (let i = 0; i < primary.length; i++) {
        modes[4 * i] = primary[i];
        modes[4 * i + 1] = secondary[i];
        modes[4 * i + 2] = modeA[i];
        modes[4 * i + 3] = modeB[i];
        base.data[4 * i + 3] = exposure[i] * 255;
      }
      const linear = scale === 2 ? gl.LINEAR : gl.NEAREST;
      const tex = gl.TEXTURE_2D;
      function bind(unit: number, name: string, filter: number) {
        const texture = gl.createTexture();
        resources.push(() => gl.deleteTexture(texture));
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(tex, texture);
        gl.texParameteri(tex, gl.TEXTURE_MIN_FILTER, filter);
        gl.texParameteri(tex, gl.TEXTURE_MAG_FILTER, filter);
        gl.texParameteri(tex, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(tex, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.uniform1i(uniform(name), unit);
      }
      bind(0, 'pool', gl.LINEAR);
      gl.texImage2D(tex, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, base.data);
      bind(1, 'modes', linear);
      gl.texImage2D(tex, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, modes);
      bind(2, 'optics', linear);
      gl.texImage2D(tex, 0, gl.RGBA32F, 256, 256, 0, gl.RGBA, gl.FLOAT, optics);
      bind(3, 'heightMap', linear);
      const stride = width + 2 * pad;
      const rows = height + 2 * pad;
      gl.texStorage2D(tex, 1, gl.R32F, stride, rows);
      gl.uniform3fv(uniform('light'), light.map(c => c / 255));
      gl.uniform1f(uniform('pad'), pad);
      const phase = uniform('phase');
      return (current: Float32Array, a: number, b: number, c: number, d: number) => {
        gl.texSubImage2D(tex, 0, 0, 0, stride, rows, gl.RED, gl.FLOAT, current);
        gl.uniform4f(phase, a, b, c, d);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
    },
    tiles(width: number, height: number, scale: number, red: string, blue: string, count: number) {
      const uniform = setup(points, rounded);
      gl.uniform2f(uniform('size'), width, height);
      gl.uniform1f(uniform('scale'), scale);
      // Resolve CSS token values once, including non-hex palette colours.
      const swatch = new OffscreenCanvas(1, 1).getContext('2d')!;
      for (const [name, color] of [['red', red], ['blue', blue]]) {
        swatch.fillStyle = color;
        swatch.fillRect(0, 0, 1, 1);
        const [r, g, b] = swatch.getImageData(0, 0, 1, 1).data;
        gl.uniform3f(uniform(name), r / 255, g / 255, b / 255);
      }
      const data = new Float32Array(count * 4);
      const buffer = gl.createBuffer();
      resources.push(() => gl.deleteBuffer(buffer));
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      return {
        data,
        draw() {
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
          gl.drawArrays(gl.POINTS, 0, count);
        },
      };
    },
  };
}
