import * as THREE from 'three';
import { both, pi, type Hotel } from './space-shanghai-conference-lobby-kit';
import { reception as axis, westPortal as west } from './space-shanghai-conference-lobby-plan';

const east = 37.2082;
const span = east-west, run = 22.698, height = 23.347;
const lift = 25.637;
const width = 7.231;
const pitch = 3.52;

// Deep floor returns, perforated bronze panels and circular air diffusers
// repeat around the hotel court. Leave a real recess behind each rail.
function gallery(k: Hotel, w: number, bays: number) {
  const {m, box, panel, strip, tile, add} = k;
  const step = w / bays;
  box(m.walnut,0,14.14,-1.05,w+.037,18.96,.19);
  for (let i=0; i<5; i++) {
    const y=5.75+i*pitch;
    box(m.shell,0,y-.134,-.33,w+.036,.362,1.513);
    box(m.shell,0,y+.432,.264,w+.013,1.091,.277);
    box(m.plaster,0,y-.324,.35,w+.022,.083,.246);
    box(m.gold,0,y+1.059,.329,w+.012,.063,.109);
    tile(m.plaster,0,y+pitch-.387,-.296,w,1.579,Infinity,true);
    box(m.glow,0,y+pitch-.429,-.638,w,.084,.087);
    for(let j=0; j<bays; j++) {
      const x=step*((j+.5)-bays/2);
      box(m.wenge,x,y+.729,.411,1.792,.442,.047);
      // Paired bronze scrolls, set forward from the dark perforated insert.
      for(const s of both)for(const d of both){
        strip(m.gold,7,(u,b)=>{
          const t=(s*d>0 ? 1-u : u)*1.38*pi, r=b?1.111:.889;
          return [x+s*.428+.379*s*Math.cos(t)*r,y+.726+d*(.172-.014*t)*Math.sin(t)*r,.451+d*.004];
        });
      }
      panel(m.smoke,x,y+pitch-.73,-.951,.328,.514);
      box(m.smoke,x,y+pitch-.509,.146,.392,.248,.638);
      box(m.gold,x,y+pitch-.517,.462,.396,.043,.077);
      if (j) box(m.shell,x-step/2,y+1.54,-.382,.393,2.766,.553);
    }
  }
  box(m.shell,0,5.039,.085,w,1.371,.697);
  box(m.plaster,0,4.277,.226,w,.174,.59);
  box(m.gold,0,4.191,.232,w,.035,.607);
  for(let j=0;j<bays*2;j++) {
    const x=step*((j+.5)*.5-bays/2);
    add(m.silver,new THREE.CircleGeometry(.195,12),x,4.783,.443);
    add(m.piano,new THREE.CircleGeometry(.116,10),x,4.783,.454);
  }
}

function lifts(k: Hotel, flip: number) {
  const { m, box, pane, trim, bar } = k;
  box(m.wenge,0,height/2,-.687,width+.115,height,.223);
  for (const x of [-width*.433,0,width*.433]){
    box(m.shell,x,height/2,.225,.927,height,1.853);
    box(m.jade,x,height/2,1.168,.118,height,.084);
    box(m.gold,x+.103,height/2,1.158,.039,height,.067);
    box(m.piano,x,.244,1.153,.931,.488,.119);
    for(let i=1;i<25;i++)k.panel(m.walnut,x,i*.916,1.154,.925,.011);
  }
  for(const s of both) {
    const x=1.568*s;
    for(const sign of both) {
      box(m.gold,x+sign*.88,height/2,-.132,.059,height,.115);
      box(m.walnut,x+sign*.768,1.698,.132,.092,3.336,.269);
      box(m.silver,x+sign*.327,1.507,.251,.637,3.01,.041);
    }
    box(m.wenge,x,3.061,.268,1.626,.19,.196);
    box(m.glow,x,3.067,.377,.451,.051,.067);
    const base=5.75+(s===flip?0:2)*pitch;
    for(const h of [base,base+2.861]) {
      box(m.shell,x,h,.823,2.214,.261,2.154);
      trim(m.gold,x,h,.832,2.221,2.173,.038,.106);
    }
    pane(x,base+1.383,1.857,2.131,2.731);
    for(const side of both) {
      const post=x+side*1.063;
      box(m.gold,post,base+1.45,1.853,.042,2.882,.056);
      k.place(post,base+1.382,.817,pi/2,()=>pane(0,0,0,2.088,2.72));
      bar(m.silver,[post,base+2.038,1.831],[post,base+2.766,.997],.051);
      box(m.walnut,x+side*.514,base+1.443,.062,.996,2.73,.081);
    }
    box(m.gold,x,base+1.109,1.843,2.131,.052,.074);
    box(m.glow,x,base+2.717,1.069,1.631,.091,.341);
    pane(x,13.232,1.01,2.181,19.71);
  }
}

