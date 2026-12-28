import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { panel, type Face } from './space-shanghai-block';
import { along, halfWidth as width, roof, stations, exhibit, type Gallery, type Finish } from './space-shanghai-sh-tower-base-kit';

const {first, second, third, fourth, last} = stations;
const route = [0, 8, 17, 26, first];
for (let i=1; i<=28; i++) route.push(first + (second-first)*i/28);
route.push(second+2, third-2, third);
for (let i=1; i<=28; i++) route.push(third + (fourth-third)*i/28);
route.push(fourth+5, fourth+14, last);

// A moulded ceramic wall rises past the display rail into the ceiling cove.
// At the two long turns its front and back have quite different radii.
function walls({q}:Gallery) {
  type Section = [y:number,d:number,m:Finish];
  function section(full:boolean):Section[] {
    const path:Section[] = [[0,.024,'ink'],[.1,.024,'ink']];
    const fold=(a:number,b:number,n:number) => {
      for (let j=0;j<n;j++) {
        const h=(b-a)/n, t=a+h*j;
        const d=(y:number)=>.04+.78*Math.pow(Math.max(0,(y-3.73)/1.1),2.3);
        path.push([t+h*.29,d(t)+.052,'white'],[t+h*.83,d(t)+.058,'white'],[t+h,d(t+h)+.003,'white']);
      }
    };
    if (full) fold(.1,roof,18);
    else {
      fold(.1,1.07,4);
      path.push([1.09,.086,'white'],[1.12,.086,'light'],[1.12,.003,'ink'],
        [2.06,.003,'felt'],[2.06,.086,'ink'],[2.09,.086,'light'],[2.11,.045,'white']);
      fold(2.11,roof,11);
    }
    return path;
  }
  const solid=section(true), slotted=section(false);
  for (let i=1;i<route.length;i++) {
    const start=route[i-1], end=route[i];
    const a=along(start,0,-width),b=along(start,0,width),c=along(end,0,width),d=along(end,0,-width);
    q.floor.quad(a,b,c,d,start,0,end,width*2);
    q.ink.quad(along(start,roof,-width),along(end,roof,-width),along(end,roof,width),along(start,roof,width));
    for (const side of [-1,1]) {
      const plan=side===-1 && start>=17 && start<second+.01 ? slotted : solid;
      const p=side<0?start:end, r=side<0?end:start;
      for (let j=1;j<plan.length;j++) {
        const [y,v]=plan[j-1], [z,w,m]=plan[j];
        q[m].quad(along(p,y,side*(width-v)),along(r,y,side*(width-v)),
          along(r,z,side*(width-w)),along(p,z,side*(width-w)),p,y,r,z);
      }
    }
  }
  // Close the two profile returns only at the ends of the exhibit strip.
  for (const s of [17,second]) {
    q.ink.strut(along(s,.1,-width+.06),along(s,4.2,-width+.06),.156,4,.123);
  }
}

// Open black cell baffle ceiling. Span the straight runs with a single rail,
// segment only the turns. Downlights are authored fittings, not new scene lights.
function ceiling({q,g,m}:Gallery) {
  const railStations=route.filter(s=>s===0||s===last||(s>=first&&s<=second)||(s>=third&&s<=fourth));
  for(let j=-8;j<=8;j++) {
    q.felt.chain(railStations.map(s=>along(s,roof-.098,.398*j)),.028,4,false,.142);
  }
  for(let s=.214;s<last;s+=.407) {
    q.felt.strut(along(s,roof-.091,-3.45),along(s,roof-.091,3.45),.028,4,.14);
  }
  for(let s=2.5;s<last;s+=3.4) {
    if(s>117 && s<127)continue;
    for(const side of [-1,1]) {
      const t=2.59*side;
      g.add(new THREE.CylinderGeometry(.107,.118,.184,8,1,true),m.ink,along(s,4.553,t));
      g.add(new THREE.CircleGeometry(.089,8).rotateX(Math.PI/2),m.light,along(s,4.468,t));
    }
  }
  for(const [s,t] of [[26.6,-2.92],[second+7.5,-2.92],[98.4,2.92]]) {
    // The three photometric origins are 5 cm below the centres of these lenses.
    g.add(new THREE.CylinderGeometry(.171,.154,.226,14,1,true),m.ink,along(s,4.496,t));
    g.add(new THREE.CircleGeometry(.145,14).rotateX(Math.PI/2),m.light,along(s,4.39,t));
  }
}

// The ceiling image is a static abstract ribbon. Accumulate real arc lengths
// to keep its illuminated centreline at 90 m even where the screen snakes.
export function screenPath() {
  const pts:{s:number; t:number; length:number}[] = [];
  let prev=along(12,4.24);
  for(let i=0;i<=240;i++){
    const s=12+i*.44, t=.705*Math.sin((s-12)*Math.PI*7/90);
    const p=along(s,4.24,t);
    const ds=Math.hypot(p[0]-prev[0],p[2]-prev[2]);
    const length=pts.length?pts[pts.length-1].length:0;
    if(length+ds>=90) {
      const a=pts[pts.length-1],u=(90-length)/ds;
      pts.push({s:a.s+(s-a.s)*u,t:a.t+(t-a.t)*u,length:90});
      break;
    }
    pts.push({s,t,length:length+ds});
    prev=p;
  }
  return pts;
}

