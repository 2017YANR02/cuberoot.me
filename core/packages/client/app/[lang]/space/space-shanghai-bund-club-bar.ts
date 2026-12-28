import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { hallFloor } from './space-bund-shanghai-club-kit';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { workshop } from './space-shanghai-bund-club-bar-kit';
import { room } from './space-shanghai-bund-club-bar-room';
import { cases } from './space-shanghai-bund-club-bar-cases';
import { counter } from './space-shanghai-bund-club-bar-counter';
import { salon } from './space-shanghai-bund-club-bar-salon';
import { jazz } from './space-shanghai-bund-club-bar-jazz';
import { gallery } from './space-shanghai-bund-club-bar-gallery';
import { lift } from './space-shanghai-bund-club-bar-lift';

// South of the existing Grand Hall. The 34 m mahogany counter, chairs,
// alabaster bowls, ceiling fans and display-case rhythm follow Hilton's
// February 2025 photographs. Cabinet spacing and chair counts are estimated.
// https://stories.hilton.com/releases/waldorf-astoria-shanghai-on-the-bunds-long-bar-unveils-a-revitalized-experience
// https://www.asia-bars.com/2012/10/long-bar-at-waldorf-astoria-shanghai-on-the-bund/
export function bundClubBar(lots: Lot, material: MaterialFactory, font: Font) {
  const p = lots.get('way/178410325')!.points;
  const [nw,sw,,,a,b] = p;
  const anchor: Point = [(a[0]+b[0])/2,(a[1]+b[1])/2];
  const heading = Math.atan2(b[1]-a[1],b[0]-a[0]);
  const c = Math.cos(heading), s = Math.sin(heading);
  const local = ([x,z]: Point): Point =>
    [(x-anchor[0])*s-(z-anchor[1])*c,15+(x-anchor[0])*c+(z-anchor[1])*s];
  const [u,d] = local(nw), [v,e] = local(sw);
  const rear: Point = [(u+v)/2,(d+e)/2];
  if (Math.abs(rear[0]-55.564)>.015 || Math.abs(rear[1]-16.513)>.015 ||
      Math.abs(local(a)[1]+3.462)>.015) throw Error('Shanghai Club survey and openings differ');

  // Keep the baked wall heights in the existing 4.38 m interior finish band.
  // The group's translation returns the landing to the old hall's level.
  const site = block('Shanghai Club Long Bar',anchor,lots,material);
  const base = 5.1;
  site.g.group.position.y += hallFloor-base;
  const k = workshop(site,font);
  k.place(-15*c,base,-15*s,heading-Math.PI/2,()=>{
    room(k);
    cases(k);
    counter(k);
    salon(k);
    jazz(k);
    gallery(k,rear,(u-v)/(d-e));
    lift(k);
  });
  // Warm returns from the coves and the glass-fronted case lights are
  // encoded in the existing AO and illumination UVs. No new runtime lights.
  function bounce(u: number, y: number, d: number, power: number) {
    k.sources.push({ x: s*u+c*(d-15), y: base+y, z: s*(d-15)-c*u, power });
  }
  for (let i=0;i<11;++i) {
    const u = 1.085+(i+.5)*(42.22-1.085)/11;
    for (const d of [1.313,4.125,6.824]) bounce(u,3.676,d,d===4.125 ? .85:.37);
    bounce(u,2.321,7.465,.36);
  }
  for (const u of [10.77,14.43,18,21.57,25.23,28.8,32.37,36.03]) {
    for (const y of [1.451,2.026,2.557]) {
      for (const dx of [-.353,.353]) bounce(u+dx,y,.791,.162);
    }
    bounce(u,1.29,2.305,.126);
  }
  for (const u of [12.6,23.4,34.2]) bounce(u,2.681,1.013,.88);
  for (const u of [2.089,3.747,6.503]) {
    for (const d of [.37,3.813,6.584]) bounce(u,2.279,d,.585);
  }
  for (const d of [2.54,4.421,6.354]) bounce(41.037,1.791,d,.537);
  for (let i=0;i<7;++i) {
    const u=30.16+i*4.14;
    for (const d of [-1,1]) bounce(u,2.386,rear[1]+d*1.375,.438);
    if (i<6) bounce(u+2.07,3.382,rear[1],.946);
  }
  for (const u of [6.824,8.386,9.948]) bounce(u,2.16,24.671,.749);
  const group = site.group();
  bakeInterior(group,k.sources);
  return group;
}
