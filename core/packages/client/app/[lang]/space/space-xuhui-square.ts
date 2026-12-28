import { lobbyGlass } from './space-shanghai-west-tank-plan';
import type { Plan } from './space-shanghai-block';
import { facade, type Facade, slattedSeat, steps, utilityCover } from './space-xuhui-elements';
import type { Plot } from './space-xuhui-plot';
import { plaza as y, fountain, nozzleRing, polar3, right, roof } from './space-xuhui-survey';
import signs from './space-shanghai-inscriptions.json';

export function entrance(f:Facade,c:number,h:number,d:number,width:number,open=false) {
  const {box,pole}=f;
  // Pair of recessed doors, vertical pull bars, transom and sensor.
  box('ink',c,h+2.87,d+.065,width+.13,.194,.218);
  box('exit',c,h+2.798,d+.187,.34,.096,.043);
  box('void',c,h+2.654,d+.067,.187,.071,.13);
  box('seam',c,h+.028,d+.23,width+.082,.036,.62);
  if(open)return;
  for(const side of [-1,1]){
    const u=c+side*width*.25;
    for(const v of [-1,1])box('zinc',u+v*(width*.25-.04),h+1.33,d+.069,.076,2.668,.117);
    for(const level of [.117,2.61])box('steel',u,h+level,d+.065,width*.5,.137,.107);
    pole('chalk',c+side*.145,d+.256,h+.72,h+1.727,.037);
    for(const level of [.81,1.658])box('zinc',c+side*.145,h+level,d+.189,.029,.026,.135);
  }
}

function lobby(p:Plot,f:Facade,length:number,n:number,doors:number[],entry:boolean) {
  const {at,box,beam,label}=f;
  const step=length/n;
  const {first,last,door}=lobbyGlass[entry?1:0];
  if(first)box('liner',first*step/2,y+1.995,.139,first*step,4.022,.139);
  if(last<n)box('liner',(n+last)*step/2,y+1.995,.139,(n-last)*step,4.022,.139);
  box('precast',length/2,4.194,1.019,length,.597,2.52);
  box('chalk',length/2,4.66,1.12,length,.19,2.32);
  box('liner',length/2,4.535,2.267,length,.068,.066);
  box('zinc',length/2,4.182,2.288,length,.583,.057);
  box('seam',length/2,3.862,1.01,length,.123,2.1);
  box('lip',length/2,3.93,2.309,length,.037,.092);
  box('light',length/2,3.841,2.058,length-.15,.054,.083);
  for(const level of [.083,2.671,4.046]){
    box('steel',length/2,y+level,.907,length,.057,.136);
    box('lip',length/2,y+level-.046,.944,length,.018,.078);
  }
  for(let j=0;j<=n;j++) {
    const u=j*step;
    if(j===door)box('zinc',u,y+3.417,.918,.056,1.492,.133);
    else {
      box('zinc',u,y+2.087,.918,.056,4.152,.133);
      box('ink',u-.036,y+2.07,.903,.019,4.089,.093);
    }
    if(j===n)continue;
    const x=u+step*.5;
    const clear=j>=first&&j<last,open=j===door-1||j===door;
    const sill=y+(open?2.671:.054);
    p.quad('curtain',at(u,sill,.838),at(u+step,sill,.838),at(u+step,3.778,.838),at(u,3.778,.838));
    if(!clear){
      box('smoke',x,y+1.907,.32,step-.037,3.75,.149);
      box('honey',x,y+3.216,.44,step-.04,.065,.101);
    }
    if(j%4===2){
      box('zinc',u,y+2.08,.496,.248,4.124,.572);
      box('light',u,y+4.118,1.53,.132,.032,.143);
    }
    if(j%2===0)box('seam',u,4.177,2.326,.019,.57,.028);
    if(!open)for(let k=0;k<4;k++)box('lip',u+step*(k+.5)/4,y+1.35,.851,.12,.022,.022);
    if(!clear&&(j%7===2||j%5===0))box('ink',x,y+1.268,.51,.253,2.151,.107);
  }
  for(const j of doors) {
    const x=j*step;
    entrance(f,x,y,.963,step*2,j===door);
    if(j===doors[0]&&entry) {
      box('ink',x,y+3.369,4.681,step*3.67,.749,.164);
      label('light',signs.tankEntrance+' ENTRANCE',x,y+3.359,4.773,step*3.15,.358);
      for(const side of [-1,1]){
        box('zinc',x+side*step*1.57,y+1.21,2.21,.121,2.43,.144);
        beam('zinc',[x+side*step*1.57,y+2.44,2.21],[x+side*step*1.57,y+3.29,3.65],.052,6);
      }
      box('rail',x,y+3.26,2.92,step*3.54,.073,3.39);
      for(const k of [-1,0,1])box('steel',x+k*step*1.72,y+3.25,2.92,.081,.095,3.48);
      box('zinc',x,y+3.252,4.654,step*3.62,.104,.074);
    }
  }
}

