import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { landscape } from './space-shanghai-swfc-lobby-art';
import { parkWindows } from './space-shanghai-swfc-suite-windows';
import { bounce, carpet, ceiling, deck, floor, foyer, panel, spots, trim, windowZ } from './space-shanghai-swfc-lobby-kit';

function riverWall(k: Studio) {
  const { m, add, rod } = k;
  const { left, right, courses } = parkWindows.lobby;
  const width = right - left;
  // Infill only the missing six triangles. The original SWFC aluminium
  // grid, service bands and metal corner profiles stay in the old shell.
  for (let i=1; i<courses.length; ++i) {
    const a = courses[i-1]-floor, b = courses[i]-floor;
    const points = [left,a,windowZ(a), left,b,windowZ(b), right,b,windowZ(b), right,a,windowZ(a)];
    const pane = new THREE.BufferGeometry();
    pane.setAttribute('position', new THREE.Float32BufferAttribute(points,3));
    pane.setAttribute('uv', new THREE.Float32BufferAttribute([0,0,0,b-a,width,b-a,width,0],2));
    pane.setIndex([0,1,2,0,2,3]);
    pane.computeVertexNormals();
    add(m.glass, pane);
  }
  // Dark spandrels seal the slab and ceiling cavities behind the clear
  // skin. The lower edge has a continuous convector and perforated sill.
  for (const [a,b] of [[-.504, carpet+.025],[ceiling-.026, courses[3]-floor+.002]]) {
    const dz = windowZ(b)-windowZ(a);
    trim(k, m.shale, 0, (a+b)/2, (windowZ(a)+windowZ(b))/2+.052,
      width, Math.hypot(b-a,dz), .073, Math.atan2(dz,b-a));
  }
  for (let i=0; i<=20; i++) {
    const x = left + 1.2*i;
    rod(m.silver,[x,carpet,windowZ(carpet)+.086],[x,ceiling,windowZ(ceiling)+.086],.047,.092,false);
    if (i%2 === 1) trim(k,m.smoke,x,carpet+.043,.299,.014,.066,.254);
  }
  for (const y of [carpet+.044, courses[1]-floor, courses[2]-floor, ceiling-.057]) {
    trim(k, m.silver, 0,y,windowZ(y)+.087,width,.065,.107);
  }
  trim(k,m.smoke,0,carpet+.041,.335,width,.08,.33);
  for (let i=0; i<6; i++) trim(k,m.silver,0,carpet+.086,.203+i*.052,width,.012,.026);
  // Raised daylight shades sit just below the window head. One bay at
  // each end is lowered a little further between the metal reveals.
  for (let j=0; j<10; j++) {
    const x = left+1.2+2.4*j, h = j===0 || j===9 ? .82 : .235;
    const y = ceiling-h/2, z = windowZ(y)+.178;
    trim(k,m.linen,x,y,z,2.36,h,.019,.132);
    trim(k,m.silver,x,y-h*.493,z-h*.066,2.36,.027,.031);
  }
  rod(m.silver, [left,carpet+.89,.508],[right,carpet+.89,.508],.035);
  for (let i=-4; i<=4; i++) {
    const x=i*2.4;
    rod(m.silver,[x,carpet+.89,.508],[x,carpet+.89,windowZ(carpet+.89)+.089],.028);
  }
  // The photographed dark reeded piers interrupt the window seats, not
  // the overhead grid. The folded returns die into the inclined glazing.
  for (const x of [-6,0,6]) {
    trim(k,m.wenge,x,(ceiling+carpet)/2,1.183,.596,ceiling-carpet,.735);
    for (const s of both) {
      trim(k,m.silver,x+s*.315,(ceiling+carpet)/2,1.17,.028,ceiling-carpet,.758);
      trim(k,m.smoke,x+s*.297,(ceiling+carpet)/2,.82,.042,ceiling-carpet, .145);
    }
    for (let j=-5;j<=5;j++)
      trim(k,m.walnut,x+j*.054,(ceiling+carpet)/2,1.556,.027,ceiling-carpet-.046,.043);
    trim(k,m.bronze,x,carpet+.044,1.186,.665,.088,.804);
  }
}

