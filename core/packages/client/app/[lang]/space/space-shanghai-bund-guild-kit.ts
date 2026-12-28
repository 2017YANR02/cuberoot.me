import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, localFace, wordmark, type Lot } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export type V = Vec3;
export type Sign = -1 | 1;
export const sides = [-1, 1] as const;
export const tau = Math.PI * 2;
export const court = .21, lower = .37, stage = 3.22, hall = .85;
export const porch = -1.43, front = -3.68, west = porch - 23.57;
export const balcony = 13.55, east = balcony + 10.36;
export const hallSide = 13.54 / 2, theatreSide = 15.065 / 2;
export const shaft = 2.80, post = 3.76;

export function guildKit(lots: Lot, material: MaterialFactory, font: Font) {
  // The way encloses both halls, the open court and the two-storey stage.
  // X increases along their common axis, towards the river. Z is transverse.
  const site = block('Dongjiadu Merchant Shipping Hall', [63.325, 4295.325], lots, material);
  const [a,b,c,d] = site.outline(419825799);
  const azimuth = Math.atan2(b[1]-a[1]+c[1]-d[1], b[0]-a[0]+c[0]-d[0]);
  const { g, finish } = site;
  const simple = (name: string, color: number, light: number, roughness = .54, metal = .06) =>
    new Members(g, finish(name, color, metal, roughness, light));
  const surface = (name: string, role: Parameters<typeof heritageFinish>[1], color: number, light: number,
    roughness = .78, metal = .04) =>
    new Members(g, heritageFinish(finish(name, color, metal, roughness, light), role));
  const m = {
    brick: surface('Salvaged blue bricks', 'brick', 0x847f79, .044),
    plaster: surface('Limewashed returns', 'granite', 0xe5dfcf, .048),
    stone: surface('Dressed Jinshan stone', 'granite', 0xae9c84, .055),
    pale: surface('Cut stone relief', 'trim', 0xc5b398, .08),
    post: surface('Stone columns', 'column', 0xbda889, .069),
    paver: surface('Grey floor bricks', 'paving', 0x93887c, .042),
    flag: surface('Salvaged flagstones', 'granite', 0xb0a18c, .028, .59),
    tile: surface('Black clay pantiles', 'slate', 0x4a4843, .016, .63),
    roll: surface('Ridge and drip tiles', 'granite', 0x66635d, .034, .59),
    eaves: surface('Gable stone', 'trim', 0x696663, .064),
    wood: surface('Lacquered fir', 'wood', 0x572d23, .042, .44),
    deck: surface('Stage planking', 'deck', 0x946247, .036, .55),
    red: surface('Cinnabar lacquer', 'wood', 0x90392a, .084, .345),
    fret: simple('Carved lattice', 0x693125, .057, .41),
    dark: simple('Recesses', 0x352521, .037, .63),
    gold: surface('Worn gilt relief', 'bronze', 0xe4ae58, .275, .38, .46),
    blue: simple('Indigo ground', 0x233e62, .11),
    green: simple('Painted brackets', 0x21635c, .12),
    opal: simple('Silk lamps', 0xffedc9, 1.44, .61),
    lit: simple('Warm concealed strips', 0xffc777, 2.13, .27),
    leaf: simple('Bamboo leaves', 0x586b32, .038, .77),
    culm: simple('Bamboo canes', 0x8b8a50, .053, .74),
    glass: new Members(g, regentGlass(finish('Restored glazing', 0xb4c5cc, .065, .122, .002))),
  };
  // Thin applied fretwork and pierced roof ornaments are read from both sides.
  for (const role of [m.fret,m.gold,m.green,m.leaf,m.dark,m.pale,m.blue]) role.material.side = THREE.DoubleSide;

  function box(o: Members, x: number, y: number, z: number, dx: number, dy: number, dz: number) {
    const l=x-dx/2, r=x+dx/2, b=y-dy/2, t=y+dy/2, n=z-dz/2, s=z+dz/2;
    o.quad([r,b,n],[r,t,n],[r,t,s],[r,b,s]);
    o.quad([l,b,s],[l,t,s],[l,t,n],[l,b,n]);
    o.quad([r,b,s],[r,t,s],[l,t,s],[l,b,s]);
    o.quad([l,b,n],[l,t,n],[r,t,n],[r,b,n]);
    o.quad([l,t,n],[l,t,s],[r,t,s],[r,t,n]);
    o.quad([l,b,s],[l,b,n],[r,b,n],[r,b,s]);
  }
  function span(o: Members, x0:number, x1:number, y0:number, y1:number, z0:number, z1:number) {
    box(o,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0));
  }
  function line(o:Members, x:number, y:number, z:number, yy:number, zz:number, w:number) {
    const scale = w/(2*Math.hypot(zz-z,yy-y)), dz=(yy-y)*scale, dy=(z-zz)*scale;
    o.quad([x,y+dy,z+dz],[x,yy+dy,zz+dz],[x,yy-dy,zz-dz],[x,y-dy,z-dz]);
  }
  function facing(o:Members, x:number, y:number, z:number, dy:number, dz:number) {
    o.quad([x,y-dy/2,z-dz/2],[x,y+dy/2,z-dz/2],[x,y+dy/2,z+dz/2],[x,y-dy/2,z+dz/2]);
  }
  function lathe(o:Members, x:number, z:number, profile: [number,number][], count=12) {
    const point = (i:number, j:number): V => {
      const [y,r]=profile[j], angle=i*tau/count;
      return [x+r*Math.cos(angle),y,z+r*Math.sin(angle)];
    };
    for(let i=0;i<count;i++) for(let j=1;j<profile.length;j++)
      o.quad(point(i,j-1),point(i,j),point(i+1,j),point(i+1,j-1));
  }
  function column(x:number,z:number,base:number,top:number,r:number,stone=false) {
    const seat=base+.24;
    lathe(m.stone,x,z,[[base,1.09*r],[base+.068,1.36*r],[base+.147,1.4*r],
      [seat,1.15*r],[seat+.005,r*.97]],10);
    lathe(stone ? m.post : m.wood,x,z,[[seat,r],[top,r*.94]],12);
    box(m.wood,x,top-.038,z,r*2.27,.157,r*2.27);
    if (stone) box(m.gold,x,top-.125,z,r*2.14,.037,r*2.14);
  }
  function inscription(o:Members, text:string, x:number, y:number, z:number, width:number, h:number, depth=.025) {
    const eastFace=localFace(x,z,-Math.PI/2);
    wordmark(g,eastFace,font,text,[0,y,0],width,h,o.material,{curveSegments:2,weight:0,spacing:.22,depth});
  }
  function build() {
    for (const batch of Object.values(m)) batch.flush();
    const result=site.group();
    // Bake azimuth once, before serialisation. The scene group remains a pure translation.
    for (const child of result.children as THREE.Mesh[]) child.geometry.rotateY(-azimuth);
    return result;
  }
  return {m,g,box,span,line,facing,lathe,column,inscription,build};
}
export type Kit = ReturnType<typeof guildKit>;
