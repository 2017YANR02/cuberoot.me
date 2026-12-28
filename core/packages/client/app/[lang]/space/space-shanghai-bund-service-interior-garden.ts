import * as THREE from 'three';
import { pavement } from './space-bund-service-kit';
import { floor, pi, sides, type Foyer, type Frame } from './space-shanghai-bund-service-interior-kit';
import type { Vec3 } from './space-state';

function leaf(f: Frame, mat: THREE.Material, reach: number, rise: number, arch: number, width: number,
  steps: number, twist: number) {
  const shape = new THREE.PlaneGeometry(1,1,2,steps);
  const p = shape.getAttribute('position');
  for (let i=0;i<p.count;i++) {
    const t = p.getY(i)+.5, s=p.getX(i)*2;
    const bow = Math.sin(t*pi);
    const w = width*(.035+.965*bow*(1+(t-.5)*.569+.113*Math.sin(15*t+twist)));
    const ridge = Math.abs(s)*w*.216 + twist*t*s*w*.507;
    p.setXYZ(i,reach*t, rise*t+arch*bow+ridge, w*s+width*.28*twist*bow);
  }
  shape.computeVertexNormals();
  f.add(mat,shape);
}

// The entrance photograph has white splayed pots inside and smaller
// aggregate tubs along the bank wall. Neither is an extruded leaf card.
function ceramic({m,contact}: Foyer, f: Frame) {
  contact(f.at(0,0,0),.362,.366);
  f.disc(m.ink,0,.011,0,.134,.022,20);
  f.lathe(m.china,0,0,[[.133,.012],[.151,.016],[.162,.039],[.202,.325],
    [.208,.412],[.211,.437],[.208,.449],[.194,.45],[.192,.438],[.182,.342]],22);
  f.disc(m.umber,0,.379,0,.191,.044,20);
  f.add(m.pearl,new THREE.TorusGeometry(.202,.007,5,24).rotateX(pi/2),0,.449);
}

function fig(k: Foyer, f: Frame, seed: number, scale: number) {
  const {m} = k;
  ceramic(k,f);
  for (let i=0;i<3;i++) {
    const branch = f.place(0,.392,0,i*2.094+seed);
    const h=(1.637-.321*i)*scale;
    const node = (t: number): Vec3 => [
      .036+t*t*(.121+i*.024)+.037*Math.sin(5*t+i), h*t, .036*Math.cos(4*t+i),
    ];
    branch.tube(m.umber,Array.from({length:7},(_,j)=>node(j/6)),.017-i*.002,10,false,6);
    for (let j=0;j<15;j++) {
      const t=.326+j*.0471, theta=seed+2.401*j;
      const twig=branch.place(...node(t),theta);
      const reach=.129+.033*Math.cos(theta);
      twig.bar(m.umber,[0,0,0],[reach,.078,0],.01,false);
      const leafFrame=twig.place(reach-.004,.075,0);
      const mat=(i+j)%7===2?m.shoots:(i+j)%3?m.green:m.pine;
      leaf(leafFrame,mat,.176+.127*(1-t),.029+.147*Math.sin(theta*4.3)+.126*t,.063,.105,5,Math.sin(j));
    }
  }
}

function palm(k: Foyer, f: Frame, seed: number, scale: number) {
  const { m }=k;
  ceramic(k,f);
  for (let i=0;i<10;i++) {
    const frond=f.place(0,.392,0,seed+2.3996*i);
    const reach=.627-.0439*i, h=(.582+i*.096)*scale;
    const node = (t: number): Vec3 => [.021+reach*t*t, h*t+.317*Math.sin(pi*t),.031*t];
    frond.tube(i%2?m.green:m.shoots,Array.from({length:9},(_,j)=>node(j/8)),.007,10,false,5);
    for (let n=0;n<10;n++) for (const s of sides) {
      const t=.305+n*.0684+s*.008;
      const offset = frond.place(...node(t),s*(1.307-.951*t));
      const width = .201-.109*t;
      const mat = (i+n)%4===0 ? m.shoots : (i+n)%3 ? m.green : m.pine;
      leaf(offset,mat,width,(.116-.125*t+.062*scale)*Math.cos(i*1.21)+.029,.041,.019,2,s*.49);
    }
  }
}

function shrub({ court, m }: Foyer, s: number, index: number) {
  const f = court.place(s,pavement,3.828);
  const height=.587+.035*(index%3);
  f.box(m.sill,0,.035,0,.529,.072,.533);
  f.box(m.rust,0,.291,0,.603,.465,.605,.024);
  for (let n=0;n<4;n++) {
    const face=f.place(0,0,0,n*pi/2);
    face.box(m.rust,.025,(height+.481)/2,.277,.556,height-.481,.051);
    face.box(m.rust,.027,height-.012,.277,.559,.024,.059);
  }
  f.box(m.umber,0,.511,0,.518,.038,.518);
  for (let n=0;n<8;n++) {
    const branch = f.place(0,.527,0,n*2.4+index);
    const end=.167+.065*Math.sin(index+n*3.25);
    const h=.136+.135*Math.cos(n*2.11+index)+.124;
    branch.bar(m.pine,[0,0,0],[end,h,0],.014,false);
    for (let i=0;i<6;i++) {
      const t=.476+.097*i;
      const start=branch.place(end*t,h*t,0,Math.sin(2.4*i+n)*1.713);
      const mat=(i*n+index)%5===1?m.shoots:(i+n)%2===0?m.green:m.pine;
      leaf(start,mat,.124+.049*Math.sin(n+i),.027+.109*Math.cos(n*1.71+i*3.013),.065,.039,2,.58);
    }
    if (index%4===1 && n%2===1) {
      for (let j=0;j<5;j++) {
        const bloom = branch.place(end,h,0,j*2*pi/5);
        bloom.oval(index%3?m.coral:m.blush,.025,.012,0,.029,.014,.024,6);
      }
    }
  }
}

export function garden(k: Foyer) {
  const pot = (x: number,d: number) => k.east.place(x,floor,-d);
  palm(k,pot(-7.598,11.343),1.44,1.06);
  palm(k,pot(-7.346,17.082),3.31,.794);
  fig(k,pot(1.269,9.312),.5,1.131);
  fig(k,pot(.403,17.208),4.65,.773);
  fig(k,pot(8.518,11.535),2.12,.972);
  for (const [i,s] of [.433,3.569,6.637,9.633,12.677,15.626,18.754,21.677,24.806,27.915,31.041].entries())
    shrub(k,s,i);
}
