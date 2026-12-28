import { localFace, type Face } from './space-shanghai-block';
import { axis, core, doorLine, grade, level, liftA, liftB, pi, sides, type Tailong } from './space-shanghai-pudong-tailong-kit';
import { orchids, plant } from './space-shanghai-pudong-tailong-planting';

const rear = 14.61, span = rear - core;
const gallery = 4.663, ceiling = 7.474;

// The same lift core and column spacing continue through both furnished
// levels. The lobby opens to the forecourt, the upper landing to the river.
export function lifts(k: Tailong, y:number, upper: boolean) {
  const {m, panel, box} = k;
  const h = upper ? 2.816 : 3.775, mid = (core+rear)/2;
  const width = liftB-liftA;
  box(m.basalt,mid,y-.072,axis,span-.021,.144,width-.016);
  box(m.plaster,mid,y+h+.062,axis,span,.124,width);
  const face = localFace(upper?rear:core,axis,upper?pi/2:-pi/2);
  panel(m.marble,face,0,y+h/2,-.083,width,h,.165);
  panel(m.ink,face,0,y+.074,.012,width-.074,.147,.041);
  for(let j=-2;j<=2;j++) panel(m.bronze,face,j*1.413,y+h*.5,.006,.018,h-.055,.023);
  panel(m.bronze,face,0,y+1.634,.058,2.859,1.34,.092);
  panel(m.flax,face,0,y+1.639,.113,2.811,1.276,.026);
  for (let j=0;j<21;j++) {
    const x = (j-10)*.122;
    const a = .128+.23*(1+Math.sin(j*.448))+.187*(1+Math.cos(j*.891));
    panel(j%3===1?m.wood:m.bronze,face,x,y+1.117+a/2,.146,.076,a,.027);
  }
  for (const s of sides) {
    const f = localFace(mid,s<0?liftA:liftB,s<0?0:pi);
    panel(m.marble,f,0,y+h/2,-.119,span,h,.213);
    panel(m.ink,f,0,y+.071,-.004,span-.031,.142,.054);
    for (let i=-1;i<=1;i++) {
      const u=i*2.676;
      panel(m.ink,f,u,y+1.179,.017,1.642,2.361,.043);
      for(const v of sides) {
        panel(m.silver,f,u+v*.363,y+1.132,.044,.711,2.242,.05);
        panel(m.bronze,f,u+v*.803,y+1.197,.144,.113,2.393,.26);
        panel(m.silver,f,u+v*.863,y+1.209,.267,.033,2.417,.043);
      }
      panel(m.bronze,f,u,y+2.327,.151,1.507,.137,.248);
      panel(m.ink,f,u,y+2.523,.043,.519,.137,.068);
      panel(m.amber,f,u,y+2.526,.086,.101,.047,.016);
      panel(m.ink,f,u+1.051,y+1.145,.021,.178,.471,.064);
      for(const v of sides) panel(m.silver,f,u+1.05,y+1.145+v*.086,.064,.076,.065,.023);
      panel(m.white,f,u,y+h-.079,.282,1.545,.035,.093);
      const x = mid+u;
      box(m.ink,x,y+h-.007,axis+s*1.913,1.4,.043,.17);
      box(m.white,x,y+h-.038,axis+s*1.913,1.312,.029,.103);
    }
  }
  const x=upper?13.78:7.13;
  for (const z of [liftA+.801,liftB-.801]) plant(k,x,y,z,.794);
}

function wallCourse(k:Tailong,f:Face,width:number) {
  const {m,panel}=k;
  panel(m.marble,f,0,level+1.993,-.141,width,3.986,.283);
  panel(m.basalt,f,0,level+.071,.014,width-.017,.143,.046);
  for(let j=1;j<7;j++) {
    const h=level+j*.562;
    panel(m.bronze,f,0,h,.007,width-.023,.012,.017);
    for(let i=-3;i<=3;i++) {
      const u=1.543*i+(j%2 ? .374:-.374);
      if(Math.abs(u)>width/2-.034) continue;
      panel(m.bronze,f,u,h-.282,.005,.009,.533,.013);
    }
  }
}

