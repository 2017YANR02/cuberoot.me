import { localFace } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { lobby as y, pi, signs, south, west, type Hotel } from './space-shanghai-bund-renaissance-kit';
import { armchair, cageTable, floorLamp, orchid, printPanel, sofa } from './space-shanghai-bund-renaissance-furnishings';
import { monogram, print } from './space-shanghai-bund-renaissance-signs';

function reception(k:Hotel) {
  const {m,box,part,span,downlight}=k;
  // The lift lobby opens straight towards the tall window. A second,
  // brighter ceiling run continues over check-in on the north side.
  span(m.wall,-11.025,-1.468,y+2.927,y+3.123,-3.612,3.119);
  span(m.wall,-1.469,2.808,y+2.965,y+3.23,-9.59,7.59);
  span(m.wood,-1.629,-1.43,y,y+3,-9.515,-3.438);
  span(m.wood,-1.632,-1.431,y,y+3,3.467,7.575);
  span(m.wall,-1.458,17.765,y+9.51,y+9.756,-9.622,7.625);
  span(m.wall,17.764,25.482,y+9.509,y+9.725,-6.51,4.51);
  span(m.wall,-1.786,-1.46,y+2.95,y+9.551,-9.687,7.686);
  for(const s of signs) {
    const z=-1+s*1.987;
    box(m.glow,1.701,y+1.449,z,.717,2.918,.756);
    for(const h of [.14,.774,1.666,2.324,2.849]) {
      box(m.gold,1.701,y+h,z,.754,.022,.791);
    }
    for (const t of signs) box(m.gold,1.721,y+1.449,z+t*.378,.022,2.898,.027);
    box(m.wood,1.703,y+.099,z,.779,.193,.834);
    for(const z0 of [1.212,4.681,7.176]) downlight(.534,y+2.96,-1+s*z0);
  }
  for (let i=0;i<3;i++) {
    const x=3.327+1.852*i;
    box(m.wood,x,y+.493,-6.728,1.819,.936,.642);
    box(m.glow,x,y+.547,-6.392,1.636,.762,.076);
    for (const d of signs) box(m.gold,x+d*.814,y+.546,-6.343,.021,.779,.032);
    box(m.marble,x,y+.987,-6.696,1.885,.095,.811);
    box(m.black,x-.172,y+1.163,-6.767,.069,.265,.063);
    box(m.black,x-.172,y+1.229,-6.753,.59,.366,.056);
    box(m.gold,x+.537,y+1.149,-6.467,.305,.19,.035);
    box(m.glow,x,y+2.761,-9.233,1.782,.057,.093);
    box(m.wood,x,y+1.64,-9.351,1.819,3.24,.128);
  }
  orchid(k,[7.763,y+1.042,-6.674]);
  monogram(k,south,m.gold,[5.183,y+2.129,-9.256],1.067,.08);
  print(k,south,m.opal,'RENAISSANCE',[5.183,y+1.416,-9.233],2.013,.192);
  for (const s of signs) {
    const f=localFace(0,-1+s*8.792,s>0?pi:0);
    const dir=s===1?-1:1;
    const centre=dir*8.08;
    part(m.wall,f,[19.36,9.586,.181],[centre,y+4.756,-.089]);
    for(let j=0;j<2;j++) {
      const h=y+3.21+j*3.14;
      part(m.wall,f,[19.18,.271,2.62],[centre,h,1.134]);
      part(m.glow,f,[18.989,.059,.114],[centre,h-.052,2.449]);
      part(m.wood,f,[19.047,.073,.109],[centre,h+1.093,2.427]);
      k.pane(m.clear,f,centre-9.493,centre+9.493,h+.143,h+1.09,2.391);
      for(let i=0;i<=12;i++) {
        const u=centre+(i-6)*1.57;
        part(m.bronze,f,[.061,1.007,.079],[u,h+.615,2.426]);
        if (i) {
          const a=u-1.563,b=u-.004;
          m.gold.chain([f(a,h+.242,2.463),f(a,h+.927,2.463),f(b,h+.927,2.463),f(b,h+.24,2.463)],.023);
        }
      }
    }
    for(let i=0;i<4;i++) {
      const u=(.13+i*5.24)*dir;
      part(m.wall,f,[.542,9.507,2.751],[u,y+4.75,1.26]);
    }
    part(m.wall,f,[7.865,9.513,.221],[dir*21.589,y+4.756,3.149]);
    part(m.wall,west,[3.353,9.56,.291],[-1+s*7.101,y+4.741,-17.741]);
    printPanel(k,west,-1+s*6.714,y+2.145,-17.57,1.634,1.527);
    // Thin brass reveals break up the double-height stone cheek walls.
    for (const h of [.194,2.57,4.924,7.282,9.428]) {
      part(m.oak,f,[7.813,.028,.027],[dir*21.601,y+h,3.265]);
    }
    for(let j=0;j<3;j++) {
      const u=dir*(18.37+2.359*j);
      part(m.oak,f,[.024,9.306,.024],[u,y+4.831,3.265]);
    }
  }
  // Reception and neighbouring seating bays have a lower ceiling below
  // the gallery. No balcony rail or fascia crosses the picture window.
  for(const s of signs) for (let i=0;i<8;i++) downlight(3.474+i*1.75,y+3.068,-1+s*7.613,.083);
}

