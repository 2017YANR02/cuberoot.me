import { DoubleSide } from 'three';
import type { Face } from './space-shanghai-block';
import { front, length } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { regentGlass } from './space-shanghai-glass';
import type { DepotTrim } from './space-shanghai-huabin-longchuan-depot';
import {
  benchDepth, benchRoof, busGrade, coachHigh, coachLength, coachWidth, depotLocal, parkedCoaches, waitingBench,
} from './space-shanghai-huabin-longchuan-depot-plan';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

function palette(m:DepotTrim){
  const batch=(...args:Parameters<typeof m.finish>)=>new Members(m.g,m.finish(...args));
  const body=batch('Bus ivory',0xeeeadd,.164,.447,.023);
  const window=batch('Tinted street glass',0x667f87,.326,.162,.038);
  regentGlass(window.material);
  // A tinted inner film gives the parked vehicles a darker interior. Keep
  // the reflection on the separate outer pane for glancing views.
  const film=batch('Solar film',0x263b44,.062,.317,.052);
  film.material.transparent=true;
  film.material.side=DoubleSide;
  film.material.depthWrite=false;
  film.material.opacity=.492;
  const rubber=batch('Sidewall rubber',0x282a2b,.047,.817,.011);
  const frame=batch('Glazing surround',0x171e22,.167,.461,.016);
  const stripe=batch('Leaf green',0x8abb57,.158,.444,.032);
  const green=batch('Green accent',0x3d8564,.171,.439,.026);
  const red=batch('Tail lenses',0xb43034,.271,.293,.071);
  m.batches.push(body,window,film,rubber,frame,stripe,green,red);
  return {...m,body,window,film,rubber,frame,stripe,green,red};
}
type Paint=ReturnType<typeof palette>;
const level=busGrade+.65,r=coachWidth/2,w=coachLength/2;
const axle=[-2.397,3.031];
function wheel(m:Paint,f:Face,u:number){
  const p=(j:number,d:number,h:number)=>{
    const a=j*Math.PI/10;
    return f(u+d*Math.cos(a),.481+d*Math.sin(a),h);
  };
  const ring=(k:Members,r1:number,h1:number,r2:number,h2:number)=>{
    for(let j=0;j<20;j++)k.quad(p(j,r1,h1),p(j,r2,h2),p(j+1,r2,h2),p(j+1,r1,h1));
  };
  ring(m.rubber,.296,.032,.442,.032);
  ring(m.rubber,.442,.032,.483,-.014);
  ring(m.rubber,.483,-.014,.483,-.266);
  ring(m.rubber,.483,-.266,.112,-.289);
  ring(m.slate,.284,.042,.302,.036);
  ring(m.stone,.178,.017,.284,.042);
  ring(m.coal,.117,.028,.178,.017);
  for(let j=0;j<20;j++)m.slate.triangle(f(u,.481,.045),p(j,.117,.028),p(j+1,.117,.028));
  for(let j=0;j<10;j++){
    const points=(k:number)=>p(2*j+k,.222,.045);
    m.coal.strut(points(-.232),points(.232),.046,5);
  }
  for(let j=0;j<10;j++){
    m.frame.quad(p(j,.49,.043),p(j,.549,.044),p(j+1,.549,.044),p(j+1,.49,.043));
    m.stripe.quad(p(j,.549,.044),p(j,.611,.045),p(j+1,.611,.045),p(j+1,.549,.044));
  }
}

