import { localFace } from './space-shanghai-block';
import { across, at, climb, eastEnd, pair, row, side, type Hall } from './space-shanghai-bund-china-hall-kit';

const low=-climb, mouth=4.214, start=9.86, stride=.318;
const step=(i:number)=>start+i*stride+(i>=8 ? .473 : 0);
const rise=(i:number)=>low+climb*i/20;

// The photographs show a bronze revolving door behind the central bay.
// Keep it parked and give each side a full, unobstructed bypass leaf.
function turnstile(k:Hall) {
  const {box,panel,sheet,quad,round,m}=k;
  const d=5.112,r=1.017,height=2.76;
  const ring=(a:number,h:number,R:number)=>at(R*Math.sin(a),low+h,d-R*Math.cos(a));
  round(0,low+.007,d,r+.058,.014,m.nero,r+.058,40);
  round(0,low+.017,d,r,.007,m.pearl,r,40);
  round(0,low+height+.113,d,r+.045,.246,m.iron,r+.045,36);
  round(0,low+height-.015,d,r+.057,.044,m.copper,r+.057,36);
  round(0,low+height-.047,d,r-.065,.024,m.lamp,r-.065,32);
  round(0,low+height*.5,d,.063,height,m.iron,.063,10);
  for(const s of pair){
    const a=s<0?Math.PI:0;
    const start=a+.549,end=a+Math.PI-.549;
    for(const j of row(12)){
      const p=start+(end-start)*j/12,q=start+(end-start)*(j+1)/12;
      for(const [h0,h1,R,mat] of [
        [0,.19,r+.018,m.nero],[.19,2.57,r,m.oak],[2.57,height,r+.018,m.copper],
      ] as const) {
        quad(mat,ring(p,h0,R),ring(q,h0,R),ring(q,h1,R),ring(p,h1,R));
      }
      quad(m.timber,ring(q,0,r-.048),ring(p,0,r-.048),ring(p,height,r-.048),ring(q,height,r-.048));
    }
    for(const p of [start,end])round(r*Math.sin(p),low+height/2,d-r*Math.cos(p),.041,height,m.copper,.041,8);
    // The original granite jambs and overhead rail stay in bankChina.
    const u=1.559*s,hinge=side(2.058*s),x=-4.758*s;
    for(const q of pair)panel(hinge,x+q*.471,low+1.378,0,.073,2.726,.09,m.iron);
    for(const [y,h] of [[.129,.224],[2.666,.156]])panel(hinge,x,low+y,0,.883,h,.079,m.copper);
    sheet(hinge,x,low+1.411,0,.871,2.34,m.clear);
    panel(hinge,x,low+1.365,.003,.896,.071,.019,m.paper);
    for(const t of pair){
      const xx=x-.321*s;
      panel(hinge,xx,low+1.123,t*.115,.032,.57,.033,m.gold);
      for(const y of [.878,1.372])panel(hinge,xx,low+y,t*.063,.033,.039,.109,m.gold);
    }
    for(const y of [.272,1.541,2.543]){
      round(2.076*s,low+y,4.236,.034,.177,m.copper,.034,8);
      round(2.541*s,low+y,1.43,.045,.193,m.copper,.045,8);
    }
    box(u,low+3.056,4.14,1.069,.479,.093,m.oak);
    for(const n of row(7))box(u+(n-3)*.137,low+3.069,4.076,.023,.337,.045,m.copper);
    for(const t of pair)box(u,low+3.06+t*.174,4.076,1.023,.027,.043,m.copper);
  }
  for(const j of row(3)){
    const phi=j*Math.PI*2/3+.144;
    const leaf=localFace(0,-d,Math.PI/2-phi);
    const center=.502;
    sheet(leaf,center,low+1.41,0,.821,2.291,m.clear);
    for(const u of [.077,.924])panel(leaf,u,low+1.36,0,.055,2.651,.039,m.iron);
    for(const [y,h] of [[.153,.241],[2.617,.138],[1.468,.077]])
      panel(leaf,center,low+y,0,.801,h,.035,y===1.468?m.paper:m.copper);
    for(const y of [.78,.856,.958])panel(leaf,center,low+y,.057,.771,.018,.021,m.gold);
    for(const dx of [.315,.491,.644])panel(leaf,dx,low+.606,.031,.019,.705,.018,m.gold);
  }
  box(0,low+3.056,4.138,1.068,.478,.085,m.iron);
  for(const s of pair)box(0,low+3.056+s*.177,4.081,1.02,.022,.036,m.gold);
  k.label(across(4.074),'中国银行',0,low+3.062,.018,.788,.198,m.copper);
}

