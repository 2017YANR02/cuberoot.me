import * as THREE from 'three';
import { hullX } from './hull-lines';
import { box, mesh, ring, rod, type XYZ } from './kit';
import { bar, deck, rail, sides, type Fittings } from './antonis-fittings';

const edge = (s:number,z:number):XYZ=>[s*(hullX('antonis',z)-.16),deck,z];
const link = new THREE.TorusGeometry(.137,.039,4,8);
const halfTurn = Math.PI/2;

function bowWall(p:THREE.Group,f:Fittings,s:number) {
  const { white,grey,black,kit } = f;
  const zs = kit.detail ? [-112.47,-112,-111,-109.5,-108,-105.5,-103,-101,-98,-94,-90]
    : [-112.47,-111,-107,-100,-90];
  for (let i=1;i<zs.length;i++) {
    const [xa,,za] = edge(s,zs[i-1]), [xb,,zb] = edge(s,zs[i]);
    const yaw = Math.atan2(xb-xa,zb-za), length = Math.hypot(xb-xa,zb-za);
    const x = (xa+xb)/2, z = (za+zb)/2;
    box(p,white,[x,deck+.63,z],[.19,1.26,length+.022],[0,yaw,0]);
    if (!kit.detail) continue;
    box(p,grey,[x,deck+1.28,z],[.265,.067,length+.022],[0,yaw,0]);
    if (i>=2) bar(p,white,[xb-.66*s,deck,zb],[xb-.11*s,deck+1.18,zb],.12);
    if (i===5 || i===8 || i===10) {
      box(p,black,[x,deck+.6,z],[.23,.49,1.12],[0,yaw,0]);
      for (const a of sides) {
        const aperture = ring(p,grey,[x+.14*a*Math.cos(yaw),deck+.6,z-.14*a*Math.sin(yaw)],
          .27,.062,[0,halfTurn+yaw,0],10);
        aperture.scale.x=2.15;
      }
    }
  }
  if (!kit.detail) return;
  // Reinforced inner lips, drainage slots and a pair of small closed leads
  // just below the forward lookout's eye line.
  for (const [z,w] of [[-111.55,.58],[-109.91,.73],[-107.48,.73]]) {
    const x = s*(hullX('antonis',z)-.27);
    const yaw = Math.atan2(s*(hullX('antonis',z+.1)-hullX('antonis',z-.1)),.2);
    box(p,black,[x,deck+.095,z],[.074,.15,w],[0,yaw,0]);
    box(p,grey,[x,deck+.198,z],[.13,.047,w+.12],[0,yaw,0]);
  }
  const z = -111.47;
  const x = s*(hullX('antonis',z)-.35);
  const yaw = Math.atan2(s*(hullX('antonis',z+.1)-hullX('antonis',z-.1)),.2);
  const at:XYZ = [x,deck+.71,z];
  box(p,white,at,[.32,.84,1.25],[0,yaw,0]);
  box(p,black,[x-.134*s,deck+.71,z+.147],[.11,.46,.92],[0,yaw,0]);
  const lip = ring(p,grey,[x-.18*s,deck+.71,z+.196],.247,.082,[0,halfTurn+yaw,0],16);
  lip.scale.x=1.94;
  for (const h of [.31,1.11]) box(p,grey,[x,deck+h,z],[.4,.056,1.32],[0,yaw,0]);
}

function bitts(p:THREE.Group,f:Fittings,x:number,z:number,alongX=false) {
  const { iron,black,edge } = f;
  box(p,iron,[x,deck+.074,z],alongX?[1.97,.146,.72]:[.72,.146,1.97]);
  for (const s of sides) {
    const a = x+(alongX?s*.51:0), b = z+(alongX?0:s*.51);
    rod(p,black,[a,deck+.11,b],[a,deck+.84,b],.197);
    rod(p,edge,[a,deck+.836,b],[a,deck+.908,b],.25);
  }
}

function winch(p:THREE.Group,f:Fittings,s:number,x:number,z:number,anchor:boolean) {
  const { grey,iron,black,edge,rope,kit } = f;
  const y = deck+1.13;
  const drum = (m:THREE.Material,lo:number,hi:number,r:number,n=10) =>
    rod(p,m,[x+s*lo,y,z],[x+s*hi,y,z],r,n);
  box(p,iron,[x,deck+.14,z],[5.09,.28,1.81]);
  drum(rope,-1.65,-.48,.58);
  drum(anchor?black:rope,-.28,.28,.57);
  if (!kit.detail) return;
  drum(iron,-2.26,2.32,.17);
  for (const a of [-1.75,-.41,.34,1.53]) {
    box(p,grey,[x+s*a,deck+.61,z],[.17,1.07,1.27]);
    drum(iron,a-.059,a+.059,.8);
  }
  if (!kit.ride) for (let i=0;i<9;i++) drum(f.rope,-1.61+.126*i,-1.54+.126*i,.598);
  drum(grey,.48,1.39,.52);
  drum(iron,1.72,2.29,.33);
  drum(edge,2.26,2.37,.46);
  drum(black,-2.36,-1.89,.39);
  box(p,grey,[x+.99*s,deck+.82,z+.64],[.58,1.34,.66]);
  for (const a of [.85,1.12]) bar(p,black,[x+a*s,deck+1.44,z+.65],[x+a*s,deck+1.83,z+.57],.054);
  for (const a of [-1.72,.33]) {
    bar(p,iron,[x+a*s,y,z+.72],[x+a*s,y+.56,z+1.07],.052);
    ring(p,f.rim,[x+a*s,y+.58,z+1.08],.193,.029,[halfTurn,0,0],10);
  }
}

