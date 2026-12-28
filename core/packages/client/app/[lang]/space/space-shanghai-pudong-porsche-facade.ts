import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { type Frame, type Kit, type Batch, grade, crown, halfX, halfZ, pi, signs, floorAt, pitch, tourEnd } from './space-shanghai-pudong-porsche-kit';

// Wide, nearly rectangular channel letters. Stroke sections keep the counters
// in P, R and O open. The same seven profiles are scaled for the canopy, lobby
// and roof parapet, avoiding dependency on an extra font at runtime.
export function letters(f: Frame, batch: Batch, u: number, h: number, v: number,
  width: number, height: number, depth: number) {
  const outline = (c: string) => {
    const s = new THREE.Shape();
    if (c==='P' || c==='R') {
      s.moveTo(0,0).lineTo(0,1).lineTo(.84,1).quadraticCurveTo(1,1,1,.77)
        .lineTo(1,.588).quadraticCurveTo(1,.377,.854,.377);
      if (c==='R') s.lineTo(1,0).lineTo(.83,0).lineTo(.699,.377);
      s.lineTo(.138,.377).lineTo(.138,0).closePath();
      s.holes.push(new THREE.Path().moveTo(.138,.584).lineTo(.826,.584)
        .quadraticCurveTo(.858,.584,.858,.638).lineTo(.858,.738)
        .quadraticCurveTo(.858,.792,.826,.792).lineTo(.138,.792).closePath());
    } else if (c==='O' || c==='C') {
      s.moveTo(.14,0).quadraticCurveTo(0,0,0,.24).lineTo(0,.76).quadraticCurveTo(0,1,.14,1);
      if (c==='O') {
        s.lineTo(.86,1).quadraticCurveTo(1,1,1,.76).lineTo(1,.24).quadraticCurveTo(1,0,.86,0);
        s.holes.push(new THREE.Path().moveTo(.185,.211).lineTo(.815,.211)
          .quadraticCurveTo(.859,.211,.859,.28).lineTo(.859,.72)
          .quadraticCurveTo(.859,.789,.815,.789).lineTo(.185,.789)
          .quadraticCurveTo(.141,.789,.141,.72).lineTo(.141,.28).quadraticCurveTo(.141,.211,.185,.211).closePath());
      } else {
        s.lineTo(1,1).lineTo(1,.789).lineTo(.183,.789).quadraticCurveTo(.14,.789,.14,.718)
          .lineTo(.14,.282).quadraticCurveTo(.14,.211,.183,.211).lineTo(1,.211).lineTo(1,0);
      }
      s.closePath();
    } else if (c==='S') {
      s.moveTo(0,0).lineTo(0,.211).lineTo(.819,.211).quadraticCurveTo(.86,.211,.86,.28)
        .lineTo(.86,.327).quadraticCurveTo(.86,.397,.819,.397).lineTo(.144,.397)
        .quadraticCurveTo(0,.397,0,.631).lineTo(0,.769).quadraticCurveTo(0,1,.144,1)
        .lineTo(1,1).lineTo(1,.79).lineTo(.181,.79).quadraticCurveTo(.14,.79,.14,.722)
        .lineTo(.14,.675).quadraticCurveTo(.14,.606,.181,.606).lineTo(.86,.606)
        .quadraticCurveTo(1,.606,1,.37).lineTo(1,.23).quadraticCurveTo(1,0,.86,0).closePath();
    } else if (c==='H') {
      s.moveTo(0,0).lineTo(.14,0).lineTo(.14,.395).lineTo(.86,.395).lineTo(.86,0).lineTo(1,0)
        .lineTo(1,1).lineTo(.86,1).lineTo(.86,.605).lineTo(.14,.605).lineTo(.14,1).lineTo(0,1).closePath();
    } else {
      s.moveTo(0,0).lineTo(1,0).lineTo(1,.21).lineTo(.14,.21).lineTo(.14,.395)
        .lineTo(1,.395).lineTo(1,.605).lineTo(.14,.605).lineTo(.14,.79).lineTo(1,.79)
        .lineTo(1,1).lineTo(0,1).closePath();
    }
    return s;
  };
  const w=width/7.43;
  for (const [i,c] of [...'PORSCHE'].entries()) {
    const mesh = new THREE.ExtrudeGeometry(outline(c), {depth,bevelEnabled:false,curveSegments:3});
    f.add(batch, mesh.scale(w,height,1), u-width/2+i*1.071666667*w, h-height/2, v);
  }
}

