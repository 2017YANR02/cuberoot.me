import type { Members } from './space-shanghai-tower-members';
import { localFace, type Plan } from './space-shanghai-block';
import { floor, half, pi, roof, side, signs, type IC } from './space-shanghai-west-intercity-kit';

const limit = (q:number) => Math.max(0,Math.min(q,1));

// Facing Longtai Road, each projected fin changes colour only once per
// storey. Their staggered joints form the interlocking black and white
// waves. The return at the west corner continues those seams in reverse.
function shades(k:IC) {
  const {m,box,pane,plan}=k;
  let arc = 0;
  for (let i=0;i<plan.length;i++) {
    const {at,yaw,len}=side(plan[i],plan[(i+1)%plan.length]);
    const main=i===0, west=i===plan.length-1, flank=i===1||west;
    const n=main?48:flank?26:Math.max(2,Math.round(len/1.28));
    function rect(b:Members,u:number,lo:number,hi:number,out:number,w:number,d:number) {
      const [x,y,z]=at(u,(lo+hi)/2,out);
      box(b,x,y,z,w,hi-lo,d,yaw);
    }
    for (let j=0;j<n;j++) {
      const a=j*len/n,b=(j+1)*len/n;
      const u=(a+b)/2;
      const v=main?u/len:west?1-u/len:i===1?1-u/len:Math.min(1,(arc+u)/60);
      for (let f=2;f<8;f++) {
        const lo=floor[f],hi=floor[f+1];
        const view=f===7 && (main&&j>=41 || i===1&&j<8);
        // A narrow dark room box sits behind the curtain plane. It gives
        // oblique river views a real setback instead of a single pasted
        // colour, while leaving the existing guest-window material visible.
        if (b-a>.16) pane(m.shadow,at,a+.055,b-.055,lo+.055,hi-.055,-.078);
        if (view) {
          pane(m.glass,at,a,b,lo,lo+3.11);
          pane(m.black,at,a,b,lo+3.11,hi);
        } else pane(m.window,at,a,b,lo,hi,0,j,f);
        // Only a few rooms show a warm interior line. The deterministic
        // spacing avoids the regular LED-band look of the earlier pass.
        if ((i*19+j*7+f*3)%13===4) {
          const lightLo=lo+(hi-lo)*.27, lightHi=lo+(hi-lo)*.72;
          rect(m.amber,(a+b)/2,lightLo,lightHi,.012,Math.max(.14,b-a-.18),.024);
        }
      }
      // The blade fixing is on the pane joint. Keep a clear strip of glass
      // at the two street corners, visible under the roof inscription.
      const stem=a;
      rect(m.black,stem,10.704,roof,.013,.068,.125);
      if (!j && (main||i===1||west)) continue;
      const t=main?stem/len:west?1-stem/len:i===1?1-stem/len:v;
      const slot = (b:Members,lo:number,hi:number,depth=.784) => {
        if (hi-lo<.026) return;
        rect(b,stem,lo+.009,hi-.009,.049+depth/2,.159,depth);
      };
      for (let f=2;f<8;f++) {
        const lo=floor[f]+.023,hi=floor[f+1]-.023;
        const odd=f%2===1;
        const r=limit((t-(flank?.06:.235))/(flank?.89:.53));
        const split=odd?1-r:r;
        const at=lo+(hi-lo)*(split*.78+.22*split*split*(3-2*split));
        slot(m.fin,at,hi);
        slot(m.dark,lo,at);
        // Small external drip/shade blades interrupt the six-storey fins
        // and break the otherwise continuous horizontal highlight.
        if (j%3===1 && f>=3 && f<=6)
          rect(m.steel,stem,hi-.095,hi-.035,.56,Math.max(.12,b-a-.16),.042);
        if (main||flank) {
          const light=main?m.amber:m.azure;
          const cut=odd?at:lo;
          const top=odd?hi:at;
          if (top-cut>.19) rect(light,stem,cut+.083,top-.083,.845,.048,.023);
        }
      }
      if (main) {
        // The lobby cut rises in the centre, exposing the convex canopy
        // and a clear two-storey opening instead of a dark tinted wall.
        const x=stem-half, crown=Math.sqrt(Math.max(0,1-(x/19.2)**2));
        const base= Math.abs(x)<10.84 ? 4.21 : 3.49;
        const seam=5.45+5.23*crown;
        slot(m.dark,base,seam,.70);
        slot(m.fin,seam,floor[2]-.025,.70);
        if (j%2===0) rect(j%4?m.amber:m.azure,stem,base+.07,seam-.078,.762,.04,.018);
        rect(m.black,stem,base,10.67,.036,.062,.116);
      } else if (west) {
        const h=10.4-3.78*limit((u/len-.75)/.25);
        slot(m.fin,h,10.68,.67);
      } else {
        const h=6.09+4.52*Math.sin(pi*v)**2;
        slot(m.dark,5.71,h,.61);
        slot(m.fin,h,10.68,.61);
      }
    }
    for (let f=2;f<=8;f++) rect(m.steel,len/2,floor[f]-.028,floor[f]+.006,.031,len,.08);
    if (i>=2&&!west) arc+=len;
  }
}

