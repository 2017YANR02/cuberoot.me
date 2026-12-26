// The bloom pass integrates light over an area. Broad light boxes and
// closely spaced neon strokes need less radiance than isolated point
// fixtures. Preserve the authored strengths in the source and GLB.
export function westBundExposure(finish:string,light:number) {
  if (finish==='West Bund Dome beacon') return light*.208;
  if (finish==='West Bund Dome gallery-wash') return light*.57;
  if (finish==='West Bund Dome rib-glow') return light*.62;
  if (/^AI (Tower [WX]|Plaza) (porcelain|halo)$/.test(finish)) return light*.45;
  if (/^TANK [1-5] light$/.test(finish)) return light*.61;
  return light;
}
