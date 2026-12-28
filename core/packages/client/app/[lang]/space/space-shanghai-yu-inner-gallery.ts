import { offset, type P, type YFrame, type YuKit } from './space-shanghai-yu-kit';
import { roof } from './space-shanghai-yu-roof';
import { opera } from './space-shanghai-yu-inner-opera';

const sides = [-1, 1];
const halfPi = Math.PI / 2;

// A connected geometric meander in the gallery rails. Not the turned
// vertical balusters used elsewhere in the garden.
export function fret(k:YuKit,f:YFrame,x:number,y:number,z:number,w:number,h:number) {
  const n=Math.max(1,Math.round(w/.47)), dx=w/n;
  const at=(i:number,t:number)=>f(x-w/2+dx*i,y+t*h,z);
  for(const t of [0,1]) k.beam('wood',at(0,t),at(n,t),.075,4,.057);
  for(let i=0;i<n;i++){
    k.line('wood',[at(i+.18,0),at(i+.18,.72),at(i+.82,.72),at(i+.82,.35),at(i+.47,.35)],.031);
    k.beam('wood',at(i,1),at(i,.37),.033);
    k.beam('wood',at(i===0 ? 0 : i-.18,.35),at(i+.18,.35),.032);
  }
}

function teaChair(k:YuKit,f:YFrame,x:number,z:number,y:number) {
  k.panel('ebony',f,[x,y+.437,z],[.502,.062,.425]);
  k.panel('cedar',f,[x,y+.471,z],[.408,.012,.387]);
  for(const s of sides) {
    k.panel('ebony',f,[x+s*.209,y+.468,z-.177],[.047,.946,.048]);
    k.panel('ebony',f,[x+s*.209,y+.22,z+.159],[.046,.443,.044]);
    k.panel('ebony',f,[x+s*.209,y+.15,z],[.032,.037,.349]);
  }
  k.panel('ebony',f,[x,y+.85,z-.181],[.484,.139,.043]);
  k.panel('wood',f,[x,y+.619,z-.181],[.183,.338,.029]);
}

function teaTable(k:YuKit,f:YFrame,x:number,z:number,y:number) {
  k.panel('wood',f,[x,y+.645,z],[.61,.068,.422]);
  for(const s of sides) k.panel('ebony',f,[x+.202*s,y+.308,z],[.054,.632,.294]);
  k.post('plaster',f(x,y+.681,z),.046,.077,7,.069);
  k.post('blue',f(x,y+.738,z),.068,.016,7);
}

function galleryDisplay(k:YuKit,g:YFrame,x:number) {
  // Recessed inscription board on the west plaster wall. Retain its
  // physical frame without inventing the small text inside the display.
  k.panel('ebony',g,[x,1.728,-1.714],[1.859,1.064,.142]);
  k.panel('lime',g,[x,1.728,-1.633],[1.707,.937,.034]);
  k.panel('wine',g,[x,1.732,-1.61],[1.57,.793,.022]);
  for (const s of sides) {
    k.panel('gold',g,[x+s*.758,1.732,-1.595],[.013,.735,.014]);
    k.panel('gold',g,[x,1.732+s*.365,-1.595],[1.527,.012,.014]);
  }
}

