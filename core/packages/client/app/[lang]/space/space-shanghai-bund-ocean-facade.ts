import { front, type Face } from './space-shanghai-block';
import {
  balcony, base, bends, drumArc, drumPlan, drumTop, edgeX, edgeZ, entry, faces,
  office, oval, pitch, plan, prow, segments, shaft, shaftR, signs, soffit, step, type Ocean,
} from './space-shanghai-bund-ocean-kit';

// The office strip and the lobby are transparent through to the real rooms.
// Elsewhere whole storeys share a pane grid, interrupted by the 17F reveals.
function glazing(k:Ocean, f:Face, col:number, u:number, w:number, count:number, round:boolean, door=false) {
  const {m,part,sheet} = k;
  const mat = round ? m.mirror : m.windows;
  const x = round ? 0 : -.142;
  const rail = (y:number, h:number, out:number, depth:number, finish=m.silver) => {
    if (h<.16 && y>base && (y<office || y>office+pitch)) {
      sheet(finish,f,w,y-h/2,y+h/2,x+out+depth/2,u);
    } else part(finish,f,u,y,x+out,w,h,depth);
  };
  const height = office + 2.65;
  const windows = (bottom:number, top:number, rows:number, level:number) =>
    sheet(mat,f,w,bottom,top,x,u,col,level,count,rows);
  if (!door) {
    sheet(m.glass,f,w,entry+.22,soffit,x,u);
    rail(entry+.14,.28,.015,.24,m.plinth);
    for (const y of [3.36,balcony,7.42]) rail(y,y===balcony?.41:.113,0,.206,m.sash);
  } else {
    sheet(m.glass,f,w,balcony,soffit,x,u);
    rail(7.42,.113,0,.206,m.sash);
  }
  windows(soffit,base,1,1);
  windows(base,office,13,2);
  windows(office+pitch,step,3,16);
  sheet(m.glass,f,w,office+.39,height,x,u);
  rail(office+.108,.598,-.035,.226,round ? m.fins : m.silver);
  rail(office+.427,.079,.026,.199);
  rail((height+office+pitch)/2,office+pitch-height,-.037,.229,m.fins);
  rail(office+2.611,.113,0,.181);
  rail(base-.011,.16,.057,.198);
  // The flat wings have pale horizontal spandrels with recessed paired lights.
  // At the bows, alternating thin and thick rails wrap the uninterrupted glass.
  for (let row=0;row<17;row++) {
    if (row===13) continue;
    const y=base+row*pitch;
    if (round) {
      rail(y+.343,.103,.046,.097);
      rail(y+2.556,.058,.038,.085,m.sash);
    } else if (row<15) {
      rail(y+.053,1.014,.036,.124,m.silver);
      rail(y+.566,.071,.072,.149,m.sash);
    }
  }
  for (let j=1; j<=count; j++) {
    const pos = u+w*(j/count-.5);
    const bottom = door ? balcony : entry;
    const width = round ? .065 : j*2===count ? .157 : .084;
    part(j*2===count ? m.silver : m.sash,f,pos,(step+bottom)/2,x+.015,width,step-bottom,.14);
    if (!round && j*2===count) {
      part(m.silver,f,pos,base+(step-base)*.5,x+.097,.244,step-base,.116);
    }
    // A few top-hung vents catch a second sky reflection at a different angle.
    if (round && col % 3===0) for (let row=0;row<17;row++) {
      if (row===13 || (row*7+col)%9>1) continue;
      const across=pos-w*.5/count, half=w*.361/count, y=base+row*pitch+1.1;
      const p=f(across-half,y,.219),q=f(across+half,y,.219);
      const r=f(across+half,y+1.312,.027),s=f(across-half,y+1.312,.027);
      m.fins.quad(p,q,r,s);
      m.silver.chain([p,q,r,s],.053,4,true);
    }
  }
}

