import { localFace, type Face } from './space-shanghai-block';
import signs from './space-shanghai-inscriptions.json';
import { east, fill, grid, sheet, strip, west, type Hall } from './space-shanghai-west-art-centre-kit';

// Sliding leaves are parked over the fixed side lights. No glass, lower rail
// or wall is generated in the central opening below the door head.
function portal(p:Hall,at:Face,l:number,r:number,top:number,d:number,low=false) {
  const mid=(l+r)/2, half=(r-l)*.238, head=low?2.515:3.135;
  for(const s of [-1,1]){
    const edge=mid+half*s, limit=s<0?l:r;
    const a=Math.min(edge,limit),b=Math.max(edge,limit);
    grid(p,at,a,b,.046,head,1,1,d);
    fill(p.steel,limit-.092,limit+.092,-.032,top,d-.152,d+.121,at);
    const u=edge-s*.027, end=edge+s*(half-.08);
    sheet(p.pane,at,Math.min(u,end),Math.max(u,end),.041,head-.079,d-.131);
    for(const x of [u,end])fill(p.rail,x-.027,x+.027,.031,head-.041,d-.166,d-.083,at);
    fill(p.steel,a+.025,b-.025,.021,.154,d-.171,d-.074,at);
    for(const sign of [-1,1]){
      const v=d-.133, x=edge+s*.131;
      p.rail.chain([at(x,.682,v),at(x,.682,v+sign*.094),at(x,1.46,v+sign*.094),at(x,1.46,v)],.036,6);
    }
    for(const y of [.917,1.045])fill(p.underside,a+.019,b-.019,y,y+.042,d+.004,d+.017,at);
  }
  grid(p,at,l+.01,r-.01,head+.144,top,low?2:4,1,d);
  fill(p.shadow,l-.051,r+.051,head-.056,head+.194,d-.221,d+.124,at);
  fill(p.rail,l+.014,r-.014,head+.125,head+.165,d+.086,d+.168,at);
  fill(p.shadow,mid-.231,mid+.231,head-.116,head+.025,d+.098,d+.205,at);
  fill(p.exit,mid-.207,mid+.207,head+.006,head+.141,d-.239,d-.202,at);
  fill(p.rail,l+.039,r-.039,-.019,.012,d-.159,d+.136,at);
}

function westWall(p:Hall) {
  // The west side of the 30 m shed faces the metro. Steel diamonds carry
  // the end bracing removed when the original workshop was shortened.
  const l=-2.708,r=26.708,b=.154,t=12.899,dx=(r-l)/10,h=(t-b)/6;
  const start=l+4*dx, end=l+6*dx, header=b+2*h;
  for(let j=0;j<6;j++)for(let i=0;i<10;i++){
    if(j<2&&(i===4||i===5))continue;
    const y=b+j*h;
    const u=l+i*dx;
    for(const v of [0,1]){
      const a=u+dx*(j%2?v:.5), c=u+dx*(j%2?.5:v);
      for(const d of [.119,.357]){
        p.steel.strut(west(a,y,d),west(c,y+h,d),.051,4,.193);
      }
      p.steel.strut(west(a,y,.238),west(c,y+h,.238),.213,4,.051);
      p.rail.strut(west(a,y,.389),west(c,y+h,.389),.022,4,.151);
    }
  }
  for(let row=0;row<=6;row++){
    for(let col=row%2?0:.5;col<=10;col++){
      if(row<2&&col>4&&col<6)continue;
      const u=l+col*dx, y=b+row*h;
      fill(p.steel,u-.123,u+.123,y-.142,y+.142,.072,.412,west);
      for(const delta of [-.077,.077]){
        fill(p.rail,u+delta-.022,u+delta+.022,y-.022,y+.022,.404,.437,west);
      }
    }
  }
  grid(p,west,l,start,b,header-.019,8,2,-.088);
  grid(p,west,end,r,b,header-.019,8,2,-.088);
  grid(p,west,l,r,header+.018,t,20,4,-.088);
  fill(p.curb,l,start+.017,-.041,b+.017,-.193,.402,west);
  fill(p.curb,end-.017,r,-.041,b+.017,-.193,.402,west);
  for(const u of [l,start,end,r]){
    const top=u===start||u===end?header:t;
    fill(p.steel,u-.125,u+.125,.012,top,-.197,.451,west);
  }
  fill(p.steel,start-.126,end+.126,header-.204,header+.162,-.256,.528,west);
  fill(p.roof,start-.266,end+.266,header-.163,header-.017,.472,1.129,west);
  portal(p,west,start+.106,end-.106,header-.162,-.028);
  strip(p,west,12,header-.271,.809,4.71,true);
  fill(p.steel,l-.083,r+.083,t-.043,13.081,-.161,.387,west);

  // The opposite half retains its solid end wall and upper factory lights.
  fill(p.wall,-26.936,-3.107,0,8.217,-.241,.079,west);
  fill(p.curb,-26.873,-3.181,-.031,.473,-.275,.108,west);
  fill(p.wall,-26.937,-3.106,11.578,13.051,-.27,.076,west);
  for(let i=0;i<4;i++){
    const u=-27+6*i;
    grid(p,west,u+.174,u+5.826,8.195,11.61,6,3,-.088,true);
    if(i)fill(p.frame,u-.174,u+.174,.108,12.951,-.306,.122,west);
  }
  for(const y of [8.166,11.63,12.935])fill(p.frame,-26.91,-3.16,y-.12,y+.123,-.323,.138,west);
}