function crown(k:IC) {
  const {m,box,plan,slab,drum,round}=k;
  slab(m.black,plan,roof-.34,roof-.21);
  slab(m.steel,plan.map(([x,z])=>[x*.995,z*.988]),roof-.21,roof-.185);
  for (let i=0;i<plan.length;i++) {
    const {at,yaw,len}=side(plan[i],plan[(i+1)%plan.length]);
    box(m.fin,...at(len/2,roof-.024,-.063),len,.39,.115,yaw);
    box(m.steel,...at(len/2,roof+.18,-.063),len,.024,.19,yaw);
    if (i<3||i===plan.length-1) {
      drum(m.black,...at(.39,roof+.24,-.42),.107,.83,.057,10);
      drum(m.red,...at(.39,roof+.716,-.42),.076,.13,.076,10);
    }
  }
  // Low screened roof compounds lie behind the visible perimeter. None
  // is treated as a ninth occupied level.
  for (const x of [-17,14]) {
    box(m.fascia,x,roof+.57,-.75,11.83,1.49,5.47);
    box(m.steel,x,roof+1.34,-.75,11.97,.066,5.61);
    for (const dx of [-3.92,0,3.92]) {
      drum(m.dark,x+dx,roof+1.44,-.75,1.54,.15,1.54,18);
      for (const r of [.47,.96,1.39]) round(m.steel,x+dx,roof+1.523,-.75,r,.032,0,2*pi,18);
      for (let t=0;t<4;t++) box(m.steel,x+dx,roof+1.55,-.75,2.99,.036,.045,pi*t/4);
    }
  }
  for (const z of [3.6,3.85]) {
    box(m.steel,-1.6,roof+.047,z,38,.21,.16);
    for (let i=0;i<8;i++) box(m.black,i*5.2-20,roof-.112,z,.101,.15,.198);
  }
}

// The bilingual lettering is carried on two rails in front of the blades.
// Cap heights and widths follow the rooftop and the smaller entrance sign.
export function hotelSign(k:IC,x:number,y:number,z:number,w:number) {
  const {m,text}=k;
  text(m.cool,'城际酒店',x-.272*w,y,z,.437*w,.092*w);
  text(m.red,'Intercity',x+.135*w,y-.004*w,z+.002,.282*w,.079*w);
  text(m.cool,'Hotel',x+.394*w,y-.003*w,z,.207*w,.067*w);
}

