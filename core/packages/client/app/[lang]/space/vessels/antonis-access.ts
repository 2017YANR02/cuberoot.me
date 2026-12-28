import type * as THREE from 'three';
import { box, ring, rod } from './kit';
import { bar, deck, rail, sides, tier, wing, type Fittings } from './antonis-fittings';

function door(p:THREE.Group,f:Fittings,x:number,y:number,z:number) {
  const { white,grey,iron,black } = f;
  box(p,grey,[x,y+1.08,z],[1.08,2.16,.086]);
  box(p,white,[x,y+1.08,z+.065],[.94,2.04,.052]);
  box(p,iron,[x+.29,y+1.09,z+.13],[.26,.052,.085]);
  box(p,black,[x,y+1.62,z+.1],[.42,.43,.022]);
  for (const h of [.36,1.89]) box(p,iron,[x-.49,y+h,z+.097],[.13,.17,.06]);
  box(p,grey,[x,y+2.29,z+.21],[1.47,.066,.58]);
}

function aftWindows(p:THREE.Group,f:Fittings,y:number) {
  const { white,grey,black } = f;
  for (const s of sides) {
    for (const a of [2.34,3.56,7.81,9.15]) {
      box(p,grey,[a*s,y+1.5,85.26],[.66,.76,.12]);
      box(p,black,[a*s,y+1.5,85.33],[.54,.63,.028]);
      box(p,white,[a*s,y+1.94,85.37],[.84,.046,.32]);
    }
    box(p,grey,[s*5.64,y+1.42,85.29],[1.48,1.01,.18]);
    for (let j=0;j<5;j++) box(p,f.iron,[s*5.64,y+1.1+j*.16,85.39],[1.31,.058,.13],[.33,0,0]);
  }
}

export function sternAccess(p:THREE.Group,f:Fittings) {
  const { grey,iron,white,black,orange } = f;
  if (f.kit.ride) return;
  const top = deck+2*tier;
  door(p,f,0,deck,97.78);
  for (const s of sides) {
    const x = s*3.73;
    rod(p,grey,[s*5.63,deck,98.02],[s*5.63,top,98.02],.097,6);
    for (const h of [.46,2.42,4.4]) box(p,iron,[s*5.63,deck+h,97.94],[.31,.085,.41]);
    box(p,white,[x,deck+2.14,97.9],[2.51,1.71,.36]);
    box(p,black,[x,deck+2.14,98.1],[2.25,1.52,.08]);
    for (let k=0;k<7;k++) box(p,grey,[x,deck+1.55+k*.20,98.14],[2.26,.086,.285],[.56,0,0]);
    box(p,black,[x,deck+4.52,97.86],[2.41,.59,.22]);
    for (const t of [-1,0,1]) box(p,grey,[x+t*.76,deck+4.52,97.99],[.07,.63,.11]);
    rod(p,grey,[s*1.73,deck,98.17],[s*1.73,top+.94,98.17],.052,6);
    rod(p,grey,[s*2.33,deck,98.17],[s*2.33,top+.94,98.17],.052,6);
    for (let i=1;i<=17;i++) box(p,iron,[s*2.03,deck+.32*i,98.17],[.65,.047,.052]);
    for (const a of [1.73,2.33]) {
      bar(p,grey,[s*a,top+.88,97.65],[s*a,top+.88,98.17],.084);
      bar(p,grey,[s*a,top,97.65],[s*a,top+.88,97.65],.084);
    }
    const station = s*4.66;
    ring(p,orange,[station,deck+3.79,97.99],.363,.088,[0,0,0],14);
    for (const t of sides) {
      box(p,white,[station+t*.36,deck+3.79,97.99],[.18,.12,.18]);
      box(p,white,[station,deck+3.79+t*.36,97.99],[.12,.18,.18]);
    }
  }
}

export function bridgeAccess(bridge:THREE.Group,f:Fittings) {
  const { grey,black } = f;
  door(bridge,f,-.81,wing,80.21);
  for (const s of sides) {
    for (const x of [2.2,3.24,4.28]) {
      box(bridge,grey,[s*x,wing+1.54,80.21],[.91,1.06,.07]);
      box(bridge,black,[s*x,wing+1.54,80.26],[.79,.94,.034]);
    }
  }
}

export function upperAccess(p:THREE.Group,f:Fittings) {
  const { grey } = f;
  for (let i=2;i<4;i++) aftWindows(p,f,deck+i*tier);
  door(p,f,0,deck+2*tier,85.23);
  for (const s of sides) {
    rod(p,grey,[s*10.13,deck+tier,85.37],[s*10.13,wing,85.37],.095,6);
    for (let i=1;i<=3;i++) box(p,grey,[s*10.13,deck+tier*i+.27,85.3],[.25,.084,.31]);
    for (let i=0;i<4;i++) stairs(p,f,s,i);
  }
}

// Stack the flights in one direction. Every intermediate deck needs two
// openings onto the inboard passage so the returning flight has headroom.
function stairs(p:THREE.Group,f:Fittings,s:number,i:number) {
  const { white,grey,deckPaint } = f;
  const y = deck+i*tier;
  if (i>0) {
    box(p,white,[11.8*s,y-.13,79.6],[1.48,.24,11.8]);
    box(p,deckPaint,[11.8*s,y,79.6],[1.48,.04,11.8]);
    const walk = (a:number,b:number) => rail(p,white,[12.5*s,y,a],[12.5*s,y,b]);
    walk(73.75,77.3);
    walk(78.5,82.5);
    walk(83.7,85.45);
    for (const z of [73.75,85.45]) rail(p,white,[11.1*s,y,z],[12.5*s,y,z]);
    for (const a of sides) {
      const z = 80.5+2.6*a;
      box(p,white,[13.1*s,y-.09,z],[1.27,.18,1.2]);
      rail(p,white,[12.5*s,y,z+a*.6],[13.62*s,y,z+a*.6]);
      rail(p,white,[13.62*s,y,z-.6],[13.62*s,y,z+.6]);
    }
  }
  for (let j=0;j<11;j++) {
    const t = (j+.5)/11;
    box(p,grey,[13.08*s,y+t*tier,82.5-4*t],[1.01,.085,.386]);
    if (!f.kit.ride) box(p,f.edge,[13.08*s,y+t*tier+.04,82.66-4*t],[.98,.017,.041]);
  }
  for (const a of [12.61,13.56]) {
    bar(p,white,[a*s,y,82.5],[a*s,y+tier,78.5],.14);
    rail(p,white,[a*s,y,82.5],[a*s,y+tier,78.5]);
  }
}
