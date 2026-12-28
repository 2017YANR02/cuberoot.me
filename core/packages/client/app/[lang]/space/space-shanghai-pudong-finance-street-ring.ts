import { arrow, crossing, kerbRun, lanes, line, ramp, stopBar, turn, walk } from './space-shanghai-pudong-finance-street-grade';
import { bollard, cabinet, drain, lamp, seat, seasons, sign, signal } from './space-shanghai-pudong-finance-street-fittings';
import { pavement, sides, type Streets } from './space-shanghai-pudong-finance-street-kit';
import { avenue, bed, boxes, grove, hedge, tree } from './space-shanghai-pudong-finance-street-trees';

// Keep the surveyed walks and bridge, including their dropped crossings.
// Only the verges, pedestrian links and approaches are in this group.
function north(k:Streets) {
  const {ring:r,yincheng:y,park:w,m}=k;
  const approach=walk(k,{road:y,from:181.5,to:243.84,side:1,edge:5.78,width:4.674,
    drops:[[192.08,2.812],[208.43,1.366]]});
  const returnWalk=walk(k,{road:r,from:14.12,to:34.13,side:-1,edge:5.78,width:5.223,drops:[[34.09,2.92]]});
  turn(k,approach.start,returnWalk.start);
  avenue(k,y,7.01,[184.7,198.1,215.3,223.6,232.6,240.1],3.716,'maple');
  avenue(k,r,-6.982,[17.7,25.9],3.682);
  lamp(k,y,204.42,6.492);
  sign(k,y.at(188.423,6.682),y.angle(188.423),'yincheng');
  seasons(k,r.at(21.4,-8.337),pavement);
  // The pedestrian cut at the northeast corner passes around the Hang Seng
  // forecourt, then joins 965030368 just beyond the first crossing.
  k.slab(m.grass,[[314.38,1222.11],[313.17,1228.35],[312.47,1233.55],
    [312.94,1238.16],[307.57,1230.25],[304.32,1225.25],[305.63,1222.25],
    [316.45,1213.79],[319.01,1215.06]],-.359,.094);
  tree(k,[311.22,1227.462],.111,3.224,.859,'maple');
  hedge(k,[306.56,1225.16],[309.11,1229.49],.11,1.317,.694,true);
  kerbRun(k,r,36.97,48.6,-1,5.788,7.357,m.kerb,.126);
  boxes(k,r,37.625,47.693,-6.296,.126);
  kerbRun(k,r,52.987,82.681,-1,5.788,7.018,m.grass,.122);
  bed(k,r,53.15,82.534,-6.464,1.027,.389,true,.176);
  grove(k,r,-6.46,[55.73,68.35,77.773],3.288,.186);
  kerbRun(k,r,82.856,118.248,-1,5.791,6.317,m.kerb,.097);
  boxes(k,r,84.7,96.231,-6.033,.097);
  lamp(k,r,99.43,-6.034,.097);
  sign(k,r.at(104.51,-6.048),r.angle(104.51),'ring',.097);
  // Original crossNorth supplies the paint on each carriageway and the
  // park supplies the central refuge. Preserve the clear width in between.
  crossing(k,r,34.09,6.173,4.667,false);
  crossing(k,w,29.87,6.053,4.667,false);
  signal(k,r,30.969,-6.205,.031);
  signal(k,w,33.771,6.353,.104);
  signal(k,y,195.644,6.462,.083);
  lamp(k,r,14.695,-6.174);
  for(const [s,d] of [[30.17,-8.31],[38.787,-8.015]])bollard(k,r.at(s,d),.024);
  lanes(k,r,10.744,29.362,-1);
  lanes(k,w,8.134,26.409,1);
  lanes(k,y,196.044,234.194,1);
  stopBar(k,r,38.217,-5.505,5.471);
  stopBar(k,w,25.685,-5.503,5.484);
  for(const d of [-3.588,0,3.588]){
    arrow(k,r,47.496,d);arrow(k,w,17.947,d);
  }
}