function portico(k:IC) {
  const {box,slab,m,drum,pane}=k;
  const arc=(x:number,t:number)=>16.14+t*(.95+3.18*(1-(x/10.55)**2));
  function shell(t0:number,t1:number):Plan {
    const outer:Plan=[],inner:Plan=[];
    for (let j=0;j<=32;j++) {
      const x=10.55*(j/16-1);
      outer.push([x,arc(x,t1)]);
      inner.unshift([x,arc(x,t0)]);
    }
    return [...outer,...inner];
  }
  // Laminated roof, two luminous blades recessed in the dark soffit.
  slab(m.black,shell(0,1),3.914,4.142);
  slab(m.glass,shell(.036,.966),4.149,4.178);
  for (const t of [.265,.849]) slab(m.lamp,shell(t-.009,t+.009),3.894,3.915);
  for (let i=-8;i<=8;i++) {
    const x=i*1.239, edge=arc(x,.98);
    box(m.steel,x,4.184,(16.14+edge)*.5,.058,.052,edge-16.14);
    m.black.strut([x,4.16,edge-.35],[x,5.13,16.05],.037,6);
  }
  hotelSign(k,0,4.59,20.305,7.65);
  for (const y of [4.34,4.8]) box(m.dark,0,y,20.235,7.66,.042,.05);
  for (let i=-3;i<=3;i++) {
    box(m.dark,i*1.13,4.57,20.226,.049,.88,.061);
    box(m.black,i*1.13,4.156,20,.074,.075,.531);
  }
  // Revolving wing on the main axis. Its clear fixed arcs and moving leaves
  // are distinct from the adjacent open accessible passage on the right.
  const cx=0,cz=16,r=1.74;
  drum(m.black,cx,3.06,cz,r+.075,.245,r+.075,36);
  drum(m.amber,cx,2.93,cz,r-.081,.027,r-.081,36);
  drum(m.black,cx,1.49,cz,.075,2.98,.075,12);
  drum(m.charcoal,cx,.012,cz,r+.09,.024,r+.09,36);
  for (const s of signs) {
    for (let j=0;j<12;j++) {
      const a=(j/12-.5)*1.67 + (s<0?pi:0),b=a+1.67/12;
      const {at,len}=side([r*Math.cos(a),cz+r*Math.sin(a)],[r*Math.cos(b),cz+r*Math.sin(b)]);
      pane(m.glass,at,0,len,.054,2.95);
      if (j===0||j===6||j===11) drum(m.steel,...at(j===11?len:0,1.49),.034,2.9,.034,7);
    }
    for (const y of [.075,2.89]) k.round(m.black,cx,y,cz,r,.095,(s<0?pi:0)-.835,(s<0?pi:0)+.835,12);
  }
  for (let i=0;i<3;i++) {
    const a=pi*.5+2*pi*i/3;
    const face=localFace(cx,cz,a);
    pane(m.glass,face,.072,r-.056,.13,2.884);
    box(m.black,...face(r-.082,1.492),.053,2.849,.072,a);
    for (const y of [.114,1.01,2.857]) box(m.black,...face(r*.5,y),r-.09,.06,.047,a);
  }
  for (const s of signs) {
    box(m.charcoal,s*4.675,1.745,16.005,2.21,3.49,.29);
    box(m.steel,s*4.675,1.74,16.169,1.02,1.12,.061);
    box(m.black,s*4.675,1.74,16.207,.983,1.072,.028);
    if (s>0) {
      const ring=Array.from({length:25},(_,i):[number,number,number]=>[
        4.675+.296*Math.cos(i*pi/12),1.82+.228*Math.sin(i*pi/12),16.251]);
      m.amber.chain(ring,.021,5);
      k.text(m.lamp,'H',4.675,1.829,16.246,.229,.263);
    } else {
      k.text(m.lamp,'Intercity',-4.675,1.845,16.236,.776,.159);
      k.text(m.cool,'Hotel',-4.675,1.623,16.236,.431,.123);
    }
    box(m.charcoal,s*4.675,2.496,16.227,.309,.07,.271);
    box(m.lamp,s*4.675,2.456,16.282,.203,.015,.089);
    if (s>0) {
      // Side door is parked clear of the opening.
      const parked=localFace(3.46,16,pi/2);
      pane(m.glass,parked,0,1.45,.096,2.926);
      for (const z of [16.12,17.45]) box(m.black,3.46,1.5,z,.056,2.914,.054);
      for (const y of [.11,2.88]) box(m.black,3.46,y,16.73,.061,.078,1.46);
      drum(m.steel,3.397,1.3,17.18,.021,1.37,.021,8);
    } else pane(m.glass,localFace(0,16,0),-3.5,-1.78,0,2.95);
    for (const u of [1.796,3.529]) box(m.black,s*u,1.735,16,.101,3.47,.21);
    box(m.black,s*2.65,2.998,16,1.72,.136,.195);
    pane(m.glass,localFace(s*2.655,16,0),-.823,.823,3.066,3.443);
  }
}