function roomLevels(k: Studio) {
  const { m, rod } = k;
  // Two 168 mm rises from the polished gallery to the lounge. The carpet
  // and the gallery finish form the actual walk surfaces, with the floor
  // structure sitting tight underneath and no raised rugs over the steps.
  // Only the carpet and stone landing own the top faces of the block.
  const slab = new THREE.BoxGeometry(23.94,carpet+.116,5.91-.177);
  slab.setIndex(Array.from(slab.index!.array).filter(i => slab.attributes.normal.getY(i)<.5));
  k.add(m.smoke,slab,0,(carpet-.116)/2,(5.91+.177)/2);
  trim(k,m.shell,0,.1,5.98,23.94,.44,.14);
  deck(k,m.rug,0,carpet,.177,5.91,23.94,true,.208);
  trim(k,m.shell,0,.328,5.979,24,.016,.142);
  trim(k,m.shell,0,carpet/4,6.234,4.96,carpet/2,.368);
  trim(k,m.bronze,0,carpet/2+.002,6.39,4.92,.004,.016);
  trim(k,m.bronze,0,carpet+.002,6.023,4.92,.004,.016);
  trim(k,m.shell,0,.159,6.052,24,.32,.012);
  for (const s of both) {
    const x=s*2.468;
    for (const [a,b] of [[2.46,4.13],[5.7,6.96],[8.5,9.76],[11.39,11.91]]) {
      const u=s*(a+b)/2;
      rod(m.bronze,[a*s,carpet+.84,5.96],[b*s,carpet+.84,5.96],.041,.045,false);
      for (const f of [.07,.93]) trim(k,m.silver,s*(a+(b-a)*f),carpet+.415,5.96,.036,.83,.036);
      trim(k,m.glass,u,carpet+.44,5.96,(b-a)*.855,.724,.012);
    }
    rod(m.bronze,[x,carpet+.84,5.96],[x,.84,6.7],.041,.041,false);
    rod(m.silver,[x,.84,6.7],[x,0,6.7],.031,.031,false);
    trim(k,m.bronze,x,.018,6.7,.112,.036,.098);
  }
  const base = new THREE.BoxGeometry(24,.15,4.41);
  base.setIndex(Array.from(base.index!.array).filter(i => base.attributes.normal.getY(i)<.5));
  k.add(m.smoke,base,0,-.075,8.255);
  deck(k,m.shell,0,0,6.05,7.57,24);
  deck(k,m.oak,0,0,7.57,10.46,24,true,.28);
  deck(k,m.shell,0,0,10.46,13.46,6.25);
  for (const z of [7.578,10.29]) trim(k,m.bronze,0,.002,z,23.9,.004,.017);
  for (const s of both) {
    // Splayed outermost jamb follows the rake at both ends of the room.
    const x = 11.955*s;
    const w = windowZ(ceiling)+.075;
    trim(k,m.washed,x,ceiling/2,(w+10.55)/2,.166,ceiling,10.55-w);
    k.strip(m.smoke, 3, (t, high) => {
      const y = carpet + (ceiling-carpet)*t;
      const z = high === (s<0) ? w+.01 : windowZ(y)+.024;
      return [11.93*s,y,z];
    });
    k.place(s*11.855,carpet,3.226,s*pi/2,() => {
      panel(k,m.grey,0,2.145,0,4.57,3.968);
      landscape(k,0,1.927,.051,s);
      trim(k,m.bronze,0,.069,.01,5.54,.138,.052);
    });
  }
}

function ceilings(k: Studio) {
  const { m } = k;
  trim(k,m.smoke,0,ceiling+.074,3.52,24,.14,5.68);
  for (const s of both) {
    spots(k,s*11.024,ceiling,3.22);
    bounce(k,s*11.128,3.117,3.19,.8);
  }
  deck(k,m.plaster,0,ceiling,.674,6.108,23.89,false,.35);
  deck(k,m.grey,0,foyer,6.108,10.53,23.89,false,.39);
  deck(k,m.plaster,0,3.37,10.46,13.55,6.34,false,.34);
  trim(k,m.washed,0,(foyer+ceiling)/2,6.11,24,ceiling-foyer+.006,.136);
  trim(k,m.washed,0,(foyer+3.37)/2,10.52,6.39,foyer-3.37+.002,.111);
  for (const z of [1.03,5.23,6.025]) trim(k,m.smoke,0,ceiling-.01,z,23.95,.021,.041);
  trim(k,m.glow,0,ceiling-.045,6.023,23.88,.032,.027);
  for (let i=-19;i<=19;++i) trim(k,m.washed,i*.6,ceiling-.003,3.155,.011,.008,4.114);
  for (let i=-4;i<=4;++i) {
    const x=i*2.62;
    spots(k,x,ceiling,2.19);
    spots(k,x,ceiling,4.11);
    spots(k,x,foyer,8.5);
    if (i%2===0) spots(k,x,foyer,9.78);
    bounce(k,x,2.338,1.989,.636);
    bounce(k,x,1.549,3.657,.453);
  }
  for (let i=-1;i<=1;i++) spots(k,i*1.91,3.37,11.75);
  for (const s of both) {
    trim(k,m.smoke,s*3.05,3.367,11.96,.094,.014,3.07);
    trim(k,m.glow,s*3.038,3.346,11.96,.05,.031,3);
  }
}

export function envelope(k: Studio) {
  riverWall(k);
  roomLevels(k);
  ceilings(k);
}
