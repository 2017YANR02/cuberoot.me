import * as THREE from 'three';
import { type Face, front, planPoint, ribbon } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { lower, radial, type DeckKit } from './space-shanghai-sh-tower-deck-kit';

const postWall = radial(17.975,45);
const post: Face = (u,y,d) => postWall(u,lower+y,d);
const pi = Math.PI;

// The illuminated lettering on the 118th-floor post office is a square of
// bent strokes. Its upper right glyph is absent from the shared sign font.
function skySign(k: DeckKit) {
  const { m,member } = k;
  const line = member(m.white);
  const strokes = [
    [[1,1,9,1],[.5,4,9.5,4],[5,1,4.92,4,4.3,6.37,2.82,8.34,.66,9.22],[5.06,4.1,6.53,7.12,9.37,9.26]],
    [[4.41,.04,5.19,1.28],[.68,3.47,.68,1.62,9.29,1.62,9.29,3.39],[3.53,2.51,1.3,4.68],[6.22,2.51,8.6,4.6],
      [1.87,5.51,8.29,5.51],[5,5.52,5,9],[.65,9.05,9.45,9.05]],
    [[.64,9.36,.64,2.27,5.12,2.27,5.12,9.32],[.72,5.29,5,5.29],[.71,8.34,5,8.34],[2.87,.15,2.87,8.36],
      [6.49,9.57,6.49,.83,9.31,.83,7.86,4.14,9.11,5.49,9.42,6.72,9.05,7.63,8.14,7.83,7.55,7.83]],
    [[.37,9.21,1.21,7.18,1.61,4.14,1.61,.66,8.87,.66,8.87,2.78,1.64,2.78],
      [1.54,4.43,9.37,4.43,9.19,8.44,8.69,9.17,6.99,9.17],[2.98,8.62,2.98,5.92,6.78,5.92,6.78,8.23,3.06,8.23]],
  ];
  strokes.forEach((glyph,j)=>{
    for (const row of glyph) {
      const path:Vec3[]=[];
      for (let i=0;i<row.length;i+=2) path.push(post((j%2-.5)*.298+(row[i]-5)*.026,2.811-Math.floor(j/2)*.304-row[i+1]*.026,.215));
      line.chain(path,.029,4,false,.025);
    }
  });
  const rim:Vec3[]=[];
  for(let i=0;i<4;i++)for(let j=0;j<5;j++){
    const t=(i+j/4)*pi/2;
    rim.push(post((i===0||i===3 ? .32 : -.32)+.063*Math.cos(t),2.484+(i<2 ? .354 : -.354)+.063*Math.sin(t),.217));
  }
  line.chain(rim,.022,6,true);
  k.sign(post,m.white,'TOP OF SHANGHAI',[0,2.151,.212],.547,.055);
}

