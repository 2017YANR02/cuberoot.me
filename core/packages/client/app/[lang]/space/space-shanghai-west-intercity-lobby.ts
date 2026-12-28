import type { Vec3 } from './space-state';
import { armchair, coffeeTable, cup, downlight, potted, prints, sofa, vase } from './space-shanghai-west-intercity-fittings';
import { signs, pi, type IC } from './space-shanghai-west-intercity-kit';

// West along the window is the low bronze-ceilinged lounge and breakfast
// room. East of the entry the stone reception opens to both storeys.
function reception(k:IC) {
  const {m,box,span,drum,ellipse,soft}=k;
  span(m.marble,18.207,18.42,0,10.419,5.349,15.982);
  span(m.charcoal,18.139,18.198,.017,10.162,8.102,12.986);
  span(m.plaster,3.439,3.567,5.649,10.412,5.521,15.974);
  span(m.plaster,3.435,18.206,0,10.417,5.355,5.541);
  span(m.plaster,3.436,18.39,10.151,10.412,5.461,15.983);
  span(m.charcoal,18.42,20.014,0,5.377,5.348,15.91);
  for (let i=0;i<5;i++) {
    const x=4.25+i*3.12;
    box(m.ash,x,5.041,5.55,.012,10.039,.015);
    downlight(k,x,10.15,14.233,.103);
  }
  for(const h of [3.394,6.795])box(m.ash,10.85,h,5.551,14.702,.018,.013);
  box(m.amber,10.844,.112,5.578,14.666,.039,.024);
  for (const z of [5.661,15.601])box(m.amber,10.851,10.122,z,14.5,.041,.102);
  for(const j of [1,3]){
    const z=5.52+j*2.586;
    box(m.charcoal,18.193,5.064,z,.027,10.11,.024);
  }
  for(let i=0;i<6;i++){
    const material=i%2===0?m.walnut:m.oak;
    box(material,3.912+i*.069,6.969,5.602,.032,6.03,.118);
  }
  // Reception desk in black marble and the three displaced slabs in
  // front of it. Two check-in terminals sit on the staff side.
  box(m.black,13.566,.119,10.37,1.254,.235,5.349);
  box(m.charcoal,13.463,.522,10.37,1.294,.816,5.265);
  box(m.charcoal,13.505,.989,10.37,1.361,.129,5.479);
  box(m.brass,12.813,.901,10.37,.024,.043,5.363);
  for(const s of signs) {
    const z=10.37+s*1.428;
    box(m.black,13.538,1.067,z,.306,.041,.392);
    drum(m.black,13.54,1.174,z,.029,.222,.029,8);
    box(m.black,13.49,1.346,z,.057,.361,.636);
    box(m.steel,13.521,1.349,z,.016,.312,.587);
    box(m.shadow,13.86,1.067,z,.149,.026,.516);
    box(m.charcoal,12.671,.318,10.37+s*1.716,.337,.576,1.66);
    box(m.charcoal,12.256,.177,10.37+s*1.737,.543,.312,1.472);
  }
  box(m.ash,12.624,.851,10.367,.54,.749,1.664);
  box(m.brass,12.337,.904,10.367,.047,.031,.561);
  vase(k,13.089,1.057,12.721,1.31);
  // The lobby photo shows a small curtain of staggered opal globes.
  for(let j=0;j<13;j++){
    const a=2.39996*j,r=.371+1.148*((j*5)%11)/11;
    const x=12.49+Math.cos(a)*r,z=10.484+Math.sin(a)*r*1.51;
    const h=4.569+((j*7)%13)*.324,size=.158+.048*(j%4);
    drum(m.steel,x,10.118,z,.047,.056,.047,7);
    m.black.strut([x,h+.116,z],[x,10.117,z],.012,5);
    drum(m.brass,x,h+size+.029,z,.046,.115,.046,8);
    ellipse(m.lamp,x,h,z,size,size*1.07,size,14);
  }
  // The velvet queue line bows under its own weight. Its south end
  // leaves a 2.2 m wide approach from the accessible entrance.
  for(const [a,b] of [[8.701,10.362],[10.362,12.023]]) {
    const path=Array.from({length:11},(_,i):Vec3=>[10.047,.928-.17*Math.sin(i*pi/10),a+(b-a)*i/10]);
    m.black.chain(path,.042,5);
  }
  for (const z of [8.701,10.362,12.023]){
    drum(m.black,10.047,.046,z,.176,.092,.131,12);
    drum(m.black,10.047,.491,z,.021,.858,.021,8);
    ellipse(m.brass,10.047,.942,z,.053,.053,.053,8);
  }
  for(const x of [8.87,14.362])box(m.black,x,.204,14.662,.083,.407,.675);
  soft(m.taupe,11.631,.452,14.662,6.238,.141,.717,.056);
  soft(m.cognac,11.631,.618,14.881,2.936,.192,.261,.088);
  for (const h of [2.541,5.087,7.632])
    box(m.ash,18.134,h,10.544,.014,.017,4.884);
  potted(k,16.934,.003,6.655,1.445);
}

