import { between, front, length, planPoint, type Face } from './space-shanghai-block';
import { pavement, sides, type Jiushi } from './space-shanghai-bund-jiushi-kit';

const canopy = 8.654;
const parapet = 25.583;

function storefront(k: Jiushi, f: Face, span: number) {
  const { m, pane, rect, sign } = k;
  const pitch = span / 7, door = 1.437;
  for (let j = -3; j <= 3; j++) {
    const u = j*pitch;
    pane(m.shop,f,u,pitch,4.571,canopy,0,4,1,114+j*4,2);
    if (j) {
      pane(m.shop,f,u,pitch,pavement,4.571,0,4,1,114+j*4,1);
    } else {
      const w = pitch/2-door;
      for (const d of sides) {
        pane(m.clear,f,d*(door+w/2),w,pavement,3.446);
        rect(m.frame,f,d*door,1.872,0,.12,3.31,.262);
        rect(m.panel,f,d*pitch/2,1.912,-1.981,.114,3.416,4.009);
      }
      rect(m.frame,f,0,3.456,.1,pitch,.218,.691);
      rect(m.lamp,f,0,3.341,.176,4.367,.026,.246);
      rect(m.ceiling,f,0,3.641,-2.015,pitch,.163,4.033);
      rect(m.panel,f,0,1.893,-4.018,pitch,3.38,.175);
      for (const d of sides) {
        const at = d*1.184;
        rect(m.silver,f,at,1.556,-3.683,1.372,2.689,.578);
        rect(m.red,f,at,2.762,-3.369,1.389,.3,.117);
        rect(m.joint,f,at,1.809,-3.358,.806,.569,.074);
        rect(m.blue,f,at,1.806,-3.315,.691,.488,.041);
        rect(m.frame,f,at,1.312,-3.228,.904,.149,.389);
        rect(m.white,f,at,1.016,-3.292,.412,.044,.082);
      }
    }
    for (let t = 0; t<4; t++) {
      const a = u + (t/4-.5)*pitch;
      if (j || t===0) rect(m.frame,f,a,(canopy+pavement)/2,.018,.067,canopy-pavement,.151);
      else rect(m.frame,f,a,(canopy+4.58)/2,.018,.067,canopy-4.58,.151);
    }
  }
  rect(m.panel,f,0,4.081,.16,span,1.044,.342);
  rect(m.red,f,0,3.639,.341,span-.087,.056,.04);
  sign(m.joint,f,'中国工商银行',[-1.029,4.169,.341],4.327,.509,.052);
  sign(m.red,f,'ICBC',[2.437,4.161,.341],1.928,.487,.052);
}

export function jiushiAnnex(k: Jiushi) {
  const { annex: p, m, rect, pane, drum, slab } = k;
  // Keep both rear corners of the trapezoidal OSM outline. The recessed
  // shop line follows the two non-parallel end walls of way/447024800.
  const a = between(p[1],p[0],3.94/length(p[1],p[0]));
  const b = between(p[2],p[3],3.94/length(p[2],p[3]));
  const low = [p[0],a,b,p[3]];
  const street = front(p[1],p[2]), span = length(p[1],p[2]);
  storefront(k,front(a,b),length(a,b));
  for (let i=0; i<=7; i++) {
    const u = (i/7-.5)*(span-1.526);
    const [x,z] = planPoint(street,u,-.681);
    drum(m.frame,x,z,pavement,.287,.638,.66,16);
    drum(m.white,x,z,pavement+.287,canopy-pavement-.44,.562,.562,16);
    drum(m.silver,x,z,canopy-.231,.137,.691,.711,16);
    rect(m.lamp,street,u,canopy-.313,-2.371,.183,.05,1.758);
  }
  slab(m.ceiling,p,canopy-.3,canopy);
  for (let i=0; i<4; i++) {
    const j = (i+1)%4;
    if (i!==1) {
      const f = front(low[i],low[j]), w = length(low[i],low[j]);
      const count = 2*Math.round(w/3.62);
      pane(i===3 ? m.shade : m.shop,f,0,w,pavement,canopy,0,count,2,181+i*19,0);
      for(let t=0;t<count;t+=2) rect(m.panel,f,(t/count-.5)*w,canopy/2,.043,.226,canopy-.125,.372);
      rect(m.silver,f,0,4.402,.042,w,.249,.21);
    }
    const f = front(p[i],p[j]), w = length(p[i],p[j]);
    const major = Math.round(w/6.45);
    pane(m.glass,f,0,w,canopy,parapet,0,major*4,4,i*43,3);
    for (let t = 0; t<major*4; t++) {
      const u = w*(t/(major*4)-.5);
      if (t%4===0) {
        rect(m.panel,f,u,(canopy+parapet)/2,.01,.498,parapet-canopy,.516);
        rect(m.silver,f,u,(canopy+parapet)/2,.284,.241,parapet-canopy,.153);
      } else {
        m.frame.strut(f(u,canopy,.021),f(u,parapet,.021),.096);
      }
    }
    for (let t = 0; t<4; t++) {
      const y = canopy+t*(parapet-canopy)/4;
      rect(m.silver,f,0,y+.086,.074,w-.018,.278,.146);
      rect(m.joint,f,0,y+3.262,.031,w-.038,.061,.091);
    }
    rect(m.panel,f,0,parapet-.019,-.051,w+.105,.663,.47);
    if (i===1 || i===2) rect(m.glow,f,0,canopy-.133,.053,w-.588,.085,.081);
  }
  slab(m.frame,p,parapet-.399,parapet-.136);
  rect(m.panel,street,3.708,parapet+.915,-14.575,23.357,2.115,10.36);
  rect(m.vent,street,3.708,parapet+1.521,-9.391,21.771,.828,.104);
  rect(m.silver,street,3.708,parapet+2.082,-14.575,23.531,.218,10.527);
  for (const u of [-17,-13.81,-10.62]) {
    rect(m.vent,street,u,parapet+.735,-14.742,2.8,1.754,5.271);
    for (const v of [-15.99,-13.514]) {
      const [x,z] = planPoint(street,u,v);
      drum(m.silver,x,z,parapet+1.612,.154,1.079,1.156,14);
      drum(m.joint,x,z,parapet+1.766,.03,.899,.899,14);
    }
  }
}
