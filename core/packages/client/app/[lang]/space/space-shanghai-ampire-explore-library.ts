import { localFace, type Face, type Plan } from './space-shanghai-block';
import { entrance, gallery, pi, roundCentre, roundDepth, sides, type AmpireRoom } from './space-shanghai-ampire-explore-kit';
import { bevel, picture, readingLamp } from './space-shanghai-ampire-explore-joinery';
import { bookcase, campaign, openBook } from './space-shanghai-ampire-explore-furnishings';
import { towardCentre } from './space-shanghai-ampire-explore-circles';

// Reconstructed fit-out, 2014–15. Keep the window and the straight
// passage completely clear. The two surviving curved room outlines do
// not identify which one contained the library. Here it is to the north.
function library(k:AmpireRoom) {
  const {m,turn,cylinder}=k;
  const x=roundCentre,z=roundDepth,y=entrance;
  const cases=Array.from({length:15},(_,i)=>.444+.268*i).concat([5.265,5.533,5.801]);
  for (const [i,a] of cases.entries()) bookcase(k,towardCentre(x,a,2.397),y,i);
  turn(m.dark,x,y,z,[[.427,0],[.432,.054],[.311,.086],[.177,.142],
    [.166,.531],[.188,.627],[.329,.667],[.355,.69]],19);
  cylinder(m.dark,x,y+.706,z,.834,.071,34,.936);
  cylinder(m.brass,x,y+.738,z,.937,.008,34);
  cylinder(m.dark,x,y+.754,z,.939,.024,34);
  for (const a of [.107,2.219,4.401]) {
    const f=towardCentre(x,a,.204);
    readingLamp(k,f(0,y+.766,0),.107);
  }
  for(const a of [.227,1.636,2.838,3.811,5.707])
    campaign(k,towardCentre(x,a,1.326),y);
  openBook(k,towardCentre(x,3.811,.672),y+.766);
  const pile=towardCentre(x,1.634,.666);
  k.part(pile,m.claret,.015,y+.789,0,.25,.046,.307);
  k.part(pile,m.paper,.015,y+.787,-.004,.247,.036,.313);
  k.part(pile,m.blue,.027,y+.832,-.01,.217,.041,.287);
}

function hearth(k:AmpireRoom,x:number,y:number) {
  const {m,part,flat,rod,cylinder,turn}=k;
  const f=localFace(x,roundDepth-2.406,0);
  // Chimneypiece with pale moulded jambs, a dark inner opening, and
  // two contrasting small objects above, visible from the open doorway.
  part(f,m.plaster,0,y+1.874,-.06,1.393,3.748,.188);
  part(f,m.ink,0,y+.493,.038,1.059,.976,.028);
  part(f,m.dark,0,y+.039,.207,1.527,.078,.538);
  for (const s of sides) {
    part(f,m.chalk,s*.611,y+.521,.119,.227,1.049,.249);
    part(f,m.plaster,s*.611,y+.519,.246,.137,.764,.046);
    part(f,m.chalk,s*.611,y+.112,.138,.277,.234,.281);
    part(f,m.chalk,s*.611,y+.926,.148,.273,.103,.274);
    for (const d of sides)part(f,m.chalk,s*.611+d*.073,y+.529,.273,.024,.712,.041);
    part(f,m.brass,s*.419,y+.501,.061,.024,.842,.032);
  }
  part(f,m.chalk,0,y+.998,.128,1.474,.197,.249);
  part(f,m.plaster,0,y+1.108,.124,1.512,.069,.296);
  part(f,m.chalk,0,y+1.181,.123,1.585,.086,.412);
  bevel(k,f,m.plaster,0,y+1.011,.256,.839,.133,.026,.023);
  for(let i=-4;i<=4;i++) part(f,m.ink,i*.093,y+.184,.223,.017,.25,.026);
  for(const h of [.094,.269])part(f,m.ink,0,y+h,.223,.871,.021,.026);
  picture(k,f,0,y+2.045,.065,.883,1.149);
  const [u,,v]=f(.447,0,.151);
  turn(m.jade,u,y+1.224,v,[[.059,0],[.063,.022],[.101,.149],
    [.093,.201],[.04,.271],[.035,.343],[.054,.366],[.037,.363],[.031,.315]],12);
  cylinder(m.dark,u,y+1.531,v,.032,.011,10);
  part(f,m.ink,-.427,y+1.241,.146,.223,.037,.112);
  for (const s of sides) rod(m.brass,f(-.427+s*.08,y+1.269,.151),f(-.427-s*.044,y+1.476,.142),.026);
  flat(f,m.brass,-.427,y+1.332,.151,.09,.047);
}

