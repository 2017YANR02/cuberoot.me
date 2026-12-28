import * as THREE from 'three';
import type { Face, Point } from './space-shanghai-block';
import { onFace, panel } from './space-shanghai-block';
import { exhibit, stations, type Finish, type Gallery } from './space-shanghai-sh-tower-base-kit';

// From the brick-wall reveal inward: grey masonry, brass rim, coloured
// enamel lights, lead cames and the five characters across the glazing.
const spacing = 2.106, spring = 1.91, radius = .718, sill = .269;
const colours:Finish[][] = [
  ['yellow','red','pink','blue'], ['pink','yellow','yellow','red'],
  ['jade','milk','blue','yellow'], ['pink','red','indigo','yellow'],
  ['blue','milk','indigo','yellow'],
];

// Normalised, square-set geometric strokes painted on the five panes. The
// local sign typeface has neither 这 nor 是. No additional font is required.
const lettering:number[][][] = [
  [[.1,.08,.213,.19],[.027,.371,.192,.371,.192,.735,.036,.88],
    [.162,.75,.346,.883,.912,.89],[.531,.039,.596,.17],[.305,.237,.94,.237],
    [.824,.258,.745,.433,.596,.608,.339,.765],[.397,.315,.906,.765]],
  [[.16,.073,.837,.073,.837,.56,.16,.56,.16,.073],[.178,.315,.831,.315],
    [.494,.09,.494,.878],[.113,.715,.889,.715],[.049,.902,.942,.902]],
  [[.18,.05,.815,.05,.815,.377,.18,.377,.18,.05],[.192,.211,.807,.211],
    [.032,.522,.942,.522],[.488,.521,.488,.825],[.513,.68,.837,.68],
    [.279,.624,.211,.784,.054,.939],[.209,.755,.376,.852,.569,.915,.955,.915]],
  [[.429,.03,.429,.858],[.444,.399,.867,.399],[.055,.879,.944,.879]],
  [[.079,.096,.203,.171],[.045,.373,.185,.446],[.2,.61,.078,.895],
    [.45,.032,.367,.183,.269,.286],[.379,.141,.941,.141],
    [.413,.306,.865,.306,.821,.862,.761,.947,.65,.925],[.411,.304,.33,.772,.929,.772],
    [.251,.547,.961,.547],[.545,.39,.633,.477],[.515,.61,.603,.696]],
];

function artGlass({q}:Gallery, f:Face, index:number) {
  const [main,alt,bright,detail] = colours[index];
  const colour = (name:Finish) => q[name];
  const poly=(tone:Finish, path:Point[], depth:number) => {
    const coords=path.map(p=>new THREE.Vector2(...p));
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(coords,[])){
      const pos=(k:number)=>f(path[k][0],path[k][1],depth);
      colour(tone).triangle(pos(a),pos(b),pos(c));
    }
  };
  const stroke=(tone:Finish,pts:Point[],w:number,d:number) => {
    for(let i=1;i<pts.length;i++) {
      const [x,y]=pts[i-1],[u,v]=pts[i], h=w*.5/Math.hypot(u-x,v-y);
      const a=(u-x)*h,b=(v-y)*h;
      colour(tone).quad(f(x-a+b,y-b-a,d),f(u+a+b,v+b-a,d),f(u+a-b,v+b+a,d),f(x-a-b,y-b+a,d));
    }
  };
  const crown=(r:number,x=0,y=spring,n=20):Point[] => Array.from({length:n+1},(_,j)=>{
    const a=Math.PI*j/n;
    return [x+r*Math.cos(a),y+r*Math.sin(a)];
  });
  const rim=(r:number,bottom:number):Point[]=>[[r,bottom],...crown(r),[-r,bottom]];
  poly(main,rim(radius+.011,sill-.013),.027);
  poly(bright,rim(radius-.068,sill+.058),.031);
  for (let i=0;i<16;i++){
    const a=i*Math.PI/8;
    const x=(v:number)=>Math.cos(v), y=(v:number)=>Math.sin(v);
    const p=(u:number,d:number):Point=>[x(u)*d,1.404+y(u)*d*1.53];
    const r=i%2===0?.681:.531;
    if(index===0||index===1) {
      poly(i%3===0?alt:main,[p(a-.19,.258),p(a-.092,.557),p(a,r),p(a+.111,.55),p(a+.18,.26)],.035);
      poly(i%3===0?detail:bright,[p(a-.094,.43),p(a,.64),p(a+.08,.43)],.04);
    }
  }
  if(index===2) {
    for(let j=-2;j<=2;j++) {
      const x=.228*j;
      for(let i=0;i<8;i++) {
        const h=.484+i*.227+.073*Math.sin(3*j+i);
        if(h>2.33-Math.abs(j)*.051) continue;
        const sign=(i+j)%2===0?1:-1;
        poly(i%3===0?alt:i%4===0?detail:'jade',
          [[x-.017,h-.118],[x+.119*sign,h-.004],[x+.097*sign,h+.109],[x-.044*sign,h+.029]],.035+i*.0009);
        stroke('jade',[[x,h-.13],[x+.097*sign,h+.104]],.012,.047);
      }
    }
  }
  if(index===3) {
    for(const sign of [-1,1]){
      for(let j=0;j<4;j++){
        const x=.6-j*.136;
        stroke(j%2?alt:main,[[x*sign,.34],[x*sign,1.84],[0,2.47-j*.147],[-x*sign*.21,2.18-j*.147]],.045,.04+j*.001);
        poly(j%2?'pink':'yellow',[[x*sign,1.811],[x*sign*.78,1.905],[x*sign,2.09],[sign*(x+.044),1.967]],.046);
      }
    }
    stroke(alt,[[-.63,.651],[.63,.651]],.029,.046);
  }
  if(index===4) {
    for(const y of [.351,2.456]) {
      const k=y>1?-1:1;
      for(const sign of [-1,1]){
        const pts:Point[]=Array.from({length:29},(_,j)=>{
          const t=j*.201;
          return [sign*(.272+.167*Math.cos(t)*(1-j*.023)),y+k*(.27+.154*Math.sin(t)*(1-j*.022))];
        });
        stroke('yellow',[[0,y],...pts,[sign*.472,y+k*.413],[sign*.609,y+k*.432]],.025,.044);
        poly('yellow',[[0,y],[sign*.076,y+k*.134],[0,y+k*.361],[sign*.023,y+k*.148]],.046);
      }
      stroke('blue',[[0,y+.005*k],[0,y+.508*k]],.013,.05);
    }
  }
  // The pane grid lies just behind the enamel characters. End the vertical
  // dividers on the arch itself, including the two off-axis pairs.
  for(let i=-4;i<=4;i++) {
    const x=i*.145;
    stroke(index===2?'silver':'gold',[[x,sill+.044],[x,spring+Math.sqrt(.674**2-x*x)]],.006,.051);
  }
  for(let i=0;i<9;i++){
    const y=.44+i*.218,w=y<=spring?.657:Math.sqrt(.657**2-(y-spring)**2);
    stroke('gold',[[-w,y],[w,y]],.006,.053);
  }
  for(const [i,r] of [.657,.693,.73].entries()){
    stroke(i===0?alt:'gold',rim(r,sill+.014),i===1?.014:.026,.055+.003*i);
  }
  for (const [j,line] of lettering[index].entries()) {
    const pts:Point[]=[];
    for(let i=0;i<line.length;i+=2)pts.push([(line[i]-.5)*1.034,1.898-line[i+1]*1.064]);
    stroke('ink',pts,.122,.064+j*.00068);
    stroke('milk',pts,.081,.073+j*.00076);
  }
}

