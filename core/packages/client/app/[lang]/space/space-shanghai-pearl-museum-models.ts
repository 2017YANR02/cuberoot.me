import type { Face } from './space-shanghai-block';
import { cross, face, pane, sides, turned, upper, type Hall } from './space-shanghai-pearl-museum-kit';
import { clock } from './space-shanghai-pearl-museum-street';

const base=upper+.641;

// Two original study models sit on plinths. Their cases are at exhibit
// scale and remain detached from the actual city parcels and skyline.
function casework({m,box,sign}:Hall,f:Face,w:number,r:number,title:string) {
  box(f,m.iron,0,upper+.282,0,w,.568,2*r);
  box(f,m.wood,0,upper+.314,0,w+.103,.461,2*r+.03);
  box(f,m.lime,0,base-.056,0,w+.16,.112,2*r+.116);
  box(f,m.light,0,base-.141,r+.046,w-.093,.036,.042);
  box(f,m.ink,0,upper+.302,r+.074,2.015,.312,.089);
  sign(f,m.brass,title,0,upper+.305,r+.123,1.227,.199);
  box(f,m.ink,0,upper+1.87,-r+.069,w,2.564,.134);
  for(const s of sides) {
    const x=w*.5*s;
    box(f,m.iron,x,upper+1.784,r-.059,.061,2.871,.069);
    box(f,m.iron,x,upper+1.784,.067,.061,2.871,.096);
    m.glass.quad(f(x,base,-r),f(x,base,r),f(x,upper+3.17,r),f(x,upper+3.17,-r));
  }
  pane(m.glass,f,0,upper+1.889,r,w,2.477);
  box(f,m.wood,0,upper+3.189,0,w+.193,.179,2*r+.183);
  for(const s of sides)box(f,m.light,s*w*.264,upper+3.082,r*.7,w*.37,.035,.127);
}

function longhua(k:Hall) {
  const {m,box}=k, f=face(256.33,16.168);
  casework(k,f,4.669,1.156,'龙华塔');
  turned(m.stone,f,0,.143,[[.775,base],[.775,base+.108],[0,base+.108]],8);
  // Octagon with alternate open and blank bays. A separate eaves line
  // rises towards the eight corners and converges under the next storey.
  for(let j=0;j<7;j++) {
    const h=base+.109+j*.268;
    const r=.416-j*.027;
    turned(m.lime,f,0,.143,[[r,h],[r,h+.198]],8);
    turned(m.wood,f,0,.143,[[r+.138,h+.186],[r+.138,h+.214]],8);
    const p=(a:number,rad:number,y:number)=>f(rad*Math.cos(a),y,.143+rad*Math.sin(a));
    for(let i=0;i<8;i++) {
      const t=i*Math.PI/4, a=t+Math.PI/8;
      const sill=(u:number,v:number)=>f(.93*r*Math.cos(a)-u*Math.sin(a),h+v,.143+.93*r*Math.sin(a)+u*Math.cos(a));
      const w=.158*r;
      (i%2?m.wood:m.silk).quad(sill(w,.013),sill(-w,.013),sill(-w,.154),sill(w,.154));
      m.lake.strut(p(t,r+.013,h),p(t,r+.013,h+.211),.034);
      const roof=(num:number,top:boolean)=>p(t+num*Math.PI/8,top?r-.053:r+.171,
        h+(top?(j===6?.407:.298):num===1?.187:.23));
      for(let n=0;n<2;n++) {
        m.tile.quad(roof(n,false),roof(n,true),roof(n+1,true),roof(n+1,false));
        m.wood.quad(roof(n,false),roof(n+1,false),p(t+(n+1)*Math.PI/8,r-.024,h+.181),p(t+n*Math.PI/8,r-.024,h+.181));
      }
      m.iron.strut(roof(0,false),roof(0,true),.026);
      if(j===6)m.tile.triangle(roof(1,true),roof(0,true),p(0,0,h+.483));
      if(j===6)m.tile.triangle(roof(2,true),roof(1,true),p(0,0,h+.483));
    }
  }
  turned(m.brass,f,0,.143,[[.061,base+2.157],[.067,base+2.25],[.04,base+2.282],
    [.051,base+2.321],[.014,base+2.393],[0,base+2.436]],8);
  for (const s of sides) {
    const x=1.467*s;
    box(f,m.red,x,base+.194,-.17,1.075,.388,.604);
    box(f,m.lime,x,base+.072,-.14,1.191,.144,.72);
    for(let i=-2;i<=2;i++)box(f,m.wood,x+.174*i,base+.263,.144,.116,.201,.047);
    for(const sign of sides) {
      const a=sign>0?x-.649:x+.649,b=2*x-a;
      m.tile.quad(f(a,base+.659,-.141),f(a,base+.359,-.141+sign*.46),
        f(b,base+.359,-.141+sign*.46),f(b,base+.659,-.141));
    }
    box(f,m.tile,x,base+.646,-.141,1.417,.067,.073);
  }
}

