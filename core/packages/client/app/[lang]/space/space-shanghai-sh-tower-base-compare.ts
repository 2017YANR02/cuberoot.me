import type { Face } from './space-shanghai-block';
import { exhibit, legend, plate, type Finish, type Gallery } from './space-shanghai-sh-tower-base-kit';
import { profile } from './space-shanghai-sh-tower-base-city';

// A possible still for the international comparison. The silhouettes are
// line drawings on the curved display. Heights use CTBUH's 2024 handbook,
// measured to the architectural top and sampled at one common scale.
type Outline = [height:number, left:number, right:number][];
const symmetric=(pairs:[number,number][]):Outline=>pairs.map(([y,r])=>[y,-r,r]);
const citic=symmetric([[0,39],[108,32],[232,27],[361,27],[456,31],[527.7,35]]);
const tianjin=symmetric([[0,44],[74,38],[89,39],[161,36],[291,32],[325,31],[368,30],[426,28],[481,23],[506,20],[530,11]]);
const guangzhou:Outline=[[0,-42,42],[222,-42,42],[235,-34,42],[338,-34,42],[354,-34,35],[445,-34,35],
  [464,-28,35],[506,-28,35],[530,-28,20]];
const oneWorld=symmetric([[0,32],[58,32],[204,41],[417,23],[417,14],[435,14],[435,1.65],[541.3,1.1]]);
const lotte=symmetric([[0,43],[126,37],[286,31],[437,24],[505,18],[554.5,12]]);
const pingAn=symmetric([[0,46],[66,39],[483,31],[520,29],[587,6],[599.1,3]]);
const clock=symmetric([[0,82],[103,82],[103,65],[149,65],[149,52],[267,52],[278,43],[333,43],[347,32],
  [372,32],[372,37],[438,37],[438,32],[449,32],[478,19],[478,14],[509,11],[554,5],[585,3],[601,1.8]]);
const merdeka:Outline=[[0,-39,39],[180,-34,39],[426,-33,27],[503,-35,27],[536,-33,4],[556,-32,-29],[678.9,-32,-30.8]];
const khalifa:Outline=[[0,-60,53],[131,-60,53],[131,-47,53],[192,-47,53],[192,-47,38],[287,-47,38],[287,-32,38],
  [352,-32,38],[352,-32,29],[402,-32,29],[402,-24,29],[481,-24,29],[481,-24,20],[535,-24,20],[535,-17,20],
  [585,-17,20],[585,-17,11],[632,-17,11],[632,-9,11],[680,-9,11],[680,-8,4],[725,-8,4],[725,-3,3],[828,-1,1]];

function silhouette(k:Gallery, f:Face, u:number, outline:Outline, ink:Finish) {
  const {q}=k;
  const p=(x:number,y:number,d=.166)=>f(u+x*.00268,.563+y*.00268,d);
  for(let i=1;i<outline.length;i++){
    const [a,l,r]=outline[i-1], [b,c,e]=outline[i];
    if(a===b)continue;
    q[ink].quad(p(l,a),p(r,a),p(e,b),p(c,b));
    if(r-l>24&&e-c>24) {
      const at=l+(r-l)*.27,to=c+(e-c)*.27;
      q.silver.quad(p(at,a,.172),p(at+3,a,.172),p(to+3,b,.172),p(to,b,.172));
    }
  }
  if(outline===clock) {
    const t=(n:number,r:number,d=.176)=>p(Math.cos(n*Math.PI/10)*r,405+Math.sin(n*Math.PI/10)*r,d);
    for(let j=0;j<20;j++)q.light.triangle(p(0,405,.176),t(j,22),t(j+1,22));
    q.ink.strut(p(0,405,.181),t(5,17,.181),.007);
    q.ink.strut(p(0,405,.181),t(1,12,.181),.008);
  }
  if(outline===merdeka){
    q.silver.triangle(p(-33,426,.181),p(27,503,.181),p(-32,556,.181));
    q.silver.triangle(p(-33,416,.181),p(26,315,.181),p(-33,194,.181));
  }
  if(outline===oneWorld){
    q.silver.triangle(p(-31,59,.18),p(41,204,.18),p(-23,417,.18));
  }
}

export function towerComparison(k:Gallery) {
  const {q}=k;
  const f=exhibit(86.146,1,.142);
  const tones:Finish[]=['blue','milk','alabaster','pink','yellow'];
  const drawings=[citic,tianjin,guangzhou,oneWorld,lotte,pingAn,clock,null,merdeka,khalifa];
  for(const [i,drawing] of drawings.entries()){
    const x=(i-4.5)*.783;
    plate(q.ink,f,x-.392,.056,x+.392,3.482,.033);
    plate(q[tones[Math.floor(i*.5)]],f,x-.39,.463,x+.39,2.943,.092);
    plate(q.white,f,x-.39,2.966,x+.39,3.435,.083);
    const h=drawing?drawing[drawing.length-1][0]:632;
    legend(k,f,h+' m',x,3.194,.123,h%1?.486:.353,.105,'ink');
    if(drawing)silhouette(k,f,x,drawing,'felt');
    else profile(k,f,'tower',x,.563,h*.00268,.166,'indigo');
    for(let j=1;j<=8;j++) {
      const y=.563+j*.268;
      plate(q.ink,f,x-.354,y,x-.306,y+.006,.124);
    }
  }
}
