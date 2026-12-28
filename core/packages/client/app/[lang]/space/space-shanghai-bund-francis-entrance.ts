import { localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import { arc, cubic, eave, floor, front, half, indexes, pavement, pi, rect, ring, signs, south, type Workshop } from './space-shanghai-bund-francis-kit';

// Each of the four pilaster pairs has scrolled Ionic capitals below the
// principal cornice. The central inscription bays project farther out.
function pilaster(k:Workshop,x:number) {
  const { box,band,m }=k;
  const base=Math.abs(x)<7?.32:.255;
  for (const [y,h,w,d,mat] of [
    [pavement,.18,1.24,.29,m.sill],[.39,.53,1.104,.256,m.wall],
    [.92,.11,1.15,.293,m.stone],[1.03,.14,1.21,.327,m.wall],[1.17,.135,1.081,.239,m.stone],
    [1.305,6.688,.934,.151,m.wall],[7.989,.129,1.048,.212,m.stone],
    [8.108,.226,1.002,.246,m.wall],[8.329,.104,1.185,.298,m.stone],
    [8.433,.105,1.295,.342,m.wall],
  ] as const) box(mat,x,y+h/2,base*.5+d*.5-.076,w,h,base+d-.05,front);
  for(const side of signs) {
    const spiral=(w:number):Plan=>indexes(14).map(i=>{
      const t=1.33-i*.593,r=.184-i*.0113+w;
      return [x+side*(.453+r*Math.cos(t)),8.231+r*Math.sin(t)];
    });
    band(m.stone,front,spiral(-.017),spiral(.029),base+.165,.074);
  }
  for (let i=-2;i<=2;i++) {
    const u=x+.133*i;
    k.panel(m.stone,front,[[u-.052,8.248],[u+.052,8.248],[u+.031,8.149],[u,8.102],[u-.031,8.149]],base+.17,.053);
  }
}

function doorLeaf(k:Workshop,f:Face,width:number,height:number,hand:number,open:boolean) {
  const { m,box }=k;
  const mid=floor+height/2;
  box(m.dark,0,mid,0,width,height,.109,f);
  const rows=open?5:4, cols=open?2:1;
  for(const s of signs) {
    const w=(width-.125)/cols,h=(height-.137)/rows;
    for (let i=0;i<rows;i++) for(let j=0;j<cols;j++) {
      const x=(j-(cols-1)/2)*w,y=mid+(i-(rows-1)/2)*h;
      box(m.wood,x,y,s*.056,w-.044,h-.054,.054,f);
      box(m.dark,x,y,s*.083,w-.124,h-.132,.02,f);
      box(m.wood,x,y,s*.097,w-.18,h-.196,.017,f);
    }
    for(const h of [.47,height-.48]) box(m.bronze,hand*(width/2-.18),floor+h,s*.112,.316,.057,.016,f);
    box(m.bronze,-hand*(width/2-.09),floor+1.134,s*.113,.098,.289,.028,f);
    box(m.gold,-hand*(width/2-.09),floor+1.134,s*.16,.036,.185,.079,f);
  }
}

// A low-relief figure, cut into the recess between the outer pilasters.
// Fluted robes are solid geometry. No photograph is placed on the niche.
function niche(k:Workshop,x:number) {
  const { m,box,panel,band,shaft }=k;
  const extent=(r:number):Plan=>[[x-r,2.95],...arc(x,4.53,r,r,12),[x+r,2.95]];
  panel(m.shade,front,extent(.539),-.485,.089);
  band(m.stone,front,extent(.52),extent(.587),-.071,.128);
  box(m.stone,x,2.899,.068,1.27,.154,.712,front);
  panel(m.wall,front,[[x-.57,2.83],[x+.57,2.83],[x,2.404]],.005,.29);
  const z=south-.026, s=Math.sign(x);
  shaft(m.stone,x,z,[[.325,2.953],[.347,3.025],[.215,3.765],[.245,4.151],[.134,4.27],[0,4.28]],9);
  shaft(m.stone,x-s*.037,z+.041,[[.102,4.192],[.121,4.272],[.154,4.333],[.149,4.49],[.112,4.554],[0,4.597]],8);
  shaft(m.wall,x+s*.094,z-.044,[[.245,3.084],[.213,3.882],[.17,4.259],[.099,4.38],[0,4.465]],8);
  for(let j=-2;j<=2;j++) {
    const x1=x+j*.1;
    m.stone.strut([x1,3.054,z+Math.sqrt(.32**2-(j*.103)**2)],[x+.063*j,3.849,z+.197-j*j*.008],.065,5,.032);
  }
  for(const t of signs) {
    const elbow: [number,number,number]=[x+.28*t,3.788,z+.108];
    m.stone.strut([x+.174*t,4.146,z+.047],elbow,.163,6);
    m.stone.strut(elbow,[x+.069*t,3.963,z+.245],.114,6);
  }
  box(m.wall,x,3.918,.257,.283,.257,.063,front);
  if(s>0) {
    m.stone.strut([x+.103,3.366,z+.274],[x+.198,4.309,z+.257],.045,5);
    m.stone.strut([x+.043,4.108,z+.259],[x+.334,4.087,z+.259],.048,5);
  }
}

function portal(k:Workshop) {
  const { box,m,panel,band }=k;
  for(const s of signs) {
    // The open leaves stand inside the vestibule and leave 2.22 m
    // between their raised panels.
    const leaf=localFace(1.257*s,south-1.027,-s*pi/2);
    doorLeaf(k,leaf,1.244,4.221,-s,true);
    for(const [y,h,w,d,mat] of [
      [.21,.246,.706,.37,m.sill],[.456,1.153,.502,.261,m.wall],[1.609,.164,.611,.314,m.stone],
      [1.773,.11,.648,.377,m.wall],[1.883,.146,.573,.338,m.stone],
      [2.029,2.84,.536,.281,m.wall],[4.869,.162,.739,.394,m.stone],
    ] as const) box(mat,s*1.583,y+h/2,d/2,w,h,d,front);
    box(m.dark,1.293*s,2.488,-.307,.076,4.231,.603,front);
    box(m.stone,s*1.386,3.478,.295,.098,2.879,.119,front);
  }
  box(m.dark,0,4.61,-.307,2.66,.078,.601,front);
  // Three joined arcs, including the lower reversed scroll over each
  // jamb, form the double moulding above the central square opening.
  function ogee(y:number):Plan {
    const mid=arc(0,y,1.075,.512,12);
    const end=cubic([1.075,y],[1.326,y+.277],[1.907,y+.29],[2.32,y-.051],7);
    return [...end.slice(1).reverse().map(([x,h]):Point=>[-x,h]),...mid,...end.slice(1)];
  }
  panel(m.wall,front,[[-2.08,4.62],[2.08,4.62],...ogee(4.931).reverse()],.008,.33);
  for(const [y,h,z] of [[4.893,.147,.432],[5.047,.067,.365],[5.124,.181,.456],[5.319,.087,.531]]) {
    band(m.stone,front,ogee(y),ogee(y+h),.132,z-.132);
  }
  for(const s of signs) {
    box(m.stone,s*1.56,6.39,.081,.177,1.74,.219,front);
    for(const i of indexes(5)) box(m.stone,s*1.561,5.736+i*.309,.166,.249,.124,.191,front);
  }
  panel(m.glass,front,[[ -1.41,5.84],...arc(0,7.018,1.41,.391),[1.41,5.84]],-.344,0);
  for(let j=-5;j<=5;j++) {
    const x=.248*j,h=1.197+.394*Math.sqrt(1-(x/1.41)**2);
    box(m.dark,x,5.82+h/2,-.289,.053,h,.088,front);
  }
  band(m.stone,front,arc(0,7.018,1.414,.395),arc(0,7.018,1.547,.53),-.026,.205);
  band(m.wall,front,arc(0,7.04,1.493,.537),arc(0,7.04,1.62,.678),.007,.241);
  box(m.dark,0,6.247,-.293,2.867,.065,.082,front);
  box(m.dark,0,6.951,-.279,2.831,.046,.093,front);
}

function sideDoor(k:Workshop,x:number) {
  const { box,m,band,panel }=k;
  for(const sign of signs) {
    doorLeaf(k,localFace(x+.347*sign,south-.268,0),.689,2.544,sign,false);
    for(const i of indexes(6)) box(m.stone,x+.847*sign,.564+i*.419,.081,.293,.372,.229,front);
    box(m.stone,x+sign*.811,5.931,.078,.173,2.233,.202,front);
    for(const h of [5.16,6.75]) box(m.stone,x+.854*sign,h,.131,.267,.189,.216,front);
  }
  box(m.stone,x,3.062,.115,2.15,.186,.288,front);
  box(m.wall,x,3.345,.122,2.049,.385,.261,front);
  box(m.stone,x,3.675,.176,2.406,.256,.43,front);
  box(m.stone,x,4.319,.071,1.857,.139,.217,front);
  box(m.wall,x,4.525,.101,2.053,.286,.253,front);
  box(m.stone,x,4.749,.154,2.216,.169,.362,front);
  panel(m.glass,front,rect(x,1.416,4.807,2.247),-.308,0);
  for(let j=-4;j<=4;j++) box(m.dark,x+j*.163,5.932,-.247,j%4===0?.069:.029,2.28,.145,front);
  for(const y of [4.867,5.692,6.568,6.999]) box(m.dark,x,y,-.192,1.456,.057,.07,front);
  band(m.stone,front,arc(x,7.001,.845,.195),arc(x,7.001,.974,.347),-.024,.214);
  for (const s of signs) band(m.stone,front,ring(x+.173*s,7.409,.117,10),ring(x+.173*s,7.409,.061,10),.036,.125,true);
}

export function entrance(k:Workshop) {
  const { box,panel,m }=k;
  const apertures=[rect(0,2.66,.334,4.313),[[-1.41,5.84],...arc(0,7.018,1.41,.391),[1.41,5.84]] as Plan];
  for(const s of signs) {
    apertures.push(rect(s*7.747,1.4,.342,2.61),rect(s*7.747,1.416,4.807,2.247));
    const x=s*11.86;
    apertures.push([[x-.529,2.95],...arc(x,4.53,.529,.529,12),[x+.529,2.95]]);
    niche(k,x);
    sideDoor(k,s*7.747);
    for(const u of [3.013,5.495,10.617,13.066]) pilaster(k,s*u);
  }
  panel(m.wall,front,rect(0,half*2,0,eave),-.676,.676,apertures);
  portal(k);
  for (const [x,w] of [[0,11.934],[-10.09,8.211],[10.09,8.211]]) {
    const c=x===0?.183:0;
    for (const [y,h,d,mat] of [
      [8.531,.125,.557,m.stone],[8.652,.408,.394,m.wall],[9.06,.135,.538,m.stone],
      [9.192,.432,.436,m.wall],[9.624,.133,.596,m.stone],[9.757,.17,.711,m.stone],
      [9.927,.145,.86,m.wall],[10.072,.099,.933,m.stone],
    ] as const) box(mat,x,y+h/2,d/2-.417+c,w+(d-.5)*.47,h,d+.91,front);
  }
  // A single shallow threshold, not a flight of stairs.
  for(const x of [0,7.747,-7.747]) box(m.sill,x,.279,.247,x===0?3.227:1.95,.18,.652,front);
}
