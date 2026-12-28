import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { arch } from './space-bund-shanghai-club-kit';
import { bays, type Woodwork } from './space-shanghai-bund-club-bar-kit';
import type { Vec3 } from './space-state';

// The gold foil stops at the shoulder. A faceted bottle has an actual neck
// and foot, with a separate curved paper band facing the seats.
function bottle(k: Woodwork, x: number, y: number, z: number, seed: number) {
  const { m, add, turn, strip } = k;
  const r = .036+.009*(.5+.5*Math.sin(seed*15.337));
  const h = .237+.085*(.5+.5*Math.cos(seed*13.792));
  const finish = [m.piano,m.tea,m.walnut,m.olive,m.tea,m.aqua,m.olive][seed%7];
  const neck = .35*r, shoulder = h*(seed%3===0 ? .52:.623);
  const n = seed%4===1 ? 4:6;
  turn(finish,x,y,z,[[r,0],[r,shoulder],[neck,shoulder+.038],[neck,h]],1,n);
  add(seed%3===0 ? m.wenge:m.gold,new THREE.CircleGeometry(neck*1.05,n).rotateX(-pi/2),x,y+h+.001,z);
  const at = (t:number,b:boolean): Vec3 => {
    const a = (t-.5)*1.94;
    return [x+(r+.002)*Math.sin(a),y+h*(b ? .464:.146),z+(r+.002)*Math.cos(a)];
  };
  strip([m.washed,m.shell,m.gold,m.cabernet,m.grey][seed%5],3,at);
  if (seed%2===0) {
    k.sheet(m.gold,x,y+h-.023,z+neck+.001,neck*1.73,.035);
    k.sheet(m.wenge,x,y+h*.326,z+r+.004,r*.871,.018);
  }
}

function light(k: Woodwork, x: number, i: number) {
  const { m, place, box, archTrim, plaque, sheet } = k;
  place(x,0,.229,0,()=>{
    plaque(m.wenge,arch(0,1.116,1.042,2.821,.928),.015);
    plaque(m.frost,arch(0,.98,1.236,2.767,.848),.041);
    for (const r of [.993,1.074]) archTrim(r<1 ? m.walnut:m.wenge,0,2.77,.051,r,r*.859,.076);
    for (const d of both) {
      box(m.walnut,d*1.037,1.892,.072,.138,1.922,.143);
      box(m.maple,d*1.025,2.083,.152,.024,1.521,.028);
      box(m.wenge,d*.489,2.366,.084,.091,2.255,.141);
      box(m.walnut,d*.411,3.279,.093,.826,.057,.093);
    }
    box(m.wenge,0,2.426,.093,.048,2.372,.121);
    box(m.wenge,0,2.803,.121,2.063,.104,.126);
    box(m.walnut,0,1.202,.059,2.153,.127,.317);
    for (const y of [1.688,2.203]) {
      box(m.wenge,0,y,.098,1.997,.044,.146);
      box(m.gold,0,y+.008,.178,1.982,.011,.014);
    }
    // A few decanters seen in silhouette against the patterned fanlight.
    for (let j=0;j<12;++j) {
      const dx = ((j%4)-1.5)*.499, y = [1.266,1.71,2.225][Math.floor(j/4)];
      bottle(k,dx,y,j<4 ? .157:.114,31*i+j);
      if (i===1) k.disc(m.gold,dx,y+.013,.131,.068,.026,.059,.79,6);
    }
    sheet(m.walnut,0,1.067,.223,2.116,.102);
  });
}

