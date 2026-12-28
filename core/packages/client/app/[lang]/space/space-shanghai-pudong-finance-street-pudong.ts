import { pudongNorth, pudongSouth, pudongWalk } from './space-shanghai-pudong-finance-street-dongcheng';
import { arrow, crossing, divided, kerbRun, lanes, ramp, stopBar, turn, walk } from './space-shanghai-pudong-finance-street-grade';
import { bollard, cabinet, drain, lamp, seat, sign, signal } from './space-shanghai-pudong-finance-street-fittings';
import { pavement, sides, type Streets } from './space-shanghai-pudong-finance-street-kit';
import type { lanesRoad } from './space-shanghai-pudong-finance-street-lanes';
import { avenue, bed, grove, hedge } from './space-shanghai-pudong-finance-street-trees';

type Yinzhou = ReturnType<typeof lanesRoad>;

// The inherited roads run beneath two different series of footways.
// On the west side the walking band is up to 10.6 m from the traffic axis.
// Keep that mapped line clear and put larger trees on the property side.
function west(k:Streets,{slim,wide}:Yinzhou) {
  const {pudong:r,upper:u,m}=k;
  const section={road:r,side:1,edge:5.78,width:pudongWalk} as const;
  walk(k,{...section,from:83.696,to:pudongNorth,drops:[[86.466,1.436],[178.106,1.637],[233.247,.928]]});
  const north=walk(k,{...section,from:pudongSouth,to:325.279,drops:[[255.921,.93],[296.371,1.748],[325.279,.896]]});
  const south=walk(k,{...section,from:343.073,to:373.92,drops:[[343.073,.929]]});
  turn(k,north.end,slim.end,false);
  turn(k,south.start,wide.end,false);
  crossing(k,u,90.711,4.791,3.227);
  for(const d of sides)ramp(k,u.at(88.532,d*4.108),u.at(90.769,d*4.108),2.996);
  stopBar(k,u,88.694,-2.884,2.882);
  for(const [a,b] of [[91.583,116.316],[119.531,147.81],[152.369,175.423],[180.628,211.326],
    [215.447,229.171],[260.783,289.367],[304.819,322.449],[346.324,370.237]]){
    bed(k,r,a,b,13.962,4.956,.591,a>245,.174);
  }
  grove(k,r,13.755,[94.514,103.306,112.361,121.948,130.238,139.264,146.014,
    155.339,163.603,172.71,182.945,191.497,200.451,208.681,217.148,225.826],4.253,.191);
  grove(k,r,14.414,[263.884,271.741,280.627,288.393,307.509,315.763,321.877,349.425,358.418,367.232],4.155,.189);
  // Between the two doors the field of view to the sculpture is entirely
  // open. The mapped path crosses the circulating drive to the stair foot.
  // Carry the paving down to the service lane. Only the crossing itself
  // runs on asphalt. The gardens stop on either side of the entrance view.
  kerbRun(k,r,266.757,323.195,1,11.235,19.147,m.paving,.027);
  for(const s of [294.511,298.328,301.539,304.079])
    k.flat(m.seam,r.at(s,11.364),r.at(s,19.058),.083,.032);
  for(const s of [290.417,303.831]) {
    for(const d of [13.429,16.665,18.532])bollard(k,r.at(s,d),.027);
  }
  ramp(k,r.at(296.328,11.043),[586.673,1374.948],2.249);
  ramp(k,[592.943,1371.643],[594.345,1379.294],2.188,.014);
  ramp(k,[594.579,1379.216],[590.275,1381.421],2.422);
  for(const d of sides)bollard(k,r.at(296.326+1.974*d,11.009),.032);
  ramp(k,r.at(86.469,11.12),[485.5,1192.5],2.191);
  ramp(k,r.at(178.113,10.883),[528.1,1272.8],2.409);
  // Lower planting between the shafts is recessed from the highway. Hold
  // the boarding area and both approaches to Dongcheng clear of planters.
  for(const [a,b] of [[94.763,119.819],[127.319,158.719],[187.23,211.78]]){
    bed(k,r,a,b,6.837,1.52,.487,false,.192);
  }
  for(const s of [90.972,123.434,161.583,197.754,226.345,292.37,318.393,349.374,367.892])lamp(k,r,s,6.533);
  lamp(k,r,263.76,6.087);
  for(const s of [104.138,151.016,191.785,222.048,267.481,311.952,355.202])drain(k,r,s,5.751);
  for(const s of [132.874,204.236,279.873,352.352])for(const d of [-3.621,0,3.621])arrow(k,r,s,d);
  for(const [a,b] of [[93.436,227.914],[260.922,321.746],[345.176,358.612]])lanes(k,r,a,b,1);
  stopBar(k,r,236.672,-5.341,5.44);
  stopBar(k,r,328.031,-5.407,5.407);
  sign(k,r.at(230.566,6.632),r.angle(230.566),'pudong');
  sign(k,r.at(261.665,6.106),r.angle(261.665),'pudong');
  cabinet(k,r.at(209.878,10.937),r.angle(209.878)+Math.PI,pavement);
  for(const s of [117.864,149.945,212.989]){
    kerbRun(k,r,s-1.271,s+1.27,1,11.345,13.133,m.paving,.139);
    seat(k,r.at(s,12.447),r.angle(s)+Math.PI,.139);
  }
}