// The proportions of the oblique portal, four-storey wings, cupola and
// copper lantern follow the existing General Post Office model. The two
// abbreviated frontages permit a frontal view through the display case.
function postOffice(k:Hall) {
  const {m,box}=k,f=face(256.396,21.995,true);
  casework(k,f,6.435,1.423,'邮政总局');
  for(const s of sides) {
    const a=-s*.494,c=Math.cos(a),v=Math.sin(a);
    const q:Face=(u,y,d=0)=>f(s*1.551+c*u-v*d,y,.135+v*u+c*d);
    box(q,m.stone,0,base+.398,-.297,2.406,.796,.671);
    box(q,m.blue,0,base+.105,-.237,2.485,.21,.672);
    box(q,m.lime,0,base+.833,-.235,2.497,.081,.794);
    for(let i=0;i<9;i++) {
      const x=(i-4)*.251;
      for(let j=0;j<4;j++)pane(j===2?m.jade:m.iron,q,x,base+.102+j*.196,j===0?.103:.043,.145,.136);
      box(q,m.lime,x-.121,base+.482,.089,.043,.536,.063);
    }
    for(let i=0;i<3;i++)box(q,m.lime,0,base+.234+i*.274,.109,2.37,.032,.042);
  }
  box(f,m.stone,0,base+.651,.483,.758,1.302,.638);
  box(f,m.lime,0,base+.148,.741,.869,.289,.324);
  for(let j=-1;j<=1;j++) {
    pane(m.ink,f,j*.238,base+.153,.908,.137,.198);
    box(f,m.steel,j*.234,base+.525,.8,.175,.411,.038);
    for(let i=0;i<2;i++)pane(m.silk,f,j*.238,base+.416+i*.217,.824,.143,.182);
  }
  for(const j of [-1.5,-.5,.5,1.5])box(f,m.lime,j*.233,base+.513,.863,.076,.513,.096);
  box(f,m.lime,0,base+.849,.608,.956,.13,.743);
  box(f,m.stone,0,base+1.073,.638,.51,.427,.471);
  clock(k,f,0,base+1.129,.902,.132);
  for(const s of sides) turned(m.lime,f,s*.224,.661,[[.126,base+.872],[.126,base+1.314],[0,base+1.314]],8);
  box(f,m.stone,0,base+1.332,.624,.809,.061,.597);
  turned(m.lime,f,0,.633,[[.247,base+1.354],[.209,base+1.414],[.194,base+1.60]],10);
  turned(m.jade,f,0,.633,[[.261,base+1.585],[.227,base+1.669],[.184,base+1.711],
    [.167,base+1.817],[.109,base+1.87],[.034,base+1.908],[0,base+1.918]],12);
  for(let j=0;j<8;j++) {
    const t=j*Math.PI/4;
    m.iron.strut(f(.203*Math.cos(t),base+1.418,.633+.203*Math.sin(t)),
      f(.197*Math.cos(t),base+1.589,.633+.197*Math.sin(t)),.037);
  }
  box(f,m.brass,0,base+1.951,.633,.017,.186,.017);
}

export function models(k:Hall){
  longhua(k);
  postOffice(k);
  // The exhibition route is one way in the visit notes. Cast the arrows
  // into the walking line with their tips facing the descending stair.
  for (let i=0;i<11;i++) {
    const f=cross(106.2+15.62*i,18.85);
    const h=upper+.006;
    k.m.brass.triangle(f(0,h,-.384),f(-.192,h,.04),f(.192,h,.04));
    k.box(f,k.m.brass,0,h-.003,.224,.144,.006,.371);
  }
}