function entranceWalls(k:Hall) {
  const {m,box,sheet,panel,deck}=k;
  const far=11.735;
  deck(-4.67,4.67,mouth,start,low,m.pearl,false,.779);
  const front=across(mouth,true);
  sheet(front,0,low+3.694,0,9.36,.748,m.chalk);
  sheet(front,0,low+4.023,.008,9.36,.088,m.nero);
  for(const s of pair){
    const f=side(s*4.67);
    sheet(f,-s*(mouth+far)/2,low+2.033,0,far-mouth,4.066,m.chalk);
    for(const [y,h,w,mat] of [[.102,.207,.103,m.nero],[2.72,.073,.123,m.pearl],
      [2.811,.042,.086,m.smoke],[3.942,.173,.177,m.pearl]] as const)
      panel(f,-s*(mouth+far)/2,low+y,w/2,far-mouth,h,w,mat,false);
    for(const [l,r] of [[.533,1.026],[2.092,4.68]]){
      const u=-s*(l+r)/2;
      sheet(front,u,low+1.66,0,r-l,3.32,m.chalk);
      panel(front,u,low+.103,.062,r-l,.206,.125,m.nero,false);
    }
    const u=s*3.137;
    box(u,low+1.621,mouth+.053,1.21,2.79,.131,m.iron);
    box(u,low+1.763,mouth+.14,1.045,2.283,.062,m.oak);
    for(const v of pair){
      box(u+.253*v,low+1.79,mouth+.18,.441,1.872,.024,m.smoke);
      box(u+.253*v,low+1.707,mouth+.197,.412,1.579,.026,m.black);
    }
    // Paired black borders continue across the marble wind lobby.
    for(const x of [3.712,3.939])deck(x*s-.043,x*s+.043,mouth+.257,start,low+.004,m.nero);
    if(s===1) for(const d of [6.56,9.358])deck(-3.649,3.649,d-.06,d+.06,low+.004,m.nero);
    const left=s<0?-4.68:3.18;
    deck(left,left+1.5,start,far,low,m.pearl);
    const x=s*3.915;
    box(x,low+1.404,far,1.549,2.822,.163,m.chalk);
    box(x,low+1.272,far-.135,1.31,2.543,.118,m.nero);
    box(x,low+2.373,far-.221,1.208,.117,.065,m.iron);
    for(const t of pair){
      box(x+.29*t,low+1.156,far-.201,.566,2.311,.062,m.satin);
      box(x+.594*t,low+1.151,far-.229,.039,2.302,.089,m.iron);
    }
    box(x,low+2.377,far-.267,.184,.083,.02,m.ink);
    k.disk(across(far-.28),x,low+2.377,.004,.023,m.lamp,8);
    box(x,low+3.42,far,1.533,1.282,.159,m.chalk);
    box(x,low+2.928,(far+start)/2,1.528,.226,far-start,m.chalk);
    // A deep portal compresses the threshold before the rise of the stair.
    box(x,low+3.48,start+.123,1.552,1.128,.277,m.chalk);
    box(x,low+2.91,start+.066,1.575,.124,.295,m.pearl);
  }
  deck(-4.68,4.68,mouth,8.705,low+4.066,m.ivory,true);
  deck(-4.68,-3.17,8.705,start,low+4.066,m.ivory,true);
  deck(3.17,4.68,8.705,start,low+4.066,m.ivory,true);
  sheet(across(8.705,true),0,2.4385,0,6.39,2.785,m.chalk);
  for(const x of [-3.546,-1.673,0,1.673,3.546]){
    box(x,low+4.021,7.481,.252,.082,.259,m.copper);
    box(x,low+3.969,7.481,.202,.032,.208,m.lamp);
  }
}

