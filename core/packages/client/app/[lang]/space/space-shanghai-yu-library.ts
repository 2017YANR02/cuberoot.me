import inscriptions from './space-shanghai-inscriptions.json';
import { rightToLeft, frame, offset, type YuKit, type Finish, type YFrame } from './space-shanghai-yu-kit';
import { roof } from './space-shanghai-yu-roof';
import { rock, shrub } from './space-shanghai-yu-flora';

const halfTurn=Math.PI, quarter=halfTurn/2;
const signs=[-1,1];

// Recess each bay behind the colonnade. The plinth, projecting waist and
// spandrels carry around the gable ends, with dark returns beside the windows.
function hall(k:YuKit, f:YFrame, w:number, d:number, eave:number, face:number, name:string) {
  const floor=eave*.515;
  k.panel('granite',f,[0,-.057,0],[w+.4,.461,d+.4]);
  k.panel('stone',f,[0,.188,0],[w+.46,.075,d+.47]);
  k.panel('wood',f,[0,floor,0],[w+.19,.232,d+.19]);
  k.panel('ebony',f,[0,eave-.21,0],[w+.34,.414,d+.34]);
  for(const s of signs) {
    const side=offset(f,w/2*s,0,0,-quarter*s);
    k.panel('plaster',side,[0,eave/2,-.151],[d-.19,eave,.28]);
    k.panel('granite',side,[0,.51,.016],[d,.68,.134]);
    for(let j=0;j<2;j++) for(const r of signs) {
      const x=r*d*.226, y=2.31+j*floor;
      k.panel('tileEdge',side,[x,y,.033],[1.96,1.74,.118]);
      k.lattice(side,[x,y,.128],1.67,1.49,j?'grid':'diamond','ebony',j?'paper':'glass');
      k.panel('tile',side,[x,y+.939,.19],[2.16,.138,.49]);
    }
    const q=offset(f,0,0,d*s/2,s===1?0:halfTurn), count=5, pitch=w/count;
    for(const y of [floor-.32,floor+.12,eave-.56]) {
      k.panel('wood',q,[0,y,0],[w+.03,.243,.33]);
      k.panel('cedar',q,[0,y-.12,.17],[w,.036,.078]);
    }
    for(let j=0;j<=count;j++) {
      const x=(j-count*.5)*pitch;
      k.post('marble',q(x,.2,.036),.196,.34,8);
      k.post('wood',q(x,.53,.036),.153,eave-.59,10,.14);
      for(const y of [floor-.475,eave-.704]) {
        k.panel('wine',q,[x,y,.036],[.372,.174,.452]);
        k.panel('wood',q,[x,y+.146,.07],[.62,.128,.546]);
        for(const t of signs) k.beam('wood',q(x,y-.66,.03),q(x+t*.68,y,.03),.093);
      }
    }
    for(let j=0;j<count;j++) {
      const x=(j+.5-count/2)*pitch;
      for (const level of [0,1]) {
        const y=level*floor,z=level?-.57:-.79, door=j===2&&!level;
        k.panel('ebony',q,[x,y+3.45,z],[pitch,.58,.143]);
        k.lattice(q,[x,y+3.381,z+.09],pitch-.24,.36,'diamond','cedar',level?'paper':'glass');
        if (door) continue;
        k.panel('wood',q,[x,y+.63,z],[pitch,1.25,.168]);
        for(const side of signs) {
          const u=x+side*pitch/4;
          k.panel('ebony',q,[u,y+.72,z+.092],[pitch*.456,.695,.038]);
          k.panel('wood',q,[u,y+.72,z+.119],[pitch*.422,.574,.055]);
          k.lattice(q,[u,y+2.15,z+.04],pitch/2,1.875,j%2?'grid':'bar','wood',level?'paper':'glass');
        }
      }
      k.rail(q,[x-pitch*.46,.04],[x+pitch*.46,.04],floor+.084,.93,'wood');
      if (j===1||j===3) {
        k.beam('gold',q(x,3.25,.31),q(x,3.78,.31),.028);
        k.lantern(q(x,3.145,.31),.212,.42,'silk');
      }
    }
    if (s===face) {
      k.sign(q,name,[0,3.642,.295],2.54,.61);
      k.panel('stone',q,[0,.051,.447],[3.36,.127,.52]);
    }
  }
  roof(k,f,w+2.32,d+2.32,eave,2.59,{style:'xie',kick:.81,detail:2});
  for(let i=0;i<5;i++) {
    k.panel('wood',f,[(i-2)*2.97,3.91,0],[.131,.196,d]);
    k.panel('wood',f,[(i-2)*2.97,7.64,0],[.131,.196,d]);
  }
}

