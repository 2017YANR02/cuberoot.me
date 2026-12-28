import { avenueTree } from './space-shanghai-avenue';
import { localFace, panel, planPoint, ribbon, roundedPlan, type Face, type Plan } from './space-shanghai-block';
import type { CivicWorks } from './space-shanghai-civic';
import { member } from './space-shanghai-walkway';
import { border, lantern, rosette } from './space-shanghai-mandarin-garden-detail-beds';

// The east plaza under the Taitong footbridge is slab 51 of northQuays.
// Its two road-side corners are [290.47,829.51] and [315.38,823.70].
// The slab and the river guard are kept in that group. Here +u runs east
// along its edge while +d points back towards Binjiang Avenue.
const bankAngle=Math.atan2(-5.81,24.91);
const deck=1.172, pavement=.036;

function approach({g,surface}: CivicWorks, f:Face) {
  const stone=surface('pale-pavers'), granite=surface('light-grey-flagstone');
  const steel=surface('charcoal'), nosing=surface('light-concrete'), bronze=surface('bronze-edging');
  const warm=surface('warm-linear');
  // An inlaid pedestrian crossing links the two kerbs across the 4 m service
  // lane. Include the dark infill in this group so walking still has support
  // between the stripes when the rest of the road is outside the walk set.
  const stairStart=6.68, stairEnd=12.76, stairCentre=(stairStart+stairEnd)*.5;
  const stairWidth=stairEnd-stairStart;
  const plaza:Plan=[[-12.78,2.22],[stairStart,2.22],[stairStart,2.394],[stairEnd,2.394],[13.31,5.496],[-12.78,6.01]];
  g.extrude({points:plaza.map(([u,d])=>planPoint(f,u,d))},-.36,pavement+.36,granite);
  panel(g,f,[2.807,.083,4.265],[11.761,-.0195,7.56],surface('graphite-asphalt'));
  for(let j=0;j<7;j++) {
    panel(g,f,[2.671,.009,.285],[11.704+.019*j,.025,5.951+.535*j],surface('off-white-paint'));
  }
  // Eight 142 mm rises. The top tread meets the quay at d=0, the bottom
  // meets the landing rather than extending over the carriageway.
  const step=.342, rise=(deck-pavement)/8;
  for(let i=0;i<7;i++) {
    const y=deck-(i+1)*rise, d=i*step;
    panel(g,f,[stairWidth,y+.37,step],[stairCentre,(y-.37)/2,d+step/2],stone);
    panel(g,f,[stairWidth-.039,.012,.047],[stairCentre,y+.002,d+step-.042],nosing);
    for(const u of [stairStart+.28,stairCentre,stairEnd-.28]) {
      panel(g,f,[.249,.033,.018],[u,y-.066,d+step],warm);
    }
  }
  for(const u of [stairStart+.107,stairCentre,stairEnd-.107]) {
    member(g,steel,f(u,deck+.898,-.313),f(u,deck+.898,0),.052,.052,true);
    member(g,steel,f(u,deck+.898,0),f(u,pavement+.898,step*8),.052,.052,true);
    member(g,steel,f(u,pavement+.898,step*8),f(u,pavement+.898,step*8+.272),.052,.052,true);
    for(const j of [-.774,3.5,8.52]){
      const base=deck-Math.min(8,Math.max(0,Math.ceil(j)))*rise;
      const top=deck+.892-Math.min(8,Math.max(0,j))*rise;
      member(g,steel,f(u,base-.014,step*j),f(u,top,step*j),.048,.048,true);
      panel(g,f,[.118,.029,.119],[u,base+.012,step*j],bronze);
    }
  }
  for(const depth of [-.631,3.371]){
    const y=depth<0 ? deck : pavement;
    for(let j=0;j<19;j++) {
      panel(g,f,[.286,.018,.294],[stairCentre+(j-9)*.303,y+.005,depth],surface('tactile-yellow'));
    }
  }

  // Follow the quay wall down, with a level resting place half way.
  // The underside extends below the surrounding grade throughout the run.
  const middle=(deck+pavement)/2;
  const landings=[[-12.78,deck],[-11.1,deck],[-3.9,middle],[-2.2,middle],[5,pavement],[stairStart,pavement]];
  const edge=(d:number,ground=false)=>landings.map(([u,y])=>f(u,ground ? -.363 : y,d));
  const left=edge(0), right=edge(2.22), foot=edge(0,true), toe=edge(2.22,true);
  ribbon(g,left,right,granite);
  ribbon(g,toe,foot,granite);
  ribbon(g,foot,left,granite);
  ribbon(g,right,toe,granite);
  const last=landings.length-1;
  ribbon(g,[left[0],right[0]],[foot[0],toe[0]],granite);
  ribbon(g,[foot[last],toe[last]],[left[last],right[last]],granite);
  for(const d of [.095,2.123]) {
    for(let i=1;i<landings.length;i++) {
      // The first turn opens north onto the deck. The second turn opens
      // south onto the lower path, not sideways into the stair risers.
      if ((i===1 && d<1) || (i===landings.length-1 && d>1)) continue;
      const [u,y]=landings[i-1], [v,t]=landings[i];
      for(const h of [.614,.912]) member(g,steel,f(u,y+h,d),f(v,t+h,d),.042,.042,true);
      member(g,granite,f(u,y+.028,d),f(v,t+.028,d),.144,.095);
      if(d>1)member(g,warm,f(u,y+.062,d+.074),f(v,t+.062,d+.074),.017,.018);
      const n=Math.ceil((v-u)/1.84);
      for(let j=0;j<n;j++){
        const x=u+(v-u)*j/n, base=y+(t-y)*j/n;
        member(g,steel,f(x,base+.049,d),f(x,base+.923,d),.048);
      }
    }
    const end=d<1 ? stairStart-.073 : 5;
    member(g,steel,f(end,pavement,d),f(end,pavement+.926,d),.048);
  }
  // The short high-side return has to stay clear to enter from the plaza.
  // A separate outer kerb guards the west end, perpendicular to the run.
  member(g,steel,f(-12.702,deck+.914,0),f(-12.702,deck+.914,2.123),.05);
  for(const d of [.095,1.114])member(g,steel,f(-12.702,deck-.01,d),f(-12.702,deck+.92,d),.05);
}