// The hawse on the hull is at the same station 3.1 m below the deck.
// Alternating link planes follow the rising chain over the stopper to the gypsy.
function anchorChain(p:THREE.Group,f:Fittings,s:number) {
  const { grey,black,iron } = f;
  const z = -104, x = s*(hullX('antonis',z)-1), end = -96.25;
  winch(p,f,s,x,end,true);
  if (!f.kit.detail) return;
  rod(p,grey,[x,deck,z],[x,deck+.24,z],.553,12);
  rod(p,black,[x,deck+.24,z],[x,deck+.251,z],.43,12);
  ring(p,iron,[x,deck+.241,z],.48,.092,[halfTurn,0,0],14);
  const angle = Math.atan2(1.42,end-z);
  const n = 23;
  for (let j=0;j<=n;j++) {
    const t = j/n, at:XYZ = [x,deck+.31+1.42*t,z+(end-z)*t];
    const m = mesh(p,j===6?f.white:iron,link);
    m.position.set(...at);
    m.rotation.set(-angle,-halfTurn,0);
    if (j%2) m.rotateX(halfTurn);
    m.scale.x=1.79;
    if (f.kit.ride) continue;
    const stud = box(p,iron,at,[.045,.25,.044]);
    stud.quaternion.copy(m.quaternion);
  }
  for (const a of sides) {
    box(p,iron,[x+a*.34,deck+.64,-99.14],[.13,1.26,1.14]);
    box(p,grey,[x+a*.34,deck+1.32,-99.14],[.18,.14,.81]);
  }
  rod(p,f.edge,[x-.54,deck+.79,-99.14],[x+.54,deck+.79,-99.14],.2);
  bar(p,iron,[x,deck+1.71,end],[x,deck+1.28,end+.61],.25);
  bar(p,iron,[x,deck+1.28,end+.61],[x,deck+.27,end+1.1],.25);
  rod(p,black,[x,deck,end+1.1],[x,deck+.3,end+1.1],.39);
}

function sternFlag(p:THREE.Group,f:Fittings) {
  const { white,clear,grey,kit } = f;
  const z = 111.8;
  rod(p,white,[0,deck,z],[0,deck+5.15,z],.088,6,.047);
  box(p,clear,[0,deck+2.32,z+.15],[.26,.3,.23]);
  if (!kit.detail) return;
  box(p,grey,[0,deck+2.13,z+.09],[.34,.09,.43]);
  // Nine stripes and a five-stripe canton on the Greek ensign.
  const blue = kit.paint(0x17579e);
  for (let i=0;i<14;i++) {
    const a = i*.135, b = a+.135;
    const wave = (v:number)=>.093*Math.sin(v*5.82);
    const yaw = Math.atan2(wave(b)-wave(a),b-a);
    for (let j=0;j<9;j++) {
      const light = i<5 && j<5 ? i===2 || j===2 : j%2===1;
      box(p,light?white:blue,[(wave(a)+wave(b))/2,deck+4.87-j*.135-i*.009,z+(a+b)/2],
        [.013,.136,.135/Math.cos(yaw)+.006],[.059,yaw,0]);
    }
  }
}

export function buildMooring(f:Fittings) {
  const { kit,white,iron,grey,rope } = f;
  const bow = kit.part('antonis-bulwark','decks','艏舷墙与带缆桩','Forward bulwarks and bitts',[0,1,-14]);
  const chain = kit.part('antonis-windlass','equipment','起锚机与锚链','Windlasses and anchor chains',[0,9,-4]);
  const stern = kit.part('antonis-mooring','equipment','艉部系泊设备与艉灯','Aft mooring gear and sternlight',[0,4,22]);
  sternFlag(stern,f);
  for (const s of sides) {
    bowWall(bow,f,s);
    anchorChain(chain,f,s);
    winch(stern,f,s,5.36*s,104.1,false);
    if (!kit.detail) continue;
    for (const z of [-101.14,-95.3,-91.86]) bitts(bow,f,s*(hullX('antonis',z)-1.85),z);
    bitts(bow,f,s*2.67,-106.4,true);
    for (const z of [75.7,100.3,106.75]) bitts(stern,f,s*(hullX('antonis',z)-1.26),z);
    bitts(stern,f,s*7.57,110.79,true);
    const zs = [71,79,88,95,100,104,107,109,111,112,112.41];
    for (let i=1;i<zs.length;i++) rail(stern,white,edge(s,zs[i-1]),edge(s,zs[i]));
    const [x,,z] = edge(s,112.41);
    rail(stern,white,[x,deck,z],[0,deck,z]);
    for (const a of [2.98,8.97]) {
      const x = a*s;
      box(stern,grey,[x,deck+.12,109.07],[1.04,.24,1.06]);
      rod(stern,iron,[x,deck+.24,109.07],[x,deck+1.2,109.07],.35);
      rod(stern,f.edge,[x,deck+1.2,109.07],[x,deck+1.29,109.07],.43);
    }
    bar(stern,rope,[4.26*s,deck+1.59,104.1],[2.55*s,deck+.57,109.04],.099);
    bar(stern,rope,[2.55*s,deck+.57,109.04],[1.87*s,deck+.17,107.54],.099);
    for (let i=0;i<(kit.ride ? 1 : 4);i++) ring(stern,rope,[1.34*s,deck+.08+i*.09,107.49],.56,.054,[halfTurn,0,0],12);
    box(stern,grey,[s*9.38,deck+.35,101.34],[2.13,.71,1.2]);
    box(stern,white,[s*9.38,deck+.74,101.34],[2.27,.13,1.32]);
  }
}