function flank(m:Paint,f:Face,dir:number,second:boolean){
  const end=w-.179;
  for(const y of [1.111,2.691])box(f,m.frame,0,y,-.019,end*2,.155,.091);
  for(let j=0;j<7;j++){
    const a=(j/7-.5)*2*end,b=a+end*2/7;
    box(f,m.frame,a+.014,1.864,-.024,.097,1.517,.133);
    sheet(m.film,f,1.143,2.628,a+.024,b-.019,.009);
    sheet(m.window,f,1.143,2.628,a+.024,b-.019,.037);
    box(f,m.frame,(a+b)/2,2.031,.012,b-a,.044,.079);
    if(j%2===1)box(f,m.frame,a+.443,2.334,.011,.067,.583,.092);
  }
  box(f,m.frame,end-.017,1.864,-.024,.094,1.517,.133);
  sheet(m.stripe,f,.919,1.092,-end,end,.059);
  sheet(m.green,f,1.106,1.139,-end,end,.064);
  for(const v of axle)wheel(m,f,-v*dir);
  for(const [a,b]of [[-end,axle[0]-.542],[axle[0]+.542,axle[1]-.542],[axle[1]+.542,end]]){
    const x=-(a+b)*dir/2;
    box(f,m.stripe,x,.623,-.093,b-a,.696,.177);
    sheet(m.green,f,.294,.361,x-(b-a)/2,x+(b-a)/2,.037);
    for(const shift of [-.293,.263]){
      const u=x+shift*(b-a);
      sheet(m.green,f,.349,.869,u-.009,u+.009,.043);
    }
    if(a>0||b<0)continue;
    const n=13;
    for(let j=0;j<n;j++){
      const shape=(i:number,h:number)=>{
        const t=i/n;
        const d=second?.156:.132;
        return f(x+(t-.5)*(b-a),.572+.243*Math.cos((t+.226)*Math.PI)+d*h,.051);
      };
      m.body.quad(shape(j+1,0),shape(j+1,1),shape(j,1),shape(j,0));
    }
  }
  if(dir===-1)for(const x of [.113,4.448]){
    for(const y of [.342,2.477])box(f,m.frame,x,y,.071,1.307,.174,.08);
    for(const t of [-1,0,1])box(f,m.frame,x+.614*t,1.374,.063,.093,2.123,.081);
    for(const side of [-1,1]){
      const u=x+side*.308;
      sheet(m.frame,f,.386,1.193,u-.267,u+.267,.099);
      sheet(m.window,f,1.237,2.405,u-.267,u+.267,.11);
      sheet(m.slate,f,1.178,1.267,u-.267,u+.267,.129);
    }
  }
  for(let j=0;j<8;j++)sheet(m.coal,f,.542+j*.043,.562+j*.043,
    dir*4.181-.714,dir*4.181+.714,.072);
  box(f,m.slate,0,2.779,.014,2*end,.042,.073);
  box(f,m.stone,dir*3.272,2.821,.057,.131,.103,.059);
  const x=-dir*(end-.529);
  m.frame.strut(f(x,2.593,.046),f(x-dir*.29,2.7,.318),.053);
  box(f,m.frame,x-dir*.29,2.49,.303,.122,.393,.178);
}
function shelter(m:Paint){
  const [a,b]=waitingBench.map(depotLocal),w=length(a,b),f=front(a,b);
  for(let i=-2;i<=2;i++){
    const x=i*(w-.316)/4;
    box(f,m.slate,x,benchRoof*.5,0,.093,benchRoof,.093);
    box(f,m.stone,x,.261,.225,.148,.532,.187);
    m.slate.strut(f(x,2.096,.033),f(x,benchRoof-.107,1.338),.066);
  }
  for(let k=0;k<4;k++)box(f,m.slate,0,.494,.025+k*.158,w,.092,benchDepth*.177);
  for(let k=0;k<3;k++)box(f,m.slate,0,.717+k*.096,.056,w,.073,.071);
  box(f,m.stone,0,benchRoof-.042,.817,w,.144,1.934);
  box(f,m.body,0,benchRoof+.027,.814,w+.07,.123,1.947);
}
function endPanel(m:Paint,f:Face,front:boolean){
  const e=r-.168;
  const sill=front?.986:1.659,lintel=front?2.383:2.522;
  box(f,m.frame,0,sill-.057,-.034,2*e,.149,.127);
  box(f,m.frame,0,(lintel+2.802)/2,-.034,2*e,2.802-lintel,.127);
  for(const dir of [-1,1])box(f,m.frame,dir*(e-.03),(sill+lintel)/2,-.031,.115,lintel-sill,.14);
  sheet(m.window,f,sill,lintel+.006,-e+.038,e-.038,.043);
  sheet(m.film,f,sill,lintel+.006,-e+.038,e-.038,.009);
  sheet(m.rubber,f,lintel+.038,2.708,-.809,.809,.051);
  box(f,m.stripe,0,.626,-.033,e*2+.039,.737,.187);
  box(f,m.green,0,.411,.047,2*e,.148,.112);
  for(const sign of [-1,1]){
    if(front){
      m.frame.strut(f(.434*sign,.973,.063),f(.794*sign,1.243,.069),.021);
      box(f,m.frame,sign*.796,.636,.092,.478,.231,.144);
      for(const t of [-1,1])box(f,m.chalk,sign*(.797+.098*t),.65,.173,.158,.11,.023);
    }else{
      box(f,m.red,sign*.96,.871,.082,.177,.591,.094);
      for(const y of [.734,.946])sheet(m.slate,f,y,y+.053,sign*.959-.078,sign*.959+.078,.142);
    }
  }
  if(!front){
    box(f,m.body,0,1.275,-.051,2*e,.61,.109);
    for(let j=0;j<8;j++)sheet(m.coal,f,1.046+j*.05,1.071+j*.05,-.723,.723,.052);
  }
}

