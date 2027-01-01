import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import type { block, Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { campusGrade, yuannanGate, type CampusEntry, type HuabinCampus } from './space-shanghai-huabin-campus-plan';
import type { GradeCorner } from './space-shanghai-huabin-street-grade';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

type Palette = Record<'silver' | 'grey' | 'brick' | 'pane' | 'shade' | 'ivory' | 'grass' | 'buff', Members>;

// The low eaves return over the glazing facing the lane as well as the
// window onto the street. Use the same frames for the two elevations.
function lodge(f: Face, m: Palette, {w,d,height}: CampusEntry) {
  box(f,m.brick,0,(height-.41)/2,0,w,height+.41,d);
  box(f,m.buff,0,height-.162,0,w+.832,.237,d+.832);
  box(f,m.shade,0,height-.266,0,w+.858,.037,d+.858);
  box(f,m.grey,0,height-.035,0,w+.867,.082,d+.867);
  const side: Face = (x,y,v=0) => f(w/2+v,y,-x);
  const panels = (g: Face, width: number) => {
    const span = width/2-.304;
    sheet(m.pane,g,.716,2.795,-span,span,.032,1192,0,1196,1);
    for (const y of [.717,2.374,2.812]) box(g,m.shade,0,y,.067,2*span+.128,.076,.146);
    for (let j=-2;j<=2;j++) box(g,m.shade,j*span/2,1.742,.072,.078,2.187,.157);
    box(g,m.grey,0,.651,.122,2*span+.174,.087,.271);
  };
  panels((x,y,v=0) => f(x,y,d/2+v),w);
  panels(side,d);
}

// Keep the folded gate on the lodge side. The small round rollers,
// diagonal stays and top rail read separately against the dark windows.
function barrier(f: Face, m: Palette, { w,d,height }: CampusEntry) {
  const n = 6, step = (w-.113)/n, left = -.5*w+.055;
  for (let j=0;j<=n;j++) {
    const x = left+j*step;
    for (const s of [-1,1]) {
      const v = s*(d/2-.052);
      m.silver.strut(f(x,.115,v),f(x,height,v*.626),.077);
      if (j===n) continue;
      const a = s*(d/2-.031), b = a*.696;
      m.shade.strut(f(x,.268,a),f(x+step,1.338,b),.041);
      m.shade.strut(f(x+step,.268,a+s*.032),f(x,1.338,b+s*.032),.041);
    }
    box(f,m.shade,x,height-.036,0,.112,.072,.516);
    box(f,m.silver,x,.197,0,.114,.092,d);
    if (j%2===0) for (const s of [-1,1]) {
      const r = .111, y = campusGrade.yard+r;
      const rim = (i: number, z: number, a=r) =>
        f(x+a*Math.cos(i*Math.PI/4),y+s*a*Math.sin(i*Math.PI/4),s*z);
      for (let i=0;i<8;i++) {
        m.shade.quad(rim(i,.18),rim(i+1,.18),rim(i+1,.334),rim(i,.334));
        m.shade.triangle(f(x,y,s*.18),rim(i+1,.18),rim(i,.18));
        m.shade.triangle(f(x,y,s*.334),rim(i,.334),rim(i+1,.334));
        m.silver.triangle(f(x,y,s*.352),rim(i,.334,.042),rim(i+1,.334,.042));
      }
    }
  }
}

export function campusEntry(site: ReturnType<typeof block>, at: Face, m: Palette, font: Font, parts: CampusEntry[]) {
  const gold = site.finish('School lettering',0xf1d282,.42,.353,.399);
  const bronze = new Members(site.g,site.finish('Stone coping',0x504641,.197,.435,.045));
  const lens = new Members(site.g,site.finish('Sign light diffusers',0xffeed0,.04,.38,1.01));
  for (const part of parts) {
    const { x,z,w,d,height,form } = part;
    const f: Face = (u,y,v=0) => at(x+v,y,z-u);
    if (form === 'lodge') lodge(f,m,part);
    if (form === 'barrier') barrier(f,m,part);
    if (form !== 'sign') continue;
    // Dark stone, two rows of gold characters and the English name.
    // Match the three light fittings in the school's public photograph.
    const half = w/2, back = -d/2, face = d/2-.707, joint = height-.421;
    const stone: Face = (a,y,v=0) => f(a*(1-.092*(y-.42)/(height-.42)),y,v);
    box(stone,m.shade,0,(joint+.437)/2,(back+face)/2,w,joint-.437,face-back);
    box(stone,bronze,0,(joint+height)/2,(back+face)/2,w+.026,height-joint,face-back+.032);
    for (const a of [-2.4,-1.44,-.48,.48,1.44,2.4]) {
      sheet(bronze,f,.529,joint,a-.007,a+.007,face+.008);
    }
    sheet(bronze,stone,1.437,1.451,-half,half,face+.011);
    box(f,m.grey,0,.005,0,w,.85,d);
    box(f,m.shade,0,.457,0,w+.033,.144,d+.035);
    box(f,m.grass,0,.563,face+.334,w-.26,.172,.517);
    box(f,m.shade,0,height+.198,back+.439,w-.784,.432,.624);
    box(f,m.silver,0,height+.432,back+.439,w-.759,.037,.663);
    for (const s of [-1,0,1]) {
      const u = s*(half-.628);
      m.shade.strut(f(u,height,face-.38),f(u,height+.157,face+.107),.059);
      box(f,m.grey,u,height+.163,face+.122,.262,.129,.173);
      box(f,lens,u,height+.117,face+.184,.194,.056,.068);
    }
    printSign(site.g,f,font,'上海市',[.061,2.563,face+.029],1.822,.456,gold);
    printSign(site.g,f,font,'工商外国语学校',[.061,1.871,face+.029],4.952,.491,gold);
    printSign(site.g,f,font,'Shanghai I&C Foreign Languages School',[.061,1.253,face+.029],5.324,.248,gold);
  }
  bronze.flush();
  lens.flush();
}

// The gates on Baise Road have masonry piers with round lamps. Each
// hinged leaf folds into the recess along the back of its pier.
function schoolPier(f: Face, m: Palette, stone: Members, lamp: Members, l: number, r: number, back: number) {
  const x = (l+r)/2, span = r-l;
  box(f,m.shade,x,-.044,0,span+.027,.784,.779);
  box(f,stone,x,1.487,0,span,2.358,.71);
  box(f,m.ivory,x,2.673,0,span+.126,.159,.842);
  box(f,m.shade,x,2.768,0,.214,.073,.214);
  const globe = (i: number, j: number) => {
    const a = i*Math.PI/5, t = Math.PI*j/4;
    return f(x+.18*Math.cos(a)*Math.sin(t),2.953-.18*Math.cos(t),.18*Math.sin(a)*Math.sin(t));
  };
  for (let i=0;i<10;i++) {
    lamp.triangle(globe(i,0),globe(i,1),globe(i+1,1));
    for (const j of [1,2]) lamp.quad(globe(i,j),globe(i,j+1),globe(i+1,j+1),globe(i+1,j));
    lamp.triangle(globe(i,3),globe(i,4),globe(i+1,3));
  }
  const u = x-Math.sign(x)*.263;
  box(f,m.shade,u,.19,back/2,.11,.225,-back);
  box(f,m.shade,u,1.714,back/2,.081,.067,-back);
  const head = (t: number) => f(u,2.067+.224*t*t,back*t);
  for (let j=0;j<=10;j++) {
    const t = j/10;
    m.shade.strut(f(u,.176,back*t),head(t),.033);
    if (j<10) m.shade.strut(head(t),head(t+.1),.061);
    if (j%2===0) box(f,m.buff,u,1.793,back*t,.054,.077,.057);
  }
}

export function yuannanEntry(site: ReturnType<typeof block>, at: Face, m: Palette, font: Font,
  yard: Members, campus: HuabinCampus) {
  const gate = yuannanGate(campus);
  if (!gate) return;
  const { g, finish } = site, { point, paving, strips, edge, panels } = gate;
  const stone = new Members(g,exteriorFinish(finish('Pale blockwork',0xb9b5a7,.034,.814,.051),'brick'));
  const lamp = new Members(g,finish('Round gate lamps',0xffe5ae,.054,.389,1.36));
  const f: Face = (u,y,d=0) => {
    const [x,z] = point(u,d);
    return at(x,y,z);
  };
  const local = ([x,y,z]: Vec3): Vec3 => [x-campus.anchor[0],y+.65,z-campus.anchor[1]];
  paving.forEach((p,i) => {
    const surface = i===1 ? m.grey : yard;
    for (const [a,b,c] of p) surface.triangle(local(a),local(b),local(c));
  });
  const rim = ([[x,z],y]: GradeCorner,base=false) => local([x,base ? -1.118 : y,z]);
  for (const i of [0,3]) {
    const a = i===0 ? strips[i] : edge[i], b = i===0 ? edge[i] : strips[i];
    m.grey.quad(rim(a),rim(a,true),rim(b,true),rim(b));
  }
  panels.forEach(({l,r,back,front,height},i) => {
    if (i>=2) return schoolPier(f,m,stone,lamp,l,r,back);
    const x = (l+r)/2, span = r-l;
    box(f,stone,x,(height-.432)/2,(back-.195)/2,span,height+.432,-.195-back);
    box(f,m.ivory,x,height,(back+.091)/2,span+.068,.11,.091-back);
    box(f,stone,x,.019,.102,span,.861,2*(front-.102));
    box(f,m.grass,x,.519,.141,span-.113,.227,.478);
    if (i===0) {
      // Only the rhythm of the light stone plaques is modelled.
      for (let j=-3;j<=3;j++) for (const h of [1.02,1.51,2]) {
        const a = x+j*.673;
        box(f,m.ivory,a,h,-.184,.622,.42,.065);
        for (const y of [h-.067,h+.046]) sheet(m.grey,f,y,y+.025,a-.181,a+.181,-.139);
      }
    } else {
      sheet(m.pane,f,.732,2.574,l+.031,l+1.437,-.163,317,0,319,1);
      for (const a of [l+.02,l+1.434]) box(f,m.shade,a,1.652,-.162,.086,1.903,.081);
      const p = x+.685, w = span-1.73;
      const panel = new Members(g,finish('Bronze school board',0x503d39,.193,.511,.054));
      box(f,panel,p,1.759,-.153,w,1.894,.132);
      panel.flush();
      printSign(g,f,font,'上海市园南中学',[p,1.79,-.071],w-.196,.379,
        finish('Bronze school lettering',0xd8b574,.41,.284,.29));
    }
  });
  stone.flush();
  lamp.flush();
}
