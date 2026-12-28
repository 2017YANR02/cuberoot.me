import * as THREE from 'three';
import { roundedPlan, type Face } from './space-shanghai-block';
import { frame, guest, seq, signs, type Hotel } from './space-shanghai-bund-banyan-kit';

// Two countertop vessels face the shower screen in the rectangular room.
// The fan-shaped pool room has a single basin on the wall behind the bed.
export function vanity(k: Hotel,f: Face,count: 1 | 2) {
  const {m,box,drum,turn,light}=k;
  const span=count===2?2.56:1.438;
  box(f,0,.424,.325,span,.447,.593,m.maple);
  box(f,0,.678,.373,span+.047,.089,.698,m.marble);
  box(f,0,.226,.635,span-.068,.022,.043,m.gold);
  box(f,0,1.613,.116,span,1.782,.147,m.dark);
  box(f,0,1.668,.204,span-.139,1.418,.041,m.nickel);
  box(f,0,1.681,.231,span-.254,1.336,.017,m.clear);
  for (const s of signs) {
    box(f,s*(span/2-.068),1.69,.222,.084,1.54,.065,m.brass);
    box(f,s*(span/2-.068),1.69,.262,.046,1.474,.026,m.lamp);
    light(f(s*(span/2-.123),1.72,.581),.447);
    box(f,s*(span/2-.215),.521,.632,.174,.027,.051,m.brass);
  }
  for(let i=0;i<count;i++) {
    const basin=frame(f,(i-(count-1)/2)*1.038,.487);
    turn(basin,0,.711,0,[[.127,.001],[.189,.023],[.226,.081],[.238,.131],
      [.231,.168],[.215,.169],[.193,.116],[.142,.053],[.045,.026]],m.bed,18);
    drum(basin,0,.741,0,.048,.009,m.nickel,.048,12);
    box(basin,0,.971,-.214,.047,.079,.047,m.nickel);
    box(basin,0,.992,-.148,.044,.027,.223,m.nickel);
    for(const s of signs) box(basin,.079*s,.962,-.186,.034,.041,.084,m.brass);
  }
  if(count===2) {
    box(f,0,.764,.417,.299,.081,.173,m.linen);
    for (const s of signs) {
      drum(f,.281*s,.813,.372,.039,.185,m.jade,.043,10);
      drum(f,.281*s,.914,.372,.021,.027,m.brass,.021,8);
    }
  }
}

export function shower(k: Hotel,f: Face,full: boolean) {
  const {m,box,soft,wall,beam}=k;
  const wide=full?1.116:1.329;
  // Both floor plans put the WC on the street side. Reflect only the
  // longitudinal setting-out dimensions, preserving the outward normals.
  const at=(z:number)=>full?z:2.934-z;
  box(f,.046,1.537,1.474,.086,3.067,2.933,m.dark);
  for(let i=0;i<13;i++) {
    box(f,.098,.14+i*.223,1.446,.029,.21,2.809,i%3===2?m.bronze:m.dark);
  }
  box(f,wide/2,1.347,at(.012),wide,2.696,.101,m.walnut);
  box(f,wide/2,1.356,at(1.227),wide,2.679,.056,m.clear);
  for(const z of [.009,1.227,2.923]) {
    box(f,wide,1.32,at(z),.041,2.631,.053,m.brass);
    box(f,wide*.52,2.622,at(z),wide,.042,.044,m.brass);
  }
  // Independent clearances for the WC and shower, with the towel rail
  // resting entirely on the far, fixed leaf of the shower screen.
  const screen=frame(f,wide,0,Math.PI/2);
  wall(screen,at(.01),at(.155),.018,2.602,0,m.clear);
  wall(screen,at(1.09),at(1.221),.018,2.602,0,m.clear);
  wall(screen,at(2.229),at(2.909),.018,2.602,0,m.clear);
  box(screen,1.464,2.615,0,2.936,.045,.047,m.nickel);
  box(screen,at(2.229),1.328,.026,.043,2.56,.034,m.nickel);
  beam(f,[wide+.03,1.13,at(2.285)],[wide+.03,1.13,at(2.793)],.031,m.nickel);
  box(f,wide+.057,.899,at(2.551),.051,.482,.384,m.bed);
  box(f,wide+.087,.764,at(2.551),.015,.033,.383,m.linen);
  box(f,.766,.014,at(2.476),.373,.02,.059,m.nickel);
  box(f,.19,1.588,at(2.28),.033,1.583,.037,m.nickel);
  box(f,.417,2.329,at(2.28),.486,.032,.038,m.nickel);
  box(f,.618,2.281,at(2.28),.321,.049,.342,m.nickel);
  box(f,.617,2.251,at(2.28),.286,.018,.31,m.dark);
  box(f,.154,1.013,at(2.28),.11,.119,.463,m.nickel);
  soft(f,wide/2,.23,at(.481),.426,.426,.548,.134,m.bed);
  soft(f,wide/2,.438,at(.538),.468,.093,.719,.044,m.bed,full?-.067:.067);
  box(f,wide/2,1.039,at(.091),.294,.125,.048,m.nickel);
}

function petals(k: Hotel,f: Face,spread: number,n: number) {
  for (let i=0;i<n;i++) {
    const t=i*2.399963,r=.314+.671*((.5+.5*Math.cos(1.618*i))**.684);
    const leaf=frame(f,spread*r*Math.cos(t),.551*r*Math.sin(t),1.807*i);
    const a=leaf(0,.003,-.034),b=leaf(.008,.008,.031);
    k.quad(k.m.rose,a,leaf(.029,.009,-.008),leaf(.026,.013,.032),b);
    k.quad(k.m.rose,a,b,leaf(-.017,.011,.035),leaf(-.024,.006,-.002));
  }
}