function casework(k: Woodwork, x: number, index: number) {
  const { m, place, box, sheet, border, turn } = k;
  place(x,0,.103,0,()=>{
    box(m.walnut,0,1.494,.15,1.374,2.994,.351);
    box(m.wenge,0,.497,.334,1.418,.986,.38);
    box(m.wenge,0,2.913,.336,1.448,.263,.401);
    for (const [y,w,d,h] of [[.107,1.469,.612,.147],[.912,1.491,.643,.126],
      [.998,1.522,.669,.071],[2.735,1.48,.572,.101],[3.054,1.499,.593,.071],[3.135,1.584,.631,.108]]) {
      box(m.walnut,0,y,d*.5,w,h,d);
    }
    for (const s of both) {
      border(m.walnut,s*.316,.499,.528,.556,.587,.038,.024);
      box(m.gold,s*.089,.552,.572,.03,.126,.041);
      box(m.wenge,s*.631,1.873,.386,.172,1.703,.369);
      box(m.maple,s*.621,1.849,.576,.024,1.704,.031);
      const u = s*.692;
      turn(m.walnut,u,.975,.4,[[.132,0],[.086,.068],[.074,1.638],[.127,1.742]],1,7);
      k.line(m.walnut,[s*.012,3.186,.481],[s*.267,3.231,.481],.059);
    }
    // Grille in the deep frieze. Straight raised diagonal fillets terminate
    // against the top and bottom rails of each cupboard.
    sheet(m.piano,0,2.919,.541,1.304,.167);
    for (let i=-6;i<=6;++i) {
      for (const s of both) {
        const a = .092*i;
        k.plaque(m.walnut,[[a-.081,2.919-s*.08],[a-.062,2.919-s*.08],
          [a+.081,2.919+s*.08],[a+.062,2.919+s*.08]],.556+.002*s);
      }
    }
    turn(m.wenge,0,3.173,.479,[[.05,0],[.032,.055],[.071,.094],[.038,.138],[.009,.249]],1,8);
    for (let i=0;i<3;++i) {
      const y = 1.069+i*.544;
      box(m.walnut,0,y-.031,.406,1.226,.061,.397);
      sheet(m.glow,0,y+.474,.451,1.127,.022);
      sheet(m.washed,0,y+.236,.33,1.113,.459,false,.254);
      for (const s of both) {
        for (let j=0;j<3;++j) {
          const u = (j-1)*.373+s*.078;
          bottle(k,u,y+.001,.435+.016*Math.cos(i+index+j),index*19+i*6+j*2+(s>0?1:0));
        }
      }
    }
    for (const s of both) box(m.wenge,s*.193,1.881,.548,.043,1.712,.094);
    box(m.gold,0,2.69,.562,1.231,.028,.037);
    k.pane(0,1.865,.533,1.106,1.669);
  });
}

function bank(k: Woodwork, low: number, high: number, j: number, centre = false) {
  const { m, box, border } = k;
  const x = (low+high)*.5, w = high-low;
  if (!centre) {
    const n = Math.max(2,Math.round(w/.523));
    for (let i=0;i<n;++i) {
      const a = low+(i+.5)*w/n;
      for (const y of [1.676,2.564]) {
        border(m.walnut,a,y,.065,w/n-.027,.826,.031,.02);
        k.sheet(m.walnut,a,y,.068,w/n-.097,.749);
      }
    }
  }
  box(m.walnut,x,.445,.362,w,.863,.584);
  border(m.wenge,x,.527,.659,w-.102,.474,.042,.025);
  box(m.wenge,x,.883,.427,w+.014,.112,.632);
  box(m.glow,x,.933,.47,w-.008,.019,.49);
  box(m.walnut,x,1.027,centre ? .324:.264,w,.16,centre ? .412:.341);
  box(m.gold,x,1.114,centre ? .325:.274,w,.02,centre ? .418:.292);
  const n = Math.min(15,Math.floor(w/.134));
  for (let i=0;i<n;++i) {
    const u = low+(i+.5)*w/n;
    bottle(k,u,.945,.58+.012*Math.sin(i*6+j),99*j+i);
    if ((i+j)%3===0) bottle(k,u+.026,1.123,centre ? .47:.346,13*j+i);
  }
}

export function cases(k: Woodwork) {
  const cabinets = [10.77,14.43,18,21.57,25.23,28.8,32.37,36.03];
  cabinets.forEach((x,i)=>casework(k,x,i));
  bays.forEach((x,i)=>light(k,x,i));
  for (let i=1;i<cabinets.length;++i) {
    bank(k,cabinets[i-1]+.757,cabinets[i]-.757,i,i%3===1);
  }
  for (const [lo,hi] of [[8.05,9.998],[36.807,42.214]]) {
    const w = hi-lo, n = Math.round(w/.851);
    for (let i=0;i<n;++i) {
      const x = lo+w*(i+.5)/n;
      k.border(k.m.walnut,x,1.751,.064,w/n-.064,2.536,.048,.031);
      k.sheet(k.m.walnut,x,1.735,.075,w/n-.198,2.377);
    }
    k.box(k.m.walnut,(lo+hi)/2,.194,.102,w,.189,.141);
  }
}
