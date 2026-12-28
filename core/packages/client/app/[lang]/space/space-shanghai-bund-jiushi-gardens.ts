import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { localFace, planPoint, roundedPlan, type Face, type Plan } from './space-shanghai-block';
import { floor, garden, roof, sides, type Jiushi } from './space-shanghai-bund-jiushi-kit';
import { opening } from './space-shanghai-bund-jiushi-shell';

function trough(k: Jiushi, f: Face, u: number, y: number) {
  const { m, rect } = k;
  rect(m.oak,f,u,y+.275,-.58,3.542,.559,.71);
  rect(m.frame,f,u,y+.553,-.58,3.578,.074,.753);
  for (let i=-3; i<=3; i++) {
    const geo = new THREE.IcosahedronGeometry(1,0);
    geo.rotateY(i*2.31).scale(.479,.27+.113*Math.cos(u+i*1.7),.379);
    k.g.add(geo,m.turf.material,f(u+i*.466,y+.685,-.521-.092*Math.sin(i*.97)));
  }
}

// The inner balconies turn away from the river on a second, shallower
// radius. The ends of the arch meet the short straight side galleries.
function balcony(k: Jiushi, span: number, wing: number, back: number, y: number, row: number) {
  const { m } = k;
  const sag = Math.min(1.62,span*.119);
  const radius = (span*span + sag*sag)/(2*sag);
  const f: Face = (u,h,out=0) => [-u,h,back + Math.sqrt(radius*radius-u*u) - radius - out];
  const n = 2*Math.ceil(span/2.24);
  const front: Plan = [];
  for (let i=0; i<=n; i++) {
    const a = span - 2*span*i/n, b = span - 2*span*(i+1)/n;
    front.push(planPoint(f,a));
    m.frame.strut(f(a,y,-.146),f(a,y+1.068,-.146),.047);
    if (i===n) break;
    m.glow.quad(f(a,y-.341,.014),f(a,y-.25,.014),f(b,y-.25,.014),f(b,y-.341,.014));
    m.clear.quad(f(a,y,-.146),f(a,y+1.05,-.146),f(b,y+1.05,-.146),f(b,y,-.146));
    m.silver.strut(f(a,y+1.064,-.146),f(b,y+1.064,-.146),.075);
  }
  const tip = back-sag;
  k.slab(m.white,[[-wing,tip],...front,[wing,tip],[wing,2.31],[-wing,2.31]],y-.38,y);
  for (const d of sides) trough(k,f,d*(4.22+1.41*row),y);
  return tip;
}

// At each terrace the offices return into the atrium, leaving a stepped
// section behind the glass. The central span is kept free of columns.
function galleries(k: Jiushi, level: number) {
  const { m, pane, rect, slab, box, point, rim } = k;
  const high = level === 36, y = floor(level), storeys = high ? 6 : 3;
  const top = high ? roof-1.868 : y+11.713;
  slab(high ? m.stone : m.tile,k.shape,y-(high ? .432 : .341),y);
  if (!high) slab(m.ceiling,k.shape,top,top+.233);
  const face = localFace(0,2.31,Math.PI);
  const atBack = (j: number) => high ? -.92 + j*.48 : -2.51 + j*.91;
  for (let j=0; j<storeys; j++) {
    const n = opening(level+j), lo = y+j*4, hi = Math.min(lo+4,top);
    const [x,z] = point(20+n);
    const old = opening(level+j-1), [u,v] = point(20+old);
    let back = atBack(j);
    // The highest light meets an angled end wall, not a square corner.
    const width = 2*Math.min(x,24.77);
    if (!j) {
      rect(m.panel,face,0,lo+1.996,-.1,width,4.01,.198);
      for (const d of sides) {
        rect(m.oak,face,5.67*d,lo+1.89,.068,6.04,3.78,.138);
        for (let i=0; i<14; i++) rect(m.oak,face,d*(2.821+.437*i),lo+1.911,.18,.217,3.788,.104);
        rect(m.frame,face,1.043*d,lo+1.35,.074,1.841,2.696,.151);
        for (const dir of sides) rect(m.silver,face,1.043*d+.356*dir,lo+1.226,.161,.702,2.44,.05);
        rect(m.glow,face,1.043*d,lo+2.567,.16,.223,.043,.041);
      }
      rect(m.frame,face,0,lo+3.1,.044,1.49,.75,.093);
      k.sign(m.letters,face,String(level),[0,lo+3.091,.096],.761,.514,.063);
    } else {
      const columns = Math.round(width/1.68);
      pane(m.shop,face,0,width,lo,hi,0,columns,1,151,level+j);
      for (let i=0; i<=columns; i++) {
        const u = width*(i/columns-.5);
        rect(m.frame,face,u,(lo+hi)/2,.028,.064,hi-lo,.126);
      }
      // The clerestory over level 40 has no extra occupied gallery.
      if (hi-lo<3) {
        rect(m.vent,face,0,(hi+lo)/2,.23,width-.14,hi-lo,.18);
        rect(m.glow,face,0,lo+.04,.35,width-.19,.081,.07);
        continue;
      }
      back = balcony(k,u,width/2,back,lo,j);
    }
    for (const d of sides) {
      const end = localFace(d*(x-.027),(2.331+z)/2,d*Math.PI/2);
      const w = 2.331-z;
      if (n<20) {
        pane(m.shade,end,0,w,lo,hi,0,Math.ceil(w/1.421),1,63,level+j);
        for (const t of [-.5,-.25,0,.25,.5]) rect(m.frame,end,t*w,(lo+hi)/2,.032,.118,hi-lo,.12);
      }
      if (j===0) continue;
      const ledge: Plan = [...rim(20+old,20+n), [width/2,back], [u,back]];
      slab(m.ceiling,ledge.map(([a,b])=>[a*d,b]),lo-.329,lo);
      const depth = back-v;
      box(m.white,d*u,lo-.204,(back+v)/2,.154,.406,depth);
      box(m.glow,d*u,lo-.286,(back+v)/2,.174,.062,depth-.15);
      const rail = localFace(d*(u+.08),(back+v)/2,d*Math.PI/2);
      pane(m.clear,rail,0,depth,lo,lo+1.07);
      rect(m.silver,rail,0,lo+1.058,0,depth,.067,.062);
      if (high) {
        m.silver.strut([d*u,lo-.21,v+.115],[d*x,hi-.12,z+.115],.082);
      }
    }
  }
  for (let i=0; i<9; i++) {
    const x = 2.021*(i-4);
    const reach = Math.sqrt((k.radius-.213)**2 - x*x) - k.radius - point(20)[1] + 2.12;
    box(m.white,x,top-.13,2.12-reach/2,.24,.257,reach);
    box(m.lamp,x,top-.269,2.12-reach/2,.113,.033,reach-.15);
  }
  k.band(m.frame,[[-.054,y+.246],[-.426,y+.246],[-.426,y+.015],[-.054,y+.015]],13,27);
  k.band(m.silver,[[-.365,y+1.041],[-.434,y+1.041],[-.434,y+.979],[-.365,y+.979]],13,27);
  for (let i=13; i<=27; i++) {
    m.frame.strut(k.arc(i,y+.207,-.401),k.arc(i,y+1.014,-.401),.047);
  }
}

