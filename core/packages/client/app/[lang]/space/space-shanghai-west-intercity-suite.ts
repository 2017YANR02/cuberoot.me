import { type IC, signs, pi } from './space-shanghai-west-intercity-kit';
import { cup, coffeeTable, downlight, prints, sofa, vase } from './space-shanghai-west-intercity-fittings';
import { bedroom, drape, television } from './space-shanghai-west-intercity-bedroom';
import { bathroom } from './space-shanghai-west-intercity-bath';

function landing(k:IC) {
  const {m,box,span}=k;
  // A short section of corridor is deliberately bounded by the return
  // walls. The room door is open against the wall, clear of the entrance.
  span(m.taupe,19.019,21.427,-.189,0,4.379,12.696);
  span(m.plaster,19.019,21.441,2.811,3.013,4.376,12.696);
  span(m.ash,18.963,19.144,0,2.871,4.371,12.695);
  for (const z of [4.403,12.602]) {
    box(m.ash,20.261,1.407,z,2.443,2.812,.163);
    box(m.walnut,20.296,1.17,z+(z<5?.109:-.109),1.28,2.339,.065);
    box(m.steel,20.697,1.058,z+(z<5?.143:-.143),.109,.41,.022);
  }
  for(let j=0;j<26;j++){
    const v=4.633+j*.307;
    box(m.graphite,20.23,.004,v,2.098,.007,.035,Math.sin(j*1.43)*.129);
    if(j%2===0)box(m.ash,20.31,.008,v+.088,1.889,.008,.087,.061);
  }
  span(m.ash,21.289,21.502,0,2.991,4.359,7.424);
  span(m.ash,21.289,21.502,0,2.991,8.618,15.991);
  span(m.ash,21.289,21.502,2.334,3.127,7.418,8.629);
  box(m.walnut,21.959,1.167,7.469,1.129,2.319,.064);
  box(m.black,22.393,1.148,7.51,.116,.371,.027);
  box(m.steel,22.33,1.154,7.559,.193,.031,.031);
  for(const z of [7.409,8.633])box(m.black,21.366,1.195,z,.33,2.387,.082);
  box(m.black,21.378,2.363,8.025,.33,.076,1.27);
  box(m.black,21.245,1.347,8.917,.116,.319,.174);
  box(m.lamp,21.184,1.357,8.921,.013,.017,.097);
  box(m.lamp,19.217,2.802,8.589,.067,.021,7.966);
  box(m.black,20.883,2.801,8.469,.06,.021,7.722);
  for(let i=0;i<4;i++)downlight(k,20.881,2.79,5.684+i*1.901,.056);
}

