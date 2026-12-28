import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { lettering, onFace, planPoint, removeCollinearCaps, type Plan } from './space-shanghai-block';
import { shanghaiSignLetters } from './space-shanghai-signs';
import { pavement, type Service } from './space-bund-service-kit';

const jamb = 2.634;
const wing = [-1,1];
const wallD = 5.74;
const head = 9.57;

// ECADI's 2022 before/after sequence and the 2024 straight-on photograph:
// six unglazed side openings, three levels of tall two-light windows, then
// nine actual voids in the roof screen. The first glass wall is in the shade
// of the arcade. The four gold characters hang in front of that wall.
export function portico(k: Service, font: Font) {
  const {g, box, m, east: f, pane, width, datum} = k;
  const half = width/2, opening = 1.403;
  const pitch = (half-1.023-opening/2)/4;
  const shoulder = 2*pitch-opening/2;
  const cuts = [0,.325,1.16,1.993,2.824,3.66,4.49,5.326,5.612,6.236,7.057,7.9,8.74,
    head,10.436,11.26,12.10,12.94,13.77,14.636,15.46,16.30,17.14,17.97,18.884,20.045,20.85,21.645,22.468,23.215];

  // Thin recessed cores show through the open joints. The individual
  // stone returns run all the way into the gallery with eased arrises.
  function stone(left: number, right: number, bottom: number, top: number, out = 0, deep = 1.03, cols = 1) {
    box(f,(left+right)/2,bottom+.002,top-.002,out-.018,right-left-.026,deep-.039,m.joints);
    const ys = [bottom,...cuts.filter(y=>y>bottom+.02 && y<top-.02),top];
    for (let j=1; j<ys.length; j++) for (let i=0; i<cols; i++) {
      const w = (right-left)/cols;
      const x = left + (i+.5)*w;
      const y = ys[j-1]+.005, h = ys[j]-.005-y;
      const tone = Math.abs(Math.round(123*x+56*y))%13;
      const mat = tone<3 ? m.grey : tone<6 ? m.pale : m.stone;
      if (y<10 && cols<3) {
        const l = x-w/2+.004, r = x+w/2-.004, back = out-deep, c = .013;
        const path: Plan = [[l+c,out],[r-c,out],[r,out-c],[r,back+c],[r-c,back],
          [l+c,back],[l,back+c],[l,out-c]];
        g.extrude({points:path.map(([u,z])=>planPoint(f,u,z))}, y+datum,h,mat);
      } else box(f,x,y,y+h,out,w-.009,deep,mat);
    }
  }
  function window(x: number, low: number, high: number, row: number, i: number) {
    const rail = low + 1.012;
    for (const s of wing) {
      const u = x+s*(opening/2-.036);
      box(f,u,low+.002,high-.002,-.091,.074,.171,m.black);
      box(f,u-s*.023,low+.041,high-.049,-.079,.013,.022,m.metal);
    }
    box(f,x,low+.021,high-.041,-.083,.05,.103,m.black);
    for (const y of [low+.035,rail,high-.072])
      box(f,x,y-.034,y+.034,-.089,opening-.051,.176,m.black);
    box(f,x,low-.019,low+.012,-.032,opening-.037,.248,m.metal);
    box(f,x,high-.132,high-.078,-.052,opening-.042,.197,m.transom);
    for (const s of wing) {
      const u=x+s*opening/4;
      const occupied = row===1 ? i===3 : row===2 && (i===-2 || i===-1);
      const glass=occupied ? m.lit : m.glass;
      pane(f,u,low+.046,rail,-.155,opening/2-.031,glass);
      pane(f,u,rail+.021,high-.112,-.16,opening/2-.031,glass);
      // The first row looks into the tall gallery. A second clear leaf
      // preserves the view out to the river from underneath the bridge.
      if(row===0) pane(f,u,low+.052,high-.118,-.193,opening/2-.036,m.clear);
      // The bottom lights have an independent black glazing bead.
      for (const side of wing)
        box(f,u+side*(opening/4-.054),low+.045,rail-.024,-.112,.025,.079,m.black);
      box(f,u,rail-.072,rail-.016,-.106,opening/2-.074,.082,m.black);
      if (row===0) box(f,u+s*.175,rail-.086,rail-.061,-.081,.093,.052,m.metal);
    }
  }

  for (const s of wing) {
    const pier = (l:number, r:number, y:number, top:number, z=0, d=1.03) =>
      stone(s===1?l:-r,s===1?r:-l,y,top,z,d);
    pier(jamb,shoulder,0,head,.021,1.083);
    for (let i=2; i<=4; i++) {
      const x = i*pitch, l = x-opening/2, r = x+opening/2;
      pier(r,i===4?half:x+pitch-opening/2,0,18.884);
      pier(l,r,5.326,6.236,-.036);
      pier(l,r,head,10.436,-.029);
      pier(l,r,13.77,14.636,-.029);
      window(s*x,6.236,head,0,i*s);
      window(s*x,10.436,13.77,1,i*s);
      box(f,s*x,5.531,5.585,-.012,opening-.02,.145,m.joints);
      box(f,s*x,5.59,5.628,.004,opening-.016,.136,m.pale);
    }
    pier(opening/2,pitch-opening/2,14.636,18.884);
    pier(pitch+opening/2,shoulder,14.636,18.884);
    const plinth=half-jamb;
    box(f,s*(jamb+half)/2,pavement-.49,-.028,-.019,plinth,1.319,m.joints);
    for(let j=0;j<9;j++) {
      const x=s*(jamb+(j+.5)*plinth/9);
      box(f,x,pavement-.035,-.074,.016,plinth/9-.009,.112,j%3===2?m.stone:m.grey);
      box(f,x,-.083,.007,.031,plinth/9-.008,1.08,m.pale);
    }
  }
  stone(-jamb,jamb,8.74,head,-.239,.791,5);
  stone(-shoulder,shoulder,head,14.636,.026,1.114,9);
  box(f,0,head-.082,head+.003,.081,2*shoulder,.162,m.joints);
  box(f,0,head-.039,head+.077,.139,2*shoulder+.048,.219,m.pale);

  for (let i=-4; i<=4; i++) {
    const x = i*pitch;
    window(x,14.636,17.97,2,i);
    stone(x-opening/2,x+opening/2,17.97,18.884,-.203,.801);
    box(f,x,18.658,18.742,-.081,opening-.024,.162,m.grey);
    box(f,x,18.765,18.852,-.024,opening-.018,.235,m.pale);
    const left = i===-4?-half:x-pitch+opening/2;
    stone(left,x-opening/2,20.045,21.645);
    box(f,x,20.044,20.07,-.039,opening-.01,.964,m.metal);
  }
  stone(4*pitch+opening/2,half,20.045,21.645);
  stone(-half,half,18.884,20.045,0,1.046,23);
  stone(-half,half,21.645,23.215,0,1.046,23);
  box(f,0,23.209,23.268,.048,width+.083,1.13,m.grey);
  box(f,0,22.812,23.002,.118,2*shoulder,.173,m.joints);
  box(f,0,22.872,23.261,.187,2*shoulder+.074,.309,m.pale);

  // Bronze edges and smoke-tinted suspended sign, set back in the throat
  // of the portal. The replacement entrance is entirely glass behind it.
  pane(f,0,6.085,8.759,-.318,2*jamb-.027,m.transom);
  pane(f,0,6.093,8.752,-.364,2*jamb-.03,m.clear);
  for (const y of [6.089,8.746]) box(f,0,y-.038,y+.038,-.267,2*jamb,.175,m.black);
  for (let i=-2;i<=2;i++) {
    box(f,i*jamb/2,6.108,8.731,-.303,.019,.081,m.black);
    for (const y of [6.202,8.57]) {
      g.beam(f(i*jamb/2,y,-.37),f(i*jamb/2,y,-.279),.04,m.metal,.04,true);
    }
  }
  for(const [i,letter] of [...'外滩国际'].entries())
    lettering(g,f,font,letter,[(i-1.5)*1.263,7.487,-.267],.886,.739,m.gold,.067);
  const reveal = k.line([jamb,1.03],[jamb,0]).f;
  box(reveal,.674,1.567,1.804,.036,.338,.042,m.enamel);
  for (const y of [1.578,1.793]) box(reveal,.674,y-.003,y+.003,.043,.326,.01,m.trim);
  for (const x of [.514,.834]) box(reveal,x,1.577,1.795,.043,.006,.011,m.trim);
  // Shape the whole line before fitting it. The single-stroke 一 and
  // the hyphen have much less ink height than the adjacent characters.
  for(const [i,text] of ['中山东一路','15-1'].entries()) {
    const glyphs=shanghaiSignLetters(font,text,i?.095:.047,.28);
    removeCollinearCaps(glyphs);
    glyphs.scale(1,1,.102).translate(.674,i?1.642:1.744,.04);
    onFace(g,reveal,glyphs,m.trim);
  }
  arcade(k);
  entrance(k);
}

