import { arrow, crossing, divided, kerbRun, ramp, stopBar, turn, walk } from './space-shanghai-pudong-finance-street-grade';
import { bollard, cabinet, drain, lamp, seat, seasons, sign, signal, stopShade } from './space-shanghai-pudong-finance-street-fittings';
import { flush, pavement, sides, type Direction, type Road, type Streets } from './space-shanghai-pudong-finance-street-kit';
import { bed, grove, hedge, tree } from './space-shanghai-pudong-finance-street-trees';

// The eastern end of the existing overpass site already has both stairs,
// a folded landing, the bus stop pole, two zebras and part of each footway.
function approach(k:Streets) {
  const {dong:r,m}=k;
  crossing(k,r,8.18,4.743,3.081,false);
  crossing(k,r,53.75,4.781,3.661,false);
  divided(k,r,11.324,50.229,4);
  divided(k,r,57.382,93.574,4);
  stopBar(k,r,11.073,-3.827,-.23);
  stopBar(k,r,50.862,.227,3.802);
  stopBar(k,r,56.739,-3.818,-.214);
  for(const s of [18.231,65.438])arrow(k,r,s,-1.949);
  for(const s of [42.37,83.251])arrow(k,r,s,1.949);
  // The two small triangular verges are clipped to the existing curved
  // walk and the stair stringers at the overpass. No new crossing stripes.
  k.slab(m.grass,[r.at(11.191,4.131),r.at(32.643,4.131),r.at(31.736,4.819),
    r.at(23.592,7.36),r.at(18.98,9.468),r.at(11.832,12.772)],-.36,.118);
  k.slab(m.grass,[r.at(11.151,-4.13),r.at(17.797,-4.13),r.at(17.797,-9.367),
    r.at(14.163,-9.753),r.at(11.151,-10.371)],-.36,.113);
  kerbRun(k,r,11.078,31.886,1,4.056,4.302,m.kerb,.149);
  kerbRun(k,r,11.036,17.97,-1,4.047,4.316,m.kerb,.15);
  hedge(k,r.at(11.963,5.227),r.at(25.847,5.227),.126,1.451,.419,true);
  hedge(k,r.at(11.917,-5.227),r.at(17.467,-5.227),.126,1.328,.547,true);
  tree(k,r.at(14.587,8.313),.124,3.32,r.angle(15),'maple');
  tree(k,r.at(21.697,6.636),.124,2.77,r.angle(22),'privet',true);
  tree(k,r.at(14.325,-7.503),.125,3.262,r.angle(14));
  signal(k,r,11.626,-4.584,.113);
  signal(k,r,11.627,4.674,.118);
  lamp(k,r,18.41,4.571,.118);
  // The wide end of this forecourt is set back from the bus stop pole.
  // Keep the boarding edge, curb ramp and original approach pavement open.
  kerbRun(k,r,58.31,66.567,-1,7.893,11.542,m.paving,.091);
  stopShade(k,r.at(62.419,-9.213),r.angle(62),.091);
  bed(k,r,52.132,58.166,-9.723,2.713,.529,true,.179);
  bed(k,r,66.691,84.031,-9.71,2.251,.655,false,.181);
  grove(k,r,-9.78,[55.43,69.433,77.615],3.786,.194);
  signal(k,r,49.235,-4.768,.024);
  signal(k,r,56.641,4.523,.138);
  for(const s of [16.913,44.144,64.318,79.688])drain(k,r,s,-4);
  for(const d of [-5.841,-7.134])bollard(k,r.at(50.991,d),.024);
}

// The two streets are built in separate batches but share the same section
// at each joint. Return ends face the intersection, in the direction in
// which the granite edge would have continued.
function joint(r:Road,s:number,side:Direction,edge:number,width:number,south:boolean,rise:number) {
  return {a:r.at(s,side*edge),b:r.at(s,side*(edge+width)),angle:r.angle(s)+(south?Math.PI:0),rise};
}

export const jinNorth=239.511,jinSouth=259.774,pudongNorth=233.247,pudongSouth=255.921;
export const pudongWalk=5.543;