function gallery(p:Plot) {
  lobby(p,facade(p,20.1,24),61,42,[6,21,35],false);
  lobby(p,facade(p,82,24.93,right),55.07,38,[5,8,24,35],true);
  // Return soffits at the elbow, the end of the glazed facade and the
  // concrete wing enclosing tank 2's service area.
  p.box('precast',81.12,4.192,24.98,1.73,.608,1.96);
  p.box('lip',80.81,4.67,25.12,2.38,.184,2.248);
  p.box('precast',20.069,y+2.481,25.102,.382,5.012,2.209);
  p.box('precast',80.845,y+2.472,79.977,2.287,5.031,.27);
  for(let i=0;i<11;i++){
    const x=1.24+i*1.646;
    p.box('liner',x,.71,24.079,1.621,1.951,.109);
    for(let j=0;j<15;j++)p.box('steel',x,-.131+j*.121,24.156,1.6,.052,.092);
  }
  p.box('precast',9.93,1.853,24.113,19,.157,.247);
  p.box('lip',9.9,.22,24.038,18.9,.961,.061);
  // Trim the planting edge rather than projecting flat lawn through the
  // return fascia. A belt of sandstone caps reads from the south approach.
  p.box('lip',50.85,roof-.025,24.123,61.43,.09,.29);
  p.box('lip',82.065,roof-.016,51.9,.127,.115,55.59);
}

function bleachers(p:Plot) {
  // Freestanding concrete proscenium on the south side. Skylight slot,
  // deep shadow and the sloping seating gallery frame a view of the tanks.
  const x0=25.3,x1=56.26,z=82.62,h=6.88;
  p.box('precast',(x0+x1)/2,h-.264,z+4.87,x1-x0,.533,10.14);
  p.box('lip',(x0+x1)/2,h+.027,z+4.85,x1-x0-.34,.08,9.75);
  for(const x of [x0+.253,x1-.253]) {
    p.box('precast',x,2.735,z+4.975,.506,6.246,9.97);
    p.box('precast',x,6.152,z+6.449,.506,.453,7.02);
    p.box('liner',x,6.084,z+1.47,.466,.38,2.925);
  }
  p.box('precast',40.92,3.009,z+9.72,30.08,6.728,.462);
  p.box('precast',48.04,3.291,z+7.079,15.52,6.252,4.95);
  p.box('void',40.1,2.055,z+5.587,1.491,3.754,.29);
  p.box('slate',39.91,1.827,z+5.326,1.15,3.381,.099);
  p.box('zinc',39.54,1.51,z+5.237,.039,.411,.054);
  p.box('precast',32.06,2.854,z+8.19,12.58,6.54,2.81);
  for(let i=0;i<4;i++){
    const rise=.376*(i+1);
    p.box('precast',42.357,y+rise/2,z+.47+i*.912,26.76,rise,.914);
    p.box('lip',42.35,y+rise-.022,z+.04+i*.912,26.77,.042,.082);
    p.box('honey',42.35,y+rise-.081,z+.006+i*.912,26.7,.024,.036);
  }
  p.box('granite-pavers',40.766,y+.722,z+5.285,29.91,1.56,3.283);
  steps(p,[27.391,z],[27.391,z+3.69],y,y+1.5,3.11,9,false);
  for(let i=0;i<6;i++){
    p.box('light',28.9+i*4.71,6.331,z+2.79,.213,.045,.212);
  }
  for(let i=0;i<3;i++){
    const x=43.011+i*4.523;
    p.box('ink',x,3.422,z+4.568,3.559,3.589,.106);
    p.box('zinc',x,3.422,z+4.491,3.416,3.413,.067);
    p.box(i===0?'signal':i===1?'smoke':'rust',x,3.422,z+4.422,3.26,3.22,.073);
    for(let k=0;k<8;k++)p.box('chalk',x-1.29+k*.37,3.41,z+4.37,.109,1.78+Math.sin(k+1.9*i),.025);
    p.text('chalk','0'+(i+3),x+.89,2.154,z+4.326,.91,.437,Math.PI,.022);
  }
  const f=facade(p,56.26,87.829,-right);
  f.label('ink','TANK',0,2.775,.017,3.079,.863);
  f.label('ink','SHANGHAI',0,1.99,.017,3.097,.379);
  // Standing seam roof, edge channel and narrow sloped skylight.
  for(let j=0;j<22;j++)p.box('zinc',26.25+j*1.374,h+.089,z+4.793,.031,.057,9.53);
  for(let i=0;i<8;i++)p.box('steel',40.66+i*1.54,h+.132,z+8.187-i*.311,.852,.121,1.28,-.203);
}