function shou(k:YuKit,f:YFrame) {
  // One hundred carved fields around Qizao Hall. Use variations on the
  // seal-shaped longevity motif, without presenting them as transcriptions.
  for(let i=0;i<100;i++) {
    const x=(i%50-24.5)*.296,y=3.59-Math.floor(i/50)*.268;
    if(Math.abs(x)<1.32) continue;
    const m=i%4?'cedar':'gold', a=.082,b=.097;
    const pt=(u:number,v:number)=>f(x+u*a,y+v*b,.208);
    const shift=(i%5-2)*.076;
    k.line(m,[pt(-1,.26),pt(-1,.73),pt(-.47,1),pt(.47,1),pt(1,.73),pt(1,.26)],.015);
    k.line(m,[pt(-.96,-.29),pt(-.96,-.76),pt(-.39,-1),pt(.39,-1),pt(.96,-.76),pt(.96,-.29)],.015);
    k.line(m,[pt(-.58,.5),pt(.61,.5),pt(.61,.08),pt(-.6,.08),pt(-.6,-.45),pt(.61,-.45)],.017);
    k.beam(m,pt(shift,.99),pt(shift,-.99),.016);
  }
}

export function library(k:YuKit) {
  const n=frame(-1079.5,2740.8,-.195),s=frame(-1075.4,2754,-.195);
  hall(k,offset(n,.55,0,-2.54),16.55,12.15,8.15,1,rightToLeft(inscriptions.yuSilk));
  hall(k,offset(s,-.145,0,2.08),19.18,6.59,8.01,-1,rightToLeft(inscriptions.yuBooks));
  shou(k,offset(n,.55,0,3.54));
  k.sign(n,rightToLeft(inscriptions.yuMoon),[.55,7.31,3.858],2.24,.65);
  // Low side galleries surround the open central light well. The west
  // return is also the white boundary seen from across the zigzag bridge.
  for (const side of signs) {
    const x=side===1?6.54:-5.64;
    const q=offset(n,x,0,8.076,quarter);
    roof(k,q,9.05,4.27,3.5,1.35,{style:'round',detail:1});
    k.panel('granite',q,[0,.007,0],[9.3,.296,3.5]);
    k.panel('stone',q,[0,.19,0],[9.34,.072,3.59]);
    for(let j=-2;j<=2;j++) for(const v of signs) k.post('wood',q(j*2.03,.206,v*1.32),.104,3.32,8);
    if(side<0) {
      k.panel('plaster',q,[0,1.89,1.425],[9.7,3.76,.332]);
      k.panel('tile',q,[0,3.716,1.53],[9.94,.234,.614]);
    }
  }
  k.panel('stone',n,[.55,.034,7.92],[8.95,.08,9.2]);
  rock(k,n(-1.353,.764,7.69),[1.27,1.32,1.4],218,2);
  rock(k,n(-2.47,.184,8.03),[.88,.62,.95],527,1);
  shrub(k,n(-.48,.07,7.54),.79,1.18,513);
  const south=frame(-1069.1,2771.1,-.195);
  k.panel('plaster',south,[0,1.79,.683],[20.64,3.72,.264]);
  k.panel('granite',south,[0,.045,0],[20.65,.36,4.12]);
  roof(k,south,21.55,5,3.69,1.67,{style:'roundXie'});
  for(let i=-4;i<=4;i++) {
    k.post('wood',south(i*2.462,.219,-1.61),.123,3.48);
    if(i<4) k.rail(south,[i*2.462,-1.59],[(i+1)*2.462,-1.59],.241,1,'wood','beauty');
  }
  shop(k,frame(-1069.5,2777.8,-.2),24.25,4.41,2,'wood',false);
}

