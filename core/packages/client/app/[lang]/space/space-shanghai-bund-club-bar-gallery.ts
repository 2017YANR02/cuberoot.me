import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { arch, rect } from './space-bund-shanghai-club-kit';
import { riverPanels } from './space-shanghai-bund-club-bar-jazz';
import type { Woodwork } from './space-shanghai-bund-club-bar-kit';
import type { Point } from './space-shanghai-block';

// The club's stair landing and the gallery abut the existing marble floor
// at its actual rear edge. The west end follows the slightly oblique lot.
const start = 29.8125, first = 30.16, step = 4.14, half = 2.161;
const spring = 3.073, rise = 1.165;
export function diamonds(k: Woodwork, x: number, d: number, w: number, h: number, y = .005) {
  const n = Math.max(1,Math.round(h/.599)), rows = Math.max(1,Math.round(w/.599));
  const dx = w/rows, dz = h/n;
  const pos: number[] = [];
  for (let i=0;i<rows;++i) {
    const u = x-w/2+(i+.5)*dx;
    for (let j=0;j<n;++j) {
      const z = d-h/2+(j+.5)*dz;
      pos.push(u-dx/2,y,z,u,y,z+dz/2,u+dx/2,y,z, u+dx/2,y,z,u,y,z-dz/2,u-dx/2,y,z);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));
  geo.computeVertexNormals();
  k.add(k.m.piano,geo);
}

function sconce(k: Woodwork) {
  const { m, box, line, disc } = k;
  box(m.bronze,0,2.219,.049,.141,.409,.097);
  line(m.gold,[0,2.079,.079],[0,2.145,.263],.023);
  disc(m.gold,0,2.162,.264,.068,.064,.068,1,7);
  disc(m.glow,0,2.334,.264,.096,.274,.096,.79,9);
  disc(m.gold,0,2.481,.264,.079,.025,.079,1,7);
}

function pilaster(k: Woodwork) {
  const { m, box } = k;
  box(m.shell,0,1.526,.083,.413,3.027,.207);
  box(m.piano,0,.111,.101,.486,.217,.257);
  box(m.plaster,0,.251,.108,.497,.094,.241);
  box(m.plaster,0,2.738,.136,.476,.298,.282);
  box(m.shell,0,2.934,.143,.574,.137,.309);
  box(m.washed,0,3.032,.147,.62,.067,.337);
  k.place(0,0,.182,0,()=>sconce(k));
}

export function closedDoor(k: Woodwork) {
  const { m, box, sheet, border } = k;
  box(m.wenge,0,1.345,.06,1.634,2.69,.128);
  box(m.walnut,0,2.683,.096,1.911,.119,.206);
  box(m.gold,0,2.61,.093,1.691,.025,.157);
  for (const s of both) {
    box(m.walnut,s*.832,1.305,.083,.141,2.61,.186);
    for (const [y,h] of [[.464,.671],[1.757,1.37]]) {
      sheet(m.walnut,s*.379,y,.132,.626,h);
      border(m.maple,s*.379,y,.135,.644,h+.014,.043,.022);
    }
    box(m.gold,s*.108,1.097,.192,.039,.262,.042);
  }
}

function consoleTable(k: Woodwork) {
  const { m, box, turn } = k;
  box(m.walnut,0,.814,.299,1.695,.14,.532);
  box(m.shell,0,.909,.302,1.781,.051,.568);
  box(m.gold,0,.796,.57,1.662,.022,.018);
  for (const s of both) for (const z of [.109,.461]) {
    turn(m.wenge,s*.697,0,z,[[.048,0],[.028,.081],[.061,.519],[.034,.635],[.072,.769]],1,6);
  }
  turn(m.aqua,0,.931,.278,[[.106,0],[.132,.199],[.063,.28],[.059,.411]],1,8);
  for (let j=0;j<9;++j) {
    const a = j*2.4, x=.201*Math.sin(a), z=.278+.157*Math.cos(a), y=1.578+.135*Math.cos(2*a);
    k.line(m.leaf,[0,1.189,.278],[x,y,z],.008);
    k.add(j%3 ? m.shell:m.petal,new THREE.IcosahedronGeometry(.079),x,y,z);
  }
}

