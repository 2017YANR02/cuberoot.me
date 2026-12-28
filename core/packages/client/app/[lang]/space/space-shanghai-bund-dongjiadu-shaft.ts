import { front, localFace, sides, type Face, type Plan } from './space-shanghai-block';
import {
  ceiling, congress, firstStep, floor5, floor7, level, lower, middle, pi, pitch, residence,
  roof, secondStep, sides2, upper, type DongKit,
} from './space-shanghai-bund-dongjiadu-kit';

// Recessed return, continuous spandrel and alternating blade depths. The
// large-scale vertical pattern changes at each of the two setbacks.
function blades(k: DongKit, f: Face, width: number, lo: number, hi: number, tier: number, count: number) {
  const {m,bar,sheet}=k, bay=width/count;
  const broad = width>31;
  for(let i=0;i<count;i++) {
    const x=-width/2+bay*i;
    const main=(i%2===0 && broad)||i===0;
    const w=main?[.54,.277,.117][tier]:.081, d=main?[.695,.491,.224][tier]:.144;
    const offset=i===0?x+w*.45:x;
    const foot=lo-.006;
    const high=hi-(tier===2?.16:.05);
    bar(main?m.grey:m.mullion,f,offset,(high+foot)/2,d*.44,w,high-foot,d,false);
    if (main) {
      sheet(m.strut,f,offset-w*.487,offset+w*.487,foot+.04,high-.018,d*.94+.008);
      if (w>.16) {
        const edge=offset+w*.36;
        sheet(m.grey,f,edge-.016,edge+.016,foot+.09,high-.09,d*.94+.012);
      }
      // Soft amber on the outward face of the lower fins, as in the
      // contractor's dusk photographs. These strips are hidden by day.
      if (tier===0) {
        for (let part=0;part<3;part++) {
          const bottom=lo+part*4.43;
          sheet(m.night,f,offset-.224+.047*part,offset+.224-.047*part,
            bottom,bottom+4.419,d*.94+.026);
        }
      }
    }
  }
  for(let n=7;n<=62;n++) {
    const y=level(n);
    if(y<lo+.1||y>hi-.1) continue;
    const deep=n%5===4;
    const thick=deep?.197:.073;
    bar(m.mullion,f,0,y,.068,width-.013,thick,deep?.247:.125,false,false);
    if(deep) bar(m.grey,f,0,y-.084,.145,width-.024,.041,.153,false,false);
  }
}

// Preserve the pane grid while dividing the opaque skin around the two
// occupied upper levels. No inward-facing opaque pane behind the windows.
function cladding(k: DongKit, plan: Plan, tier: number, lo: number, hi: number) {
  const {m,sheet,bar}=k;
  sides(plan,(a,b,i,w)=>{
    const f=front(a,b), left=-w/2,right=w/2;
    const bays=Math.round(w/1.5), shift=tier*91+i*29;
    const northeast=tier===1&&(i===2||i===3);
    const meeting=tier===0&&i===5;
    const sections=[lo,hi,floor5,congress,floor7,level(19),level(20),level(33),level(34),
      level(39),level(40),residence,residence+pitch,level(46),level(52),level(53),level(62),level(63)];
    const stops=[...new Set(sections.filter(y=>y>=lo&&y<=hi))].sort((x,z)=>x-z);
    for(let j=1;j<stops.length;j++) {
      const low=stops[j-1],high=stops[j];
      const row=low<floor5?4:low===floor5?5:low===congress?6:(low-floor7)/pitch+7;
      const rows=low<floor7?1:(high-low)/pitch;
      const visible=(meeting&&low===congress)||(northeast&&low===residence);
      const plant=[19,33,39,52,63].includes(row);
      const glass=visible?m.clear:plant?m.louvre:low>=level(46)?m.room:w>12?m.blue:m.dark;
      // Fit only the two runs of A glazing. The other three units retain
      // the normal office facade, including their spandrel fields.
      if (northeast && visible) {
        const cut=i===2?6.75:-1.5;
        const split=(cut-left)/1.5;
        sheet(i===2?m.clear:m.blue,f,left,cut,low,high,0,shift,row,split,rows);
        sheet(i===2?m.blue:m.clear,f,cut,right,low,high,0,shift+split,row,bays-split,rows);
      } else sheet(glass,f,left,right,low,high,0,shift,row,bays,rows);
      if (visible) {
        for(let n=0;n<=bays;n++) {
          const x=left+w*n/bays;
          bar(m.grey,f,x,(low+high)/2,-.134,.122,high-low-.032,.278);
        }
        bar(m.grey,f,0,low+.118,-.125,w-.014,.237,.262);
        const plenum=low+(meeting?4.31:3.627);
        bar(m.mullion,f,0,(high+plenum)/2,-.123,w-.019,high-plenum+.027,.29);
        bar(m.ivory,f,0,low+.203,-.219,w-.035,.054,.325);
      }
      if (plant) {
        const h=high-low;
        for(let n=1;n<5;n++)
          bar(m.mullion,f,0,low+n*h/5,.038,w-.014,.067,.095,false,false);
        if(row===39||row===52) {
          sheet(m.night,f,left+.02,right-.02,low+.185,low+.531,.11,shift,row,bays,1);
        }
      }
    }
    blades(k,f,w,lo,hi,tier,bays);
  });
}