// Layered storefronts enclose the old street. Solid masonry party walls
// hold the skyline together behind a comparatively light timber front.
function shop(k:YuKit,f:YFrame,w:number,d:number,n:number,timber:Finish,ornate:boolean) {
  const h=3.67, span=w/Math.ceil(w/3.31);
  k.panel('plaster',f,[0,h*n/2,0],[w,h*n,d-1.36]);
  k.panel('granite',f,[0,.046,0],[w+.16,.277,d+.3]);
  for (let i=0;i<n;i++) {
    const y=i*h;
    k.panel(timber,f,[0,y+3.36,0],[w+.13,.61,d+.23]);
    for(const s of signs) {
      const q=offset(f,0,y,s*d/2,s===1?0:halfTurn);
      k.panel('amber',q,[0,3.445,.222],[w,.044,.045]);
      k.panel('gold',q,[0,3.131,.152],[w,.073,.046]);
      if(i) k.panel(timber,q,[0,.517,-.038],[w,.946,.224]);
      for(let j=0;j<Math.round(w/span);j++) {
        const x=-w/2+span*(j+.5);
        k.panel(timber,q,[x-span*.5,1.636,.006],[.255,3.25,.252]);
        const top=i>0, z=-.63;
        k.panel((i+j)%5?'paper':'glass',q,[x,1.63+(top?.39:0),z],[span-.33,top?1.95:2.8,.096]);
        for(let t=1;t<=7;t++) k.beam(timber,q(x+span*(t/8-.5),top?.99:.138,z+.09),q(x+span*(t/8-.5),3.06,z+.09),t%2?.061:.092);
        for(const b of [1.016,2.47,2.91]) k.beam(timber,q(x-span*.49,b,z+.091),q(x+span*.49,b,z+.091),.09);
        if(ornate && top) {
          k.panel('wine',q,[x,.557,.094],[span-.39,.625,.104]);
          for(let t=-2;t<=2;t++) k.line('cedar',[[0,.208],[.203,0],[0,-.208],[-.203,0]].map(([u,v])=>q(x+u+t*.484,.557+v,.17)),.035,4,true);
        }
        if(ornate && j%2===0 && s<0) k.lantern(q(x,2.76,.46),.272,.436);
      }
      if(i<n-1) {
        k.panel('tile',q,[0,3.567,.451],[w+.19,.163,1.264]);
        k.panel('light',q,[0,3.56,1.09],[w+.21,.037,.024]);
        for(let j=0;j<w/.274;j++) k.beam('tileEdge',q(j*.274-w/2,3.676,-.15),q(j*.274-w/2,3.665,1.062),.078);
      }
    }
  }
  roof(k,f,w+1.84,d+2.04,n*h+.16,Math.min(3.811,.235*d+1.19),{detail:1,lit:true,kick:1.19,wood:timber});
}
export function lanes(k:YuKit) {
  shop(k,frame(-1171.8,2727.4,1.493),23.74,13.36,3,'wine',true);
  shop(k,frame(-1065.4,2790.8,-.2),25.86,12.68,3,'wood',true);
  shop(k,frame(-1086.5,2805.9,quarter-.207),33.02,20.34,3,'wine',false);
  const he=frame(-1128,2822,-.19);
  shop(k,offset(he,4.01,0,-16.55),39.64,17.92,4,'wine',true);
  shop(k,offset(he,-1.76,0,.24),50.84,14.44,3,'wood',false);
  shop(k,offset(he,-1.76,0,16.47),50.84,17.35,4,'wine',false);
}