function wovenRug(k:AmpireRoom,x:number,y:number,z:number) {
  const {m,box,skin,flat}=k;
  const f:Face=(u,v,h=0)=>[x+u,y+.013+h,z-v];
  box(m.carpet,x,y+.006,z,3.14,.012,2.106);
  for (const s of sides) {
    for(const t of sides) {
      flat(f,t>0?m.dark:m.paper,0,s*(.956+t*.028),.001,3.012,.012);
      flat(f,t>0?m.dark:m.paper,s*(1.442+t*.028),0,.001,.012,1.818);
    }
    for(let i=-8;i<=8;i++) {
      const a=i*.163;
      skin(f,m.hide,[[a-.051,s*.862],[a,s*.918],[a+.051,s*.862],[a,s*.811]],.002);
    }
  }
  for(let i=-3;i<=3;i++)for(let j=-1;j<=1;j++) {
    const u=i*.391,v=j*.508;
    const diamond=(a:number):Plan=>[[u-a,v],[u,v+1.241*a],[u+a,v],[u,v-1.241*a]];
    skin(f,m.ink,diamond(.177),.001);
    skin(f,m.paper,diamond(.147),.0016);
    skin(f,m.red,diamond(.132),.0022);
    skin(f,m.hide,diamond(.054),.0028);
  }
}

function study(k:AmpireRoom) {
  const {m,part,cushion}=k;
  const x=-roundCentre,z=roundDepth,y=entrance;
  const shelfAngles=[3.787,4.055,4.323,5.54,5.808];
  for(const [j,a] of shelfAngles.entries())bookcase(k,towardCentre(x,a,2.397),y,j+3);
  hearth(k,x,y);
  wovenRug(k,x+.067,y,z+.095);
  const f=localFace(x-.161,z-.118,0);
  for(const s of sides) {
    for(const d of sides)part(f,m.dark,s*.739,y+.349,d*.306,.058,.698,.061);
    part(f,m.dark,s*.739,y+.111,0,.044,.045,.649);
    part(f,m.dark,s*.514,y+.631,.017,.424,.146,.611);
    part(f,m.brass,s*.516,y+.631,.337,.091,.026,.022);
  }
  part(f,m.dark,0,y+.729,0,1.676,.064,.83);
  part(f,m.leather,0,y+.765,0,.966,.008,.706);
  openBook(k,f,y+.77);
  readingLamp(k,f(-.581,y+.761,.133),.152);
  part(f,m.claret,.569,y+.781,-.13,.276,.04,.297);
  part(f,m.paper,.569,y+.783,-.124,.263,.028,.293);
  campaign(k,localFace(x-.213,z-.941,-.17),y+.012);
  const seat=towardCentre(x,4.901,1.876);
  for(const s of sides) {
    for (const d of sides)part(seat,m.dark,s*.379,y+.112,d*.31,.054,.224,.059);
    cushion(seat,m.linen,s*.421,y+.426,0,.139,.495,.865,.053);
  }
  cushion(seat,m.linen,0,y+.336,0,.691,.26,.824,.057);
  cushion(seat,m.linen,0,y+.631,-.329,.766,.574,.195,.064);
}

function salon(k:AmpireRoom) {
  const x=roundCentre,y=gallery;
  const {m,part}=k;
  // A shallow recessed pair opposite the table in the designer's
  // empty-room photograph. Do not open an unverified fourth passage.
  const f=towardCentre(x,pi,2.487);
  part(f,m.plaster,0,y+1.684,-.054,1.697,3.368,.083);
  for(const s of sides) {
    part(f,m.chalk,s*.779,y+1.674,.019,.139,3.341,.092);
    part(f,m.chalk,s*.351,y+1.365,.011,.689,2.722,.048);
    for (const [h,t] of [[.459,.594],[1.379,.914],[2.252,.546]])
      bevel(k,f,m.plaster,s*.351,y+h,.037,.546,t,.038,.026);
    part(f,m.brass,s*.09,y+1.123,.067,.032,.142,.077);
    part(f,m.chalk,s*.357,y+3.05,.021,.684,.529,.062);
  }
  for(const h of [2.738,3.329])part(f,m.chalk,0,y+h,.066,1.741,.088,.115);
  for (const a of [.883,1.747])campaign(k,towardCentre(x,a,1.658),y,false);
}

export function readingRooms(k:AmpireRoom) {
  library(k);
  study(k);
  salon(k);
}