function canopy({q}:Gallery) {
  const pts=screenPath();
  const colors:Finish[]=['blue','jade','pink','red','indigo','yellow'];
  const sample=(i:number,j:number):Vec3=>{
    const {s,t,length:r}=pts[i];
    const v=Math.sin(.21*r)*.08;
    const x=[-.757,-.66,-.48+v,-.46+v,.024+v,.26+v,.61,.757][j];
    return along(s,4.24-.022*(1-x*x),t+x);
  };
  for(let i=1;i<pts.length;i++) {
    const j=Math.floor(pts[i].length/9.2);
    const palette:Finish[]=['milk',colors[(j+3)%6],'milk',colors[j%6],'milk',colors[(j+1)%6],'milk'];
    for(let k=0;k<palette.length;k++) {
      q[palette[k]].quad(sample(i-1,k),sample(i,k),sample(i,k+1),sample(i-1,k+1));
    }
    for(const side of [-1,1]) {
      const t=side*.757, a=pts[i-1], b=pts[i];
      const w=side>0?a:b,v=side>0?b:a;
      q.ink.quad(along(w.s,4.226,w.t+t),along(v.s,4.226,v.t+t),along(v.s,4.34,v.t+t),along(w.s,4.34,w.t+t));
      if(i%8===4)q.silver.strut(along(b.s,4.29,b.t+t*.88),along(b.s,roof,b.t+t*.88),.017);
    }
  }
}

function rails({q}:Gallery) {
  // Four nested ribbons form real queue lanes along the display wall.
  // At either end all lanes reconnect to the common public floor.
  for(const [j,t] of [-1.84,-.38,1.08,2.54].entries()) {
    const from=18+j*.92, to=66-j*.79;
    const n=Math.ceil((to-from)/.93);
    const path:Vec3[]=[];
    for(let i=0;i<=n;i++) {
      const s=from+i/n*(to-from);
      const p=along(s,1.025,t);
      path.push(p);
      if(i===0||i===n||i%3===0)q.silver.strut(along(s,.036,t),p,.027);
      if(!i)continue;
      const u=from+(i-1)/n*(to-from);
      q.case.quad(along(u,.063,t),along(s,.063,t),along(s,1,t),along(u,1,t));
      q.ink.strut(along(u,.04,t),along(s,.04,t),.082,4,.081);
    }
    q.silver.chain(path,.061,6);
  }
}

// Structural column deliberately left a plain exposed finish in the gallery.
function columns({g,m,q}:Gallery) {
  for(const s of [18.8,65.67]) {
    // Flare only outside the open path at the ends of the queue.
    const t=3.256;
    const section:THREE.Vector2[]=[];
    for(let i=0;i<=15;i++) {
      const r=.593+.818*(i/15)**5;
      section.push(new THREE.Vector2(r,.12+i*.303),new THREE.Vector2(r+.066,.183+i*.303),
        new THREE.Vector2(r+.062,.286+i*.303),new THREE.Vector2(r+.02,.361+i*.303));
    }
    g.add(new THREE.LatheGeometry(section,20),m.white,along(s,0,t));
    g.add(new THREE.CylinderGeometry(.622,.622,.122,20,1,true),m.ink,along(s,.061,t));
  }
  const f:Face=exhibit(second+11,1,2.95);
  panel(g,f,[1.16,4.78,1.12],[0,2.39,0],m.stone);
  panel(g,f,[1.191,.12,1.141],[0,.06,0],m.ink);
  // The 1/387 inscription is laid out as a fraction on the raw concrete.
  const slash=(a:number,b:number,c:number,d:number)=>q.milk.strut(f(a,b,.571),f(c,d,.571),.033);
  const digits=[[[0,0,0,.27],[-.059,.202,0,.27]],[[0,0,.133,0],[.133,0,.133,.279],[.133,.279,0,.279],[.133,.139,.028,.139]],
    [[0,0,.131,0],[.131,0,.131,.279],[.131,.279,0,.279],[0,.279,0,0],[0,.139,.131,.139]],[[0,.279,.146,.279],[.146,.279,.012,0]]];
  for(const [i,digit] of digits.entries()) {
    const x=[-.299,-.172,.02,.211][i], y=i===0?1.79:1.526;
    for(const [a,b,c,d] of digit)slash(x+a,y+b,x+c,y+d);
  }
  slash(-.333,1.487,-.121,2.105);
}

export function galleryHall(k:Gallery) {
  walls(k);
  ceiling(k);
  canopy(k);
  rails(k);
  columns(k);
}
