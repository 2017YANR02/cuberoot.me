import * as THREE from 'three';
import { wall, type Plan } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { court, frontDoor as face, gallery, grid, lobby, pi, signs, tau, type Kit } from './space-shanghai-new-shanghai-kit';
import { flowerUrn } from './space-shanghai-new-shanghai-planting';

// Thirteen risers lead to the three entrance bays. Leave the mapped
// driveway outside the stair and taper the paving beside Dongcheng Road.
export function arrival(k: Kit) {
  const { m, box, fill, slab } = k;
  const site: Plan = [
    [-42.429,-26.55], [-31.8,-27.42], [-31.43,-28.239], [18.51,-31.996],
    [23.33,-31.43], [25.96,-28.109], [27.22,-3], [27.673,32.174], [-42.429,33.232],
  ];
  slab(m.paving,site,-.026,court);
  const platform: Plan = [
    [-37.24,-20.9], [-31.24,-20.9], [-31.24,-27.84], [11.2,-27.84],
    [11.2,-24.28], [18.591,-24.28], [18.591,-20.873], [22.25,-20.873],
    [22.25,20.873], [18.591,20.873], [18.591,24.28], [11.2,24.28],
    [11.2,21.875], [-37.24,21.875],
  ];
  slab(m.umber,platform,court-.031,lobby-.125);
  slab(m.stone,platform,lobby-.127,lobby-.017);
  fill(m.stone,18.39,lobby-.031,-12.019,22.25,lobby,12.019);
  const step = .32, outer = 22.25 + 13*step;
  for (let i = 0; i < 13; i++) {
    const x = outer-i*step, h = court+(i+1)*.16;
    fill(m.umber,x-step,court-.021,-12.03,x,h,12.03);
    m.stone.strut([x,h-.016,-12.032],[x,h-.016,12.032],.046,4,.033);
  }

  for (const s of signs) {
    // Shallow pools and a pair of tall bronze flower vessels on each side.
    const z = s*16.45;
    box(m.black,20.395,lobby+.049,z,3.68,.164,8.786);
    m.pool.quad([18.726,lobby+.154,z-4.18],[18.726,lobby+.154,z+4.18],
      [22.074,lobby+.154,z+4.18],[22.074,lobby+.154,z-4.18]);
    for (const t of signs) {
      box(m.stone,20.395+t*1.758,lobby+.164,z,.186,.148,8.811);
      box(m.stone,20.395,lobby+.164,z+t*4.296,3.364,.148,.208);
    }
    for (const u of [3.71,10.617]) flowerUrn(k,21.364,lobby,s*u);
    // Joint lines flank the open court without entering the mapped roads.
    for (let i = 0; i < 3; i++) {
      const u = 21.32+i*.227;
      box(m.umber,19.31,court+.003,s*u,15.47,.008,.084);
    }
  }
  ringSculpture(k);
  portico(k);
  canopy(k);
}

// Five canted hollow castings on a bevelled stone plinth. The radius and
// the slope of each face are independent so the openings read from below.
function ringSculpture({g,m,box}: Kit) {
  const x = 25.047;
  const plinth = (dx: number, dz: number): Plan => [[x-dx,-dz],[x+dx,-dz],[x+dx,dz],[x-dx,dz]];
  box(m.umber,x,1.334,0,2.412,2.37,2.802);
  wall(g,plinth(1.206,1.401),2.519,3.152,m.stone.material,plinth(.944,1.138));
  box(m.black,x,3.175,0,1.9,.046,2.289);
  const links = [
    [3.899,1.144,.984,-.406,.023], [5.097,1.235,-.74,.423,-.016],
    [6.246,1.214,1.209,.286,.076], [7.295,1.192,-.955,-.333,-.049],
    [8.651,1.088,1.208,.866,.031],
  ];
  for (const [y,r,angle,tilt,shift] of links) {
    const shape = new THREE.Shape(), gap = new THREE.Path();
    shape.absarc(0,0,r,0,tau,false);
    gap.absarc(0,0,r-.234,0,tau,true);
    shape.holes.push(gap);
    const part = new THREE.ExtrudeGeometry(shape,{depth:.227,bevelThickness:.029,bevelSize:.031,bevelSegments:1,curveSegments:18});
    part.translate(0,0,-.1135).rotateX(angle).rotateZ(tilt).rotateY(pi/2);
    g.add(part,m.chrome.material,[x,y,shift]);
  }
}