function stairs(k:Hall) {
  const {m,box,deck,quad,beam,sheet}=k;
  const width=5.96;
  for(const i of row(20)){
    const a=step(i),b=step(i+1),y=rise(i+1);
    sheet(across(a),0,y-.0755,0,width,.151,m.chalk);
    deck(-width/2,width/2,a,b,y,m.pearl,false,i===7 ? .73 : 1.45);
    box(0,y-.02,a-.006,width+.002,.033,.026,m.pearl);
    for(const t of [.041,.057])deck(-width/2+.041,width/2-.041,a+t,a+t+.007,y+.002,m.smoke);
  }
  deck(-3.199,3.199,step(20),19.688,0,m.pearl,false,.71);
  for(const s of pair){
    // Rail caps follow the pitch of each flight. At the wide tread they
    // continue horizontally, then turn back into the upper cheek.
    const x=3.087*s, f=side(x);
    const points=[[start-.23,low+.868],[start,low+.956],[step(7),rise(8)+.928],
      [step(8)-.131,rise(8)+.943],[step(19),.956],[step(20)+.192,.957]];
    for(let j=1;j<points.length;j++){
      const [a,t]=points[j-1],[b,h]=points[j];
      const u=x-s*.114,v=x+s*.121;
      for(const w of [u,v]){
        const p=at(w,low,a),q=at(w,low,b),r=at(w,h,b),o=at(w,t,a);
        if((w===u)===(s===1))quad(m.chalk,o,r,q,p);
        else quad(m.chalk,p,q,r,o);
      }
      const l=Math.min(u,v),r=Math.max(u,v);
      quad(m.pearl,at(l,t,a),at(r,t,a),at(r,h,b),at(l,h,b));
      for(const [rise,w,mat] of [[.019,.075,m.pearl],[.062,.055,m.chalk],[-.143,.019,m.smoke]] as const){
        const offset=rise<0?x-s*.12:x;
        beam(at(offset,t+rise,a),at(offset,h+rise,b),rise<0 ? .018 : .243,mat,w);
      }
    }
    box(x,low+.446,start-.24,.264,.899,.157,m.chalk);
    box(x,low+.109,start-.237,.27,.212,.193,m.nero);
    box(x,low+.887,start-.231,.268,.069,.194,m.pearl);
    box(x,.459,step(20)+.196,.251,.931,.117,m.chalk);
    // Continue the stair cheek down to the lift lobby soffit. The short
    // return closes the slot over the lintel when seen from below.
    const soffit=low+2.815;
    panelWall(k,s,x,soffit);
    for(const [h,w,v,mat] of [[1.636,.057,.055,m.smoke],[1.719,.089,.126,m.pearl],[3.693,.142,.205,m.pearl]] as const)
      k.panel(f,-s*14.196,h,-.102+v/2,10.997,w,v,mat,false);
    // Pilaster and flared bronze capital on either side of the landing.
    box(2.984*s,1.858,17.806,.394,3.744,.874,m.chalk);
    box(2.974*s,.134,17.806,.415,.268,.917,m.nero);
    for(const [y,w,h,d,mat] of [[3.473,.441,.157,.89,m.iron],[3.601,.477,.082,.96,m.copper],
      [3.668,.559,.083,1.013,m.iron],[3.758,.581,.095,1.018,m.chalk]] as const)
      box((3.207-w/2)*s,y,17.806,w,h,d,mat);
    for(const [d,y] of [[12.63,1.036],[16.046,2.59]])wallLight(k,s,d,y);
  }
  // The right-angled luminous coves are visible from the outer threshold.
  for(const [a,b] of [[8.705,12.082],[12.082,15.905],[15.905,19.688]]){
    const d=(a+b)/2;
    deck(-3.203,3.203,a,b,3.831,m.ivory,true);
    for(const s of pair){
      box(s*2.939,3.716,d,.509,.208,b-a-.004,m.chalk);
      box(s*2.663,3.784,d,.169,.041,b-a-.024,m.wick);
      box(0,3.73,d+s*((b-a)/2-.126),5.384,.192,.244,m.ivory);
      box(0,3.772,d+s*((b-a)/2-.308),5.326,.057,.138,m.wick);
    }
  }
}

