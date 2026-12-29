import type { XYZ } from './kit';

// Attachment surfaces shared by the lamp carriers and the wraparound bumpers.
// The design lines are hand-fitted to the YANGWANG U9 Xtreme press views,
// not OEM sections. The splitters and diffuser extend beyond the painted ends.
export function noseZ(x:number,y:number):number {
  const r=x/.948;
  return -2.421+.095*r*r+.118*r**6
    +.79*Math.max(0,y-.442)**2+.56*Math.max(0,.408-y)**2;
}

export function tailZ(x:number,y:number):number {
  const r=x/.948;
  return 2.398-.054*r*r-.092*r**6-.49*Math.max(0,.724-y)**2
    -.24*Math.max(0,y-.746)**2-.038*Math.max(0,(Math.abs(x)-.872)/.076)**2;
}

export function noseLip(x:number):number {
  const r=x/.948;
  return .515+.206*r*r-.072*r**8;
}

export function tailLip(x:number):number {
  const r=x/.948;
  return .814+.063*r*r-.056*r**8;
}

export function doorHinge(sign:number):{pivot:XYZ; axis:XYZ; travel:number} {
  // The virtual hinge sits above the shoulder and ahead of the upper
  // seam so both the door and its mirror clear the bonnet on the way up.
  return {pivot:[sign*.89,.827,-.792],axis:[-.806,sign*.592,0],travel:1.16};
}

export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const arch=(t:number)=>Math.sin(Math.PI*t);
const bump=(t:number)=>Math.exp(-t*t);
export const flank=(z:number)=>Math.max(0,Math.min(1,(z+.72)/1.6));
export const waist=(z:number)=>.772+.108*flank(z)**1.65-.017*arch(flank(z));
export const waistX=(z:number)=>mix(.778,.77,flank(z))+.032*arch(flank(z));
export const sill=(z:number)=>.227+.077*flank(z);
export const shoulder=(z:number)=>waist(z)+mix(.035,.022,flank(z));
export const shoulderX=(z:number)=>mix(.899,.944,flank(z))-.039*arch(flank(z));
export const leading=(t:number)=>mix(-.795,-.72,t)-.035*arch(t);
export const trailing=(t:number)=>.088+.792*t**1.34;

// The door moulding, jamb and fixed quarter share one shut line. The last
// seven (four on the road) stations follow the roll of the rear wheel arch.
export const doorBelt=.619;
export const doorRows=(ride:boolean)=>[
  ...(ride?[0,.038,.144,.29,.432,.566]:[0,.038,.088,.14,.19,.238,.286,.333,.38,.428,.476,.524,.566]),
  doorBelt-.013,doorBelt,doorBelt+.013,...(ride?[.751,.877,1]:[.694,.754,.816,.878,.939,1]),
];

// Return the door shoulder between the window gasket and the outer panel.
export function ledge(z:number,u:number):XYZ {
  return [mix(waistX(z),shoulderX(z),u),mix(waist(z),shoulder(z),u)+.009*arch(u),z];
}

// The rocker is pinched into a rising blade. The hollow below this blade
// continues into a triangular side scoop on the fixed rear quarter.
export function doorFace(z:number,t:number):XYZ {
  const a=flank(z);
  const sweep=.058*(1-t)+.021*arch(t)+.027*(bump((t-.69)/.212)-t*bump(.31/.212))
    -.089*(1-a)*Math.max(0,1-t/.5)**2-.116*a*arch(t)**2;
  return [shoulderX(z)+sweep,mix(sill(z),shoulder(z),t),z];
}

export function roof(u:number,t:number):XYZ {
  return [mix(.592,.564,t)*u, mix(1.207,1.21,t)+.044*arch(t)
    +(1-u*u)*(mix(.047,.043,t)+.009*arch(t)),mix(-.106+.061*u*u,.668-.058*u*u,t)];
}

export function screen(front:boolean,u:number,t:number):XYZ {
  const upper=roof(u,front?0:1);
  const lower:XYZ=front ? [.778*u,.754+.018*u*u,-.91+.19*u*u]
    : [.77*u,.802+.078*u*u,1.59-.71*u**3];
  return [mix(lower[0],upper[0],t)+.017*arch(t)*u,
    mix(lower[1],upper[1],t)+(front?.054:.055)*arch(t),
    mix(lower[2],upper[2],t)];
}

export function rearSpine(z:number):number {
  if (z<=1.59) return screen(false,0,(1.59-z)/.922)[1];
  const t=(tailZ(0,.814)-z)/(tailZ(0,.814)-1.59);
  return mix(.814,.802,t)+.016*arch(t);
}

// Each section runs from the spine to the shoulder. At the cowl the last
// 18% turns onto the door ledge, sharing its position and tangent.
export function lid(front:boolean,u:number,t:number):XYZ {
  const end=u<=.82 ? screen(front,u/.82,0) : ledge(front?-.72:.88,(u-.82)/.18);
  const x=.948*u, y=(front?noseLip:tailLip)(x), z=(front?noseZ:tailZ)(x,y);
  const ridge=front
    ? .018+.057*u*u+.105*bump((u-.839)/.201)-.024*bump((u-.405-.22*t)/.099)
    : .016+.036*u*u+.067*bump((u-.849)/.21);
  const roll=.019*Math.max(0,(u-.92)/.08)**2;
  return [mix(x,end[0],t)+(front?.043:.031)*arch(t)*u,
    mix(y,end[1],t)+(ridge-roll)*arch(t),mix(z,end[2],t)];
}
