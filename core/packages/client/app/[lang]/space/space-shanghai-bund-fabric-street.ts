import * as THREE from 'three';
import { localFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import { arcLength, corner, doors, east, level, paving, pi, south, type Market } from './space-shanghai-bund-fabric-kit';
import { inscription } from './space-shanghai-bund-fabric-signs';
import type { Vec3 } from './space-state';

const deck = level[0], edge = 2.30, rise = (deck-paving)/8;
const stair = .305;

function canopy(k: Market, f: Face, span: number, n: number) {
  const {m,up,across} = k;
  // Double steel runners, diagonal wall stays and the concave underside of
  // each sail are distinct. The front roller line follows the street corner.
  const profile = [[.01,4.28],[.87,4.36],[2.45,4.58],[4.07,5.045],[4.07,5.167],[.04,5.566]];
  for (let i=0;i<=n;i++) {
    const u=span*i/n;
    const nodes=profile.map(([d,y])=>f(u,y,d));
    if (f!==corner || i>0 && i<n) {
      m.steel.chain(nodes.slice(0,4),.076);
      m.steel.strut(f(u,4.24,.026),f(u,4.24,2.5),.084);
      m.steel.strut(f(u,4.24,1.79),f(u,3.52,.02),.074);
      up(m.steel,f,u,4.17,4.60,2.49,.073);
      for (const d of [4.112,4.173]) up(m.steel,f,u,4.774,5.294,d,.036);
    }
    if (i===n) continue;
    const v=span*(i+1)/n;
    for (let j=1;j<profile.length;j++) {
      const [d0,y0]=profile[j-1], [d1,y1]=profile[j];
      m.canvas.quad(nodes[j-1],nodes[j],f(v,y1,d1),f(v,y0,d0));
    }
    across(m.steel,f,u,v,5.018,4.116,.076);
    across(m.steel,f,u,v,4.237,2.473,.068);
    if (i%2===0) across(m.lamp,f,u+.33,v-.33,4.251,1.171,.061,.039);
  }
}

function glazedStreet(k: Market, f: Face, span: number, entry: number, count: [number,number], labels: string[]) {
  const {m,up,across,box,facePanel} = k;
  const width=5.18;
  const sides = [[0,entry-width/2,count[0]],[entry+width/2,span,count[1]]];
  let index=0;
  for (const [a,b,n] of sides) {
    const pitch=(b-a)/n;
    for (let i=0;i<n;i++,index++) {
      const x=a+(i+.5)*pitch;
      const l=x-pitch/2,r=x+pitch/2;
      // Continuous sill, head return, a narrow fin and depth behind the glass.
      facePanel(m.glass,f,x,2.802,.012,pitch,2.829);
      box(m.steel,f,x,1.367,.025,pitch-.014,.137,.115);
      box(m.steel,f,x,4.359,.019,pitch-.014,.286,.143);
      up(m.steel,f,l,deck,4.58,.069,.108);
      up(m.silver,f,x,deck+.068,4.326,.049,.052);
      up(m.steel,f,l,deck,4.58,-1.6,.108);
      const blade = localFace(...bladeOrigin(f,l));
      box(m.steel,blade,0,3.867,0,.54,.53,.125);
      for (const side of [-1,1]) {
        facePanel(m.box,blade,0,3.87,.066*side,.486,.468);
        // Small logos read as an insignia and two baselines at street scale.
        const d=.07*side;
        for (let j=0;j<8;j++) {
          const at=(i:number)=>blade(.068*Math.sin(i*pi/4),3.923+.077*Math.cos(i*pi/4),d);
          m.wine.triangle(blade(0,3.923,d),at(j),at(j+1));
        }
        facePanel(m.steel,blade,0,3.781,d,.32,.023);
        facePanel(m.steel,blade,0,3.735,d,.19,.012);
      }
      const label=labels[index];
      if (label) {
        across(m.steel,f,l+.02,r-.02,4.182,2.522,.052,.097);
        inscription(k,m.gold,f,label,x,4.256,2.58,Math.min(pitch-.16,label.length*.124),.134);
      }
    }
    up(m.steel,f,b,deck,4.58,.056,.11);
  }

  // The 2026 replacement canopy is raised at both gates. The two leaves
  // park to the sides of a clear opening, set back behind the pier faces.
  for (const sign of [-1,1]) {
    const jamb=entry+sign*2.362;
    box(m.granite,f,jamb,2.93,-.17,.431,3.28,.54);
    box(m.steel,f,entry+sign*1.872,2.589,-.083,.524,2.603,.105);
    facePanel(m.copper,f,entry+sign*1.872,2.589,-.018,.423,2.517);
    box(m.glass,f,entry+sign*1.59,2.572,-.737,.041,2.54,1.34);
    for (const d of [-1.41,-.065]) up(m.steel,f,entry+sign*1.59,deck,3.844,d,.073);
    up(m.gold,f,entry+sign*1.507,2.02,2.817,-1.131,.041);
    up(m.steel,f,entry+sign*2.55,4.17,5.17,4.168,.096);
  }
  box(m.steel,f,entry,4.116,-.098,4.30,.546,.342);
  facePanel(m.glass,f,entry,4.12,.078,4.11,.382);
  for (const y of [4.176,4.415,4.973]) across(m.steel,f,entry-2.54,entry+2.54,y,4.153,.071);
  facePanel(m.steel,f,entry,4.563,4.176,5.091,.831);
  inscription(k,m.gold,f,'南外滩量身定制中心',entry,4.748,4.207,4.51,.384,true);
  inscription(k,m.gold,f,'South Bund Custom Tailoring Center',entry,4.307,4.21,4.61,.152);
}

function bladeOrigin(f: Face, u: number): [number,number,number] {
  const [x,,z]=f(u,0,.304), [dx,,dz]=f(u,0,.404);
  return [x,z,Math.atan2(dz-z,dx-x)];
}

function fence(k: Market, f: Face, a:number, b:number) {
  const {m,up,across} = k;
  const num=Math.ceil((b-a)/(f===corner ? .72 : 1.54));
  for (let j=0;j<=num;j++) {
    const x=a+(b-a)*j/num;
    up(m.steel,f,x,deck-.206,deck+1.004,edge-.023,.047);
    if (j===num) continue;
    const next=a+(b-a)*(j+1)/num;
    for (const h of [.055,1.016]) across(m.steel,f,x,next,deck+h,edge-.024,.052);
    for (let i=0;i<9;i++) {
      const y=deck+.151+.098*i;
      m.steel.quad(f(x,y,edge-.036),f(next,y,edge-.036),f(next,y+.006,edge-.036),f(x,y+.006,edge-.036));
    }
  }
  const bars=Math.floor((b-a)/.099);
  for (let j=1;j<bars;j++) {
    const x=a+(b-a)*j/bars;
    k.facePanel(m.steel,f,x,deck+.53,edge-.026,.007,.95);
  }
}

function entranceStairs(k: Market, f: Face, u:number) {
  const {m,box,across,up} = k;
  for (let j=1;j<8;j++) {
    const y=deck-j*rise;
    const w=4.53+.273*j;
    box(m.granite,f,u,(y+paving-.012)/2,edge+(j-.5)*stair,w,y-paving+.012,stair);
    across(m.silver,f,u-w/2+.015,u+w/2-.015,y-.03,edge+j*stair+.004,.011,.019);
  }
  // Seats are inlaid into successive treads, each with a small round shelf.
  for (const j of [2,5,7]) {
    const x=u+1.865+.097*j, d=edge+(j-.58)*stair, y=deck-j*rise;
    box(m.wood,f,x,y+.126,d,.65,.252,.538);
    box(m.wood,f,x,y+.261,d-.018,.714,.045,.583);
    up(m.steel,f,x-.396,y-.11,y+.552,d,.032);
    k.g.add(new THREE.CylinderGeometry(.141,.141,.027,12),m.steel.material,f(x-.396,y+.565,d));
  }
}

function ramp(k:Market) {
  const {m,box,up} = k;
  const a=13.24, b=27.64, left=edge, right=4.08;
  const floor=(x:number)=>deck-(deck-paving)*(x-a)/(b-a);
  box(m.granite,east,a-.751,(deck+paving-.02)/2,(left+right)/2,1.503,deck-paving+.02,right-left);
  m.granite.quad(east(a,deck,left),east(a,deck,right),east(b,paving,right),east(b,paving,left));
  m.granite.triangle(east(a,paving,right),east(b,paving,right),east(a,deck,right));
  m.granite.triangle(east(a,deck,left),east(b,paving,left),east(a,paving,left));
  for (const d of [left+.041,right-.041]) {
    for (let j=0;j<=10;j++) {
      const x=a+(b-a)*j/10;
      up(m.steel,east,x,floor(x)-.017,floor(x)+1.012,d,.043);
    }
    for (const h of [.071,.733,1.01]) m.steel.strut(east(a,deck+h,d),east(b,paving+h,d),.045,6);
  }
}

function cornerSteps(k:Market) {
  const {m,across,up} = k;
  // Independent arcs flank the central planter. There is no opening in
  // the yellow wall. Both sets of steps lead to the continuous gallery.
  for (const side of [-1,1]) {
    const low=side===1 ? 0 : arcLength-3.17;
    for (let i=1;i<8;i++) {
      const d=edge+(i-1)*stair, y=deck-i*rise;
      for (let j=0;j<7;j++) {
        const a=low+j*3.17/7, b=low+(j+1)*3.17/7;
        m.granite.quad(corner(a,y,d),corner(a,y,d+stair),corner(b,y,d+stair),corner(b,y,d));
        m.granite.quad(corner(a,y,d+stair),corner(b,y,d+stair),corner(b,y-rise,d+stair),corner(a,y-rise,d+stair));
      }
      for(const u of [low,low+3.17]) {
        m.granite.quad(corner(u,paving,d),corner(u,y,d),corner(u,y,d+stair),corner(u,paving,d+stair));
      }
    }
  }
  fence(k,corner,3.17,arcLength-3.17);
  for (let i=0;i<32;i++) {
    const u=arcLength*i/32,v=arcLength*(i+1)/32;
    m.saffron.quad(corner(u,deck,0),corner(v,deck,0),corner(v,4.15,0),corner(u,4.15,0));
    m.steel.quad(corner(u,4.15,.017),corner(v,4.15,.017),corner(v,4.34,.017),corner(u,4.34,.017));
  }
  const centre=arcLength/2;
  inscription(k,m.steel,corner,'南外滩量身定制中心',centre,2.963,.044,1.84,.174,true);
  inscription(k,m.steel,corner,'South Bund Custom Tailoring Center',centre,2.767,.048,1.93,.064);
  for(const x of [-3.49,3.49]) up(m.steel,corner,centre+x,deck,4.37,1.88,.11);
  for(let j=0;j<6;j++) {
    const u=centre+(j-2.5)*1.31;
    const start=.102+j%3*.167;
    across(m.steel,corner,u-.51,u+.51,deck+start,edge+.039,.052,.074);
    up(m.steel,corner,u-.51,deck+start,deck+.959,edge+.039,.067);
    m.steel.strut(corner(u-.51,deck+.949,edge+.039),corner(u+.51,deck+start,edge+.039),.055);
  }
}

function plants(k:Market,f:Face,u:number,d:number,y:number,n:number,pitch:number) {
  const {m}=k;
  for(let i=0;i<n;i++) {
    const x=u+(i-(n-1)/2)*pitch, v=d+.084*Math.sin(9*i), h=.29+.142*Math.cos(i*2.8);
    for(let j=0;j<7;j++) {
      const t=j*2.39+i, a=.184*Math.cos(t), b=.196*Math.sin(t);
      const leaf=j%3 ? m.green : m.grass;
      const base=f(x,y-.024,v),l=f(x+.56*a-.037,y+h*.75,v+.55*b+.055);
      const r=f(x+.56*a+.043,y+h*.66,v+.57*b-.045),tip=f(x+a,y+h,v+b);
      leaf.triangle(base,l,r);leaf.triangle(l,tip,r);
    }
    if (i%3===0) {
      const tint=[m.ivory,m.rose,m.wine,m.ivory][Math.floor(i/3)%4];
      for (let j=0;j<(f===corner?3:1);j++) {
        const p=2.12*j;
        k.g.add(new THREE.IcosahedronGeometry(.096,0),tint.material,
          f(x+.094*Math.cos(p),y+h*.95,v+.075*Math.sin(p)));
      }
    }
  }
}

function garden(k:Market) {
  const {m,slab,rect,box}=k;
  const bed=(f:Face,u:number,w:number,d:number,y:number) => {
    box(m.granite,f,u,(y+paving-.015)/2,d,w,y-paving+.015,.774);
    plants(k,f,u,d,y,Math.ceil(w/.28),.266);
  };
  for (const [x,w] of [[5.86,7.6],[15.41,7.7],[31,8.61],[47.1,6.812]]) bed(south,x,w,2.79,.558);
  bed(east,2.38,4.34,2.91,.51);
  bed(east,30.02,1.42,3.28,.74);
  bed(east,16.473,7.105,4.56,.42);
  for(let j=0;j<2;j++) {
    const path:Plan=[];
    const a=3.192+.66*j,b=arcLength-a,v=2.315+.928*j;
    for(let i=0;i<=18;i++)path.push(planPoint(corner,a+(b-a)*i/18,v));
    for(let i=18;i>=0;i--)path.push(planPoint(corner,a+(b-a)*i/18,v+.926));
    const y=.804-.316*j;
    slab(m.granite,path,paving-.012,y);
    plants(k,corner,arcLength/2,v+.489,y,33-6*j,.263);
  }
  // Low original timber benches. A short section of the platform fence
  // acts as their backrest without eating into the ramp's clear width.
  for(const [x,z,w] of [[16,42.52,3.6],[28,42.52,2.69],[46.01,42.52,2.7]]) {
    for (const dx of [-w*.36,w*.36]) rect(m.steel,x+dx,deck+.191,z,.098,.382,.41);
    for(let j=0;j<5;j++) rect(m.wood,x,deck+.412,z-.224+j*.112,w,.078,.10);
  }
  for(const [x,z,r] of [[47.06,46.59,2.72],[67.41,32.43,2.58],[67.23,9.7,2.38]]) {
    rect(m.steel,x,paving+.022,z,1.23,.044,1.23);
    const fork: Vec3=[x-.154,3.59,z+.247];
    m.wood.strut([x,paving,z],fork,.312,8);
    for (let j=0;j<6;j++) {
      const t=j*2.399, high=5.12+1.707*Math.sin(1.25*j)**2;
      const tip: Vec3=[x+Math.sin(t)*1.246,high,z+Math.cos(t)*1.367];
      m.wood.strut(fork,tip,.118,6);
      for(let i=0;i<3;i++) {
        const a=t+i*2.23;
        const p:Vec3=[tip[0]+Math.sin(a)*.825,high+.228*i,tip[2]+Math.cos(a)*.831];
        const geo=new THREE.IcosahedronGeometry(1,0).scale(.463*r,.372*r,.485*r).rotateY(a);
        k.g.add(geo,(i===2 && j%3===1 ? m.grass : m.green).material,p);
      }
    }
  }
}

export function street(k:Market) {
  const {m,slab}=k;
  const walk:Plan = [[0,42.88],[0,45.62],[27.3,44.83],[50.31,48.25],[61.71,49.55],
    [66.32,46.8],[68.89,42.12],[69.23,0],[63.26,0]];
  for(let i=0;i<=32;i++) walk.push(planPoint(corner,arcLength*(1-i/32),2.256));
  slab(m.paving,walk,.012,paving);
  glazedStreet(k,south,51.2,doors.south,[11,3],['','','','TOM & JENNY','','KATE & KEVIN','','PETER TINA','FIONA DRESS','','','','','']);
  glazedStreet(k,east,30.8,doors.east,[2,7],['','','MICHAEL STINA','SOPHIE','','JOYCE & RITA','','SAMTH','']);
  canopy(k,south,51.2,21);
  canopy(k,corner,arcLength,10);
  canopy(k,east,30.8,13);
  for (const [f,w,a] of [[south,51.2,doors.south],[east,30.8,doors.east]] as const) {
    fence(k,f,0,a-2.292);
    fence(k,f,a+2.292,f===south?w:11.72);
    entranceStairs(k,f,a);
  }
  fence(k,east,27.64,30.8);
  ramp(k);
  cornerSteps(k);
  garden(k);
}