function galleryWall(k: Tailong) {
  const {m,panel,pane,box,drum}=k;
  const f = localFace(rear,axis,-pi/2);
  for (const s of sides) {
    const width=14.965-(liftB-axis);
    wallCourse(k,localFace(rear,axis+s*(liftB-axis+width/2),-pi/2),width);
  }
  panel(m.marble,f,0,4.373,-.003,29.87,.791,.352);
  panel(m.basalt,f,0,5.865,-.192,29.887,2.812,.114);
  for (let j=-9;j<=9;j++) {
    panel(m.silver,f,j*1.564,5.882,-.109,.081,2.848,.094);
    panel(m.bronze,f,j*1.564+.034,6.69,.012,.063,1.25,.22);
  }
  box(m.marble,15.411,gallery-.22,axis,2.013,.433,29.891);
  box(m.bronze,16.292,4.185,axis,.289,.115,29.884);
  box(m.amber,16.461,4.252,axis,.059,.093,29.854);
  box(m.marble,16.414,4.525,axis,.187,.46,29.789);
  box(m.silver,16.437,4.799,axis,.12,.084,29.796);
  const rail = localFace(16.428,axis,-pi/2);
  pane(m.clear,rail,-14.88,14.88,4.794,5.855,.013);
  panel(m.silver,rail,0,5.856,.039,29.853,.061,.079);
  for (let j=-9;j<=9;j++) {
    const u=j*1.568;
    panel(m.silver,rail,u,5.262,.042,.029,1.158,.048);
    for(const y of [4.912,5.019]) panel(m.silver,rail,u+.063,y,.062,.042,.046,.043);
  }
  // Twin recessed spots in the soffit, including the one over the counter.
  for(let i=-7;i<=7;i++) {
    const z=axis+1.936*i;
    box(m.ink,15.719,4.212,z,.351,.036,.137);
    for(const s of sides) drum(m.white,15.719+s*.092,4.187,z,.041,.024,.041,8);
  }
}

function reception(k: Tailong) {
  const {m,box,drum}=k;
  const z=32.046;
  box(m.basalt,16.246,level+.081,z,.856,.156,5.163);
  box(m.silver,16.184,level+.57,z,.897,.897,5.338);
  box(m.marble,16.658,level+.578,z,.102,.851,4.852);
  box(m.bronze,16.719,level+.988,z,.024,.069,4.873);
  box(m.marble,16.208,level+1.041,z,1.016,.082,5.41);
  box(m.amber,16.675,level+.145,z,.042,.029,4.782);
  for(const d of [-1.398,.234]) {
    box(m.ink,16.114,level+1.105,z+d,.166,.037,.278);
    box(m.ink,16.113,level+1.209,z+d,.043,.207,.071);
    box(m.ink,16.119,level+1.341,z+d,.062,.316,.527);
    box(m.spandrel,16.081,level+1.345,z+d,.017,.282,.491);
    box(m.flax,16.479,level+1.093,z+d,.164,.022,.308);
  }
  orchids(k,16.301,level+1.082,z+1.846);
  drum(m.bronze,16.455,level+1.147,z+.86,.052,.132,.047,12);
  for (let i=0;i<4;i++) {
    const a=pi*i/2;
    m.ink.strut([16.455,level+1.151,z+.86],[16.455+.044*Math.sin(a),level+1.309,z+.86+.043*Math.cos(a)],.009,5);
  }
}

function gates(k:Tailong) {
  const { m,box,flat,pane } = k;
  for (const s of sides) for(let i=0;i<3;i++) {
    const z=axis+s*(.698+i*1.094);
    for(const t of sides) {
      const x=14.486+t*.602;
      box(m.basalt,x,level+.079,z,.171,.157,.215);
      box(m.silver,x,level+.512,z,.166,.852,.172);
    }
    box(m.ink,14.486,level+.943,z,1.433,.107,.199);
    box(m.silver,14.486,level+.879,z,1.393,.042,.218);
    flat(m.spandrel,14.915,z,level+1.003,.233,.122);
    flat(m.white,14.831,z,level+1.004,.029,.078);
    pane(m.clear,localFace(14.486,z,0),-.532,.531,level+.11,level+.855,.011);
    if(i!==2) {
      const wing=localFace(14.36,z,-s*pi/2);
      pane(m.clear,wing,-1.005,-.076,level+.14,level+.796,0);
      m.silver.strut(wing(-1.005,level+.797),wing(-.076,level+.797),.032);
    }
  }
}