function squareCorners(k:Ocean) {
  const {part,sheet,m} = k;
  faces.forEach(({face:f,half,gap,sides},index)=>{
    const bay=(half-gap)/2;
    for (const s of sides) {
      for (let j=0;j<2;j++) {
        const u=s*(gap+bay*(.5+j));
        glazing(k,f,10+index*32+s*8+j*4,u,bay,4,false);
        const top=step-.68, y=step-5.96;
        part(m.fins,f,u,(y+top)/2,.018,bay-.605,top-y,.14);
        for (let l=0;l<16;l++) {
          const h=y+(top-y)*(l+.42)/16;
          part(m.sash,f,u,h,.146,bay-.644,.107,.157);
          sheet(m.silver,f,bay-.693,h+.033,h+.063,.23,u);
        }
      }
      for (const j of [0,1]) {
        const u=s*(gap+j*bay), w=j===0 ? .968 : .801;
        part(m.rose,f,u,(base+step)/2,.074,w,step-base,.644);
        part(m.plinth,f,u,base*.5,.031,w+.222,base,.641);
        part(m.rose,f,u,base-.57,.127,w+.453,.493,.728);
        part(m.plinth,f,u,.567,.192,w+.412,1.097,.693);
        part(m.silver,f,u+s*(w/2+.027),(step+base)*.5,.224,.068,step-base,.151);
      }
      // A projecting service ledge with slotted grilles wraps each shoulder.
      const span=half-gap,u=s*(gap+span/2);
      part(m.plinth,f,u,base-.381,.347,span+.21,.424,.95);
      part(m.rose,f,u,base-.158,.457,span+.32,.183,1.08);
      part(m.silver,f,u,base-.033,.573,span+.423,.092,1.192);
      part(m.rose,f,u,step-.416,.119,span+.161,.913,.873);
      part(m.silver,f,u,step+.039,.732,span+.91,.133,1.75);
      part(m.sash,f,u,step-.079,1.664,span+1.171,.179,.157);
      for (let j=0;j<9;j++) {
        const slot=s*(gap+span*(j+.5)/9);
        part(m.sash,f,slot,step-.197,1.044,.091,.162,1.385);
      }
    }
  });
  // The fourth corner has continuous glazing around the projecting shaft.
  for (const [sx,sz] of [[1,1],[-1,-1],[1,-1]]) {
    const x=edgeX*sx, z=edgeZ*sz;
    k.box(m.rose,x,(step+base)/2,z,.994,step-base,1.03);
    k.box(m.plinth,x,base/2,z,1.312,base,1.354);
    k.box(m.rose,x,base-.498,z,1.49,.57,1.55);
    k.box(m.plinth,x,.55,z,1.628,1.068,1.63);
    k.box(m.rose,x,step+.164,z,1.406,.652,1.38);
    const h=drumTop-.746;
    k.box(m.silver,x,(h+step)*.5,z,.95,h-step,.99);
    for (let j=1;j<9;j++) k.box(m.sash,x,step+j*1.347,z,.966,.039,1.006);
    const a:[number,number,number]=[x,h,z];
    const b:[number,number,number]=[x*.671,h,z*.671];
    m.silver.strut(a,b,1.109,4,1.138);
    k.box(m.silver,x,h,z,1.087,1.111,1.091);
    m.wash.strut([x*1.034,step+.38,z*1.032],[x*1.034,h,z*1.032],.087);
  }
}

export function oceanEnvelope(k:Ocean) {
  const {m,part,sheet,floor} = k;
  squareCorners(k);
  bends.forEach((curve,j)=>segments(curve,(f,w,i)=>{
    glazing(k,f,132+j*30+i,0,w,1,true,j===3);
  }));
  // Boxed vertical shaft below the projecting name sign. A continuous
  // opaque liner behind the fluted half-round closes both occupied floors.
  const arch = [oval(123.75),...prow(),oval(146.25)];
  segments(arch,(f,w,i)=>{
    sheet(m.fins,f,w,entry,85.193);
    sheet(m.dark,f,w*.243,entry,85.193,.014,w*.289);
    sheet(m.silver,f,w*.051,entry,85.193,.022,w*.109);
    part(i%3===0 ? m.silver : m.sash,f,w/2,42.664,.036,.079,85.263,.117);
    if (i%2===0) sheet(m.wash,f,.113,1.29,84.95,.094,w/2);
    part(m.plinth,f,0,.395,.065,w,.79,.178);
  });
  part(m.plinth,shaft,0,(85.331+entry)/2,.111,2*shaftR+.047,85.331-entry,.302);
  for (const s of signs) {
    part(m.rose,shaft,s*shaftR,42.701,.391,.631,85.396,1.487);
    part(m.silver,shaft,s*(shaftR+.163),42.747,1.157,.108,85.118,.088);
  }
  // The three unglazed corner bays end at floor 20. Four smaller floors
  // continue with circular window strips inside the freestanding frames.
  segments(drumArc,(f,w,i)=>{
    sheet(m.mirror,f,w,step,drumTop,0,0,401+i,19,1,4);
    part(m.sash,f,w/2,(drumTop+step)/2,.02,.047,drumTop-step,.114);
    for (let row=0;row<4;row++) {
      const y=step+row*pitch;
      sheet(m.silver,f,w,y+.287,y+.403,.096);
      sheet(m.sash,f,w,y+2.523,y+2.59,.067);
    }
    if (i%8===5) {
      part(m.rose,f,w*.5,(drumTop+step)/2,.117,.844,drumTop-step,.45);
    }
  });
  floor(m.sash,plan,step-.142,.154);
  floor(m.silver,drumPlan,drumTop-.174,.22);
  floor(m.porcelain,plan,soffit,.18);
  floor(m.carpet,plan,office-.206,.206);
  floor(m.porcelain,plan,office+2.65,.249);
}