function bankSide(k:Streets) {
  const {dong:r,jin:j}=k;
  // Taper back to the old (24 mm) landings, avoiding coplanar joints.
  const north=walk(k,{road:r,from:78.083,to:90.948,side:-1,edge:4.031,width:3.595,
    drops:[[78.194,.614],[89.054,1.711]]});
  const south=walk(k,{road:r,from:54.292,to:90.948,side:1,edge:4.031,width:3.595,
    drops:[[54.713,.539],[89.054,1.711]]});
  turn(k,north.end,joint(j,jinNorth,1,3.03,3.07,false,1),false);
  turn(k,south.end,joint(j,jinSouth,1,3.03,3.07,true,0),false);
  // The service road at the World Finance lot turns out just short of the
  // corner. Its front edge and the original granite bank stair stay clear.
  bed(k,r,56.184,86.451,8.607,1.647,.642,true,.177);
  grove(k,r,8.758,[58.383,66.661,74.271,82.726],3.643,.194);
  lamp(k,r,73.697,4.653);
  sign(k,r.at(84.274,-4.68),r.angle(84),'dong');
  cabinet(k,r.at(80.403,7.153),r.angle(80)+Math.PI,pavement);
  crossing(k,r,89.054,4.197,2.807,false);
  stopBar(k,r,93.727,.202,3.83);
}

function huaxia(k:Streets) {
  const {dong:r,jin:j,pudong:b}=k;
  const north=walk(k,{road:r,from:110.782,to:181.662,side:-1,edge:4.031,width:3.595,
    drops:[[112.963,1.614],[128.27,2.813],[155.6,2.843],[181.662,.68]]});
  const south=walk(k,{road:r,from:110.782,to:181.662,side:1,edge:4.031,width:3.595,
    drops:[[112.963,1.614],[155.6,1.816],[181.662,.68]]});
  turn(k,north.start,joint(j,jinNorth,-1,3.03,3.07,false,1),false);
  turn(k,south.start,joint(j,jinSouth,-1,3.03,3.07,true,0),false);
  turn(k,north.end,joint(b,pudongNorth,1,5.78,pudongWalk,false,0),false);
  turn(k,south.end,joint(b,pudongSouth,1,5.78,pudongWalk,true,0),false);
  crossing(k,r,112.963,4.196,2.751,false);
  // OSM 1300190779. The striped surface is already part of crossNorth.
  crossing(k,r,189.03,6.783,2.781,false);
  for(const d of sides){
    ramp(k,r.at(188.995,5.562*d),r.at(184.211,5.562*d),3.396);
    divided(k,r,d<0?115.367:159.092,d<0?152.354:186.194,4);
  }
  stopBar(k,r,186.053,.228,3.813);
  stopBar(k,r,109.733,-3.823,-.212);
  for(const s of [120.634,169.347]) {
    arrow(k,r,s,-1.931);arrow(k,r,s+5.66,1.938);
  }
  // Keep the mapped passage to the New Shanghai entrance and the path on
  // the far side of the Huaxia service drive exactly at carriageway level.
  ramp(k,r.at(155.6,7.571),[558.634,1355.862],2.227);
  ramp(k,r.at(155.6,-7.479),[542.4,1332.2],2.175);
  for(const [a,b] of [[110.53,125.28],[131.468,139.527],[142.581,152.144],[159.471,178.308]])
    bed(k,r,a,b,-9.437,3.254,.644,false,.173);
  grove(k,r,-9.441,[113.713,121.45,134.012,144.127,150.287,163.879,172.381],3.826,.188);
  for(const [a,b] of [[109.55,153.052],[158.196,179.568]])bed(k,r,a,b,8.988,2.337,.491,true,.186);
  grove(k,r,9.149,[113.397,121.998,130.631,139.552,148.019,161.672,170.295,177.489],3.822,.203);
  for(const s of [124.235,162.217])lamp(k,r,s,-4.728);
  for(const s of [118.353,151.476,178.311])lamp(k,r,s,4.666);
  for(const s of [119.51,148.323,172.01]){
    drain(k,r,s,4);drain(k,r,s+1.146,-4);
  }
  sign(k,r.at(174.282,-4.729),r.angle(174.282),'dong');
  for(const d of sides) {
    signal(k,r,185.729,4.813*d,flush);
    bollard(k,r.at(155.6+1.882*d,7.222),flush);
  }
  // Two inset seats on a shaded waiting apron. Its narrow wrought returns
  // remain out of both driveway mouths.
  kerbRun(k,r,133.341,149.42,-1,11.141,13.25,k.m.paving,.152);
  for(const s of [136.45,146.45])seat(k,r.at(s,-12.721),r.angle(s),.152);
  kerbRun(k,r,139.659,142.439,-1,7.615,11.179,k.m.paving,.148);
  seasons(k,r.at(141.232,-12.014),.152);
}

export function dongchengRoad(k:Streets){
  approach(k);
  bankSide(k);
  huaxia(k);
}