// Three rows at each floor. The rotor profile increases towards the middle
// and opens flat at each end, in accordance with SOM's facade diagrams.
// Each strip has a front return and a recessed shadow. Equal thirds of the
// 4.5 m storey match the neighbouring SN-2 office cadence.
function blades(k: Kit, f: Frame, span: number, segments: number, y: number) {
  const {m} = k;
  for (let row=0; row<3; row++) {
    const top=y-.205+(pitch/3)*row;
    const tip=(j:number):Vec3 => {
      const t=j/segments, angle=.48*Math.sin(pi*t)**1.24;
      const depth=.706*Math.cos(angle);
      const corner=j===0 ? -depth : j===segments ? depth : 0;
      return [span*(t-.5)+corner, top-.706*Math.sin(angle),depth];
    };
    let a=tip(0);
    for (let j=1; j<=segments; j++) {
      const b=tip(j);
      const aa=f.p(span*((j-1)/segments-.5),top,0), bb=f.p(span*(j/segments-.5),top,0);
      const ca=f.p(...a), cb=f.p(...b);
      const da=f.p(a[0],a[1]-.078,a[2]), db=f.p(b[0],b[1]-.078,b[2]);
      m.silver.quad(aa,ca,cb,bb);
      (row===0 ? m.glow : m.edge).quad(da,db,cb,ca);
      // The aluminium sheet is double-sided. The folded lip gives it a visible edge below.
      if (row===1 && j<segments) {
        const x=b[0];
        // Narrow perpendicular blades carry the outer edge back to the mullions.
        m.silver.quad(f.p(x,top-.084,.055),f.p(x,top+.015,.055),
          f.p(x,b[1]+.01,b[2]-.024),f.p(x,b[1]-.079,b[2]-.024));
      }
      a=b;
    }
  }
}

function roof(k: Kit) {
  const {m} = k, roofY = floorAt(21);
  const f=k.frame(0,roofY,0);
  f.box(m.tile,0,-.139,0,halfX*2-.17,.278,halfZ*2-.17);
  // The central plant island is set down behind the glazed windscreen.
  // High viewpoints see two offset fan banks, service runs and a stair head.
  f.box(m.graphite,0,.115,0,21,.23,33);
  f.box(m.silver,0,2.345,.3,11.26,4.25,21.36);
  f.box(m.edge,0,4.53,.3,11.54,.16,21.64);
  f.box(m.louvre,0,2.38,-10.42,9,2.8,.12);
  for (const s of signs) {
    f.box(m.louvre,s*5.654,2.49,.3,.105,2.83,17.8);
    for (let i=-2; i<=2; i++) {
      const a=f.at(s*8.13,0,.25+i*5.65);
      a.box(m.louvre,0,1.23,0,3.13,2.05,4.69);
      a.box(m.ceiling,0,2.33,0,3.31,.19,4.82);
      for (const z of [-1.12,1.12]) {
        a.disk(m.edge,0,2.56,z,1,.29,16,1.08);
        a.disk(m.graphite,0,2.716,z,.89,.035,16);
        a.disk(m.chrome,0,2.788,z,.197,.127,9);
        for (let j=0; j<6; j++) {
          const blade=a.at(0,2.756,z,j*pi/3);
          m.silver.quad(blade.p(.142,0,.02),blade.p(.72,0,.276),blade.p(.822,0,.033),blade.p(.158,0,-.098));
        }
      }
    }
    for (let j=0; j<3; j++) {
      const z=s*(12.2+.67*j), y=.59+.034*j;
      f.line(m.edge,[-8.88,y,z],[8.88,y,z],.245,8);
      f.line(m.edge,[s*3.49,y,z],[s*3.49,y,s*10.32],.214,8);
    }
    for (const z of [-19,19]) {
      f.box(m.silver,s*12.2,.42,z,3.21,.87,5.54);
      f.box(m.louvre,s*12.2,.927,z,3.17,.154,5.45);
    }
  }
  f.box(m.ceiling,-1.16,5.29,.93,5.22,1.44,7.28);
  f.box(m.edge,-1.16,6.115,.93,5.41,.22,7.49);
  for (const z of [-5.48,6.87]) {
    f.box(m.louvre,1.4,5.18,z,3.46,1.2,2.44);
    f.box(m.edge,1.4,5.825,z,3.63,.16,2.53);
  }
}