function arcade({g, box, m, east: f, width, line, pane, rod}: Service) {
  const half = width/2;
  // Four treads, highest below the landing. The last one continues into
  // the portal, leaving the city pavement clear beyond the 0.86 m apron.
  for (let i=0;i<4;i++) {
    const z=.858-i*.335, y=pavement*(1-(i+1)/5);
    box(f,0,pavement-.105,y-.026,z,2*jamb-.014,.335,m.grey);
    for (let j=-2;j<=2;j++) box(f,j*jamb*.4,y-.031,y,z+.018,jamb*.4-.008,.345,m.pale);
    box(f,0,y-.055,y-.029,z+.004,2*jamb-.034,.034,m.joints);
  }
  box(f,0,pavement-.24,-.018,-.482,width-.038,wallD-.326,m.joints);
  for(let i=-10;i<=10;i++) for(let j=0;j<6;j++) {
    const w=width/21, d=(wallD-.48)/6;
    box(f,w*i,-.035,0,-.48-j*d,w-.009,d-.008,(i+j*7)%5===0?m.grey:m.floor);
  }
  for (const z of [-1.54,-5.48]) box(f,0,-.014,.004,z,width-.127,.151,m.transom);
  box(f,0,-.016,.005,-.483,2*jamb-.017,.192,m.pale);
  // Full-height south return and the cantilevered bridge over the entry.
  const south = line([-half+.47,.975],[-half+.47,wallD+.16]).f;
  box(south,2.45,-.06,23.215,-.018,4.975,.426,m.joints);
  for(let j=0;j<23;j++) for(let i=0;i<5;i++) {
    const w=(wallD-1.02)/5;
    box(south,(i+.5)*w+.042,j*.824+.004,(j+1)*.824-.005,0,w-.011,.055,(i+j*2)%7===1?m.pale:m.stone);
  }
  box(f,0,head+.047,10.426,-1.011,8.302,4.825,m.soffit);
  for(let i=0;i<9;i++) {
    const x=(i-4)*.916;
    box(f,x,head,head+.067,-1.077,.903,4.656,m.soffit);
    for(const z of [-1.264,-5.575]) {
      box(f,x,head-.021,head+.041,z,.912,.078,m.black);
      if (!(i%2)) for (const j of [-1,1]) rod(f,x+.064*j,head-.03,head-.015,z-.04,.025,m.light,8);
    }
  }
  for (const s of wing) {
    const cross = line([s*4.145,s>0?1.02:wallD],[s*4.145,s>0?wallD:1.02]);
    for(let floor=0;floor<2;floor++) {
      const y=10.422+4.2*floor;
      for(let i=0;i<5;i++) pane(cross.f,(i+.5)*cross.w/5,y+.036,y+4.168,0,cross.w/5-.011,m.clear);
      for(let i=0;i<=5;i++) box(cross.f,i*cross.w/5,y,y+4.196,.053,.051,.096,m.black);
      for(const dy of [.037,.56,3.583]) box(cross.f,cross.w/2,y+dy-.027,y+dy+.027,.044,cross.w,.108,m.black);
    }
    // Small cameras mounted high on the inner faces of the piers.
    const x=s*8.63;
    box(f,x,3.38,3.565,-.996,.132,.08,m.metal);
    g.beam(f(x,3.41,-1.05),f(x,3.518,-1.265),.037,m.metal,.032);
    g.beam(f(x,3.556,-1.23),f(x-.134*s,3.509,-1.404),.094,m.pale,.086);
    g.beam(f(x-.13*s,3.51,-1.403),f(x-.151*s,3.501,-1.43),.064,m.black,.064,true);
  }
  // A narrow deck behind the screen connects to the lower roof.
  box(f,0,18.475,18.9,-1.014,width-.139,4.81,m.soffit);
  for (const z of [-1.35,-5.46]) box(f,0,18.426,18.478,z,width-.314,.066,m.metal);
  for (const s of wing) for (let i=0;i<6;i++) {
    const x=s*(4.747+1.115*i);
    box(f,x,18.449,18.486,-1.063,.021,4.67,m.joints);
    if (i%3===1) {
      box(f,x,18.394,18.469,-2.362,.849,1.412,m.metal);
      box(f,x,18.381,18.4,-2.423,.737,1.296,m.light);
    }
  }
}