function gallery(k:YuKit,f:YFrame,s:number) {
  // The roof bridges the passages into the north and east gardens. Keep
  // both gaps open down to the paving, even below the upper gallery room.
  const g=offset(f,s*6.028,0,-3.375,s*halfPi);
  const front=(z:number)=>s*(z+3.375);
  const y=2.877, e=5.693, d=1.87;
  const gaps:P[] = s>0 ? [[-8.661,-5.582],[-2.975,4.32]] : [[-11.13,4.295]];
  k.panel('stone',g,[0,.088,-.817],[15.55,.162,2.044]);
  k.panel('wood',g,[0,y-.145,-.837],[15.529,.244,2.155]);
  k.panel('ebony',g,[0,y-.13,.199],[15.519,.107,.112]);
  k.panel('wood',g,[0,e-.18,-.79],[15.541,.319,2.144]);
  k.panel('cedar',g,[0,y-.071,.222],[15.516,.034,.064]);
  k.panel('cedar',g,[0,e-.299,.284],[15.515,.042,.082]);
  for (const [a,b] of gaps) {
    const x=front((a+b)/2), w=b-a;
    k.panel('plaster',g,[x,1.46,-d],[w,2.876,.19]);
    k.panel('wood',g,[x,.276,-d+.089],[w,.202,.081]);
    k.panel('granite',g,[x,.191,-d+.113],[w,.053,.15]);
    k.panel('wood',g,[x,2.565,-d+.081],[w,.171,.218]);
    for(const u of sides) k.panel('wood',g,[x+u*(w-.1)/2,1.471,-d+.11],[.099,2.79,.115]);
  }
  k.panel('plaster',g,[0,4.206,-d],[15.557,2.708,.185]);
  k.panel('wood',g,[0,3.112,-1.778],[15.557,.386,.148]);
  k.panel('wood',g,[0,5.267,-1.738],[15.557,.295,.152]);
  k.panel('wood',g,[-s*7.672,4.143,-.852],[.159,2.852,1.863]);
  // Close the last bay against the stage return. A glazed screen and
  // solid apron close the view to the street beyond the perimeter wall.
  const end=offset(g,s*7.621,0,-.868,s*halfPi);
  k.panel('wood',end,[0,2.801,0],[1.973,5.471,.17]);
  for(const h of [1.744,4.217]) k.lattice(end,[0,h,.12],1.721,1.564,'grid','wood','glass');
  for(const q of sides){
    k.panel('ebony',g,[q*7.644,5.064,-.85],[.092,.107,1.756]);
  }
  if(s===-1){
    const x=front(1.462);
    k.panel('ebony',g,[x,1.374,-1.733],[1.345,2.406,.142]);
    for(const q of sides){
      k.panel('wine',g,[x+.293*q,1.326,-1.646],[.569,2.298,.052]);
      k.ball('gold',g(x+.089*q,1.277,-1.597),[.036,.039,.048],6,3);
    }
    galleryDisplay(k,g,front(-.829));
  }
  for(let i=0;i<=6;i++){
    const x=(i-3)*2.557;
    k.post('stone',g(x,.154,0),.134,.151,7,.101);
    k.post('wood',g(x,.285,0),.083,e-.384,8);
    k.panel('wood',g,[x,4.258,-1.77],[.122,2.742,.105]);
    k.panel('wood',g,[x,y-.235,-.774],[.14,.158,2.149]);
    k.panel('wood',g,[x,e-.376,-.774],[.172,.174,2.179]);
    k.beam('wood',g(x,y-.527,0),g(x,y-.232,.291),.099);
    if(i===6) break;
    const mid=x+1.2785;
    fret(k,g,mid,y+.159,.053,2.51,.512);
    k.panel('wood',g,[mid,y+.734,.053],[2.565,.083,.128]);
    k.panel('wood',g,[mid,y+.063,.053],[2.553,.097,.109]);
    k.panel('wood',g,[mid,y+.715,.117],[2.563,.047,.042]);
    k.panel('wood',g,[mid,5.056,-1.768],[2.571,.122,.173]);
    // Lower and upper hanging fretwork in the corners of each bay.
    for(const a of sides){
      const u=mid+a*1.164;
      k.line('wood',[g(u,2.379,0),g(u-a*.184,2.379,0),g(u-a*.184,2.506,0),g(u-a*.444,2.506,0),
        g(u-a*.444,2.63,0)],.038);
      k.line('wood',[g(u,5.312,.002),g(u,5.079,.002),g(u-a*.199,5.079,.002),
        g(u-a*.199,5.227,.002),g(u-a*.462,5.227,.002),g(u-a*.462,5.375,.002)],.034);
    }
    k.panel('wood',g,[mid,5.328,.001],[2.541,.071,.098]);
    k.beam('ebony',g(mid,e-.232,-.243),g(mid,5.053,-.243),.021);
    k.lantern(g(mid,4.881,-.243),.239,.362);
    for (const dx of [-.044,0,.044]) k.beam('gold',g(mid+dx,4.619,-.243),g(mid+dx*1.48,4.426,-.243),.032);
    if((s>0 && i>=1 && i!==2) || (s<0 && (i===0 || i===2 || i===3 || i===4))) {
      if(i%2===0) teaTable(k,g,mid,-1.05,.168);
      else teaChair(k,g,mid,-1.135,.168);
    }
  }
  roof(k,offset(g,0,0,-.749),15.622,3.045,e,.861,{style:'round',kick:.065,detail:0});
}