export function stainedWindows(k:Gallery) {
  const {g,m,q}=k;
  const middle=(stations.second+stations.third)*.5;
  const facade=exhibit(middle,-1,.12);
  const section=new THREE.Shape();
  section.moveTo(-5.67,.025);section.lineTo(5.67,.025);
  section.lineTo(5.67,3.307);section.lineTo(-5.67,3.307);section.closePath();
  for(let i=-2;i<=2;i++){
    const x=i*spacing;
    const p=new THREE.Path();
    p.moveTo(x-radius,sill);p.lineTo(x-radius,spring);
    p.absarc(x,spring,radius,Math.PI,0,true);p.lineTo(x+radius,sill);p.closePath();
    section.holes.push(p);
  }
  // Full-depth openings carry their own side reveals and a deep bronze sill.
  onFace(g,facade,new THREE.ExtrudeGeometry(section,{depth:.302,steps:1,curveSegments:12,bevelEnabled:false}).translate(0,0,.085),m.mortar);
  panel(g,facade,[11.45,.121,.43],[0,.069,.224],m.ink);
  panel(g,facade,[11.418,.086,.413],[0,3.344,.228],m.silver);
  q.light.strut(facade(-5.634,3.302,.435),facade(5.634,3.302,.435),.031);
  for(let i=-2;i<=2;i++) {
    const x=i*spacing;
    const f:Face=(u,y,d)=>facade(u+x,y,d);
    artGlass(k,f,i+2);
    panel(g,f,[1.469,.038,.371],[0,sill,.226],m.gold);
    // Individual radial headers alternate in colour, over a narrow dark joint.
    for(let j=0;j<24;j++) {
      const point=(u:number,r:number,d:number)=>f(r*Math.cos(u),spring+r*Math.sin(u),d);
      const a=j*Math.PI/24+.004,b=(j+1)*Math.PI/24-.004;
      const r=radius+.014;
      const d=.402+(j%3)*.002;
      const mat=j%4===0?q.ink:q.mortar;
      mat.quad(point(a,r,d),point(a,r+.297,d),point(b,r+.297,d),point(b,r,d));
      mat.quad(point(a,r,d),point(b,r,d),point(b,r,.377),point(a,r,.377));
    }
    for(const side of [-1,1]) {
      const w=side*radius;
      for(let j=0;j<18;j++){
        const y=sill+.047+j*.091;
        q.ink.strut(f(w,y,.393),f(w+side*.308,y,.393),.007);
        if(j%2===0)q.ink.strut(f(w+side*.161,y,.393),f(w+side*.161,y+.091,.393),.006);
      }
    }
  }
  for (const side of [-1,1]) panel(g,facade,[.109,3.193,.42],[side*5.698,1.715,.219],m.ink);
}