// The replacement door is a four-leaf glass drum. Only the two fixed
// sectors are enclosed. The front and back remain open to the lobby.
function entrance({g, box, m, east: f, pane, rod, line}: Service) {
  const z=-wallD, r=1.286, top=2.86;
  for (const s of wing) {
    const pitch = 1.631;
    for (let i=0;i<5;i++) {
      const x = s*(2.591+(i+.5)*pitch);
      pane(f,x,.025,9.753,z,pitch-.009,m.clear);
      box(f,x,.005,.071,z+.036,pitch-.011,.091,m.black);
      const joint = s*(2.591+i*pitch);
      box(f,joint,.032,9.739,z+.015,.015,.038,m.black);
      const blade = line([joint,wallD],[joint,wallD+.297]);
      pane(blade.f,.147,.047,9.718,0,.282,m.rail);
      box(f,joint,.059,9.712,z-.284,.025,.019,m.metal);
    }
    // The south bypass leaf and pulls are held open in bundServiceInterior.
    if (s > 0) pane(f,s*1.99,0,top,z,1.148,m.clear);
    for (const x of [1.359,2.593]) box(f,s*x,.013,top+.056,z+.048,.049,.1,m.black);
    for(const y of [.061,top]) box(f,s*1.982,y-.04,y+.04,z+.035,1.207,.087,m.black);
    if (s > 0) for (const d of [-.087,.088]) {
      rod(f,s*1.566,.64,1.877,z+d,.019,m.metal,10);
      for(const y of [.728,1.78]) g.beam(f(s*1.566,y,z+d),f(s*1.566,y,z),.027,m.black,.027,true);
    }
    const theta = s*Math.PI/2;
    onFace(g,f,new THREE.CylinderGeometry(r,r,top-.132,24,1,true,theta-.86,1.72).translate(0,top/2,z),m.rail);
    for(const a of [theta-.86,theta+.86]) rod(f,r*Math.sin(a),.039,top-.02,z+r*Math.cos(a),.028,m.black);
  }
  box(f,0,top,top+.092,z+.062,5.278,.154,m.black);
  for(let i=-1;i<=1;i++) pane(f,i*1.726,top+.079,9.748,z,1.716,m.clear);
  for(const x of [-.863,.863]) box(f,x,top+.084,9.745,z+.006,.017,.034,m.black);
  for (const y of [5.18,9.708]) box(f,0,y-.023,y+.023,z+.003,21.448,.054,m.black);
  rod(f,0,-.006,.024,z,1.33,m.transom,56);
  rod(f,0,top-.062,top+.07,z,1.317,m.black,56);
  rod(f,0,top-.104,top-.049,z,.191,m.metal,16);
  for (let j=0;j<6;j++) {
    const a=(j+.5)*Math.PI/3;
    const x=.941*Math.sin(a), d=z+.941*Math.cos(a);
    rod(f,x,top-.083,top-.049,d,.048,m.metal,8);
    rod(f,x,top-.087,top-.079,d,.035,m.light,8);
  }
  rod(f,0,.024,top-.004,z,.056,m.black,16);
  for(const y of [.064,top-.048]) onFace(g,f,
    new THREE.TorusGeometry(r,.024,6,56).rotateX(Math.PI/2).translate(0,y,z),m.metal);
  for(let i=0;i<4;i++) {
    const a=i*Math.PI/2+.54;
    const fan=line([0,wallD],[Math.cos(a),wallD+Math.sin(a)]).f;
    pane(fan,.663,.077,top-.062,0,1.219,m.rail);
    for(const y of [.123,top-.119]) box(fan,.656,y-.031,y+.031,.028,1.202,.056,m.black);
    rod(fan,1.241,.064,top-.057,0,.014,m.black,8);
    g.beam(fan(.37,1.041,.05),fan(1.14,1.041,.05),.035,m.metal,.035,true);
    for(const u of [.387,1.111]) box(fan,u,1.025,1.058,.048,.026,.072,m.metal);
  }
}