export function envelope(k: Kit) {
  const {m} = k;
  // Outward-facing local frames. The narrow northern end is the address
  // seen over Century Avenue. The eastern side faces the shared forecourt.
  const sides = [
    {f:k.frame(0,0,-halfZ,pi), span:2*halfX, bays:28},
    {f:k.frame(halfX,0,0,-pi/2), span:2*halfZ, bays:38},
    {f:k.frame(0,0,halfZ), span:2*halfX, bays:28},
    {f:k.frame(-halfX,0,0,pi/2), span:2*halfZ, bays:38},
  ];
  for (const [index,{f,span,bays}] of sides.entries()) {
    const w=span/2;
    const joint=span/bays;
    for (let i=3; i<=20; i++) {
      const y=floorAt(i);
      if ((i===14 || i===15) && index!==2) {
        // Preserve the curtain wall on unvisited office bays to the south.
        // The transparent sections extend beyond the lift lobby on both sides.
        f.panel(m.frit,-w,w,y-.236,y+.162,0,0,i-.06,bays,.11);
        if (index===0) f.panel(m.clear,-w,w,y+.162,y+3.36);
        if (index===1) {
          f.panel(m.clear,-tourEnd,w,y+.162,y+3.36);
          f.panel(m.vision,-w,-tourEnd,y+.162,y+3.36,0,44,i+.036,16,.711);
        }
        if (index===3) {
          f.panel(m.clear,-w,tourEnd,y+.162,y+3.36);
          f.panel(m.vision,tourEnd,w,y+.162,y+3.36,0,154,i+.036,16,.711);
        }
        f.panel(m.frit,-w,w,y+3.36,y+pitch-.236,0,0,i+.74,bays,.2);
      } else {
        const last=i===13 && index!==2 ? .236 : 0;
        const front=i===16 && index!==2 ? -.236 : 0;
        f.panel(m.vision,-w,w,y+front,y+pitch-last,0,index*44,i+front/pitch,bays,1-(last+front)/pitch);
      }
      blades(k,f,span,bays===28?12:16,y);
    }
    for (let j=0; j<bays; j++) {
      const x=-w+joint*j;
      f.box(m.graphite,x,(floorAt(3)+crown-.19)/2,.016,.078,crown-.19-floorAt(3),.119);
      if (j%2===0) f.box(m.silver,x,(floorAt(3)+crown-.24)/2,.078,.051,crown-.24-floorAt(3),.056);
    }
    f.box(m.edge,w-.041,(floorAt(3)+crown)/2,.066,.092,crown-floorAt(3),.146);
    const deck=floorAt(21);
    blades(k,f,span,bays===28?12:16,deck);
    f.box(m.chrome,0,deck-.51,-.103,span-.15,1.04,.159);
    f.panel(m.frit,-w,w,deck,crown-.13,0,index*44,24,bays,1.037);
    for (let j=0;j<bays;j+=2) {
      const x=-w+(j+1)*joint;
      f.box(m.silver,x,deck+3.74,-.28,.112,8.03,.23);
      f.line(m.chrome,[x,deck,-3.71],[x,deck+3.64,-.34],.112);
    }
    for (const y of [deck+.16,deck+1.21,deck+2.27,deck+3.32,deck+4.37,deck+5.42,deck+6.47,deck+7.52]) {
      f.box(m.chrome,0,y,.045,span-.16,.058,.101);
    }
    f.box(m.edge,0,crown-.087,-.057,span+.041,.174,.432);
    f.box(m.glow,0,crown-.206,.101,span-.017,.047,.055);
    if (index===0) {
      for (const h of [deck+3.87,deck+5.01]) f.box(m.graphite,0,h,.158,25.2,.091,.246);
      letters(f,m.neon,0,deck+4.44,.252,24.65,2.235,.237);
    }
  }
  roof(k);
}

export function podium(k: Kit) {
  const {m} = k;
  const h=grade+10.8;
  const x=halfX-.72, z=halfZ-.72;
  const sides = [
    {f:k.frame(0,0,-z,pi), w:x, bays:20},
    {f:k.frame(x,0,0,-pi/2), w:z, bays:28},
    {f:k.frame(0,0,z), w:x, bays:20},
    {f:k.frame(-x,0,0,pi/2), w:z, bays:28},
  ];
  for (const [index,{f,w,bays}] of sides.entries()) {
    const entry=index===1, width=w*2, bay=width/bays;
    const opening=bay*4;
    for (const s of signs) {
      const a=entry ? opening : 0;
      f.panel(m.clear, s===1?a:-w, s===1?w:-a, grade+.163,h-1.11);
      f.box(m.chrome,s*(w+a)/2,grade+.081,.018,w-a-.004,.162,.18);
    }
    if (entry) f.panel(m.clear,-opening,opening,grade+4.292,h-1.11);
    for (let i=0; i<bays; i++) {
      const u=-w+bay*i;
      const lo=entry && Math.abs(u)<opening-.001 ? grade+4.29 : grade;
      f.box(m.graphite,u,(h-1.02+lo)/2,-.072,.107,h-1.02-lo,.191);
      f.box(m.edge,u,(h-1.02+lo)/2,.036,.054,h-1.02-lo,.069);
    }
    for (const y of [grade+4.292,grade+7.22,h-1.09]) {
      f.box(m.chrome,0,y,.011,width-.019,.086,.17);
    }
    f.box(m.graphite,0,h-.687,.234,width+.87,1.136,.465);
    f.box(m.louvre,0,h-.97,.573,width+1.22,.585,.237);
    f.box(m.edge,0,h-1.28,.638,width+1.19,.086,.211);
    if (index===1) f.text(m.edge,'826',12.07,grade+2.05,.09,1.13,.53,.033);
  }
}
