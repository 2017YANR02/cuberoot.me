import { localFace, planPoint, type Plan } from './space-shanghai-block';
import { bearing, rect, sides, street, type Hospital } from './space-shanghai-bund-qin-hospital-kit';
import { label } from './space-shanghai-bund-qin-hospital-signs';
import { flight } from './space-shanghai-bund-qin-hospital-stairs';
import { plant, settee, teaTable } from './space-shanghai-bund-qin-hospital-furnish';

// Way 1370140183. The stone elevation seen from the river is almost due
// south. Its west end stops behind the existing ferry switchback.
const a=4.283,b=8.17,deck=11.971;
const levels=[street,a,b,deck];
const river=localFace(-1.621,57.303,-bearing);
const lane=localFace(-1.904,50.284,Math.PI-.022);
const end=12.207;
const outline:Plan=[planPoint(lane,end,0),planPoint(lane,-end,0),planPoint(river,end,0),planPoint(river,-end,0)];
const stairLow=-2.768,stairHigh=4.074,near=52.054,far=54.164;

function stoneBay(k:Hospital,u:number){
  const {m,plate,facePanel}=k;
  const f=river;
  for(const s of sides){
    const x=u+s*2.997;
    plate(m.stone,f,x,6.028,-.124,1.445,11.567,.463);
    for(const j of [-1,0,1])plate(m.cream,f,x+j*.374,6.795,.131,.047,8.874,.096);
    plate(m.stone,f,x,1.133,.084,1.586,1.731,.428);
    plate(m.stone,f,x,10.938,.107,1.625,.372,.358);
    plate(m.gold,f,u+2.115*s,7.662,-.026,.069,6.133,.116);
  }
  for(const y of [a,b]){
    for(const s of sides){
      const x=u+s*1.217;
      facePanel(m.shade,f,x,y+1.556,-.193,1.996,2.571);
      facePanel(m.plaster,f,x,y+2.474,-.295,1.896,.579);
      for(const offset of [-.986,0,.986]){
        plate(m.iron,f,x+offset,y+1.527,-.162,.071,2.659,.156);
      }
      for(const h of [.254,2.296,2.863])plate(m.iron,f,x,y+h,-.157,2.044,.079,.177);
    }
    plate(m.iron,f,u,y+1.543,-.136,.442,2.695,.175);
    for(let j=-1;j<=1;j++){
      const h=2.193-.224*Math.abs(j);
      plate(m.gold,f,u+j*.093,y+1.529,-.016,.051,h,.073);
    }
    plate(m.cream,f,u,y+.124,-.07,4.526,.238,.243);
  }
  plate(m.iron,f,u,7.65,-.184,4.713,.978,.249);
  for(let j=-2;j<=2;j++){
    const h=.663-Math.abs(j)*.102;
    plate(m.gold,f,u+j*.112,7.632,-.037,.058,h,.116);
  }
  plate(m.stone,f,u,11.421,-.102,4.698,.823,.337);
  // The lower apertures are viewed through the gaps below the access ramp.
  plate(m.iron,f,u,2.34,-.213,4.633,3.777,.128);
  facePanel(m.shade,f,u,2.351,-.114,4.496,3.585);
  for(let i=-2;i<=2;i++)plate(m.zinc,f,u+.707*i,2.314,-.1,.057,3.654,.081);
  for(const [y,w,d] of [[4.102,.27,.052],[11.192,.116,.134],[11.455,.154,.199],[11.831,.263,.263]]){
    plate(m.stone,f,u,y,d,7.632,w,.197);
  }
}

function elevations(k:Hospital){
  const {m,plate,bar}=k;
  for(const x of [-7.917,0,7.917])stoneBay(k,x);
  for(const s of sides){
    plate(m.stone,river,s*11.814,6.294,-.187,.793,12.125,.499);
    plate(m.cream,river,s*11.817,12.366,-.122,.821,.174,.569);
    plate(m.stone,river,s*3.971,6.1,-.275,.659,11.728,.339);
    const p=planPoint(river,s*end,0),q=planPoint(lane,-s*end,0);
    const w=Math.hypot(p[0]-q[0],p[1]-q[1]);
    const side=localFace((p[0]+q[0])/2,(p[1]+q[1])/2,Math.atan2((q[1]-p[1])*s,(q[0]-p[0])*s));
    plate(m.stone,side,0,6.042,-.163,w,11.769,.299);
    for(const y of [a,b,deck])plate(m.cream,side,0,y-.226,.012,w+.154,.204,.18);
    for(const y of [a,b]){
      const u=s*.389;
      plate(m.iron,side,u,y+1.777,.023,3.681,2.526,.104);
      k.facePanel(m.shade,side,u,y+1.764,.085,3.574,2.399);
      for(let j=-2;j<=2;j++)plate(m.zinc,side,u+j*.603,y+1.747,.093,.046,2.411,.065);
    }
  }
  // Aperture at the back opens onto the covered public passage by the
  // terminal. Upper sash rows follow the return of the stone cornice.
  for(let i=-2;i<=2;i++){
    const u=i*4.855;
    for(const y of levels.slice(0,3)){
      const h=y===street?4.013:y===a?3.887:3.801;
      for(const d of sides)plate(m.stone,lane,u+d*2.061,y+h*.5,-.164,.747,h,.305);
      plate(m.stone,lane,u,y+h-.418,-.159,3.471,.872,.308);
      if(i===1&&y===street){
        plate(m.gold,lane,u,y+2.93,.035,3.793,.131,.254);
        for(const s of sides)plate(m.iron,lane,u+s*1.62,y+1.451,-.071,.107,2.913,.14);
        continue;
      }
      plate(m.stone,lane,u,y+.462,-.173,3.404,.925,.311);
      k.facePanel(m.shade,lane,u,y+.48*h,-.073,3.404,h-.978);
      for(const d of [-1,0,1])plate(m.iron,lane,u+d*.845,y+.48*h,-.066,.056,h-1.198,.1);
    }
  }
  for(const y of [a,b,deck])bar(m.stone,lane(-end,y-.147,.036),lane(end,y-.147,.036),.166,.215);
}

