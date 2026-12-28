import { between, type Point } from './space-shanghai-block';
import { jinNorth, jinSouth } from './space-shanghai-pudong-finance-street-dongcheng';
import { arrow, crossing, divided, ramp, stopBar, turn, walk } from './space-shanghai-pudong-finance-street-grade';
import { bollard, cabinet, drain, lamp, seat, sign } from './space-shanghai-pudong-finance-street-fittings';
import { along, heading, pavement, sides, type Streets } from './space-shanghai-pudong-finance-street-kit';
import { avenue, bed, grove, hedge, tree } from './space-shanghai-pudong-finance-street-trees';

// Jinzhou changes bearing in front of each drop-off. Positions are measured
// along the three original ways, including their common Dongcheng junction.
const narrow={edge:3.03,width:3.07};
function north(k:Streets) {
  const {jin:r}=k;
  walk(k,{road:r,from:22.022,to:jinNorth,...narrow,side:1,drops:[
    [28.54,1.524],[95.42,2.649],[137.41,2.681],[173.41,2.551],[207.43,1.447],[225.51,2.641],[236.061,1.555]]});
  walk(k,{road:r,from:25.768,to:jinNorth,...narrow,side:-1,drops:[
    [56.436,4.374],[86.731,2.891],[147.59,2.74],[167.221,2.572],[196.204,2.834],[236.061,1.555]]});
  crossing(k,r,236.061,3.153,2.669,false);
  k.slab(k.m.paving,[r.at(205.48,6.089),r.at(205.48,13.108),r.at(209.408,13.108),r.at(209.408,6.089)],-.354,.023);
  ramp(k,r.at(207.414,5.987),[467.528,1345.924],2.364);
  // Preserve the separate two-way entries of Hang Seng, Huaneng and Huaxia.
  for(const [a,b] of [[24.23,50.34],[62.985,83.18],[98.574,134.311],[140.68,144.515],
    [150.824,164.361],[176.643,192.521],[199.849,221.731],[229.091,234.113],[238.778,243.347]]) {
    divided(k,r,a,b,3);
  }
  for(const s of [119.423,211.433]){
    arrow(k,r,s,1.464);arrow(k,r,s+2.16,-1.464);
  }
  stopBar(k,r,243.516,.142,2.797);
  // Stagger large trees and inset grilles. On the eastern side the short
  // trees are aligned with the dropped kerb of the diagonal service road.
  for(const [a,b] of [[32.528,91.428],[99.307,131.172],[144.256,169.677],
    [177.33,205.353],[209.653,221.912],[229.234,237.719]])bed(k,r,a,b,8.368,4.081,.523,false,.179);
  for(const [a,b] of [[29.357,48.75],[63.482,82.983],[90.288,142.932],
    [151.43,162.782],[171.629,192.391],[200.577,236.779]])bed(k,r,a,b,-7.923,3.451,.538,false,.182);
  grove(k,r,8.107,[35.357,43.952,52.018,60.917,69.658,78.76,87.853,
    102.652,111.738,120.459,128.635,147.619,156.243,165.868,180.821,189.394,
    197.836,213.159,220.047,231.913],3.992,.198);
  grove(k,r,-7.938,[32.196,39.552,46.035,66.064,73.939,80.543,
    93.477,102.252,110.649,119.279,127.479,135.283,142.129,153.146,
    160.828,175.136,182.056,189.336,203.569,212.927,221.931,230.972],3.658,.198);
  for(const s of [42.111,76.51,112.251,153.453,188.606,218.177])lamp(k,r,s,3.517,pavement,false);
  for(const s of [34.311,68.197,103.39,139.091,177.623,209.038,232.631])lamp(k,r,s,-3.515,pavement,false);
  for(const s of [74.737,126.136,157.712,184.367,216.346]){
    drain(k,r,s,3);drain(k,r,s-2.037,-3);
  }
  sign(k,r.at(231.769,3.681),r.angle(231.769),'jin');
  cabinet(k,r.at(105.931,-3.941),r.angle(105.931)+Math.PI,pavement);
  for(const d of sides)bollard(k,r.at(207.405+1.506*d,5.646),.025);
}