function lifts(k:IC) {
  const {m,box,span,drum}=k;
  // Glazed approach into an inset, wood-lined lift bank.
  span(m.marble,-5.881,3.469,-.021,0,-4.624,5.35);
  span(m.plaster,-5.89,3.439,4.493,4.744,-4.623,5.35);
  span(m.walnut,-5.886,-5.702,0,4.496,-4.561,5.412);
  span(m.walnut,3.223,3.424,0,4.496,-4.57,5.402);
  span(m.walnut,-5.877,3.426,0,4.496,-4.637,-4.396);
  box(m.lamp,-1.212,4.468,-4.147,9.031,.04,.082);
  for (const x of [-5.558,3.066]) {
    box(m.amber,x,4.474,.443,.068,.034,9.672);
    box(m.amber,x,.083,.49,.028,.031,9.56);
  }
  for (const x of [-4.179,-1.219,1.729]) {
    box(m.charcoal,x,2.228,-4.302,1.916,4.436,.153);
    for(const d of signs){
      box(m.black,x+d*.374,1.309,-4.207,.737,2.614,.081);
      box(m.steel,x+d*.762,1.328,-4.122,.042,2.65,.118);
    }
    box(m.lamp,x,2.739,-4.189,1.471,.036,.05);
    box(m.black,x,3.277,-4.19,.302,.198,.042);
    k.text(m.lamp,'1',x,3.27,-4.162,.045,.129);
    box(m.black,x+1.079,1.18,-4.344,.117,.387,.093);
    box(m.lamp,x+1.079,1.163,-4.287,.054,.033,.021);
  }
  box(m.charcoal,-1.145,.396,.652,2.172,.773,1.027);
  box(m.black,-1.138,.801,.654,2.28,.089,1.12);
  vase(k,-1.141,.846,.661,1.76);
  for(let i=0;i<3;i++)for(let j=0;j<2;j++) {
    const x=-4.69+3.491*i;
    downlight(k,x,4.491,-2.677+5.634*j);
  }
  for (const x of [-4.991,2.517]){
    box(m.walnut,x,2.217,5.318,1.734,4.427,.713);
    box(m.black,x,.164,5.307,1.741,.31,.724);
    drum(m.brass,x,2.119,5.737,.072,.951,.072,10);
    drum(m.lamp,x,2.145,5.787,.047,.729,.047,8);
  }
  box(m.plaster,-1.163,4.877,5.329,9.353,1.086,.418);
  box(m.plaster,1.456,5.086,10.663,3.979,.573,10.636);
  box(m.amber,3.341,4.791,10.668,.071,.028,9.943);
}

// Mirror panels in a dropped bronze-lined ceiling above the drink island.
function ceiling(k:IC) {
  const {m,box}=k;
  box(m.plaster,-13.419,4.623,10.592,26.131,.49,10.691);
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){
    box(m.bronze,-15.781+2.294*i,4.342,8.173+j*2.306,2.268,.063,2.274);
  }
  for(const s of signs){
    const z=10.481+3.548*s;
    box(m.brass,-10.054,4.219,z,14.034,.207,.117);
    box(m.lamp,-10.054,4.11,z,13.978,.029,.067);
    box(m.amber,-21.809,4.33,10.481+4.766*s,8.872,.029,.082);
    const x=-10.064+s*7.033;
    box(m.brass,x,4.219,10.481,.117,.207,7.194);
    box(m.lamp,x,4.11,10.481,.071,.029,7.171);
  }
  for (const z of [6.482,14.598]) for(let i=0;i<9;i++)downlight(k,-24.7+i*2.945,4.377,z);
}