// The onsite art is attributed to Borek Sipek. The brass drops below
// and the hanging plume above are independent, separated by a jet.
function fountain(k:Hotel) {
  const {m,box,drum,bead,mat}=k;
  const x=7.209,z=-1;
  const pt=(u:number,h:number,d:number):Vec3=>[x+u,y+h,z+d];
  box(m.black,x,y+.137,z,1.161,.232,2.641);
  box(m.black,x,y+.291,z,1.413,.115,2.981);
  for (const s of signs) {
    m.black.quad(pt(-.692*s,.28,s*1.413),pt(.692*s,.28,s*1.413),
      pt(.889*s,.665,s*1.696),pt(-.889*s,.665,s*1.696));
    m.black.quad(pt(.692*s,.28,1.413*s),pt(.692*s,.28,-1.413*s),
      pt(.889*s,.665,-1.696*s),pt(.889*s,.665,1.696*s));
    box(m.black,x+s*.791,y+.596,z,.196,.14,3.406);
    box(m.black,x,y+.596,z+1.598*s,1.399,.141,.204);
    box(m.steel,x+s*.699,y+.661,z,.025,.015,3.054);
  }
  box(m.black,x,y+.433,z,1.537,.213,3.109);
  mat(m.water,x-.725,x+.725,z-1.543,z+1.543,y+.582);
  for (const d of [-.437,0,.437]) {
    drum(m.gold,pt(0,.843,d),.046,.515,10,.073);
    drum(m.glow,pt(0,1.266,d),.126,.682,12,.054);
    bead(m.gold,pt(0,1.571,d),.124,.149,.124,.1,1);
    drum(m.glow,pt(0,1.863,d),.071,.495,12,.105);
    bead(m.leather,pt(0,2.161,d),.109,.122,.129,.6,1);
    for (let i=0;i<3;i++) {
      const rr=.145+.083*i;
      const ripple=Array.from({length:14},(_,j)=>pt(rr*Math.cos(j*pi/7),.584,.689*rr*Math.sin(j*pi/7)+d));
      m.mint.chain(ripple,.006,4,true);
    }
  }
  box(m.gold,x,y+2.114,z,.156,.047,1.109);
  drum(m.wood,pt(0,2.424,0),.114,.449,14,.271);
  bead(m.gold,pt(0,2.671,0),.258,.077,.261,.34,1);
  for(let j=0;j<9;j++) {
    const a=2*pi*j/9;
    const radius=(r:number,h:number,t=0)=>pt(r*Math.cos(a+t),h,r*Math.sin(a+t));
    const u=radius(.021,2.721), v=radius(.829,3.548+(j%3)*.122,.293);
    const l=radius(.446,3.157,.451),r=radius(.312,3.198,-.089);
    const color=j%3===0?m.gold:m.clear;
    color.quad(u,l,v,r);
    m.steel.chain([u,l,v,r,u],.017);
    m.gold.strut(u,v,.012);
    const loop=Array.from({length:18},(_,i)=>{
      const t=.034+5.338*i/17, scale=1-.58*i/17;
      return radius(.595+scale*.608*Math.sin(t-.619),4.141+scale*.651*Math.cos(t-.619),.168*i/17);
    });
    m.steel.chain([radius(0,4.508), ...loop],.021,5);
    const end=loop[17];
    bead(m.gold,end,.078,.061,.076);
  }
  m.clear.strut(pt(0,2.665,0),pt(0,3.746,0),.025,6);
  drum(m.gold,pt(0,4.271,0),.049,1.013,14,.264);
  drum(m.bronze,pt(0,7.113,0),.021,4.876,8);
  for(let j=0;j<6;j++) {
    const t=j*pi/3;
    m.steel.chain([pt(.093*Math.cos(t),4.651,.093*Math.sin(t)),
      pt(.378*Math.cos(t),5.297,.378*Math.sin(t)),pt(.062*Math.cos(t),6.118,.062*Math.sin(t))],.035);
  }
}

