import type { FactoryHardware } from '../turnFeel';
import { LC } from './layerMold';

// Spacing is fitted to the diagonal bands visible on loose corners and
// wings. Do not extend these surface treatments to a brand's other orders.
const grooves: Partial<Record<string, number>> = {
  '444-jinghong': 1.87, '444-qiyi-m-pro-v2': 1.98,
  '555-hong': 1.58, '555-qiyi-m-pro': 1.67,
  '666-qiyi-m-pro': 1.52,
  '777-qiyi-m-pro': 1.48, '777-spark-v2': 1.43,
};

export const hasGroovedContact = (id: string) => grooves[id] !== undefined;

export function layerContactDefines(hw?: Pick<FactoryHardware, 'id'> | null): Record<string, string> {
  if (hw?.id === '444-gan460-v2' || hw?.id === '555-gan562-m') return { LAYER_CELLS: LC.body.toFixed(1) };
  const step = hw && grooves[hw.id];
  return step ? { LAYER_GROOVES: step.toFixed(2) } : {};
}

// Project into the mould's local sliding plane so neither a scramble nor
// a whole-cube rotation changes the pitch. Exclude the exterior ABS, the
// sleeve walls, shoulders and the seats, even where they use the same resin.
export const layerContactShader = /* glsl */ `
  #if defined(LAYER_CELLS) || defined(LAYER_GROOVES)
    {
      vec3 axis = abs(vLocalN);
      vec2 uv = axis.x > max(axis.y,axis.z) ? vLocal.yz : axis.y > axis.z ? vLocal.xz : vLocal.xy;
      float cut = OUTER_MID - OUTER_HALF;
      float flatness = smoothstep(.965,.999,max(axis.x,max(axis.y,axis.z)));
      float wall = 1. - smoothstep(.54,1.19,abs(dot(vLocal,vLocalN))-cut);
      float area = flatness * wall * smoothstep(cut,cut+1.1,min(uv.x,uv.y));
      #ifdef LAYER_CELLS
        float weight = id == LAYER_CELLS ? area : 0.;
        base *= 1. + 1.02*weight*cells(vLocal,vLocalN);
      #else
        float q = dot(uv - vec2(cut), vec2(.70710678)) / LAYER_GROOVES;
        vec2 gradient = vec2(dFdx(q),dFdy(q));
        float aa = max(length(gradient), .002);
        float width = .044 + .5*aa;
        float t = (fract(q)-.5)/width;
        float line = exp(-t*t)*(.044/width);
        float weight = shell ? area*(1.-smoothstep(.14,.41,aa)) : 0.;
        // Differentiate the unwrapped distance. Differentiating an
        // already filtered profile would give undefined higher derivatives.
        vec3 dx = dFdx(vPosition)*PITCH, dy = dFdy(vPosition)*PITCH;
        vec3 a = cross(dy,n), b = cross(n,dx);
        float det = dot(dx,a);
        vec3 slope = (gradient.x*a + gradient.y*b)*sign(det)/max(abs(det),.000001);
        n = normalize(n - (.048*t*line/width)*weight*slope);
        r = reflect(-v,n);
        base *= 1. - .096*weight*line;
        // The fixed sleeve and retaining plate use the cap's pigment.
        // Stop the frosted skin or UV topcoat at the underside of the cap.
        if (vSurface.z > .5 && vLocal.z < 23.27) shell = false;
      #endif
    }
  #endif
`;
