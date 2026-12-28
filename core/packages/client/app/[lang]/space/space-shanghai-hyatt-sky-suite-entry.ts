import { orient, pair, seq } from './space-shanghai-bund-hyatt-kit';
import type { Face } from './space-shanghai-block';
import { pull, quarter, type Suite } from './space-shanghai-hyatt-sky-suite-craft';
import { door, rear, top } from './space-shanghai-hyatt-sky-suite-plan';

// A cut-out of the guest corridor ends at a book-matched wall. The door
// swings into the room, leaving clear access either side of the headwall.
export function hall(s: Suite) {
  const {f,g,m,over,box,soft,drum,brass,ink,lamp,wallPanels,controls,down}=s;
  const entry=orient(f,door,rear);
  const span=3.318, depth=2.37, height=2.713;
  for(const i of seq(8))for(const j of seq(6))
    over(entry,(i-3.5)*span/8,0,-(j+.5)*depth/6,span/8,depth/6,m.wool);
  over(entry,0,height,-depth/2,span,-depth,m.ivory);
  box(entry,0,height/2,-depth,span,height+.026,.139,m.wood);
  wallPanels(orient(entry,0,-depth+.071),span,5,height,m.oak);
  for (const d of pair) {
    const face=orient(entry,d*span/2,-depth/2,d*quarter);
    box(face,0,height/2,0,depth,height+.02,.117,m.wood);
    wallPanels(orient(face,0,.061),depth-.047,4,height,m.oak);
    const light=orient(face,-.02,.139);
    box(light,0,1.701,0,.214,.668,.092,m.bronze);
    box(light,0,1.701,.073,.149,.578,.073,m.opal);
    for(const y of [1.458,1.94])box(light,0,y,.108,.162,.014,.026,brass);
    lamp(light(0,1.688,.348),.305);
    box(entry,d*.621,1.184,.013,.069,2.372,.19,m.wood);
    box(entry,d*.588,1.182,-.071,.012,2.355,.034,brass);
    down(entry,d*.91,-.912,height-.01,.219);
    for(const k of seq(2))
      box(entry,d*(1.136+.072*k),.004,-depth/2,.015,.009,depth-.215,m.wood);
  }
  box(entry,0,2.772,0,1.26,.819,.129,m.wood);
  box(entry,0,2.367,.017,1.329,.089,.217,m.oak);
  box(entry,0,2.321,-.082,1.234,.017,.024,brass);
  const leaf=orient(entry,.58,.061,-1.576);
  box(leaf,-.572,1.167,0,1.149,2.313,.064,m.wood);
  for(const d of pair){
    box(leaf,-.574,1.211,d*.036,.986,2.094,.012,m.oak);
    box(leaf,-.957,1.126,d*.054,.092,.427,.033,ink);
    box(leaf,-.957,1.257,d*.075,.074,.109,.013,brass);
    box(leaf,-.956,1.064,d*.088,.033,.034,.071,brass);
    box(leaf,-.898,1.064,d*.119,.166,.029,.021,brass);
    box(leaf,-.578,1.581,d*.049,.032,.034,.021,brass);
  }
  for (const y of [.244,1.169,2.071])drum(leaf,.012,y,.018,.021,.139,brass);
  const jamb=orient(entry,-.847,-.099,Math.PI);
  box(jamb,0,1.345,.004,.119,.263,.034,ink);
  box(jamb,0,1.349,.027,.067,.152,.018,brass);
  controls(orient(entry,.877,.135,0,1.165),3);
  // Paired curved strokes framed in walnut, based on the waterline.
  const paper=orient(entry,0,-depth+.123,0,1.457);
  box(paper,0,0,0,1.849,1.156,.061,m.wood);
  box(paper,0,0,.036,1.775,1.093,.023,brass);
  box(paper,0,0,.054,1.748,1.067,.018,m.ivory);
  for(const j of seq(12)){
    const point=(i:number)=>{
      const t=i/24, y=.259*Math.sin((t-.091)*6.29+.063*j);
      return paper((t-.5)*1.513,y+.019*(j-5.5),.066+j*.0013);
    };
    for(const i of seq(24))g.beam(point(i),point(i+1),.009+j*.00023,j%4===0?brass:j<8?m.wood:m.linen,.003);
  }
  // A low rack and a wheeled, ribbed case sit in the entry return.
  const rack=orient(f,3.354,rear+.133);
  box(rack,0,.263,.327,1.093,.492,.616,m.wood);
  soft(rack,0,.518,.336,1.142,.094,.634,.04,m.linen);
  for(const k of seq(5))box(rack,(k-2)*.199,.567,.336,.033,.009,.547,m.bronze);
  const bag=orient(rack,0,.341,.049,.568);
  soft(bag,0,.147,0,.767,.259,.497,.071,ink);
  soft(bag,0,.183,0,.756,.208,.476,.079,m.bronze);
  for(const i of seq(9))box(bag,(i-4)*.076,.285,0,.032,.016,.326,m.wood);
  for(const x of [-.315,.315])for(const d of pair)drum(bag,x,.022,d*.185,.039,.044,ink);
  pull(s,orient(bag,0,.253,0,.126),.193,brass);
  box(rack,0,1.738,.014,.961,1.575,.056,brass);
  box(rack,0,1.739,.055,.922,1.527,.046,s.mirror);
  down(f,1.891,-2.697);
  down(f,3.381,-2.963);
}