function window(k:Hotel) {
  const {m,box,part}=k;
  // Three progressively recessed reveals expose the thickness of the
  // luminous surround. The central R is freestanding on the low sill.
  for(let j=0;j<3;j++) {
    const a=j===1?m.glow:m.opal,d=24.714+.207*j,w=5.421-.192*j;
    for (const s of signs) box(a,d,y+4.74,-1+s*w,.246,9.476-.355*j,.218);
    box(a,d,y+9.411-j*.183,-1,.245,.216,w*2);
  }
  box(m.marble,24.658,y+.288,-1,1.358,.576,10.824);
  box(m.gold,24.612,y+.604,-1,1.373,.058,10.855);
  box(m.black,24.449,y+.665,-1,.419,.089,2.532);
  monogram(k,west,m.gold,[-1,y+1.779,-24.52],2.168,.218);
  monogram(k,west,m.jade,[-1,y+1.778,-24.287],2.143,0,true);
  for (const s of signs) {
    const z=-1+s*4.597;
    floorLamp(k,23.449,y+.027,z,2.174,true);
    floorLamp(k,18.509,y+.027,z,1.707);
    const f=localFace(19.46,z,0);
    part(m.bronze,f,[.571,.053,.632],[0,y+.667,0]);
    for (const u of signs) for(const t of signs) part(m.bronze,f,[.028,.639,.028],[u*.252,y+.33,t*.292]);
    orchid(k,[19.46,y+.695,z]);
  }
}

function lounge(k:Hotel) {
  const {m,mat}=k;
  const base=y+.022;
  mat(m.wine,4.651,17.508,-7.264,5.264,base-.004);
  mat(m.wine,17.508,24.078,-6.496,4.496,base-.004);
  // Inlaid geometric carpet, with a larger sinuous silk design crossing
  // the small lozenges. Flat ribbons keep the walking plane continuous.
  for(let i=0;i<22;i++) for(let j=-5;j<=5;j++) {
    const x=5.103+i*.861,z=-1+j*.874;
    if (x<8.318&&Math.abs(z+1)<1.782) continue;
    const at=(v:number,r:number):Vec3=>[x+r*Math.cos(v*pi/2),base,z+r*Math.sin(v*pi/2)];
    for(let v=0;v<4;v++) m.rose.quad(at(v,.377),at(v,.33),at(v+1,.33),at(v+1,.377));
    mat(m.rose,x-.066,x+.066,z-.066,z+.066,base);
  }
  for (const s of signs) for (let i=0;i<79;i++) {
    const along=(n:number,t:number):Vec3=>{
      const x=5.1+n*.237;
      return [x,base+.004,-1+s*(2.78+1.605*Math.cos(x*1.101)+.213*Math.sin(x*2.733))+t];
    };
    m.oak.quad(along(i,-.09),along(i,.09),along(i+1,.09),along(i+1,-.09));
  }
  cageTable(k,21.414,base,-1,.844,.496);
  for (const s of signs) {
    const turn=s===1?pi:0;
    sofa(k,21.408,base,-1+s*4.718,turn,2.602,m.leather);
    for (const u of signs) armchair(k,21.36+u*.716,base,-1+s*1.896,turn-u*s*.181,m.wine);
    cageTable(k,21.454,base,-1+s*3.477,.414,.512);
    sofa(k,15.88,base,-1+s*2.416,s*.281+pi/2,2.793,m.leather);
    cageTable(k,14.228,base,-1+s*2.172,.668);
    armchair(k,12.834,base,-1+s*2.658,-pi/2-s*.155,m.leather);
    sofa(k,7.291,base,-1+s*5.551,turn,2.791,m.leather);
    cageTable(k,7.349,base,-1+s*4.197,.498);
    armchair(k,6.166,base,-1+s*3.598,-pi/2+s*.395,m.leather);
    floorLamp(k,10.24,base,-1+s*5.31,2.031,true);
    for (let j=0;j<2;j++) {
      const x=11+j*3.357;
      k.box(m.gold,x,y+9.459,-1+s*4.361,2.979,.092,1.301);
      for(let i=0;i<22;i++) {
        const u=x+1.288*Math.sin(i*2.399),z=-1+s*4.361+.52*Math.cos(i*2.399);
        const h=y+8.187+.451*Math.sin(i*.615);
        m.steel.strut([u,h,z],[u,y+9.446,z],.019);
        k.bead(m.opal,[u,h,z],.036,.122,.036);
      }
    }
  }
}

export function skyLobby(k:Hotel) {
  reception(k);
  window(k);
  lounge(k);
  fountain(k);
}