function base(k:IC) {
  const {m,pane,box,plan,slab}=k;
  const south=localFace(0,16,0);
  // Keep only the public, documented south arcade and the west terrace
  // optically open. Other tenancy windows use the existing day/night glass.
  for (let j=0;j<plan.length;j++) {
    const {at,yaw,len}=side(plan[j],plan[(j+1)%plan.length]);
    if (j===0) continue;
    const n=Math.ceil(len/2.54);
    const west=j===plan.length-1;
    pane(m.shop,at,0,len,0,floor[1],0,0,0,n);
    if (west) {
      const door=2*len/n;
      pane(m.glass,at,0,door,floor[1],floor[2]);
      pane(m.glass,at,door,door+len/n,8.42,floor[2]);
      pane(m.glass,at,door+len/n,len,floor[1],floor[2]);
      box(m.black,...at(door+len/(2*n),8.413),len/n,.086,.152,yaw);
    } else pane(m.shop,at,0,len,floor[1],floor[2],0,0,1,n);
    if (west) {
      // A recessed track crosses the open leaf at finished deck height.
      const a=2*len/n,b=3*len/n;
      box(m.black,...at(a/2,floor[1]),a,.337,.176,yaw);
      box(m.black,...at((b+len)/2,floor[1]),len-b,.337,.176,yaw);
      box(m.steel,...at((a+b)/2,floor[1]-.054),b-a,.149,.181,yaw);
    } else box(m.black,...at(len/2,floor[1]),len,.337,.176,yaw);
    for (let i=0;i<n;i++) box(m.steel,...at(i*len/n,5.35,.011),.093,10.69,.146,yaw);
  }
  for (const s of signs) {
    const end=s>0?19.96:26.22;
    const start=5.79, n=Math.ceil((end-start)/2.39);
    pane(m.glass,south,Math.min(s*end,s*start),Math.max(s*end,s*start),0,5.56);
    pane(m.shop,south,Math.min(s*end,s*half),Math.max(s*end,s*half),0,5.56,0,0,0,5);
    for (let i=0;i<=n;i++) {
      const u=s*(start+(end-start)*i/n);
      box(m.black,u,2.772,16,.084,5.55,.174);
    }
  }
  pane(m.glass,south,-5.79,5.79,3.482,5.56);
  for(const [a,b] of [[-half,3.44],[18.42,half]]) pane(m.shop,south,a,b,5.56,10.7,0,0,1,(b-a)/1.35);
  pane(m.glass,south,3.44,18.42,5.56,10.7);
  box(m.black,0,3.49,16.025,2*half,.098,.162);
  for (const [a,b] of [[-half,3.44],[18.42,half]]) box(m.black,(a+b)/2,5.575,16,b-a,.18,.168);
  // In front of the lobby the second-floor slab stops at the atrium.
  const podium:Plan=[plan[0],[3.44,16],[3.44,5.35],[18.42,5.35],[18.42,16],...plan.slice(1)];
  slab(m.ash,podium,5.422,floor[1]);
  slab(m.ash,plan,10.425,10.70);
  slab(m.charcoal,plan,-.28,-.021);
  box(m.ash,-17.448,8.04,.253,.218,4.78,31.36);
  // Rigid framing bolts for the sign sit behind the faces of the letters.
  for (const y of [33.989,35.004]) box(m.black,-20.03,y,16.933,16.21,.057,.065);
  for (let i=0;i<8;i++) box(m.black,-27.3+i*2.071,34.513,16.561,.053,1.23,.809);
  hotelSign(k,-20.03,34.525,16.986,16.35);
  portico(k);
}

export function facade(k:IC) {
  base(k);
  shades(k);
  crown(k);
}