// Recast seismic piers and ring beams frame the 24 m river window. The
// southern part of this gable is left solid behind the glass café.
function eastWall(p:Hall) {
  for(let i=0;i<4;i++){
    const u=3+6*i;
    grid(p,east,u+.181,u+5.819,.193,12.872,4,6,-.104);
    if(i)fill(p.frame,u-.191,u+.191,.017,13.063,-.402,.216,east);
  }
  fill(p.curb,3.093,26.903,-.031,.223,-.237,.176,east);
  for(const y of [4.365,8.649,12.908]){
    fill(p.frame,3.034,26.966,y-.181,y+.176,-.379,.248,east);
    fill(p.rail,3.079,26.921,y+.145,y+.191,-.163,.288,east);
  }
  fill(p.wall,-26.921,-5.344,-.026,4.352,-.249,.077,east);
  fill(p.wall,.644,3.012,-.018,4.372,-.267,.082,east);
  fill(p.wall,-26.93,3.054,4.279,5.066,-.271,.072,east);
  fill(p.wall,-26.93,3.054,7.371,8.134,-.271,.072,east);
  fill(p.wall,-26.934,3.068,11.588,13.071,-.271,.075,east);
  fill(p.curb,-26.876,-5.292,-.039,.431,-.281,.129,east);
  for(let i=0;i<5;i++){
    const u=-27+6*i;
    grid(p,east,u+.163,u+5.837,5.058,7.39,6,2,-.075,true);
    grid(p,east,u+.163,u+5.837,8.112,11.613,6,3,-.077,true);
    if(i)fill(p.frame,u-.173,u+.173,4.309,12.977,-.315,.133,east);
  }
  for(const y of [8.105,11.627,12.943])fill(p.frame,-26.93,3.041,y-.109,y+.142,-.308,.139,east);
  portal(p,east,-5.375,.675,4.267,.012);
}

function eastPorch(p:Hall) {
  fill(p.apron,60.181,66.884,-.71,-.009,-27.072,27.072);
  fill(p.roof,59.912,66.805,4.308,4.472,-26.912,26.912);
  fill(p.underside,60.041,66.788,4.192,4.321,-26.896,26.896);
  fill(p.shadow,66.748,66.837,4.087,4.548,-26.956,26.956);
  fill(p.rail,66.829,66.892,4.422,4.56,-26.969,26.969);
  fill(p.steel,66.114,66.413,4.006,4.238,-26.858,26.858);
  for(const h of [4.714,5.816])fill(p.steel,66.122,66.216,h-.029,h+.029,-8.741,10.956);
  for(let i=0;i<=8;i++){
    const d=-8.689+2.448*i;
    fill(p.shadow,66.042,66.145,4.417,5.847,d-.047,d+.047);
    p.rail.strut([65.233,4.463,d],[66.114,5.73,d],.04);
  }
  p.words();
  for(let i=0;i<=9;i++){
    const z=-26.771+i*5.949;
    if(i!==5){
      fill(p.steel,66.08,66.324,-.021,4.088,z-.097,z+.097);
      fill(p.rail,66.037,66.367,-.038,.104,z-.152,z+.152);
    }
    fill(p.steel,60.016,66.576,4.034,4.214,z-.109,z+.109);
    if(i<9)strip(p,east,-z-2.974,4.092,4.061,3.401,true);
  }
  // Two separate door lines form an accessible draught lobby.
  portal(p,east,-5.38,.68,4.046,6.293);
  const vestibule=localFace(63.182,-.687,Math.PI);
  grid(p,vestibule,-3.092,3.04,-.011,4.167,4,2,0);
  grid(p,east,.709,2.926,.035,4.023,2,2,6.286);
  grid(p,east,-6.013,-5.417,.044,4.014,1,2,6.286);
  grid(p,localFace(63.2,5.405,0),-3.073,3.082,-.009,4.165,4,2,0);
  for(let i=0;i<15;i++){
    const x=60.57+.368*i;
    fill(p.shadow,x-.115,x+.121,-.015,.011,-.451,5.114);
    fill(p.steel,x-.013,x+.013,.006,.017,-.415,5.078);
  }
  // Small entrance identifier on the outside of the porch. Use the
  // site's existing inscription and embedded font, no sign texture.
  fill(p.shadow,66.272,66.557,.084,3.801,-2.876,-1.063);
  fill(p.rail,66.196,66.608,-.012,.159,-2.936,-1.003);
  p.letters(east,'A',1.967,2.522,6.574,1.199,1.178,p.underside);
  p.letters(east,signs.westBundCentre,1.967,1.386,6.574,1.527,.204,p.underside);
  strip(p,east,1.969,3.782,6.503,1.828,true);

  // The café terminates the glazed eastern arm. The entrance is from
  // the forecourt under the same canopy, independent of the fair gates.
  grid(p,east,-26.632,-10.181,-.005,4.029,11,2,6.287);
  portal(p,east,-10.138,-6.047,4.025,6.283,true);
  for(const z of [6.016,26.677])grid(p,localFace(63.217,z,0),-3.098,3.057,-.011,4.139,4,2,0);
  fill(p.curb,66.047,66.404,-.021,.164,10.143,26.628);
}