function portal(k: Hotel, w: number, seed: number) {
  const { m, box, trim, pane, text } = k;
  box(m.shell,0,2.121,-.383,w+.034,4.328,.34);
  const bays = Math.round(w/6.01);
  const pitch = w/bays;
  for(let i=0;i<bays;i++) {
    const x=pitch*(i+.5-bays/2);
    box(m.walnut,x,1.706,-.184,pitch-.58,3.458,.336);
    if ((i+seed)%3===0) {
      box(m.wenge,x,1.604,.049,2.826,3.207,.219);
      for(const s of both){
        box(m.tea,x+s*.679,1.57,.197,1.281,3.051,.112);
        box(m.gold,x+s*.177,1.295,.31,.048,.955,.098);
        box(m.gold,x+s*.682,1.527,.295,1.329,.039,.072);
      }
    } else {
      box(m.wenge,x,1.668,.062,pitch-.897,3.242,.171);
      pane(x,1.698,.372,pitch-.982,3.018);
      for(const h of [.185,3.117])box(m.glow,x,h,.292,pitch-.943,.062,.079);
      for(let j=0;j<3;j++){
        const shade=[m.tea,m.jade,m.aqua][(j+i+seed)%3];
        box(m.gold,x+(j-1)*(pitch-.97)/3,1.713,.197,(pitch-1.52)/3,1.611,.057);
        box(shade,x+(j-1)*(pitch-.97)/3,1.713,.248,(pitch-1.774)/3,1.508,.032);
      }
    }
    box(m.shell,x-pitch*.5,2.136,.071,.422,4.311,.877);
    box(m.gold,x-pitch*.5,3.127,.541,.259,.878,.143);
    box(m.glow,x-pitch*.5,3.127,.637,.164,.729,.117);
  }
  box(m.shell,0,3.867,.141,w,.752,.649);
  box(m.wick,0,3.478,.329,w,.039,.138);
  if(seed===3){
    box(m.tea,0,3.801,.477,2.377,.496,.063);
    text(m.gold,'LOBBY BAR',0,3.804,.521,1.87,.211);
  }
  trim(m.walnut,0,3.387,-.067,w,.786,.044,.138);
}

function vault(k: Hotel) {
  const { m, box, strip, bar, trim, tile } = k;
  const x=(west+east)/2;
  const depth=run-.291;
  const arch=(t:number,z:number) => 22.921+2.777*Math.cos((t-.5)*pi)+.38*Math.cos((z-.5)*pi);
  for(let j=0;j<10;j++){
    const y=j/10;
    strip(j%2===0?m.plaster:m.shell,16,(t,b)=>{
      const v=y+(b?.1:0);
      return [west+span*t,arch(t,v),axis+depth*(v-.5)];
    });
  }
  for(let j=0;j<=6;j++) {
    const z=axis+depth*(j/6-.5);
    for(let i=0;i<12;i++){
      bar(m.gold,[west+i*span/12,arch(i/12,j/6)-.067,z],
        [west+(i+1)*span/12,arch((i+1)/12,j/6)-.067,z],.136,.113);
    }
  }
  trim(m.glow,x,22.81,axis,span-.45,run-.397,.124,.112);
  trim(m.shell,x,22.963,axis,span-.072,run-.225,.511,.409);
  tile(m.shell,x,26.26,axis,span+1.6,run+1.79,Infinity,true);
  for(const s of both)box(m.shell,x,23.877,axis+s*run/2,span+.636,4.238,.298);
}

