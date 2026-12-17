import * as T from 'three';
import type { BoxSpec, KitPart, RetailChoice } from '@/lib/wca-hardware/kits/types';
import { mesh, plastic } from './forms';

export type PartModel = {
  g: T.Group;
  part: KitPart;
  choice: RetailChoice;
  spec: BoxSpec;
};

export const arc = Math.PI * 2;
export const white = 0xf3f2ee;
export const steel = () => plastic(0xafb6c0, .24, .66);

export function css(color: number) {
  return '#' + color.toString(16).padStart(6, '0');
}

/** Thin injection-moulded walls. Keep the background visible around a stored
 * puzzle while retaining the grazing reflections, without a transmission pass. */
export function clearResin(color = 0xdde9f6, opacity = .23, rimWeight = .55, rimPower = 1) {
  const resin = new T.MeshStandardMaterial({
    color, roughness: .19, transparent: true, opacity, depthWrite: false, side: T.DoubleSide,
  });
  resin.forceSinglePass = true;
  resin.onBeforeCompile = shader => {
    shader.uniforms.rimWeight = { value: rimWeight };
    shader.uniforms.rimPower = { value: rimPower };
    shader.fragmentShader = 'uniform float rimWeight, rimPower;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      float grazing = clamp(1.0 - abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0);
      float rim = smoothstep(0.09, 0.81, pow(grazing, rimPower));
      diffuseColor.a = mix(diffuseColor.a, 0.87, rim * rimWeight);
      outgoingLight = mix(outgoingLight, vec3(0.053, 0.093, 0.14), rim * rimWeight);
      outgoingLight += vec3(0.44) * smoothstep(0.86, 1.0, grazing);
      #include <opaque_fragment>
    `);
  };
  return resin;
}

/** Lathed profile [radius, axial position] running from bottom to top. */
export function turn(g: T.Group, mat: T.Material, xy: number[][], x = 0, y = 0, z = 0, n = 24) {
  return mesh(g, new T.LatheGeometry(xy.map(([r, h]) => new T.Vector2(r, h)), n), mat, x, y, z);
}

export function cylinder(g: T.Group, mat: T.Material, r: number, h: number, x = 0, y = 0, z = 0, n = 24) {
  return mesh(g, new T.CylinderGeometry(r, r, h, n), mat, x, y, z);
}

export function collar(g: T.Group, mat: T.Material, outer: number, inner: number, height: number,
  x = 0, y = 0, z = 0, n = 28,
) {
  const h = height / 2;
  const r = Math.min(height * .18, (outer - inner) * .23, .003);
  return turn(g, mat, [
    [inner, -h + r], [inner + r, -h], [outer - r, -h], [outer, -h + r], [outer, h - r],
    [outer - r, h], [inner + r, h], [inner, h - r], [inner, -h + r],
  ], x, y, z, n);
}

/** A decal has its own texture, owned and released by the part. */
export function printSurface(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void,
  color?: number,
) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  if (color !== undefined) {
    ctx.fillStyle = css(color);
    ctx.fillRect(0, 0, width, height);
  }
  paint(ctx);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new T.MeshStandardMaterial({ map, roughness: .61, transparent: color === undefined });
  if (mat.transparent) {
    mat.depthWrite = false;
    mat.alphaTest = .015;
  }
  return mat;
}