function mailTowers(k: DeckKit) {
  const {m,box,cylinder,member} = k;
  box(post,m.brass,3.1,3.43,.224,0,1.72,-.098);
  box(post,m.mauve,2.78,1.92,.061,0,.97,.032);
  box(post,m.blue,2.78,1.481,.058,0,2.683,.033);
  box(post,m.brass,2.8,.193,.148,0,1.93,.102);
  box(post,m.cove,2.8,.026,.167,0,2.039,.104);
  box(post,m.blue,.766,.863,.139,0,2.484,.132);
  skySign(k);
  for(const side of [-1,1]) {
    const x=side*1.398, z=.509;
    cylinder(post,m.brass,x,1.678,z,.657,.657,3.353,20);
    for(const [y,r,h] of [[.047,.791,.094],[.132,.731,.081],[.205,.693,.078],
      [1.805,.702,.051],[1.911,.681,.163],[2.013,.701,.051],[3.19,.694,.071],[3.266,.728,.087],[3.366,.79,.117]]) {
      cylinder(post,m.brass,x,y,z,r,r,h,20);
    }
    for(const [y,r] of [[.098,.764],[3.307,.763]]) cylinder(post,m.cove,x,y,z,r,r,.022,20);
    const colors=[m.yellow,m.orange,m.porcelain,m.red,m.orange,m.yellow,m.porcelain,m.red,m.yellow];
    for (let j=-6; j<6; j++) {
      const edge=(idx:number) => planPoint(post,x+.659*Math.sin(idx*pi/10),z+.659*Math.cos(idx*pi/10));
      const face=front(edge(j+1),edge(j));
      const f:Face=(a,h,d)=>face(a,lower+h,d);
      for (let row=0;row<5;row++) {
        const y=row<3 ? .496+.501*row : 2.333+.531*(row-3);
        const color=colors[(j+row*5+9+side)%colors.length];
        box(f,color,.186,row<3 ? .472 : .494,.024,0,y,.018);
        if (color!==m.porcelain) for(const h of [-.086,-.056,.072,.102]){
          const thin=member(h>0?m.brass:m.leather);
          thin.strut(f(-.034,y+h,.031),f(.034,y+h,.031),.009,4,.003);
        }
      }
    }
  }
  // Traced cloud silhouettes and the downlit top soffit.
  for(const [u,y,r] of [[-.482,2.127,.129],[.462,3.007,.118],[.203,1.527,.136]]) {
    const arc:Vec3[]=[];
    for (const [x,h,rr,l,n] of [[-.838,0,.462,1,.27],[0,.134,.604,.9,.063],[.785,.008,.483,.79,0]]) {
      for(let i=0;i<=6;i++){
        const t=(l+(n-l)*i/6)*pi;
        arc.push(post(u+(x+rr*Math.cos(t))*r,y+(h+rr*Math.sin(t))*r,.075));
      }
    }
    member(m.cove).chain(arc,.015,4,true);
  }
  box(post,m.shadow,4.68,.092,1.513,0,3.465,.528);
  box(post,m.cove,4.49,.026,.025,0,3.426,1.286);
  for(const x of [-1.711,-.732,.732,1.711]) member(m.steel).strut(post(x,3.493,.544),post(x,4.589,.544),.036,6);
}