function restaurantFace(k: Hotel) {
  const { m, place, box, pane, bar, strip } = k;
  const center=2.276;
  for (const [x,width] of [[6.644,9.436],[-8.927,4.897]]) {
    box(m.shell,x,2.187,0,width,4.372,.642);
    box(m.walnut,x,.128,.334,width,.247,.104);
    for(const s of both){
      box(m.gold,x+s*width*.375,2.811,.361,.371,1.125,.152);
      box(m.glow,x+s*width*.375,2.813,.461,.255,1.042,.162);
    }
  }
  for(const s of both){
    const x=-center+s*3.974;
    box(m.shell,x,2.188,.019,.62,4.391,1.183);
    box(m.glow,x-s*.319,2.155,.458,.071,4.343,.147);
    // Folded door panels stay out of the line through the bar and restaurant.
    for(let i=0;i<2;i++){
      place(x-s*(.917+i*.549),0,-.049,s*(i?1.259:-1.211),()=>{
        pane(0,2.084,0,1.63,4.195);
        for(const t of both)box(m.piano,t*.826,2.097,0,.06,4.195,.083);
        for(const y of [.087,1.46,4.132])box(m.walnut,0,y,0,1.682,.072,.091);
        box(m.gold,0,1.317,.091,.029,.714,.081);
      });
    }
    bar(m.gold,[x,.079,.633],[x,4.331,.633],.051);
  }
  for(const [y,h] of [[4.814,1.176],[5.601,.265],[6.066,.354]]) {
    strip(m.shell,24,(u,b)=>[(u-.5)*9.01-center,y+(b?h/2:-h/2),.382+.696*Math.sin(u*pi)]);
  }
  box(m.glow,-center,4.193,.462,8.067,.064,.17);
}

export function atriumShell(k: Hotel) {
  const { m, place, box, tile, trim } = k;
  tile(m.shale,(west+east)/2,0,axis,span,run,.663);
  trim(m.wenge,(west+east)/2,.004,axis,span-.974,run-.984,.077,.008);
  for(let i=1;i<18;i++)box(m.wenge,west+i*span/18,.001,axis,.006,.003,run-.85);
  for(let j=1;j<12;j++)box(m.wenge,(west+east)/2,.001,axis+(j/12-.5)*run,span-.89,.003,.006);
  for(const s of both) {
    const z=axis+s*run/2, angle=s>0?pi:0;
    for(const [a,b,seed] of [[west,lift-width/2,1],[lift+width/2,east,2]]) {
      place((a+b)/2,0,z,angle,()=>{
        gallery(k,b-a,Math.round((b-a)/6));
        portal(k,b-a,seed+(s>0?2:0));
      });
    }
    place(lift,0,z,angle,()=>lifts(k,s));
    // Return walls close the short ends of the lobby link.
    box(m.shell,east,2.204,axis+s*9.28,.415,4.408,4.294);
    box(m.wenge,east-.238,1.935,axis+s*9.31,.152,3.87,3.16);
    for(let j=-5;j<=5;j++)box(m.walnut,east-.384,1.939,axis+s*9.31+j*.274,.162,3.871,.051);
  }
  place(east,0,axis,pi/2,()=>gallery(k,run,4));
  place(west,0,axis,-pi/2,()=>{
    gallery(k,run,4);
    restaurantFace(k);
  });
  // Return the four corner spandrels behind the balconies. The west
  // gallery is kept east of the actual sphere, including its upper ribs.
  for (const x of [west-.586,east+.586]) for (const s of both)
    box(m.walnut,x,14.07,axis+s*(run/2+.581),1.353,19.983,1.26);
  vault(k);
}