function portico({ m, box, drum, label }: Kit) {
  const head=grid(0)-.11;
  // Keep the interstitial floor cavity behind its reflective transom.
  sheet(m.jade,face,gallery-.329,head,-10.5,10.5,18.379,0,.058,14,.938);
  box(m.alloy,19.126,head-.018,0,1.465,.167,21.002);
  for (const u of [-8.85,-2.95,2.95,8.85]) {
    box(m.ashlar,19.025,(lobby+head)/2,u,1.231,head-lobby,1.251);
    box(m.umber,19.025,lobby+.139,u,1.259,.28,1.274);
  }
  for (const s of signs) {
    const u = s*5.9;
    // Sliding leaves parked behind the fixed sidelights, clear to the sky
    // lobby on both sides of the revolving drum.
    for (const t of signs) {
      const z=u+t*1.73;
      box(m.dark,18.481,lobby+1.348,z+t*.552,.139,2.722,.066);
      sheet(m.clear,face,lobby+.02,lobby+2.688,z-.553,z+.553,18.419);
      sheet(m.clear,face,lobby+.02,lobby+2.688,z-.581,z+.581,18.533);
      for (const d of signs) box(m.chrome,18.537,lobby+1.347,z+d*.581,.065,2.68,.062);
      box(m.red,18.578,lobby+1.217,z,.009,.057,1.12);
      box(m.alloy,18.553,lobby+.079,z,.061,.148,1.185);
      box(m.chrome,18.612,lobby+1.146,z-t*.443,.039,.679,.047);
      for(const d of signs) box(m.chrome,18.574,lobby+1.146+d*.252,z-t*.443,.087,.031,.035);
    }
    box(m.alloy,18.478,lobby+2.776,u,.208,.186,4.722);
    box(m.dark,18.467,lobby+3.018,u,.154,.296,.613);
    sheet(m.clear,face,lobby+2.843,head,u-2.325,u+2.325,18.445);
    sheet(m.clear,face,lobby,head,Math.min(s*9.48,s*10.5),Math.max(s*9.48,s*10.5),18.425);
    for (const t of signs) {
      box(m.dark,18.463,lobby+4.977,u+t*.768,.089,4.329,.053);
    }
    box(m.ashlar,19.121,lobby+3.042,s*10.399,1.449,6.081,.185);
  }
  for (const y of [lobby+3.528,lobby+5.311]) box(m.alloy,18.439,y,0,.117,.066,20.85);
  sheet(m.clear,face,lobby+2.899,head,-2.326,2.326,18.449);
  for (const s of signs) {
    sheet(m.clear,face,lobby,lobby+2.903,Math.min(s*1.69,s*2.337),Math.max(s*1.69,s*2.337),18.443);
    box(m.dark,18.452,lobby+4.991,s*.77,.105,4.314,.047);
    const a = s > 0 ? 0 : pi;
    for (let j=0;j<12;j++) {
      const p = (n: number,h: number): [number,number,number] => {
        const t = a+(n-6)*.151;
        return [18.441+1.656*Math.sin(t),lobby+h,1.656*Math.cos(t)];
      };
      m.clear.quad(p(j,0),p(j,2.659),p(j+1,2.659),p(j+1,0));
      m.alloy.strut(p(j,.083),p(j+1,.083),.066,4,.153);
      if (j%6===0) m.chrome.strut(p(j,0),p(j,2.659),.074);
      if (j===11) m.chrome.strut(p(12,0),p(12,2.659),.074);
    }
  }
  drum(m.chrome,18.441,lobby+2.784,0,1.731,.342,1.731,36);
  drum(m.lamp,18.441,lobby+2.61,0,1.612,.018,1.612,28);
  drum(m.dark,18.441,lobby+1.318,0,.107,2.638,.107,10);
  for(let i=0;i<3;i++) {
    const a=i*tau/3+.145, dx=Math.cos(a), dz=Math.sin(a);
    const p=(r:number,h:number):[number,number,number]=>[18.441+r*dx,lobby+h,r*dz];
    m.clear.quad(p(.101,.018),p(.101,2.601),p(1.593,2.601),p(1.593,.018));
    m.chrome.strut(p(1.59,.014),p(1.59,2.591),.063);
    m.red.strut(p(.141,1.217),p(1.584,1.217),.031);
  }
  box(m.brass,19.665,lobby+1.593,8.85,.046,.379,.588);
  label(m.ink,face,'360',[-8.85,lobby+1.597,19.691],.441,.184,.012);
  label(m.satin,face,'360',[-2.95,lobby+1.623,19.642],.695,.296,.029);
}

function canopy({ m, g, box, label }: Kit) {
  const lo = 5.781, hi = 6.655;
  const rim = (x:number,z:number):Plan=>[[18.356,-z],[x-.391,-z],[x,-z+.391],[x,z-.391],[x-.391,z],[18.356,z]];
  const bottom=rim(22.364,10.61), top=rim(23.286,11.517);
  wall(g,bottom,lo,hi,m.alloy.material,top);
  g.extrude({points:bottom},lo-.05,.051,m.chrome.material);
  g.extrude({points:top},hi-.012,.084,m.dark.material);
  m.clear.quad([23.251,hi+.061,-11.36],[23.251,hi+.061,11.36],[23.916,hi+.284,11.984],[23.916,hi+.284,-11.984]);
  for (let j=-15;j<=15;j++) {
    const z=j*.746;
    m.chrome.strut([22.951,hi-.048,z],[23.924,hi+.283,z*1.07],.058,4,.081);
    if (!(j%3)) box(m.lamp,21.587,lo-.062,z*.834,.313,.034,.148);
  }
  box(m.chrome,23.909,hi+.287,0,.144,.126,23.982);
  for (const s of signs) {
    box(m.cove,21.518,lo-.068,s*9.934,1.432,.045,.081);
    box(m.alloy,22.751,hi+.367,s*7.061,.067,.598,.071);
  }
  for (const y of [hi+.439,hi+.843]) box(m.satin,22.704,y,0,.127,.052,17.364);
  for(let i=-3;i<=3;i++) box(m.satin,22.698,hi+.492,2.412*i,.1,.849,.054);
  label(m.satin,face,'新上海国际大厦',[0,hi+.991,22.763],16.829,1.159,.129);
}