function huanyun(k:YuKit,f:YFrame) {
  // 还云楼 has projecting bays on both faces, aligned with the stage.
  const a=offset(f,-.075,0,-13.806), e=5.943;
  const plan:P[]=[[-4.416,-1.958],[-1.666,-1.958],[-1.666,-3.595],[1.666,-3.595],[1.666,-1.958],[4.416,-1.958],
    [4.416,1.958],[1.666,1.958],[1.666,3.595],[-1.666,3.595],[-1.666,1.958],[-4.416,1.958]];
  const outline=plan.map(([x,z]):P=>{const p=a(x,0,z);return [p[0],p[2]];});
  k.slab('stone',outline,0,.167);
  k.slab('wood',outline,2.715,.19);
  for(const s of sides) {
    const face=offset(a,0,0,0,s>0?0:Math.PI);
    const side=offset(a,4.316*s,0,0,-s*halfPi);
    k.panel('plaster',side,[0,2.84,0],[3.86,5.6,.197]);
    k.lattice(side,[0,4.406,.121],2.795,1.666,'grid','wood','glass');
    for(const q of sides){
      const x=q*2.997;
      k.panel('plaster',face,[x,.603,1.814],[2.646,.878,.158]);
      k.lattice(face,[x,1.874,1.816],2.646,1.766,'bar','wood','glass');
      k.panel('wood',face,[x,3.565,1.418],[2.646,1.328,.139]);
      k.lattice(face,[x,4.856,1.444],2.646,1.425,'bar','wood','paper');
      fret(k,face,x,3.022,2.146,2.653,.503);
      k.panel('wood',face,[x,2.811,1.893],[2.72,.223,.702]);
      for(const z of [1.855,3.45]) {
        k.post('wood',face(q*1.612,.154,z),.101,5.682,8);
      }
      k.panel('wood',face,[q*1.591,2.869,2.688],[.143,5.51,1.588]);
      k.lattice(face,[q*1.199,1.726,3.419],.721,1.994,'grid','wood','glass');
      k.panel('wood',face,[q*1.209,.518,3.427],[.74,.723,.129]);
      k.panel('wood',face,[q*1.594,3.067,3.685],[.118,.965,.123]);
      teaChair(k,face,2.527*q,.911,.167);
    }
    k.panel('wood',face,[0,3.429,3.164],[3.217,1.126,.134]);
    k.lattice(face,[0,4.806,3.171],3.128,1.745,'bar','wood','glass');
    k.panel('ebony',face,[0,2.776,3.483],[3.707,.312,.736]);
    k.panel('wood',face,[0,5.709,3.238],[3.721,.431,.754]);
    fret(k,face,0,3.055,3.729,3.317,.492);
    k.lantern(face(0,2.298,2.633),.161,.465,'silk');
    k.panel('wood',face,[0,2.626,2.633],[.026,.259,.027]);
    roof(k,offset(face,0,0,2.604),5.04,3.809,e,1.346,{style:'xie',kick:.793,detail:0});
  }
  for (const x of sides) {
    for(const z of sides) k.post('wood',a(x*4.308,.142,z*1.873),.125,e-.251,8);
    k.panel('wood',a,[x*2.843,5.618,0],[3.167,.645,3.851]);
  }
  for(const s of sides) teaTable(k,a,s*2.532,0,.167);
  roof(k,a,10.399,5.941,e-.184,1.883,{style:'xie',kick:.748,detail:1});
}

// The side of the stage is framed by a two-storey return joined to the
// south building. Both inner doors lie beyond the path behind the platform.
function returns(k:YuKit,f:YFrame){
  for (const s of sides) {
    const a=offset(f,4.586*s,0,3.526,Math.PI);
    k.panel('plaster',a,[0,1.52,-.992],[3.236,2.962,.176]);
    k.panel('plaster',a,[0,5.367,-1.023],[3.303,.374,.195]);
    k.panel('wood',a,[0,2.747,0],[.148,.235,2.177]);
    k.panel('wood',a,[0,4.143,-.048],[3.185,2.683,2.042]);
    k.panel('ebony',a,[0,2.851,.068],[3.19,.271,2.371]);
    k.lattice(a,[0,4.281,1.012],2.753,1.666,'grid','wood','glass');
    k.lattice(a,[0,1.641,-.856],2.303,1.958,'bar','wood','glass');
    k.panel('wood',a,[0,.394,-.859],[2.349,.632,.154]);
    for (const q of sides) {
      k.panel('wood',a,[q*1.473,1.465,-.854],[.143,2.853,.184]);
      k.panel('wood',a,[q*1.449,1.531,1.054],[.113,2.694,.127]);
    }
    roof(k,a,3.287,2.768,5.408,.871,{style:'gable',kick:.124,detail:0});
  }
}

