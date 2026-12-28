import { localFace, type Face, type Point } from './space-shanghai-block';
import { at, eastEnd, pair, postAt, row, shaft, westEnd, type Hall } from './space-shanghai-bund-china-hall-kit';

function column(k:Hall,x:number,d:number) {
  const {m,turned,quad}=k;
  turned(x,d,[[.608,-.013],[.608,.149],[.595,.179],[.595,.327],[.562,.362]],m.nero);
  turned(x,d,[[.562,.362],[.562,.392],[.533,.424],[.533,7.518],[.55,7.541],[.55,7.612]],m.black);
  turned(x,d,[[.55,7.612],[.58,7.647],[.58,7.707],[.622,7.764],[.644,7.796],[.651,7.848]],m.ridge);
  turned(x,d,[[.651,7.848],[.702,7.912],[.702,8.045]],m.nero);
  turned(x,d,[[.587,7.674],[.611,7.689],[.611,7.722],[.593,7.735]],m.copper);
  const flat=.533*Math.cos(Math.PI/8);
  for(const i of row(8)){
    const f=localFace(x,-d,i*Math.PI/4);
    for(const u of [-.156,0,.156]){
      // Long stone arrises and narrow dark grooves pick up a grazing light.
      quad(m.ridge,f(u-.014,.408,flat-.002),f(u,.408,flat+.01),f(u,7.549,flat+.01),f(u-.014,7.549,flat-.002));
      quad(m.nero,f(u,.408,flat+.01),f(u+.017,.408,flat-.002),f(u+.017,7.549,flat-.002),f(u,7.549,flat+.01));
    }
    const lip=.647*Math.cos(Math.PI/8);
    const a=f(-.184,7.796,lip),b=f(0,7.762,lip+.021),c=f(.184,7.796,lip),e=f(0,7.903,lip+.044);
    quad(m.black,a,b,c,e);
  }
}

// Slender perforated cantilevers carry long, octagonal opal shades. They
// stop well clear of the glass gallery and hang below each bronze arch.
function lantern(k:Hall,s:number,d:number) {
  const {m,box,turned,round}=k;
  const x=3.96*s,arm=(5.552+3.96)*s/2;
  box(5.031*s,7.668,d,.138,.42,.193,m.iron);
  for(const y of [7.571,7.812])box(arm,y,d,1.584,.035,.043,m.iron);
  box(x,7.712,d,.038,.568,.045,m.iron);
  box(s*4.089,7.683,d,.034,.251,.046,m.copper);
  for(const offset of [-.398,.398]){
    const u=arm+offset;
    box(u,7.693,d,.036,.228,.043,m.iron);
    for(const y of [7.622,7.76])box(u, y,d,.25,.026,.032,m.iron);
  }
  for(const q of pair){
    const u=arm+q*.113;
    box(u,7.691,d,.029,.138,.039,m.iron);
    box(arm,7.692+.071*q,d,.251,.027,.036,m.iron);
  }
  for(const u of [-.042,.042])box(x+u,7.038,d,.015,1.074,.02,m.iron);
  round(x,7.337,d,.049,.084,m.copper,.06,8);
  turned(x,d,[[.028,6.404],[.073,6.443],[.069,6.523],[.029,6.553]],m.iron);
  turned(x,d,[[.218,6.334],[.252,6.365],[.248,6.406],[.141,6.443],[.086,6.448]],m.iron);
  turned(x,d,[[.137,4.793],[.209,4.836],[.217,5.087],[.216,6.353]],m.lamp);
  for(const h of [4.826,4.94,5.069,6.322])
    turned(x,d,[[.224,h-.016],[.225,h+.018]],h===4.94?m.copper:m.iron);
  // The diffuser is closed from below. The eight wires stand proud of it.
  round(x,4.802,d,.152,.031,m.lamp,.168,8);
  round(x,4.768,d,.043,.058,m.gold,.091,8);
  for(const i of row(8)){
    const a=(i+.5)*Math.PI/4;
    box(x+.214*Math.sin(a),5.59,d-.214*Math.cos(a),.021,1.523,.022,m.iron);
  }
}

const spring=8.119,half=5.50,crown=10;
const radius=(half*half+(crown-spring)**2)/(2*(crown-spring));
const angle=Math.asin(half/radius);
const p=(a:number,d:number,recess=0)=>at((radius-recess)*Math.sin(a),
  crown-radius+(radius-recess)*Math.cos(a),d);

// Section of the segmental vault. Each ring returns into the cream glass
// along both edges. The ruyi is chased on the actual curved soffit.
function arch(k:Hall,d:number) {
  const {m,quad,ribbon}=k;
  const count=32;
  for(const i of row(count)){
    const a=(2*i/count-1)*angle,b=(2*(i+1)/count-1)*angle;
    quad(m.copper,p(a,d-.223,.049),p(a,d+.223,.049),p(b,d+.223,.049),p(b,d-.223,.049));
    for(const s of pair){
      const q=d+s*.223;
      const l=p(a,q),r=p(b,q),u=p(a,q,.049),v=p(b,q,.049);
      if(s>0)quad(m.iron,u,l,r,v);else quad(m.iron,v,r,l,u);
      const hem=d+s*.185;
      quad(m.gold,p(a,hem-.013,.054),p(a,hem+.013,.054),p(b,hem+.013,.054),p(b,hem-.013,.054));
    }
  }
  const turn:Face=(u,y,o=0)=>p(u/radius,d-y,.055+o);
  const curl:Point[]=[[0,.059],[.088,.127],[.182,.084],[.19,.015],[.285,.029],
    [.34,-.014],[.333,-.069],[.258,-.102],[.204,-.061],[.238,-.031]];
  for(const i of row(9)){
    const u=(i-4)*1.257;
    for(const sign of pair){
      ribbon(turn,curl.map(([a,b])=>[u+a*sign,b]),0,.026,m.gold);
      ribbon(turn,[[u+.442*sign,.018],[u+.545*sign,.083],[u+.621*sign,.018],
        [u+.545*sign,-.055],[u+.442*sign,.018]],.001,.022,m.iron);
    }
    ribbon(turn,[[u-.147,-.082],[u,-.128],[u+.147,-.082]],0,.025,m.gold);
  }
}

export function colonnade(k:Hall) {
  for(const i of row(32)){
    const a=(2*i/32-1)*angle,b=(2*(i+1)/32-1)*angle;
    for(const j of row(8)){
      const d=eastEnd+(westEnd-eastEnd)*j/8,t=eastEnd+(westEnd-eastEnd)*(j+1)/8;
      k.quad(k.m.opal,p(a,d),p(a,t),p(b,t),p(b,d));
    }
  }
  for(const i of row(8)){
    const d=postAt(i);
    for(const s of pair){
      column(k,s*shaft,d);
      lantern(k,s,d);
    }
    arch(k,d);
  }
}
