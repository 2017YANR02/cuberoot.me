// The bloom pass integrates light over an area. Broad light boxes and
// closely spaced neon strokes need less radiance than isolated point
// fixtures. Preserve the authored strengths in the source and GLB.
export type WestBundLightLayers = {
  /** Low-frequency bands on glazed and aluminium facades. */
  facadeStrip: number;
  /** Warm practicals that sit beside the promenade and roads. */
  streetLamp: number;
  /** Grazing highlights on transparent guards and handrails. */
  railReflection: number;
};

/**
 * Return the small set of lighting layers shared by the West Bund finishes.
 * The values are uniforms rather than baked colours, so day and night can
 * cross-fade without making a second material program for every parcel.
 */
export function westBundLightLayers(role: string): WestBundLightLayers {
  const name = role.toLowerCase();
  const railReflection = /(?:^|[-_ ])(?:clear|rail|guard|balustrade|parapet|handrail)(?:$|[-_ ])/.test(name) ? 1 : 0;
  const facadeStrip = /(?:glazing|curtain|aluminium|enamel|lid|strip|ribbon|cornice|eave|band)/.test(name) ? 1 : 0;
  const streetLamp = /(?:light|lamp|beacon|lantern|street|avenue|path|road|cycle|bollard|reflector)/.test(name) ? 1 : 0;
  return {facadeStrip,streetLamp,railReflection};
}

export function westBundExposure(finish:string,light:number) {
  // The folded soffit is an illuminated surface. Keep its broad wash
  // below the city bloom threshold and leave the individual lamps intact.
  if (/^Crystal Plaza T[1-3] Notch wash$/.test(finish)) return Math.min(light,1.08);
  // The bluecap shader adds its own window lighting. Keep occupied suites
  // distinct without drowning out the cooler coves and warm desk lights.
  if (/^Crystal Plaza T[1-3] Occupied office bays$/.test(finish)) return light*.6;
  if (finish==='West Bund Dome beacon') return light*.208;
  if (finish==='West Bund Dome gallery-wash') return light*.57;
  if (finish==='West Bund Dome rib-glow') return light*.62;
  if (/^AI (Tower [WX]|Plaza) (porcelain|halo)$/.test(finish)) return light*.45;
  // The west entrance letters sit just above a continuous strip. At eye
  // level the two halos overlap and wash out the strokes. The crown has
  // its own material and keeps its long-distance brightness.
  if (finish==='Lumina Shanghai light') return Math.min(light,1.65);
  // The opal faces of the flower walk bollards can fill the foreground.
  if (finish==='TANK planted roof light') return Math.min(light,1.55);
  if (/^TANK [1-5] light$/.test(finish)) return light*.61;
  const name=finish.toLowerCase();
  if (light>0 && /(?:wet|puddle|rain|damp|river reflection)/.test(name)) return light*.72;
  if (light>0 && /(?:rust|oxide|weathered|corten|patina)/.test(name)) return light*.78;
  if (light>0 && /(?:steel|stainless|aluminium|aluminum|zinc|metal)/.test(name)) return light*.88;
  // At Huishan the wash illuminates the underside of a tree. Its colour
  // covers a whole canopy in the distant mesh. Keep that canopy dimmer
  // than the individual luminaires and the windows across the promenade.
  if (/^Huishan /i.test(finish)) {
    if (/ (?:blue green .+|yellow green .+|blue uplight|river wash|lime uplight|leaf undersides|cool undersides|lit tips)$/i.test(finish)) return light * .18;
    if (/ (?:understorey|dark summer canopy|canopy tips|fern green|outer foliage|shadowed interior|seaward branches|new foliage)$/i.test(finish)) return light * .38;
  }
  return light;
}