// A low seat skirts each selected steel foundation, keeping the
// passage between the two offset rows of supports open. No replacement piers.
function pierSeat({g,surface}:CivicWorks, x:number, z:number, angle:number) {
  const f=localFace(x-g.group.position.x,z-g.group.position.z,angle);
  const base=surface('charcoal'), edge=surface('light-concrete'), wood=surface('deck-teak');
  const profile=(r:number,d:number)=>roundedPlan(f,r,d,3.6,24);
  const hole:Plan=[[-.274,-.293],[.274,-.293],[.274,.293],[-.274,.293]].map(([u,d])=>planPoint(f,u,d));
  g.extrude({points:profile(1.493,.632),holes:[hole]},deck-.02,.302,base);
  g.extrude({points:profile(1.624,.717),holes:[hole]},deck+.278,.104,edge);
  for(const side of [-1,1]){
    panel(g,f,[2.123,.023,.025],[0,deck+.245,side*.631],surface('warm-linear'));
    for(let j=0;j<4;j++) {
      const d=.355+j*.094, w=1.616*(1-(d/.707)**3.6)**(1/3.6);
      panel(g,f,[w*2,.062,.084],[0,deck+.409,d*side],wood);
    }
    panel(g,f,[.077,.412,.566],[side*.272,deck+.19,0],base);
    panel(g,f,[.472,.391,.092],[0,deck+.19,side*.288],base);
  }
}

// The two small planting islands sit in the open plaza between the bridge
// and the existing benches at d=-59.66. The clear strip continues to the rail.
function riverSeat(site:CivicWorks, f:Face, side:number, d:number) {
  const {g,surface}=site;
  const a=localFace(...planPoint(f,10.81*side,d),bankAngle+side*Math.PI/2);
  const surround=surface('light-concrete'), dark=surface('charcoal'), wood=surface('deck-teak');
  const body=roundedPlan(a,4.588,1.352,4,32);
  const inner=roundedPlan(a,4.421,1.179,4,32);
  g.extrude({points:body},deck-.033,.392,dark);
  g.extrude({points:roundedPlan(a,4.632,1.398,4,32),holes:[inner]},deck+.35,.093,surround);
  g.extrude({points:inner},deck+.351,.054,surface('low-shrub'));
  const [x,z]=planPoint(a,.45,-.168);
  avenueTree(g,[x,deck+.379,z,2.24,3.77,2.183,1.889,side*1.35,6],surface('bark'),surface('camphor-leaves'));
  for(const u of [-3.53,-2.34,-1.15,1.49,2.588,3.531]){
    rosette(site,planPoint(a,u,-.22),deck+.403,.487+.102*Math.cos(u),u*1.8,true);
  }
  border(site,a,-3.84,3.84,.655,deck+.405,side);
  // Exposed teak, narrow shadow gap and bronze diaphragms at the board ends.
  for(const u of [-2.87,-.22,2.418]){
    for(const x of [u-.897,u+.897]) {
      panel(g,a,[.121,.371,.543],[x,deck+.179,1.678],surface('bronze-edging'));
      panel(g,a,[.233,.036,.611],[x,deck+.015,1.683],dark);
    }
    for(let j=0;j<5;j++)panel(g,a,[2.544,.079,.101],[u,deck+.402,1.454+j*.114],wood);
    panel(g,a,[2.18,.022,.063],[u,deck+.346,1.892],surface('warm-linear'));
  }
  for(const u of [-4.014,4.04])lantern(site,a,u,0,deck+.405);
}

export function gardenQuay(site:CivicWorks) {
  const {g,surface}=site;
  const f=localFace(302.925-g.group.position.x,826.605-g.group.position.z,bankAngle);
  approach(site,f);
  pierSeat(site,309.009,810.851,.124);
  pierSeat(site,296.59,808.913,.154);
  pierSeat(site,297.135,803.107,-.133);
  riverSeat(site,f,-1,-45.71);
  riverSeat(site,f,1,-40.64);
  for(const side of [-1,1]) {
    // Linear drainage outside the through route. Stop short of the existing
    // coping and crossing at the top of the old embankment.
    const u=side*7.98;
    for(let j=0;j<26;j++) {
      const d=-2.324-j*2.046;
      panel(g,f,[.146,.017,2.031],[u,deck+.003,d],surface('charcoal'));
      for(const offset of [-.037,.037]){
        panel(g,f,[.013,.016,2.016],[u+offset,deck+.007,d],surface('light-concrete'));
      }
    }
    for (const d of [-4.27,-30.874,-51.27]) {
      lantern(site,f,side*11.957,d,deck);
    }
  }
}