function landscapedMedian(k:Streets) {
  const {park:w,ring:r,m}=k;
  // The tunnel approach is also an active surface traffic track in the
  // original city. Use only the 2 to 3.7 m gap to the next carriageway.
  kerbRun(k,r,11.07,28.762,1,6.173,19.48,m.grass,.132);
  bed(k,r,11.579,28.31,7.94,2.835,.38,true,.191);
  bed(k,r,11.579,28.31,17.72,2.835,.38,true,.191);
  grove(k,r,12.818,[14.336,21.978,26.946],3.027,.142);
  // The split between the two alignments narrows towards the overpass.
  for(const [a,b,d,width] of [[40.347,82.181,17.84,2.244],[82.31,137.228,17.46,1.994],
    [137.355,168.814,17.123,1.667],[168.942,195.154,16.674,1.353]]) {
    bed(k,r,a,b,d,width,.541,true,.228);
    line(k,m.yellow,r,a,b,d-width/2-.184,.131,.032);
    line(k,m.yellow,r,a,b,d+width/2+.181,.132,.032);
  }
  // Low flowers keep the line of sight into the tunnel open.
  for(const s of [43.774,76.56,111.707,147.612,180.371]) {
    const d=s<82.21?17.84:s<137.31?17.46:s<168.81?17.123:16.674;
    lamp(k,r,s,d,.229);
  }
  for(const s of [49.187,58.275,69.461,86.659,96.921,105.04,118.924,127.725,139.9,155.13,165.188]){
    const d=s<82.21?17.84:s<137.31?17.46:17.123;
    tree(k,r.at(s,d),.246,2.219,r.angle(s),'privet',true);
  }
  for(const [a,b] of [[37.37,130.426],[138.081,302.07]])lanes(k,w,a,b,1);
  for(const [a,b] of [[39.164,124.637],[136.117,234.31],[254.491,329.81]])lanes(k,r,a,b,-1);
  // Westbound slips and the diverging new tunnel are already visible on
  // the base. Add lane dashes only where their tracks are distinct.
  for(const lateral of [-1.758,1.758])for(let s=46;s<184;s+=9.26)
    line(k,m.white,r,s,s+3.154,10.663+lateral,.133);
  for(const offset of [-9.046,-12.584,-17.694,-21.262]){
    for(let s=237;s<297;s+=9.161)line(k,m.white,w,s,s+3.04,offset,.131);
  }
  for(const s of [71.27,122.28,174.511,230.615,282.67]){
    for(const d of [-3.57,0,3.57]) {
      arrow(k,r,s,d);arrow(k,w,s+1.014,d);
    }
  }
}

function westBank(k:Streets) {
  const {park:r,m}=k;
  kerbRun(k,r,33.235,179.377,1,5.825,9.113,m.grass,.104);
  kerbRun(k,r,33.235,179.377,1,5.789,6.067,m.kerb,.151);
  for(const [a,b] of [[33.528,61.123],[63.718,105.539],[108.242,142.367],[146.733,176.443]]) {
    bed(k,r,a,b,7.904,1.819,.711,false,.177);
  }
  for(const [a,b] of [[41,57],[80,95],[124,139],[153,169]])boxes(k,r,a,b,6.627,.104);
  grove(k,r,7.942,[38.5,46.73,54.13,67.12,75.903,84.242,92.727,101.689,
    111.161,119.424,127.87,137.334,149.176,157.819,166.632,174.117],4.391,.192);
  for(const s of [37.002,70.83,104.444,141.142,176.258])lamp(k,r,s,6.47,.104);
  for(const s of [43.64,88.5,121.72,163.51,221.09,259.34,288.5])drain(k,r,s,5.75);
}