function planting(k: Jiushi, level: number) {
  const { m, box, drum } = k;
  const y = floor(level), high = level===36;
  for (const d of sides) {
    const x = d*8.17, z = high ? -8.227 : -7.266;
    const f = localFace(x,z,d*.326);
    const bed = (w: number,h: number) => roundedPlan(f,w,h,3.4,16);
    k.slab(m.frame,bed(1.071,2.317),y,y+.113);
    k.slab(m.stone,bed(1.148,2.373),y+.113,y+.49);
    k.slab(m.turf,bed(1.041,2.277),y+.491,y+.612);
    k.treeAt(x,y+.581,z,high ? 6.39 : 4.72,high ? 1.975 : 1.64);
    for (const side of sides) {
      const [u,v] = planPoint(f,.17*side,1.447*side);
      for (let i=0; i<4; i++) {
        const t = i*2.4, geo = new THREE.IcosahedronGeometry(1,0);
        geo.rotateY(t).scale(.429,.264+.093*i,.422);
        k.g.add(geo,m.turf.material,[u+.276*Math.sin(t),y+.713,v+.274*Math.cos(t)]);
      }
      const [a,b] = planPoint(f,-.672*side,1.241*side);
      drum(m.glow,a,b,y+.613,.083,.137,.159,9);
    }
    if (high) continue;
    if (level === 15) {
      box(m.frame,d*4.131,y+.198,-5.118,3.47,.39,.75);
      box(m.oak,d*4.131,y+.427,-5.118,3.519,.091,.797);
      box(m.linen,d*4.131,y+.716,-4.763,3.47,.49,.14);
      box(m.seat,d*4.131,y+.538,-5.154,3.334,.131,.63);
    } else {
      for (const side of sides) chair(k,localFace(d*4.131+.843*side,-6.26,side*2.14),y);
      box(m.seat,d*4.131,y+.492,-6.77,.28,.041,.352);
      box(m.linen,d*4.131,y+.517,-6.77,.219,.015,.284);
      drum(m.gold,d*4.131+.32,-6.77,y+.47,.179,.075,.061,10);
    }
    drum(m.silver,d*4.131,-6.77,y,.388,.095,.271,10);
    drum(m.stone,d*4.131,-6.77,y+.388,.083,.53);
  }
}