function corridor(k: Woodwork, back: number, d: number, slope: number) {
  const { m, box, sheet, border, place, strip } = k;
  const length = back-start;
  const x = (start+back)/2;
  k.slab(m.shell,[[start,d-half],[back-slope*half,d-half],[back+slope*half,d+half],[start,d+half]],-.161,.161);
  diamonds(k,x,d,length-.628,3.036);
  for (const s of both) {
    sheet(m.piano,x,.005,d+s*1.623,length-.256,.151,true);
    sheet(m.piano,x,.005,d+s*1.807,length,.047,true);
    sheet(m.piano,x+s*(length-.487)/2,.006,d,.127,3.094,true);
  }
  const vault = (v: number, h: number, t: number): [number,number,number] =>
    [v,spring+(rise-h)*Math.sin(pi*t),d+(half-h)*Math.cos(pi*t)];
  for (let i=0;i<6;++i) {
    const c = first+(i+.5)*step;
    const a = i ? c-step/2:start-.116, b = i===5 ? back:c+step/2;
    strip(m.plaster,16,(t,end)=>vault(end ? b:a,0,t));
    if (i%2) {
      k.disc(m.bronze,c,4.032,d,.023,.413,.023,1,7);
      k.disc(m.gold,c,3.815,d,.209,.053,.209,1,10);
      k.turn(m.glow,c,3.804,d,[[.021,-.439],[.167,-.356],[.252,-.143],[.184,-.003]],1,11);
      k.disc(m.bronze,c,3.378,d,.052,.059,.052,1,6);
    }
    for (const s of both) {
      place((a+b)/2,0,d+s*half,s<0 ? 0:pi,()=>{
        box(m.plaster,0,1.526,-.052,b-a,3.124,.136);
        box(m.piano,0,.099,.039,b-a,.181,.085);
        box(m.shell,0,.627,.034,b-a,.874,.067);
        box(m.washed,0,1.086,.045,b-a,.068,.108);
        box(m.shell,0,1.146,.052,b-a,.075,.154);
        box(m.shell,0,3.032,.066,b-a,.113,.161);
        if ((i+(s<0 ? 1:3))%4===0) {
          closedDoor(k);
        } else {
          border(m.washed,0,2.039,.029,3.112,1.571,.053,.019);
          border(m.washed,0,.617,.071,3.081,.666,.051,.022);
          riverPanels(k,0,1.995,.099,i%2===0,i+(s<0 ? 0:1));
          if ((i===2&&s>0)||(i===4&&s<0)) consoleTable(k);
        }
      });
    }
  }
  for (let i=0;i<=6;++i) {
    const c = first+step*i;
    for (const s of both) place(c,0,d+s*half,s<0 ? 0:pi,()=>pilaster(k));
    for (const j of [-1,1]) {
      strip(m.washed,16,(t,e)=>vault(c+j*(e ? .147:.222),e ? .099:.001,j>0 ? t:1-t));
    }
    strip(m.shell,16,(t,e)=>vault(c+(e ? .148:-.148),.099,t));
  }
}

function hallThreshold(k: Woodwork) {
  const { m, place, box, archTrim } = k;
  place(start-.078,0,17.052,-pi/2,()=>{
    for (const s of both) {
      box(m.walnut,s*.962,1.38,-.134,.066,2.773,.283);
      box(m.wenge,s*1.057,1.362,.04,.148,2.792,.134);
      box(m.shell,s*1.116,1.398,.051,.111,2.817,.193);
    }
    box(m.walnut,0,2.803,-.049,2.114,.097,.401);
    box(m.shell,0,2.872,.077,2.346,.064,.195);
    k.plaque(m.frost,arch(0,.957,2.933,2.933,.673),.047);
    archTrim(m.walnut,0,2.923,.051,.983,.709,.089);
  });
  box(m.walnut,29.451,3.102,17.052,.053,.224,1.279);
  place(29.412,3.121,17.052,pi/2,()=>k.sign('PEACOCK ALLEY',0,0,0,1.104,.096));
}

export function gallery(k: Woodwork, rear: Point, slope: number) {
  const [back, centre] = rear;
  corridor(k,back,centre,slope);
  hallThreshold(k);
  // Keep the frame on the club side of the survey line, including the
  // 880 mm deep stone reveal already present around the transom.
  k.place(back,0,centre,pi/2-Math.atan(slope),()=>{
    const { m, box } = k;
    for (const s of both) {
      const w = half-.9965;
      box(m.plaster,s*(half-w/2),2.109,.097,w,4.32,.146);
      box(m.shell,s*1.124,1.604,.161,.215,3.204,.271);
      box(m.walnut,s*.987,1.61,.155,.071,3.234,.307);
      box(m.gold,s*.941,1.602,.25,.021,3.197,.081);
    }
    k.plaque(m.plaster,rect(0,2.114,3.849,4.362),.088);
    box(m.walnut,0,3.154,.16,2.177,.107,.267);
    box(m.gold,0,3.082,.213,2.103,.025,.139);
    box(m.shell,0,3.871,.309,2.124,.048,.598);
  });
}