function seating(k:Tailong) {
  const {m,box} = k;
  // Alternating rectangular openings in the low bronze grille at the
  // far side of the hall echo the staggered wall panels behind the desk.
  box(m.marble,21.32,.516,12.131,5.828,.552,.351);
  box(m.marble,21.32,1.539,12.131,5.837,.176,.358);
  for (const s of sides) box(m.marble,21.321+2.821*s,1.117,12.132,.204,.757,.356);
  for (let i=0;i<32;i++) {
    const x=18.684+i*.17;
    box(m.bronze,x,1.118,12.152,.031,.693,.099);
    box(m.ink,x+.081,i%2===0 ? .954:1.277,12.17,.168,.028,.071);
    if(i%3===1) box(m.ink,x+.089,1.097,12.184,.056,.282,.046);
  }
  for(const s of sides) {
    box(m.basalt,21.32+s*1.423,level+.193,12.62,2.392,.382,.55);
    box(m.flax,21.32+s*1.423,level+.422,12.614,2.512,.127,.601);
  }
  plant(k,17.866,level,11.558,1.13);
  plant(k,24.976,level,11.513,1.238);
  plant(k,24.803,level,37.487,1.07);
  plant(k,17.752,level,37.599,1.151);
}

export function hall(k:Tailong) {
  const {m,box,pane,panel,flat}=k;
  const x=(rear+doorLine)/2, w=doorLine-rear;
  box(m.marble,x,grade+.018,axis,w+.121,.044,29.995);
  box(m.basalt,15.648,level+.004,axis,2.144,.014,29.948);
  flat(m.basalt,25.677,axis,level+.013,.153,29.937);
  for(const s of sides) {
    flat(m.basalt,21.08,axis+s*10.103,level+.013,8.961,.19);
    flat(m.basalt,23.331,axis+s*3.537,level+.014,4.608,.143);
    flat(m.bronze,25.433,axis+s*4.89,level+.015,.022,9.765);
    const end=localFace(x,axis+s*14.886,s<0 ? 0 : pi);
    pane(m.clear,end,-w/2,w/2,level,ceiling,.036);
    for(let i=-3;i<=3;i++) {
      panel(m.stone,end,i*1.862,3.828,.09,.581,7.203,.418);
      panel(m.silver,end,i*1.862+.348,3.813,.024,.055,7.19,.06);
    }
    panel(m.silver,end,0,4.241,0,w,.14,.121);
    // Short recessed end walls sit behind the full-height stone piers.
    // The northern end leaves an outside corner of real transparent glass.
    const deep=s<0 ? 7.17 : w+.009;
    box(m.paving,rear+deep/2,level-.043,axis+s*15.655,deep,.079,1.66);
    box(m.marble,rear+deep/2,3.877,axis+s*16.482,deep,7.246,.173);
    for(let i=0;i<(s<0?4:7);i++) {
      const at=rear+.766+1.545*i;
      box(m.bronze,at,3.916,axis+s*16.374,.054,7.246,.067);
    }
  }
  // A continuous metallic ceiling, panel joints and actual inlaid lamps.
  box(m.silver,x,ceiling+.107,axis,w+.103,.215,30.027);
  for(let j=-9;j<=9;j++) box(m.spandrel,x,ceiling-.007,axis+j*1.559,w-.013,.021,.021);
  for(let i=-3;i<=3;i++) box(m.spandrel,x+i*1.558,ceiling-.009,axis,.023,.023,29.958);
  for(const row of [18.212,21.29,24.373]) for(let j=-4;j<=4;j++) {
    const z=axis+3.118*j;
    box(m.ink,row,ceiling-.034,z,1.279,.036,.167);
    for(let i=-2;i<=2;i++) box(m.white,row+i*.221,ceiling-.056,z,.153,.037,.112);
  }
  lifts(k,level,false);
  galleryWall(k);
  reception(k);
  gates(k);
  seating(k);
}