function setback(k: DongKit, deck: Plan, y: number, tier: number) {
  const {m,bar,slab}=k;
  const rim=tier===0?.588:.427;
  slab(m.grey,deck,y,.263);
  sides(deck,(a,b,i,w)=>{
    const f=front(a,b);
    bar(m.strut,f,0,y-.106,rim*.56,w-.022,.233,rim*1.22,false);
    bar(m.mullion,f,0,y-.334,rim*.47,w-.025,.149,rim,false,false);
    if (!(tier===0?[0,5,6,11]:[2,3,8,9]).includes(i)) return;
    const change=tier===0?1.515:3.027;
    const axis=-change*.397;
    for (const h of [.573,1.042])
      m.grey.strut(f(-w/2+.12,y+h,axis),f(w/2-.12,y+h,axis),.045);
    for(let j=0;j<=Math.ceil(w/2.23);j++) {
      const pos=(w-.24)*(j/Math.ceil(w/2.23)-.5);
      m.grey.strut(f(pos,y-.012,axis),f(pos,y+1.052,axis),.044);
    }
    if(w>24) {
      bar(m.louvre,f,0,y+.013,-.297,w-.28,.029,.23);
      for(const t of sides2) {
        bar(m.grey,f,t*(w*.5-.48),y+.14,-.241,.26,.285,.325);
        const v=f(t*(w*.5-.48),y+.352,-.241);
        k.drum(m.marker,v,.084,.16,.09,8);
      }
    }
  });
}

function mechanical(k: DongKit, x: number, z: number, facing: number) {
  const {m,bar,drum}=k;
  const f=localFace(x,z,facing);
  bar(m.grey,f,0,294.91,0,10.79,.355,5.829);
  bar(m.louvre,f,0,295.94,0,10.47,1.758,5.548);
  bar(m.strut,f,0,296.882,0,10.64,.153,5.692);
  for(const s of sides2) {
    const cx=2.57*s;
    drum(m.mullion,f(cx,297,0),2.133,.169,2.08,20);
    drum(m.grey,f(cx,297.164,0),.43,.233,.512,12);
    for(let n=0;n<10;n++) {
      const t=2*pi*n/10;
      const p=(r:number,h:number,offset=0)=>f(cx+r*Math.cos(t+offset),h,r*Math.sin(t+offset));
      m.grey.quad(p(.382,297.15),p(.426,297.19,.412),p(1.928,297.143,.618),p(1.928,297.091,.335));
      m.strut.strut(p(.439,297.311),p(2.084,297.276),.036);
    }
    for(const r of [.631,1.349,2.07]) {
      const circle=Array.from({length:20},(_,i)=>f(cx+r*Math.cos(pi*i/10),297.284,r*Math.sin(pi*i/10)));
      m.strut.chain(circle,.031,4,true);
    }
  }
}

function lantern(k: DongKit) {
  const {m,slab,box,bar,sheet}=k;
  const deck=294.78, base=level(63);
  slab(m.grey,upper,deck,.42);
  sides(upper,(a,b,i,w)=>{
    const f=front(a,b);
    sheet(m.dark,f,-w/2,w/2,base,roof,0,99+i*30,63,30,4);
    // At the crown the back face of each blade is visible from above.
    sheet(m.louvre,(u,y,z=0)=>f(-u,y,-.287-z),-w/2,w/2,deck,roof-.023);
    bar(m.mullion,f,0,base-.088,.097,w-.009,.293,.304,false);
    bar(m.grey,f,0,roof-.09,-.034,w-.004,.18,.572);
    for(let j=0;j<30;j++) {
      const x=-22.375+j*1.5;
      bar(m.strut,f,x,(roof+base)/2,.113,.126,roof-base-.183,.318,false);
      if(j%3===0)bar(m.grey,f,x,297.161,-.401,.174,4.882,.339);
    }
    bar(m.strut,f,0,deck-.176,.12,w-.011,.184,.281,false);
    if(i===1||i===2) {
      // The project lettering is an approximation of the illuminated
      // crown. The carrier rails are bolted to the vertical ribs.
      for(const h of [295.11,297.53]) {
        bar(m.grey,f,0,h,.438,29.11,.123,.161);
        for(let k=-4;k<=4;k++)bar(m.grey,f,k*3,h,.302,.105,.116,.201);
      }
      k.label(m.lamp,f,'GREENLAND',[0,296.331,.51],27.63,3.007,.159);
    }
    const edge=w/2-.615;
    k.drum(m.grey,f(edge,299.42,-.704),.124,.824,.183,8);
    k.drum(m.marker,f(edge,299.899,-.704),.099,.168,.107,8);
    bar(m.grey,f,edge,299.181,-.529,.469,.237,.624);
  });
  box(m.louvre,0,296.504,0,16.426,3.55,17.718);
  box(m.grey,0,298.324,0,16.706,.186,17.957);
  box(m.strut,-3.721,298.778,1.11,4.98,.763,7.671);
  for (const s of sides2) {
    mechanical(k,s*13.65,4.91*s,pi/2);
    mechanical(k,-s*4.92,s*13.62,0);
    for (let n=-1;n<=1;n++) {
      box(m.louvre,13.28*s,295.524,-s*(9+3.43*n),5.2,1.534,2.957);
      box(m.grey,13.28*s,296.342,-s*(9+3.43*n),5.377,.14,3.022);
    }
    box(m.grey,17.314*s,295.42,-1.094*s,1.389,1.36,26.125);
    for(let j=0;j<13;j++)box(m.strut,17.314*s,295.427,s*(j*2-13),1.414,1.385,.063);
    box(m.grey,11.31*s,295.404,-13.42*s,12.11,1.354,1.11);
  }
}

export function dongShaft(k: DongKit) {
  cladding(k,lower,0,ceiling,firstStep);
  setback(k,lower,firstStep,0);
  cladding(k,middle,1,firstStep,secondStep);
  setback(k,middle,secondStep,1);
  cladding(k,upper,2,secondStep,level(63));
  lantern(k);
}