function southPorch(p:Hall) {
  const at=localFace(-6,23.226,0);
  portal(p,at,-5.701,-.256,4.126,.017);
  grid(p,at,.173,5.737,.052,4.137,4,2,.012);
  for(const u of [-5.851,5.851])fill(p.wall,u-.137,u+.137,-.014,4.309,-.183,3.763,at);
  fill(p.frame,-.227,.227,.018,4.268,-.181,.195,at);
  fill(p.steel,-5.996,5.996,4.089,4.364,-.201,3.793,at);
  for(let i=0;i<=8;i++){
    const u=-5.919+i*1.477;
    fill(p.rail,u-.047,u+.047,3.959,4.113,-.119,3.81,at);
  }
  for(const u of [-3.706,2.213]){
    strip(p,at,u,3.975,1.831,1.207,true);
  }
  fill(p.shadow,-5.954,5.954,3.928,4.514,3.726,3.865,at);
}

// Keep these small paved thresholds inside the setbacks to the two roads.
// At the edge of each landing the joint falls under a flush slot drain.
function approach(p:Hall) {
  const arrivals:[Face,number,number,number,number][]=[
    [east,-27.024,27.024,6.862,15.172],
    [west,-4.655,27.068,.181,7.621],
    [localFace(-6,27,0),-6.081,6.081,.083,4.632],
  ];
  for(const [face,l,r,inner,outer] of arrivals){
    const plane:Face=(u,y,d=0)=>face(u,y-.018-(d-inner)*.009,d);
    fill(p.apron,l,r,-.683,0,inner,outer,plane);
    fill(p.curb,l+.044,r-.044,-.04,.003,outer-.287,outer-.008,plane);
    fill(p.shadow,l+.06,r-.06,-.014,.006,outer-.228,outer-.069,plane);
    for(let i=0;i<3;i++){
      const d=outer-.212+i*.058;
      fill(p.rail,l+.064,r-.064,-.005,.012,d,d+.016,plane);
    }
  }
  for(const z of [-21.35,-15.43,-9.49,-3.52,8.53,14.43,20.38]){
    fill(p.steel,74.079,74.298,-.123,.636,z-.092,z+.092);
    fill(p.rail,74.044,74.334,.599,.689,z-.121,z+.121);
    fill(p.honey,74.077,74.131,.369,.563,z-.068,z+.068);
  }
  // Two short benches beneath the glass gable, out of the arrival path.
  for(const z of [-9.37,-21.371]){
    for(const d of [-1.271,1.271])fill(p.steel,61.632,62.136,-.025,.419,z+d-.043,z+d+.043);
    for(let k=0;k<5;k++){
      const x=61.596+k*.117;
      fill(p.oak,x,x+.109,.397,.457,z-1.77,z+1.77);
    }
  }
}

export function gables(p:Hall) {
  westWall(p);
  eastWall(p);
  eastPorch(p);
  southPorch(p);
  approach(p);
}