// A small shaded seating court on the mapped triangle of garden 965047367.
// The east-bank door looks directly across the centre of this walk, so the
// two bands of trees are kept on its edges and the carriageway stays level.
function garden(k:Streets) {
  const {jin:r,m}=k;
  const a=r.at(337.253,6.032),b:Point=[516.045,1455.638],c:Point=[509.337,1454.014];
  const t=heading(a,b),pos=(s:number,d:number)=>along(between(a,b,s),t,0,d);
  k.slab(m.paving,[pos(0,-1.511),pos(.483,-1.529),pos(.554,-2.877),pos(.751,-2.862),
    pos(.835,-1.54),pos(1,-1.537),pos(1,1.539),pos(.352,1.543),pos(.278,2.825),
    pos(.115,2.825),pos(.068,1.546),pos(0,1.532)],-.359,.143);
  for(const d of sides)k.flat(m.seam,pos(0,d*1.469),pos(1,d*1.469),.069,.15);
  ramp(k,pos(.991,0),c,2.716);
  seat(k,pos(.626,-2.276),t,.143);
  seat(k,pos(.196,2.28),t+Math.PI,.143);
  const outline:Point[]=[[519.6,1434.6],[513.7,1471.9],[517.3,1472.5],[529.2,1466.4],
    [532.3,1472.4],[543.1,1466.8],[525,1431.8]];
  k.slab(m.grass,outline,-.359,.092);
  hedge(k,[520.11,1435.271],[517.743,1453.086],.107,1.273,.611,true);
  hedge(k,[516.898,1458.197],[515.059,1470.711],.107,1.28,.664,false);
  hedge(k,[525.017,1434.074],[533.671,1450.973],.107,1.537,.643,false);
  hedge(k,[539.041,1462.412],[541.14,1466.161],.107,1.509,.571,true);
  for(const [x,z,radius] of [[522.273,1438.11,3.377],[525.361,1445.654,4.232],[528.576,1451.484,3.781],
    [519.057,1450.654,3.249],[519.248,1466.211,3.149],[526.005,1465.281,3.62],[537.774,1466.251,3.811]])
    tree(k,[x,z],.098,radius,t+x*.5,x>525?'camphor':'maple');
  for(const d of sides)bollard(k,pos(.922,d*1.149),.143);
  // The two banks bend away from the stone seats. Staggered louvres on
  // the path lights shield the glazing at eye level.
  const swale=(path:Point[],blooms:boolean)=>{
    for(let i=1;i<path.length;i++)hedge(k,path[i-1],path[i],.098,1.068,.51,blooms);
  };
  swale([[518.271,1451.288],[521.554,1448.39],[526.382,1448.571],[530.547,1450.899]],true);
  swale([[520.133,1461.146],[523.86,1459.614],[528.82,1458.987],[533.837,1458.939]],false);
  for(const [s,d] of [[.135,-1.94],[.382,2.14],[.791,2.02]]){
    const point=pos(s,d);
    k.box(m.kerb,point,t,.153,.356,.144,.356);
    k.box(m.dark,point,t,.478,.151,.541,.151);
    k.box(m.led,point,t,.812,.183,.155,.183);
    for(const h of [.754,.822,.902])k.box(m.frame,point,t,h,.231,.035,.229);
  }
}

