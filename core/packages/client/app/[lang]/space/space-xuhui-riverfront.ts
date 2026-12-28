import type { Point, Plan } from './space-shanghai-block';
import { plot, type Plot } from './space-xuhui-plot';
import { Plants, leaf } from './space-xuhui-botany';
import { pathLight, slattedSeat, steps, utilityCover, facade } from './space-xuhui-elements';
import { offset, tau } from './space-xuhui-kit';
import { heading, between, mix, polar, plaza as y } from './space-xuhui-survey';
import { cableRail, rescue, quayLamp } from './space-xuhui-theatre-pier';
import { runner, landing } from './space-xuhui-boardwalk';
import signs from './space-shanghai-inscriptions.json';

// Mapped waterline along way/71118319. The two crooked end points are shared
// with the landings to the south. Keep the inlet under the projecting pier.
const bank:Plan=[
  [181.629,-219.5],[188.44,-190.95],[213.85,-85.29],[220.88,-55.76],
  [233.73,5.57],[235.05,12.11],[246.13,67.98],[247.58,75.29],[248.48,80],
];
function shore(z:number):Point {
  for(let j=1;j<bank.length;j++){
    const a=bank[j-1],b=bank[j];
    if(z<=b[1])return [mix(a[0],b[0],(z-a[1])/(b[1]-a[1])),z];
  }
  return bank[bank.length-1];
}

function shoreHeading(z:number) {
  return heading(shore(z-.6),shore(z+.6));
}

function mooringCleat(p:Plot,x:number,y:number,z:number,a:number) {
  const f=facade(p,x,z,a);
  f.box('liner',0,y+.076,0,.67,.15,.42);
  for(const side of [-1,1]) {
    f.pole('ink',side*.19,0,y+.11,y+.42,.145,8);
    f.pole('russet',side*.19,0,y+.405,y+.477,.19,8);
  }
  f.box('ink',0,y+.45,0,.5,.085,.16);
  f.box('steel',0,y+.502,0,.35,.035,.11);
}

function riverServiceCabin(p:Plot,x:number,y:number,z:number,a:number) {
  const f=facade(p,x,z,a);
  // Keep this service hut shallow and outside the running line. It reads as
  // a pump and first-aid store without becoming another riverside building.
  f.box('shell',0,y+1.05,0,2.35,2.1,1.72);
  f.box('lid',0,y+2.16,0,2.58,.14,1.94);
  f.box('panel',0,y+1.16,-.88,1.98,1.62,.045);
  f.box('pane',-.43,y+1.37,-.915,.54,.61,.05);
  f.box('pane',.4,y+1.37,-.915,.54,.61,.05);
  f.box('liner',0,y+.72,-.92,.5,1.08,.055);
  f.box('honey',0,y+1.78,-.95,.39,.05,.03);
}
function dike(p:Plot) {
  const levels=[...bank.map(([,z])=>z),-123.628,-120.794,-114.184,-108.677,-94.172,-80.663,-32.516,
    -.857,5.15,16.72].sort((a,b)=>a-b);
  for(let i=1;i<levels.length;i++){
    const a=shore(levels[i-1]),b=shore(levels[i]),z=(a[1]+b[1])*.5;
    const open=z>67.98&&z<75.29||z>5.15&&z<16.72||
      z> -94.172&&z< -80.663||z> -123.628&&z< -120.794||z> -114.184&&z< -108.677;
    if(open)continue;
    p.stick('lip',a,b,y,.181,.683);
    p.stick('limestone',a,b,y+.091,.061,.692);
    cableRail(p,a,b,y+.119);
  }
  for(let v=-211.65;v<65;v+=15.382) {
    const a=shore(v),b=shore(v+1);
    const angle=heading(a,b),[x,z]=offset(...a,angle,0,-1.482);
    const middle=v> -85 && v<3;
    const depth=middle?2.84:1.93;
    p.box('slate',x,-.493,z,2.477,.674,depth,angle);
    p.box('precast',x,-.177,z,2.552,.186,depth+.045,angle);
    const tip=offset(x,z,angle,0,-depth*.47);
    p.stick('liner',offset(...tip,angle,-1.137,0),offset(...tip,angle,1.137,0),-.381,.398,.18);
    p.pole('ink',x,z,-.136,.137,.261,10);
    p.pole('gold',x,z,.108,.192,.346,10);
  }
  for(const z of [-212,-163.68,-135.93,-69.55,-34.81,1.32,38,65.06]){
    const [x]=shore(z);
    if(z< -83||z>6)quayLamp(p,x-5.864,y,z,5.013);
    if(z>7||z<-140)rescue(p,x-.569,y,z,1.36);
  }
  // Low cleats and additional rings sit on the water side of the coping.
  // They are spaced away from the continuous running line behind the dike.
  for(const z of [-193,-151,-112,-61,-18,24,56]){
    const edge=shore(z),a=shoreHeading(z),[x,v]=offset(...edge,a,0,-1.73);
    mooringCleat(p,x,y,v,a+Math.PI);
    const [rx,rz]=offset(...edge,a,0,-.72);
    rescue(p,rx,y,rz,a+Math.PI);
  }
  // The -87 m break carries the elevated running path. Both stair rails
  // and a low platform here would cross the bend at runner height.
  for(const z of [-117,10,71]){
    const edge=shore(z),a=shoreHeading(z);
    const top=offset(...edge,a,0,-.34),bottom=offset(...edge,a,0,-3.72);
    steps(p,bottom,top,y-.56,y,2.18,8,true);
  }
}

