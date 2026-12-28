import { edge, landing, podium, type Pavilion, type QuayEdge, type QuayKit } from './space-shanghai-poly-pudong-quay-kit';

const base=podium+.031, head=landing-.547;

// The architect's ground plan has revolving doors in the splayed ends
// of all four cores. Keep a clear, straight-through passage between them.
function drum(k:QuayKit, f:QuayEdge, u:number, sign:number) {
  const {m,disk}=k;
  const center=f.at(u,-.027), radius=1.01, hi=base+2.774;
  disk(m.trim,center,base-.011,base+.019,radius+.024,18);
  disk(m.silver,center,hi,hi+.124,radius+.043,18);
  disk(m.pearl,center,hi-.013,hi+.004,radius-.089,18);
  disk(m.steel,center,base+.013,hi-.012,.065,10);
  const p=(a:number,y:number,r=radius)=>f.v(u+r*Math.cos(a),y,r*Math.sin(a)-.027);
  for(const begin of [-.79,Math.PI-.79]) {
    for(let j=0;j<6;j++) {
      const a=begin+j*1.58/6, b=begin+(j+1)*1.58/6;
      m.lobby.quad(p(a,base+.046),p(a,hi),p(b,hi),p(b,base+.046));
      m.bronze.strut(p(a,base+.057),p(b,base+.057),.041);
      if(j===0||j===5) {
        const side=j===0?a:b;
        m.steel.strut(p(side,base+.021),p(side,hi),.045);
      }
    }
  }
  for(let i=0;i<3;i++) {
    const a=.21+sign*2*Math.PI*i/3;
    const low=base+.075,r=.935;
    m.lobby.quad(p(a,low,.044),p(a,hi-.061,.044),p(a,hi-.061,r),p(a,low,r));
    m.steel.strut(p(a,low,r),p(a,hi-.06,r),.039);
    m.silver.strut(p(a,base+1.023,.045),p(a,base+1.023,r),.041);
  }
}

function entrance(k:QuayKit, f:QuayEdge) {
  const {m}=k, u=f.span/2;
  const hi=base+2.94;
  f.band(m.bronze,0,f.span,hi-.098,hi+.069,-.163,.144);
  f.pane(m.lobby,0,f.span,hi+.05,head,-.044);
  for(const sign of [-1,1]) {
    drum(k,f,u+sign*2.248,sign);
    const outer=u+sign*3.262,inner=u+sign*1.21;
    const far=sign<0?0:f.span;
    f.pane(m.lobby,outer,far,base+.044,hi,-.059);
    for(const t of [outer,inner,far]) {
      f.band(m.bronze,t-.046,t+.046,base,head,-.148,.057);
      f.band(m.steel,t-.021,t+.021,base+.12,head-.086,.057,.069,false,false);
    }
    // Paired leaves held back along the reveal.
    m.lobby.quad(f.v(inner,base+.06),f.v(inner,hi-.125),
      f.v(inner+sign*.016,hi-.125,-1.086),f.v(inner+sign*.016,base+.06,-1.086));
    m.silver.strut(f.v(inner+sign*.016,base+.06,-1.08),f.v(inner+sign*.016,hi-.126,-1.08),.042);
    m.steel.strut(f.v(inner-sign*.067,base+.72,-.9),f.v(inner-sign*.067,base+1.63,-.9),.037,8);
    for(const h of [.784,1.566]) m.steel.strut(f.v(inner,base+h,-.9),f.v(inner-sign*.067,base+h,-.9),.031);
  }
  f.band(m.trim,u-1.216,u+1.216,base-.031,base+.004,-.017,.337);
  f.band(m.steel,u-1.17,u+1.17,base+.002,base+.009,.02,.078);
}

function skin(k:QuayKit, p:Pavilion) {
  const {m}=k;
  p.lobby.forEach((a,i,points)=>{
    const b=points[(i+1)%points.length];
    const f=p.mirror?edge(a,b):edge(b,a);
    if(i===4||i===7) {
      entrance(k,f);
      return;
    }
    const n=Math.round(f.span/1.468);
    f.pane(m.lobby,0,f.span,base+.054,head-.082,0);
    f.band(m.bronze,0,f.span,base,base+.108,-.139,.046,false);
    f.band(m.bronze,0,f.span,head-.148,head-.002,-.139,.052,false);
    f.band(m.silver,0,f.span,head-.871,head-.829,-.081,.026,false);
    for(let j=0;j<n;j++) {
      const u=f.span*j/n;
      f.band(m.silver,u-.032,u+.032,base+.105,head-.093,-.163,.039,false);
    }
  });
}

