import { localFace } from './space-shanghai-block';
import { bay, both, box, halfPi, panel, plain, plaza, row, type Shipyard } from './space-shanghai-bund-yangpu-douyin-kit';

// The outer ridge tips overshoot the line of the eaves at each end.
// The black A-shaped window underneath is set inward, behind its reveals.
const axis=-42.27, half=25.55, length=21.79, pitch=24.99;
const first=6.49, last=first+length+pitch*2;
const ridge=24.3, eaves=22.15;
function fold(site:Shipyard,z:number) {
  const {m}=site, d=length/2;
  for(const side of both) {
    const f=localFace(axis+side*half,z,-halfPi*side);
    panel(m.shade,f,-d,d,plaza, eaves,-1.02,4,0,12,6);
    // Side cladding folds out towards the projecting ridge girder.
    const tip=f(0,ridge,2.38);
    m.copper.triangle(f(-d,plaza),tip,f(-d,eaves));
    m.copper.triangle(tip,f(d,plaza),f(d,eaves));
    m.coal.quad(f(-d,plaza,-1.02),f(0,ridge,-1.02),tip,f(-d,plaza));
    m.coal.quad(f(0,ridge,-1.02),f(d,plaza,-1.02),f(d,plaza),tip);
    m.coal.triangle(f(-d,eaves,-1.02),f(d,eaves,-1.02),f(0,ridge,-1.02));
    for(const s of both) {
      m.shell.strut(f(s*(d-.173),.34,.13),f(0,ridge-.31,2.43),.75,4,.846);
      m.shell.strut(f(s*d,eaves-.18,.043),f(0,ridge,2.381),.35);
      m.shell.strut(f(s*(d-.18),plaza),f(s*(d-.18),eaves),.352);
      // Horizontal folds break up each downturned copper cheek.
      for(let j=1;j<=22;j++) {
        const t=j/23, y=plaza+(eaves-plaza)*t;
        const a=f(s*d,y,.028), b=f(s*d*(1-t),y+(ridge-eaves)*t,2.38*t+.028);
        const l=f(s*d,y-.061,.028),r=f(s*d*(1-t),y+(ridge-eaves)*t-.061,2.38*t+.028);
        if(s>0) m.bronze.quad(r,l,a,b); else m.bronze.quad(l,r,b,a);
        const c=f(s*d,y+.097,.049),e=f(s*d*(1-t),y+(ridge-eaves)*t+.097,2.38*t+.049);
        if(s>0) m.wash.quad(b,a,c,e); else m.wash.quad(a,b,e,c);
      }
    }
    for(let j=1;j<23;j++){
      const y=plaza+j*.967, width=d*(1-(y-plaza)/(ridge-plaza));
      m.coal.strut(f(-width,y,-.71),f(width,y,-.71),.325,4,.134);
    }
    box(m.coal,0,11.41,-.82,.18,22.21,.29,f);
    for(const s of both) m.coal.strut(f(s*7.83,plaza,-.89),f(s*7.83,6.79,-.89),.16);
    // Bent copper sheets rise in the middle of each of the three barrels.
    const z0=z+side*d;
    const A:[number,number,number]=[axis-half,eaves,z0];
    const B:[number,number,number]=[axis+half,eaves,z0];
    const C:[number,number,number]=[axis+half+2.38,ridge,z];
    const D:[number,number,number]=[axis-half-2.38,ridge,z];
    if(side>0) m.copper.quad(A,B,C,D); else m.copper.quad(B,A,D,C);
    for(let j=1;j<15;j++) {
      const x=-1+2*j/15;
      m.bronze.strut([axis+x*half,eaves+.034,z0],[axis+x*(half+2.38),ridge+.034,z],.075);
    }
  }
  box(m.shell,axis,ridge+.035,z,2*half+4.72,.12,.235);
}

function glazedEnd(site:Shipyard,rear:boolean) {
  const {m}=site;
  const f=localFace(axis,rear?first:last,rear?Math.PI:0);
  const width=half*2,step=width/8;
  for(const i of row(8)) {
    const u=i*step-half;
    panel(m.shade,f,u,u+step,4.72,eaves-.56,-.773,i*4,0,4,5);
    for(const k of [1,2,3])
      m.coal.strut(f(u+k*step/4,4.69,-.617),f(u+k*step/4,eaves-.46,-.617),.116);
    for(let j=0;j<14;j++) {
      const y=4.8+j*1.218;
      m.bronze.strut(f(u,y,-.25),f(u+step,y,-.25),.41,4,.119);
    }
    panel(i===3||i===4?m.shop:m.shade,f,u,u+step,.32,4.77,-1.53,i*4,0,4,1);
    for(const k of [1,2,3]) m.grey.strut(f(u+k*step/4,.31,-1.436),f(u+k*step/4,4.72,-1.436),.093);
    box(m.bronze,u+step/2,4.72,-.92,step-.18,.33,1.59,f);
  }
  for(const i of row(9)){
    const x=i*step-half;
    const main=i===0||i===8;
    box(main?m.shell:m.bronze,x,11.25,-.635,main?.88:.328,21.96,main?1.88:1.47,f);
    if(!main) box(m.wash,x,11.76,.113,.059,20.05,.035,f);
  }
  box(m.shell,0,eaves-.209,-.463,width+.74,.743,1.52,f);
  if(!rear) {
    box(m.grey,0,4.29,.07,14.82,.288,3.84,f);
    for(const x of [-5.87,-2.133,2.133,5.87]) {
      box(m.lamp,x,4.132,.67,3.15,.023,.205,f);
      m.coal.strut(f(x,5.93,-.685),f(x,4.31,1.75),.053);
    }
    for(const s of both) box(m.bronze,s*1.19,1.846,-1.39,.053,1.64,.086,f);
  }
}
export function performanceCentre(site:Shipyard) {
  const {m}=site;
  for(const i of row(3)) fold(site,first+length/2+i*pitch);
  for(const i of row(2)) {
    const z=first+length+i*pitch+(pitch-length)/2;
    box(m.coal,axis,10.9,z,half*2-.54,21.31,pitch-length+.03);
    box(m.sky,axis,21.64,z,half*2-.76,.34,pitch-length-.16);
    for(const j of row(26)) box(m.shell,axis-24.5+j*1.96,21.91,z,.091,.221,pitch-length+.21);
    for(const side of both) {
      box(m.shell,axis,21.99,z+side*(pitch-length)/2,half*2,.42,.38);
      box(m.grey,axis+side*(half-.14),11.05,z,.36,21.57,pitch-length-.12);
      box(m.coal,axis+side*half,11.05,z,.051,20.88,1.43);
    }
  }
  for(const rear of [true,false]) glazedEnd(site,rear);
  // Annex shown in the plan between the folded hall and the plinth.
  bay(m.coal,plain,-54.65,-29.87,plaza,15.93,-4.96,first);
  for(const x of [-54.72,-29.8]) {
    const f=localFace(x,.89,x<-40?halfPi:-halfPi);
    panel(m.shade,f,-5.29,5.29,.55,15.75,.041,3,0,6,4);
    for(const u of [-3.58,-1.79,0,1.79,3.58]) box(m.grey,u,8.1,.106,.107,15.17,.142,f);
  }
}