// Narrow stone splays and paired doors flank an unobstructed level threshold.
export function oceanArrival(k:Ocean) {
  const {m,box,part,sheet,label,plant} = k;
  const f=faces[0].face;
  box(m.pave,0,.099,-20.762,29.86,.198,7.496);
  box(m.plinth,0,.114,-16.532,29.753,.18,1.262);
  box(m.stone,0,.196,-20.612,7.62,.028,7.536);
  for (const s of signs) {
    box(m.plinth,s*3.747,.211,-20.56,.136,.013,7.801);
    box(m.brass,s*3.637,.211,-20.516,.038,.012,7.68);
    box(m.sash,s*6.968,.205,-20.479,.157,.026,7.848);
    for (let j=0;j<3;j++) {
      const x=s*(8.3+2.63*j);
      cylinderBollard(k,x,-23.447);
    }
    for (const x of [4.95,12.16]) plant(s*x,.199,-18.37,x<5 ? 1.379 : 1.734);
    part(m.plinth,f,s*3.943,2.389,.261,.969,4.778,.953);
    part(m.brass,f,s*3.557,2.238,.766,.149,4.476,.082);
    part(m.stone,f,s*3.943,.593,.302,1.159,.77,1.037);
    part(m.walnut,f,s*3.99,1.926,.781,.67,.461,.069);
    label(m.opal,f,'378',[s*3.99,1.943,.827],.502,.193,.018);
    sheet(m.glass,f,1.784,entry,3.438,.197,s*2.567);
    part(m.brass,f,s*1.621,1.833,.196,.178,3.315,.198);
    part(m.sash,f,s*2.54,.356,.199,1.794,.188,.124);
    // Door leaves held open, with long pull handles on both sides.
    const x=s*1.581,z=-edgeZ+.543;
    const hinge=front([x,z-s*.685],[x,z+s*.685]);
    sheet(m.glass,hinge,1.343,.37,3.307);
    for (const t of signs) {
      box(m.sash,x,1.851,z+t*.685,.083,3.21,.083);
      box(m.brass,x+t*.099,1.491,z+.501,.042,1.295,.041);
      for (const y of [.98,2.006]) box(m.brass,x+t*.052,y,z+.501,.105,.042,.042);
    }
    for (const y of [.351,3.306]) box(m.brass,x,y,z,.082,.134,1.32);
    part(m.silver,f,s*4.757,4.48,2.698,.157,.249,5.416);
    part(m.sash,f,s*4.768,4.88,2.697,.092,.083,5.392);
    for (const t of [1.64,4.894]) {
      m.silver.strut(f(s*4.765,6.8,.411),f(s*4.765,4.816,t),.067,8);
    }
  }
  part(m.brass,f,0,3.428,.208,7.113,.158,.235);
  sheet(m.glass,f,6.985,3.476,4.712,.208);
  part(m.sash,f,0,4.625,.326,8.165,.364,.562);
  part(m.sash,f,0,4.624,5.381,9.91,.472,.195);
  part(m.brass,f,0,4.413,5.493,9.907,.053,.037);
  label(m.opal,f,'COSCO SHIPPING',[0,4.657,5.495],4.696,.257,.046);
  for (let i=-5;i<=5;i++) {
    const x=i*.837;
    part(m.silver,f,x,4.672,2.829,.079,.193,5.011);
    part(m.lamp,f,x,4.563,2.844,.036,.047,4.873);
  }
  for (let i=0;i<4;i++) {
    const y=4.786, p=i*1.215+.577;
    m.glass.quad(f(-4.754,y,p),f(-4.754,y,p+1.201),f(4.754,y,p+1.201),f(4.754,y,p));
    part(m.sash,f,0,y-.012,p,9.62,.071,.063);
  }
}

function cylinderBollard(k:Ocean, x:number, z:number) {
  k.cylinder(k.m.sash,x,.603,z,.092,.815,.126);
  k.cylinder(k.m.opal,x,.935,z,.096,.059);
  k.cylinder(k.m.silver,x,1.022,z,.109,.06);
}