function entrances(k:Streets) {
  const {ring:r,link}=k;
  bed(k,r,97.141,122.23,-13.735,6.328,.551,false,.187);
  grove(k,r,-13.069,[100.884,109.776,118.148],4.185,.201);
  hedge(k,r.at(98.011,-15.716),r.at(120.725,-15.716),.211,1.097,.473,true);
  // Huaneng's two mapped paths frame one shared, unobstructed entry.
  bed(k,r,136.13,181.438,-11.287,3.273,.596,false,.168);
  bed(k,r,200.122,224.67,-11.775,2.763,.553,true,.168);
  grove(k,r,-11.267,[140.19,149.718,158.46,166.652,176.344],3.949,.187);
  grove(k,r,-11.884,[203.643,212.744,221.987],3.769,.187);
  for(const s of [145.22,172.035,218.532])lamp(k,r,s,-9.874,.158);
  kerbRun(k,r,181.567,199.987,-1,9.241,13.026,k.m.paving,.02);
  ramp(k,[401.166,1380.144],[409.947,1375.157],2.335);
  for(const s of [180.87,199.98])bollard(k,r.at(s,-9.117),.024);
  // This is the break in the Huaneng / Hang Seng access lane. A short
  // flush apron bridges the 4 m gap in the granite path.
  ramp(k,link.at(7.014,-3.016),link.at(7.014,3.026),2.807);
  for(const s of [118.514,163.84,208.503,269.213,310.259])drain(k,r,s,-5.75);
  // The bank canopy extends over the curved drop-off. Keep that entire
  // bay free of lamps and tree canopies, including the existing door view.
  bed(k,r,276.83,325.847,-10.618,1.193,.524,false,.176);
  grove(k,r,-10.626,[279.129,287.47,295.805,304.886,313.54,321.26],3.263,.188);
  lamp(k,r,284.526,-10.213,.176);
  lamp(k,r,318.364,-10.247,.176);
  k.slab(k.m.paving,[r.at(251.236,-9.517),r.at(260.88,-9.517),r.at(262.49,-15.577),
    r.at(260.34,-19.037),r.at(254.543,-17.799),r.at(251.236,-12.832)],-.35,.023);
  ramp(k,[435.384,1436.63],[451.361,1440.473],2.845);
  ramp(k,r.at(62.27,-8.966),r.at(62.27,-10.356),2.511);
  for(const s of [262.1,268.54])bollard(k,r.at(s,-9.235),.024);
}

// Local access between the two towers. The southern strip follows the
// diagonal against the rear service court rather than extending into it.
function crossLane(k:Streets) {
  const {link:r,m}=k;
  walk(k,{road:r,from:9.051,to:93.746,side:-1,edge:2.038,width:3.269,drops:[[31.402,2.626]],guide:false});
  walk(k,{road:r,from:9.133,to:93.884,side:1,edge:2.039,width:3.477,guide:false});
  for(const d of [-3.683,3.651])ramp(k,r.at(93.531,d),r.at(94.944,d),2.926);
  ramp(k,r.at(8.467,-3.486),r.at(10.11,-3.486),2.512);
  ramp(k,r.at(8.269,3.464),r.at(10.173,3.464),2.618);
  for(const [a,b] of [[12.582,28.166],[36.132,67.02],[70.482,91.123]]) {
    bed(k,r,a,b,-7.928,4.728,.439,false,.177);
  }
  grove(k,r,-7.631,[16.244,23.953,39.472,47.833,55.613,63.766,74.185,82.232,89.117],4.027,.198);
  kerbRun(k,r,21.93,82.41,1,5.587,15.564,m.grass,.094);
  for(const [a,b] of [[24.612,40.737],[45.981,61.318],[70.652,80.472]]) {
    bed(k,r,a,b,7.271,2.965,.648,true,.172);
  }
  grove(k,r,11.903,[25.231,32.631,40.957,48.11,55.893,63.254,71.447,78.133],4.298,.109);
  avenue(k,r,2.926,[14.331,31.771,51.476,69.799,85.535],3.289,'maple');
  for(const side of sides)for(const s of (side>0?[21.956,61.553,90.291]:[13.518,46.747,81.634]))lamp(k,r,s,side*2.522,pavement,false);
  for(const s of [42.887,66.151]){
    k.box(m.paving,r.at(s,7.126),r.angle(s),.108,3.775,.137,2.985);
    seat(k,r.at(s,7.491),r.angle(s)+Math.PI,.1765);
  }
  cabinet(k,r.at(65.564,-4.744),r.angle(65.564),pavement);
  for(const s of [16.856,77.675])drain(k,r,s,2.05);
}

export function ringRoad(k:Streets) {
  north(k);
  landscapedMedian(k);
  westBank(k);
  entrances(k);
  crossLane(k);
}