// Lower decks in the two southern flood wall openings.
function riverPlatforms(p:Plot) {
  const stations=[
    {z:10.94,width:3.78,depth:4.12,hasLampAndRing:true},
    {z:71.64,width:3.24,depth:3.68,hasLampAndRing:false},
  ];
  for(const {z,width,depth,hasLampAndRing} of stations) {
    const edge=shore(z),a=heading(shore(z-.45),shore(z+.45));
    const plan:Plan=[
      offset(...edge,a,-width*.5,-.44),
      offset(...edge,a,width*.5,-.44),
      offset(...edge,a,width*.5,-depth),
      offset(...edge,a,-width*.5,-depth),
    ];
    p.slab('precast',plan,y-.64,y-.39);
    p.slab('granite-pavers',plan,y-.39,y-.15);
    p.stick('lip',plan[3],plan[2],y-.095,.13,.236);
    cableRail(p,plan[0],plan[3],y-.025);
    cableRail(p,plan[1],plan[2],y-.025);
    cableRail(p,plan[2],plan[3],y-.025);
    for(const u of [-width*.32,width*.32]) {
      const [x,z0]=offset(...edge,a,u,-depth+.31);
      p.pole('precast',x,z0,y-.92,y-.37,.31,8);
      p.pole('ink',x,z0,y-.17,y+.48,.146,8);
      p.box('zinc',x,y+.49,z0,.206,.073,.206,a);
    }
    const [sx,sz]=offset(...edge,a,0,-.94);
    slattedSeat(p,sx,y-.15,sz,width-1.04,a+Math.PI,true);
    if(hasLampAndRing) {
      const [lx,lz]=offset(...edge,a,0,-depth+.39);
      quayLamp(p,lx,y-.14,lz,4.34);
      const [rx,rz]=offset(...edge,a,width*.37,-depth+.26);
      rescue(p,rx,y-.14,rz,a+Math.PI);
    }
  }
}

function pierSign(p:Plot,x:number,z:number,a:number) {
  const f=facade(p,x,z,a);
  f.box('ink',0,y+1.17,0,.798,2.398,.109);
  f.box('signal',0,y+2.211,.056,.796,.233,.02);
  f.label('chalk','WEST BUND',0,y+2.221,.073,.69,.098,.012);
  f.label('chalk',signs.riverside,0,y+1.92,.063,.613,.142,.02);
  f.box('chalk',0,y+1.537,.051,.681,.541,.026);
  for(let j=0;j<5;j++) {
    const u=(j%3-1)*.168+(j>=3?.09:0),v=j<3?1.613:1.42;
    f.beam('liner',[u,y+v,.064],[u,y+v,.073],j%2?.13:.124,12);
  }
  for(let i=0;i<4;i++){
    f.box('zinc',-.113,y+1.11-i*.153,.066,.437,.023,.026);
    f.box('honey',.244,y+1.11-i*.153,.066,.126,.023,.026);
  }
}