// Tapered fabric panels hang from a rail. The tied sleeves fold in toward
// the waist, with a narrow lapel and a stitched cuff on each side.
function robe(s: Suite, at: Face) {
  const {g,m,shape,box,brass,soft}=s;
  shape(at,[[.437,.211,.102],[.561,.194,.111],[1.036,.151,.068],
    [1.275,.183,.092],[1.533,.235,.101],[1.598,.091,.055]],m.ivory,3.1,16);
  for(const d of pair){
    g.beam(at(d*.061,1.598,.061),at(-d*.04,1.133,.109),.045,m.linen,.023);
    g.beam(at(0,1.624,0),at(d*.216,1.492),.021,m.wood);
    soft(at,d*.211,1.273,.048,.102,.532,.167,.046,m.ivory,-.123);
    box(at,d*.208,1.056,.089,.103,.044,.166,m.linen);
  }
  box(at,0,1.037,.073,.326,.064,.047,m.ivory);
  box(at,.043,.936,.118,.041,.214,.023,m.linen);
  g.beam(at(0,1.583,0),at(0,1.696,0),.013,brass);
}

function coffee(s: Suite, at: Face) {
  const {m,box,drum,soft,ink,enamel,brass}=s;
  soft(at,0,.157,.019,.362,.312,.32,.043,ink);
  soft(at,.015,.302,.06,.334,.127,.384,.034,m.bronze);
  box(at,.022,.32,.256,.26,.056,.018,s.screen);
  for (const x of [-.068,0,.068])box(at,x,.322,.266,.029,.011,.006,m.opal);
  box(at,.015,.216,.2,.213,.088,.075,m.pale);
  box(at,.006,.021,.223,.317,.042,.199,ink);
  for (const i of seq(8)) box(at,(i-3.5)*.033,.047,.243,.013,.016,.134,m.pale);
  for(const d of pair)drum(at,.015+d*.032,.155,.22,.013,.046,brass,.014,10);
  drum(at,0,.098,.252,.032,.078,enamel,.043,14,true);
  drum(at,0,.133,.252,.043,.008,ink);
  for(const d of pair) {
    const capsule=orient(at,-.291+d*.04,.256);
    drum(capsule,0,.019,0,.02,.038,d>0?m.bronze:ink,.026);
    drum(capsule,0,.039,0,.03,.007,brass);
  }
}