function east(k:Streets) {
  const {east:r,eastDong:d}=k;
  const north=walk(k,{road:r,from:99.271,to:232.664,side:-1,edge:5.78,width:6.983,
    drops:[[107.421,1.37],[155.889,1.28],[232.664,.833]]});
  const south=walk(k,{road:r,from:254.668,to:316.274,side:-1,edge:5.78,
    width:s=>s<=293.721?6.983:s<300.247?6.983-(s-293.721)*.684:2.519,
    breaks:[293.721,300.247],drops:[[254.668,.952],[271.847,1.336],[304.617,1.634]]});
  const out=walk(k,{road:d,from:15.719,to:43.618,side:-1,edge:3.03,width:3.435,drops:[[15.719,1.04]]});
  const back=walk(k,{road:d,from:15.719,to:43.618,side:1,edge:3.03,width:3.43,drops:[[15.719,1.04]]});
  turn(k,north.end,out.start,false);
  turn(k,south.start,back.start,false);
  // 1300190781 is the other existing zebra. The westbound street here
  // measures 6 m, narrower than the 8 m at the bank interchange.
  crossing(k,d,11.371,5.601,2.276,false);
  for(const side of sides)ramp(k,d.at(11.335,4.668*side),d.at(15.863,4.668*side),2.659);
  stopBar(k,d,13.818,-2.727,2.725);
  divided(k,d,14.357,43.472,3);
  arrow(k,d,24.416,-1.46);
  arrow(k,d,36.457,1.462);
  for(const side of sides){
    signal(k,d,14.317,3.697*side,.024);
    lamp(k,d,30.713,3.647*side,pavement,false);
    avenue(k,d,side*3.945,[20.887,27.986,36.236],3.343,'maple');
  }
  for(const [a,b] of [[110.084,144.936],[147.624,153.56],[158.339,188.441],
    [191.713,221.728],[258.836,269.712],[274.175,291.433]])bed(k,r,a,b,-7.943,3.366,.524,false,.179);
  grove(k,r,-7.933,[112.305,120.318,128.438,136.403,143.175,150.394,160.182,
    168.521,177.322,185.498,194.056,202.181,210.891,219.24,261.129,268.48,
    276.443,283.391,289.704],3.98,.193);
  for(const s of [103.768,138.529,171.86,203.537,228.622,257.769,286.048,311.341])lamp(k,r,s,-6.036);
  for(const s of [123.617,168.515,214.34,265.474,299.731])drain(k,r,s,-5.75);
  for(const s of [114.928,201.537,262.145,299.143])for(const u of [-3.563,0,3.563])arrow(k,r,s,u);
  for(const [a,b] of [[101.415,235.816],[251.196,314.992]])lanes(k,r,a,b,-1);
  stopBar(k,r,250.35,-5.486,5.436);
  // Openings to 965047396 and 965047397 are outside the planting band.
  // The latter meets the Jin Sui pavement beyond the lamp line.
  ramp(k,r.at(304.612,-8.073),[631.394,1360.905],2.039);
  sign(k,d.at(17.916,3.829),d.angle(17.916),'dong');
}

export function pudongRoad(k:Streets,yin:Yinzhou) {
  west(k,yin);
  east(k);
}

// Along way 965047386 a second row turns the corner behind the bank,
// offset from both private doorways and the road through the gardens.
export function huaxiaWalk(k:Streets) {
  const {huaxia:r,m}=k;
  walk(k,{road:r,from:2.357,to:147.984,side:1,edge:-1.791,width:3.582,guide:false,
    drops:[[2.357,.651],[82.044,1.264],[147.984,.794]]});
  ramp(k,r.at(147.911),r.at(150.627),2.368);
  for(const [a,b] of [[4.683,24.469],[32.611,56.08],[61.043,78.749],
    [86.284,115.823],[123.163,136.796]])bed(k,r,a,b,-4.616,5.084,.472,false,.188);
  grove(k,r,-4.424,[7.375,15.29,22.273,34.437,43.837,52.418,64.041,72.892,77.722,
    88.351,97.866,106.45,114.475,126.864,134.33],3.716,.204);
  for(const s of [13.773,49.532,96.559,133.183])lamp(k,r,s,1.328,pavement,false);
  for(const s of [35.447,68.433,96.703,126.488]){
    kerbRun(k,r,s-2.971,s+2.971,1,1.832,4.383,m.paving,.138);
    seat(k,r.at(s,3.184),r.angle(s)+Math.PI,.138);
  }
  hedge(k,r.at(40.38,4.309),r.at(61.663,4.309),.101,1.703,.601,true);
  kerbRun(k,r,39.784,62.238,1,3.268,5.361,m.grass,.091);
}