function cabin(m:Paint,p:Face){
  box(p,m.coal,0,.628,0,2.046,.229,coachLength-.48);
  box(p,m.chalk,0,2.661,0,2.303,.114,coachLength-.572);
  box(p,m.coal,.327,1.013,w-.429,1.368,.289,.619);
  m.frame.strut(p(.683,1.008,w-.639),p(.683,1.354,w-.881),.067,6);
  const rim=(i:number)=>{
    const t=i*Math.PI/7;
    return p(.683+.247*Math.cos(t),1.354+.136*Math.sin(t),w-.881+.201*Math.sin(t));
  };
  for(let i=0;i<14;i++)m.frame.strut(rim(i),rim(i+1),.037);
  m.frame.strut(rim(0),rim(7),.051);
  for(const d of [-1,1]){
    const u=d*.721;
    // Split the benches at the two openings on the kerb side.
    for(const z of [-4.915,-4.043,-3.171,-2.299,-1.427,-.555,.317,1.189,2.061,2.933,3.805]){
      if(d===-1 && (Math.abs(z)<.771||z>3.216))continue;
      const seat=z>3.216?m.coal:m.blue;
      const a=z>3.216?.524:.817;
      box(p,seat,u,1.079,z,a,.137,.51);
      box(p,seat,u,1.326,z-.237,a,.677,.099);
      box(p,m.stone,u,.893,z-.063,.139,.334,.121);
      box(p,m.ivory,u,1.671,z-.211,a*.746,.063,.073);
    }
    m.ivory.strut(p(d*.359,2.378,-4.686),p(d*.359,2.378,3.472),.042);
    for(let k=0;k<4;k++){
      const v=-4.17+2.448*k;
      m.ivory.strut(p(d*.359,.734,v),p(d*.359,2.61,v),.047);
      m.stone.strut(p(d*.359,2.378,v+.533),p(d*.359,2.61,v+.533),.043);
    }
    for(let k=0;k<9;k++){
      const v=-3.884+k*.839;
      m.coal.strut(p(d*.359,2.367,v),p(d*.359,2.207,v),.031);
      m.ivory.strut(p(d*.359,2.203,v-.077),p(d*.359,2.203,v+.077),.038);
    }
  }
}

export function parkedBuses(trim:DepotTrim){
  const m=palette(trim);
  shelter(m);
  for(const [i,{at,hull}]of parkedCoaches.entries()){
    const p:Face=(u,h,v=0)=>{
      const [x,z]=depotLocal(at(u,v));
      return [x,level+h,z];
    };
    for(const sign of [-1,1]){
      const x=(r+.322)*sign;
      for(const end of [-1,1]){
        box(p,m.paint,x,0,end*(w-.079),.091,.016,1.187);
        box(p,m.paint,x*.811,0,end*(w+.469),.622,.016,.089);
      }
    }
    // Round the four corners of the body. The lower skirt is split
    // independently around the tyre openings on each side.
    const ring={points:hull.map(depotLocal)};
    m.g.extrude(ring,level+.916,.211,m.body.material);
    m.g.extrude(ring,level+2.713,.21,m.body.material);
    for(const u of [-1,1])for(const v of [-1,1]){
      box(p,m.body,u*(r-.146),1.927,v*(w-.16),.221,1.618,.239);
      m.body.strut(p(u*(r-.113),.316,v*(w-.101)),p(u*(r-.113),2.744,v*(w-.101)),.227,8);
    }
    cabin(m,p);
    box(p,m.frame,0,.605,0,1.868,.623,coachLength-.244);
    for(const d of [-1,1]){
      const face:Face=(u,y,v=0)=>p(d*u,y,d*(w+v));
      const side:Face=(u,y,v=0)=>p(d*(r+v),y,-d*u);
      flank(m,side,d,i===1);
      endPanel(m,face,d===1);
    }
    box(p,m.slate,0,3.021,-.047,1.801,.282,3.554);
    box(p,m.body,0,coachHigh-.126,-.042,1.854,.251,3.641);
    for(let j=0;j<14;j++)box(p,m.stone,0,coachHigh+.006,-1.568+j*.231,1.372,.034,.041);
    for(const u of [-3.942,3.847])box(p,m.chalk,0,3.01,u,.931,.194,1.193);
  }
}