// Independent cloakroom behind the bed, linked to the twin basins by the
// inner door. Keep a continuous walking strip between robes and counter.
export function teaBar(s: Suite){
  const { f,m,box,drum,brass,ink,mirror,controls,down,shape,soft }=s;
  const wardrobe=orient(f,-.532,rear+.122);
  for(const x of [-1.403,-.26,.32,1.396])box(wardrobe,x,1.313,.308,.052,2.607,.596,m.wood);
  for(const y of [.102,2.166,2.596])box(wardrobe,0,y,.304,2.814,.063,.603,m.oak);
  box(wardrobe,-.831,2.123,.526,1.079,.019,.036,m.opal);
  s.lamp(wardrobe(-.831,1.981,.455),.228);
  s.g.beam(wardrobe(-1.382,1.832,.319),wardrobe(-.278,1.832,.319),.026,brass,.026,true);
  for(const d of pair) {
    const hang=orient(wardrobe,-.831+d*.249,.314,d*.082,.139);
    robe(s,hang);
  }
  for(const i of seq(3))soft(wardrobe,.634,2.253+i*.1,.313,.462,.097,.353,.04,m.ivory);
  for(const y of [.504,.986,1.482,1.925])box(wardrobe,.851,y,.31,1.034,.041,.596,m.oak);
  box(wardrobe,.846,.736,.333,.753,.401,.51,ink);
  box(wardrobe,.846,.742,.601,.695,.348,.017,m.bronze);
  box(wardrobe,.892,.742,.621,.317,.136,.019,ink);
  for(const i of seq(4))for(const j of seq(3))
    box(wardrobe,.861+.038*i,.711+.031*j,.634,.023,.019,.009,m.pale);
  pull(s,orient(wardrobe,.637,.618,0,.749),.148,brass);
  for (const x of [.555,.714,.985,1.141]){
    soft(wardrobe,x,.173,.319,.134,.072,.285,.033,m.ivory);
    soft(wardrobe,x,.227,.249,.149,.078,.129,.03,m.linen);
  }
  box(wardrobe,.03,1.224,.597,.517,2.037,.041,brass);
  box(wardrobe,.03,1.226,.626,.482,2.008,.022,mirror);
  const bar=orient(f,.092,-.854,Math.PI);
  box(bar,0,.465,.265,1.862,.886,.537,m.wood);
  box(bar,0,.934,.282,1.942,.072,.599,m.marble);
  for(const i of seq(3)){
    const x=(i-1)*.613;
    box(bar,x,.48,.547,.591,.755,.027,i===0?ink:m.oak);
    pull(s,orient(bar,x,.557,0,.775),.243,brass);
  }
  const bench=orient(bar,0,0,0,.97);
  coffee(s,orient(bench,-.513,.192));
  for(const d of pair)s.cup(bench,.071,.273+d*.101,0,d*.312);
  shape(orient(bench,.583,.232),[[0,.087,.087],[.157,.096,.096],[.227,.06,.059]],m.pale,2,16);
  drum(bench,.583,.237,.232,.069,.021,ink,.062);
  box(bench,.689,.137,.229,.023,.139,.027,ink);
  for(const y of [.071,.194])box(bench,.663,y,.229,.052,.022,.024,ink);
  for(const i of seq(2)){
    const water=orient(bench,.343+i*.114,.445);
    drum(water,0,.087,0,.036,.17,mirror,.036);
    drum(water,0,.192,0,.034,.046,mirror,.017);
    drum(water,0,.217,0,.02,.023,brass);
    drum(water,0,.103,0,.037,.069,m.ivory);
  }
  for (const x of [-.894,.894])box(bar,x,1.57,.117,.053,1.213,.234,m.oak);
  box(bar,0,2.188,.137,1.841,.061,.281,m.oak);
  box(bar,0,2.146,.212,1.752,.022,.034,m.opal);
  s.lamp(bar(0,1.986,.377),.21);
  controls(orient(bar,.639,.018,0,1.372),2);
  box(f,1.273,top/2,-3.079,.138,top,.944,m.oak);
  box(f,1.273,2.817,-2.094,.166,.544,2.751,m.oak);
  down(f,-.932,-2.284);
  down(f,.597,-2.149);
  box(f,-.538,2.546,-2.859,2.81,.098,.318,m.oak);
  box(f,-.538,2.496,-2.74,2.756,.018,.037,m.opal);
}