function panelWall(k:Hall,s:number,x:number,soffit:number) {
  const f=side(x);
  const h=3.831-soffit;
  k.panel(f,-s*14.196,soffit+h/2,-.113,10.997,h,.022,k.m.chalk);
  k.sheet(f,-s*15.714,(low+soffit)/2,-.102,7.958,soffit-low,k.m.chalk);
}

// Bronze wall lights recur in descriptions of the restored entrance.
// Mount the opal sleeves outside the clear width of the stair.
function wallLight(k:Hall,s:number,d:number,y:number) {
  const f=side(3.183*s),u=-s*d;
  const {m,round,panel}=k;
  panel(f,u,y,.016,.193,.498,.047,m.iron);
  panel(f,u,y-.192,.11,.047,.064,.211,m.copper);
  const X=s*2.96;
  round(X,y-.215,d,.043,.072,m.iron,.121,8);
  round(X,y-.167,d,.117,.034,m.copper,.111,8);
  round(X,y+.062,d,.093,.423,m.lamp,.121,8);
  round(X,y+.276,d,.133,.023,m.copper,.133,8);
  for(const j of row(4)){
    const theta=Math.PI*(j+.5)/2;
    const rod=(h:number,r:number)=>at(X+Math.cos(theta)*r,y+h,d+Math.sin(theta)*r);
    k.beam(rod(-.162,.094),rod(.274,.125),.013,m.iron);
  }
}

function galleryLink(k:Hall) {
  const {m,box,deck,round}=k;
  deck(-2.83,2.83,19.688,eastEnd,0,m.pearl,false,.705);
  deck(-2.834,2.834,19.688,eastEnd,3.806,m.ivory,true);
  for(const s of pair){
    const x=s*2.752;
    box(x,1.914,21.926,.16,3.843,4.535,m.chalk);
    box(s*2.649,.124,21.936,.055,.239,4.493,m.nero);
    box(s*2.638,3.739,21.944,.09,.172,4.446,m.chalk);
    box(s*2.515,.002,21.933,.065,.004,4.487,m.nero);
    box(s*2.894,1.902,19.619,.671,3.813,.155,m.chalk);
    // Bronze sidelights of the glazed door at the top of the stair.
    for(const u of [1.542,2.493])box(s*u,1.716,19.625,.087,3.432,.114,m.iron);
    k.sheet(across(19.628),s*2.018,1.513,.004,.863,2.833,m.clear);
    for(const y of [.086,2.971,3.391])box(s*2.019,y,19.623,.907,.093,.081,m.copper);
    k.sheet(across(19.625),s*2.017,3.184,0,.873,.339,m.clear);
    const d=20.387;
    for(const j of pair)box(s*1.536,1.441,d+j*.705,.087,2.875,.071,m.iron);
    for(const [y,h] of [[.113,.215],[2.804,.142]])box(s*1.536,y,d,.081,h,1.365,m.copper);
    k.sheet(side(s*1.536),-s*d,1.475,0,1.34,2.511,m.clear);
    box(s*1.406,1.163,d+.516,.033,.545,.031,m.gold);
    for(const y of [.923,1.404])box(s*1.469,y,d+.516,.126,.033,.035,m.gold);
  }
  box(0,3.421,19.627,5.231,.127,.132,m.iron);
  box(0,3.637,19.64,5.234,.344,.162,m.chalk);
  k.sheet(across(19.631),0,3.121,0,3.006,.455,m.clear);
  box(0,2.894,19.627,3.046,.079,.127,m.copper);
  for(const d of [21.289,23.17]){
    round(0,3.776,d,.242,.055,m.copper);
    round(0,3.742,d,.195,.038,m.lamp);
  }
}

export function entrance(k:Hall) {
  turnstile(k);
  entranceWalls(k);
  stairs(k);
  galleryLink(k);
}