function southBuilding(k:YuKit,f:YFrame,w:number,d:number,eave:number,storeys:number){
  // Ground arcade backing, then white spandrels and long shutter rows.
  const rise=eave/storeys;
  k.panel('plaster',f,[0,eave/2-.116,0],[w,eave-.232,d]);
  for(let i=1;i<storeys;i++){
    const y=rise*i;
    k.panel('wood',f,[0,y-.1,0],[w+.202,.232,d+.212]);
    for (const s of sides) {
      const g=offset(f,0,0,d*.5*s,s>0?0:Math.PI);
      const n=Math.max(3,Math.round(w/3.16));
      const pitch=w/n;
      k.panel('wood',g,[0,y+.617,.048],[w,.1,.104]);
      k.panel('wood',g,[0,y+rise-.45,.046],[w,.093,.137]);
      for(let j=0;j<n;j++){
        const x=-w/2+(j+.5)*pitch;
        if(s===1) k.lattice(g,[x,y+.088+rise*.5,.116],pitch-.22,rise-1.123,'bar','wood',i===storeys-1?'paper':'glass');
        else {
          k.panel('wood',g,[x,y+.088+rise*.5,.028],[pitch-.19,rise-1.051,.098]);
          for(let j=-2;j<=2;j++) k.panel('glass',g,[x+.173*j*pitch,y+.088+rise*.5,.084],[pitch*.146,rise-1.246,.021]);
        }
        k.panel('wood',g,[x-.5*pitch,y+rise/2,.038],[.153,rise,.184]);
      }
      if(i===storeys-1) {
        k.panel('wood',g,[0,y+.114,.292],[w,.194,.698]);
        k.rail(g,[-w/2,.617],[w/2,.617],y+.216,.7);
      }
    }
    for(const s of sides) {
      const g=offset(f,w*.5*s,0,0,-s*halfPi);
      const bays=Math.ceil(d/2.97);
      for (let j=0;j<bays;j++){
        const pitch=d/bays, x=(j-(bays-1)/2)*pitch;
        k.panel('wood',g,[x,y+rise*.55,.041],[pitch-.197,rise-1.274,.129]);
        for(let t=-1;t<=1;t++) k.panel('glass',g,[x+t*pitch*.264,y+rise*.55,.109],[pitch*.231,rise-1.427,.031]);
      }
    }
  }
  k.panel('ebony',f,[0,eave-.208,0],[w+.356,.379,d+.356]);
  roof(k,f,w+1.411,d+1.516,eave,Math.min(2.46,d*.27),{style:'xie',kick:.98,detail:1});
}

export function theatreCourt(k:YuKit,f:YFrame) {
  opera(k,offset(f,0,0,0,Math.PI));
  k.panel('paving',f,[0,.028,-3.18],[12.27,.037,15.497]);
  k.panel('granite',f,[0,.058,-4.635],[1.23,.027,1.23]);
  // Stagger short joints by half a paving stone, below the large square brick.
  for(let row=0;row<15;row++){
    const z=-10.778+row*.505;
    k.panel('granite',f,[0,.048,z],[11.8,.004,.012]);
    for(let i=-5;i<=5;i++) k.panel('granite',f,[i*1.014+.5*(row%2),.048,z+.253],[.011,.004,.498]);
  }
  for(const s of sides) gallery(k,f,s);
  returns(k,f);
  huanyun(k,f);
  // p5 and p70 are visible above the roof and along the east gallery.
  southBuilding(k,offset(f,-1.823,0,13.471,Math.PI),11.082,16.431,12.51,4);
  southBuilding(k,offset(f,16.225,0,.402,Math.PI),16.536,6.493,10.239,3);
}