function chair(k: Jiushi, face: Face, level = garden) {
  const [x,z] = planPoint(face,0);
  const { m, drum } = k;
  drum(m.frame,x,z,level,.041,.255,.294,10);
  drum(m.silver,x,z,level+.04,.362,.039,.052,8);
  k.slab(m.seat,roundedPlan(face,.303,.286,3.36,12),level+.391,level+.513);
  // A bent shell set behind the cushion, curving around to both armrests.
  const vertex = (i:number, top:boolean, extra:number) => {
    const t = i*Math.PI/12;
    const y = level + (top ? .663 + .317*Math.cos(t) : .431);
    return face((.311+extra)*Math.sin(t),y,-(.295+extra+(top ? .09 : 0))*Math.cos(t));
  };
  for (let i=-6; i<6; i++) {
    const a=vertex(i,false,0), b=vertex(i,true,0), c=vertex(i+1,true,0), d=vertex(i+1,false,0);
    const e=vertex(i,false,.044), f=vertex(i,true,.044), g=vertex(i+1,true,.044), h=vertex(i+1,false,.044);
    m.seat.quad(d,c,b,a);
    m.oak.quad(e,f,g,h);
    m.linen.quad(b,c,g,f);
    if (i===-6) m.oak.quad(a,b,f,e);
    if (i===5) m.oak.quad(h,g,c,d);
  }
}

function conference(k: Jiushi) {
  const { m, slab, drum, box } = k;
  const x = -4.143, z = -5.74;
  const f = localFace(x,z,0);
  slab(m.tile,roundedPlan(f,2.87,1.983,5.4,20),garden-.024,garden+.012);
  slab(m.oak,roundedPlan(f,2.327,.828,3.8,22),garden+.691,garden+.781);
  slab(m.gold,roundedPlan(f,2.301,.819,3.8,22),garden+.654,garden+.693);
  for (const d of sides) {
    drum(m.frame,x+1.394*d,z,garden,.66,.18,.36,12);
    box(m.joint,x+.799*d,garden+.79,z,.52,.016,.128);
    box(m.gold,x+.799*d,garden+.803,z,.411,.015,.069);
    for (let i=-1; i<=1; i++) {
      const a = x+i*1.35;
      chair(k,localFace(a,z+d*1.218,d===1 ? Math.PI : 0));
      box(i>0 ? m.seat : m.linen,a,garden+.798,z+d*.498,.353,.028,.246);
      box(m.white,a,garden+.821,z+d*.49,.328,.016,.221);
      m.frame.strut([a-.123,garden+.844,z+d*.51],[a+.088,garden+.844,z+d*.538],.017);
      drum(m.white,a-.418,z+d*.384,garden+.782,.116,.058,.048,9);
      drum(m.oak,a-.418,z+d*.384,garden+.899,.002,.047,.047,9);
    }
  }
  const yaw = .171;
  const lounge = localFace(4.238,-5.839,yaw);
  slab(m.tile,roundedPlan(lounge,2.168,2.213,5.4,20),garden-.022,garden+.012);
  for (const d of sides) {
    k.rect(m.oak,lounge,0,garden+.163,d*1.332,3.188,.311,.926);
    const back = new RoundedBoxGeometry(3.331,.632,.227,1,.067);
    k.g.add(back.rotateX(.091*d).rotateY(-yaw),m.seat.material,lounge(0,garden+.633,d*1.707));
    for (const side of sides) {
      k.rect(m.oak,lounge,side*1.563,garden+.425,d*1.284,.171,.478,.894);
      const cushion = new RoundedBoxGeometry(1.461,.205,.822,1,.063);
      k.g.add(cushion.rotateY(-yaw),m.seat.material,lounge(side*.738,garden+.408,d*1.207));
      const pillow = new RoundedBoxGeometry(.477,.411,.18,1,.081);
      k.g.add(pillow.rotateZ(side*.143).rotateX(.263*d).rotateY(-yaw),m.linen.material,
        lounge(side*1.086,garden+.702,d*1.465));
    }
    const [a,b] = planPoint(lounge,d*.623);
    drum(m.frame,a,b,garden,.333,.361,.361,12);
    drum(m.stone,a,b,garden+.333,.078,.597);
    drum(m.gold,a,b,garden+.412,.174,.105,.071,12);
  }
  // Suspended rings descend to the scale of the meeting table inside the
  // five-floor void. Cables are picked up by the white roof ribs above.
  for (const [u,v,h,r] of [[x,z,5.623,1.727],[x+.81,z-.16,6.86,1.061],[4.2,-5.816,5.042,1.305]]) {
    const y = garden+h;
    for (let j=0; j<3; j++) {
      const t = j*2*Math.PI/3, a=u+r*Math.cos(t), b=v+r*Math.sin(t);
      m.silver.strut([a,y,b],[a,roof-1.816,b],.021);
    }
    k.g.add(new THREE.TorusGeometry(r,.068,6,32).rotateX(Math.PI/2),m.lamp.material,[u,y,v]);
    k.g.add(new THREE.TorusGeometry(r,.081,6,32).rotateX(Math.PI/2),m.gold.material,[u,y+.082,v]);
  }
}

export function jiushiGardens(k: Jiushi) {
  for (const level of [15,26,36]) {
    galleries(k,level);
    planting(k,level);
  }
  conference(k);
}