function access(k:Hospital){
  const {m,slab,guard}=k;
  slab(m.pave,outline,street,.37);
  // Align with the rain canopy's south-east corner without crossing its
  // floor or blocking service way 1370138601.
  slab(m.pave,[[-14.373,50.406],[-7.556,50.217],[-7.557,48.559],[10.482,48.661],
    [10.362,50.019],outline[0]],street,.373);
  for(let i=1;i<=3;i++){
    const y=levels[i],reverse=i===2,z=reverse?far:near;
    const x0=reverse?stairHigh:stairLow,x1=reverse?stairLow:stairHigh;
    slab(i===3?m.oak:m.pale,outline,y,.266,[rect(stairLow,stairHigh,z-.876,z+.876)]);
    flight(k,[x0,levels[i-1],z],[x1,y,z],1.728,i===1?23:22,m.stone,m.oak);
    for(const s of sides){
      const t=z+s*.91;
      guard([[stairLow,y,t],[stairHigh,y,t]],m.iron,1.024,1.236,m.oak);
    }
    guard([[x0+(reverse?.052:-.052),y,z-.904],[x0+(reverse?.052:-.052),y,z+.904]],m.iron,1.025,1.038,m.oak);
  }
}

function upstairs(k:Hospital){
  const {m,box,bar}=k;
  for(const y of [street,a,b]){
    const cap=y===street?a:y===a?b:deck;
    for(const x of [-10.315,-5.049,6.094,8.674]){
      for(const z of [52.201,55.687]){
        box(m.cream,x,cap-.329,z,1.558,.157,.37);
        bar(m.light,[x-.663,cap-.43,z],[x+.667,cap-.43,z],.168,.034);
      }
    }
    for(const s of sides) {
      const x=s===-1?-12.605:9.334;
      box(m.oak,x,y+.48,54.014,.639,.067,3.027);
      for(const d of sides)box(m.iron,x,y+.231,54.014+d*1.307,.523,.481,.073);
      plant(k,x,y,51.754,.407);
    }
    if(y!==street){
      settee(k,localFace(-10.944,56.337,Math.PI),y,2,m.slate);
      teaTable(k,-10.921,y,54.793,true);
      for(const x of [-4.613,7.192]){
        box(m.oak,x,y+.934,56.145,1.921,.087,.619);
        for(const s of sides)box(m.stone,x+s*.793,y+.447,56.101,.084,.905,.572);
      }
    }
  }
}

function lookout(k:Hospital){
  const {m,guard,box,plate}=k;
  guard([0,1,2,3,0].map(i=>[outline[i][0]*.981,deck,54+(outline[i][1]-54)*.929]),m.iron,1.088,1.641,m.iron,3);
  // A glazed stair enclosure leaves the full south side of the terrace open.
  for(const x of [-3.231,6.558]){
    box(m.iron,x,deck+1.311,52.047,.108,2.616,3.223);
    box(m.frost,x+.061,deck+1.456,52.041,.042,1.726,2.999);
  }
  box(m.iron,1.648,deck+1.312,50.479,9.833,2.626,.12);
  box(m.zinc,1.655,deck+2.693,52.037,10.133,.203,3.591);
  box(m.iron,1.663,deck+2.486,53.553,9.828,.266,.114);
  const face=localFace(0,53.523,0);
  k.facePanel(m.shade,face,.353,deck+1.241,0,7.158,2.453);
  for(const x of [-3.186,-1.379,.403,2.143,3.939,6.488])box(m.iron,x,deck+1.277,53.53,.091,2.503,.134);
  box(m.glow,5.188,deck+2.331,53.586,.834,.064,.202);
  const brand=localFace(-6.316,57.067,Math.PI-bearing);
  plate(m.iron,brand,0,deck+.482,0,10.896,.932,.176);
  plate(m.slate,brand,0,deck+.466,.103,10.812,.871,.046);
  // Brace the back of the sign within the setback from the river rail.
  for(const u of [-5.32,-2.66,0,2.66,5.32]){
    plate(m.zinc,brand,u,deck+.467,-.112,.064,.923,.066);
    k.bar(m.iron,brand(u,deck+.743,-.133),brand(u,deck+.04,-.422),.068,.059);
    plate(m.iron,brand,u,deck+.037,-.251,.118,.074,.415);
  }
  label(k,brand,m.white,'首尔丽格',[-2.843,deck+.481,.147],2.499,.442);
  label(k,brand,m.white,'SeouLeaguer',[1.548,deck+.475,.146],5.984,.513);
  for(const x of [-12.684,8.582]) {
    box(m.oak,x,deck+.309,53.891,.915,.613,4.573);
    box(m.leaf,x,deck+.766,53.874,.856,.438,4.481);
    for(let i=0;i<7;i++)k.disk(m.leaf,x,deck+1.029,52.17+i*.559,.319,.371,.144,6);
  }
  for(const x of [-10.924,-4.54,2.936,7.352]){
    const z=55.954;
    k.disk(m.iron,x,deck+.422,z,.063,.856,.054,7);
    k.disk(m.glow,x,deck+.944,z,.138,.241,.188,6);
    k.disk(m.iron,x,deck+1.122,z,.251,.172,.052,6);
  }
}

export function riverHouse(k:Hospital){
  elevations(k);
  access(k);
  upstairs(k);
  lookout(k);
}
