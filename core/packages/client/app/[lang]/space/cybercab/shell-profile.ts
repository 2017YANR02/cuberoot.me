// Local section curves in metres, shared by both door skins and the aperture.
// The greenhouse, panel breaks and crown are estimated from the rider guide
// exterior drawing. These are presentation surfaces, not manufacturing data.
export const doorFront = -.925;
export const doorRear = .75;
export const sill = .336;
export const doorStations = Array.from({length:41},(_,i) =>
  doorFront + (doorRear-doorFront)*i/40);
const clamp = (t:number) => Math.min(1,Math.max(0,t));
const mix = (a:number,b:number,t:number) => a+(b-a)*clamp(t);
const ease = (x:number) => {const t=clamp(x); return t*t*(3-2*t);};

// Cubic Hermite with explicitly matched tangents across the feature lines.
function span(a:number,b:number,va:number,vb:number,da:number,db:number,x:number) {
  const t=clamp((x-a)/(b-a));
  return mix(va,vb,ease(t)) + (b-a)*t*(1-t)*(da*(1-t)-db*t);
}

export function belt(z:number) {
  if (z<doorFront) return span(-2.2352,doorFront,.616,.85,.265,.067,z);
  if (z<doorRear) return span(doorFront,doorRear,.85,.953,.067,.055,z);
  return span(doorRear,2.2352,.953,.951,.055,-.032,z);
}

export function doorTop(z:number) {
  if (z<doorFront) return belt(z);
  if (z<-.15) return span(doorFront,-.15,.85,1.317,.74,.213,z);
  if (z<.12) return span(-.15,.12,1.317,1.344,.213,0,z);
  if (z<doorRear) return span(.12,doorRear,1.344,1.243,0,-.203,z);
  return span(doorRear,2.2352,1.243,.951,-.203,-.157,z);
}

// Tumblehome above the character line. Below it the shoulder catches a
// narrow ribbon of reflected light before turning under the rocker.
export function sideX(z:number,y:number) {
  const top=belt(z);
  const nose=clamp((-z-1.64)/.5952), tail=clamp((z-1.79)/.4452);
  const section=.868+.006*ease((z+.73)/1.74)
    -.157*(.4*nose**2+.6*nose**6)-.118*(.55*tail**2+.45*tail**5);
  const outer=section-.06;
  if (y>=top) return outer-.437*(y-top)-.148*(y-top)**2;
  const t=(y-sill)/(top-sill);
  if (t<0) return mix(section-.08,section-.039,(y-.164)/(sill-.164));
  if (t<.68) return span(0,.68,section-.039,section,.114,0,t);
  return span(.68,1,section,outer,0,-.32,t);
}