function riverside(p:Plot) {
  p.paint('yellow-mooring',0xeab448,.163,.583,.047);
  const north:Plan=[[167.87,-219.5],[181.629,-219.5],[188.44,-190.95],[213.85,-85.29],
    [220.88,-55.76],[233.73,5.57],[235.05,12.11],[246.13,67.98],[247.58,75.29],[248.48,80],
    [226.92,80],[222.819,64.162],[208.3,1.54],[213.694,-2.33],[206.8,-52.77],
    [198.921,-85.25],[198.44,-97.044],[195.503,-109.51],[186.102,-136.82]];
  p.slab('granite-pavers',north,y-.693,y);
  // Landing before the forecourt, between the pump house and the apron.
  p.slab('sand-pavers',[[169.17,11.94],[184.212,6.347],[212.6,-2.12],[215.11,9.1],
    [209.14,12.45],[207.651,2.4],[169.71,13.124]],y-.167,y-.042);
  p.slab('turf',[[187.43,6.157],[196.138,2.93],[205.231,2.146],[201.96,4.71]],y-.127,y-.021);
  // A narrow planting seam and a walk against the airport boundary keep
  // the maintenance access behind the flight operations building clear.
  for(const segment of [
    [[170.88,-218],[185.81,-151.13],[188.67,-143.48]],
    [[200.78,-82.643],[208.566,-51.577],[217.532,-5.72]],
    [[218.23,13.68],[220.47,22.64],[227.574,49.23]],
  ] as Plan[])p.strip('verge',segment,y+.015,2.116);
  dike(p);
  riverPlatforms(p);
  runner(p);
  landing(p);
  pierSign(p,225.831,27.425,1.354);
  pierSign(p,193.464,-149,1.33);
  for(const v of [-180.7,-131.21,21.91,52.341]) {
    const [x]=shore(v);
    utilityCover(p,x-7.23,y,v,.239);
  }
  for(const z of [-182,-96,-8,48]){
    const edge=shore(z),a=shoreHeading(z),[x,v]=offset(...edge,a,0,-2.35);
    pathLight(p,x,y,v,2.62,a+Math.PI);
  }
  const cabinEdge=shore(-55.4),cabinAngle=shoreHeading(-55.4);
  const [cabinX,cabinZ]=offset(...cabinEdge,cabinAngle,0,4.7);
  riverServiceCabin(p,cabinX,y,cabinZ,cabinAngle+Math.PI);
}

function shoreBeds(p:Plot) {
  const plants=new Plants(p);
  const rows:Plan=[
    [212.71,14.562],[214.81,21.74],[216.12,28.918],[218.86,39.737],
    [220.633,47.163],[222.462,54.269],[227.2,71.49],[229.17,78.464],
  ];
  for(const [i,[x,z]] of rows.entries()){
    const a=1.32;
    p.box('lip',x,y+.059,z,5.923,.235,3.551,a);
    p.box('verge',x,y+.146,z,5.667,.066,3.339,a);
    plants.tree(i%4?'camphor':'lime',x,y+.168,z,6.344+p.random()*1.617,2.692+p.random()*.711,true);
    for(let j=0;j<6;j++){
      const [u,v]=offset(x,z,a,j%3*1.78-1.78,j<3?-1.125:1.125);
      plants.bush(u,y+.139,v,.824,.532,j===4);
    }
    if(i%2===0){
      const [u,v]=offset(x,z,a,0,-2.443);
      slattedSeat(p,u,y,v,3.28,a+Math.PI,true);
    }
  }
  // The green beds gradually change from low grass at the fence to
  // reeds and flowering perennials by the old wharf steps.
  for(const [line,flowers] of [
    [[[170.88,-218],[185.81,-151.13],[188.67,-143.48]],false],
    [[[200.78,-82.643],[208.566,-51.577],[217.532,-5.72]],false],
    [[[218.23,13.68],[220.47,22.64],[227.574,49.23]],true],
  ] as [Plan,boolean][]){
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],ang=heading(a,b);
      const span=Math.hypot(a[0]-b[0],a[1]-b[1]);
      for(let j=.41;j<span;j+=1.41) {
        const [u,v]=offset(...a,ang,j,0);
        plants.bush(u,y,v,.694+p.random()*.214,.438+p.random()*.356,j%3<1);
        for(let k=0;k<6;k++){
          const [x,z]=polar(u,v,.734+p.random()*.298,tau*p.random());
          const h=.391+p.random()*.52;
          plants.tuft(flowers&&p.random()<.472?leaf.pink:k%3?leaf.blade:leaf.panicle,x,y,z,h*.757,h,3);
        }
      }
    }
  }
  for(let i=0;i<7;i++){
    const [x,z]=between([189.321,-5.384],[209.55,-10.54],i/6);
    for(let j=0;j<6;j++){
      const [u,v]=polar(x,z,p.random()*.942,tau*p.random());
      plants.tuft(leaf.blade,u,y-.066,v,.72,.45,2);
    }
  }
  plants.flush();
}

export const riverfrontSites=[{
  key:'westBundRun',ways:[],build:plot('West Bund river walk',[221,-65],riverside),
},{
  key:'westBundQuayBeds',ways:[],build:plot('West Bund river planting',[197,-55],shoreBeds),
}];
