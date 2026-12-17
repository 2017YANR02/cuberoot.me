import { Color, Vector4, type ShaderMaterial } from 'three';
import type { FactoryHardware, FactorySurface } from './turnFeel';
import type { SpeedCubeOptions } from './nxn/speedCube';

// Relative, fitted studio-light response, not measurements of cured resin.
// [reflection strength, lobe width, fine-grain contrast, edge transmission]
// A UV topcoat and polished bare ABS have very different highlight shapes.
const response = {
  uv:      [1,    .069, .016, 1],
  iridescent: [1, .064, .015, 1],
  gloss:   [.61,  .156, .024, .55],
  'soft-gloss': [.47, .213, .037, .39],
  textured:[.72,  .115, .086, .18],
  satin:   [.38,  .251, .072, .28],
  none:    [.26,  .292, .069, .23],
  'semi-frosted': [.22, .338, .123, .19],
  frosted: [.09,  .414, .188, .10],
  matte:   [.06,  .447, .121, .06],
  velvet:  [.105, .524, .087, .095],
  nano:    [.27,  .305, .039, .16],
  soft:    [.11,  .513, .048, .05],
  unknown: [.30,  .284, .056, .24],
} as const satisfies Record<NonNullable<FactorySurface['coat']>, readonly number[]>;

export function surfaceResponse({ finish, factory: hw }: Pick<SpeedCubeOptions, 'finish' | 'factory'>) {
  if (finish !== 'stock') return response[finish];
  const kind = hw?.surface?.coat ?? hw?.finish;
  if (kind === 'sticker') return response.satin;
  return response[kind ?? 'unknown'];
}

export function surfaceUniforms() {
  return {
    gloss: { value: response.uv[0] },
    faceCoat: { value: new Vector4(...response.uv) },
    frameColor: { value: new Color(0x19191b) },
    baseColor: { value: new Color(0x19191b) },
    film: { value: 0 },
  };
}

export function configureSurface(material: ShaderMaterial, options: SpeedCubeOptions) {
  const { surface, finish } = options.factory ?? {};
  const profile = surfaceResponse(options);
  const label = isLabel(options.factory);
  const u = material.uniforms;
  u.gloss.value = profile[0];
  if (u.velvet) u.velvet.value = options.finish === 'stock' && surface?.coat === 'velvet' ? 1 : 0;
  if (u.iridescence) u.iridescence.value = options.finish === 'stock' && surface?.coat === 'iridescent' ? 1 : 0;
  u.faceCoat.value.set(...profile);
  u.film.value = label ? 1 : 0;
  // A substrate never takes a face colour or the finish of the adhesive film.
  u.frameColor.value.setHex(surface?.frame ?? (label || finish === 'sticker' ? 0x18191c : 0xf0eee7));
  // A sticker kit sits on an uncoloured or single-colour faceplate. Keep the
  // tint under the sticker even when the neighbouring carriage is clear.
  u.baseColor.value.setHex(surface?.stickerKit && label && surface.colors ? surface.colors[0] : u.frameColor.value.getHex());
}

export function isLabel(hw?: FactoryHardware) {
  return hw?.surface?.form === 'sticker' || (!hw?.surface && hw?.finish === 'sticker');
}