// Tapered envelope chute with a raked crown, gold reveals and a recessed
// dark mouth. All rings share the same corner stations.
function mailbox(k: DeckKit) {
  const {g,m,box,member,cylinder}=k;
  const section=(w:number,d:number,h:number,lean=0) => {
    const ring:Vec3[]=[];
    for(let i=0;i<4;i++)for(let j=0;j<=4;j++){
      const a=(i+j/4)*pi/2, x=(i===0||i===3?1:-1)*(w-.077)+.077*Math.cos(a);
      const z=(i<2?1:-1)*(d-.076)+.076*Math.sin(a);
      ring.push(post(x,h-lean*x,1.102+z));
    }
    return ring.concat([ring[0]]);
  };
  const rings=[
    section(.537,.334,0),section(.533,.331,.061),section(.434,.276,.969,.115),
    section(.419,.263,.996,.115),section(.415,.261,1.082,.115),
    section(.407,.251,1.108,.115),section(.376,.239,1.407,.115),
    section(.371,.231,1.446,.115),section(.348,.219,1.817,.115),
  ];
  const finishes=[m.brass,m.porcelain,m.brass,m.white,m.brass,m.porcelain,m.brass,m.porcelain];
  for (let i=0; i<finishes.length; i++) {
    if(i!==5) {
      ribbon(g,rings[i],rings[i+1],finishes[i]);
      continue;
    }
    // Cut the entire postage slot through the sloped face, including a
    // dark return, instead of placing a black rectangle over the front.
    const lo=rings[i], hi=rings[i+1];
    ribbon(g,lo.slice(0,5),hi.slice(0,5),finishes[i]);
    ribbon(g,lo.slice(5),hi.slice(5),finishes[i]);
    const mouth=(depth:number)=>{
      const p=(u:number,y:number)=>post(u,y-.115*u,1.353-.012*(y-1.108)/.299-depth);
      return [p(.221,1.216),p(-.221,1.216),p(-.221,1.289),p(.221,1.289)];
    };
    const face=member(m.porcelain), dark=member(m.shadow);
    const [a,b,c,d]=mouth(0), [e,h,q,r]=mouth(.094);
    face.quad(lo[4],a,b,lo[5]); face.quad(lo[4],hi[4],d,a);
    face.quad(d,hi[4],hi[5],c); face.quad(b,c,hi[5],lo[5]);
    dark.quad(e,r,q,h); dark.quad(a,d,r,e); dark.quad(h,q,c,b);
    dark.quad(a,e,h,b); dark.quad(d,c,q,r);
  }
  const top=rings[rings.length-1];
  for(let i=1;i<top.length;i++) member(m.porcelain).triangle(top[i],top[i-1],post(0,1.817,1.102));
  const slot:Face=(u,y,d=0)=>post(u,y-.115*u,d);
  for(const side of [-1,1]) box(slot,m.steel,.018,.103,.014,side*.23,1.253,1.349);
  box(slot,m.brass,.469,.015,.045,0,1.209,1.354);
  box(slot,m.porcelain,.474,.017,.038,0,1.298,1.355);
  k.sign(slot,m.steel,'632',[0,1.624,1.335],.145,.063);
  // A three-dimensional envelope leans against the chute.
  const C=Math.cos(-.705),S=Math.sin(-.705);
  const p=(u:number,v:number):Vec3=>post(.789+u*C-v*S,.53+u*S+v*C,1.25-.205*v);
  const a=p(-.452,-.28),b=p(.452,-.28),c=p(.452,.28),d=p(-.452,.28),e=p(0,-.057);
  member(m.white).chain([a,b,c,d],.026,4,true);
  member(m.white).chain([c,e,d],.021);
  member(m.yellow).triangle(a,b,e);
  member(m.orange).triangle(a,e,d);
  member(m.blue).triangle(b,c,e);
  member(m.brass).triangle(e,c,d);
  // Round postal pointer with the two opposed directional blades.
  const x=-.827,z=1.424;
  cylinder(post,m.brass,x,.026,z,.218,.215,.052,20);
  member(m.brass).strut(post(x,.036,z),post(x,1.622,z),.042,10);
  const rim = Array.from({length:30},(_,j)=>post(x+.215*Math.cos(j*pi/15),1.764+.215*Math.sin(j*pi/15),z));
  member(m.white).chain(rim,.076,6,true);
  for(const side of [-1,1]) {
    const y=1.181+.118*side;
    box(post,m.brass,.563,.103,.052,x,y,z+.01);
    const badge=(a:number,h:number)=>post(x+a,y+h,z+.041);
    const mark=member(m.white);
    if(side>0) {
      mark.chain([badge(-.044,-.027),badge(.044,-.027),badge(.044,.027),badge(-.044,.027)],.006,4,true);
      mark.chain([badge(-.044,.027),badge(0,-.007),badge(.044,.027)],.005);
    } else {
      mark.chain([badge(-.028,-.033),badge(-.016,.031),badge(.004,.037),badge(.023,-.033)],.006,4,true);
      mark.strut(badge(-.013,-.031),badge(.004,.034),.005);
    }
    member(m.brass).triangle(post(x+side*.278,y-side*.091,z+.035),post(x+side*.384,y,z+.035),post(x+side*.278,y+side*.091,z+.035));
  }
}

function dispenser(k: DeckKit) {
  const {m,box,cylinder}=k;
  const x=2.663;
  box(post,m.blue,.802,1.886,.769,x,.971,.325);
  box(post,m.blue,.765,.135,.729,x,1.94,.327);
  box(post,m.shadow,.644,1.105,.108,x,1.215,.687);
  box(post,m.glass,.655,1.127,.007,x,1.214,.818);
  for (let i=0;i<12;i++){
    const a=x+((i%4)-1.5)*.138;
    k.g.add(new THREE.SphereGeometry(.068,7,5),[m.red,m.mauve,m.yellow,m.orange,m.blue][i%5],post(a,.749+Math.floor(i/4)*.117,.751));
  }
  box(post,m.brass,.126,.187,.056,x-.207,.446,.737);
  box(post,m.shadow,.372,.154,.033,x+.119,.305,.716);
  box(post,m.white,.612,.02,.032,x,1.766,.751);
  for (const d of [-.218,.218]) cylinder(post,m.shadow,x+d,.026,.651,.046,.042,.052,8);
}

export function deckPost(k: DeckKit) {
  mailTowers(k);
  mailbox(k);
  dispenser(k);
}