function towels(k: Hotel,f: Face) {
  const {m,detail}=k;
  for(const [y,z] of [[.065,-.067],[.066,.068],[.177,.001]]) {
    detail(f,0,y,z,new THREE.CylinderGeometry(.068,.067,.384,12).rotateZ(Math.PI/2),m.bed);
    detail(f,0,y,z,new THREE.CylinderGeometry(.069,.069,.068,12,1,true).rotateZ(Math.PI/2),m.linen);
  }
}

export function roundBath(k: Hotel,f: Face) {
  const {m,box,turn,drum,lid,light,beam}=k;
  const tub=frame(f,-1.674,8.185);
  // Recessed bowl, continuous porcelain rim and a tapered timber apron.
  turn(tub,0,0,0,[[.807,.006],[.883,.142],[.905,.616],[.882,.659]],m.maple,32);
  turn(tub,0,0,0,[[.855,.632],[.914,.653],[.937,.672],[.931,.715],[.906,.738],
    [.837,.74],[.793,.687],[.767,.579],[.652,.284],[.522,.194],[.136,.184]],m.bed,32);
  drum(tub,0,.181,0,.141,.009,m.nickel,.141,16);
  lid(roundedPlan(tub,.763,.763,2,32),guest+.59,m.water);
  petals(k,frame(tub,0,0,0,.59),.581,19);
  box(tub,-1.204,.316,.119,.444,.619,2.011,m.maple);
  box(tub,-1.204,.636,.119,.465,.061,2.014,m.marble);
  box(tub,1.012,1.483,.267,.042,2.934,2.098,m.clear);
  box(tub,1.012,1.486,-.781,.049,2.926,.048,m.brass);
  const ledge=frame(tub,0,1.119,.1533);
  box(ledge,-.17,.326,0,2.484,.646,.293,m.maple);
  box(ledge,-.17,.641,0,2.522,.067,.301,m.marble);
  towels(k,frame(tub,-1.122,-.441,Math.PI/2,.669));
  // Wall tap on the stone side shelf, matching the manufacturer's photos.
  const tap=frame(tub,-1.013,.21,-Math.PI/2,.67);
  drum(tap,0,.174,0,.024,.353,m.nickel,.024,10,true);
  const curve=seq(6).map(i=>{
    const t=i*Math.PI/10; return [.345+.129*Math.sin(t),.129*(1-Math.cos(t))];
  });
  for(let j=1;j<curve.length;j++) {
    const [a,b]=curve[j-1],[c,d]=curve[j];
    beam(tap,[0,a,b],[0,c,d],.038,m.nickel);
  }
  beam(tap,[0,.474,.122],[0,.418,.315],.039,m.nickel);
  for (const s of signs) {
    drum(tap,.109*s,.036,0,.038,.072,m.dark,.024,10);
    box(tap,.109*s,.071,0,.021,.034,.084,m.nickel);
  }
  light(ledge(0,1.41),.24);
}

export function pool(k: Hotel,f: Face,depth: number) {
  const {m,box,light,lid,soft}=k;
  const spa=frame(f,0,depth-1.131);
  box(spa,0,.084,0,7.707,.149,1.89,m.jade);
  box(spa,0,.327,-.827,7.424,.638,.35,m.maple);
  box(spa,0,.338,.822,7.479,.647,.389,m.marble);
  box(spa,0,.68,-.821,3.185,.06,.369,m.marble);
  box(spa,0,.68,.822,3.185,.06,.367,m.marble);
  box(spa,0,.128,-1.082,4.667,.216,.32,m.maple);
  box(spa,0,.236,-1.089,4.69,.023,.34,m.brass);
  box(spa,0,.269,-1.022,4.213,.024,.061,m.gold);
  box(spa,0,.119,-1.216,3.967,.031,.127,m.lamp);
  for(const s of signs) {
    const rest=frame(spa,2.414*s,0);
    box(rest,0,.343,0,1.616,.665,1.952,m.maple);
    box(rest,0,.679,0,1.643,.061,1.991,m.marble);
    soft(rest,0,.786,.016,1.217,.189,1.88,.075,m.bed);
    soft(rest,0,.973,.714,1.184,.317,.31,.138,m.linen,.197);
    soft(rest,.127*s,1.128,.573,.566,.483,.223,.105,m.jade,.232,s*.123);
    box(rest,-.871*s,.363,0,.162,.626,1.312,m.marble);
    box(rest,-.861*s,.683,0,.174,.052,1.402,m.marble);
    lampShelf(k,frame(spa,s*3.5,-.007));
    light(rest(0,1.188,-.614),.202);
  }
  const pool=roundedPlan(spa,1.527,.656,16,28);
  lid(pool,guest+.602,m.water);
  petals(k,frame(spa,0,0,0,.603),1.41,35);
  towels(k,frame(spa,.906,-.849,0,.711));
  box(spa,0,.771,-.858,.329,.118,.089,m.nickel);
  box(spa,0,.811,-.705,.249,.047,.292,m.nickel);
  for(const s of signs) k.drum(spa,s*.226,.744,-.839,.044,.071,m.brass,.036,8);
}

function lampShelf(k: Hotel,f: Face) {
  const {m,box,turn}=k;
  box(f,0,.321,0,.572,.618,1.311,m.walnut);
  box(f,0,.641,0,.55,.037,1.324,m.dark);
  turn(f,0,.661,0,[[.078,0],[.136,.051],[.103,.189],[.077,.247],[.079,.283]],m.lamp,10);
}