function mistGarden(p:Plot){
  for(let j=0;j<fountain.rows;j++) {
    const {radius:r,nozzles}=nozzleRing(j);
    p.lathe('seam',fountain.x,fountain.z,[[r+.023,y+.012],[r-.023,y+.012]],96);
    for(const {x,z,angle:a} of nozzles){
      p.lathe('steel',x,z,[[.164,y+.016],[.055,y+.016]],12);
      p.lathe('liner',x,z,[[.059,y+.015],[.026,y+.016]],10);
      p.pole('brass',x,z,y-.01,y+.044,.062,8);
      for(let j=0;j<4;j++)p.beam('seam',polar3(x,z,.075,a+j*right,y+.019),polar3(x,z,.136,a+j*right,y+.019),.012);
    }
  }
}

// Offsets in the two staggered rings of removable flower troughs leave
// clear lines from both sets of doors, the pool and the stands.
export const troughs:[number,number,number][]=[
  ...[31,37,43,49,55,61,67].map(x=>[x,33.96,0] as [number,number,number]),
  ...[31,37,43,49,55,61,67].map(x=>[x,75.72,0] as [number,number,number]),
  ...[40.87,48.14,55.41,62.68,69.93].map(z=>[68.4,z,right] as [number,number,number]),
  [27.77,43.42,right],[27.77,64.7,right],
];
function slotDrain(p:Plot,path:Plan) {
  p.strip('seam',path,y+.014,.311);
  p.strip('void',path,y+.021,.096);
}
function square(p:Plot){
  p.surface('fountain-deck','deck',0xa69b8d,.153,.586,.009);
  p.box('fountain-deck',53.6,y-.26,53.31,56.8,.52,58.62);
  p.box('granite-pavers',22.65,y-.246,53.33,5.1,.48,58.66);
  p.box('granite-pavers',81.36,y-.23,81.21,1.28,.447,2.43);
  slotDrain(p,[[25.74,25.56],[80.14,25.56],[80.14,80.2],[25.74,80.2]]);
  slotDrain(p,[[25.51,26.21],[25.51,80.1]]);
  for(const x of [28.31,75,78.372])for(const z of [29.8,78.23])utilityCover(p,x,y,z,.313);
  for(const [x,z,a] of troughs){
    const f=facade(p,x,z,a);
    for(const u of [-1.11,1.11])f.box('ink',u,y+.041,0,.157,.111,.612);
    f.box('liner',0,y+.266,0,2.776,.417,.732);
    f.box('ink',0,y+.451,0,2.807,.068,.754);
    f.box('bark-ridge',0,y+.49,0,2.69,.034,.633);
    for(let j=0;j<16;j++)f.box('ink',-1.3+j*.173,y+.243,.362,.063,.343,.042);
  }
  for(const z of [42.02,67.79])slattedSeat(p,74.91,y,z,3.38,right);
  for(const [x,z] of [[79.26,28.72],[79.26,73.87],[23.73,32.67],[23.73,77.22]]){
    p.box('liner',x,y+.378,z,.758,.797,.382);
    p.box('zinc',x,y+.742,z,.821,.121,.407);
    for(const s of [-1,1])p.box('void',x+s*.188,y+.805,z,.266,.016,.234);
  }
}
export function museumSquare(p:Plot) {
  gallery(p);
  bleachers(p);
  square(p);
  mistGarden(p);
}