function south(k:Streets) {
  const {jin:r,lower:west,upper:east}=k;
  const nw=walk(k,{road:r,from:jinSouth,to:349.061,...narrow,side:1,
    drops:[[262.192,3.202],[291.434,1.295],[301.314,2.701],[330.456,1.53],[347.045,1.43]]});
  const sw=walk(k,{road:r,from:367.416,to:403.422,...narrow,side:1,limitZ:1510});
  // The western branch ends on a skew. Recess the opposite kerb locally
  // so the noses of cars turning off the last segment clear the pavement.
  const recess=(s:number)=>.55*Math.min(1,Math.max(0,(6-Math.abs(s-358.14))/2.5));
  const bay=[352.14,354.64,361.64,364.14];
  const ne=walk(k,{road:r,from:339.32,to:403.422,edge:s=>3.03+recess(s),width:s=>3.07-recess(s),
    side:-1,limitZ:1510,breaks:bay,drops:[[347.045,1.43]]});
  const cuts=r.split(bay[0],bay[3],bay);
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i];
    k.top(k.m.asphalt,r.at(a,-2.972),r.at(a,-3.033-recess(a)),r.at(b,-3.033-recess(b)),r.at(b,-2.972),.014);
  }
  // The existing New Shanghai forecourt runs from the service lane almost
  // to Yinzhou. Do not bridge over it or cover the rear steps with a verge.
  walk(k,{road:r,from:jinSouth,to:263.616,...narrow,side:-1,drops:[[261.83,2.992]]});
  ramp(k,r.at(263.374,-4.368),r.at(264.914,-4.368),2.391);
  ramp(k,r.at(291.428,3.251),r.at(291.428,-3.844),2.134);
  crossing(k,r,347.045,3.11,2.324,false);
  crossing(k,r,261.945,3.095,2.966,false);
  const north=walk(k,{road:west,from:19.174,to:92.515,...narrow,side:-1,drops:[[56.208,2.819],[90.517,1.393]]});
  const south=walk(k,{road:west,from:31.047,to:92.515,...narrow,side:1,drops:[[90.517,1.393]]});
  turn(k,nw.end,north.end,false);
  turn(k,sw.start,south.end,false);
  crossing(k,west,90.517,3.133,2.415,false);
  for(const [a,b] of [[24.614,52.453],[60.016,88.544],[92.479,97.527]])divided(k,west,a,b,3);
  for(const d of sides)arrow(k,west,77.486,d*1.406);
  bed(k,west,20.053,51.973,-8.021,3.426,.593,false,.174);
  bed(k,west,36.924,88.48,7.919,3.284,.469,false,.184);
  grove(k,west,-8.034,[23.321,31.61,40.118,48.624],3.614,.193);
  grove(k,west,7.811,[42.768,49.52,57.881,66.256,74.825,83.963],3.527,.198);
  avenue(k,west,-3.967,[64.83,72.96,81.67],3.294,'maple');
  for(const s of [27.774,61.181,86.459])lamp(k,west,s,-3.542,pavement,false);
  sign(k,west.at(84.756,3.672),west.angle(84.756),'yin');
  bed(k,r,267.827,289.256,8.37,4.192,.573,true,.169);
  bed(k,r,293.621,298.307,8.37,4.193,.527,true,.169);
  grove(k,r,8.614,[270.361,278.54,286.356,296.07],3.547,.181);
  avenue(k,r,3.992,[309.442,318.431,325.774,342.167,372.658,381.19,389.334,396.313],3.421);
  avenue(k,r,-3.937,[342.325,351.316,369.5,378.472,387.153,396.751],2.896,'privet');
  for(const [a,b] of [[266.512,289.498],[293.192,298.226],[304.298,326.662],[334.271,345.268],
    [349.047,354.194],[362.114,401.716]])divided(k,r,a,b,3);
  stopBar(k,r,256.638,-2.782,-.16);
  for(const s of [281.371,319.716,373.695]){
    arrow(k,r,s,-1.442);arrow(k,r,s+4.86,1.438);
  }
  avenue(k,r,-4.366,[360.49],2.731,'privet');
  for(const s of [269.781,305.946,334.488,367.974,394.436])lamp(k,r,s,3.581,pavement,false);
  sign(k,r.at(339.867,-3.647),r.angle(339.867),'jin');
  for(const s of [280.221,314.729,338.891,370.089,392.462])drain(k,r,s,3);
  // The narrow northern footway tapers as the podium approaches the road.
  const slim=walk(k,{road:east,from:4.337,to:84.918,side:-1,edge:3.03,guide:false,
    width:s=>s<74.302?2.83-(s-4.337)*.01766:1.566,breaks:[74.302],drops:[[76.921,2.568],[84.918,1]]});
  k.slab(k.m.paving,[slim.start.a,slim.start.b,r.at(324.366,-3.721),r.at(324.366,-3.078),
    r.at(325.687,-3.051),east.at(3.376,-3.14)],-.365,.137);
  const wide=walk(k,{road:east,from:8.637,to:84.918,...narrow,side:1,drops:[[76.921,2.572],[84.918,1]]});
  turn(k,ne.start,wide.start);
  for(const [a,b] of [[4.134,73.473],[80.21,88.917]])divided(k,east,a,b,3);
  for(const d of sides)arrow(k,east,64.515,d*1.426);
  bed(k,east,10.116,34.934,7.424,2.273,.57,false,.173);
  bed(k,east,42.193,72.528,7.431,2.288,.59,false,.173);
  grove(k,east,7.231,[13.712,21.984,30.983,45.061,53.229,61.583,69.747],2.794,.189);
  for(const s of [11.032,35.893,65.562])lamp(k,east,s,3.565,pavement,false);
  for(const s of [19.146,48.261,70.736])drain(k,east,s,3);
  sign(k,east.at(16.393,3.626),east.angle(16.393),'yin');
  return {slim,wide};
}

export function lanesRoad(k:Streets) {
  north(k);
  garden(k);
  return south(k);
}