function liftCore(k:QuayKit,p:Pavilion) {
  const {m, slab}=k;
  const rect=(w:number,z:number,d:number)=>p.plan([[w,z],[8.954,z],[8.954,z+d],[w,z+d]]);
  // Two enclosed stairs flank a bank of three lifts on the side of
  // the core. No made-up lift travel to office levels or below grade.
  for(const t of [8.9,30.453]) {
    slab(m.fascia,rect(1.841,t,5.79),base-.016,head+.016);
    const f=edge(p.at(1.84,t),p.at(1.84,t+5.79));
    const normal=p.mirror?1:-1;
    const d=(depth:number)=>depth*normal;
    function facing(mat:typeof m.oak,l:number,r:number,lo:number,hi:number,h:number) {
      f.pane(mat,normal<0?r:l,normal<0?l:r,lo,hi,d(h));
    }
    facing(m.reveal,1.753,3.316,base,base+2.665,.034);
    facing(m.oak,1.814,3.254,base+.045,base+2.594,.045);
    facing(m.steel,1.91,2.002,base+.832,base+1.124,.083);
    facing(m.bronze,.018,5.756,base,base+.082,.026);
  }
  slab(m.oak,rect(3.08,14.687,15.734),base-.007,head+.02);
  const f=p.mirror?edge(p.at(3.08,16.72),p.at(3.08,28.38)):edge(p.at(3.08,28.38),p.at(3.08,16.72));
  f.band(m.fascia,0,f.span,base-.016,head-.012,-.021,.183);
  for(let j=0;j<3;j++){
    const u=f.span*(j+.5)/3;
    f.band(m.reveal,u-.987,u+.987,base,base+2.742,.175,.246);
    for(const s of [-1,1]){
      const x=u+s*.426;
      f.band(m.steel,x-.416,x+.416,base+.019,base+2.612,.241,.257,false,false);
      f.band(m.bronze,x+s*.455-.034,x+s*.455+.034,base+.015,base+2.687,.242,.349);
    }
    f.band(m.silver,u-.898,u+.898,base+2.636,base+2.72,.248,.34);
    f.band(m.reveal,u-.218,u+.218,base+2.887,base+3.004,.178,.207);
    f.band(m.lamp,u-.045,u+.045,base+2.924,base+2.968,.206,.212);
    f.band(m.bronze,u+1.232,u+1.394,base+.838,base+1.327,.165,.246);
    for(const z of [.996,1.139])f.band(m.pearl,u+1.281,u+1.345,base+z,base+z+.057,.239,.261);
  }
  f.band(m.bronze,.015,f.span-.015,base,base+.124,.17,.201);
  f.band(m.lamp,.12,f.span-.12,head-.229,head-.17,.182,.244);
}

function fixtures(k:QuayKit,p:Pavilion) {
  const {m, disk}=k;
  const core=(a:number,b:number,v:number)=>edge(p.at(a,v),p.at(b,v));
  const short=(t:number,mirror=false)=>mirror?edge(p.at(-4.68,t),p.at(-8.46,t)):core(-8.46,-4.68,t);
  for(const t of [3.18,11.21,18.50,26.883,34.54,41.698]) {
    // The straight exposed line remains clear of the two canted entries.
    for(const u of [-6.97,0]){
      const pos=p.at(u,t);
      disk(m.soffit,pos,base-.007,head+.007,.336,12);
      disk(m.steel,pos,base-.005,base+.192,.364,12);
      disk(m.bronze,pos,head-.083,head,.352,12);
    }
  }
  for(const t of [5.19,13.482,22.58,31.654,39.13]) {
    const f=core(-5.66,-1.352,t);
    f.band(m.reveal,0,f.span,head-.086,head+.015,-.136,.136,false);
    f.band(m.pearl,.036,f.span-.036,head-.096,head-.082,-.084,.084,false);
  }
  for(const v of [5.68,10.315,15.15,19.98,25.3,30.25,35.06,39.89]) {
    for(const u of [1.112,-6.245]) {
      disk(m.bronze,p.at(u,v),head-.116,head+.016,.143,10);
      disk(m.lamp,p.at(u,v),head-.128,head-.113,.116,10);
    }
  }
  for(const t of [6.9,36.902]) {
    const f=short(t,t<10);
    f.band(m.bronze,.014,f.span-.014,base+.096,base+.30,-.22,.22);
    f.band(m.oak,0,f.span,base+.298,base+.431,-.277,.277);
    for(const x of [.28,f.span-.28]) f.band(m.trim,x-.065,x+.065,base,base+.121,-.192,.163);
  }
  for(const t of [3.3,41.45]) {
    const f=core(-5.422,-1.49,t);
    f.band(m.trim,0,f.span,base+.001,base+.006,-.773,.773);
    for(let j=0;j<11;j++) {
      const v=-.64+j*.128;
      f.band(m.silver,.032,f.span-.032,base+.005,base+.013,v-.012,v+.012,false,false);
    }
  }
  // The two timber wall returns are aligned with the stair housings.
  for(const t of [8.9,36.24]) {
    const f=t<10?core(1.92,8.873,t):edge(p.at(8.873,t),p.at(1.92,t));
    const sign=p.mirror?-1:1;
    f.band(m.oak,0,f.span,base+.014,head-.209,sign*.028-.065,sign*.028+.065);
    for(let j=0;j<6;j++) {
      const u=.944+j*1.021;
      f.band(m.bronze,u-.011,u+.011,base+.017,head-.217,sign*.106-.019,sign*.106+.019,false);
    }
  }
}

export function lobby(k:QuayKit,p:Pavilion) {
  k.slab(k.m.floor,p.lobby,podium-.048,base);
  skin(k,p);
  fixtures(k,p);
  liftCore(k,p);
}
