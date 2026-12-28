// Position is measured in repeats, width is a fraction of one repeat.
// Integrate both edges of the band over a pixel. For wide bands, measure
// the gap instead so a frame crossing the cell boundary stays continuous.
// Fade to mean coverage before fewer than two pixels span a repeat.
export const gridFilter = /* glsl */ `
  float gridCoverage(float position, float width, float footprint) {
    float pixel = max(footprint, .00001);
    float d = abs(fract(position + .5) - .5);
    float band = min(width, 1. - width);
    float dist = width > .5 ? .5 - d : d;
    float coverage = clamp((.5 * (band + pixel) - dist) / pixel, 0., min(1., band / pixel));
    return mix(width > .5 ? 1. - coverage : coverage, width, smoothstep(.22, .5, pixel));
  }
  float gridLine(float position, float width) {
    return gridCoverage(position, width, fwidth(position));
  }
`;