function envelope(k:IC) {
  const {m,box,span,slab,east}=k;
  // Clear plan is approximately 75 m². The deeper east reveal is clipped
  // to the measured oblique return and does not extend through the facade.
  const south=15.995,north=7.002,x=21.42;
  const plan:[number,number][]=[[x,north],[east(north),north],[east(south),south],[x,south]];
  slab(m.ash,plan,-.206,-.019);
  slab(m.plaster,plan,3.055,3.229);
  slab(m.oak,[[x,north],[east(north),north],[east(south),south],[25.34,south],[25.34,8.945],[x,8.945]],
    -.019,0);
  // Both finish zones share the same structural slab. The tile is a
  // continuous top skin so its seams do not reproduce the oak returns.
  m.ash.quad([x,0,8.945],[x,0,south],[25.34,0,south],[25.34,0,8.945],
    x,8.945,25.34,south);
  for (let i=0;i<6;i++)box(m.marble,23.41,.002,9.48+1.11*i,3.832,.003,.011);
  for (let i=0;i<3;i++)box(m.marble,21.951+1.088*i,.003,12.395,.01,.003,6.944);
  // Oak relief wall and working sockets in the salon.
  span(m.oak,21.33,east(7.101),0,3.059,6.99,7.133);
  for(let i=0;i<13;i++)box(m.walnut,21.696+i*.686,1.454,7.134,.009,2.899,.009);
  span(m.ash,21.456,25.421,0,3.066,8.899,9.02);
  span(m.plaster,25.301,25.472,0,3.071,8.926,10.443);
  span(m.plaster,25.301,25.472,0,3.071,11.718,15.995);
  span(m.plaster,25.301,25.472,2.395,3.071,10.438,11.72);
  span(m.plaster,26.612,east(11.1),0,3.056,10.917,11.123);
  span(m.oak,26.532,26.631,0,3.053,10.908,11.133);
  box(m.oak,25.356,1.193,12.357,.072,2.382,1.24);
  box(m.brass,25.317,1.177,11.843,.02,.31,.037);
  box(m.ash,25.477,1.397,13.884,.071,2.779,4.158);
  for (const x of [25.605,29.628])box(m.amber,x,2.981,13.552,.046,.052,4.686);
  box(m.amber,27.805,2.972,11.266,3.831,.046,.078);
  box(m.amber,27.761,2.972,15.757,3.939,.046,.084);
  box(m.amber,27.76,3.013,10.798,4.507,.048,.066);
  box(m.amber,23.548,3.012,7.221,4.151,.057,.059);
  for(const z of [7.75,10,11.964,15.004]) {
    downlight(k,24.461,3.055,z,.042);
    downlight(k,28.779,3.055,z,.042);
  }
  for (const j of [0,1,2,3,4])box(m.graphite,23.48,3.046,8.598+j*.026,2.23,.021,.014);
  // Concealed tracks and return panels above the continuous curtain glazing.
  box(m.plaster,25.713,2.901,15.853,8.401,.312,.275);
  box(m.plaster,30.075,2.905,11.439,.288,.299,8.848,.0567);
  box(m.black,25.733,2.738,15.796,8.317,.026,.047);
  box(m.black,30.007,2.739,11.439,.048,.027,8.487,.0567);
}

function salon(k:IC) {
  const {m,box,soft,drum}=k;
  sofa(k,m.cognac,27.59,.006,7.698,0,2.751,m.cognac);
  coffeeTable(k,27.61,.001,8.967,.486,.433,m.black);
  vase(k,27.619,.432,8.981,.859);
  prints(k,27.622,1.732,7.15,0,.638);
  television(k,28.415,1.463,10.855,1.646,pi);
  // Desk and rolling chair in the east corner.
  coffeeTable(k,29.514,0,10.144,.422,.749,m.marble);
  cup(k,29.512,.745,10.187,.884);
  vase(k,29.631,.746,10.417,.523);
  const x=28.731,z=10.093;
  soft(m.graphite,x,.47,z,.492,.117,.541,.053);
  soft(m.graphite,x-.206,.664,z,.096,.477,.54,.044,0,0,.094);
  drum(m.black,x,.3,z,.036,.3,.033,8);
  for(let i=0;i<5;i++){
    const t=2*pi*i/5;
    const u=x+.301*Math.sin(t),v=z+.301*Math.cos(t);
    m.black.strut([x,.176,z],[u,.079,v],.026,5);
    k.ellipse(m.black,u,.048,v,.048,.048,.041,7);
  }
  drape(k,30.173,7.507,.487,pi/2);
  drape(k,30.065,10.573,.42,-pi/2);
  // Beverage unit and small refrigerator by the entry.
  box(m.walnut,23.811,.429,7.471,1.928,.851,.64);
  box(m.marble,23.811,.872,7.493,1.964,.054,.682);
  box(m.black,24.317,.434,7.798,.833,.702,.026);
  box(m.steel,24.317,.73,7.828,.453,.029,.035);
  box(m.oak,23.359,.43,7.798,1.012,.744,.028);
  box(m.black,23.384,1.008,7.554,.639,.211,.361);
  for(const d of signs)cup(k,23.379+.13*d,1.113,7.542,.826);
  drum(m.steel,24.309,1.026,7.533,.104,.243,.091,11);
  drum(m.black,24.31,1.164,7.534,.097,.034,.099,12);
  box(m.black,24.452,1.045,7.523,.039,.173,.049);
  for(const y of [.964,1.115])box(m.black,24.431,y,7.524,.101,.023,.047);
  box(m.oak,23.823,1.976,7.317,1.936,.469,.371);
  box(m.lamp,23.824,1.728,7.431,1.828,.029,.057);
}

export function cornerSuite(k:IC) {
  landing(k);
  envelope(k);
  salon(k);
  bedroom(k);
  bathroom(k);
}