function lounge(k:IC) {
  const {m,box,drum,ellipse,soft}=k;
  box(m.walnut,-26.273,2.177,10.616,.153,4.383,10.641);
  box(m.bronze,-16.012,2.196,5.415,20.532,4.416,.162);
  for(let i=0;i<15;i++){
    const x=-25.56+i*1.37;
    box(m.black,x,2.144,5.51,.018,4.313,.022);
    if(i%3===0)box(m.brass,x,2.143,5.529,.013,4.31,.015);
  }
  box(m.amber,-16.027,.063,5.509,20.501,.041,.023);
  box(m.amber,-16.054,4.332,5.517,20.492,.045,.028);
  for(const x of [-19.277,-10.169]){
    prints(k,x,2.185,5.538,0,.771);
    box(m.ash,x,3.235,5.771,.971,.049,.411);
    box(m.lamp,x,3.207,5.899,.842,.023,.045);
  }
  for (const x of [-16.86,-6.3]){
    box(m.walnut,x,2.173,14.896,.935,4.342,.881);
    for(const s of signs){
      box(m.brass,x+s*.233,2.34,14.43,.047,.731,.062);
      drum(m.lamp,x+s*.233,2.347,14.368,.043,.614,.043,8);
    }
    drum(m.brass,x-.565,.947,14.189,.033,1.781,.026,10);
    ellipse(m.lamp,x-.565,1.926,14.189,.249,.249,.249,14);
  }
  box(m.shadow,-10.872,.089,9.634,5.239,.179,1.006);
  box(m.charcoal,-10.872,.547,9.634,5.427,.77,1.171);
  box(m.amber,-10.872,.916,9.634,5.493,.034,1.194);
  box(m.charcoal,-10.872,.993,9.634,5.691,.123,1.299);
  box(m.brass,-10.914,1.292,9.679,4.638,.073,.511);
  for(const x of [-12.861,-8.957]) box(m.brass,x,1.15,9.679,.044,.299,.388);
  vase(k,-11.722,1.333,9.599,1.566);
  for (let i=0;i<4;i++) cup(k,-10.765+i*.287,1.33,9.616,.963);
  for (const x of [-13.295,-12.725]){
    drum(m.glass,x,1.373,9.193,.139,.621,.138,12);
    drum(x< -13?m.amber:m.walnut,x,1.258,9.194,.128,.38,.128,12);
    drum(m.black,x,1.697,9.193,.153,.047,.153,12);
    m.steel.strut([x,1.206,9.179],[x,1.206,8.94],.027,6);
  }
  // Daylight seating by the front window and a small bay to the west.
  for(const x of [-13.878,-12.78]){
    armchair(k,m.graphite,x,.001,13.979,pi);
    coffeeTable(k,x,0,12.952,.367,.497,m.oak);
    cup(k,x,.494,12.923);
  }
  sofa(k,m.cognac,-9.575,0,14.436,pi,2.54,m.ash);
  armchair(k,m.cognac,-8.229,.001,12.499,1.003);
  coffeeTable(k,-9.668,.002,13.05,.48,.463,m.walnut);
  vase(k,-9.766,.465,13.062,.652);
  soft(m.graphite,-3.109,.313,13.596,3.373,.47,1.08,.21,0);
  soft(m.graphite,-2.568,.733,13.952,2.332,.521,.411,.179);
  for(const x of [-22.879,-19.451]) {
    for (const z of [9.779,13.883]) {
      coffeeTable(k,x,0,z,.643,.746,m.oak);
      for(const s of signs) armchair(k,m.taupe,x+s*1.021,.002,z,s*pi/2,.867);
      vase(k,x,.744,z,.652);
    }
  }
  potted(k,-15.099,.002,6.281,1.462);
  potted(k,-7.458,.001,6.371,1.145);
  potted(k,-24.886,.001,14.771,1.11);
  ceiling(k);
}

export function lobby(k:IC) {
  const {m,span}=k;
  span(m.marble,-26.386,20.014,-.021,0,5.35,16);
  // This short threshold is flush with the paving at 0. Side-passage
  // width is 1.56 m and the glass door is parked against its own jamb.
  span(m.charcoal,1.85,3.47,.001,.012,15.689,16.252);
  lifts(k);
  reception(k);
  lounge(k);
}
